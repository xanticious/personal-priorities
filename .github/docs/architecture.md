# Architecture

## Overview

This is a **client-side Single Page Application (SPA)**. There is no server-side rendering and no
backend — all logic runs in the browser.

## Directory Structure

```
src/
├── global.css              ← CSS reset + Google Fonts import
├── App.module.css          ← App layout styles (CSS Module)
├── main.tsx                ← React root mount
├── App.tsx                 ← Top-level shell component
├── components/             ← Reusable UI components
│   ├── MyComponent.tsx
│   ├── MyComponent.module.css
│   └── PixiScene.tsx
└── machines/               ← XState machine definitions
    └── appMachine.ts
```

## Data Flow

```
App
 ├── MyComponent    (UI component, minimal or no local state)
 ├── PixiScene      (imperative WebGL via PixiJS, managed in useEffect)
 └── FeatureView    (reads/writes appMachine via useMachine hook)
```

## State Management

**All application state lives in XState machines.** React components are purely presentational:
they read state from an XState actor and send events to it — they do not own or derive state
themselves.

- Machine definitions use XState v5's `createMachine` and live in `src/machines/`
- Components consume machines via `useMachine` or `useSelector` from `@xstate/react`
- Do **not** use `useState` / `useReducer` for business logic or shared state
- For shared global state, lift the actor to a higher component and pass it down via props or
  React Context
- Side effects (data fetching, timers, etc.) are modelled as machine actions/services, not
  `useEffect` calls

## Build Pipeline

```
TypeScript → tsc (type-check only, noEmit: true)
                   ↓
           Vite (bundle + optimize)
                   ↓
              dist/ (static files)
```

## Deployment

The `dist/` folder is a fully static site. The project includes a GitHub Actions workflow
that deploys to **GitHub Pages** on every push to `main`.

Because GitHub Pages serves the app under a repository subpath (e.g.
`https://user.github.io/repo-name/`), asset references must use **relative paths**:

- Set the `base` option in `vite.config.ts` to match the repository name (or use `'./'` for a
  portable relative base) — do **not** leave it as the default `/`
- Import static assets through ES module imports so Vite rewrites paths automatically
- Avoid hardcoded root-relative URLs (`/images/foo.png`) anywhere in source or CSS
