# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start Vite dev server (HMR)
npm run build      # TypeScript check + production build
npm run lint       # ESLint
npm run preview    # Preview production build
```

No test runner is installed yet.

## Stack

- **React 19** + **TypeScript 6** (strict mode) + **Vite 8** (Oxc transform)
- **ESLint 9** flat config (`eslint.config.js`)
- CSS custom properties for theming (no Tailwind installed yet)

**Planned but not yet installed:** React Router 6, Axios, TanStack Query, Tailwind CSS, react-hook-form, react-dropzone, react-hot-toast

## Architecture

The project is in early scaffolding stage — `src/App.tsx` is still the Vite template placeholder. The full architecture is defined in `Front-HomeVault-spec.md` (Russian) and the phased plan in `md_front_HV_plan.md`.

**Target directory structure (to be built out):**

```
src/
├── api/          # axios client + per-resource modules (auth.ts, files.ts)
├── components/   # shared UI (FileTable, PreviewModal, AppBar, etc.)
├── context/      # AuthContext (JWT/roles), ThemeContext, PreferencesContext
├── hooks/        # useFiles, useUploadFile, useDeleteFile, useNasHealth
├── layouts/      # RootLayout with <Outlet>
├── pages/        # LoginPage, UserFilesPage, UserProfilePage, AdminUsersPage
├── types/        # TypeScript interfaces
└── utils/        # helpers, validators
```

**Routing model:** React Router with protected routes gated by `AuthContext`. Role-based access: regular users vs. admin (`/admin/users`).

**Auth:** JWT stored (not yet decided where — see spec security section). Axios interceptors inject token on every request and handle 401/403.

**API base URL:** `VITE_API_BASE_URL` env var (default `http://localhost:8080`). No `.env` files exist yet — create `.env.local` for local dev.

## TypeScript Config

- Target: ES2023, module resolution: bundler
- `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` all on
- `skipLibCheck: true`

## Development Phases

Per `md_front_HV_plan.md`:
- **Phase 0:** Install deps, configure Router + Query, create page stubs
- **Phase 1:** Auth (AuthContext, protected routes, login page)
- **Phase 2:** File management (upload, delete, paginated list)
- **Phase 3:** File preview, NAS health monitoring
- **Phase 4:** User profile, theme/preferences persistence
