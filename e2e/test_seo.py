"""SEO, árbol de códigos y protección anti-scraping de las fichas /codes/*.

Los códigos de ejemplo (J45 y descendientes) los carga backend/priv/repo/e2e_seeds.exs.
"""

import json
import random
import re

import requests

import pytest

from conftest import BACKEND, FRONTEND, iniciar_sesion

NAVEGADOR = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0 Safari/537.36"
)
GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"


def ip_nueva() -> str:
    # El proxy cuenta por último salto de X-Forwarded-For (en producción lo pone Traefik). Cada test
    # usa su propia IP para no compartir la cuota de 10 peticiones por minuto de los anónimos.
    return f"10.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"


IP_ACTUAL = {"ip": ip_nueva()}


@pytest.fixture(autouse=True)
def ip_propia(pagina):
    """IP propia por test, tanto para `requests` como para el navegador (solo hacia el frontend)."""
    IP_ACTUAL["ip"] = ip_nueva()
    ip = IP_ACTUAL["ip"]
    pagina.route(
        f"{FRONTEND}/**",
        lambda ruta: ruta.continue_(headers={**ruta.request.headers, "x-forwarded-for": ip}),
    )
    yield ip


def pedir(ruta: str, ua: str = NAVEGADOR, ip: str | None = None, **kw) -> requests.Response:
    cabeceras = {"User-Agent": ua, "X-Forwarded-For": ip or IP_ACTUAL["ip"]}
    return requests.get(f"{FRONTEND}{ruta}", headers=cabeceras, timeout=15, **kw)


def meta(html: str, propiedad: str) -> str:
    m = re.search(rf'<meta (?:property|name)="{re.escape(propiedad)}" content="([^"]*)"', html)
    assert m, f"falta la meta {propiedad}"
    return m.group(1)


class TestFichaIndexable:
    def test_la_ficha_se_sirve_con_metadatos_en_el_html(self, pagina):
        html = pedir("/codes/J45").text
        assert "<title>J45 · Asma – Código CIE-10" in html
        assert "Incluye" in meta(html, "description")
        assert re.search(r'<link rel="canonical" href="[^"]*/codes/J45"', html)
        assert meta(html, "og:title").startswith("J45 · Asma")
        assert meta(html, "twitter:card") == "summary_large_image"
        assert "/codes/J45/opengraph-image" in meta(html, "og:image")
        pagina.goto(f"{FRONTEND}/codes/J45")
        pagina.get_by_role("tree").wait_for()

    def test_el_json_ld_describe_el_codigo_y_las_migas(self, pagina):
        html = pedir("/codes/J45").text
        bloque = re.search(r'application/ld\+json">(.*?)</script>', html, re.S).group(1)
        datos = json.loads(bloque)
        assert datos[0]["@type"] == "MedicalCode"
        assert datos[0]["codeValue"] == "J45"
        assert datos[1]["@type"] == "BreadcrumbList"
        pagina.goto(f"{FRONTEND}/codes/J45")
        pagina.get_by_role("tree").wait_for()

    def test_la_imagen_opengraph_es_un_png(self, pagina):
        r = pedir("/codes/J45/opengraph-image")
        assert r.status_code == 200
        assert r.headers["content-type"] == "image/png"
        assert r.content[:8] == b"\x89PNG\r\n\x1a\n"
        pagina.goto(f"{FRONTEND}/codes/J45/opengraph-image")

    def test_un_codigo_inexistente_devuelve_404_real(self, pagina):
        assert pedir("/codes/ZZZ99").status_code == 404
        pagina.goto(f"{FRONTEND}/codes/ZZZ99")

    def test_el_sitemap_lista_las_fichas(self, pagina):
        r = pedir("/sitemap/0.xml")
        assert r.status_code == 200
        assert "/codes/J45</loc>" in r.text
        pagina.goto(f"{FRONTEND}/sitemap/0.xml")

    def test_robots_veta_bots_de_ia_y_anuncia_el_sitemap(self, pagina):
        txt = pedir("/robots.txt").text
        assert "User-Agent: GPTBot" in txt
        assert "Sitemap:" in txt
        pagina.goto(f"{FRONTEND}/robots.txt")


