# Inside the Agent Loop

An interactive learning experience that explains the observe, decide, act, and check cycle behind autonomous agents. It combines lesson content, progress tracking, short activities, and a lazy-loaded 3D scene.

## Requirements

- Node.js 18 or newer (Node.js 20 LTS recommended)
- npm

## Run locally

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Build and preview

```bash
npm run build
npm run preview
```

Vite writes the production site to `dist/`.

## Deploy to Vercel

Import this repository into Vercel. The project uses Vite, so use these settings:

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm ci`

The same settings are provided in `vercel.json`. No environment variables or external 3D model assets are required. Every dependency needed to build is declared in `package.json` and pinned by `package-lock.json` for reproducible installs.

You can also deploy with the Vercel CLI:

```bash
npm install --global vercel
vercel
```

For a production deployment, run `vercel --prod` after linking the project.

## Project structure

- `src/pages/` - lesson page and learning flow
- `src/components/canvas/` - lazy-loaded React Three Fiber scene
- `src/components/ui/` - lesson panels, activities, progress, and feedback UI
- `src/components/loaders/` - page and scene loading states
- `src/data/` - lesson and activity content
- `src/hooks/` - progress, XP, and reveal state hooks
- `src/utils/` - shared helpers

## Technology

React 18, Vite 6, Three.js, React Three Fiber, Drei, and Tailwind CSS. The 3D scene uses Three.js primitives, so it does not depend on downloaded model files. `React.lazy()` and `Suspense` defer loading the lesson page and 3D scene.
