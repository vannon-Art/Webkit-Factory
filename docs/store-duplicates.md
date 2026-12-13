# Doppelungen: Repo-Bild und Store-Datei mit gleichem Inhalt

Erzeugt von `npm run store:inventory`. Gleicher Inhalt heißt: gleicher sha256 über die ganze Datei, nicht ähnlich, nicht gleicher Name.

**200 Repo-Bilder sind Kopien einer Store-Datei.** 28 davon wurden in diesem Job entfernt; die Quittung steht in `docs/store-inventory.json` unter `migrated`.

| Repo-Pfad | Store-Pfad | sha256 | KiB | Status |
|---|---|---|---:|---|
| `assets/portraits/lhytaria.jpg` | `references/lhytaria-portrait.jpg` | `bc0144ff0eeb…` | 113.8 | bleibt (siehe store-gaps.md) |
| `assets/portraits/lillith.jpg` | `references/lillith-portrait.jpg` | `b952fcb41e3f…` | 108.9 | bleibt (siehe store-gaps.md) |
| `assets/portraits/shinon.jpg` | `references/shinon-portrait.jpg` | `2d8a34d2c447…` | 126.3 | bleibt (siehe store-gaps.md) |
| `assets/portraits/vannon.jpg` | `references/vannon-portrait.jpg` | `0d470ec092a4…` | 109.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-standard-close-a.png` | `cutouts/tpl-lhytaria-critical-standard-close-a.png` | `c2871241d824…` | 27.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-standard-close-b.png` | `cutouts/tpl-lhytaria-critical-standard-close-b.png` | `42575dcfa6b6…` | 27.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-standard-full-a.png` | `cutouts/tpl-lhytaria-critical-standard-full-a.png` | `f8cf45dffe9b…` | 44.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-standard-full-b.png` | `cutouts/tpl-lhytaria-critical-standard-full-b.png` | `1f29c8564a6c…` | 44.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-strong-close-a.png` | `cutouts/tpl-lhytaria-critical-strong-close-a.png` | `9ca6fffd7558…` | 28.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-strong-close-b.png` | `cutouts/tpl-lhytaria-critical-strong-close-b.png` | `4f6d256119da…` | 27.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-strong-full-a.png` | `cutouts/tpl-lhytaria-critical-strong-full-a.png` | `cf17da635ced…` | 45.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-strong-full-b.png` | `cutouts/tpl-lhytaria-critical-strong-full-b.png` | `1596b885e9bd…` | 45.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-subtle-close-a.png` | `cutouts/tpl-lhytaria-critical-subtle-close-a.png` | `09100c57e1d2…` | 24.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-subtle-close-b.png` | `cutouts/tpl-lhytaria-critical-subtle-close-b.png` | `995b75ae9934…` | 24.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-subtle-full-a.png` | `cutouts/tpl-lhytaria-critical-subtle-full-a.png` | `72754c8d25d1…` | 41.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-critical-subtle-full-b.png` | `cutouts/tpl-lhytaria-critical-subtle-full-b.png` | `74be81cbf72a…` | 41.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-standard-close-a.png` | `cutouts/tpl-lhytaria-focused-standard-close-a.png` | `945ec7ab4163…` | 37.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-standard-close-b.png` | `cutouts/tpl-lhytaria-focused-standard-close-b.png` | `4007c283f6ec…` | 37.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-standard-full-a.png` | `cutouts/tpl-lhytaria-focused-standard-full-a.png` | `22ccc78c7dcf…` | 52.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-standard-full-b.png` | `cutouts/tpl-lhytaria-focused-standard-full-b.png` | `59e58cdae707…` | 52.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-strong-close-a.png` | `cutouts/tpl-lhytaria-focused-strong-close-a.png` | `c44d1cff49d7…` | 38.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-strong-close-b.png` | `cutouts/tpl-lhytaria-focused-strong-close-b.png` | `5fe05b0f8715…` | 37.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-strong-full-a.png` | `cutouts/tpl-lhytaria-focused-strong-full-a.png` | `7197982bb226…` | 53.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-strong-full-b.png` | `cutouts/tpl-lhytaria-focused-strong-full-b.png` | `fbccf6f4fbe7…` | 53.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-subtle-close-a.png` | `cutouts/tpl-lhytaria-focused-subtle-close-a.png` | `cd9ee210241d…` | 35.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-subtle-close-b.png` | `cutouts/tpl-lhytaria-focused-subtle-close-b.png` | `a676c979124a…` | 35.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-subtle-full-a.png` | `cutouts/tpl-lhytaria-focused-subtle-full-a.png` | `e3dfe4333a90…` | 48.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-focused-subtle-full-b.png` | `cutouts/tpl-lhytaria-focused-subtle-full-b.png` | `c9f9c1315920…` | 48.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-close-a.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-close-a.png` | `283dc449943a…` | 28.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-close-b.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-close-b.png` | `3200c384da71…` | 28.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-full-a.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-full-a.png` | `779cfb1321a7…` | 45.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-standard-full-b.png` | `cutouts/tpl-lhytaria-neutral-derived-standard-full-b.png` | `7a8d8575b115…` | 45.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-close-a.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-close-a.png` | `84ae81a639c0…` | 28.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-close-b.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-close-b.png` | `9a3580f871f7…` | 28.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-full-a.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-full-a.png` | `c2bdc36db9fe…` | 46.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-strong-full-b.png` | `cutouts/tpl-lhytaria-neutral-derived-strong-full-b.png` | `3c99a23d372c…` | 46.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-close-a.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-close-a.png` | `5736b27509cd…` | 25.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-close-b.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-close-b.png` | `e0ab9a17c26a…` | 25.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-full-a.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-full-a.png` | `c35719777e66…` | 42.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-neutral-derived-subtle-full-b.png` | `cutouts/tpl-lhytaria-neutral-derived-subtle-full-b.png` | `14e592183539…` | 42.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-standard-close-a.png` | `cutouts/tpl-lhytaria-skeptical-standard-close-a.png` | `558307f29f1a…` | 53.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-standard-close-b.png` | `cutouts/tpl-lhytaria-skeptical-standard-close-b.png` | `449d87448685…` | 53.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-standard-full-a.png` | `cutouts/tpl-lhytaria-skeptical-standard-full-a.png` | `2316632397aa…` | 131.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-standard-full-b.png` | `cutouts/tpl-lhytaria-skeptical-standard-full-b.png` | `2e34da57bf48…` | 131.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-strong-close-a.png` | `cutouts/tpl-lhytaria-skeptical-strong-close-a.png` | `6563ea51402f…` | 55.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-strong-close-b.png` | `cutouts/tpl-lhytaria-skeptical-strong-close-b.png` | `a4d6c45b8e79…` | 55.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-strong-full-a.png` | `cutouts/tpl-lhytaria-skeptical-strong-full-a.png` | `e83212f09997…` | 136.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-strong-full-b.png` | `cutouts/tpl-lhytaria-skeptical-strong-full-b.png` | `5e4c5ace8a18…` | 136.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-subtle-close-a.png` | `cutouts/tpl-lhytaria-skeptical-subtle-close-a.png` | `ba4ee3616aec…` | 48.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-subtle-close-b.png` | `cutouts/tpl-lhytaria-skeptical-subtle-close-b.png` | `79f23d661fb4…` | 48.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-subtle-full-a.png` | `cutouts/tpl-lhytaria-skeptical-subtle-full-a.png` | `3f127f0f5b6e…` | 118.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lhytaria-skeptical-subtle-full-b.png` | `cutouts/tpl-lhytaria-skeptical-subtle-full-b.png` | `56eecd5af686…` | 118.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-standard-close-a.png` | `cutouts/tpl-lillith-aggressive-standard-close-a.png` | `b92c8d52d51b…` | 44.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-standard-close-b.png` | `cutouts/tpl-lillith-aggressive-standard-close-b.png` | `4964b55a8e41…` | 44.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-standard-full-a.png` | `cutouts/tpl-lillith-aggressive-standard-full-a.png` | `eab78b9c8642…` | 69.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-standard-full-b.png` | `cutouts/tpl-lillith-aggressive-standard-full-b.png` | `b95b0f58b8b5…` | 69.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-strong-close-a.png` | `cutouts/tpl-lillith-aggressive-strong-close-a.png` | `2d78c45d4d70…` | 45.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-strong-close-b.png` | `cutouts/tpl-lillith-aggressive-strong-close-b.png` | `f4829755e1f4…` | 45.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-strong-full-a.png` | `cutouts/tpl-lillith-aggressive-strong-full-a.png` | `03c8dfd5d58a…` | 70.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-strong-full-b.png` | `cutouts/tpl-lillith-aggressive-strong-full-b.png` | `cd0e25adf8a7…` | 70.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-subtle-close-a.png` | `cutouts/tpl-lillith-aggressive-subtle-close-a.png` | `1459a7f44ba1…` | 41.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-subtle-close-b.png` | `cutouts/tpl-lillith-aggressive-subtle-close-b.png` | `421a18b603f4…` | 41.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-subtle-full-a.png` | `cutouts/tpl-lillith-aggressive-subtle-full-a.png` | `3c742d3aba53…` | 63.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-aggressive-subtle-full-b.png` | `cutouts/tpl-lillith-aggressive-subtle-full-b.png` | `0653be3a9e12…` | 63.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-standard-close-a.png` | `cutouts/tpl-lillith-amused-standard-close-a.png` | `18365bf89688…` | 54.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-standard-close-b.png` | `cutouts/tpl-lillith-amused-standard-close-b.png` | `47eb35690201…` | 54.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-standard-full-a.png` | `cutouts/tpl-lillith-amused-standard-full-a.png` | `593075193d21…` | 112.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-standard-full-b.png` | `cutouts/tpl-lillith-amused-standard-full-b.png` | `1d66bf514d82…` | 112.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-strong-close-a.png` | `cutouts/tpl-lillith-amused-strong-close-a.png` | `9509123ea718…` | 54.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-strong-close-b.png` | `cutouts/tpl-lillith-amused-strong-close-b.png` | `bb0ac2c607ac…` | 54.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-strong-full-a.png` | `cutouts/tpl-lillith-amused-strong-full-a.png` | `22a8641ef11c…` | 115.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-strong-full-b.png` | `cutouts/tpl-lillith-amused-strong-full-b.png` | `7e70714b1bcb…` | 115.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-subtle-close-a.png` | `cutouts/tpl-lillith-amused-subtle-close-a.png` | `09d3f7bbf770…` | 48.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-subtle-close-b.png` | `cutouts/tpl-lillith-amused-subtle-close-b.png` | `e779636cb306…` | 48.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-subtle-full-a.png` | `cutouts/tpl-lillith-amused-subtle-full-a.png` | `d9345c5f9b49…` | 104.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-amused-subtle-full-b.png` | `cutouts/tpl-lillith-amused-subtle-full-b.png` | `637c1478e8c2…` | 104.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-standard-close-a.png` | `cutouts/tpl-lillith-mocking-derived-standard-close-a.png` | `95658b978301…` | 45.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-standard-close-b.png` | `cutouts/tpl-lillith-mocking-derived-standard-close-b.png` | `a5bad03a0fba…` | 45.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-standard-full-a.png` | `cutouts/tpl-lillith-mocking-derived-standard-full-a.png` | `c4d7896fa953…` | 70.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-standard-full-b.png` | `cutouts/tpl-lillith-mocking-derived-standard-full-b.png` | `dfd6a140ad81…` | 70.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-strong-close-a.png` | `cutouts/tpl-lillith-mocking-derived-strong-close-a.png` | `14de8f2fdbcb…` | 45.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-strong-close-b.png` | `cutouts/tpl-lillith-mocking-derived-strong-close-b.png` | `c43e53353b1a…` | 45.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-strong-full-a.png` | `cutouts/tpl-lillith-mocking-derived-strong-full-a.png` | `6b9f78e1f3ab…` | 71.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-strong-full-b.png` | `cutouts/tpl-lillith-mocking-derived-strong-full-b.png` | `3338b361454c…` | 71.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-subtle-close-a.png` | `cutouts/tpl-lillith-mocking-derived-subtle-close-a.png` | `2caeaa251b9f…` | 41.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-subtle-close-b.png` | `cutouts/tpl-lillith-mocking-derived-subtle-close-b.png` | `af9996df0125…` | 41.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-subtle-full-a.png` | `cutouts/tpl-lillith-mocking-derived-subtle-full-a.png` | `3b40320b7a09…` | 65.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-mocking-derived-subtle-full-b.png` | `cutouts/tpl-lillith-mocking-derived-subtle-full-b.png` | `48cd8a90bb56…` | 65.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-standard-close-a.png` | `cutouts/tpl-lillith-smug-standard-close-a.png` | `946ae83b8521…` | 30.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-standard-close-b.png` | `cutouts/tpl-lillith-smug-standard-close-b.png` | `a916dd938479…` | 30.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-standard-full-a.png` | `cutouts/tpl-lillith-smug-standard-full-a.png` | `4ef254f57de8…` | 48.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-standard-full-b.png` | `cutouts/tpl-lillith-smug-standard-full-b.png` | `1207cff3896b…` | 48.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-strong-close-a.png` | `cutouts/tpl-lillith-smug-strong-close-a.png` | `027c343ef6fa…` | 30.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-strong-close-b.png` | `cutouts/tpl-lillith-smug-strong-close-b.png` | `8fef271231ec…` | 30.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-strong-full-a.png` | `cutouts/tpl-lillith-smug-strong-full-a.png` | `4053b0fbe646…` | 49.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-strong-full-b.png` | `cutouts/tpl-lillith-smug-strong-full-b.png` | `0b24954a299e…` | 49.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-subtle-close-a.png` | `cutouts/tpl-lillith-smug-subtle-close-a.png` | `5bdc4a02e3a1…` | 27.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-subtle-close-b.png` | `cutouts/tpl-lillith-smug-subtle-close-b.png` | `22af01f769ec…` | 27.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-subtle-full-a.png` | `cutouts/tpl-lillith-smug-subtle-full-a.png` | `74e70c92c4d6…` | 45.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/lillith-smug-subtle-full-b.png` | `cutouts/tpl-lillith-smug-subtle-full-b.png` | `f327ffc4cb71…` | 45.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-standard-close-a.png` | `cutouts/tpl-shinon-alert-derived-standard-close-a.png` | `c67bfef45690…` | 23.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-standard-close-b.png` | `cutouts/tpl-shinon-alert-derived-standard-close-b.png` | `a8a51048f172…` | 23.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-standard-full-a.png` | `cutouts/tpl-shinon-alert-derived-standard-full-a.png` | `0a5a01cbe12f…` | 46.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-standard-full-b.png` | `cutouts/tpl-shinon-alert-derived-standard-full-b.png` | `2d59edd5fa31…` | 46.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-strong-close-a.png` | `cutouts/tpl-shinon-alert-derived-strong-close-a.png` | `17a4dc76b94f…` | 23.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-strong-close-b.png` | `cutouts/tpl-shinon-alert-derived-strong-close-b.png` | `3d807764dae4…` | 23.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-strong-full-a.png` | `cutouts/tpl-shinon-alert-derived-strong-full-a.png` | `872938894f78…` | 47.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-strong-full-b.png` | `cutouts/tpl-shinon-alert-derived-strong-full-b.png` | `8a29428fb4e2…` | 47.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-subtle-close-a.png` | `cutouts/tpl-shinon-alert-derived-subtle-close-a.png` | `ee8601feba3c…` | 21.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-subtle-close-b.png` | `cutouts/tpl-shinon-alert-derived-subtle-close-b.png` | `7e70636590d7…` | 21.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-subtle-full-a.png` | `cutouts/tpl-shinon-alert-derived-subtle-full-a.png` | `e5b122aaee8b…` | 42.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-alert-derived-subtle-full-b.png` | `cutouts/tpl-shinon-alert-derived-subtle-full-b.png` | `69ca65fffd8e…` | 42.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-standard-close-a.png` | `cutouts/tpl-shinon-calm-standard-close-a.png` | `5c0aea3dd831…` | 21.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-standard-close-b.png` | `cutouts/tpl-shinon-calm-standard-close-b.png` | `cabf0a54a4af…` | 21.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-standard-full-a.png` | `cutouts/tpl-shinon-calm-standard-full-a.png` | `fa08540e61e8…` | 42.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-standard-full-b.png` | `cutouts/tpl-shinon-calm-standard-full-b.png` | `f6998e2b876d…` | 42.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-strong-close-a.png` | `cutouts/tpl-shinon-calm-strong-close-a.png` | `0cf8cfefffee…` | 21.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-strong-close-b.png` | `cutouts/tpl-shinon-calm-strong-close-b.png` | `5dd52d1d6147…` | 21.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-strong-full-a.png` | `cutouts/tpl-shinon-calm-strong-full-a.png` | `6a9f23d8b369…` | 43.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-strong-full-b.png` | `cutouts/tpl-shinon-calm-strong-full-b.png` | `38a71bded5e3…` | 43.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-subtle-close-a.png` | `cutouts/tpl-shinon-calm-subtle-close-a.png` | `ce2cc6fabee8…` | 20.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-subtle-close-b.png` | `cutouts/tpl-shinon-calm-subtle-close-b.png` | `2ac0a03b4a99…` | 20.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-subtle-full-a.png` | `cutouts/tpl-shinon-calm-subtle-full-a.png` | `3de86b793325…` | 40.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-calm-subtle-full-b.png` | `cutouts/tpl-shinon-calm-subtle-full-b.png` | `52b8659471b8…` | 40.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-standard-close-a.png` | `cutouts/tpl-shinon-commanding-standard-close-a.png` | `c8c53e93e3d4…` | 23.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-standard-close-b.png` | `cutouts/tpl-shinon-commanding-standard-close-b.png` | `30ffa5348aee…` | 23.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-standard-full-a.png` | `cutouts/tpl-shinon-commanding-standard-full-a.png` | `25736e059925…` | 45.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-standard-full-b.png` | `cutouts/tpl-shinon-commanding-standard-full-b.png` | `9f1b5b861398…` | 45.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-strong-close-a.png` | `cutouts/tpl-shinon-commanding-strong-close-a.png` | `58e23a8b8d52…` | 23.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-strong-close-b.png` | `cutouts/tpl-shinon-commanding-strong-close-b.png` | `72feffa1ac26…` | 23.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-strong-full-a.png` | `cutouts/tpl-shinon-commanding-strong-full-a.png` | `27dfab28cab7…` | 46.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-strong-full-b.png` | `cutouts/tpl-shinon-commanding-strong-full-b.png` | `a11be52c9f9a…` | 46.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-subtle-close-a.png` | `cutouts/tpl-shinon-commanding-subtle-close-a.png` | `ed8abe67890b…` | 21.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-subtle-close-b.png` | `cutouts/tpl-shinon-commanding-subtle-close-b.png` | `64c9772cbc51…` | 21.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-subtle-full-a.png` | `cutouts/tpl-shinon-commanding-subtle-full-a.png` | `4aa0b645952a…` | 41.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-commanding-subtle-full-b.png` | `cutouts/tpl-shinon-commanding-subtle-full-b.png` | `c5f2d9a1caec…` | 41.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-standard-close-a.png` | `cutouts/tpl-shinon-concerned-standard-close-a.png` | `8956e13a88d6…` | 47.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-standard-close-b.png` | `cutouts/tpl-shinon-concerned-standard-close-b.png` | `066e6215d554…` | 47.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-standard-full-a.png` | `cutouts/tpl-shinon-concerned-standard-full-a.png` | `0a3e9913a998…` | 100.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-standard-full-b.png` | `cutouts/tpl-shinon-concerned-standard-full-b.png` | `49ca5ef50e97…` | 100.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-strong-close-a.png` | `cutouts/tpl-shinon-concerned-strong-close-a.png` | `ae3447df7d07…` | 46.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-strong-close-b.png` | `cutouts/tpl-shinon-concerned-strong-close-b.png` | `cf3e6ec7f043…` | 46.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-strong-full-a.png` | `cutouts/tpl-shinon-concerned-strong-full-a.png` | `7ac1bd1e53f3…` | 101.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-strong-full-b.png` | `cutouts/tpl-shinon-concerned-strong-full-b.png` | `91a6ce0edc30…` | 101.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-subtle-close-a.png` | `cutouts/tpl-shinon-concerned-subtle-close-a.png` | `e670559ff553…` | 42.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-subtle-close-b.png` | `cutouts/tpl-shinon-concerned-subtle-close-b.png` | `d29c205a298d…` | 43.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-subtle-full-a.png` | `cutouts/tpl-shinon-concerned-subtle-full-a.png` | `6080333a7222…` | 91.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/shinon-concerned-subtle-full-b.png` | `cutouts/tpl-shinon-concerned-subtle-full-b.png` | `c75d324ad96a…` | 91.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-standard-close-a.png` | `cutouts/tpl-vannon-calm-derived-standard-close-a.png` | `6cb13d6911c8…` | 26.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-standard-close-b.png` | `cutouts/tpl-vannon-calm-derived-standard-close-b.png` | `b13452625820…` | 26.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-standard-full-a.png` | `cutouts/tpl-vannon-calm-derived-standard-full-a.png` | `afee36a18caf…` | 51.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-standard-full-b.png` | `cutouts/tpl-vannon-calm-derived-standard-full-b.png` | `f8b5f97d2580…` | 51.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-strong-close-a.png` | `cutouts/tpl-vannon-calm-derived-strong-close-a.png` | `a36cb1fe3a40…` | 26.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-strong-close-b.png` | `cutouts/tpl-vannon-calm-derived-strong-close-b.png` | `25516d125c06…` | 26.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-strong-full-a.png` | `cutouts/tpl-vannon-calm-derived-strong-full-a.png` | `f15ec9e5dcb4…` | 52.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-strong-full-b.png` | `cutouts/tpl-vannon-calm-derived-strong-full-b.png` | `2d26dc212941…` | 52.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-subtle-close-a.png` | `cutouts/tpl-vannon-calm-derived-subtle-close-a.png` | `fac67ff3dc93…` | 24.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-subtle-close-b.png` | `cutouts/tpl-vannon-calm-derived-subtle-close-b.png` | `ad2fc1e49cf1…` | 24.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-subtle-full-a.png` | `cutouts/tpl-vannon-calm-derived-subtle-full-a.png` | `cbcee881f98f…` | 48.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-calm-derived-subtle-full-b.png` | `cutouts/tpl-vannon-calm-derived-subtle-full-b.png` | `f9ba59384dc0…` | 48.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-standard-close-a.png` | `cutouts/tpl-vannon-defensive-standard-close-a.png` | `34c6c3353198…` | 62.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-standard-close-b.png` | `cutouts/tpl-vannon-defensive-standard-close-b.png` | `57296fc4ecb4…` | 62.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-standard-full-a.png` | `cutouts/tpl-vannon-defensive-standard-full-a.png` | `1530c440a91b…` | 125.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-standard-full-b.png` | `cutouts/tpl-vannon-defensive-standard-full-b.png` | `d6a72b3eeeab…` | 125.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-strong-close-a.png` | `cutouts/tpl-vannon-defensive-strong-close-a.png` | `c6e08f61e901…` | 61.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-strong-close-b.png` | `cutouts/tpl-vannon-defensive-strong-close-b.png` | `959134bfb08d…` | 61.2 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-strong-full-a.png` | `cutouts/tpl-vannon-defensive-strong-full-a.png` | `0aa70343dd65…` | 125.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-strong-full-b.png` | `cutouts/tpl-vannon-defensive-strong-full-b.png` | `d948b382b566…` | 125.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-subtle-close-a.png` | `cutouts/tpl-vannon-defensive-subtle-close-a.png` | `8e6dc3282047…` | 57.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-subtle-close-b.png` | `cutouts/tpl-vannon-defensive-subtle-close-b.png` | `6a36519a08ab…` | 57.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-subtle-full-a.png` | `cutouts/tpl-vannon-defensive-subtle-full-a.png` | `3a71b90f7303…` | 117.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-defensive-subtle-full-b.png` | `cutouts/tpl-vannon-defensive-subtle-full-b.png` | `3d0f0147026c…` | 116.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-standard-close-a.png` | `cutouts/tpl-vannon-tired-guarded-standard-close-a.png` | `60f702aba998…` | 43.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-standard-close-b.png` | `cutouts/tpl-vannon-tired-guarded-standard-close-b.png` | `37cbe9da68db…` | 43.1 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-standard-full-a.png` | `cutouts/tpl-vannon-tired-guarded-standard-full-a.png` | `d9178f886866…` | 76.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-standard-full-b.png` | `cutouts/tpl-vannon-tired-guarded-standard-full-b.png` | `71a9b53a4062…` | 76.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-strong-close-a.png` | `cutouts/tpl-vannon-tired-guarded-strong-close-a.png` | `4c2ec22a2989…` | 42.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-strong-close-b.png` | `cutouts/tpl-vannon-tired-guarded-strong-close-b.png` | `6dd9e145de2d…` | 42.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-strong-full-a.png` | `cutouts/tpl-vannon-tired-guarded-strong-full-a.png` | `768df274a541…` | 77.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-strong-full-b.png` | `cutouts/tpl-vannon-tired-guarded-strong-full-b.png` | `5604d1fdeb86…` | 77.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-subtle-close-a.png` | `cutouts/tpl-vannon-tired-guarded-subtle-close-a.png` | `d68ac3d64a0b…` | 39.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-subtle-close-b.png` | `cutouts/tpl-vannon-tired-guarded-subtle-close-b.png` | `824e0d932898…` | 39.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-subtle-full-a.png` | `cutouts/tpl-vannon-tired-guarded-subtle-full-a.png` | `bffc7f30a96c…` | 71.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-tired-guarded-subtle-full-b.png` | `cutouts/tpl-vannon-tired-guarded-subtle-full-b.png` | `84ae94b6bf46…` | 71.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-standard-close-a.png` | `cutouts/tpl-vannon-wary-standard-close-a.png` | `805b5f57ee61…` | 25.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-standard-close-b.png` | `cutouts/tpl-vannon-wary-standard-close-b.png` | `214f3d4b26bc…` | 25.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-standard-full-a.png` | `cutouts/tpl-vannon-wary-standard-full-a.png` | `60bdc5aa2ece…` | 51.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-standard-full-b.png` | `cutouts/tpl-vannon-wary-standard-full-b.png` | `d9119239d431…` | 51.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-strong-close-a.png` | `cutouts/tpl-vannon-wary-strong-close-a.png` | `0eb65d29877e…` | 25.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-strong-close-b.png` | `cutouts/tpl-vannon-wary-strong-close-b.png` | `37eec2a31468…` | 25.5 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-strong-full-a.png` | `cutouts/tpl-vannon-wary-strong-full-a.png` | `98ade3830a8b…` | 51.8 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-strong-full-b.png` | `cutouts/tpl-vannon-wary-strong-full-b.png` | `c5cb653cb593…` | 51.7 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-subtle-close-a.png` | `cutouts/tpl-vannon-wary-subtle-close-a.png` | `47b10a79d2ef…` | 23.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-subtle-close-b.png` | `cutouts/tpl-vannon-wary-subtle-close-b.png` | `e7fbd38fd0a4…` | 23.4 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-subtle-full-a.png` | `cutouts/tpl-vannon-wary-subtle-full-a.png` | `0e8952374608…` | 47.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/characters/vannon-wary-subtle-full-b.png` | `cutouts/tpl-vannon-wary-subtle-full-b.png` | `f665ef7abae3…` | 47.9 | bleibt (siehe store-gaps.md) |
| `assets/templates/effects/fx-fog.png` | `fx/fx-fog.png` | `5026d06f5c9a…` | 158.3 | bleibt (siehe store-gaps.md) |
| `assets/templates/effects/fx-glow-door.png` | `fx/fx-glow-door.png` | `7c7b27fce6fe…` | 86.0 | bleibt (siehe store-gaps.md) |
| `assets/templates/effects/fx-rain.png` | `fx/fx-rain.png` | `5b31bde1ef07…` | 99.6 | bleibt (siehe store-gaps.md) |
| `assets/templates/effects/fx-sparks.png` | `fx/fx-sparks.png` | `7acbe16d2efb…` | 8.2 | bleibt (siehe store-gaps.md) |

