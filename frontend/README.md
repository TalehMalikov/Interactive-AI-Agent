# Frontend

React single-page UI for DJ Vivian — talk button (mic → STT → chat → TTS),
typed chat sidebar, and a Spotify link renderer for track/playlist results.
Bootstrapped with Create React App.

## Setup

```
npm install
npm start
```

Points at the deployed backend by default. To run against a local backend,
copy `.env.example` to `.env.local` and set `REACT_APP_API_BASE`.

## Scripts

- `npm start` — dev server at `localhost:3000`
- `npm test` — Jest + React Testing Library
- `npm run build` — production build to `build/`
