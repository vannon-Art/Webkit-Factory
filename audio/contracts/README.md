# Contracts — eine Quelle, zwei Formate

Einzige Story-Quelle: Webkit Scene-Contract `agent-factory.scene/2`
(`panels[].cells[]` mit `caption`, `dialogue[{speaker,text,side}]`,
`thought[{speaker,text}]`, `sfx[{text}]`, additive `audio`-Erweiterung).
Daraus entstehen Storyboard (Canvas-Vorstufe) und Kapitel-Audio
(`scripts/story.mjs`); kein zweites Skript-Format als Wahrheit —
Director-Skripte sind generierte Zwischenstufe.

Cast: Webkit `agent-factory.cast/1` (`characters[].id/name`, lowercase)
und lokale `cast.json` (Stimmen je Provider) werden in `contracts.py`
auf `webkit-audio.cast/1` normalisiert:
`characters[].{id,name,voices{legacy,piper,pocket},fx,role,status}`.
Webkit-ID/Name hat Vorrang, lokale Stimmen fuellen auf.
Unbekannte Cast-ID, falsches Format, doppelte Cell-ID: fail-closed.

Schemas: `scene.schema.json`, `cast.schema.json` (beschreibend,
Validierung laeuft in `contracts.py`/`webkit.py`, nicht per Schema-Engine).
