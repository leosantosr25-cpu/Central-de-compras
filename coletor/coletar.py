#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Coletor de ofertas dos supermercados (roda no GitHub Actions, de graça).

Melhorias definitivas para os 4 supermercados:
  1. Auto-recuperação: se um mercado ainda não tiver ofertas no ofertas.csv,
     ignora o cache antigo (estado.json) daquele mercado automaticamente.
  2. Tatico Goiânia: busca os encartes reais em /gyn/tabloide/, /gyn/ofertas/
     e na API WordPress (/gyn/wp-json/wp/v2/media), usando proxy do Google/Cloudflare
     (translate.goog e wsrv.nl) quando o IP do GitHub Actions (EUA) for bloqueado.
  3. Assaí Independência: extrai todos os encartes do JSON interno do Assaí
     (Drupal.settings.assai.ofertasJson) resolvendo URLs relativas, faz download
     direto (urllib / Playwright / fetch no contexto do navegador com cookies)
     e evita gastar chamada da IA com print do cabeçalho.
  4. Filtro inteligente: não descarta ofertas por ano de validade inferido pela IA,
     ignora miniaturas 250x250 sem preço do Pro Brazilian e filtra encartes de
     outras cidades (DF/Entorno/Trindade) na URL do Costa Atacadão.
"""
import base64
import csv
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "dados"
FUSO = ZoneInfo("America/Sao_Paulo")
CAMPOS = ["data", "supermercado", "produto", "marca", "preco", "validade", "link", "id_item_estoque"]
VIEW_W = 1366
USER_AGENT = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")

LOJAS = [
    {
        "nome": "Tatico",
        "url": "https://taticobaratotododia.com.br/gyn/tabloide/",
        "urls_extras": [
            "https://taticobaratotododia.com.br/gyn/ofertas/",
        ],
    },
    {"nome": "Pro Brazilian", "url": "https://www.probrazilian.com.br/ofertas"},
    {"nome": "Assaí", "url": "https://www.assai.com.br/ofertas/goias/assai-independencia"},
    {
        "nome": "Costa Atacadão",
        "url": "https://costaatacadao.com.br/ofertas/",
        "excluir_contexto": r"Distrito Federal|Valpara|Rio Verde|Luzi[aâ]nia|Senador Canedo|Trindade",
        "excluir_url": r"[-_](df|entorno)[-_.]|trindade|rio-verde|valparaiso|luziania|senador-canedo",
    },
]

LIMITE_CHAMADAS = int(os.environ.get("LIMITE_CHAMADAS") or 30)
PAUSA = float(os.environ.get("PAUSA_ENTRE_CHAMADAS") or 2)
LIMITE_POR_LOJA = int(os.environ.get("LIMITE_POR_LOJA") or 6)
LOTE_IMAGENS = int(os.environ.get("LOTE_IMAGENS") or 3)
TEMPO_MAX = float(os.environ.get("TEMPO_MAXIMO_MIN") or 22) * 60
TIMEOUT_DOWNLOAD = int(os.environ.get("TIMEOUT_DOWNLOAD_S") or 12)
DIAS_HISTORICO = 7

# Hosts que falharam no download direto / em todos os métodos (evita perder minutos repetindo)
FALHAS_HOST = {}

PROMPT = (
    "Você lê ofertas de supermercado do Brasil. Extraia TODOS os produtos que tenham preço visível. "
    "Responda somente com um array JSON; cada item no formato "
    '{"produto": "nome completo com marca e peso/volume quando aparecerem (ex.: Arroz Branco Tio João 5kg)", '
    '"marca": "apenas a marca do produto se identificável, senão \"\"", '
    '"preco": número em reais (ex.: 26.9), '
    '"validade": "AAAA-MM-DD ou DD/MM se o encarte informar até quando vale, senão \"\""}. '
    "Regras: use o preço da embalagem/unidade como anunciado (só use preço por kg quando for o único); "
    "ignore itens sem preço legível; não invente nada; sem texto fora do JSON; se não houver ofertas, responda []."
)

PROMPT_LOTE = PROMPT + (" Vários encartes ou páginas do mesmo supermercado seguem anexados; "
                        "leia todos e junte os produtos num único array.")

JS_IMAGENS = r"""
() => {
  const BAD = /logo|icon|favicon|sprite|avatar|pixel|loading|placeholder|feed\.png|maskot-404|sol-celular|banner-passai|google-play|app-store|ico-|bg-sac|bg-sobre|bg-portal|bg-t7|bg-centro|bg-papilon|bg-campinas|bg-chamada|bg-garavelo|bg-top|bg-6-lojas|img-email|img-whatsapp|img-lojas|BANNER-VAGAS|BANNER-BEM-VINDO|produto-assets-vipcommerce|\/uploads\/202[0-4]\/|\/(styles|themes|icons|assets|sprites)\//i;
  const THUMB = /(-\d{2,4}x\d{2,4}\.(jpe?g|png|webp))|(\/\d{2,3}x\d{2,3}\/)/i;
  const ehImg = (u) => /\.(jpe?g|png|webp)(\?|$)/i.test(u || '');
  const absUrl = (u) => {
    try { return u ? new URL(u, location.href).href : ''; }
    catch (e) { return u || ''; }
  };

  const pegarUrl = (el) => {
    return el.getAttribute('data-lazy-src') ||
           el.getAttribute('data-src') ||
           el.getAttribute('data-original') ||
           el.currentSrc ||
           el.src || '';
  };

  const contexto = (el) => {
    let n = el, t = '';
    for (let i = 0; i < 5 && n; i++, n = n.parentElement) {
      t = (n.innerText || '').trim();
      if (t.length > 15) break;
    }
    return t.slice(0, 400);
  };

  const achados = new Map();

  // 1) Suporte especial Assaí: extrai todos os encartes da loja direto do JSON do Drupal
  try {
    const bloco = document.querySelector('.bloco-ofertas-tabloide');
    const nid = bloco ? Number(bloco.getAttribute('data-nid') || 2562) : 2562;
    const eid = bloco ? Number(bloco.getAttribute('data-eid') || 8) : 8;
    const assai = window.Drupal && window.Drupal.settings && window.Drupal.settings.assai;
    if (assai) {
      const listas = [assai.ofertasJson || [], assai.ofertasJson_v1 || []];
      for (const lista of listas) {
        for (const ofr of (lista || [])) {
          const lojas = ofr.lojas || [];
          const pertence = !nid || lojas.some(l => Number(l.nid) === nid && (!eid || Number(l.eid) === eid));
          if (pertence && Array.isArray(ofr.images)) {
            for (const im of ofr.images) {
              const raw = typeof im === 'string' ? im : (im && im.url) || '';
              const u = absUrl(raw);
              if (ehImg(u) && !BAD.test(u) && !achados.has(u)) {
                achados.set(u, ofr.title || 'Encarte Assaí');
              }
            }
          }
        }
      }
    }
  } catch (e) {}

  // 2) Imagens e links do DOM
  document.querySelectorAll('img').forEach(img => {
    if (img.closest('header, footer, nav')) return;
    const a = img.closest('a');
    let url = absUrl((a && ehImg(a.href)) ? a.href : pegarUrl(img));

    if ((!url || BAD.test(url)) && img.srcset) {
      const partes = img.srcset.split(',').map(s => s.trim().split(' ')[0]);
      url = absUrl(partes[partes.length - 1] || url);
    }

    if (!ehImg(url) || BAD.test(url) || THUMB.test(url) || achados.has(url)) return;
    achados.set(url, contexto(a || img));
  });

  document.querySelectorAll('a[href]').forEach(a => {
    const url = absUrl(a.href);
    if (!ehImg(url) || BAD.test(url) || THUMB.test(url) || achados.has(url)) return;
    if (a.closest('header, footer, nav')) return;
    achados.set(url, contexto(a));
  });

  return Array.from(achados, ([url, ctx]) => ({ url, ctx }));
}
"""

JS_ROLAR = """
async () => {
  const esperar = (ms) => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 25; i++) {
    const el = document.scrollingElement || document.documentElement || document.body;
    if (!el) break;
    window.scrollBy(0, 800);
    await esperar(200);
    if (window.innerHeight + window.scrollY >= el.scrollHeight - 10) break;
  }
  await esperar(1000);
  window.scrollTo(0, 0);
}
"""


def log(*args):
    print(*args, flush=True)


def hoje_iso():
    return datetime.now(FUSO).date().isoformat()


class CotaEsgotada(Exception):
    pass


class ErroFatalIA(Exception):
    pass


# ---------------------------------------------------------------- IA (Gemini)
def chamar_gemini(partes):
    chave = os.environ.get("GEMINI_API_KEY")
    if not chave:
        raise RuntimeError("GEMINI_API_KEY não configurada")

    modelo_preferido = os.environ.get("GEMINI_MODEL") or "gemini-3.8-flash"
    candidatos = [modelo_preferido, "gemini-3.5-flash-lite"]
    modelos = list(dict.fromkeys(candidatos))

    ultimo_erro = None

    for modelo in modelos:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"

        generation_config = {
            "temperature": 0,
            "responseMimeType": "application/json",
        }
        if "lite" not in modelo.lower():
            generation_config["thinkingConfig"] = {"thinkingBudget": 0}

        for tentativa in range(3):
            corpo = json.dumps({
                "contents": [{"parts": partes}],
                "generationConfig": generation_config,
            }).encode("utf-8")

            req = urllib.request.Request(
                url, data=corpo,
                headers={"Content-Type": "application/json", "x-goog-api-key": chave},
            )
            try:
                with urllib.request.urlopen(req, timeout=75) as r:
                    dados = json.loads(r.read())
                texto = dados["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(texto)
            except urllib.error.HTTPError as e:
                detalhe = e.read()[:1500]
                if e.code == 400 and "thinkingConfig" in generation_config:
                    del generation_config["thinkingConfig"]
                    continue
                if e.code == 503:
                    if tentativa < 2:
                        espera = (tentativa + 1) * 7
                        log(f"  ! {modelo} com alta demanda (HTTP 503). Aguardando {espera}s...")
                        time.sleep(espera)
                        continue
                    else:
                        log(f"  ! {modelo} continuou em alta demanda. Alternando modelo...")
                        break
                if e.code == 429:
                    if b"per day" in detalhe.lower() or b"perday" in detalhe.lower():
                        log(f"  ! Cota diária atingida em {modelo}. Alternando modelo...")
                        break
                    time.sleep(12)
                    continue
                if e.code in (400, 401, 403, 404):
                    texto_erro = detalhe.decode("utf-8", "replace").replace("\n", " ")
                    raise ErroFatalIA(f"Gemini HTTP {e.code} ({modelo}): {texto_erro}")
                ultimo_erro = f"HTTP {e.code}: {detalhe!r}"
            except (TimeoutError, urllib.error.URLError, ConnectionError) as e:
                if tentativa < 2:
                    time.sleep(5)
                    continue
                ultimo_erro = str(e)

    raise CotaEsgotada(f"Modelos da IA indisponíveis temporariamente: {ultimo_erro}")


def converter_preco(v):
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    s = re.sub(r"R\$|\s", "", str(v or ""))
    if not s:
        return None
    if "," in s and "." in s:
        s = s.replace(".", "").replace(",", ".")
    elif "," in s:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def normalizar_validade(val_raw, hoje):
    s = str(val_raw or "").strip()
    if not s:
        return ""
    hoje_dt = datetime.fromisoformat(hoje).date()
    m_iso = re.match(r"^(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if m_iso:
        ano, mes, dia = int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3))
        if ano < 2026:
            ano = hoje_dt.year
            if hoje_dt.month == 12 and mes == 1:
                ano += 1
        try:
            return datetime(ano, mes, dia).date().isoformat()
        except ValueError:
            return ""
    m_br = re.match(r"^(\d{1,2})/(\d{1,2})(?:/(\d{2,4}))?", s)
    if m_br:
        dia, mes = int(m_br.group(1)), int(m_br.group(2))
        ano_str = m_br.group(3)
        if ano_str:
            ano = int(ano_str)
            if ano < 100:
                ano += 2000
            if ano < 2026:
                ano = hoje_dt.year
        else:
            ano = hoje_dt.year
            if hoje_dt.month == 12 and mes == 1:
                ano += 1
        try:
            return datetime(ano, mes, dia).date().isoformat()
        except ValueError:
            return ""
    return ""


def normalizar_resposta(resp, hoje=None):
    if isinstance(resp, dict):
        for v in resp.values():
            if isinstance(v, list):
                resp = v
                break
        else:
            return []
    if not isinstance(resp, list):
        return []
    hoje = hoje or hoje_iso()
    saida = []
    for it in resp:
        if not isinstance(it, dict):
            continue
        nome = str(it.get("produto") or "").strip()
        marca = str(it.get("marca") or "").strip()[:60]
        preco = converter_preco(it.get("preco"))
        if not nome or len(nome) > 140 or preco is None:
            continue
        if not (0.2 <= preco <= 5000):
            continue
        validade = normalizar_validade(it.get("validade"), hoje)
        if validade and validade < hoje:
            continue
        saida.append((nome, marca, round(preco, 2), validade))
    return saida


def ler_com_ia(partes, run):
    if run["parar"] or run["chamadas"] >= LIMITE_CHAMADAS:
        return None
    if time.time() - run["inicio"] > TEMPO_MAX:
        run["parar"] = True
        log("  ! tempo máximo da execução atingido; o que faltar fica para a próxima.")
        return None
    if run["chamadas"] > 0:
        time.sleep(PAUSA)
    run["chamadas"] += 1
    t0 = time.time()
    try:
        res = normalizar_resposta(chamar_gemini(partes), hoje_iso())
        run["erros_consecutivos"] = 0
        log(f"  IA #{run['chamadas']}: {len(res)} oferta(s) em {time.time() - t0:.0f}s")
        return res
    except (CotaEsgotada, ErroFatalIA) as e:
        run["erros_consecutivos"] = run.get("erros_consecutivos", 0) + 1
        log("  ! Aviso na IA: " + str(e)[:250])
        if run["erros_consecutivos"] >= 5:
            run["parar"] = True
            log("  ! 5 erros consecutivos na IA. Interrompendo coleta geral.")
        return None


# ---------------------------------------------------------------- páginas e imagens
def tipo_da_imagem(headers, url):
    tipo = (headers.get("content-type") or "").split(";")[0].strip().lower()
    if tipo not in ("image/jpeg", "image/png", "image/webp"):
        ext = url.split("?")[0].rsplit(".", 1)[-1].lower()
        tipo = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp"}.get(ext)
    return tipo or "image/jpeg"


def validar_imagem(tipo, corpo):
    if not corpo or len(corpo) < 8000 or len(corpo) > 15 * 1024 * 1024:
        return None
    if corpo[:2] == b"\xff\xd8":
        return "image/jpeg", corpo
    if corpo[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png", corpo
    if corpo[:4] == b"RIFF" and corpo[8:12] == b"WEBP":
        return "image/webp", corpo
    return None


def baixar_via_urllib(url, referer):
    req = urllib.request.Request(url.replace(" ", "%20"), headers={
        "User-Agent": USER_AGENT,
        "Referer": referer,
        "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
    })
    with urllib.request.urlopen(req, timeout=TIMEOUT_DOWNLOAD) as r:
        return validar_imagem(tipo_da_imagem(r.headers, url), r.read())


def baixar_imagem(page, url, referer, cache_rede):
    url_limpa = url.replace(" ", "%20")
    host = urllib.parse.urlparse(url_limpa).netloc.lower()
    falhas = FALHAS_HOST.setdefault(host, {"direto": 0, "total": 0})
    if falhas["total"] >= 3:
        # host bloqueado: já falhou 3 vezes em todos os métodos, não perde mais tempo
        return None
    pular_direto = falhas["direto"] >= 2

    # 1) Verifica se a imagem já foi capturada no tráfego de rede do navegador
    nome_arquivo = url_limpa.split("?")[0].split("/")[-1]
    for u, (ct, bytes_img) in cache_rede.items():
        if nome_arquivo and nome_arquivo in u:
            ok = validar_imagem(ct, bytes_img)
            if ok:
                return ok

    # 2) Download HTTP direto com urllib (ideal para CloudFront do Assaí e WP do Costa)
    if not pular_direto:
        try:
            ok = baixar_via_urllib(url_limpa, referer)
            if ok:
                falhas["direto"] = 0
                falhas["total"] = 0
                return ok
        except Exception:
            pass

    ok = None if pular_direto else _baixar_via_navegador(page, url_limpa, referer)
    if ok:
        falhas["total"] = 0
        return ok
    falhas["direto"] += 1

    ok = _baixar_via_proxy(page, url_limpa, referer, nome_arquivo)
    if ok:
        falhas["total"] = 0
        return ok
    falhas["total"] += 1
    log(f"  ! Não foi possível baixar imagem: {url_limpa[-80:]}")
    return None


def _baixar_via_navegador(page, url_limpa, referer):
    # 3) Download via contexto de rede do Playwright
    try:
        r = page.request.get(url_limpa, timeout=TIMEOUT_DOWNLOAD * 1000, headers={
            "Referer": referer,
            "User-Agent": USER_AGENT,
            "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        })
        if r.ok:
            ok = validar_imagem(tipo_da_imagem(r.headers, url_limpa), r.body())
            if ok:
                return ok
    except Exception:
        pass

    # 4) Fetch dentro da página aberta (usa cookies de sessão / anti-bot do navegador), com timeout
    try:
        data_url = page.evaluate("""async ([u, ms]) => {
            try {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), ms);
                const res = await fetch(u, { signal: ctrl.signal });
                clearTimeout(t);
                if (!res.ok) return null;
                const blob = await res.blob();
                return await new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = () => resolve(null);
                    reader.readAsDataURL(blob);
                });
            } catch (e) { return null; }
        }""", [url_limpa, TIMEOUT_DOWNLOAD * 1000])
        if data_url and "," in data_url:
            header, b64 = data_url.split(",", 1)
            corpo = base64.b64decode(b64)
            tipo = header.split(";")[0].replace("data:", "") or "image/jpeg"
            ok = validar_imagem(tipo, corpo)
            if ok:
                return ok
    except Exception:
        pass
    return None


def _baixar_via_proxy(page, url_limpa, referer, nome_arquivo):
    # 5) Fallback via proxies globais (resolve bloqueio de IP dos EUA no Tatico)
    urls_proxy = [
        "https://wsrv.nl/?url=" + urllib.parse.quote(url_limpa, safe=""),
    ]
    if "taticobaratotododia.com.br/" in url_limpa:
        urls_proxy.insert(
            0,
            url_limpa.replace("https://taticobaratotododia.com.br/",
                              "https://taticobaratotododia-com-br.translate.goog/")
            + ("&_x_tr_sl=auto&_x_tr_tl=pt" if "?" in url_limpa else "?_x_tr_sl=auto&_x_tr_tl=pt")
        )
    for up in urls_proxy:
        try:
            ok = baixar_via_urllib(up, referer)
            if ok:
                return ok
        except Exception:
            pass

    # 6) Último recurso: screenshot apenas da tag <img> visível no DOM
    try:
        for p in [page] + page.frames:
            try:
                loc = p.locator(f'img[src*="{nome_arquivo}"]').first
                if loc.count() > 0 and loc.is_visible():
                    loc.scroll_into_view_if_needed(timeout=2000)
                    ok = validar_imagem("image/jpeg", loc.screenshot(type="jpeg", quality=85, timeout=5000))
                    if ok:
                        return ok
            except Exception:
                pass
    except Exception:
        pass
    return None


def descobrir_imagens_tatico():
    """Busca os encartes atuais do Tatico Goiânia mesmo quando o IP dos EUA é bloqueado."""
    achados = []
    vistos = set()

    def registrar(u):
        u = u.split("?")[0].replace("https://taticobaratotododia-com-br.translate.goog/",
                                    "https://taticobaratotododia.com.br/")
        if not re.search(r"/uploads/202[5-9]/\d{2}/[^\"'<>]+\.(?:jpe?g|png|webp)$", u, re.I):
            return
        if re.search(r"-\d{2,4}x\d{2,4}\.", u):
            return
        if re.search(r"BANNER-VAGAS|BANNER-BEM-VINDO|BANNER-TATICO|BANNER-1000|BaB_Ype", u, re.I):
            return
        if u not in vistos:
            vistos.add(u)
            achados.append({"url": u, "ctx": "Encarte Tatico Goiânia"})

    fontes_html = [
        "https://taticobaratotododia.com.br/gyn/tabloide/",
        "https://taticobaratotododia.com.br/gyn/ofertas/",
        "https://taticobaratotododia-com-br.translate.goog/gyn/tabloide/?_x_tr_sl=auto&_x_tr_tl=pt&_x_tr_hl=pt-BR",
        "https://taticobaratotododia-com-br.translate.goog/gyn/ofertas/?_x_tr_sl=auto&_x_tr_tl=pt&_x_tr_hl=pt-BR",
    ]
    for u in fontes_html:
        try:
            req = urllib.request.Request(u, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=20) as r:
                html = r.read().decode("utf-8", "replace")
            for m in re.findall(r"https?://[a-zA-Z0-9./_~:-]+/uploads/202[5-9]/[0-9]{2}/[a-zA-Z0-9._-]+\.(?:jpe?g|png|webp)", html, re.I):
                registrar(m)
        except Exception:
            pass

    fontes_api = [
        "https://taticobaratotododia.com.br/gyn/wp-json/wp/v2/media?per_page=20",
        "https://taticobaratotododia-com-br.translate.goog/gyn/wp-json/wp/v2/media?per_page=20&_x_tr_sl=auto&_x_tr_tl=pt&_x_tr_hl=pt-BR",
    ]
    for u in fontes_api:
        if achados:
            break
        try:
            req = urllib.request.Request(u, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=20) as r:
                itens = json.loads(r.read().decode("utf-8", "replace"))
            if isinstance(itens, list):
                for it in itens:
                    if isinstance(it, dict) and it.get("source_url"):
                        registrar(str(it["source_url"]))
        except Exception:
            pass

    return achados


def parte_imagem(tipo, corpo):
    return {"inline_data": {"mime_type": tipo, "data": base64.b64encode(corpo).decode("ascii")}}


def fechar_avisos_e_cookies(page):
    for texto in ["Aceitar", "Entendi", "Concordo", "Aceito", "Continuar", "Fechar"]:
        try:
            btn = page.get_by_role("button", name=re.compile(f"^{texto}", re.I)).first
            if btn.count() > 0 and btn.is_visible():
                btn.click(timeout=1000)
                page.wait_for_timeout(500)
                break
        except Exception:
            pass


def ler_telas(page, nome, url, run, lidos, hoje):
    chave = f"tela:{nome}:{hoje}"
    if chave in lidos:
        return []
    try:
        png = page.screenshot(type="jpeg", quality=75)
        res = ler_com_ia([{"text": PROMPT}, parte_imagem("image/jpeg", png)], run)
        if res:
            lidos[chave] = hoje
            return res
    except Exception as e:
        log(f"  ! leitura do print: {str(e)[:150]}")
    return []


def coletar_loja(page, loja, estado, run, hoje, forcar_releitura=False):
    nome, url = loja["nome"], loja["url"]
    lidos = estado["lidos"]
    resumo = {"imagens": 0, "imagens_novas": 0, "imagens_lidas": 0, "ofertas": 0}
    ofertas = []
    chamadas_antes = run["chamadas"]

    if forcar_releitura:
        log(f"  * {nome} ainda está sem ofertas no CSV; forçando leitura completa dos encartes...")

    cache_rede = {}
    def salvar_resposta(res):
        try:
            u = res.url
            if res.status == 200 and any(ext in u.lower() for ext in [".jpg", ".jpeg", ".png", ".webp"]):
                ct = res.headers.get("content-type") or "image/jpeg"
                corpo = res.body()
                if len(corpo) >= 8000:
                    cache_rede[u] = (ct, corpo)
        except Exception:
            pass
    page.on("response", salvar_resposta)

    texto = ""
    imagens = []

    urls_visitar = [url] + list(loja.get("urls_extras") or [])
    for u_pag in urls_visitar:
        try:
            page.goto(u_pag, wait_until="domcontentloaded", timeout=60000)
            try:
                page.wait_for_load_state("networkidle", timeout=15000)
            except PWTimeout:
                pass

            if "assai.com.br" in u_pag:
                try:
                    page.wait_for_function(
                        "() => (window.Drupal && window.Drupal.settings && window.Drupal.settings.assai && "
                        "window.Drupal.settings.assai.ofertasJson && window.Drupal.settings.assai.ofertasJson.length > 0) || "
                        "document.querySelectorAll('.ofertas-slider img').length > 0",
                        timeout=15000
                    )
                    page.wait_for_timeout(1000)
                except Exception:
                    pass

            fechar_avisos_e_cookies(page)
            page.evaluate(JS_ROLAR)

            t_pag = page.inner_text("body")
            if t_pag:
                texto += "\n" + t_pag
            imgs_pag = page.evaluate(JS_IMAGENS)
            if imgs_pag:
                imagens.extend(imgs_pag)

            for frame in page.frames:
                if frame != page.main_frame:
                    try:
                        imgs_frame = frame.evaluate(JS_IMAGENS)
                        if imgs_frame:
                            imagens.extend(imgs_frame)
                        t_frame = frame.inner_text("body")
                        if t_frame and len(t_frame) > 100:
                            texto += "\n" + t_frame
                    except Exception:
                        pass
        except Exception as e:
            log(f"  ! Aviso ao abrir {u_pag}: {str(e)[:120]}")

    if nome == "Tatico":
        imagens = [i for i in imagens if re.search(r"/uploads/202[5-9]/", i.get("url") or "")]
        if not imagens:
            log("  ! Buscando encartes do Tatico Goiânia via rota alternativa (anti-bloqueio)...")
            imagens = descobrir_imagens_tatico()

    vistos_urls = set()
    imagens_unicas = []
    for i in imagens:
        u = i.get("url")
        if u and u not in vistos_urls:
            vistos_urls.add(u)
            imagens_unicas.append(i)
    imagens = imagens_unicas

    if loja.get("excluir_contexto"):
        rx = re.compile(loja["excluir_contexto"], re.I)
        imagens = [i for i in imagens if not rx.search(i.get("ctx") or "")]
    if loja.get("excluir_url"):
        rx_u = re.compile(loja["excluir_url"], re.I)
        imagens = [i for i in imagens if not rx_u.search(urllib.parse.unquote(i.get("url") or ""))]

    resumo["imagens"] = len(imagens)
    log(f"  texto: {len(texto)} caracteres, {texto.count('R$')} símbolos R$; imagens candidatas: {len(imagens)}")

    # 1) Texto da página
    tem_texto = texto.count("R$") >= 5
    if tem_texto:
        chave = f"texto:{nome}:{hashlib.sha1(texto.encode('utf-8')).hexdigest()[:16]}"
        if forcar_releitura or chave not in lidos:
            try:
                res = ler_com_ia([{"text": PROMPT + "\n\nTexto da página:\n" + texto[:25000]}], run)
            except Exception as e:
                log(f"  ! leitura do texto: {str(e)[:150]}")
                res = None
            if res is not None:
                if res:
                    lidos[chave] = hoje
                ofertas += [(p, m, v, val, url) for p, m, v, val in res]

    # 2) Imagens de encarte
    if forcar_releitura:
        novas = list(imagens)
    else:
        novas = [i for i in imagens if "img:" + i["url"] not in lidos]

    resumo["imagens_novas"] = len(novas)
    baixadas = 0
    lote, lote_urls, bytes_lote = [], [], 0

    def enviar_lote():
        nonlocal lote, lote_urls, bytes_lote
        if not lote:
            return "ok"
        partes = [{"text": PROMPT_LOTE if len(lote) > 1 else PROMPT}] + lote
        urls_lote = lote_urls
        lote, lote_urls, bytes_lote = [], [], 0
        try:
            res = ler_com_ia(partes, run)
        except Exception as e:
            log(f"  ! leitura do lote: {str(e)[:150]}")
            return "falha"
        if res is None:
            return "falha"
        if res:
            for u in urls_lote:
                lidos["img:" + u] = hoje
        resumo["imagens_lidas"] += len(urls_lote)
        ofertas.extend((p, m, v, val, url) for p, m, v, val in res)
        return "ok"

    for img in novas:
        if not lote and (run["parar"] or run["chamadas"] - chamadas_antes >= LIMITE_POR_LOJA):
            break
        try:
            baixada = baixar_imagem(page, img["url"], url, cache_rede)
        except Exception as e:
            log(f"  ! imagem {img['url'][-60:]}: {str(e)[:150]}")
            continue
        if baixada is None:
            continue
        baixadas += 1
        tipo, corpo = baixada
        if lote and bytes_lote + len(corpo) > 10 * 1024 * 1024:
            enviar_lote()
        lote.append(parte_imagem(tipo, corpo))
        lote_urls.append(img["url"])
        bytes_lote += len(corpo)
        if len(lote) >= LOTE_IMAGENS:
            enviar_lote()
    enviar_lote()

    # 3) Plano B: prints da página (apenas se não achou imagens de encarte)
    if not ofertas and not tem_texto and not imagens:
        if len(texto.strip()) > 300:
            ofertas += [(p, m, v, val, url) for p, m, v, val in ler_telas(page, nome, url, run, lidos, hoje)]

    resumo["ofertas"] = len(ofertas)
    return resumo, ofertas


# ---------------------------------------------------------------- arquivos
def carregar_estado():
    try:
        e = json.loads((DADOS / "estado.json").read_text("utf-8"))
        if isinstance(e.get("lidos"), dict):
            lixo = re.compile(r"maskot-404|feed\.png|produto-assets-vipcommerce|/250x250/", re.I)
            e["lidos"] = {k: v for k, v in e["lidos"].items() if not lixo.search(k)}
            return e
    except Exception:
        pass
    return {"lidos": {}}


def podar_estado(estado, hoje):
    limite = (datetime.fromisoformat(hoje) - timedelta(days=90)).date().isoformat()
    estado["lidos"] = {k: v for k, v in estado["lidos"].items() if str(v) >= limite}


def ler_csv():
    caminho = DADOS / "ofertas.csv"
    if not caminho.exists():
        return []
    with open(caminho, newline="", encoding="utf-8") as f:
        return [dict(l) for l in csv.DictReader(f)]


def gravar_csv(linhas):
    with open(DADOS / "ofertas.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=CAMPOS)
        w.writeheader()
        for l in linhas:
            w.writerow({c: l.get(c, "") for c in CAMPOS})


def mesclar(existentes, novas, hoje):
    """Remove ofertas expiradas, com mais de DIAS_HISTORICO dias ou antigas de mercados atualizados."""
    limite = (datetime.fromisoformat(hoje) - timedelta(days=DIAS_HISTORICO)).date().isoformat()
    mercados_atualizados = {l.get("supermercado") for l in novas if l.get("supermercado")}
    vistos, saida = set(), []

    for l, eh_existente in [(x, True) for x in existentes] + [(x, False) for x in novas]:
        data_l = str(l.get("data", ""))
        validade_l = str(l.get("validade", "")).strip()
        mercado_l = l.get("supermercado", "")
        if data_l < limite:
            continue
        if validade_l and re.match(r"^\d{4}-\d{2}-\d{2}$", validade_l) and validade_l < hoje:
            continue
        if eh_existente and mercado_l in mercados_atualizados and data_l < hoje:
            continue
        chave = (data_l, mercado_l, str(l.get("produto", "")).strip().lower(), str(l.get("preco", "")))
        if chave in vistos:
            continue
        vistos.add(chave)
        saida.append({
            "data": data_l,
            "supermercado": mercado_l,
            "produto": l.get("produto", ""),
            "marca": l.get("marca", ""),
            "preco": l.get("preco", ""),
            "validade": validade_l,
            "link": l.get("link", ""),
            "id_item_estoque": l.get("id_item_estoque", ""),
        })

    saida.sort(key=lambda l: (l["data"], l["supermercado"], l["produto"]))
    return saida


def carregar_itens_estoque_firestore():
    """Lê os itens cadastrados no estoque (casas/familia/products e fallback estoque) no Firestore."""
    cred_raw = (os.environ.get("FIREBASE_CREDENTIALS") or "").strip()
    if not cred_raw:
        return []
    try:
        import firebase_admin
        from firebase_admin import credentials, firestore
        cred_dict = json.loads(cred_raw)
        if not firebase_admin._apps:
            firebase_admin.initialize_app(credentials.Certificate(cred_dict))
        db = firestore.client()
        casa_ref = db.collection("casas").document("familia")
        itens = {}
        for col_nome in ("products", "estoque"):
            try:
                for doc in casa_ref.collection(col_nome).stream():
                    d = doc.to_dict() or {}
                    nome = str(d.get("name") or d.get("nome") or "").strip()
                    if nome and doc.id not in itens:
                        itens[doc.id] = {"id": doc.id, "nome": nome}
            except Exception as e_col:
                log(f"  ! leitura coleção {col_nome}: {str(e_col)[:120]}")
        return list(itens.values())
    except Exception as e:
        log(f"  ! estoque Firestore indisponível para cruzamento: {str(e)[:150]}")
        return []


def cruzar_nomes_com_estoque(novas, run):
    """Vincula id_item_estoque às ofertas raspadas usando Gemini API (JSON estruturado)."""
    if not novas or run.get("parar"):
        return
    itens_estoque = carregar_itens_estoque_firestore()
    if not itens_estoque:
        return

    nomes_pendentes = list(dict.fromkeys(
        str(l.get("produto", "")).strip()
        for l in novas
        if str(l.get("produto", "")).strip() and not l.get("id_item_estoque")
    ))
    if not nomes_pendentes:
        return

    estoque_txt = json.dumps(itens_estoque, ensure_ascii=False)
    mapa_ids = {}
    valid_ids = {it["id"] for it in itens_estoque}

    for i in range(0, len(nomes_pendentes), 80):
        if run.get("parar") or run.get("chamadas", 0) >= LIMITE_CHAMADAS:
            break
        if time.time() - run.get("inicio", time.time()) > TEMPO_MAX:
            break
        lote_nomes = nomes_pendentes[i:i + 80]
        prompt = (
            "Você faz correspondência entre nomes de ofertas de supermercado (frequentemente abreviados ou com marcas) "
            "e itens do estoque doméstico.\n\n"
            f"ITENS DO ESTOQUE (id e nome):\n{estoque_txt}\n\n"
            f"NOMES DAS OFERTAS:\n{json.dumps(lote_nomes, ensure_ascii=False)}\n\n"
            'Responda APENAS um JSON no formato: '
            '{"matches": [{"produto_oferta": "nome exato da oferta", "id_item_estoque": "id correspondente ou string vazia"}]}.\n'
            "Regras:\n"
            "- Vincule mesmo quando houver abreviação, marca diferente ou variação de peso próxima, desde que seja claramente o mesmo produto.\n"
            "- Use \"\" em id_item_estoque se não houver correspondência clara com nenhum item do estoque.\n"
            "- Inclua todos os nomes da lista de ofertas."
        )
        try:
            if run.get("chamadas", 0) > 0:
                time.sleep(PAUSA)
            run["chamadas"] = run.get("chamadas", 0) + 1
            resp = chamar_gemini([{"text": prompt}])
            matches = resp.get("matches") if isinstance(resp, dict) else (resp if isinstance(resp, list) else [])
            for m in matches or []:
                if not isinstance(m, dict):
                    continue
                p_of = str(m.get("produto_oferta") or "").strip()
                id_est = str(m.get("id_item_estoque") or "").strip()
                if p_of and id_est in valid_ids:
                    mapa_ids[p_of] = id_est
        except Exception as e:
            log(f"  ! cruzamento IA com estoque: {str(e)[:150]}")
            break

    vinculados = 0
    for l in novas:
        if not l.get("id_item_estoque"):
            id_match = mapa_ids.get(str(l.get("produto", "")).strip(), "")
            if id_match:
                l["id_item_estoque"] = id_match
                vinculados += 1
            else:
                l["id_item_estoque"] = ""
    if vinculados:
        log(f"  -> Cruzamento IA vinculou {vinculados} oferta(s) ao estoque.")


def gravar_resultados(estado, novas, resumo, run, hoje):
    podar_estado(estado, hoje)
    (DADOS / "estado.json").write_text(json.dumps(estado, ensure_ascii=False, indent=1), "utf-8")
    gravar_csv(mesclar(ler_csv(), novas, hoje))
    (DADOS / "ultima-execucao.json").write_text(json.dumps({
        "quando": datetime.now(FUSO).isoformat(timespec="seconds"),
        "chamadas_ia": run["chamadas"],
        "limite_atingido": run["chamadas"] >= LIMITE_CHAMADAS,
        "parou_por_tempo": time.time() - run["inicio"] > TEMPO_MAX,
        "erro_ia": run.get("erro_ia", ""),
        "ofertas_novas": len(novas),
        "lojas": resumo,
    }, ensure_ascii=False, indent=1), "utf-8")


def main():
    if not os.environ.get("GEMINI_API_KEY"):
        log("ERRO: crie o segredo GEMINI_API_KEY no repositório (Settings > Secrets and variables > Actions).")
        return 1
    DADOS.mkdir(exist_ok=True)
    hoje = hoje_iso()
    estado = carregar_estado()
    existentes = mesclar(ler_csv(), [], hoje)
    mercados_com_oferta = {l.get("supermercado") for l in existentes if l.get("supermercado")}

    run = {"chamadas": 0, "parar": False, "erro_ia": "", "erros_consecutivos": 0, "inicio": time.time()}
    novas, resumo = [], {}

    with sync_playwright() as pw:
        navegador = pw.chromium.launch(
            args=["--no-sandbox", "--disable-blink-features=AutomationControlled"]
        )
        contexto = navegador.new_context(
            locale="pt-BR", timezone_id="America/Sao_Paulo",
            viewport={"width": VIEW_W, "height": 900}, user_agent=USER_AGENT,
            extra_http_headers={"Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7"}
        )
        contexto.add_init_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined})")

        for loja in LOJAS:
            log(f"== {loja['nome']} ({loja['url']})")
            page = contexto.new_page()
            forcar = loja["nome"] not in mercados_com_oferta
            try:
                resumo[loja["nome"]], ofertas = coletar_loja(
                    page, loja, estado, run, hoje, forcar_releitura=forcar
                )
                for produto, marca, preco, validade, link in ofertas:
                    novas.append({
                        "data": hoje,
                        "supermercado": loja["nome"],
                        "produto": produto,
                        "marca": marca,
                        "preco": f"{preco:.2f}",
                        "validade": validade,
                        "link": link,
                        "id_item_estoque": "",
                    })
                    mercados_com_oferta.add(loja["nome"])
                log(f"  -> {resumo[loja['nome']]}")
            except Exception as e:
                resumo[loja["nome"]] = {"erro": str(e)[:200]}
                log(f"  ! ERRO: {str(e)[:300]}")
            finally:
                page.close()
                gravar_resultados(estado, novas, resumo, run, hoje)
        navegador.close()

    cruzar_nomes_com_estoque(novas, run)
    gravar_resultados(estado, novas, resumo, run, hoje)
    log(f"Concluído: {len(novas)} oferta(s) lida(s), {run['chamadas']} chamada(s) à IA.")

    if run.get("erro_ia") and not novas:
        return 1
    if resumo and all("erro" in r for r in resumo.values()):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
