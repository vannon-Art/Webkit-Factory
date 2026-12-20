#!/usr/bin/env python3
"""Gate Null Layer-Design-System: Schichten uebereinanderlegbar, Seiten als Daten.

Stack: hintergrund -> fenster-aussen -> bildschirm-inhalt -> statisten ->
figuren -> props -> fx -> boxen/schrift. Deterministisch (Seed in Daten).
Registry: jedes Asset max 1x pro Kapitel, Wiederholung = Abbruch.
Komposition: Blase nie ueber Gesicht, Prop immer mit Boden+Schatten.
Nutzung: layers.py seite.json ausgabe.jpg [--nutzung nutzung.json]
"""
import json, math, random, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = Path(__file__).resolve().parent
TOK = json.loads((ROOT / "schriften/tokens.json").read_text())
W = TOK["panel"]["breite"]; H = TOK["panel"]["hoehe_seite"]
SCHICHTEN = ["hintergrund", "fenster-aussen", "bildschirm-inhalt", "statisten",
             "figuren", "props", "fx"]
NUTZUNG = []

def reg(asset, schicht):
    if asset in [n["asset"] for n in NUTZUNG]:
        raise SystemExit(f"ABBRUCH Asset-Wiederholung: {asset}")
    NUTZUNG.append({"asset": asset, "schicht": schicht})

def font(rolle, groesse=None):
    t = TOK["schriften"][rolle]
    return ImageFont.truetype(t["datei"], groesse or t["groesse"])

def wrap(draw, text, f, maxw):
    lines, cur = [], ""
    for wd in text.split():
        t = (cur + " " + wd).strip()
        if draw.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = wd
    if cur: lines.append(cur)
    return lines

def cover(im, w, h, fx=0.5, fy=0.5):
    s = max(w / im.width, h / im.height)
    im2 = im.resize((int(im.width * s) + 1, int(im.height * s) + 1), Image.LANCZOS)
    x = int((im2.width - w) * fx); y = int((im2.height - h) * fy)
    return im2.crop((x, y, x + w, y + h))

def boden_schatten(page, cx, bottom, w):
    sh = Image.new("RGBA", (max(w, 10), 90), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([0, 10, sh.width, 80], fill=(0, 0, 0, 170))
    page.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)),
                         (int(cx - sh.width / 2), int(bottom - 45)))

def lade(schicht, name):
    reg(f"{schicht}/{name}", schicht)
    p = ROOT / schicht / name
    if not p.exists(): raise SystemExit(f"ABBRUCH Asset fehlt: {schicht}/{name}")
    return Image.open(p).convert("RGBA")

# ---------- Blending: Schichten zu EINEM Bild verschmelzen ----------
# Kein Sticker-Look: Kanten-Federung, Despill, Licht-Wrap, Kontakt-Schatten,
# LAB-Farbangleichung, Tiefenunschärfe, gemeinsame Gradierung+Grain+Vignette.
import numpy as _np
BLEND = {
    "erode_px": 2,          # Saum abschneiden (weisser/heller Rand)
    "feather_px": 2.2,      # Alpha-Kantenfederung
    "despill_staerke": 0.75,
    "lab_staerke": {"figuren": 0.52, "props": 0.42, "statisten": 0.65},
    "lichtwrap_staerke": 0.38,
    "kontakt_alpha": 0.55,
    "ambient_alpha": 0.22,
    "bg_unschaerfe": 1.1,   # Tiefenebene hinten
    "statisten_unschaerfe": 2.2,
    "vordergrund_unschaerfe": 1.4,
    "gradierung": 0.5,      # gemeinsame Farbgradierung je Panel
    "grain": 7.0,           # Filmkorn ueber alles
    "vignette": 0.34,
    "glow": 0.16,
}

def _a(im): return _np.asarray(im).astype(_np.float32) / 255.0
def _im(arr): return Image.fromarray((_np.clip(arr, 0, 1) * 255).astype(_np.uint8), "RGBA")

def _erode_alpha(alpha, px):
    m = Image.fromarray((alpha * 255).astype(_np.uint8), "L")
    for _ in range(px): m = m.filter(ImageFilter.MinFilter(3))
    return _np.asarray(m).astype(_np.float32) / 255.0

