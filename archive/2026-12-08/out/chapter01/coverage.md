# V1-Regie- und Layerabdeckung

Szene: KAPITEL 01 · 53 Seiten

| Kriterium | Wert |
| --- | --- |
| Layer-Pläne | 53/53 |
| plate-Layer | 53 |
| Text-Layer (baked) | 74 |
| Overlay-Layer (baked) | 47 |
| gebackene Layer | 121 |

## Ehrliche Grenze

Die V1-Seiten sind flache Raster. Der `plate`-Layer ist die Rasterbasis, keine semantische Figur und kein semantischer Hintergrund. Text- und Overlay-Layer sind aus `chapter.json` abgeleitet, liegen aber bereits im Raster; sie sind als `render: false` / `bakedIntoPlate: true` markiert und werden nicht doppelt gezeichnet.
