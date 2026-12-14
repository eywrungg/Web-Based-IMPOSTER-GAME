# Imposter

A minimalist pass-the-phone party game inspired by the TikTok imposter word format.

Most players receive the same secret word. Imposters receive only a hint. Everyone gives clues, debates, votes, and tries to catch the person who is faking it.

## Features

- Local pass-and-play flow for one shared phone.
- Private role reveal for each player.
- AI-generated words and imposter hints through Gemini when configured.
- Fallback word sets when no API key is present.
- Recent round memory in browser storage to reduce duplicate words and hints.
- Three playable table styles, custom topics, timed discussion, voting, and final reveal.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Add your Gemini key to `.env` if you want AI-generated custom topics:

```bash
VITE_GEMINI_API_KEY=your_key_here
```

## Scripts

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

## Security Notes

- `.env` and `.env.*` are ignored so local API keys are not committed.
- Any `VITE_` variable is bundled into browser code. Restrict Gemini keys by HTTP referrer in Google AI Studio before deploying.
- The app stores only non-sensitive round history in `localStorage`; do not store private data there.
- Static security headers are included in `public/_headers` and `public/.htaccess` for hosts that support them.
- `index.html` includes a conservative CSP meta fallback for static hosting.

## Deployment

Build the app and deploy the `dist` folder:

```bash
npm run build
```

For Vercel, Netlify, or similar hosts, add `VITE_GEMINI_API_KEY` as a project environment variable if you want AI generation in production.

## Technology and architecture

React 19, TypeScript, Vite 7 and Tailwind CSS 4 power the browser interface.

| Module | Purpose |
| --- | --- |
| `src/App.tsx` | Game state and screen transitions |
| `src/RoleAssignment.tsx` | Private player role reveals |
| `src/GameTimer.tsx` | Discussion timer |
| `src/VotingPhase.tsx` | Voting and elimination |
| `src/geminiService.ts` | Word generation, validation and recent-round history |
| `src/ui.tsx`, `src/icons.tsx` | Shared interface components |

### How a round works

Configure the players, select a word pack, pass the device for private role reveals, discuss clues, then vote. The application tracks recent words and hints locally to reduce repetition.

For public deployments, prefer routing Gemini requests through a server-side proxy rather than distributing an API key in the browser. A Vite environment variable is not a private secret. The configured Gemini model may need updating as models are retired.


### Free custom topic generation

Common topics use a curated offline library. Unlisted topics use the `/api/generate-word` server endpoint, with an optional server-only `GROQ_API_KEY` and a keyless semantic search fallback. Word association data is provided by the [Datamuse API](https://www.datamuse.com/api/) and titles by [Wikipedia](https://en.wikipedia.org/) (MediaWiki Action API). No paid AI provider is required. Datamuse has announced that an API key will be required starting February 1, 2027; Wikipedia search remains available independently, subject to its usage policies. Arbitrary or misspelled topics may have no reliable matches.

### On-device AI (optional)
Enable **On-device AI** in custom topics to run the pretrained SmolLM2-135M-Instruct model locally through Transformers.js 3.8.1. The initial int8 model download is about 136 MB plus tokenizer/runtime files, so use Wi-Fi. No inference API account is required. The browser caches model files when storage permits. The generator runs in a worker, checks output, and falls back to curated or public word sources if needed. This is an integration of an existing open model, not a newly trained LLM. Performance and quality vary by device and topic.

Model: https://huggingface.co/onnx-community/SmolLM2-135M-Instruct-ONNX . Runtime: https://huggingface.co/docs/transformers.js/v3.8.1/index .
