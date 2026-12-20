# Pocket TTS Lizenzen (2026-12-20 installiert, Kyutai)
- Engine pocket-tts 4.0.1 (PyPI): MIT. Torch 2.16.0+cpu (CPU-Wheel, kein CUDA).
- Modellgewichte deutsches Modell (kyutai/pocket-tts, languages/german): CC-BY-4.0,
  Namensnennung Kyutai erforderlich. Download unauthentifiziert moeglich, keine
  Terms-Wand angetroffen; Tokenizer/Embeddings aus kyutai/pocket-tts-without-voice-cloning.
  Gewichte lokal in models/hf/ (229 MB, nicht im Repo, .gitignore models/).
- Stimmen (Referenzaufnahmen kyutai/tts-voices, je eigene Lizenz):
  - anna, vera (VCTK): CC-BY-4.0. Im Cast: Erzaehler=anna, Lillith=vera, Lhytaria=anna (keine dritte lizenzsaubere Frauenstimme; Kollision mit Erzähler/Shinon nur im Pocket-Einzelmodus, Mix nutzt Lhytarias Legacy-Stimme).
  - juergen (deutsche Referenz, de-DE-juergen.mp3 im pocket-tts-Repo):
    Lizenz der Referenzaufnahme NICHT bestaetigt. Im Cast: Vannon=juergen,
    vor kommerzieller Nutzung klaeren.
  - cosette (Expresso) und jean (EARS): CC-BY-NC-4.0, bewusst NICHT genutzt.
- Kein Voice-Cloning genutzt, nur vordefinierte Stimmen.
- Installation: pip install torch --index-url https://download.pytorch.org/whl/cpu
  dann pip install pocket-tts "tokenizers<1.0" (tokenizers 1.0.0 bricht pocket-tts 4.0.1:
  Tokenizer.get_vocab_size fehlt; 0.23.3 laeuft).
- Betrieb offline: HF_HUB_OFFLINE=1 in segment_cache.py, Gewichte aus models/hf/.
  Kein TTS-API-Call; erster Lauf laedt Gewichte von Hugging Face.
- Kein Speed-Parameter im Modell: speed=95 des Directors wirkt bei Pocket nicht,
  bleibt nur Cache-Identitaet.
