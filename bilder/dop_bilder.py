# Ger dina bilder riktiga namn, med en AI på din egen dator (Ollama + Gemma 4).
# Originalen rörs aldrig. Kopior med nya namn hamnar i mappen "klara".
# Kör: python3 dop_bilder.py "sökväg/till/mappen"   (på Windows: py i stället för python3)
import base64, json, pathlib, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.request

MODELL = "gemma4:e4b"
FRAGA = ("Hitta på ett filnamn på svenska som beskriver bilden. Tre till fem ord, "
         "små bokstäver, bindestreck mellan orden. Svara bara med namnet.")

def las(bild):
    if bild.suffix.lower() != ".heic":
        return bild.read_bytes()
    if sys.platform != "darwin":
        raise RuntimeError("HEIC-bilder går bara på Mac, gör om den till JPG först")
    with tempfile.TemporaryDirectory() as t:          # iPhone-bilder
        jpg = pathlib.Path(t) / "b.jpg"
        subprocess.run(["sips", "-s", "format", "jpeg", "-Z", "1024", str(bild), "--out", str(jpg)],
                       check=True, capture_output=True)
        return jpg.read_bytes()

def namn(bild):
    data = {"model": MODELL, "stream": False, "think": False, "options": {"temperature": 0},
            "messages": [{"role": "user", "content": FRAGA, "images": [base64.b64encode(las(bild)).decode()]}]}
    svar = urllib.request.urlopen(urllib.request.Request("http://localhost:11434/api/chat",
        json.dumps(data).encode(), {"Content-Type": "application/json"}), timeout=300)
    text = json.load(svar)["message"]["content"].strip().lower()
    return re.sub(r"[^a-zåäö0-9-]", "", re.sub(r"\s+", "-", text))[:60].strip("-") or "utan-namn"

if len(sys.argv) < 2:
    sys.exit('Skriv mappen efter skriptet, till exempel: python3 dop_bilder.py "Gamla bilder"')
mapp = pathlib.Path(sys.argv[1]).expanduser()
if not mapp.is_dir():
    sys.exit(f"Hittar inte mappen: {mapp}")
try:
    modeller = json.load(urllib.request.urlopen("http://localhost:11434/api/tags", timeout=10))["models"]
except (urllib.error.URLError, OSError):
    sys.exit("Får ingen kontakt med Ollama. Starta appen Ollama och försök igen.")
if MODELL not in [m["name"] for m in modeller]:
    sys.exit(f"Modellen saknas. Kör först: ollama pull {MODELL}")
bilder = sorted(b for b in mapp.iterdir() if b.suffix.lower() in (".jpg", ".jpeg", ".png", ".heic"))
if not bilder:
    sys.exit(f"Hittar inga bilder (jpg, png, heic) i {mapp}")
klara = mapp / "klara"; klara.mkdir(exist_ok=True)
start = time.time(); antal = 0
for bild in bilder:
    try:
        bas = namn(bild)
    except Exception as fel:
        print(f"{bild.name}  hoppades över: {fel}", flush=True); continue
    mal, n = klara / f"{bas}{bild.suffix.lower()}", 2
    while mal.exists():
        mal = klara / f"{bas}-{n}{bild.suffix.lower()}"; n += 1
    shutil.copy2(bild, mal); antal += 1
    print(f"{bild.name}  →  {mal.name}", flush=True)
print(f"\n{antal} bilder på {time.time() - start:.0f} sekunder")
