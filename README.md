# Ajaia Docs

A lightweight collaborative document editor built with Next.js (App Router), TypeScript, Tailwind CSS, TipTap, Prisma, and PostgreSQL.

## Features

- **Dashboard (`/`)**: View **Owned by me** and **Shared with me** documents with role badges (`Owner`, `Shared • Can edit`, `Shared • View only`), create new documents, delete owned documents, or import `.md` / `.txt` files.
- **Rich-Text Editor (`/docs/[id]`)**: TipTap editor with Bold, Italic, Underline, Paragraph / H1 / H2, Bullet List, Numbered List, inline-editable title, 600ms debounced autosave, manual **Save** button, and explicit save status (`Saving…`, `Saved`, `Unsaved changes`, `Error — Retry`).
- **Role-Based Access Control (`src/lib/authz.ts`)**:
  - **Owner**: Read, edit, rename, share/revoke, and delete.
  - **Editor**: Read, edit, and rename.
  - **Viewer**: Read-only mode with a clear banner.
- **Simulated User Switcher**: Switch between seeded users in the header via an `HttpOnly` cookie (`currentUserId`).
- **File Import**: Upload `.txt` or `.md` files (max 2MB); Markdown is converted to sanitized HTML with `marked` + `sanitize-html`.

## Tech Stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS v4
- TipTap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-underline`)
- Prisma ORM + PostgreSQL (Neon / Supabase / local PostgreSQL compatible)
- Zod, `marked`, `sanitize-html`
- Vitest

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and set your PostgreSQL connection string:

   ```bash
   cp .env.example .env
   ```

   Required environment variable:

   - `DATABASE_URL`: PostgreSQL connection string (e.g. `postgresql://postgres:postgres@localhost:5432/ajaia_docs?schema=public` or your Neon/Supabase connection string).

3. **Push schema and seed the database**

   ```bash
   npx prisma db push
   npm run db:seed
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Seeded Accounts

| Name | Email | Role Highlights |
| --- | --- | --- |
| Alice | `alice@ajaia.test` | Owns *Q4 Product Roadmap* and *Engineering Onboarding Checklist*; Editor on *API & Authz Architecture Notes* |
| Bob | `bob@ajaia.test` | Owns *API & Authz Architecture Notes*; Editor on *Q4 Product Roadmap* |
| Charlie | `charlie@ajaia.test` | Viewer on *Q4 Product Roadmap* and *Engineering Onboarding Checklist* |

## Supported File Import Types

- **Extensions**: `.md` (Markdown), `.txt` (Plain text)
- **Maximum File Size**: `2MB` (`2 * 1024 * 1024` bytes)
- Enforced on both client (`ImportModal.tsx`) and server (`POST /api/docs/import` via `src/lib/import.ts`).

## Running Tests & Checks

```bash
npm test        # Run Vitest unit tests (authz + file import)
npm run lint    # Run ESLint
npm run build   # Run Next.js production build
```
