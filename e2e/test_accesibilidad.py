"""Accesibilidad y UX de la landing, las fichas y las páginas de error.

Comprueba lo que un lector de pantalla, el teclado, un móvil pequeño o la preferencia de movimiento
reducido necesitan. axe-core aplica WCAG 2.0/2.1/2.2 A y AA más las buenas prácticas; el resto son
comprobaciones propias de lo que axe no mide (orden de tabulación, foco visible, reflujo...).

Los códigos J45 y descendientes los carga backend/priv/repo/e2e_seeds.exs.
"""

import random
import re

import pytest
import requests
from axe_playwright_python.sync_playwright import Axe
from playwright.sync_api import Page, expect

from conftest import FRONTEND

REGLAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]
NAVEGADOR = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0 Safari/537.36"
)
ESCRITORIO = (1280, 900)
MOVIL = (390, 844)


@pytest.fixture(autouse=True)
def ip_propia(pagina):
    """IP propia por test: el proxy limita a 10 fichas por minuto y por IP a los anónimos."""
    ip = f"10.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"
    pagina.route(
        f"{FRONTEND}/**",
        lambda ruta, peticion: ruta.continue_(headers={**peticion.headers, "x-forwarded-for": ip}),
    )
    pagina.ip = ip
    yield ip


def auditar(pagina: Page, donde: str) -> None:
    resultado = Axe().run(pagina, options={"runOnly": {"type": "tag", "values": REGLAS}})
    violaciones = resultado.response["violations"]
    detalle = "\n".join(
        f"  [{v['impact']}] {v['id']}: {v['help']}\n"
        + "\n".join(f"      {n['target']}" for n in v["nodes"][:4])
        for v in violaciones
    )
    assert not violaciones, f"{donde}: {len(violaciones)} violaciones de accesibilidad\n{detalle}"


# --- Páginas y estados que se auditan ---------------------------------------------------------


def landing(pagina):
    pagina.goto(f"{FRONTEND}/", wait_until="networkidle")


def landing_con_resultados(pagina):
    landing(pagina)
    pagina.get_by_role("searchbox").fill("asma")
    pagina.locator("#lp-results a").first.wait_for()


def landing_faq_abierto(pagina):
    landing(pagina)
    pagina.get_by_text("¿Tengo que registrarme para usar Clicoder?").click()


def ficha(pagina):
    pagina.goto(f"{FRONTEND}/codes/J45", wait_until="networkidle")
    pagina.get_by_role("tree").wait_for()


def ficha_con_sustancias(pagina):
    pagina.goto(f"{FRONTEND}/codes/T40.2X1", wait_until="networkidle")
    pagina.get_by_role("heading", name=re.compile("Sustancias")).wait_for()


def ficha_con_arbol_expandido(pagina):
    ficha(pagina)
    pagina.get_by_role("treeitem").filter(has_text="J45.3").last.get_by_role("button").first.click()
    pagina.get_by_text("Asma leve persistente, sin complicación").wait_for()


def ficha_inexistente(pagina):
    pagina.goto(f"{FRONTEND}/codes/ZZZ99", wait_until="networkidle")


def pagina_inexistente(pagina):
    pagina.goto(f"{FRONTEND}/esto-no-existe", wait_until="networkidle")


def acceso_app(pagina):
    pagina.goto(f"{FRONTEND}/app", wait_until="networkidle")


def legal_aviso(pagina):
    pagina.goto(f"{FRONTEND}/aviso-legal", wait_until="networkidle")


def legal_privacidad(pagina):
    pagina.goto(f"{FRONTEND}/privacidad", wait_until="networkidle")


def legal_cookies(pagina):
    pagina.goto(f"{FRONTEND}/cookies", wait_until="networkidle")


ESTADOS = [
    landing,
    landing_con_resultados,
    landing_faq_abierto,
    ficha,
    ficha_con_arbol_expandido,
    ficha_con_sustancias,
    ficha_inexistente,
    pagina_inexistente,
    acceso_app,
    legal_aviso,
    legal_privacidad,
    legal_cookies,
]


