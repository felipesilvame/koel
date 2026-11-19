# Koel Custom Edition

This fork of [Koel](https://github.com/koel/koel) adds two modules on top of upstream:

- **Jam**: real-time listening sessions where several users play music in sync.
- **Audio Features**: acoustic metrics for every track (BPM, key, energy, valence and more). They are imported offline from the Anna's Archive Spotify metadata dump, and used in smart playlists and the UI.

The fork also plans its own visual identity for the web UI.

| Document | Contents |
| --- | --- |
| [requirements.md](requirements.md) | Software requirements specification (functional and non-functional) |
| [roadmap.md](roadmap.md) | Development phases, with what is already done on the production server |
| [rfc-audio-features.md](rfc-audio-features.md) | Architecture proposal for the Audio Features module |
| [AGENTS.md](AGENTS.md) | Rules for writing fork code. The root `AGENTS.md` imports it. |

Fork-specific code lives in this folder or in the module namespaces listed in [AGENTS.md](AGENTS.md), so merges from upstream stay clean.