def _dilate_alpha(alpha, px):
    m = Image.fromarray((alpha * 255).astype(_np.uint8), "L")
    for _ in range(px): m = m.filter(ImageFilter.MaxFilter(3))
    return _np.asarray(m).astype(_np.float32) / 255.0

def _blur_arr(arr, r):
    if r <= 0: return arr
    a = arr[..., 0] if arr.ndim == 3 and arr.shape[2] == 1 else arr
    out = _np.asarray(Image.fromarray((a * 255).astype(_np.uint8)).filter(
        ImageFilter.GaussianBlur(r))).astype(_np.float32) / 255.0
    return out[..., None] if arr.ndim == 3 and arr.shape[2] == 1 else out

def _srgb_lab(rgb):
    lin = _np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    m = _np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]], _np.float32)
    xyz = lin @ m.T / _np.array([0.95047, 1.0, 1.08883], _np.float32)
    f = _np.where(xyz > 0.008856, _np.cbrt(_np.maximum(xyz, 0)), 7.787 * xyz + 16/116)
    return _np.stack([116*f[...,1]-16, 500*(f[...,0]-f[...,1]), 200*(f[...,1]-f[...,2])], -1)

def _lab_srgb(lab):
    fy = (lab[...,0] + 16) / 116; fx = fy + lab[...,1]/500; fz = fy - lab[...,2]/200
    f = _np.stack([fx, fy, fz], -1)
    xyz = _np.where(f**3 > 0.008856, f**3, (f - 16/116) / 7.787)
    xyz = xyz * _np.array([0.95047, 1.0, 1.08883], _np.float32)
    m = _np.array([[3.2406,-1.5372,-0.4986],[-0.9689,1.8758,0.0415],[0.0557,-0.2040,1.0570]], _np.float32)
    lin = xyz @ m.T
    return _np.where(lin <= 0.0031308, 12.92*lin, 1.055*_np.maximum(lin,0)**(1/2.4)-0.055)

def despill_feather(im):
    """Saum erodieren, Randfarbe zur Innenfarbe ziehen, Alpha federn."""
    arr = _a(im); rgb, alpha = arr[...,:3], arr[...,3]
    if alpha.max() <= 0: return im
    innen = _erode_alpha(alpha, BLEND["erode_px"] + 3)
    rand = _np.clip(alpha - innen, 0, 1)[..., None]
    # Innenfarbe: RGB nur aus sicherem Inneren, stark geblurrt fortgesetzt
    sicher = innen[..., None]
    farbe_innen = _blur_arr(rgb * sicher, 6) / _np.maximum(_blur_arr(sicher, 6), 1e-4)
    # helle/entsaettigte Saumpixel staerker ersetzen (weisser Saum)
    hell = rgb.max(-1, keepdims=True); saett = hell - rgb.min(-1, keepdims=True)
    saum = rand * _np.clip((hell - 0.55) * 2, 0, 1) * _np.clip(1 - saett * 3, 0, 1)
    mix = _np.clip(rand * 0.45 + saum, 0, 1) * BLEND["despill_staerke"]
    rgb = rgb * (1 - mix) + _np.clip(farbe_innen, 0, 1) * mix
    alpha = _erode_alpha(alpha, BLEND["erode_px"])
    alpha = _blur_arr(alpha, BLEND["feather_px"])
    alpha = _np.clip((alpha - 0.06) / 0.88, 0, 1)  # Inneres bleibt deckend
    return _im(_np.dstack([rgb, alpha]))

def lab_angleich(im, ziel_rgb, staerke):
    """Figur/Prop an Szenen-Palette angleichen (LAB-Mittelwert+Streuung)."""
    arr = _a(im); maske = arr[...,3] > 0.6
    if maske.sum() < 50 or ziel_rgb.size == 0: return im
    lab = _srgb_lab(arr[...,:3]); ziel = _srgb_lab(_np.clip(ziel_rgb, 0, 1))
    for c in range(3):
        mu, sd = lab[...,c][maske].mean(), lab[...,c][maske].std() + 1e-4
        zmu, zsd = ziel[...,c].mean(), ziel[...,c].std() + 1e-4
        skala = 1 + (_np.clip(zsd/sd, 0.6, 1.5) - 1) * staerke * 0.6
        lab[...,c] = (lab[...,c] - mu) * skala + mu + (zmu - mu) * staerke
    return _im(_np.dstack([_lab_srgb(lab), arr[...,3]]))

