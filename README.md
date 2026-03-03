# AI Literacy Training Demo

This is a Vite + React demo for a retro-arcade AI literacy training platform (desktop-first).

Getting started:

1. Install dependencies:

```bash
npm install
```

2. Run dev server:

```bash
npm run dev
```

Notes:
- Set `VITE_CLAUDE_API_KEY` in environment to enable Claude API calls. The app falls back to canned heuristics when API is unavailable.
- Storage uses `window.storage` when available, otherwise `localStorage`.
