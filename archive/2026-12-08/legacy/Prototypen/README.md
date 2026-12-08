# Prototypen

Dieser Ordner ist die lokale Ergebnisablage für gebaute ZIP-Snapshots: Dossiers, Webtoons und V2-Vertikalschnitte.

Die ZIPs selbst werden bewusst **nicht versioniert**. Sie sind reproduzierbare Build-Ergebnisse, würden den Tree um zig Megabyte aufblähen und gehören nicht in die Git-Historie. Der Ordner bleibt über diese README im Repository sichtbar, damit klar ist, wohin die Pakete gehören.

Die Quellen und Belege liegen direkt im Repository; die ZIPs werden daraus mit

```bash
npm run prototypes:build
```

erzeugt. Der Export schreibt fünf Pakete direkt in diesen Ordner:

- `agent-factory-v2-intro.zip`
- `agent-factory-v2-p05.zip`
- `agent-factory-manhwa-kit.zip`
- `gekiga-kit.zip`
- `agent-factory-dossier-kit.zip`

Vor dem Packen entfernt das Skript vorhandene ZIPs außerhalb von `Prototypen/`.