## Entfernt (Quittung)

| Repo-Pfad (weg) | Store-Pfad (behalten) | sha256 | KiB |
|---|---|---|---:|
| `assets/chapter01/backstreet.jpg` | `backgrounds/backstreet-night.jpg` | `eca2145a3297…` | 211.2 |
| `assets/chapter01/city-normal.jpg` | `backgrounds/city-street-night-legacy.jpg` | `345cdeed0944…` | 261.1 |
| `assets/chapter01/server-room.jpg` | `backgrounds/server-room-rack.jpg` | `2130cd0b5472…` | 166.3 |
| `assets/chapter01/stairwell.jpg` | `backgrounds/stairwell-night-legacy.jpg` | `be219153c87e…` | 178.5 |
| `assets/chapter01/v2/cast/contact-sheet.jpg` | `references/chapter01-contact-sheet.jpg` | `53859d19ca0e…` | 194.1 |
| `assets/chapter01/v2/cast/cutouts/lhytaria-arms-crossed.png` | `cutouts/lhytaria-arms-crossed.png` | `8a70ea6b7cb9…` | 339.2 |
| `assets/chapter01/v2/cast/cutouts/lhytaria-edit-focused.png` | `cutouts/lhytaria-edit-focused.png` | `28ffa5a5492d…` | 415.1 |
| `assets/chapter01/v2/cast/cutouts/lillith-challenge.png` | `cutouts/lillith-challenge.png` | `7bcd646f0c11…` | 602.1 |
| `assets/chapter01/v2/cast/cutouts/lillith-close-amused.png` | `cutouts/lillith-close-amused.png` | `f4a2c0b08f29…` | 1277.2 |
| `assets/chapter01/v2/cast/cutouts/lillith-lean-smirk.png` | `cutouts/lillith-lean-smirk.png` | `e915ae87a475…` | 418.9 |
| `assets/chapter01/v2/cast/cutouts/shinon-close-concerned.png` | `cutouts/shinon-close-concerned.png` | `492e2b137290…` | 1027.8 |
| `assets/chapter01/v2/cast/cutouts/shinon-command.png` | `cutouts/shinon-command.png` | `229a04e91c0e…` | 341.0 |
| `assets/chapter01/v2/cast/cutouts/shinon-terminal-neutral.png` | `cutouts/shinon-terminal-neutral.png` | `8f189520e9ba…` | 335.1 |
| `assets/chapter01/v2/cast/cutouts/vannon-close-defensive.png` | `cutouts/vannon-close-defensive.png` | `9f34a7984593…` | 1137.4 |
| `assets/chapter01/v2/cast/cutouts/vannon-desk-guarded.png` | `cutouts/vannon-desk-guarded.png` | `23cc210e56e1…` | 686.9 |
| `assets/chapter01/v2/cast/cutouts/vannon-stand-wary.png` | `cutouts/vannon-stand-wary.png` | `778ac2f0c1f5…` | 413.9 |
| `assets/chapter01/v2/cast/raw/lhytaria-arms-crossed.jpg` | `references/lhytaria-arms-crossed-raw.jpg` | `6c0d1dbcf8ec…` | 50.9 |
| `assets/chapter01/v2/cast/raw/lhytaria-close-skeptical.jpg` | `references/lhytaria-close-skeptical-raw.jpg` | `c471516fd438…` | 105.4 |
| `assets/chapter01/v2/cast/raw/lhytaria-edit-focused.jpg` | `references/lhytaria-edit-focused-raw.jpg` | `524f166fe6bb…` | 60.1 |
| `assets/chapter01/v2/cast/raw/lillith-challenge.jpg` | `references/lillith-challenge-raw.jpg` | `2cab33d53ed0…` | 73.3 |
| `assets/chapter01/v2/cast/raw/lillith-close-amused.jpg` | `references/lillith-close-amused-raw.jpg` | `fa97a7e1bdce…` | 119.2 |
| `assets/chapter01/v2/cast/raw/lillith-lean-smirk.jpg` | `references/lillith-lean-smirk-raw.jpg` | `37fa89ddeab3…` | 56.6 |
| `assets/chapter01/v2/cast/raw/shinon-close-concerned.jpg` | `references/shinon-close-concerned-raw.jpg` | `551c32eb0e7d…` | 106.2 |
| `assets/chapter01/v2/cast/raw/shinon-command.jpg` | `references/shinon-command-raw.jpg` | `8151badad50b…` | 53.3 |
| `assets/chapter01/v2/cast/raw/shinon-terminal-neutral.jpg` | `references/shinon-terminal-neutral-raw.jpg` | `499f6c857aa2…` | 51.0 |
| `assets/chapter01/v2/cast/raw/vannon-close-defensive.jpg` | `references/vannon-close-defensive-raw.jpg` | `2036b51635e1…` | 110.7 |
| `assets/chapter01/v2/cast/raw/vannon-desk-guarded.jpg` | `references/vannon-desk-guarded-raw.jpg` | `c15eb0a7b2e7…` | 86.2 |
| `assets/chapter01/v2/cast/raw/vannon-stand-wary.jpg` | `references/vannon-stand-wary-raw.jpg` | `035582de3c94…` | 59.9 |

## Verweise im Vertrag

Die drei Abnahme-Verträge nennen 34 Bild-Verweise: **27 Store-IDs** und **7 Repo-Pfade** (assets/chapter01/door.jpg, assets/chapter01/workshop-wide.jpg).