class TestAxe:
    @pytest.mark.parametrize("estado", ESTADOS, ids=lambda f: f.__name__)
    @pytest.mark.parametrize("tam", [ESCRITORIO, MOVIL], ids=["escritorio", "movil"])
    def test_sin_violaciones_wcag_aa(self, pagina, estado, tam):
        pagina.set_viewport_size({"width": tam[0], "height": tam[1]})
        estado(pagina)
        auditar(pagina, f"{estado.__name__} {tam[0]}px")


# --- Estructura -------------------------------------------------------------------------------


class TestEstructura:
    @pytest.mark.parametrize("estado", [landing, ficha, ficha_inexistente, pagina_inexistente], ids=lambda f: f.__name__)
    def test_idioma_titulo_viewport_y_un_h1(self, pagina, estado):
        estado(pagina)
        assert pagina.locator("html").get_attribute("lang") == "es"
        assert 5 <= len(pagina.title()) <= 75, pagina.title()
        viewport = pagina.locator('meta[name="viewport"]').get_attribute("content")
        assert "user-scalable=no" not in viewport and "maximum-scale=1" not in viewport, (
            "el viewport no debe impedir el zoom"
        )
        assert pagina.locator("h1").count() == 1
        assert pagina.locator("main").count() == 1

    def test_la_jerarquia_de_encabezados_no_salta_niveles(self, pagina):
        landing(pagina)
        niveles = pagina.eval_on_selector_all(
            "h1,h2,h3,h4", "els => els.map(e => Number(e.tagName[1]))"
        )
        for anterior, actual in zip(niveles, niveles[1:]):
            assert actual - anterior <= 1, f"salto de h{anterior} a h{actual}: {niveles}"

    def test_los_enlaces_de_anclas_apuntan_a_algo_que_existe(self, pagina):
        landing(pagina)
        anclas = pagina.eval_on_selector_all(
            'a[href^="#"]', "els => els.map(e => e.getAttribute('href').slice(1))"
        )
        assert anclas
        for ancla in set(anclas):
            assert pagina.locator(f"#{ancla}").count() == 1, f"#{ancla} no existe"

    def test_los_controles_decorativos_no_se_anuncian(self, pagina):
        landing(pagina)
        assert pagina.locator("svg.lp-mk").first.get_attribute("aria-hidden") is not None
        assert pagina.locator("h2:visible").count() >= 5


# --- Teclado y foco ---------------------------------------------------------------------------


def foco_actual(pagina: Page) -> dict:
    return pagina.evaluate(
        """() => {
            const e = document.activeElement;
            const s = getComputedStyle(e);
            const r = e.getBoundingClientRect();
            return {
                tag: e.tagName, texto: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40),
                enMain: !!e.closest('main'), id: e.id,
                outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0,
                sombra: s.boxShadow !== 'none',
                visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight,
            };
        }"""
    )


