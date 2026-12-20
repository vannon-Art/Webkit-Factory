// AP-2: Panel-Contract fail-closed pruefen. Fehlendes Feld = Fehler.
import { readFileSync } from "node:fs";
const pfad = process.argv[2] ?? "docs/gate-null/begegnung-panels.json";
const doc = JSON.parse(readFileSync(pfad, "utf8"));
const pflicht = ["panel","registryId","ort","farbwelt","kamera","figuren",
  "statisten","dialog","licht","assetTypes","masterRefs","materialProfiles",
  "floorLine","scaleReference","occlusion","propAnchor","bubbleBox",
  "faceBox","bonus","anker","abnahme"];
const fehler = [];
if (!Array.isArray(doc.panels) || doc.panels.length !== 20)
  fehler.push(`panels: erwartet 20, gefunden ${doc.panels?.length}`);
const ids = new Set(); let bonus = 0;
for (const p of doc.panels ?? []) {
  for (const f of pflicht)
    if (!(f in p) || p[f] === "" || p[f] === null && f !== "anker")
      fehler.push(`panel ${p.panel}: feld ${f} fehlt`);
  if (ids.has(p.registryId)) fehler.push(`registryId doppelt: ${p.registryId}`);
  ids.add(p.registryId);
  if (p.bonus) bonus++;
  if (!p.licht?.quelle) fehler.push(`panel ${p.panel}: licht.quelle fehlt`);
}
if (bonus > 1) fehler.push(`bonus: max 1, gefunden ${bonus}`);
if (fehler.length) { console.error(fehler.join("\n")); process.exit(1); }
console.log(`panel-contract ok: 20 panels, bonus ${bonus}, ids eindeutig`);