def licht_wrap(im, bg_unter):
    """Hintergrundlicht auf die Figurenraender uebertragen (Rim/Screen)."""
    arr = _a(im); alpha = arr[...,3]
    rim = _np.clip(alpha - _erode_alpha(alpha, 4), 0, 1)[..., None]
    bg = _blur_arr(_a(bg_unter.resize(im.size, Image.LANCZOS))[..., :3], 9)
    screen = 1 - (1 - arr[...,:3]) * (1 - bg)
    arr[...,:3] = arr[...,:3] * (1 - rim * BLEND["lichtwrap_staerke"]) + \
                  screen * rim * BLEND["lichtwrap_staerke"]
    return _im(arr)

def schatten(canvas, im, x, y):
    """Weicher Kontakt- + Umgebungs-Schatten aus der Silhouette (Multiply)."""
    alpha = _a(im)[...,3]
    h, w = alpha.shape
    # Umgebung: dilatierte, stark geblurrte Silhouette dunkelt Umgebung ab
    amb = _blur_arr(_dilate_alpha(alpha, 6), 16) * BLEND["ambient_alpha"]
    # Kontakt: untere Silhouette vertikal gestaucht an der Standflaeche
    fuss = alpha[int(h*0.82):, :]
    kontakt = _np.zeros_like(alpha)
    kh = max(int(h * 0.07), 8)
    fuss_img = Image.fromarray((fuss * 255).astype(_np.uint8)).resize((w, kh), Image.LANCZOS)
    kontakt[h-kh:h, :] = _np.asarray(fuss_img).astype(_np.float32)/255.0
    kontakt = _blur_arr(kontakt, 7) * BLEND["kontakt_alpha"]
    dunkel = _np.clip(1 - _np.maximum(amb, kontakt), 0, 1)
    schicht = _im(_np.dstack([_np.zeros((h,w,3), _np.float32),
                              (1-dunkel) * 0.85]))
    canvas.alpha_composite(schicht, (x, y))

def panel_finish(canvas, pal, seed=0):
    """Gemeinsame Gradierung, Glow, Grain, Vignette: ein Bild, nicht Sticker."""
    arr = _a(canvas); rgb, alpha = arr[...,:3], arr[...,3]
    lab = _srgb_lab(rgb)
    akzent_lab = _srgb_lab(_np.array(pal["akzent"], _np.float32)[None,None,:]/255.0)[0,0]
    lab[...,1] += (akzent_lab[1] * 0.12 - lab[...,1].mean() * 0.12) * BLEND["gradierung"]
    lab[...,2] += (akzent_lab[2] * 0.12 - lab[...,2].mean() * 0.12) * BLEND["gradierung"]
    rgb = _np.clip(_lab_srgb(lab), 0, 1)
    rgb = _np.clip((rgb - 0.5) * 1.06 + 0.5, 0, 1)          # sanfte S-Kurve
    grau = rgb.mean(-1, keepdims=True)
    rgb = _np.clip(grau + (rgb - grau) * 0.94, 0, 1)        # Saettigung einen
    glow = _blur_arr(_np.clip(rgb - 0.55, 0, 1) * 2, 14)    # Licht blutet
    rgb = 1 - (1-rgb) * (1 - glow * BLEND["glow"])
    h, w = alpha.shape
    yy, xx = _np.mgrid[0:h, 0:w].astype(_np.float32)
    dist = ((xx/w-0.5)**2 + (yy/h-0.5)**2) * 4
    rgb *= (1 - BLEND["vignette"] * _np.clip(dist-0.35, 0, 1))[..., None]
    rng = _np.random.default_rng(seed)                       # deterministisch
    rgb += rng.normal(0, BLEND["grain"]/255.0, rgb.shape[:2])[..., None]
    return _im(_np.dstack([_np.clip(rgb,0,1), alpha]))


