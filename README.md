# GenQR

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-Deploy-000000?logo=vercel&logoColor=white)

**GenQR** is a web app for creating, customizing and sharing QR codes. It combines a
two-column design studio with dynamic short links backed by Cloud Firestore: generate a
code, style it in the browser, export a print-ready PNG/SVG, and share a short URL that can
be redirected later without reprinting the code.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Scripts](#scripts)
- [Firebase Setup](#firebase-setup)
- [REST API v1](#rest-api-v1)
- [Tests](#tests)
- [Deployment](#deployment)

---

## Features

- **Dynamic QR codes** — each link gets a six-character short ID stored in Firestore.
  Scanning it redirects through `/r/:id` and increments a click counter.
- **Static QR codes** — encode content directly in the image:
  website, plain text, Wi-Fi credentials and vCard contacts.
- **Design Studio v2**
  - Content and Design tabs, with a live sample preview.
  - Five module shapes, three corner styles, color palettes and custom hex colors.
  - Optional logo upload (kept local, never uploaded).
  - Contrast warning and export in PNG/SVG at 256, 512, 1024 or 2048 px.
- **Light / OLED-dark themes** with system preference detection and `prefers-reduced-motion` support.
- **Developer portal** at `/developers` with endpoint navigation, cURL/JavaScript/Go examples,
  syntax highlighting and copy buttons.
- **Authenticated REST API** under `/api/v1/qr` for create, read/regenerate and destination updates.

---

## Tech Stack

| Layer      | Technology                                             |
| ---------- | ------------------------------------------------------ |
| Framework  | Next.js 16 (App Router, Turbopack)                     |
| UI         | React 19, Tailwind CSS 4, CSS animations               |
| Language   | TypeScript 5.9                                         |
| Backend    | Next.js server actions + route handlers                |
| Database   | Cloud Firestore (`urls` collection)                    |
| QR engines | `qr-code-styling` (browser preview/export), `qrcode` (API rendering) |
| Deployment | Vercel                                                 |

---

## Getting Started

**Prerequisites:** Node.js 20+ and pnpm 9+.

```bash
git clone https://github.com/Ameth1208/qr-app.git
cd qr-app
pnpm install
cp .env.example .env.local   # if present; otherwise create it (see below)
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

> The repository ships both `pnpm-lock.yaml` and `package-lock.json`. Vercel detects and uses
> pnpm, so run `pnpm install --no-frozen-lockfile` after changing dependencies.

---

## Environment Variables

Define these in `.env.local` (development) and in Vercel **Environment Variables** (production).
Values prefixed with `NEXT_PUBLIC_` are embedded in the client bundle by design; they identify
your Firebase project but are not secrets.

| Variable                            | Required | Description                                                       |
| ----------------------------------- | -------- | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`      | Yes      | Firebase Web API key.                                             |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`  | Yes      | `<project>.firebaseapp.com`.                                      |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`   | Yes      | Firebase project ID (e.g. `storage-9193a`).                       |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Yes    | `<project>.firebasestorage.app`.                                  |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Yes | Numeric sender ID.                                        |
| `NEXT_PUBLIC_FIREBASE_APP_ID`       | Yes      | `1:<sender>:web:<hash>`.                                          |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | No     | Google Analytics measurement ID.                                  |
| `NEXT_PUBLIC_BASE_URL`              | Recommended | Public origin used inside QR codes. Default: `https://qrz.vercel.app`. Must be a bare origin (no path). |
| `QR_API_KEY`                        | For API  | Admin key for `/api/v1/qr`. Min. 32 characters. Never prefix with `NEXT_PUBLIC_`. |

Generate an admin key:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Example:

```dotenv
NEXT_PUBLIC_BASE_URL=https://qrz.vercel.app
QR_API_KEY=REPLACE_WITH_GENERATED_KEY
# keep all existing NEXT_PUBLIC_FIREBASE_* values
```

---

## Project Structure

```
src/
├── app/
│   ├── actions/            # Server actions (QR creation, uploads)
│   ├── api/
│   │   ├── qr/generate/    # Legacy public generation endpoint
│   │   └── v1/qr/          # Authenticated admin API (create / read / patch)
│   ├── developers/         # Developer portal page
│   ├── r/[id]/             # Short-link redirect with click counter
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Studio entry point
│   ├── qrz.css             # Studio styles
│   └── globals.css
├── components/
│   ├── features/api-docs/  # Code blocks, sandbox, parameter tables
│   ├── features/qr/        # Studio shell/tabs/previews/popovers + legacy form
│   ├── layout/             # Navbar
│   └── ui/                 # Button, card, input primitives
├── hooks/
│   ├── use-qr-appearance.ts
│   └── use-qr-studio.ts
├── lib/
│   ├── firebase.ts         # Firebase app + Firestore initialization
│   ├── firebase-actions.ts # Short-link CRUD against Firestore
│   └── qr/                 # contracts, HTTP helpers, render, service, studio content
└── types/                  # Shared TypeScript types

tests/
├── check-source.cjs        # Syntax/transpile check across sources
├── qr-contracts.cjs        # Contract tests (validation, routes, service)
└── smoke-qr.mjs            # Live end-to-end test against an isolated database
```

---

## Scripts

| Command                       | Purpose                                    |
| ----------------------------- | ------------------------------------------ |
| `pnpm dev`                    | Start the development server.              |
| `pnpm build`                  | Production build.                          |
| `pnpm start`                  | Serve the production build locally.        |
| `pnpm lint`                   | ESLint.                                    |
| `node --test tests/qr-contracts.cjs` | Run contract tests (no services needed). |
| `node tests/check-source.cjs` | Parse-check all TS/TSX sources.           |

---

## Firebase Setup

1. In the **Firebase Console**, select the project referenced by `NEXT_PUBLIC_FIREBASE_PROJECT_ID`.
2. Create a **Firestore Database** (`(default)`). Without it, every write fails with
   `5 NOT_FOUND: The database (default) does not exist`.
3. The app uses the `urls` collection with the fields `originalUrl`, `shortId`, `clicks`,
   `createdAt` and `updatedAt`.

### Security rules

The Firebase Web API key embedded in the client is **not** a security mechanism: Firestore
rules decide what anonymous clients may do. The web SDK performs reads (`list`/`get`) on
`urls` to resolve redirects and reserve short codes, and writes to create records.

For an initial rollout you can start the database in **test mode**. Before handling private
data, restrict direct client access and move server-side writes to the Firebase Admin SDK
with a service account, keeping this app as the only writer. At minimum, ensure rules allow
the `list`/`get`/`create` operations the app relies on while denying arbitrary edits/deletes.

---

## REST API v1

All endpoints require `Authorization: Bearer <QR_API_KEY>`.

| Method | Endpoint             | Description                                             |
| ------ | -------------------- | ------------------------------------------------------- |
| `POST` | `/api/v1/qr`         | Create a dynamic QR. Body: `{ url, format?, size? }`.    |
| `GET`  | `/api/v1/qr/{id}`    | Fetch metadata and regenerate the PNG/SVG data URL.      |
| `PATCH`| `/api/v1/qr/{id}`    | Change the destination URL without altering the short ID.|

```bash
curl -X POST 'https://qrz.vercel.app/api/v1/qr' \
  -H "Authorization: Bearer $QR_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/catalog","format":"png","size":512}'
```

Success returns `{ "success": true, "data": { ... } }`; failures return
`{ "success": false, "error": { "code", "message" } }` with status `400`, `401`, `404`,
`409`, `413`, `415`, `500` or `503`. Interactive examples live at `/developers`.

---

## Tests

```bash
node --test tests/qr-contracts.cjs
node tests/check-source.cjs
```

The smoke test talks to a real database and creates a record. Run it only against an
isolated project:

```bash
QR_TEST_BASE_URL=http://localhost:3000 \
QR_TEST_API_KEY=test-key \
QR_TEST_ALLOW_WRITE=1 \
node tests/smoke-qr.mjs
```

---

## Deployment

The app deploys to **Vercel** (framework preset `nextjs`, output `.next`):

1. Import the repository; Vercel detects Next.js and pnpm automatically.
2. Add the environment variables from [Environment Variables](#environment-variables),
   including `QR_API_KEY`.
3. Deploy. Each push to `main` triggers a production build.

After a deploy, verify the database exists before testing QR creation; a missing Firestore
database is reported in the UI as `La base de datos de Firestore no existe en este proyecto`.
