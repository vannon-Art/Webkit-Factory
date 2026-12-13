# Doppelungen: Repo-Bild und Store-Datei mit gleichem Inhalt

Erzeugt von `npm run store:inventory`. Gleicher Inhalt heißt: gleicher sha256 über die ganze Datei, nicht ähnlich, nicht gleicher Name.

**389 Repo-Bilder sind Kopien einer Store-Datei.** 30 Repo-Kopien wurden insgesamt entfernt; die Quittung steht in `docs/store-inventory.json` unter `migrated`.

| Repo-Pfad | Store-Pfad | sha256 | KiB | Status |
|---|---|---|---:|---|
| `assets/chapter01/door.jpg` | `proto/proto-bg-door.jpg` | `0db21611c33a…` | 140.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/chapter01/robot-rain.jpg` | `proto/proto-bg-robot-rain.jpg` | `7fb1ec7f6b22…` | 201.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/chapter01/v2/cast/cutouts/lhytaria-close-skeptical.png` | `proto/proto-cast-lhytaria-close-skeptical.png` | `7f01f5826dc6…` | 1152.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/chapter01/vannon-desk-2.jpg` | `proto/proto-bg-vannon-desk-2.jpg` | `3b57107ff61f…` | 158.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/chapter01/workshop-vertical.jpg` | `proto/proto-bg-workshop-vertical.jpg` | `fccaa1981265…` | 169.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/chapter01/workshop-wide.jpg` | `proto/proto-bg-workshop-wide.jpg` | `0009090a9efc…` | 182.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/portraits/lhytaria.jpg` | `references/lhytaria-portrait.jpg` | `bc0144ff0eeb…` | 113.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/portraits/lillith.jpg` | `references/lillith-portrait.jpg` | `b952fcb41e3f…` | 108.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/portraits/shinon.jpg` | `references/shinon-portrait.jpg` | `2d8a34d2c447…` | 126.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/portraits/vannon.jpg` | `references/vannon-portrait.jpg` | `0d470ec092a4…` | 109.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/ambiente/amb-backstreet.png` | `proto/proto-bg-amb-backstreet.png` | `6746eaf4504a…` | 257.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/ambiente/amb-city-street.png` | `proto/proto-bg-amb-city-street.png` | `d76b1455ddb4…` | 271.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/ambiente/amb-door.png` | `proto/proto-bg-amb-door.png` | `1fe31afa3c7d…` | 226.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/ambiente/amb-robot-rain.png` | `proto/proto-bg-amb-robot-rain.png` | `c9163ff47ad7…` | 286.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/ambiente/amb-server-room.png` | `proto/proto-bg-amb-server-room.png` | `1bf63bf54c8c…` | 261.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/ambiente/amb-stairwell.png` | `proto/proto-bg-amb-stairwell.png` | `9b50d07ed4a4…` | 281.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/ambiente/amb-workshop.png` | `proto/proto-bg-amb-workshop.png` | `7b65ddca225f…` | 232.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-standard-close-a.png` | `cutouts/tpl-lhytaria-critical-standard-close-a.png` | `c2871241d824…` | 27.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-standard-close-b.png` | `cutouts/tpl-lhytaria-critical-standard-close-b.png` | `42575dcfa6b6…` | 27.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-standard-full-a.png` | `cutouts/tpl-lhytaria-critical-standard-full-a.png` | `f8cf45dffe9b…` | 44.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-standard-full-b.png` | `cutouts/tpl-lhytaria-critical-standard-full-b.png` | `1f29c8564a6c…` | 44.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-strong-close-a.png` | `cutouts/tpl-lhytaria-critical-strong-close-a.png` | `9ca6fffd7558…` | 28.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-strong-close-b.png` | `cutouts/tpl-lhytaria-critical-strong-close-b.png` | `4f6d256119da…` | 27.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-strong-full-a.png` | `cutouts/tpl-lhytaria-critical-strong-full-a.png` | `cf17da635ced…` | 45.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-strong-full-b.png` | `cutouts/tpl-lhytaria-critical-strong-full-b.png` | `1596b885e9bd…` | 45.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-subtle-close-a.png` | `cutouts/tpl-lhytaria-critical-subtle-close-a.png` | `09100c57e1d2…` | 24.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-subtle-close-b.png` | `cutouts/tpl-lhytaria-critical-subtle-close-b.png` | `995b75ae9934…` | 24.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-subtle-full-a.png` | `cutouts/tpl-lhytaria-critical-subtle-full-a.png` | `72754c8d25d1…` | 41.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-critical-subtle-full-b.png` | `cutouts/tpl-lhytaria-critical-subtle-full-b.png` | `74be81cbf72a…` | 41.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-standard-close-a.png` | `cutouts/tpl-lhytaria-focused-standard-close-a.png` | `945ec7ab4163…` | 37.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-standard-close-b.png` | `cutouts/tpl-lhytaria-focused-standard-close-b.png` | `4007c283f6ec…` | 37.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-standard-full-a.png` | `cutouts/tpl-lhytaria-focused-standard-full-a.png` | `22ccc78c7dcf…` | 52.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-standard-full-b.png` | `cutouts/tpl-lhytaria-focused-standard-full-b.png` | `59e58cdae707…` | 52.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-strong-close-a.png` | `cutouts/tpl-lhytaria-focused-strong-close-a.png` | `c44d1cff49d7…` | 38.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-strong-close-b.png` | `cutouts/tpl-lhytaria-focused-strong-close-b.png` | `5fe05b0f8715…` | 37.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-strong-full-a.png` | `cutouts/tpl-lhytaria-focused-strong-full-a.png` | `7197982bb226…` | 53.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-strong-full-b.png` | `cutouts/tpl-lhytaria-focused-strong-full-b.png` | `fbccf6f4fbe7…` | 53.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-subtle-close-a.png` | `cutouts/tpl-lhytaria-focused-subtle-close-a.png` | `cd9ee210241d…` | 35.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-subtle-close-b.png` | `cutouts/tpl-lhytaria-focused-subtle-close-b.png` | `a676c979124a…` | 35.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-subtle-full-a.png` | `cutouts/tpl-lhytaria-focused-subtle-full-a.png` | `e3dfe4333a90…` | 48.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-focused-subtle-full-b.png` | `cutouts/tpl-lhytaria-focused-subtle-full-b.png` | `c9f9c1315920…` | 48.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-close-a.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-close-a.png` | `283dc449943a…` | 28.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-close-b.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-close-b.png` | `3200c384da71…` | 28.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-full-a.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-full-a.png` | `779cfb1321a7…` | 45.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-full-b.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-full-b.png` | `7a8d8575b115…` | 45.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-close-a.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-close-a.png` | `84ae81a639c0…` | 28.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-close-b.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-close-b.png` | `9a3580f871f7…` | 28.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-full-a.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-full-a.png` | `c2bdc36db9fe…` | 46.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-full-b.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-full-b.png` | `3c99a23d372c…` | 46.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-close-a.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-close-a.png` | `5736b27509cd…` | 25.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-close-b.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-close-b.png` | `e0ab9a17c26a…` | 25.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-full-a.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-full-a.png` | `c35719777e66…` | 42.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-full-b.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-full-b.png` | `14e592183539…` | 42.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-standard-close-a.png` | `cutouts/tpl-lhytaria-skeptical-standard-close-a.png` | `558307f29f1a…` | 53.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-standard-close-b.png` | `cutouts/tpl-lhytaria-skeptical-standard-close-b.png` | `449d87448685…` | 53.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-standard-full-a.png` | `cutouts/tpl-lhytaria-skeptical-standard-full-a.png` | `2316632397aa…` | 131.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-standard-full-b.png` | `cutouts/tpl-lhytaria-skeptical-standard-full-b.png` | `2e34da57bf48…` | 131.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-strong-close-a.png` | `cutouts/tpl-lhytaria-skeptical-strong-close-a.png` | `6563ea51402f…` | 55.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-strong-close-b.png` | `cutouts/tpl-lhytaria-skeptical-strong-close-b.png` | `a4d6c45b8e79…` | 55.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-strong-full-a.png` | `cutouts/tpl-lhytaria-skeptical-strong-full-a.png` | `e83212f09997…` | 136.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-strong-full-b.png` | `cutouts/tpl-lhytaria-skeptical-strong-full-b.png` | `5e4c5ace8a18…` | 136.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-subtle-close-a.png` | `cutouts/tpl-lhytaria-skeptical-subtle-close-a.png` | `ba4ee3616aec…` | 48.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-subtle-close-b.png` | `cutouts/tpl-lhytaria-skeptical-subtle-close-b.png` | `79f23d661fb4…` | 48.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-subtle-full-a.png` | `cutouts/tpl-lhytaria-skeptical-subtle-full-a.png` | `3f127f0f5b6e…` | 118.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lhytaria-skeptical-subtle-full-b.png` | `cutouts/tpl-lhytaria-skeptical-subtle-full-b.png` | `56eecd5af686…` | 118.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-standard-close-a.png` | `cutouts/tpl-lillith-aggressive-standard-close-a.png` | `b92c8d52d51b…` | 44.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-standard-close-b.png` | `cutouts/tpl-lillith-aggressive-standard-close-b.png` | `4964b55a8e41…` | 44.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-standard-full-a.png` | `cutouts/tpl-lillith-aggressive-standard-full-a.png` | `eab78b9c8642…` | 69.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-standard-full-b.png` | `cutouts/tpl-lillith-aggressive-standard-full-b.png` | `b95b0f58b8b5…` | 69.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-strong-close-a.png` | `cutouts/tpl-lillith-aggressive-strong-close-a.png` | `2d78c45d4d70…` | 45.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-strong-close-b.png` | `cutouts/tpl-lillith-aggressive-strong-close-b.png` | `f4829755e1f4…` | 45.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-strong-full-a.png` | `cutouts/tpl-lillith-aggressive-strong-full-a.png` | `03c8dfd5d58a…` | 70.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-strong-full-b.png` | `cutouts/tpl-lillith-aggressive-strong-full-b.png` | `cd0e25adf8a7…` | 70.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-subtle-close-a.png` | `cutouts/tpl-lillith-aggressive-subtle-close-a.png` | `1459a7f44ba1…` | 41.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-subtle-close-b.png` | `cutouts/tpl-lillith-aggressive-subtle-close-b.png` | `421a18b603f4…` | 41.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-subtle-full-a.png` | `cutouts/tpl-lillith-aggressive-subtle-full-a.png` | `3c742d3aba53…` | 63.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-aggressive-subtle-full-b.png` | `cutouts/tpl-lillith-aggressive-subtle-full-b.png` | `0653be3a9e12…` | 63.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-standard-close-a.png` | `cutouts/tpl-lillith-amused-standard-close-a.png` | `18365bf89688…` | 54.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-standard-close-b.png` | `cutouts/tpl-lillith-amused-standard-close-b.png` | `47eb35690201…` | 54.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-standard-full-a.png` | `cutouts/tpl-lillith-amused-standard-full-a.png` | `593075193d21…` | 112.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-standard-full-b.png` | `cutouts/tpl-lillith-amused-standard-full-b.png` | `1d66bf514d82…` | 112.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-strong-close-a.png` | `cutouts/tpl-lillith-amused-strong-close-a.png` | `9509123ea718…` | 54.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-strong-close-b.png` | `cutouts/tpl-lillith-amused-strong-close-b.png` | `bb0ac2c607ac…` | 54.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-strong-full-a.png` | `cutouts/tpl-lillith-amused-strong-full-a.png` | `22a8641ef11c…` | 115.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-strong-full-b.png` | `cutouts/tpl-lillith-amused-strong-full-b.png` | `7e70714b1bcb…` | 115.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-subtle-close-a.png` | `cutouts/tpl-lillith-amused-subtle-close-a.png` | `09d3f7bbf770…` | 48.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-subtle-close-b.png` | `cutouts/tpl-lillith-amused-subtle-close-b.png` | `e779636cb306…` | 48.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-subtle-full-a.png` | `cutouts/tpl-lillith-amused-subtle-full-a.png` | `d9345c5f9b49…` | 104.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-amused-subtle-full-b.png` | `cutouts/tpl-lillith-amused-subtle-full-b.png` | `637c1478e8c2…` | 104.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-standard-close-a.png` | `cutouts/tpl-lillith-mocking-derived-standard-close-a.png` | `95658b978301…` | 45.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-standard-close-b.png` | `cutouts/tpl-lillith-mocking-derived-standard-close-b.png` | `a5bad03a0fba…` | 45.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-standard-full-a.png` | `cutouts/tpl-lillith-mocking-derived-standard-full-a.png` | `c4d7896fa953…` | 70.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-standard-full-b.png` | `cutouts/tpl-lillith-mocking-derived-standard-full-b.png` | `dfd6a140ad81…` | 70.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-strong-close-a.png` | `cutouts/tpl-lillith-mocking-derived-strong-close-a.png` | `14de8f2fdbcb…` | 45.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-strong-close-b.png` | `cutouts/tpl-lillith-mocking-derived-strong-close-b.png` | `c43e53353b1a…` | 45.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-strong-full-a.png` | `cutouts/tpl-lillith-mocking-derived-strong-full-a.png` | `6b9f78e1f3ab…` | 71.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-strong-full-b.png` | `cutouts/tpl-lillith-mocking-derived-strong-full-b.png` | `3338b361454c…` | 71.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-subtle-close-a.png` | `cutouts/tpl-lillith-mocking-derived-subtle-close-a.png` | `2caeaa251b9f…` | 41.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-subtle-close-b.png` | `cutouts/tpl-lillith-mocking-derived-subtle-close-b.png` | `af9996df0125…` | 41.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-subtle-full-a.png` | `cutouts/tpl-lillith-mocking-derived-subtle-full-a.png` | `3b40320b7a09…` | 65.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-mocking-derived-subtle-full-b.png` | `cutouts/tpl-lillith-mocking-derived-subtle-full-b.png` | `48cd8a90bb56…` | 65.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-standard-close-a.png` | `cutouts/tpl-lillith-smug-standard-close-a.png` | `946ae83b8521…` | 30.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-standard-close-b.png` | `cutouts/tpl-lillith-smug-standard-close-b.png` | `a916dd938479…` | 30.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-standard-full-a.png` | `cutouts/tpl-lillith-smug-standard-full-a.png` | `4ef254f57de8…` | 48.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-standard-full-b.png` | `cutouts/tpl-lillith-smug-standard-full-b.png` | `1207cff3896b…` | 48.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-strong-close-a.png` | `cutouts/tpl-lillith-smug-strong-close-a.png` | `027c343ef6fa…` | 30.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-strong-close-b.png` | `cutouts/tpl-lillith-smug-strong-close-b.png` | `8fef271231ec…` | 30.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-strong-full-a.png` | `cutouts/tpl-lillith-smug-strong-full-a.png` | `4053b0fbe646…` | 49.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-strong-full-b.png` | `cutouts/tpl-lillith-smug-strong-full-b.png` | `0b24954a299e…` | 49.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-subtle-close-a.png` | `cutouts/tpl-lillith-smug-subtle-close-a.png` | `5bdc4a02e3a1…` | 27.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-subtle-close-b.png` | `cutouts/tpl-lillith-smug-subtle-close-b.png` | `22af01f769ec…` | 27.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-subtle-full-a.png` | `cutouts/tpl-lillith-smug-subtle-full-a.png` | `74e70c92c4d6…` | 45.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/lillith-smug-subtle-full-b.png` | `cutouts/tpl-lillith-smug-subtle-full-b.png` | `f327ffc4cb71…` | 45.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-standard-close-a.png` | `cutouts/tpl-shinon-alert-derived-standard-close-a.png` | `c67bfef45690…` | 23.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-standard-close-b.png` | `cutouts/tpl-shinon-alert-derived-standard-close-b.png` | `a8a51048f172…` | 23.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-standard-full-a.png` | `cutouts/tpl-shinon-alert-derived-standard-full-a.png` | `0a5a01cbe12f…` | 46.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-standard-full-b.png` | `cutouts/tpl-shinon-alert-derived-standard-full-b.png` | `2d59edd5fa31…` | 46.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-strong-close-a.png` | `cutouts/tpl-shinon-alert-derived-strong-close-a.png` | `17a4dc76b94f…` | 23.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-strong-close-b.png` | `cutouts/tpl-shinon-alert-derived-strong-close-b.png` | `3d807764dae4…` | 23.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-strong-full-a.png` | `cutouts/tpl-shinon-alert-derived-strong-full-a.png` | `872938894f78…` | 47.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-strong-full-b.png` | `cutouts/tpl-shinon-alert-derived-strong-full-b.png` | `8a29428fb4e2…` | 47.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-subtle-close-a.png` | `cutouts/tpl-shinon-alert-derived-subtle-close-a.png` | `ee8601feba3c…` | 21.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-subtle-close-b.png` | `cutouts/tpl-shinon-alert-derived-subtle-close-b.png` | `7e70636590d7…` | 21.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-subtle-full-a.png` | `cutouts/tpl-shinon-alert-derived-subtle-full-a.png` | `e5b122aaee8b…` | 42.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-alert-derived-subtle-full-b.png` | `cutouts/tpl-shinon-alert-derived-subtle-full-b.png` | `69ca65fffd8e…` | 42.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-standard-close-a.png` | `cutouts/tpl-shinon-calm-standard-close-a.png` | `5c0aea3dd831…` | 21.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-standard-close-b.png` | `cutouts/tpl-shinon-calm-standard-close-b.png` | `cabf0a54a4af…` | 21.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-standard-full-a.png` | `cutouts/tpl-shinon-calm-standard-full-a.png` | `fa08540e61e8…` | 42.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-standard-full-b.png` | `cutouts/tpl-shinon-calm-standard-full-b.png` | `f6998e2b876d…` | 42.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-strong-close-a.png` | `cutouts/tpl-shinon-calm-strong-close-a.png` | `0cf8cfefffee…` | 21.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-strong-close-b.png` | `cutouts/tpl-shinon-calm-strong-close-b.png` | `5dd52d1d6147…` | 21.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-strong-full-a.png` | `cutouts/tpl-shinon-calm-strong-full-a.png` | `6a9f23d8b369…` | 43.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-strong-full-b.png` | `cutouts/tpl-shinon-calm-strong-full-b.png` | `38a71bded5e3…` | 43.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-subtle-close-a.png` | `cutouts/tpl-shinon-calm-subtle-close-a.png` | `ce2cc6fabee8…` | 20.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-subtle-close-b.png` | `cutouts/tpl-shinon-calm-subtle-close-b.png` | `2ac0a03b4a99…` | 20.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-subtle-full-a.png` | `cutouts/tpl-shinon-calm-subtle-full-a.png` | `3de86b793325…` | 40.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-calm-subtle-full-b.png` | `cutouts/tpl-shinon-calm-subtle-full-b.png` | `52b8659471b8…` | 40.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-standard-close-a.png` | `cutouts/tpl-shinon-commanding-standard-close-a.png` | `c8c53e93e3d4…` | 23.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-standard-close-b.png` | `cutouts/tpl-shinon-commanding-standard-close-b.png` | `30ffa5348aee…` | 23.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-standard-full-a.png` | `cutouts/tpl-shinon-commanding-standard-full-a.png` | `25736e059925…` | 45.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-standard-full-b.png` | `cutouts/tpl-shinon-commanding-standard-full-b.png` | `9f1b5b861398…` | 45.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-strong-close-a.png` | `cutouts/tpl-shinon-commanding-strong-close-a.png` | `58e23a8b8d52…` | 23.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-strong-close-b.png` | `cutouts/tpl-shinon-commanding-strong-close-b.png` | `72feffa1ac26…` | 23.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-strong-full-a.png` | `cutouts/tpl-shinon-commanding-strong-full-a.png` | `27dfab28cab7…` | 46.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-strong-full-b.png` | `cutouts/tpl-shinon-commanding-strong-full-b.png` | `a11be52c9f9a…` | 46.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-subtle-close-a.png` | `cutouts/tpl-shinon-commanding-subtle-close-a.png` | `ed8abe67890b…` | 21.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-subtle-close-b.png` | `cutouts/tpl-shinon-commanding-subtle-close-b.png` | `64c9772cbc51…` | 21.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-subtle-full-a.png` | `cutouts/tpl-shinon-commanding-subtle-full-a.png` | `4aa0b645952a…` | 41.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-commanding-subtle-full-b.png` | `cutouts/tpl-shinon-commanding-subtle-full-b.png` | `c5f2d9a1caec…` | 41.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-standard-close-a.png` | `cutouts/tpl-shinon-concerned-standard-close-a.png` | `8956e13a88d6…` | 47.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-standard-close-b.png` | `cutouts/tpl-shinon-concerned-standard-close-b.png` | `066e6215d554…` | 47.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-standard-full-a.png` | `cutouts/tpl-shinon-concerned-standard-full-a.png` | `0a3e9913a998…` | 100.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-standard-full-b.png` | `cutouts/tpl-shinon-concerned-standard-full-b.png` | `49ca5ef50e97…` | 100.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-strong-close-a.png` | `cutouts/tpl-shinon-concerned-strong-close-a.png` | `ae3447df7d07…` | 46.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-strong-close-b.png` | `cutouts/tpl-shinon-concerned-strong-close-b.png` | `cf3e6ec7f043…` | 46.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-strong-full-a.png` | `cutouts/tpl-shinon-concerned-strong-full-a.png` | `7ac1bd1e53f3…` | 101.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-strong-full-b.png` | `cutouts/tpl-shinon-concerned-strong-full-b.png` | `91a6ce0edc30…` | 101.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-subtle-close-a.png` | `cutouts/tpl-shinon-concerned-subtle-close-a.png` | `e670559ff553…` | 42.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-subtle-close-b.png` | `cutouts/tpl-shinon-concerned-subtle-close-b.png` | `d29c205a298d…` | 43.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-subtle-full-a.png` | `cutouts/tpl-shinon-concerned-subtle-full-a.png` | `6080333a7222…` | 91.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/shinon-concerned-subtle-full-b.png` | `cutouts/tpl-shinon-concerned-subtle-full-b.png` | `c75d324ad96a…` | 91.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-standard-close-a.png` | `cutouts/tpl-vannon-calm-derived-standard-close-a.png` | `6cb13d6911c8…` | 26.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-standard-close-b.png` | `cutouts/tpl-vannon-calm-derived-standard-close-b.png` | `b13452625820…` | 26.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-standard-full-a.png` | `cutouts/tpl-vannon-calm-derived-standard-full-a.png` | `afee36a18caf…` | 51.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-standard-full-b.png` | `cutouts/tpl-vannon-calm-derived-standard-full-b.png` | `f8b5f97d2580…` | 51.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-strong-close-a.png` | `cutouts/tpl-vannon-calm-derived-strong-close-a.png` | `a36cb1fe3a40…` | 26.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-strong-close-b.png` | `cutouts/tpl-vannon-calm-derived-strong-close-b.png` | `25516d125c06…` | 26.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-strong-full-a.png` | `cutouts/tpl-vannon-calm-derived-strong-full-a.png` | `f15ec9e5dcb4…` | 52.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-strong-full-b.png` | `cutouts/tpl-vannon-calm-derived-strong-full-b.png` | `2d26dc212941…` | 52.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-subtle-close-a.png` | `cutouts/tpl-vannon-calm-derived-subtle-close-a.png` | `fac67ff3dc93…` | 24.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-subtle-close-b.png` | `cutouts/tpl-vannon-calm-derived-subtle-close-b.png` | `ad2fc1e49cf1…` | 24.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-subtle-full-a.png` | `cutouts/tpl-vannon-calm-derived-subtle-full-a.png` | `cbcee881f98f…` | 48.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-calm-derived-subtle-full-b.png` | `cutouts/tpl-vannon-calm-derived-subtle-full-b.png` | `f9ba59384dc0…` | 48.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-standard-close-a.png` | `cutouts/tpl-vannon-defensive-standard-close-a.png` | `34c6c3353198…` | 62.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-standard-close-b.png` | `cutouts/tpl-vannon-defensive-standard-close-b.png` | `57296fc4ecb4…` | 62.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-standard-full-a.png` | `cutouts/tpl-vannon-defensive-standard-full-a.png` | `1530c440a91b…` | 125.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-standard-full-b.png` | `cutouts/tpl-vannon-defensive-standard-full-b.png` | `d6a72b3eeeab…` | 125.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-strong-close-a.png` | `cutouts/tpl-vannon-defensive-strong-close-a.png` | `c6e08f61e901…` | 61.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-strong-close-b.png` | `cutouts/tpl-vannon-defensive-strong-close-b.png` | `959134bfb08d…` | 61.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-strong-full-a.png` | `cutouts/tpl-vannon-defensive-strong-full-a.png` | `0aa70343dd65…` | 125.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-strong-full-b.png` | `cutouts/tpl-vannon-defensive-strong-full-b.png` | `d948b382b566…` | 125.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-subtle-close-a.png` | `cutouts/tpl-vannon-defensive-subtle-close-a.png` | `8e6dc3282047…` | 57.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-subtle-close-b.png` | `cutouts/tpl-vannon-defensive-subtle-close-b.png` | `6a36519a08ab…` | 57.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-subtle-full-a.png` | `cutouts/tpl-vannon-defensive-subtle-full-a.png` | `3a71b90f7303…` | 117.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-defensive-subtle-full-b.png` | `cutouts/tpl-vannon-defensive-subtle-full-b.png` | `3d0f0147026c…` | 116.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-standard-close-a.png` | `cutouts/tpl-vannon-tired-guarded-standard-close-a.png` | `60f702aba998…` | 43.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-standard-close-b.png` | `cutouts/tpl-vannon-tired-guarded-standard-close-b.png` | `37cbe9da68db…` | 43.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-standard-full-a.png` | `cutouts/tpl-vannon-tired-guarded-standard-full-a.png` | `d9178f886866…` | 76.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-standard-full-b.png` | `cutouts/tpl-vannon-tired-guarded-standard-full-b.png` | `71a9b53a4062…` | 76.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-strong-close-a.png` | `cutouts/tpl-vannon-tired-guarded-strong-close-a.png` | `4c2ec22a2989…` | 42.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-strong-close-b.png` | `cutouts/tpl-vannon-tired-guarded-strong-close-b.png` | `6dd9e145de2d…` | 42.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-strong-full-a.png` | `cutouts/tpl-vannon-tired-guarded-strong-full-a.png` | `768df274a541…` | 77.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-strong-full-b.png` | `cutouts/tpl-vannon-tired-guarded-strong-full-b.png` | `5604d1fdeb86…` | 77.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-subtle-close-a.png` | `cutouts/tpl-vannon-tired-guarded-subtle-close-a.png` | `d68ac3d64a0b…` | 39.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-subtle-close-b.png` | `cutouts/tpl-vannon-tired-guarded-subtle-close-b.png` | `824e0d932898…` | 39.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-subtle-full-a.png` | `cutouts/tpl-vannon-tired-guarded-subtle-full-a.png` | `bffc7f30a96c…` | 71.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-tired-guarded-subtle-full-b.png` | `cutouts/tpl-vannon-tired-guarded-subtle-full-b.png` | `84ae94b6bf46…` | 71.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-standard-close-a.png` | `cutouts/tpl-vannon-wary-standard-close-a.png` | `805b5f57ee61…` | 25.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-standard-close-b.png` | `cutouts/tpl-vannon-wary-standard-close-b.png` | `214f3d4b26bc…` | 25.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-standard-full-a.png` | `cutouts/tpl-vannon-wary-standard-full-a.png` | `60bdc5aa2ece…` | 51.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-standard-full-b.png` | `cutouts/tpl-vannon-wary-standard-full-b.png` | `d9119239d431…` | 51.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-strong-close-a.png` | `cutouts/tpl-vannon-wary-strong-close-a.png` | `0eb65d29877e…` | 25.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-strong-close-b.png` | `cutouts/tpl-vannon-wary-strong-close-b.png` | `37eec2a31468…` | 25.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-strong-full-a.png` | `cutouts/tpl-vannon-wary-strong-full-a.png` | `98ade3830a8b…` | 51.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-strong-full-b.png` | `cutouts/tpl-vannon-wary-strong-full-b.png` | `c5cb653cb593…` | 51.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-subtle-close-a.png` | `cutouts/tpl-vannon-wary-subtle-close-a.png` | `47b10a79d2ef…` | 23.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-subtle-close-b.png` | `cutouts/tpl-vannon-wary-subtle-close-b.png` | `e7fbd38fd0a4…` | 23.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-subtle-full-a.png` | `cutouts/tpl-vannon-wary-subtle-full-a.png` | `0e8952374608…` | 47.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/characters/vannon-wary-subtle-full-b.png` | `cutouts/tpl-vannon-wary-subtle-full-b.png` | `f665ef7abae3…` | 47.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/effects/fx-fog.png` | `fx/fx-fog.png` | `5026d06f5c9a…` | 158.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/effects/fx-glow-door.png` | `fx/fx-glow-door.png` | `7c7b27fce6fe…` | 86.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/effects/fx-rain.png` | `fx/fx-rain.png` | `5b31bde1ef07…` | 99.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/effects/fx-sparks.png` | `fx/fx-sparks.png` | `7acbe16d2efb…` | 8.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-atomizer-cut.png` | `proto/proto-cast-agent-atomizer-cut.png` | `385cd02713d1…` | 50.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-atomizer.png` | `proto/proto-cast-agent-atomizer.png` | `b0a792fc2310…` | 83.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-basher-cut.png` | `proto/proto-cast-agent-basher-cut.png` | `db68f1a72f0b…` | 67.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-basher.png` | `proto/proto-cast-agent-basher.png` | `cd26e20c5bcf…` | 88.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-code-researcher-cut.png` | `proto/proto-cast-agent-code-researcher-cut.png` | `c498d2e6d362…` | 60.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-code-researcher.png` | `proto/proto-cast-agent-code-researcher.png` | `6a11aa51de88…` | 90.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-code-searcher-cut.png` | `proto/proto-cast-agent-code-searcher-cut.png` | `1b71ed69d0da…` | 59.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-code-searcher.png` | `proto/proto-cast-agent-code-searcher.png` | `f8e34fcacba9…` | 90.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-compress-cut.png` | `proto/proto-cast-agent-compress-cut.png` | `b483fc74bdd6…` | 72.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-compress.png` | `proto/proto-cast-agent-compress.png` | `5a36355e3950…` | 96.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-department-manager-cut.png` | `proto/proto-cast-agent-department-manager-cut.png` | `04bae969a84c…` | 52.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-department-manager.png` | `proto/proto-cast-agent-department-manager.png` | `df57475227ee…` | 88.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-distill-cut.png` | `proto/proto-cast-agent-distill-cut.png` | `d3e5138143fe…` | 49.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-distill.png` | `proto/proto-cast-agent-distill.png` | `fe2342cdc407…` | 85.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-export-mapper-cut.png` | `proto/proto-cast-agent-export-mapper-cut.png` | `5cb4972dbdc1…` | 58.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-export-mapper.png` | `proto/proto-cast-agent-export-mapper.png` | `d50afbdc3cf0…` | 83.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-file-picker-cut.png` | `proto/proto-cast-agent-file-picker-cut.png` | `1b9798af2fca…` | 54.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-file-picker.png` | `proto/proto-cast-agent-file-picker.png` | `92c0c8ae9ea7…` | 90.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-function-mapper-cut.png` | `proto/proto-cast-agent-function-mapper-cut.png` | `3cd82fdfc585…` | 53.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-function-mapper.png` | `proto/proto-cast-agent-function-mapper.png` | `7517767bf55b…` | 89.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-gate-cut.png` | `proto/proto-cast-agent-gate-cut.png` | `41cca426f6d1…` | 59.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-gate.png` | `proto/proto-cast-agent-gate.png` | `fe538b152845…` | 90.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-harden-cut.png` | `proto/proto-cast-agent-harden-cut.png` | `5a24cad3b7e8…` | 65.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-harden.png` | `proto/proto-cast-agent-harden.png` | `4d5f8c83ee9f…` | 95.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-harvest-cut.png` | `proto/proto-cast-agent-harvest-cut.png` | `ca7274ce9179…` | 42.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-harvest.png` | `proto/proto-cast-agent-harvest.png` | `de7d18ede3c3…` | 99.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-jenova-cut.png` | `proto/proto-cast-agent-jenova-cut.png` | `517245732c30…` | 55.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-jenova.png` | `proto/proto-cast-agent-jenova.png` | `9098e2132ac8…` | 88.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-kontext-cut.png` | `proto/proto-cast-agent-kontext-cut.png` | `0992ad60f01c…` | 61.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-kontext.png` | `proto/proto-cast-agent-kontext.png` | `54db096d4a66…` | 94.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-lhytaria-cut.png` | `proto/proto-cast-agent-lhytaria-cut.png` | `10b2a13e9510…` | 58.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-lhytaria.png` | `proto/proto-cast-agent-lhytaria.png` | `31118a596324…` | 83.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-lillith-cut.png` | `proto/proto-cast-agent-lillith-cut.png` | `1d002d5cfad4…` | 60.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-lillith.png` | `proto/proto-cast-agent-lillith.png` | `8bef4cfaf211…` | 92.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-post-commit-cut.png` | `proto/proto-cast-agent-post-commit-cut.png` | `08c3bcdf39f0…` | 41.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-post-commit.png` | `proto/proto-cast-agent-post-commit.png` | `2a2d98cc0b47…` | 68.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-preflight-cut.png` | `proto/proto-cast-agent-preflight-cut.png` | `f80a90632787…` | 63.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-preflight.png` | `proto/proto-cast-agent-preflight.png` | `1b3f67fe0f7a…` | 90.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-publish-cut.png` | `proto/proto-cast-agent-publish-cut.png` | `eb27c8340fa6…` | 56.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-publish.png` | `proto/proto-cast-agent-publish.png` | `6d34092c97ce…` | 90.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-reason-cut.png` | `proto/proto-cast-agent-reason-cut.png` | `f776887fc359…` | 46.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-reason.png` | `proto/proto-cast-agent-reason.png` | `7e6c87f628a1…` | 73.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-red-team-cut.png` | `proto/proto-cast-agent-red-team-cut.png` | `933ad220db0d…` | 56.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-red-team.png` | `proto/proto-cast-agent-red-team.png` | `0d55f97223d1…` | 75.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-runner-cut.png` | `proto/proto-cast-agent-runner-cut.png` | `2dc48c13aed3…` | 58.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-runner.png` | `proto/proto-cast-agent-runner.png` | `09a757393172…` | 91.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-shinon-cut.png` | `proto/proto-cast-agent-shinon-cut.png` | `045a347f779f…` | 37.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-shinon.png` | `proto/proto-cast-agent-shinon.png` | `0bf90e3ddfa3…` | 82.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-static-analyst-cut.png` | `proto/proto-cast-agent-static-analyst-cut.png` | `3d19f7258981…` | 49.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-static-analyst.png` | `proto/proto-cast-agent-static-analyst.png` | `9c4da1c98747…` | 80.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-synthesize-cut.png` | `proto/proto-cast-agent-synthesize-cut.png` | `3a0c780046ae…` | 56.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-synthesize.png` | `proto/proto-cast-agent-synthesize.png` | `c144f6354ce6…` | 85.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-team-lead-cut.png` | `proto/proto-cast-agent-team-lead-cut.png` | `59a6f53ef683…` | 63.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-team-lead.png` | `proto/proto-cast-agent-team-lead.png` | `4d932428080d…` | 92.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-test-agent-cut.png` | `proto/proto-cast-agent-test-agent-cut.png` | `f7357943dc14…` | 59.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-test-agent.png` | `proto/proto-cast-agent-test-agent.png` | `60ba26a5234c…` | 84.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-thinker-cut.png` | `proto/proto-cast-agent-thinker-cut.png` | `004795d82400…` | 51.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-thinker.png` | `proto/proto-cast-agent-thinker.png` | `0cc4f7753dad…` | 83.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-vannon-cut.png` | `proto/proto-cast-agent-vannon-cut.png` | `5f819b74f892…` | 56.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/agent-vannon.png` | `proto/proto-cast-agent-vannon.png` | `72af9ef03bb0…` | 83.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/jenova-active.png` | `proto/proto-cast-jenova-active.png` | `6ba36ae7ac76…` | 92.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/jenova-done.png` | `proto/proto-cast-jenova-done.png` | `e9a8649112a4…` | 84.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/jenova-failed.png` | `proto/proto-cast-jenova-failed.png` | `5eed99bf2156…` | 91.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/jenova-idle.png` | `proto/proto-cast-jenova-idle.png` | `35d94e520403…` | 88.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/jenova-review.png` | `proto/proto-cast-jenova-review.png` | `3e90f907d598…` | 86.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/jenova-waiting.png` | `proto/proto-cast-jenova-waiting.png` | `aa869a048c1f…` | 89.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lhytaria-active.png` | `proto/proto-cast-lhytaria-active.png` | `f89108494911…` | 56.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lhytaria-done.png` | `proto/proto-cast-lhytaria-done.png` | `368a0dbae367…` | 46.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lhytaria-failed.png` | `proto/proto-cast-lhytaria-failed.png` | `14c00763ab02…` | 38.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lhytaria-idle.png` | `proto/proto-cast-lhytaria-idle.png` | `e0e47c749d80…` | 71.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lhytaria-review.png` | `proto/proto-cast-lhytaria-review.png` | `2d2c8f4d0e5d…` | 57.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lhytaria-waiting.png` | `proto/proto-cast-lhytaria-waiting.png` | `682e550c809a…` | 37.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lillith-active.png` | `proto/proto-cast-lillith-active.png` | `90e18b0701f1…` | 58.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lillith-done.png` | `proto/proto-cast-lillith-done.png` | `c9e5830da7c9…` | 54.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lillith-failed.png` | `proto/proto-cast-lillith-failed.png` | `2c3baab3361c…` | 54.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lillith-idle.png` | `proto/proto-cast-lillith-idle.png` | `33e27285f120…` | 76.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lillith-review.png` | `proto/proto-cast-lillith-review.png` | `891040e8a42c…` | 48.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/lillith-waiting.png` | `proto/proto-cast-lillith-waiting.png` | `aaa0768ddf44…` | 53.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/shinon-active.png` | `proto/proto-cast-shinon-active.png` | `41189d2e660d…` | 55.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/shinon-done.png` | `proto/proto-cast-shinon-done.png` | `5fef94a8c2cf…` | 49.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/shinon-failed.png` | `proto/proto-cast-shinon-failed.png` | `ab0d03d9d400…` | 53.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/shinon-idle.png` | `proto/proto-cast-shinon-idle.png` | `e9f81c9e11b6…` | 72.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/shinon-review.png` | `proto/proto-cast-shinon-review.png` | `ee5e9743e8c9…` | 59.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/shinon-waiting.png` | `proto/proto-cast-shinon-waiting.png` | `2ad67006895c…` | 52.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/vannon-active.png` | `proto/proto-cast-vannon-active.png` | `dbaebb6ffbcc…` | 51.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/vannon-done.png` | `proto/proto-cast-vannon-done.png` | `00ea54736b38…` | 59.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/vannon-failed.png` | `proto/proto-cast-vannon-failed.png` | `167abcd0b397…` | 44.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/vannon-idle.png` | `proto/proto-cast-vannon-idle.png` | `98e3b5536dfb…` | 68.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/vannon-review.png` | `proto/proto-cast-vannon-review.png` | `c8a4e0bae0e8…` | 59.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/cast30/states/vannon-waiting.png` | `proto/proto-cast-vannon-waiting.png` | `0a43e1bc5865…` | 37.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/legacy-lhytaria-photo.png` | `proto/proto-cast-legacy-lhytaria-photo.png` | `8726de406455…` | 146.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/legacy-lillith-photo.png` | `proto/proto-cast-legacy-lillith-photo.png` | `496ad8a502da…` | 138.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/legacy-shinon-photo.png` | `proto/proto-cast-legacy-shinon-photo.png` | `c8e80c7a1cb6…` | 129.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/legacy-vannon-photo.png` | `proto/proto-cast-legacy-vannon-photo.png` | `be7161b0e53d…` | 129.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/generated/jenova-stylefill.png` | `proto/proto-cast-jenova-stylefill.png` | `f039e43fa881…` | 127.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/generated/lhytaria-stylefill.png` | `proto/proto-cast-lhytaria-stylefill.png` | `5ad42265bade…` | 139.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/generated/lillith-stylefill.png` | `proto/proto-cast-lillith-stylefill.png` | `86555b5840c6…` | 130.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/generated/shinon-stylefill.png` | `proto/proto-cast-shinon-stylefill.png` | `7538cfa6328b…` | 124.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/generated/vannon-stylefill.png` | `proto/proto-cast-vannon-stylefill.png` | `c473fe191a0c…` | 136.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-lhytaria-a.png` | `proto/proto-cast-legacy-lhytaria-a.png` | `59a8cd9d16ab…` | 16.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-lhytaria-b.png` | `proto/proto-cast-legacy-lhytaria-b.png` | `33589757acb9…` | 23.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-lillith-a.png` | `proto/proto-cast-legacy-lillith-a.png` | `5a74a2b91664…` | 21.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-lillith-b.png` | `proto/proto-cast-legacy-lillith-b.png` | `d3e5d8c4a509…` | 24.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-shinon-a.png` | `proto/proto-cast-legacy-shinon-a.png` | `9e5b4b04a41c…` | 37.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-shinon-b.png` | `proto/proto-cast-legacy-shinon-b.png` | `b97508f20d94…` | 26.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-vannon-a.png` | `proto/proto-cast-legacy-vannon-a.png` | `5f0ed8f2dfed…` | 24.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/rejected/legacy-vannon-b.png` | `proto/proto-cast-legacy-vannon-b.png` | `459f8c89e285…` | 28.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-atomizer-cut.png` | `proto/proto-cast-agent-atomizer-cut.png` | `385cd02713d1…` | 50.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-atomizer.png` | `proto/proto-cast-agent-atomizer.png` | `b0a792fc2310…` | 83.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-basher-cut.png` | `proto/proto-cast-agent-basher-cut.png` | `db68f1a72f0b…` | 67.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-basher.png` | `proto/proto-cast-agent-basher.png` | `cd26e20c5bcf…` | 88.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-code-researcher-cut.png` | `proto/proto-cast-agent-code-researcher-cut.png` | `c498d2e6d362…` | 60.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-code-researcher.png` | `proto/proto-cast-agent-code-researcher.png` | `6a11aa51de88…` | 90.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-code-searcher-cut.png` | `proto/proto-cast-agent-code-searcher-cut.png` | `1b71ed69d0da…` | 59.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-code-searcher.png` | `proto/proto-cast-agent-code-searcher.png` | `f8e34fcacba9…` | 90.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-compress-cut.png` | `proto/proto-cast-agent-compress-cut.png` | `b483fc74bdd6…` | 72.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-compress.png` | `proto/proto-cast-agent-compress.png` | `5a36355e3950…` | 96.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-department-manager-cut.png` | `proto/proto-cast-agent-department-manager-cut.png` | `04bae969a84c…` | 52.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-department-manager.png` | `proto/proto-cast-agent-department-manager.png` | `df57475227ee…` | 88.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-distill-cut.png` | `proto/proto-cast-agent-distill-cut.png` | `d3e5138143fe…` | 49.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-distill.png` | `proto/proto-cast-agent-distill.png` | `fe2342cdc407…` | 85.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-export-mapper-cut.png` | `proto/proto-cast-agent-export-mapper-cut.png` | `5cb4972dbdc1…` | 58.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-export-mapper.png` | `proto/proto-cast-agent-export-mapper.png` | `d50afbdc3cf0…` | 83.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-file-picker-cut.png` | `proto/proto-cast-agent-file-picker-cut.png` | `1b9798af2fca…` | 54.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-file-picker.png` | `proto/proto-cast-agent-file-picker.png` | `92c0c8ae9ea7…` | 90.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-function-mapper-cut.png` | `proto/proto-cast-agent-function-mapper-cut.png` | `3cd82fdfc585…` | 53.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-function-mapper.png` | `proto/proto-cast-agent-function-mapper.png` | `7517767bf55b…` | 89.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-gate-cut.png` | `proto/proto-cast-agent-gate-cut.png` | `41cca426f6d1…` | 59.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-gate.png` | `proto/proto-cast-agent-gate.png` | `fe538b152845…` | 90.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-harden-cut.png` | `proto/proto-cast-agent-harden-cut.png` | `5a24cad3b7e8…` | 65.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-harden.png` | `proto/proto-cast-agent-harden.png` | `4d5f8c83ee9f…` | 95.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-harvest-cut.png` | `proto/proto-cast-agent-harvest-cut.png` | `ca7274ce9179…` | 42.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-harvest.png` | `proto/proto-cast-agent-harvest.png` | `de7d18ede3c3…` | 99.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-jenova-cut.png` | `proto/proto-cast-agent-jenova-cut.png` | `517245732c30…` | 55.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-jenova.png` | `proto/proto-cast-agent-jenova.png` | `9098e2132ac8…` | 88.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-kontext-cut.png` | `proto/proto-cast-agent-kontext-cut.png` | `0992ad60f01c…` | 61.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-kontext.png` | `proto/proto-cast-agent-kontext.png` | `54db096d4a66…` | 94.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-lhytaria-cut.png` | `proto/proto-cast-agent-lhytaria-cut.png` | `10b2a13e9510…` | 58.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-lhytaria.png` | `proto/proto-cast-agent-lhytaria.png` | `31118a596324…` | 83.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-lillith-cut.png` | `proto/proto-cast-agent-lillith-cut.png` | `1d002d5cfad4…` | 60.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-lillith.png` | `proto/proto-cast-agent-lillith.png` | `8bef4cfaf211…` | 92.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-post-commit-cut.png` | `proto/proto-cast-agent-post-commit-cut.png` | `08c3bcdf39f0…` | 41.7 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-post-commit.png` | `proto/proto-cast-agent-post-commit.png` | `2a2d98cc0b47…` | 68.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-preflight-cut.png` | `proto/proto-cast-agent-preflight-cut.png` | `f80a90632787…` | 63.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-preflight.png` | `proto/proto-cast-agent-preflight.png` | `1b3f67fe0f7a…` | 90.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-publish-cut.png` | `proto/proto-cast-agent-publish-cut.png` | `eb27c8340fa6…` | 56.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-publish.png` | `proto/proto-cast-agent-publish.png` | `6d34092c97ce…` | 90.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-reason-cut.png` | `proto/proto-cast-agent-reason-cut.png` | `f776887fc359…` | 46.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-reason.png` | `proto/proto-cast-agent-reason.png` | `7e6c87f628a1…` | 73.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-red-team-cut.png` | `proto/proto-cast-agent-red-team-cut.png` | `933ad220db0d…` | 56.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-red-team.png` | `proto/proto-cast-agent-red-team.png` | `0d55f97223d1…` | 75.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-runner-cut.png` | `proto/proto-cast-agent-runner-cut.png` | `2dc48c13aed3…` | 58.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-runner.png` | `proto/proto-cast-agent-runner.png` | `09a757393172…` | 91.4 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-shinon-cut.png` | `proto/proto-cast-agent-shinon-cut.png` | `045a347f779f…` | 37.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-shinon.png` | `proto/proto-cast-agent-shinon.png` | `0bf90e3ddfa3…` | 82.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-static-analyst-cut.png` | `proto/proto-cast-agent-static-analyst-cut.png` | `3d19f7258981…` | 49.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-static-analyst.png` | `proto/proto-cast-agent-static-analyst.png` | `9c4da1c98747…` | 80.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-synthesize-cut.png` | `proto/proto-cast-agent-synthesize-cut.png` | `3a0c780046ae…` | 56.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-synthesize.png` | `proto/proto-cast-agent-synthesize.png` | `c144f6354ce6…` | 85.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-team-lead-cut.png` | `proto/proto-cast-agent-team-lead-cut.png` | `59a6f53ef683…` | 63.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-team-lead.png` | `proto/proto-cast-agent-team-lead.png` | `4d932428080d…` | 92.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-test-agent-cut.png` | `proto/proto-cast-agent-test-agent-cut.png` | `f7357943dc14…` | 59.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-test-agent.png` | `proto/proto-cast-agent-test-agent.png` | `60ba26a5234c…` | 84.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-thinker-cut.png` | `proto/proto-cast-agent-thinker-cut.png` | `004795d82400…` | 51.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-thinker.png` | `proto/proto-cast-agent-thinker.png` | `0cc4f7753dad…` | 83.6 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-vannon-cut.png` | `proto/proto-cast-agent-vannon-cut.png` | `5f819b74f892…` | 56.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/agent-vannon.png` | `proto/proto-cast-agent-vannon.png` | `72af9ef03bb0…` | 83.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/banner-jenova.webp` | `proto/proto-cast-banner-jenova.webp` | `752ecccd0642…` | 12.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/banner-lhytaria.webp` | `proto/proto-cast-banner-lhytaria.webp` | `c556d1cda5cf…` | 9.5 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/banner-lillith.webp` | `proto/proto-cast-banner-lillith.webp` | `6472d9095080…` | 7.3 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/banner-shinon.webp` | `proto/proto-cast-banner-shinon.webp` | `2289d44ce7ae…` | 9.0 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/banner-vannon.webp` | `proto/proto-cast-banner-vannon.webp` | `b63e59141bad…` | 8.2 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/legacy-lhytaria-photo.png` | `proto/proto-cast-legacy-lhytaria-photo.png` | `8726de406455…` | 146.9 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/legacy-lillith-photo.png` | `proto/proto-cast-legacy-lillith-photo.png` | `496ad8a502da…` | 138.1 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/legacy-shinon-photo.png` | `proto/proto-cast-legacy-shinon-photo.png` | `c8e80c7a1cb6…` | 129.8 | bleibt (bewusst im Repo, siehe unten) |
| `assets/templates/references/portraits-sorted/usable/legacy-vannon-photo.png` | `proto/proto-cast-legacy-vannon-photo.png` | `be7161b0e53d…` | 129.3 | bleibt (bewusst im Repo, siehe unten) |

## Entfernt (Quittung)

| Repo-Pfad (weg) | Store-Pfad (behalten) | sha256 | KiB | Commit (loescht die Kopie) |
|---|---|---|---:|---|
| `assets/chapter01/ad-face.jpg` | `proto/proto-bg-ad-face.jpg` | `f3295908dfa0…` | 202.5 | `bea69ab1bcc7…` |
| `assets/chapter01/backstreet.jpg` | `backgrounds/backstreet-night.jpg` | `eca2145a3297…` | 211.2 | `75c3a5169725…` |
| `assets/chapter01/city-normal.jpg` | `backgrounds/city-street-night-legacy.jpg` | `345cdeed0944…` | 261.1 | `75c3a5169725…` |
| `assets/chapter01/server-room.jpg` | `backgrounds/server-room-rack.jpg` | `2130cd0b5472…` | 166.3 | `75c3a5169725…` |
| `assets/chapter01/stairwell.jpg` | `backgrounds/stairwell-night-legacy.jpg` | `be219153c87e…` | 178.5 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/contact-sheet.jpg` | `references/chapter01-contact-sheet.jpg` | `53859d19ca0e…` | 194.1 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/lhytaria-arms-crossed.png` | `cutouts/lhytaria-arms-crossed.png` | `8a70ea6b7cb9…` | 339.2 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/lhytaria-edit-focused.png` | `cutouts/lhytaria-edit-focused.png` | `28ffa5a5492d…` | 415.1 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/lillith-challenge.png` | `cutouts/lillith-challenge.png` | `7bcd646f0c11…` | 602.1 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/lillith-close-amused.png` | `cutouts/lillith-close-amused.png` | `f4a2c0b08f29…` | 1277.2 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/lillith-lean-smirk.png` | `cutouts/lillith-lean-smirk.png` | `e915ae87a475…` | 418.9 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/shinon-close-concerned.png` | `cutouts/shinon-close-concerned.png` | `492e2b137290…` | 1027.8 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/shinon-command.png` | `cutouts/shinon-command.png` | `229a04e91c0e…` | 341.0 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/shinon-terminal-neutral.png` | `cutouts/shinon-terminal-neutral.png` | `8f189520e9ba…` | 335.1 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/vannon-close-defensive.png` | `cutouts/vannon-close-defensive.png` | `9f34a7984593…` | 1137.4 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/vannon-desk-guarded.png` | `cutouts/vannon-desk-guarded.png` | `23cc210e56e1…` | 686.9 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/cutouts/vannon-stand-wary.png` | `cutouts/vannon-stand-wary.png` | `778ac2f0c1f5…` | 413.9 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/lhytaria-arms-crossed.jpg` | `references/lhytaria-arms-crossed-raw.jpg` | `6c0d1dbcf8ec…` | 50.9 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/lhytaria-close-skeptical.jpg` | `references/lhytaria-close-skeptical-raw.jpg` | `c471516fd438…` | 105.4 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/lhytaria-edit-focused.jpg` | `references/lhytaria-edit-focused-raw.jpg` | `524f166fe6bb…` | 60.1 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/lillith-challenge.jpg` | `references/lillith-challenge-raw.jpg` | `2cab33d53ed0…` | 73.3 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/lillith-close-amused.jpg` | `references/lillith-close-amused-raw.jpg` | `fa97a7e1bdce…` | 119.2 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/lillith-lean-smirk.jpg` | `references/lillith-lean-smirk-raw.jpg` | `37fa89ddeab3…` | 56.6 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/shinon-close-concerned.jpg` | `references/shinon-close-concerned-raw.jpg` | `551c32eb0e7d…` | 106.2 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/shinon-command.jpg` | `references/shinon-command-raw.jpg` | `8151badad50b…` | 53.3 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/shinon-terminal-neutral.jpg` | `references/shinon-terminal-neutral-raw.jpg` | `499f6c857aa2…` | 51.0 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/vannon-close-defensive.jpg` | `references/vannon-close-defensive-raw.jpg` | `2036b51635e1…` | 110.7 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/vannon-desk-guarded.jpg` | `references/vannon-desk-guarded-raw.jpg` | `c15eb0a7b2e7…` | 86.2 | `75c3a5169725…` |
| `assets/chapter01/v2/cast/raw/vannon-stand-wary.jpg` | `references/vannon-stand-wary-raw.jpg` | `035582de3c94…` | 59.9 | `75c3a5169725…` |
| `assets/chapter01/vannon-street-2.jpg` | `proto/proto-bg-vannon-street-2.jpg` | `95c2181ad7c7…` | 161.2 | `bea69ab1bcc7…` |

## Verweise im Vertrag

Die drei Abnahme-Verträge nennen 34 Bild-Verweise: **27 Store-IDs** und **7 Repo-Pfade** (assets/chapter01/door.jpg, assets/chapter01/workshop-wide.jpg).

