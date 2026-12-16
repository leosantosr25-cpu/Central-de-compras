#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Monitor periódico de preços para a aba "Casa" (Compras Não-Supermercado).

Lê itens com `status == "quero_comprar"` e `monitorar_preco == True` na coleção
`casas/familia/casa_compras`, consulta o Google Shopping via Serper.dev (prioritário)
ou SerpAPI (fallback), atualiza o menor preço válido encontrado e opcionalmente
envia alerta resumido no WhatsApp (CallMeBot) quando algum item fica abaixo do alvo.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import firebase_admin
from firebase_admin import credentials, firestore

try:
    FUSO = ZoneInfo("America/Sao_Paulo")
except ZoneInfoNotFoundError:
    FUSO = timezone(timedelta(hours=-3))
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)


def log(*args):
    print(*args, flush=True)


def parse_preco_brl(valor):
    """Converte strings como 'R$ 1.234,56', '89,90', '89.90' ou números para float."""
    if valor is None or isinstance(valor, bool):
        return None
    if isinstance(valor, (int, float)):
        val = float(valor)
        return round(val, 2) if val > 0 else None

    texto = str(valor).strip()
    if not texto:
        return None
    limpo = re.sub(r"[^\d.,]", "", texto)
    if not limpo:
        return None

    if "," in limpo and "." in limpo:
        if limpo.rfind(",") > limpo.rfind("."):
            num_str = limpo.replace(".", "").replace(",", ".")
        else:
            num_str = limpo.replace(",", "")
    elif "," in limpo:
        partes = limpo.split(",")
        if len(partes[-1]) <= 2:
            num_str = limpo.replace(",", ".")
        else:
            num_str = limpo.replace(",", "")
    else:
        num_str = limpo

    try:
        val = float(num_str)
        return round(val, 2) if val > 0 else None
    except ValueError:
        return None


def selecionar_melhor_oferta(resultados, preco_alvo=0):
    """Retorna a oferta válida de menor preço, descartando outliers absurdos."""
    alvo = float(preco_alvo or 0)
    candidatos = []
    for r in resultados or []:
        if not isinstance(r, dict):
            continue
        bruto = r.get("extracted_price") if r.get("extracted_price") is not None else r.get("price")
        preco = parse_preco_brl(bruto)
        if not preco or preco <= 0:
            continue
        if alvo >= 50 and preco < alvo * 0.15:
            continue
        candidatos.append({
            "preco": preco,
            "loja": (r.get("source") or r.get("merchant") or "Loja online").strip(),
            "link": (r.get("link") or r.get("product_link") or "").strip(),
            "titulo": (r.get("title") or "").strip(),
        })
    if not candidatos:
        return None
    candidatos.sort(key=lambda x: x["preco"])
    return candidatos[0]


