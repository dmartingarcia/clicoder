"""Presentación de la defensa del TFG, servida por el frontend en /exposicion.

Dos ventanas sincronizadas: la vista del público (limpia) y la consola del presentador
(/exposicion?presentador), con reloj, presupuesto de tiempo y notas.
"""

import re

from playwright.sync_api import expect

from conftest import FRONTEND

PUBLICO = f"{FRONTEND}/exposicion"
PRESENTADOR = f"{FRONTEND}/exposicion?presentador"


class TestExposicion:
    def test_la_vista_del_publico_es_limpia_y_el_modo_editor_muestra_los_controles(self, pagina):
        respuesta = pagina.goto(PUBLICO, wait_until="networkidle")
        assert respuesta.status == 200
        assert "noindex" in (respuesta.headers.get("x-robots-tag") or "")
        expect(pagina.locator("#timeline")).to_be_hidden()
        expect(pagina.locator("#notes")).to_be_hidden()
        pagina.keyboard.press("e")
        expect(pagina.locator("#timeline")).to_be_visible()
        expect(pagina.locator("#segs .seg")).to_have_count(23)

    def test_la_consola_del_presentador_y_el_publico_van_sincronizados(self, pagina):
        publico = pagina
        publico.goto(PUBLICO, wait_until="networkidle")
        consola = publico.context.new_page()
        consola.goto(PRESENTADOR, wait_until="networkidle")
        expect(consola.locator("#timeline")).to_be_visible()
        expect(consola.locator("#notes")).to_have_class(re.compile("on"))

        for _ in range(6):
            consola.keyboard.press("ArrowRight")
        publico.wait_for_function("() => i >= 2")
        assert consola.evaluate("() => i") == publico.evaluate("() => i")

        publico.keyboard.press("ArrowLeft")
        consola.wait_for_function("(n) => i === n", arg=publico.evaluate("() => i"))
        consola.keyboard.press("End")
        publico.wait_for_function("() => i === 21")
        expect(consola.locator("#segs .seg.cur")).to_contain_text("Preguntas")

    def test_los_recursos_de_la_presentacion_existen(self, pagina):
        for ruta in ("demo.mp4", "guion.json", "guion.srt", "guion.vtt", "assets/tfg_waterfall.png"):
            assert pagina.request.get(f"{FRONTEND}/exposicion/{ruta}").status == 200
