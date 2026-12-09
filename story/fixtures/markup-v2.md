# Fixture: the frozen v2 payload as markup

The parser must turn this file into the two beats in `story-v2.json`. It is a
format proof, not chapter canon.

{{beat id=B01 kind=setup pace=establishing pov=vannon status=rendered title="Das ist nicht dasselbe." pages=FIX-01 g=4 payloadStatus=complete}}
{{characters vannon, lillith}}
{{opens thread:wer-hat-recht}}
{{change key=fact:auftrag-existiert value=true}}
{{continuity time=02:17 place=werkstatt weather=Regen}}
{{emotion from=ruhig to=misstrauisch intensity=2}}
{{line who=vannon g=4}}Das ist nicht dasselbe.
{{caption}}Die Sitzung ist älter als der Auftrag.
{{sfx}}KLICK
{{wall kind=meta ref=joke:drei-becher style=eye-contact g=2}}
{{state character=vannon axis=outfit from="Jacke geschlossen" to="Jacke offen" reason="Er kommt aus dem Regen."}}
{{expression character=lillith from=ruhig to=wach}}
{{note}}Fixture beat. All fields are present and non-null.
{{/beat}}

{{beat id=B02 kind=decision pace=peak pov=lillith status=rendered title="Du hast ihn verändert." pages=FIX-02 g=6 payloadStatus=complete}}
{{characters lillith, vannon}}
{{requires fact:auftrag-existiert}}
{{because B01}}
{{closes thread:wer-hat-recht}}
{{continuity time=02:18 place=werkstatt weather=Regen}}
{{emotion from=wach to=siegessicher intensity=4}}
{{line who=lillith g=6}}Du hast ihn verändert.
{{sfx}}TASSE
{{wall kind=fourth-wall style=torn-page g=3}}
{{state character=lillith axis=eyes from=violett to="violett glühend"}}
{{expression character=lillith from=wach to=siegessicher}}
{{note}}Fixture beat. The decision cites the beat that creates its prerequisite.
{{/beat}}