class TestTeclado:
    def test_el_primer_tab_ofrece_saltar_al_contenido(self, pagina):
        landing(pagina)
        pagina.keyboard.press("Tab")
        f = foco_actual(pagina)
        assert "Saltar al contenido" in f["texto"] and f["visible"], f
        pagina.keyboard.press("Enter")
        pagina.keyboard.press("Tab")
        assert foco_actual(pagina)["enMain"], "tras saltar, el foco debe estar dentro de <main>"

    def test_todo_lo_que_recibe_foco_lo_muestra(self, pagina):
        landing(pagina)
        sin_foco_visible = []
        for _ in range(25):
            pagina.keyboard.press("Tab")
            f = foco_actual(pagina)
            if not (f["outline"] or f["sombra"]):
                sin_foco_visible.append(f)
        assert not sin_foco_visible, f"sin indicador de foco: {sin_foco_visible}"

    def test_el_buscador_se_alcanza_y_se_usa_solo_con_teclado(self, pagina):
        landing(pagina)
        for _ in range(60):
            pagina.keyboard.press("Tab")
            if foco_actual(pagina)["id"] == "lp-q":
                break
        else:
            pytest.fail("el buscador no es alcanzable con Tab")
        pagina.keyboard.type("asma")
        pagina.locator("#lp-results a").first.wait_for()
        pagina.keyboard.press("Tab")
        f = foco_actual(pagina)
        assert f["tag"] == "A", f
        pagina.keyboard.press("Enter")
        pagina.wait_for_url(re.compile("/codes/J45"))

    def test_el_faq_se_abre_con_teclado(self, pagina):
        landing(pagina)
        resumen = pagina.get_by_text("¿Tengo que registrarme para usar Clicoder?")
        resumen.focus()
        pagina.keyboard.press("Enter")
        expect(pagina.get_by_text("El buscador de códigos y la navegación por el catálogo son gratuitos")).to_be_visible()

    def test_el_arbol_se_maneja_con_flechas(self, pagina):
        ficha(pagina)
        boton = pagina.get_by_role("treeitem").filter(has_text="J45.3").last.get_by_role("button").first
        boton.focus()
        pagina.keyboard.press("ArrowRight")
        pagina.get_by_text("Asma leve persistente, sin complicación").wait_for()
        pagina.keyboard.press("ArrowDown")
        assert foco_actual(pagina)["tag"] == "A"
        pagina.keyboard.press("ArrowUp")
        assert foco_actual(pagina)["tag"] == "BUTTON"
        pagina.keyboard.press("ArrowLeft")
        expect(pagina.get_by_text("Asma leve persistente, sin complicación")).to_have_count(0)

    def test_escape_no_deja_atrapado_el_foco(self, pagina):
        landing(pagina)
        pagina.get_by_role("searchbox").focus()
        for _ in range(3):
            pagina.keyboard.press("Tab")
        assert foco_actual(pagina)["tag"] != "BODY"


# --- Móvil, reflujo y movimiento --------------------------------------------------------------


class TestResponsive:
    @pytest.mark.parametrize("estado", [landing, ficha, pagina_inexistente, acceso_app, legal_privacidad, legal_cookies], ids=lambda f: f.__name__)
    def test_reflujo_a_320_px_sin_scroll_horizontal(self, pagina, estado):
        pagina.set_viewport_size({"width": 320, "height": 640})
        estado(pagina)
        ancho = pagina.evaluate("document.documentElement.scrollWidth")
        assert ancho <= 320, f"{estado.__name__}: desbordamiento horizontal ({ancho}px)"

    def test_los_botones_principales_son_tocables_en_movil(self, pagina):
        pagina.set_viewport_size({"width": 390, "height": 844})
        landing(pagina)
        for zona, nombre in ((".lp-hero", "Empezar ahora"), (".lp-final", "Crear cuenta")):
            caja = pagina.locator(zona).get_by_role("link", name=re.compile(nombre)).first.bounding_box()
            assert caja["height"] >= 44, f"«{nombre}» mide {caja['height']}px de alto (mínimo 44)"
        caja = pagina.get_by_role("searchbox").bounding_box()
        assert caja["height"] >= 44, f"el buscador mide {caja['height']}px de alto"

    def test_el_texto_no_baja_de_11px(self, pagina):
        pagina.set_viewport_size({"width": 390, "height": 844})
        landing(pagina)
        pequenos = pagina.evaluate(
            """() => [...document.querySelectorAll('main *, footer *')]
                .filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
                .filter(e => parseFloat(getComputedStyle(e).fontSize) < 11)
                .map(e => e.className + ':' + getComputedStyle(e).fontSize).slice(0, 5)"""
        )
        assert not pequenos, f"texto demasiado pequeño: {pequenos}"

    def test_con_movimiento_reducido_no_hay_animaciones(self, pagina):
        pagina.emulate_media(reduced_motion="reduce")
        landing(pagina)
        assert pagina.locator(".lp-float").first.evaluate("e => getComputedStyle(e).animationName") == "none"
        pagina_inexistente(pagina)
        assert pagina.locator(".lp-ecg circle").evaluate("e => getComputedStyle(e).animationName") == "none"
        assert pagina.locator(".lp-ecg path").evaluate("e => getComputedStyle(e).animationName") == "none"

    def test_con_movimiento_normal_las_animaciones_funcionan(self, pagina):
        pagina.emulate_media(reduced_motion="no-preference")
        landing(pagina)
        assert pagina.locator(".lp-float").first.evaluate("e => getComputedStyle(e).animationName") != "none"
        pagina_inexistente(pagina)
        assert pagina.locator(".lp-ecg path").evaluate("e => getComputedStyle(e).animationName") != "none"


