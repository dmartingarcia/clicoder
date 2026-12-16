"""Landing pública en /, y la app en /app.

Los códigos J45 y descendientes los carga backend/priv/repo/e2e_seeds.exs.
"""

import json
import re

from playwright.sync_api import expect

from conftest import FRONTEND, iniciar_sesion


class TestLanding:
    def test_la_portada_es_la_landing_y_tiene_su_contenido(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        expect(pagina.get_by_role("heading", level=1)).to_contain_text("Adjunta el informe")
        expect(pagina.get_by_role("link", name=re.compile("Empezar ahora")).first).to_be_visible()
        expect(pagina.get_by_role("heading", name="Consulta la jerarquía de cualquier código.")).to_be_visible()
        assert "Clicoder" in pagina.title()

    def test_los_metadatos_y_el_faq_estan_en_el_html(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        html = pagina.content()
        assert re.search(r'<link rel="canonical" href="https?://[^"/]+/?"', html)
        assert 'property="og:title"' in html
        bloques = re.findall(r'application/ld\+json">(.*?)</script>', html, re.S)
        datos = json.loads(bloques[0])
        faq = next(d for d in datos if d["@type"] == "FAQPage")
        assert len(faq["mainEntity"]) == 8
        # Las respuestas del FAQ son contenido visible, no solo JSON-LD.
        expect(pagina.get_by_text("¿Qué es la CIE-10?")).to_be_visible()

    def test_el_faq_se_despliega(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        pregunta = pagina.get_by_text("¿Tengo que registrarme para usar Clicoder?")
        pregunta.scroll_into_view_if_needed()
        pregunta.click()
        expect(pagina.get_by_text("El buscador de códigos y la navegación por el catálogo son gratuitos")).to_be_visible()

    def test_el_buscador_publico_encuentra_codigos_y_enlaza_a_la_ficha(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        caja = pagina.get_by_role("searchbox")
        caja.scroll_into_view_if_needed()
        caja.fill("asma")
        enlace = pagina.locator("#lp-results").get_by_role("link", name=re.compile("J45.2"))
        expect(enlace).to_be_visible()
        enlace.click()
        pagina.wait_for_url(re.compile("/codes/J45.2$"))
        expect(pagina.get_by_text("Asma leve intermitente").first).to_be_visible()

    def test_el_buscador_encuentra_una_sustancia_por_su_nombre(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        pagina.get_by_role("searchbox").fill("hidromorfona")
        fila = pagina.locator("#lp-results a").filter(has_text="hidromorfona")
        expect(fila).to_be_visible()
        expect(fila.get_by_text("Sustancia")).to_be_visible()
        fila.click()
        pagina.wait_for_url(re.compile("/codes/T40.2X1$"))

    def test_el_buscador_avisa_si_no_hay_resultados(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        pagina.get_by_role("searchbox").fill("zzzzqqq")
        expect(pagina.get_by_text("Sin resultados para «zzzzqqq».")).to_be_visible()

    def test_el_boton_principal_lleva_a_la_app_con_su_login(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        pagina.locator(".lp-hero").get_by_role("link", name=re.compile("Empezar ahora")).click()
        pagina.wait_for_url(re.compile("/app$"))
        expect(pagina.locator('input[type="email"]')).to_be_visible()

    def test_la_landing_no_se_desborda_en_movil(self, pagina):
        pagina.set_viewport_size({"width": 390, "height": 844})
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        ancho = pagina.evaluate("document.documentElement.scrollWidth")
        assert ancho <= 390, f"desbordamiento horizontal: {ancho}px"

    def test_un_usuario_con_sesion_ve_ir_a_la_app(self, pagina, cuenta_confirmada):
        iniciar_sesion(pagina, cuenta_confirmada)
        pagina.get_by_role("button", name=re.compile("nuevo análisis", re.I)).first.wait_for()
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        expect(pagina.get_by_role("link", name="Ir a la app")).to_be_visible()

    def test_robots_no_indexa_la_app_y_el_sitemap_incluye_la_landing(self, pagina):
        import requests

        ua = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"}
        robots = requests.get(f"{FRONTEND}/robots.txt", headers=ua, timeout=15).text
        assert "Disallow: /app" in robots
        sitemap = requests.get(f"{FRONTEND}/sitemap/0.xml", headers=ua, timeout=15).text
        assert re.search(r"<loc>https?://[^<]+/</loc>", sitemap) or re.search(
            r"<loc>https?://[^/<]+</loc>", sitemap
        )
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")


class TestFichaConSustancias:
    def test_la_ficha_de_un_codigo_lista_las_sustancias_que_apuntan_a_el(self, pagina):
        pagina.goto(f"{FRONTEND}/codes/T40.2X1", wait_until="networkidle")
        expect(pagina.get_by_role("heading", name=re.compile("Sustancias"))).to_be_visible()
        expect(pagina.locator("main").get_by_text("hidromorfona")).to_be_visible()

    def test_una_ficha_sin_sustancias_no_muestra_la_tarjeta(self, pagina):
        pagina.goto(f"{FRONTEND}/codes/J45", wait_until="networkidle")
        pagina.get_by_role("tree").wait_for()
        expect(pagina.get_by_role("heading", name=re.compile("Sustancias"))).to_have_count(0)

    def test_buscar_la_sustancia_lleva_a_su_ficha_donde_aparece(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        pagina.get_by_role("searchbox").fill("hidromorfona")
        pagina.locator("#lp-results a").first.click()
        pagina.wait_for_url(re.compile("/codes/T40.2X1$"))
        expect(pagina.locator("main").get_by_text("hidromorfona")).to_be_visible()


class TestPaginasLegales:
    RUTAS = {
        "/aviso-legal": "Aviso legal",
        "/privacidad": "Política de privacidad",
        "/cookies": "Política de cookies",
    }

    def test_las_tres_paginas_existen_con_su_titulo_y_el_contacto(self, pagina):
        for ruta, titulo in self.RUTAS.items():
            pagina.goto(f"{FRONTEND}{ruta}", wait_until="networkidle")
            expect(pagina.get_by_role("heading", level=1)).to_have_text(titulo)
            expect(pagina.locator("main").get_by_role("link", name="info@clicoder.app").first).to_be_visible()
            assert titulo.split()[-1].lower() in pagina.title().lower()

    def test_la_landing_enlaza_a_las_tres(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        pie = pagina.locator("footer")
        for nombre, ruta in (("Aviso legal", "/aviso-legal"), ("Privacidad", "/privacidad"), ("Cookies", "/cookies")):
            assert pie.get_by_role("link", name=nombre).get_attribute("href") == ruta

    def test_la_politica_de_cookies_declara_lo_que_se_usa_de_verdad(self, pagina):
        pagina.goto(f"{FRONTEND}/cookies", wait_until="networkidle")
        tabla = pagina.get_by_role("table")
        for nombre in ("cie10_session", "cie10_auth", "cie10_locale"):
            expect(tabla.get_by_text(nombre, exact=False).first).to_be_visible()
        expect(pagina.get_by_text("no usa cookies de seguimiento")).to_be_visible()

    def test_navegar_entre_las_paginas_legales(self, pagina):
        pagina.goto(f"{FRONTEND}/privacidad", wait_until="networkidle")
        pagina.get_by_role("navigation", name="Documentos legales").get_by_role("link", name="Cookies").click()
        pagina.wait_for_url(re.compile("/cookies$"))
        expect(pagina.get_by_role("heading", level=1)).to_have_text("Política de cookies")
