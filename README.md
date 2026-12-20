# KalaSarthi

A marketplace helper for Indian artisans. An artisan takes a photo of their product, speaks or types a few details in Hindi or English, and KalaSarthi writes a ready-to-publish listing in both languages.

KalaSarthi began as a team hackathon project. This repository is a rebuilt, focused version that keeps the original look and feel.

## Features

- **Artisan Marketplace.** Browse listings by category, search them and sort by price or date. Each product has its own page with the maker's story.
- **Smart Product Creator.** A three-step flow: upload a photo, record your story, then let AI fill in the details. Google Gemini looks at the photo and the artisan's notes and drafts a title, a buyer-facing description, the maker's story, a Hindi description and tags. Everything stays editable before publishing.
- **Voice input.** Record the story with one big mic button, and every key field has its own mic. Artisans can speak in Hindi (`hi-IN`) or English (`en-IN`) using the browser's built-in speech recognition, so typing is optional.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) with TypeScript
- Tailwind CSS 4 with shadcn/ui components and lucide icons
- [Google Gemini API](https://ai.google.dev) via `@google/genai`, called only from the server
- Cloud Firestore via `firebase-admin` for saved listings, with an in-memory demo store as a fallback
- Web Speech API for voice input
- Deployed on Vercel

## Getting started

Requires Node.js 20 or later.

```bash
git clone https://github.com/AmishaaaPaliwal/kalasarthi-ai.git
cd kalasarthi-ai
npm install
cp .env.example .env.local   # then add your GEMINI_API_KEY
npm run dev
```

Open http://localhost:3000. Without Firebase settings the app runs on sample listings, and new listings last until the server restarts.

Voice input works in Chrome, Edge and Safari. Firefox doesn't support speech recognition, so the mic buttons are hidden there.

## Environment variables

| Name | Required | What it's for |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | AI writer. Get one at [Google AI Studio](https://aistudio.google.com/apikey). |
| `GEMINI_MODEL` | No | Overrides the Gemini model (default `gemini-3.8-flash`). |
| `FIREBASE_PROJECT_ID` | No | Firestore project for saved listings. |
| `FIREBASE_CLIENT_EMAIL` | No | Service account email. |
| `FIREBASE_PRIVATE_KEY` | No | Service account private key. Paste it with `\n` line breaks. |

All keys are server-side only. Nothing secret uses the `NEXT_PUBLIC_` prefix, so no key is sent to the browser.

## Deploying to Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new). The Next.js settings are detected automatically.
2. Add the environment variables above under **Settings → Environment Variables**.
3. Deploy. Every push to `main` redeploys.

To keep listings between deploys, create a Firebase project, enable Cloud Firestore, generate a service-account key under **Project settings → Service accounts**, and add its three values to Vercel.

## Project structure

```
src/
  app/
    page.tsx                              dashboard
    marketplace/page.tsx                  marketplace with search and filters
    marketplace/products/[id]/page.tsx    product page
    smart-product-creator/page.tsx        3-step listing creator
    api/describe/route.ts                 AI writer (Gemini)
    api/products/route.ts                 create a listing
  components/
    ui/                                   shadcn/ui components
    marketplace/                          ProductCard, MarketplaceView
    smart-product-creator.tsx             creator wizard
    sidebar-nav.tsx, header.tsx           app shell
  hooks/use-speech-recognition.ts         browser voice input
  lib/                                    store (Firestore or demo), Gemini client, validation
```

## Scripts

- `npm run dev` starts the dev server
- `npm run build` builds for production
- `npm run lint` runs ESLint
