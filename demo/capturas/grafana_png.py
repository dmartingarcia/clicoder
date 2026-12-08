import os
import threading
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

GRAFANA = os.environ.get("GRAFANA_URL", "http://localhost:3030")
API = os.environ.get("API_URL", "http://localhost:4000/api")
SALIDA = Path(os.environ.get("SALIDA", Path(__file__).resolve().parents[1] / "out" / "datos"))
CALENTAR_S = int(os.environ.get("CALENTAR_S", "90"))
INTENTOS = int(os.environ.get("INTENTOS", "4"))

RUTAS = ["/health", "/translations/es", "/cie10/search?q=hipertension", "/cie10/codes/I10",
         "/translations/en", "/cie10/search?q=diabetes", "/cie10/codes/E11.9", "/cie10/codes/J45.9/children"]
PANELES = [
    ("grafana-sla.png", "cie10-sla", "3m", "Disponibilidad"),
    ("grafana-backend.png", "cie10-backend", "5m", "req/s"),
    ("grafana-host.png", "cie10-node", "5m", "CPU por modo"),
]
activo = threading.Event()
activo.set()


def trafico(h):
    i = h
    while activo.is_set():
        try:
            urllib.request.urlopen(API + RUTAS[i % len(RUTAS)], timeout=10).read()
        except Exception:
            pass
        i += 1
        time.sleep(0.04)


SALIDA.mkdir(parents=True, exist_ok=True)
hilos = [threading.Thread(target=trafico, args=(h,), daemon=True) for h in range(4)]
for t in hilos:
    t.start()
print(f"calentando {CALENTAR_S} s con tráfico real", flush=True)
time.sleep(CALENTAR_S)
activo.clear()
for t in hilos:
    t.join()

with sync_playwright() as p:
    nav = p.chromium.launch()
    ctx = nav.new_context(viewport={"width": 1920, "height": 1080})
    r = ctx.request.post(f"{GRAFANA}/login", data={
        "user": os.environ.get("GRAFANA_USER", "admin"),
        "password": os.environ.get("GRAFANA_PASSWORD", "changeme"),
    })
    if not r.ok:
        raise SystemExit(f"Grafana: login {r.status}")
    page = ctx.new_page()
    for fichero, uid, desde, espera in PANELES:
        for intento in range(1, INTENTOS + 1):
            page.goto(f"{GRAFANA}/d/{uid}?kiosk&from=now-{desde}&to=now", wait_until="load")
            try:
                page.get_by_text(espera).first.wait_for(timeout=40000)
            except Exception:
                pass
            page.wait_for_timeout(15000)
            if page.get_by_text("Error loading").count() == 0:
                break
            print(fichero, "intento", intento, "con errores, reintento", flush=True)
        page.screenshot(path=str(SALIDA / fichero))
        print("OK", fichero, flush=True)
    nav.close()