# --- Páginas de error -------------------------------------------------------------------------


def pedir(ruta: str, ip: str, ua: str = NAVEGADOR, accept: str = "text/html", **kw):
    cabeceras = {"User-Agent": ua, "X-Forwarded-For": ip, "Accept": accept}
    return requests.get(f"{FRONTEND}{ruta}", headers=cabeceras, timeout=15, **kw)


class TestPaginasDeError:
    def test_404_general_tiene_estado_real_y_tematica(self, pagina):
        r = pedir("/esto-no-existe", pagina.ip)
        assert r.status_code == 404
        assert "Sin constantes" in r.text and "Página no encontrada" in r.text
        assert 'name="robots" content="noindex' in r.text
        pagina_inexistente(pagina)
        expect(pagina.get_by_role("heading", level=1)).to_contain_text("Sin constantes")
        expect(pagina.get_by_role("link", name="Volver al inicio →")).to_be_visible()

    def test_404_incluye_un_buscador_que_funciona(self, pagina):
        pagina_inexistente(pagina)
        pagina.get_by_role("searchbox").fill("asma")
        expect(pagina.locator("#lp-results a").first).to_be_visible()

    def test_404_de_ficha_nombra_el_codigo_buscado(self, pagina):
        r = pedir("/codes/ZZZ99", pagina.ip)
        assert r.status_code == 404
        ficha_inexistente(pagina)
        expect(pagina.get_by_role("heading", level=1)).to_contain_text("no figura en la clasificación")
        expect(pagina.locator("main")).to_contain_text("ZZZ99")

    def test_429_para_navegadores_es_una_pagina_con_tematica(self, pagina):
        estados = [pedir("/codes/J45", pagina.ip) for _ in range(12)]
        ultimo = estados[-1]
        assert [r.status_code for r in estados[:10]] == [200] * 10
        assert ultimo.status_code == 429
        assert "text/html" in ultimo.headers["content-type"]
        assert int(ultimo.headers["Retry-After"]) > 0
        assert "respira hondo" in ultimo.text and "Reintentar" in ultimo.text
        assert 'http-equiv="refresh"' not in ultimo.text, "una recarga automática incumple WCAG 2.2.1"
        assert ultimo.headers.get("cache-control") == "no-store"

    def test_429_para_clientes_que_no_piden_html_sigue_siendo_texto_plano(self, pagina):
        for _ in range(11):
            pedir("/codes/J45", pagina.ip, accept="application/json")
        r = pedir("/codes/J45", pagina.ip, accept="application/json")
        assert r.status_code == 429 and r.text == "Too Many Requests"

    def test_403_para_clientes_automatizados_explica_el_motivo(self, pagina):
        r = pedir("/codes/J45", pagina.ip, ua="curl/8.4.0")
        assert r.status_code == 403
        assert "Cliente automatizado no autorizado" in r.text
        landing(pagina)

    def test_la_pagina_429_pasa_axe(self, pagina):
        for _ in range(11):
            pedir("/codes/J45", pagina.ip)
        # Navegador real con la IP ya sin cuota: la página de límite se ve y es accesible.
        pagina.goto(f"{FRONTEND}/codes/J45")
        expect(pagina.get_by_role("heading", level=1)).to_contain_text("respira hondo")
        auditar(pagina, "pagina 429")