# ---------- Boxen: parametrisch, nur aus Tokens ----------
def box(page, typ, x, y, w, text, groesse=None):
    """sprechblase|gedankenblase|caption|system_fenster. Rueckgabe Hoehe."""
    b = TOK["boxen"][typ]
    rolle = {"sprechblase": "dialog", "gedankenblase": "gedanke",
             "caption": "caption", "system_fenster": "system"}[typ]
    f = font(rolle, groesse); lh = TOK["schriften"][rolle]["zeilenabstand"]
    if groesse: lh = int(groesse * 1.35)
    px, py = b.get("padding", [32, 26])
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    lines = []
    for ln in text.split("\n"): lines += wrap(tmp, ln, f, w - 2 * px)
    titel_h = 52 if typ == "system_fenster" else 0
    h = len(lines) * lh + 2 * py + titel_h
    layer = Image.new("RGBA", page.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    radius = min(b["radius"], h // 2)
    if typ == "system_fenster":
        for i in range(10, 0, -1):
            d.rounded_rectangle([x - i * 3, y - i * 3, x + w + i * 3, y + h + i * 3],
                                radius=radius, outline=tuple(b["kontur"][:3]) +
                                (int(b["glow_alpha"] * (1 - i / 10)),), width=3)
    d.rounded_rectangle([x, y, x + w, y + h], radius=radius,
                        fill=tuple(b["fuellung"]),
                        outline=tuple(b["kontur"]) if b["kontur_breite"] else None,
                        width=b["kontur_breite"])
    if typ == "caption":
        d.rectangle([x, y, x + b["akzent_balken"], y + h], fill=tuple(b["kontur"]))
    if typ == "system_fenster":
        d.rectangle([x, y, x + w, y + titel_h],
                    fill=tuple(b["kontur"][:3]) + (b["titel_leiste_alpha"],))
        d.text((x + px, y + 12), "◆ SYSTEM", font=font("system", 24),
               fill=tuple(b["kontur"]))
        for sy in range(y + 6, y + h - 6, 7):
            d.line([x + 6, sy, x + w - 6, sy], fill=(0, 0, 0, b["scanline_alpha"]), width=2)
    if typ == "gedankenblase":
        for i, r in enumerate(b["punkte"]):
            cx = x + w * 0.3 - i * 34; cy = y + h + 22 + i * 30
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=tuple(b["fuellung"]),
                      outline=tuple(b["kontur"]), width=3)
    ink = tuple(TOK["schriften"][rolle]["farbe"]) + (255,)
    yy = y + py + titel_h
    for ln in lines:
        d.text((x + px, yy), ln, font=f, fill=ink); yy += lh
    page.alpha_composite(layer)
    return h

def sfx(page, x, y, text, groesse=None, farbe=(255, 64, 80), rot=None):
    t = TOK["schriften"]["sfx"]; groesse = groesse or t["groesse"]
    rot = TOK["boxen"]["sfx"]["rotation_grad"] if rot is None else rot
    f = font("sfx", groesse)
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    tw = int(tmp.textlength(text, font=f)) + 40
    im = Image.new("RGBA", (tw, groesse + 70), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    sx, sy = TOK["boxen"]["sfx"]["schatten_versatz"]
    d.text((20 + sx, 20 + sy), text, font=f, fill=(0, 0, 0, 160))
    d.text((20, 20), text, font=f, fill=farbe + (255,),
           stroke_width=t["kontur_breite"], stroke_fill=tuple(t["kontur"]) + (255,))
    im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    page.alpha_composite(im, (int(x), int(y)))

# ---------- FX: transparent, deterministisch ----------
def fx_regen(page, box_, seed=3, n=90):
    rnd = random.Random(seed); d = ImageDraw.Draw(page)
    for _ in range(n):
        x = rnd.uniform(box_[0], box_[2]); y = rnd.uniform(box_[1], box_[3])
        ln = rnd.uniform(24, 64)
        d.line([x, y, x - 6, y + ln], fill=(170, 205, 255, rnd.randint(50, 130)), width=2)

def fx_glow(page, cx, cy, r, farbe, alpha=110):
    g = Image.new("RGBA", (r * 2, r * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for i in range(24, 0, -1):
        d.ellipse([r - r * i / 24, r - r * i / 24, r + r * i / 24, r + r * i / 24],
                  fill=tuple(farbe) + (int(alpha * (1 - i / 24) ** 2),))
    page.alpha_composite(g, (int(cx - r), int(cy - r)))

def fx_speedlines(page, cx, cy, r0, r1, seed=7, n=36):
    rnd = random.Random(seed); d = ImageDraw.Draw(page)
    for _ in range(n):
        a = rnd.uniform(-math.pi, math.pi); rr = rnd.uniform(r0, r1)
        ln = rnd.uniform(60, 200); x, y = cx + rr * math.cos(a), cy + rr * math.sin(a)
        d.line([x, y, x + ln * math.cos(a), y + ln * math.sin(a)],
               fill=(255, 255, 255, rnd.randint(50, 140)), width=rnd.randint(2, 4))

FX = {"regen": fx_regen, "glow": fx_glow, "speedlines": fx_speedlines}

# ---------- Panel + Seite aus Daten ----------
def panel(page, spec, y, idx):
    h = spec["hoehe"]; skew = TOK["panel"]["skew"] if idx % 2 == 0 else -TOK["panel"]["skew"]
    poly = [(0, y), (W, y + (skew if idx > 0 else 0)), (W, y + h), (0, y + h - skew)]
    pal = TOK["palette"][spec.get("tageszeit", "nacht")]
    mask = Image.new("L", (W, h + abs(skew)), 0)
    ImageDraw.Draw(mask).polygon([(px, py - y + abs(skew)) for px, py in poly], fill=255)
    canvas = Image.new("RGBA", (W, h + abs(skew)), (0, 0, 0, 0))
    gesichter = []  # (x0,y0,x1,y1) fuer Blasen-Check
    for schicht in SCHICHTEN:
        for el in spec.get("schichten", {}).get(schicht, []):
            if schicht == "fx":
                fn = FX[el["typ"]]
                if el["typ"] == "regen": fn(canvas, (0, 0, W, h), seed=el.get("seed", 3))
                elif el["typ"] == "glow": fn(canvas, el["x"], el["y"] + abs(skew), el["r"], pal["akzent"])
                else: fn(canvas, el["x"], el["y"] + abs(skew), el.get("r0", 200), el.get("r1", 520), seed=el.get("seed", 7))
                continue
            im = lade(schicht, el["asset"])
            if schicht in ("hintergrund", "fenster-aussen", "bildschirm-inhalt"):
                img = cover(im, el.get("w", W), el.get("h", h), el.get("fx", .5), el.get("fy", .5))
                if schicht == "hintergrund":
                    img = ImageEnhance.Brightness(img).enhance(1 - pal["abdunklung"])
                    img = img.filter(ImageFilter.GaussianBlur(BLEND["bg_unschaerfe"]))
                if el.get("alpha"): img.putalpha(el["alpha"])
                if schicht in ("fenster-aussen", "bildschirm-inhalt"):
                    # Verlaufsmaske: Inset verschmilzt mit Szene, kein Rechteck
                    yy, xx = _np.mgrid[0:img.height, 0:img.width].astype(_np.float32)
                    rand = _np.minimum(_np.minimum(xx, img.width-xx),
                                       _np.minimum(yy, img.height-yy))
                    m = _np.clip(rand / 46.0, 0, 1) ** 1.4
                    arr = _a(img); arr[...,3] = m * (el.get("alpha", 255)/255.0)
                    img = lab_angleich(_im(arr), _a(canvas)[...,:3].reshape(-1,3)[::53], 0.3)
                    canvas.alpha_composite(img, (el.get("x", 0), el.get("y", 0) + abs(skew)))
                else:
                    canvas.alpha_composite(img, (el.get("x", 0), el.get("y", 0) + abs(skew)))
            else:  # statisten/figuren/props: Anker unten Mitte
                hoehe = el["hoehe"]; w = int(im.width * hoehe / im.height)
                im2 = im.resize((w, hoehe), Image.LANCZOS)
                if el.get("flip"): im2 = im2.transpose(Image.FLIP_LEFT_RIGHT)
                if schicht == "statisten":
                    a = im2.split()[3].point(lambda v: int(v * TOK["komposition"]["statisten_alpha"] / 255))
                    sil = Image.new("RGBA", im2.size, (10, 12, 20, 0)); sil.putalpha(a)
                    im2 = sil.filter(ImageFilter.GaussianBlur(BLEND["statisten_unschaerfe"]))
                cx, bottom = el["x"], el["bottom"] + abs(skew)
                px, py = int(cx - w / 2), int(bottom - hoehe)
                # Szene unter dem Element: Palette + Licht fuer Verschmelzung
                unter = canvas.crop((max(px,0), max(py,0),
                                     min(px+w,canvas.width), min(py+hoehe,canvas.height)))
                ziel = _a(unter)[...,:3].reshape(-1,3)[::37]
                im2 = despill_feather(im2)
                im2 = lab_angleich(im2, ziel, BLEND["lab_staerke"].get(schicht, 0.3))
                if unter.width > 8 and unter.height > 8:
                    im2 = licht_wrap(im2, unter)
                if el.get("tiefe") == "vordergrund":
                    im2 = im2.filter(ImageFilter.GaussianBlur(BLEND["vordergrund_unschaerfe"]))
                arr = _a(im2); fade = int(hoehe * 0.045)
                arr[-fade:, :, 3] *= _np.linspace(1, 0.72, fade, dtype=_np.float32)[:, None]
                im2 = _im(arr)
                schatten(canvas, im2, px, py)  # Kontakt+Umgebung, Boden-Pflicht
                canvas.alpha_composite(im2, (px, py))
                if schicht == "figuren":
                    gesichter.append((cx - w * .28, bottom - hoehe, cx + w * .28, bottom - hoehe * .78))
    canvas = panel_finish(canvas, pal, seed=idx*17+3)
    mask = mask.filter(ImageFilter.GaussianBlur(1.6))
    page.paste(canvas, (0, y - abs(skew)), mask)
    d = ImageDraw.Draw(page)
    d.line(poly + [poly[0]], fill=tuple(pal["akzent"]) + (255,),
           width=TOK["panel"]["rahmen_breite"], joint="curve")
    for b in spec.get("boxen", []):
        bx, by, bw = b["x"], y + b["y"], b["w"]
        bh = box(page, b["typ"], bx, by, bw, b["text"], b.get("groesse"))
        if TOK["komposition"]["blase_gesicht_verbot"]:
            for gx0, gy0, gx1, gy1 in gesichter:
                if bx < gx1 and bx + bw > gx0 and by < y + gy1 and by + bh > y + gy0:
                    print(f"WARNUNG Komposition: Box '{b['text'][:30]}' ueber Gesicht")
    for s in spec.get("sfx", []):
        sfx(page, s["x"], y + s["y"], s["text"], s.get("groesse"),
            tuple(s.get("farbe", (255, 64, 80))), s.get("rot"))
    if spec.get("bonus"):
        sfx(page, 880, y + 26, "BONUS", 44, tuple(TOK["palette"]["abend"]["akzent"]), 4)
    return h

def render(spec_pfad, aus_pfad):
    spec = json.loads(Path(spec_pfad).read_text())
    assert sum(p["hoehe"] for p in spec["panels"]) == H, "Panelhoehen != Seitenhoehe"
    bonus = sum(1 for p in spec["panels"] if p.get("bonus"))
    assert bonus <= 1, "Bonus-Regel: max 1 Bonus-Panel pro Kapitel"
    page = Image.new("RGBA", (W, H), tuple(TOK["panel"]["hintergrund_seite"]) + (255,))
    y = 0
    for i, p in enumerate(spec["panels"]): y += panel(page, p, y, i)
    page.convert("RGB").save(aus_pfad, quality=92)
    return {"seite": spec.get("titel"), "assets": len(NUTZUNG),
            "eindeutig": len({n["asset"] for n in NUTZUNG}), "nutzung": NUTZUNG}

if __name__ == "__main__":
    erg = render(sys.argv[1], sys.argv[2])
    print(f"{erg['seite']}: {erg['assets']} Assets, {erg['eindeutig']} eindeutig")
    if "--nutzung" in sys.argv:
        Path(sys.argv[sys.argv.index("--nutzung") + 1]).write_text(
            json.dumps(erg, ensure_ascii=False, indent=1))
