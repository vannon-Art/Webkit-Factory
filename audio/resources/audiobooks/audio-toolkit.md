# Audio Toolkit (für Muse als Produzent)
- Stimmen: Cast-JSON, fx pro Figur (presence/warmth/slap/echo-reduziert/none)
- Skript-Cues: [BEAT:name:intensität] [FX:name] Sprecher: Text
- Musik: immersion.py LEITMOTIFS, vertikale Layer, Intensitätskurve, Ducking
- Raum/Foley: audio_director.py SPEAKER_PROFILES/ROOMS, Manifest-Cues mit Zeit/Pan/Raum/Absicht
- Master/QS: immersion.py spectral_profile/two_pass/qs, Gate rot = nicht ausliefern
- Grenzen: capability-registry.json, nichts behaupten was dort false/fehlt ist
