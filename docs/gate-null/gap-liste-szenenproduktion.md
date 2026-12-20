# Gap-Liste Szenenproduktion (Baseline 19ad636, Chapter Zero v3 c11b242)

Keine zweite Architektur. Bestand: Composer mechanisch, Layer-Stack
ext/room/opening/glass/screen/extra/prop/figure, Depth/Fusslinie,
Edge-Blend, Matte-Finish, Contact-Shadow, Asset-Types/Materialprofile,
Visual-Gate Report, Cast-Matrix 4x3, Bubble, Quality/Layout/Usage Gates,
Dependencies @napi-rs/canvas, sharp, pdf-lib.

## Vorhandene Funktion
- Layer-Stack mit Rollen/Z-Baendern, fail-closed Typ/Rolle
- Depth-Ordnung stehender Objekte, Bodenlinie
- Edge-Blend Band aus Alpha, Matte-Finish, Feather
- Fenster/Glas/Bildschirm als Rollen, Statisten als extra
- Visual Gate Checks, Usage max 1x, Tests je Modul

## Unvollstaendig
- Prompt-Assembler: kein Modul, Locks nur Doku, Asset-Art nicht erzwungen
- Panel-Contract: Begegnung 20 Panels Daten, aber kein Validator fuer
  variable Panelzahl/Hoehen, Kamera/Licht/Occlusion je Panel
- Layer-Integration: Edge-Blend pauschal, kein Material je Kante
  (Haar/Stoff/Metall/Glas), keine lokale Farb-/Lichtangleichung im
  Node-Renderer, Ambient Occlusion fehlt, Rim-Light fehlt
- Master: 7 v1 candidate, Blickrichtungen/Winkel lueckenhaft,
  Metadaten ohne gaze/camera/material/lighting je Asset
- Platten: Zentrale/Werkstatt/Halle/Wohnung/Kueche/Gasse/Serverraum/
  Strasse candidate lokal, nicht im Store (Token), P2-Details bueroartig

## Fehlende Assets
- Platten ohne Hauptfigur je Ort in Anker-Farbwelt (alle Orte, Varianten)
- Interaktionsposen, Profil/Ruecken, sitzend am Tisch/PC in Perspektive
- Crowd-Varianten Tiefe, Screen-Content, Window-Outside Varianten

## Architekturproblem
- Zwei Render-Wege: Webkit Node-Composer vs lokale Python-Demo-Renderer.
  Python ist Prototyp, Node ist Wahrheit. Szenen muessen in Node
  reproduzierbar sein, sonst keine Produktion.
- Store-Binaerpush tokenabhaengig, lokale Assets nicht referenzierbar.

## Pakete sequenziell, Push dazwischen
P1 Gap-Liste. P2 Prompt-Assembler Asset-Art zuerst + Tests.
P3 Scene-Contract variable Panels + Validator + Tests.
P4 Testszenen A Shinon Zentrale, B Vannon Werkstatt, variable Panels,
visuelle Abnahme je Panel, Manifest/Report. Rot = neu bauen.