class TestArbol:
    def test_el_arbol_muestra_ancestros_y_hijos_como_enlaces(self, pagina):
        pagina.goto(f"{FRONTEND}/codes/J45")
        arbol = pagina.get_by_role("tree")
        arbol.wait_for()
        assert arbol.get_by_role("link", name=re.compile("J45.2")).get_attribute("href") == "/codes/J45.2"
        assert arbol.get_by_role("treeitem", name=re.compile("Enfermedades del aparato")).count() >= 1

    def test_expandir_un_nodo_pide_sus_hijos(self, pagina):
        pagina.goto(f"{FRONTEND}/codes/J45")
        arbol = pagina.get_by_role("tree")
        arbol.wait_for()
        assert arbol.get_by_text("Asma leve persistente, sin complicación").count() == 0
        item = arbol.get_by_role("treeitem").filter(has_text="J45.3").last
        item.get_by_role("button").first.click()
        arbol.get_by_text("Asma leve persistente, sin complicación").wait_for()
        assert arbol.get_by_role("link", name=re.compile("J45.30")).is_visible()

    def test_navegar_a_un_hijo_actualiza_la_ficha(self, pagina):
        pagina.goto(f"{FRONTEND}/codes/J45")
        pagina.get_by_role("tree").get_by_role("link", name=re.compile("J45.2")).click()
        pagina.wait_for_url(re.compile("/codes/J45.2$"))
        pagina.get_by_text("Asma leve intermitente").first.wait_for()


class TestAntiScraping:
    def test_herramientas_de_scraping_reciben_403(self, pagina):
        for ua in ("curl/8.4.0", "python-requests/2.31.0", "Scrapy/2.11", ""):
            assert pedir("/codes/J45", ua=ua).status_code == 403, ua
        pagina.goto(f"{FRONTEND}/codes/J45")

    def test_bots_de_ia_y_otros_buscadores_reciben_403(self, pagina):
        for ua in (
            "Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com/gptbot)",
            "Mozilla/5.0 (compatible; ClaudeBot/1.0)",
            "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
        ):
            assert pedir("/codes/J45", ua=ua).status_code == 403, ua
        pagina.goto(f"{FRONTEND}/codes/J45")

    def test_un_googlebot_falso_no_pasa(self, pagina):
        # La IP de este test no resuelve a *.googlebot.com: el UA por sí solo no basta.
        assert pedir("/codes/J45", ua=GOOGLEBOT).status_code == 403
        pagina.goto(f"{FRONTEND}/codes/J45")

    def test_un_navegador_real_pasa(self, pagina):
        assert pedir("/codes/J45").status_code == 200
        pagina.goto(f"{FRONTEND}/codes/J45")

    def test_el_listado_de_codigos_del_backend_exige_token(self, pagina):
        r = requests.get(f"{BACKEND}/api/cie10/codes", timeout=15)
        assert r.status_code == 403
        pagina.goto(f"{FRONTEND}/codes/J45")


class TestLimiteDeRitmo:
    def test_un_anonimo_se_queda_sin_cuota_a_las_10_peticiones_por_minuto(self, pagina, ip_propia):
        codigos = [pedir("/codes/J45", ip=ip_propia).status_code for _ in range(12)]
        assert codigos[:10] == [200] * 10
        assert codigos[10:] == [429, 429]
        r = pedir("/codes/J45", ip=ip_propia)
        assert r.status_code == 429 and int(r.headers["Retry-After"]) > 0
        pagina.goto(f"{FRONTEND}/codes/J45")

    def test_la_cuota_es_por_ip(self, pagina, ip_propia):
        for _ in range(11):
            pedir("/codes/J45", ip=ip_propia)
        assert pedir("/codes/J45", ip=ip_propia).status_code == 429
        assert pedir("/codes/J45", ip=ip_nueva()).status_code == 200
        pagina.goto(f"{FRONTEND}/codes/J45")

    def test_un_usuario_logueado_tiene_su_propia_cuota_mas_holgada(
        self, pagina, ip_propia, cuenta_confirmada
    ):
        iniciar_sesion(pagina, cuenta_confirmada)
        pagina.get_by_role("button", name=re.compile("nuevo análisis", re.I)).first.wait_for()
        cookies = {c["name"]: c["value"] for c in pagina.context.cookies()}
        assert "cie10_session" in cookies, "el login debe dejar la cookie de sesión"

        # Más de 10 fichas desde la misma IP: la cuota anónima ya estaría agotada.
        estados = []
        for _ in range(15):
            r = pagina.context.request.get(f"{FRONTEND}/codes/J45", headers={"x-forwarded-for": ip_propia})
            estados.append(r.status)
        assert estados == [200] * 15

        # Sin cookie, la misma IP sí se bloquea: el límite depende de la sesión, no de la IP.
        anonimas = [pedir("/codes/J45", ip=ip_propia).status_code for _ in range(12)]
        assert 429 in anonimas
        pagina.goto(f"{FRONTEND}/codes/J45")

    def test_un_token_falso_no_da_la_cuota_de_logueado(self, pagina, ip_propia):
        cabeceras = {"User-Agent": NAVEGADOR, "X-Forwarded-For": ip_propia, "Cookie": "cie10_session=falso"}
        codigos = [
            requests.get(f"{FRONTEND}/codes/J45", headers=cabeceras, timeout=15).status_code
            for _ in range(12)
        ]
        assert 429 in codigos
        pagina.goto(f"{FRONTEND}/codes/J45")
