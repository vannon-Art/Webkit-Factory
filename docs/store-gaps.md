# Store-Lücken: Repo-Bilder ohne Store-Entsprechung

Erzeugt von `npm run store:inventory` aus `git ls-files` und dem Store-Index (`vannon-Art/factory-assets@main`, 621 Dateien). Prüfen: `npm run store:inventory:check`.

**191 von 391 Repo-Bildern haben keine Store-Entsprechung.** Keines davon wird gelöscht: ein Bild ohne Store-Kopie würde beim Löschen verschwinden, und der Store ist in diesem Job nur lesbar.

## Was das für den Store bedeutet

Der Store ist die Bezugsquelle für alles, was schon dort liegt. Diese Liste ist die Arbeitsliste für den Store: jede Zeile ist ein Kandidat, den jemand in den Store legen und danach hier entfernen muss. Die Reihenfolge ist die Größe, nicht die Wichtigkeit.

## Kandidaten

| Datei | KiB | Grund |
|---|---:|---|
| `assets/chapter01/v2/cast/cutouts/lhytaria-close-skeptical.png` | 1152.8 | Der Store hat nur die Rohdatei, nicht den freigestellten PNG. Kandidat: cutouts/ (mit Alpha). |
| `assets/templates/ambiente/amb-robot-rain.png` | 286.3 | Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset. |
| `assets/templates/ambiente/amb-stairwell.png` | 281.2 | Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset. |
| `assets/templates/ambiente/amb-city-street.png` | 271.2 | Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset. |
| `assets/templates/ambiente/amb-server-room.png` | 261.8 | Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset. |
| `assets/templates/ambiente/amb-backstreet.png` | 257.8 | Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset. |
| `assets/templates/ambiente/amb-workshop.png` | 232.8 | Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset. |
| `assets/templates/ambiente/amb-door.png` | 226.6 | Arbeitsausschnitt einer Platte, im Store nicht vorhanden. Kandidat: Ableitung, kein eigenes Asset. |
| `assets/chapter01/ad-face.jpg` | 202.5 | Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index. |
| `assets/chapter01/robot-rain.jpg` | 201.9 | Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index. |
| `assets/chapter01/workshop-wide.jpg` | 182.5 | Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index. |
| `assets/chapter01/workshop-vertical.jpg` | 169.7 | Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index. |
| `assets/chapter01/vannon-street-2.jpg` | 161.2 | Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index. |
| `assets/chapter01/vannon-desk-2.jpg` | 158.9 | Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index. |
| `assets/templates/references/legacy-lhytaria-photo.png` | 146.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/legacy-lhytaria-photo.png` | 146.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/chapter01/door.jpg` | 140.0 | Platte ohne Store-Kopie. Kandidat: backgrounds/ als ext- oder room-Familie, mit Herkunft im Index. |
| `assets/templates/references/portraits-sorted/generated/lhytaria-stylefill.png` | 139.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/legacy-lillith-photo.png` | 138.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/legacy-lillith-photo.png` | 138.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/generated/vannon-stylefill.png` | 136.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/generated/lillith-stylefill.png` | 130.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/legacy-shinon-photo.png` | 129.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/legacy-shinon-photo.png` | 129.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/legacy-vannon-photo.png` | 129.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/legacy-vannon-photo.png` | 129.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/generated/jenova-stylefill.png` | 127.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/generated/shinon-stylefill.png` | 124.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-harvest.png` | 99.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-harvest.png` | 99.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-compress.png` | 96.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-compress.png` | 96.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-harden.png` | 95.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-harden.png` | 95.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-kontext.png` | 94.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-kontext.png` | 94.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-team-lead.png` | 92.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-team-lead.png` | 92.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/jenova-active.png` | 92.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-lillith.png` | 92.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-lillith.png` | 92.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/jenova-failed.png` | 91.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-runner.png` | 91.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-runner.png` | 91.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-publish.png` | 90.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-publish.png` | 90.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-gate.png` | 90.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-gate.png` | 90.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-code-researcher.png` | 90.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-code-researcher.png` | 90.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-file-picker.png` | 90.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-file-picker.png` | 90.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-code-searcher.png` | 90.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-code-searcher.png` | 90.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-preflight.png` | 90.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-preflight.png` | 90.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-function-mapper.png` | 89.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-function-mapper.png` | 89.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/jenova-waiting.png` | 89.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-basher.png` | 88.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-basher.png` | 88.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-department-manager.png` | 88.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-department-manager.png` | 88.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/jenova-idle.png` | 88.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-jenova.png` | 88.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-jenova.png` | 88.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/jenova-review.png` | 86.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-synthesize.png` | 85.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-synthesize.png` | 85.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-distill.png` | 85.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-distill.png` | 85.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-test-agent.png` | 84.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-test-agent.png` | 84.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/jenova-done.png` | 84.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-atomizer.png` | 83.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-atomizer.png` | 83.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-lhytaria.png` | 83.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-lhytaria.png` | 83.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-thinker.png` | 83.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-thinker.png` | 83.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-vannon.png` | 83.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-vannon.png` | 83.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-export-mapper.png` | 83.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-export-mapper.png` | 83.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-shinon.png` | 82.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-shinon.png` | 82.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-static-analyst.png` | 80.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-static-analyst.png` | 80.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lillith-idle.png` | 76.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-red-team.png` | 75.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-red-team.png` | 75.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-reason.png` | 73.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-reason.png` | 73.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/shinon-idle.png` | 72.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-compress-cut.png` | 72.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-compress-cut.png` | 72.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lhytaria-idle.png` | 71.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/vannon-idle.png` | 68.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-post-commit.png` | 68.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-post-commit.png` | 68.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-basher-cut.png` | 67.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-basher-cut.png` | 67.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-harden-cut.png` | 65.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-harden-cut.png` | 65.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-team-lead-cut.png` | 63.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-team-lead-cut.png` | 63.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-preflight-cut.png` | 63.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-preflight-cut.png` | 63.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-kontext-cut.png` | 61.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-kontext-cut.png` | 61.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-code-researcher-cut.png` | 60.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-code-researcher-cut.png` | 60.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-lillith-cut.png` | 60.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-lillith-cut.png` | 60.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/shinon-review.png` | 59.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/vannon-done.png` | 59.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-code-searcher-cut.png` | 59.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-code-searcher-cut.png` | 59.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-gate-cut.png` | 59.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-gate-cut.png` | 59.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-test-agent-cut.png` | 59.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-test-agent-cut.png` | 59.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/vannon-review.png` | 59.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-export-mapper-cut.png` | 58.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-export-mapper-cut.png` | 58.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-runner-cut.png` | 58.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-runner-cut.png` | 58.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lillith-active.png` | 58.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-lhytaria-cut.png` | 58.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-lhytaria-cut.png` | 58.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lhytaria-review.png` | 57.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-publish-cut.png` | 56.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-publish-cut.png` | 56.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-vannon-cut.png` | 56.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-vannon-cut.png` | 56.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lhytaria-active.png` | 56.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-red-team-cut.png` | 56.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-red-team-cut.png` | 56.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-synthesize-cut.png` | 56.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-synthesize-cut.png` | 56.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/shinon-active.png` | 55.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-jenova-cut.png` | 55.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-jenova-cut.png` | 55.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-file-picker-cut.png` | 54.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-file-picker-cut.png` | 54.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lillith-failed.png` | 54.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lillith-done.png` | 54.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lillith-waiting.png` | 53.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/shinon-failed.png` | 53.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-function-mapper-cut.png` | 53.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-function-mapper-cut.png` | 53.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/shinon-waiting.png` | 52.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-department-manager-cut.png` | 52.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-department-manager-cut.png` | 52.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-thinker-cut.png` | 51.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-thinker-cut.png` | 51.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/vannon-active.png` | 51.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-atomizer-cut.png` | 50.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-atomizer-cut.png` | 50.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-distill-cut.png` | 49.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-distill-cut.png` | 49.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/shinon-done.png` | 49.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-static-analyst-cut.png` | 49.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-static-analyst-cut.png` | 49.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lillith-review.png` | 48.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lhytaria-done.png` | 46.8 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-reason-cut.png` | 46.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-reason-cut.png` | 46.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/vannon-failed.png` | 44.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-harvest-cut.png` | 42.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-harvest-cut.png` | 42.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-post-commit-cut.png` | 41.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-post-commit-cut.png` | 41.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lhytaria-failed.png` | 38.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/agent-shinon-cut.png` | 37.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/agent-shinon-cut.png` | 37.9 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/vannon-waiting.png` | 37.7 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/cast30/states/lhytaria-waiting.png` | 37.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-shinon-a.png` | 37.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-vannon-b.png` | 28.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-shinon-b.png` | 26.4 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-lillith-b.png` | 24.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-vannon-a.png` | 24.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-lhytaria-b.png` | 23.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-lillith-a.png` | 21.6 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/rejected/legacy-lhytaria-a.png` | 16.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/banner-jenova.webp` | 12.1 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/banner-lhytaria.webp` | 9.5 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/banner-shinon.webp` | 9.0 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/banner-vannon.webp` | 8.2 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |
| `assets/templates/references/portraits-sorted/usable/banner-lillith.webp` | 7.3 | Referenzpaket (30-Agenten-Cast, Porträt-Sortierung). Im Store nicht als Blatt vorhanden; Entscheidung offen: übernehmen oder löschen. |

Summe: 16.22 MiB in 191 Dateien.

## Bewusst noch nicht migriert

Diese Dateien liegen byte-identisch im Store und bleiben trotzdem im Repo. Jede Zeile nennt den Grund und die Zahl. Sie sind keine stille Ausnahme: `store:inventory:check` druckt sie bei jedem Lauf.

| Bereich | Dateien | doppelt im Store | Größe | Grund |
|---|---:|---:|---:|---|
| `portraits` | 4 | 4 | 0.45 MiB | Wird von `cast.json` als `source` geprüft; Migration braucht Store-Auflösung im Cast-Gate. |
| `templates/characters` | 192 | 192 | 9.80 MiB | Produkt der Template-Matrix: `templates.json` und der Template-Pack lesen lokale Dateien. Migration braucht Download-Pfad im Pack. |
| `templates/effects` | 4 | 4 | 0.34 MiB | Wie characters: Teil des Template-Packs. |

