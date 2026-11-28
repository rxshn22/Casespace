# Casespace

A dark AI workspace that helps design students turn class projects into portfolio case studies.

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, React Router (HashRouter, so deep links work on GitHub Pages), lucide-react icons, self-hosted Instrument Sans and Neonderthaw fonts.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173/#/components
npm run build      # typecheck + production build into dist/
```

## Where things live

| Path | What |
|---|---|
| `guidelines/Guidelines.md` | Design rules, read before every change |
| `src/styles/tokens.css` | Every design token as a CSS variable (source of values) |
| `src/styles/globals.css` | Maps tokens to Tailwind classes, base styles, fonts |
| `src/components/ui/` | Component library built from the Figma Components section |
| `src/pages/ComponentsPage.tsx` | `/#/components`, every component and state in one place |

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the app and publishes `dist/` to GitHub Pages.
One-time setup: in the repo go to Settings, Pages, and set Source to GitHub Actions.
