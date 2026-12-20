#!/usr/bin/env python3
"""Studio-Schnittstelle: ein Einstieg fuer Agenten (JSON) und Menschen (studio.html).

Vertrag: stdout ist immer genau ein JSON-Objekt. Fehler: {"ok":false,
"fehler":{"code":..., "meldung":...}} auf stdout, Exit-Code != 0.
Codes: 2=Usage/Eingabe, 3=Validierung, 4=Lizenz, 5=Gate rot, 6=Produktion.
Bestehende Pipeline wird nur aufgerufen, nie veraendert.
"""
import argparse, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).parent
sys.path.insert(0, str(ROOT))

def out(obj, code=0):
    print(json.dumps(obj, ensure_ascii=False, indent=1)); return code
def fail(code, name, msg):
    return out({"ok": False, "fehler": {"code": name, "meldung": str(msg)}}, code)

def samples():
    import licenses
    lic = licenses.check()
    items = []
    for p in sorted((ROOT / "samples").rglob("*.ogg")):
        rel = p.relative_to(ROOT / "samples").as_posix()
        pack = rel.split("/")[0]
        items.append({"pfad": rel, "pack": pack, "bytes": p.stat().st_size,
                      "nutzbar": pack in lic["nutzbar_cc0"] and p.name not in lic["gesperrt_unverifiziert"],
                      "annotation": f"[foley:{rel}@0]"})
    return {"ok": True, "anzahl": len(items), "lizenzen": lic, "samples": items}

def cast(path):
    d = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    sp = [{"name": n, "role": c.get("role"), "fx": c.get("fx"),
           "voice": c.get("voice"), "unverified": not c.get("voice")}
          for n, c in d.get("speakers", {}).items()]
    return {"ok": True, "cast": str(path), "anzahl": len(sp), "sprecher": sp}

def validate(script, cast_path, mode):
    if not pathlib.Path(script).exists(): return fail(2, "EINGABE", f"Skript fehlt: {script}")
    if mode == "beat":
        r = subprocess.run([sys.executable, str(ROOT/"hoerbuch.py"), "--script", script,
                            "--cast", cast_path, "--out", "/tmp/studio-dry.mp3", "--dry-run"],
                           capture_output=True, text=True)
        if r.returncode: return fail(3, "VALIDIERUNG", (r.stdout + r.stderr).strip())
        return out({"ok": True, "modus": mode, "meldung": r.stdout.strip()})
    # mehrspur: Parser + Manifest, kein Rendern
    try:
        import compose
        from audio_director import validate as mvalidate
        c = json.loads(pathlib.Path(cast_path).read_text(encoding="utf-8"))
        turns = compose.parse(script, c)
        v = mvalidate(compose.build_manifest(turns))
        if not v["ok"]: return fail(3, "VALIDIERUNG", v["fehler"])
    except SystemExit as e:
        return fail(3, "VALIDIERUNG", e)
    return out({"ok": True, "modus": mode, "turns": len(turns),
                "sprecher": sorted({t[0] for t in turns})})

def lint(script):
    from struktur_lint import lint as _lint
    if not pathlib.Path(script).exists(): return fail(2, "EINGABE", f"Skript fehlt: {script}")
    return out({"ok": True, **_lint(script)})

def gate(report):
    p = pathlib.Path(report)
    if not p.exists(): return fail(2, "EINGABE", f"Report fehlt: {report}")
    d = json.loads(p.read_text(encoding="utf-8"))
    g = d.get("gate") or (d.get("qs") or {}).get("gate")
    ok = str(g).lower() == "gruen"
    return out({"ok": ok, "gate": g, "report": d}, 0 if ok else 5)

def produce(script, cast_path, out_path, mode, title=None, ambience="auto"):
    if mode == "beat":
        cmd = [sys.executable, str(ROOT/"hoerbuch.py"), "--script", script, "--cast", cast_path,
               "--out", out_path, "--ambience", ambience]
        if title: cmd += ["--title", title]
    else:
        cmd = [sys.executable, str(ROOT/"compose.py"), script, cast_path, out_path]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        msg = (r.stdout + r.stderr).strip()
        code = 5 if "GATE ROT" in msg or "QS rot" in msg else 4 if "Lizenz" in msg else 6
        return fail(code, "GATE_ROT" if code == 5 else "LIZENZ" if code == 4 else "PRODUKTION", msg[-2000:])
    try: result = json.loads(r.stdout)
    except Exception: result = {"meldung": r.stdout.strip()}
    return out({"ok": True, "modus": mode, "out": out_path, "ergebnis": result})

def main():
    ap = argparse.ArgumentParser(prog="studio.py", description="Studio-CLI, JSON-Vertrag, siehe studio-api.md")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("samples"); sub.add_parser("licenses")
    c = sub.add_parser("cast"); c.add_argument("--cast", default=str(ROOT/"cast.json"))
    for name in ("validate", "lint"):
        p = sub.add_parser(name); p.add_argument("--script", required=True)
        p.add_argument("--cast", default=str(ROOT/"cast.json"))
        p.add_argument("--mode", choices=["beat", "mehrspur"], default="beat")
    g = sub.add_parser("gate"); g.add_argument("--report", required=True)
    p = sub.add_parser("produce"); p.add_argument("--script", required=True)
    p.add_argument("--cast", default=str(ROOT/"cast.json")); p.add_argument("--out", required=True)
    p.add_argument("--mode", choices=["beat", "mehrspur"], required=True)
    p.add_argument("--title"); p.add_argument("--ambience", choices=["auto", "none"], default="auto")
    for name, script in (("story", "story.mjs"), ("audio", "audio.mjs")):
        p = sub.add_parser(name, help=f"Webkit: node scripts/{script} (Argumente durchreichen)")
        p.add_argument("rest", nargs=argparse.REMAINDER)
    a = ap.parse_args()
    if a.cmd == "samples": return out(samples())
    if a.cmd == "licenses":
        import licenses; return out({"ok": True, **licenses.check()})
    if a.cmd == "cast": return out(cast(a.cast))
    if a.cmd == "validate": return validate(a.script, a.cast, a.mode)
    if a.cmd == "lint": return lint(a.script)
    if a.cmd == "gate": return gate(a.report)
    if a.cmd == "produce": return produce(a.script, a.cast, a.out, a.mode, a.title, a.ambience)
    if a.cmd in ("story", "audio"):
        r = subprocess.run(["node", str(ROOT / "scripts" / f"{a.cmd}.mjs"), *a.rest],
                           capture_output=True, text=True)
        print(r.stdout.strip() or r.stderr.strip()); return r.returncode
    return fail(2, "USAGE", a.cmd)

if __name__ == "__main__":
    sys.exit(main())
