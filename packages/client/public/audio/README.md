# OBELISK sound overrides

Place your audio file in this folder’s `sfx/` subfolder. Use the cue name shown on the sound board and keep its capitalization. For example, name a replacement wall sound `sfx/wallDrop.mp3`.

The engine tries `.ogg` first and then `.mp3`. Each supported file is decoded once per page load. Cues also have synthesized sounds, which play while files load or when a file is missing or unreadable.

Rebuild the web app or sync Android after adding a file. Open `?scenario=sound-board`, tap the cue, and listen for your replacement.