def buscar_google_shopping_serper(query, api_key):
    url = "https://google.serper.dev/shopping"
    payload = json.dumps({
        "q": query,
        "gl": "br",
        "hl": "pt-br",
        "num": 10,
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "X-API-KEY": api_key,
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data.get("shopping") or []


def buscar_google_shopping_serpapi(query, api_key):
    params = urllib.parse.urlencode({
        "engine": "google_shopping",
        "q": query,
        "gl": "br",
        "hl": "pt",
        "api_key": api_key,
    })
    url = f"https://serpapi.com/search.json?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data.get("shopping_results") or []


def enviar_whatsapp(mensagem):
    telefones = [t.strip() for t in (os.environ.get("WHATSAPP_PHONE") or "").split(",") if t.strip()]
    api_keys = [k.strip() for k in (os.environ.get("CALLMEBOT_API_KEY") or "").split(",") if k.strip()]
    if not telefones or not api_keys:
        return False
    texto_cod = urllib.parse.quote(mensagem)
    enviados = 0
    for tel, key in zip(telefones, api_keys):
        url = (
            "https://api.callmebot.com/whatsapp.php"
            f"?phone={urllib.parse.quote(tel)}"
            f"&text={texto_cod}"
            f"&apikey={urllib.parse.quote(key)}"
        )
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=30) as r:
                log(f"WhatsApp de preços enviado para {tel} (HTTP {r.status}).")
                enviados += 1
        except Exception as e:
            log(f"! Falha ao enviar WhatsApp para {tel}: {str(e)[:120]}")
    return enviados > 0


def main():
    serper_key = (os.environ.get("SERPER_API_KEY") or "").strip()
    serpapi_key = (os.environ.get("SERPAPI_API_KEY") or "").strip()
    if not serper_key and not serpapi_key:
        log("SERPER_API_KEY / SERPAPI_API_KEY não configuradas; encerrando sem alterações.")
        return 0

    cred_raw = os.environ.get("FIREBASE_CREDENTIALS")
    if not cred_raw:
        log("ERRO: segredo FIREBASE_CREDENTIALS não configurado.")
        return 1

    cred_dict = json.loads(cred_raw)
    if not firebase_admin._apps:
        firebase_admin.initialize_app(credentials.Certificate(cred_dict))
    db = firestore.client()

    casa_ref = db.collection("casas").document("familia")
    compras_ref = casa_ref.collection("casa_compras")

    itens = []
    for doc in compras_ref.stream():
        d = doc.to_dict() or {}
        if d.get("status", "quero_comprar") != "quero_comprar":
            continue
        if not d.get("monitorar_preco"):
            continue
        d["id"] = doc.id
        itens.append(d)

    if not itens:
        log("Nenhum item pendente com monitoramento ativo.")
        return 0

    agora = datetime.now(FUSO)
    agora_iso = agora.isoformat(timespec="seconds")
    agora_ms = int(time.time() * 1000)

    atualizados = 0
    abaixo_alvo = []

    for item in itens:
        nome = (item.get("nome") or "").strip()
        if not nome:
            continue
        alvo = float(item.get("preco_alvo") or 0)
        try:
            if serper_key:
                resultados = buscar_google_shopping_serper(nome, serper_key)
            else:
                resultados = buscar_google_shopping_serpapi(nome, serpapi_key)
            melhor = selecionar_melhor_oferta(resultados, alvo)
        except Exception as e:
            log(f"! Erro ao buscar '{nome}': {str(e)[:140]}")
            continue

        if not melhor:
            log(f"- Sem oferta válida para '{nome}'.")
            continue

        compras_ref.document(item["id"]).set({
            "ultimo_preco": melhor["preco"],
            "ultima_loja": melhor["loja"],
            "ultimo_link_oferta": melhor["link"],
            "ultimo_titulo_oferta": melhor["titulo"],
            "ultima_verificacao_iso": agora_iso,
            "atualizado_em": agora_ms,
        }, merge=True)
        atualizados += 1
        log(f"✓ {nome}: R$ {melhor['preco']:.2f} ({melhor['loja']})")

        if alvo > 0 and melhor["preco"] <= alvo:
            abaixo_alvo.append((nome, melhor["preco"], alvo, melhor["loja"]))

    casa_ref.collection("casa_config").document("principal").set({
        "id": "principal",
        "household_id": "familia",
        "ultima_atualizacao_precos_ms": agora_ms,
        "ultima_atualizacao_precos_iso": agora_iso,
    }, merge=True)

    log(f"Monitoramento concluído: {atualizados}/{len(itens)} itens atualizados.")

    if abaixo_alvo:
        linhas = [
            f"• *{nome}*: R$ {preco:.2f} (alvo R$ {alvo:.2f}) — {loja}"
            for nome, preco, alvo, loja in abaixo_alvo
        ]
        msg = (
            "🔥 *Casa (Leo & Ana) — Itens abaixo do preço alvo!*\n\n"
            + "\n".join(linhas)
            + "\n\nConfira na aba *Casa → Compras da Casa*."
        )
        enviar_whatsapp(msg)

    return 0


if __name__ == "__main__":
    sys.exit(main())
