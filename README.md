# Harbor Seating — Employee Seating Management System

A web app for viewing and managing employee seat assignments in an office, plus an **Admin AI** panel that reallocates seats from natural-language prompts.

**Live demo:** [https://harbor-seating.vercel.app](https://harbor-seating.vercel.app)  
**Repository:** [github.com/bennesangeeta-art/Seating-Management](https://github.com/bennesangeeta-art/Seating-Management)

## Features

- Interactive floor plan (North / South wings, corridor, seat labels A1–F8)
- Employee directory with search, department filter, assign / unassign
- Click seat ↔ click person to place someone
- Admin AI assistant (assign, move, unassign, swap)
- Persistence in `localStorage` (reset restores seed data)

## Tech stack

- [Next.js](https://nextjs.org/) (App Router) + TypeScript + Tailwind CSS
- AI via [Groq](https://console.groq.com/) (`llama-3.3-70b-versatile`) or [Google Gemini](https://aistudio.google.com/) free tier
- Rule-based local fallback when no API key is set (simple “Move X to seat Y” / “Swap A and B” commands)

## Getting started

```bash
npm install
cp .env.example .env.local
# Add GROQ_API_KEY or GEMINI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Preferred | Free API key from [console.groq.com](https://console.groq.com/) |
| `GEMINI_API_KEY` | Alternative | Free key from [Google AI Studio](https://aistudio.google.com/) |

If neither key is set, the AI panel still works for basic patterned commands.

## Example AI prompts

- `Move Ava Chen to seat C2`
- `Swap Marcus Webb and Priya Nair`
- `Unassign Noah Kim`
- `Seat Hannah Park at D5`

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add `GROQ_API_KEY` (or `GEMINI_API_KEY`) in Project → Settings → Environment Variables.
4. Deploy.

```bash
npm run build
```

## Project structure

```
src/
  app/                 # Next.js routes + AI API
  components/          # Floor plan, people list, AI panel
  lib/                 # Types, seed data, seating helpers, store
```

## License

MIT
