#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Coletor diário de eventos em Goiânia (GO) para a aba "Lazer & Social".

Usa Serper.dev (prioritário) ou SerpAPI (fallback, engine=google_events),
sem scraping de Instagram, e salva o cache na coleção
`casas/familia/lazer_eventos_goiania` no Firestore.
"""
import hashlib
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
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

MESES_MAP = {
    "jan": 1, "janeiro": 1,
    "fev": 2, "fevereiro": 2,
    "mar": 3, "marco": 3, "março": 3,
    "abr": 4, "abril": 4,
    "mai": 5, "maio": 5,
    "jun": 6, "junho": 6,
    "jul": 7, "julho": 7,
    "ago": 8, "agosto": 8,
    "set": 9, "setembro": 9,
    "out": 10, "outubro": 10,
    "nov": 11, "novembro": 11,
    "dez": 12, "dezembro": 12,
}


def log(*args):
    print(*args, flush=True)


def _norm(texto):
    s = unicodedata.normalize("NFD", str(texto or "").lower())
    return "".join(ch for ch in s if unicodedata.category(ch) != "Mn")


def classificar_categoria_evento(texto):
    t = _norm(texto)
    if any(k in t for k in ["gratuit", "entrada franca", "gratis", "0800"]):
        return "gratuito"
    if any(k in t for k in ["gastronom", "comida", "food", "cervej", "feira gastronomica"]):
        return "gastronomia"
    if any(k in t for k in ["show", "musica", "sertanejo", "rock", "pagode", "dj", "festa", "festival"]):
        return "musica"
    if any(k in t for k in ["teatro", "exposic", "cinema", "museu", "sesc", "stand up", "stand-up", "espetaculo"]):
        return "cultura"
    return "cultura"


def extrair_data_iso(texto, ref_date=None):
    """Tenta extrair uma data YYYY-MM-DD de strings como '19/12/2026', '20 de dez' ou 'hoje'."""
    if ref_date is None:
        ref_date = datetime.now(FUSO).date()
    t = _norm(texto)
    if not t:
        return ref_date.isoformat()

    if "hoje" in t:
        return ref_date.isoformat()
    if "amanha" in t:
        return (ref_date + timedelta(days=1)).isoformat()

    m_iso = re.search(r"\b(\d{4})-(\d{2})-(\d{2})\b", t)
    if m_iso:
        return f"{m_iso.group(1)}-{m_iso.group(2)}-{m_iso.group(3)}"

    m_br = re.search(r"\b(\d{1,2})/(\d{1,2})(?:/(\d{2,4}))?\b", t)
    if m_br:
        dia = int(m_br.group(1))
        mes = int(m_br.group(2))
        ano_raw = m_br.group(3)
        ano = int(ano_raw) if ano_raw else ref_date.year
        if ano < 100:
            ano += 2000
        try:
            return date(ano, mes, dia).isoformat()
        except ValueError:
            pass

    m_ext = re.search(r"\b(\d{1,2})\s*(?:de\s*)?([a-z]{3,9})\b", t)
    if m_ext and m_ext.group(2) in MESES_MAP:
        dia = int(m_ext.group(1))
        mes = MESES_MAP[m_ext.group(2)]
        ano = ref_date.year
        try:
            cand = date(ano, mes, dia)
            if cand < ref_date - timedelta(days=30):
                cand = date(ano + 1, mes, dia)
            return cand.isoformat()
        except ValueError:
            pass

    return ref_date.isoformat()


def deduplicar_eventos(lista):
    vistos = set()
    saida = []
    for ev in lista or []:
        chave = re.sub(r"[^a-z0-9]", "", _norm(ev.get("titulo")))[:40]
        if not chave or chave in vistos:
            continue
        vistos.add(chave)
        saida.append(ev)
    return saida


def buscar_serper_eventos(api_key, ref_date):
    queries = [
        "eventos em Goiânia essa semana shows teatro",
        "agenda cultural Goiânia Sympla Sesc",
        "eventos gratuitos Goiânia fim de semana",
    ]
    coletados = []
    agora_iso = datetime.now(FUSO).isoformat(timespec="seconds")

    for q in queries:
        payload = json.dumps({"q": q, "gl": "br", "hl": "pt-br", "num": 10}).encode("utf-8")
        req = urllib.request.Request(
            "https://google.serper.dev/search",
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
        for item in data.get("organic") or []:
            titulo_raw = (item.get("title") or "").strip()
            titulo = re.split(r"\s[-|–]\s", titulo_raw)[0].strip()
            if not titulo or len(titulo) < 4:
                continue
            snippet = (item.get("snippet") or "").strip()
            data_texto = (item.get("date") or "").strip()
            data_iso = extrair_data_iso(f"{data_texto} {snippet} {titulo_raw}", ref_date)
            cat = classificar_categoria_evento(f"{titulo_raw} {snippet}")
            ev_id = "ev_" + hashlib.md5(f"{titulo}_{item.get('link', '')}".encode("utf-8")).hexdigest()[:12]
            coletados.append({
                "id": ev_id,
                "titulo": titulo,
                "data_iso": data_iso,
                "data_texto": data_texto or data_iso,
                "horario": "",
                "local": "Goiânia - GO",
                "categoria": cat,
                "gratuito": cat == "gratuito",
                "link": (item.get("link") or "").strip(),
                "resumo": snippet[:220],
                "fonte": "Serper Web",
                "atualizado_em": agora_iso,
            })
    return deduplicar_eventos(coletados)


def buscar_serpapi_eventos(api_key, ref_date):
    params = urllib.parse.urlencode({
        "engine": "google_events",
        "q": "Eventos em Goiânia",
        "hl": "pt",
        "gl": "br",
        "api_key": api_key,
    })
    req = urllib.request.Request(f"https://serpapi.com/search.json?{params}", headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    agora_iso = datetime.now(FUSO).isoformat(timespec="seconds")
    coletados = []
    for item in data.get("events_results") or []:
        titulo = (item.get("title") or "").strip()
        if not titulo:
            continue
        date_info = item.get("date") or {}
        when = (date_info.get("when") or date_info.get("start_date") or "").strip()
        data_iso = extrair_data_iso(when, ref_date)
        addr = ", ".join(item.get("address") or []) or "Goiânia - GO"
        desc = (item.get("description") or "").strip()
        cat = classificar_categoria_evento(f"{titulo} {desc}")
        ev_id = "ev_" + hashlib.md5(f"{titulo}_{when}".encode("utf-8")).hexdigest()[:12]
        coletados.append({
            "id": ev_id,
            "titulo": titulo,
            "data_iso": data_iso,
            "data_texto": when or data_iso,
            "horario": "",
            "local": addr,
            "categoria": cat,
            "gratuito": cat == "gratuito",
            "link": (item.get("link") or "").strip(),
            "resumo": desc[:220],
            "fonte": "Google Events",
            "atualizado_em": agora_iso,
        })
    return deduplicar_eventos(coletados)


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

    agora = datetime.now(FUSO)
    hoje = agora.date()
    hoje_iso = hoje.isoformat()

    try:
        if serpapi_key:
            eventos = buscar_serpapi_eventos(serpapi_key, hoje)
        else:
            eventos = buscar_serper_eventos(serper_key, hoje)
    except Exception as e:
        log(f"! Erro ao buscar eventos de Goiânia: {str(e)[:150]}")
        return 1

    col_ref = db.collection("casas").document("familia").collection("lazer_eventos_goiania")

    # Remove eventos expirados (anteriores a hoje)
    for doc in col_ref.stream():
        if doc.id == "__meta__":
            continue
        d = doc.to_dict() or {}
        if d.get("data_iso") and str(d.get("data_iso")) < hoje_iso:
            col_ref.document(doc.id).delete()

    for ev in eventos:
        col_ref.document(ev["id"]).set(ev, merge=True)

    col_ref.document("__meta__").set({
        "id": "__meta__",
        "ultima_atualizacao_ms": int(time.time() * 1000),
        "ultima_atualizacao_iso": agora.isoformat(timespec="seconds"),
        "total": len(eventos),
    }, merge=True)

    log(f"Coleta de eventos em Goiânia concluída: {len(eventos)} evento(s) salvos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
