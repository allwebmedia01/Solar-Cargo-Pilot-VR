# Reused audio

The settings menu includes all ten available BGM tracks from SolarDriftVR: Cosmic Drift, Interstellar Space Travel, Infinite Space, Space Cinematic Ambient Music, Sci-Fi Battle Epic, Space-War, Space Battle, Aphelion, Titan and The Climb. Track selection and music volume persist on the device. Playback is pitched slightly lower and low-pass filtered.

The nine tracks in `music/` and their attributions/licenses are listed in `music/LICENSES.md`. Cosmic Drift is at the root of this directory. Engine, boost, pickup, docking, wrong-answer, crash and end cues are synthesized as soft low-register tones in `web-preview/audio.js`. Mission-control intercom lines live in `voice/` (see `voice/SCRIPT.md`) and are played through a radio filter by `web-preview/intercom.js`.
