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
        expect(pagina.get_by_role("heading", level=1)).to_contain_text("Pega el informe")
        expect(pagina.get_by_role("link", name=re.compile("Empezar ahora")).first).to_be_visible()
        expect(pagina.get_by_role("heading", name="Cada código, en su sitio.")).to_be_visible()
        assert "Clicoder" in pagina.title()

    def test_los_metadatos_y_el_faq_estan_en_el_html(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        html = pagina.content()
        assert re.search(r'<link rel="canonical" href="https?://[^"/]+/?"', html)
        assert 'property="og:title"' in html
        bloques = re.findall(r'application/ld\+json">(.*?)</script>', html, re.S)
        datos = json.loads(bloques[0])
        faq = next(d for d in datos if d["@type"] == "FAQPage")
        assert len(faq["mainEntity"]) == 7
        # Las respuestas del FAQ son contenido visible, no solo JSON-LD.
        expect(pagina.get_by_text("¿Qué es la CIE-10?")).to_be_visible()

    def test_el_faq_se_despliega(self, pagina):
        pagina.goto(f"{FRONTEND}/", wait_until="networkidle")
        pregunta = pagina.get_by_text("¿Necesito cuenta?")
        pregunta.scroll_into_view_if_needed()
        pregunta.click()
        expect(pagina.get_by_text("Para buscar códigos y navegar el catálogo, no.")).to_be_visible()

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
