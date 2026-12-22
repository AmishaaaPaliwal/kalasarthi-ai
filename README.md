# KalaSarthi

A marketplace helper for Indian artisans. An artisan takes a photo of their product, speaks or types a few details in Hindi or English, and KalaSarthi writes a ready-to-publish listing in both languages.

KalaSarthi began as a team hackathon project. This repository is a rebuilt, focused version that keeps the original look and feel.

## Features

**Product Creator**, a four-step guided flow:

1. **Upload image.** Pick a photo from the gallery or take one with the camera. *Enhance with AI* uses Gemini's image model to improve lighting and background without changing the product. A before/after slider lets you compare, then choose the original or the enhanced photo.
2. **Record story.** Speak in Hindi or English (or type). The language is detected, *Enhance with AI* turns a few words into a buyer-ready story in the same language, and you finalize either version. Pick a voice and play the story back as audio.
3. **Fair pricing.** Enter hours spent, your hourly rate, material and other costs, and your margin. KalaSarthi calculates a fair price, shows your profit, and gives pricing tips. Approve it and it fills in the price.
4. **Product details.** Gemini reads the photo and story and fills in the name, category, English and Hindi descriptions, materials and tags. Save as a draft or publish straight away.

**Inventory.** Stats for products, stock, low stock and drafts. Published, Drafts and Archived tabs, inline stock editing, and a product view where you can publish, unpublish, archive, listen to the story, record an offline sale and post to Instagram.

**Theme.** Light (cream and terracotta) and a warm dark brown theme, switched from the header and remembered on the device.

**Post to Instagram.** Write a caption by hand or let Gemini write one in English, Hindi or both, then post the photo straight to a connected Instagram professional account through the Instagram Graph API. Without a connected account, a share kit copies the caption, downloads the photo and opens the phone's share sheet.

**Marketing assistant with an approval inbox.** Say or type an idea such as “Diwali sale, 10% off on my blue pottery” (Hindi or English) and Gemini picks the matching product and drafts an Instagram post in English, Hindi or both. *Suggest posts for me* looks at the shop and the khata and drafts posts for new products nobody has seen, pieces that are nearly sold out, and items with no sale in 30 days. Nothing goes out on its own: every draft waits in an inbox where the artisan can edit, approve or decline it. Just before posting, the draft is checked again against the live product (still listed, in stock, price unchanged, any offer still above cost), and a history shows what was approved, posted or declined and when. If AI is busy, a plain caption built from the listing is used instead.

**Digital Khata.** A sales and expense ledger. Say “आज दो फूलदान 1500 में बेचे” or “spent 400 on clay” and Gemini fills in the entry (simple rules take over if AI is unavailable). Selling a listed product lowers its stock. Monthly sales, expenses, profit and top seller, a six-month chart, and a CSV download to show a bank.

**Yojana Mitra.** Answer a few questions (trade, age, category, village or town, new or existing business, loan needed) to see which central schemes fit: PM Vishwakarma, PM MUDRA Yojana, PMEGP, Stand-Up India and Udyam Registration, each with benefits, documents and the official link. Then ask questions by voice or text and get a short answer in Hindi or English, grounded in those scheme facts, that can be read aloud.

**Marketplace.** Buyers browse published products by category, search and sort them, and open a product page with the maker's story, which they can also listen to.

**Accounts (switched off for now).** Right now everyone uses one shared demo account and no page asks to sign in. Sign-in with Google or email and password (Firebase Authentication) is built in: set `NEXT_PUBLIC_AUTH_ENABLED=on` and redeploy to turn it on. Each artisan then sees and edits only their own products and khata; the marketplace stays public.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["Next.js pages<br/>(React, Tailwind)"]
    Voice["Web Speech API<br/>voice in, audio out"]
    FBClient["Firebase Auth SDK<br/>Google / email sign-in"]
  end

  subgraph Vercel["Vercel (Next.js server)"]
    Proxy["proxy.ts<br/>redirects signed-out visitors"]
    Pages["Server components<br/>Dashboard, Inventory, Khata, Marketplace"]
    API["Route handlers /api/*<br/>session check, owner check,<br/>validation, rate limit"]
    AI["lib/gemini.ts<br/>model fallback, clear errors"]
    Store["lib/store.ts, khata-store.ts, marketing-store.ts<br/>Firestore or in-memory demo"]
  end

  Gemini[("Google Gemini API<br/>text + image models")]
  FS[("Cloud Firestore<br/>products, khata, post drafts")]
  FBAuth[("Firebase Auth")]
  IG[("Instagram Graph API")]

  UI --> Proxy --> Pages
  UI -- "fetch JSON" --> API
  Voice --> UI
  FBClient -- "ID token" --> API
  API -- "session cookie (httpOnly)" --> UI
  API --> FBAuth
  Pages --> Store
  API --> Store
  API --> AI --> Gemini
  Store --> FS
  API -- "publish photo + caption" --> IG
```

How a request flows:

1. **Sign-in.** The browser signs in with Firebase Auth and sends the ID token to `/api/auth/session`, which verifies it with Firebase Admin and sets an httpOnly session cookie. The demo account gets a signed cookie instead. No token is ever stored in JavaScript-readable storage.
2. **Pages.** `proxy.ts` sends signed-out visitors to `/login`. Server components read the session, load only that artisan's data from the store and stream it in with Suspense.
3. **Actions.** Every write and AI call goes through a route handler that checks the session, checks that the artisan owns the product, validates the input and applies a per-IP rate limit.
4. **AI.** All Gemini calls happen on the server, so the key never reaches the browser. If a model isn't available to the key, the next one in the list is tried, and failures come back as plain messages (missing key, rejected key, quota) shown next to the button.
5. **Data.** With Firebase configured, products and khata entries live in Firestore with an `ownerId` on each document; a product sale updates stock and adds the khata entry in one transaction. Without Firebase, an in-memory demo store with sample data is used.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) with TypeScript
- Tailwind CSS 4 with shadcn/ui components and lucide icons
- [Google Gemini API](https://ai.google.dev) via `@google/genai`, called only from the server
- Firebase Authentication (Google and email sign-in) with server-side session cookies
- Cloud Firestore via `firebase-admin` for saved listings, with an in-memory demo store as a fallback
- Web Speech API for voice input and text-to-speech playback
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
| `GEMINI_API_KEY` | Yes | AI features. Get one at [Google AI Studio](https://aistudio.google.com/apikey). `GOOGLE_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY` also work. |
| `GEMINI_MODEL` | No | Text model for descriptions and stories (default `gemini-3.5-flash-lite`, then other Flash models). |
| `GEMINI_IMAGE_MODEL` | No | Image model for photo enhancement (default `gemini-3.1-flash-image`). |
| `INSTAGRAM_USER_ID` | No | Instagram professional account ID, for posting directly. |
| `INSTAGRAM_ACCESS_TOKEN` | No | Long-lived token with `instagram_business_content_publish`. |
| `INSTAGRAM_GRAPH_HOST` | No | `graph.instagram.com` (default, Instagram Login) or `graph.facebook.com` (Facebook Login). |
| `PUBLIC_APP_URL` | No | Public URL of the site, used to give Instagram a photo link. Defaults to the request's own URL. |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | For accounts | Firebase web app config. These four are public identifiers, safe in the browser. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | For accounts | e.g. `your-project.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | For accounts | Firebase project ID. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | For accounts | Firebase web app ID. |
| `NEXT_PUBLIC_AUTH_ENABLED` | No | Set to `on` to require sign-in. Off by default, so everyone uses the demo account. |
| `AUTH_SECRET` | Recommended | Long random string that signs the demo-account cookie. |
| `DEMO_LOGIN` | No | Set to `off` to hide the demo account. |
| `FIREBASE_PROJECT_ID` | For accounts | Firestore project for saved listings, and to verify sign-ins. |
| `FIREBASE_CLIENT_EMAIL` | No | Service account email. |
| `FIREBASE_PRIVATE_KEY` | No | Service account private key. Paste it with `\n` line breaks. |

All keys are server-side only. Nothing secret uses the `NEXT_PUBLIC_` prefix, so no key is sent to the browser.

## Deploying to Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new). The Next.js settings are detected automatically.
2. Add the environment variables above under **Settings → Environment Variables**.
3. Deploy. Every push to `main` redeploys.

If an AI button shows "GEMINI_API_KEY is missing" or "the key was rejected", fix the variable in Vercel and redeploy: environment variable changes only apply to new deployments.

### Turning on accounts

Set `NEXT_PUBLIC_AUTH_ENABLED=on`, then:

1. In the [Firebase console](https://console.firebase.google.com), create a project, add a **Web app**, and copy its config into the four `NEXT_PUBLIC_FIREBASE_*` variables.
2. Under **Authentication → Sign-in method**, enable **Google** and **Email/Password**.
3. Under **Authentication → Settings → Authorized domains**, add your Vercel domain.
4. Under **Project settings → Service accounts**, generate a private key and add `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`. This also turns on Firestore storage.
5. Redeploy.

Until then, the login page offers only the demo account.

To keep listings between deploys, create a Firebase project, enable Cloud Firestore, generate a service-account key under **Project settings → Service accounts**, and add its three values to Vercel.

## Project structure

```
src/
  app/
    page.tsx                              dashboard
    smart-product-creator/page.tsx        4-step product creator
    inventory/page.tsx                    inventory management
    digital-khata/page.tsx                sales and expense ledger
    yojana-mitra/page.tsx                 government scheme finder and Q&A
    marketing/page.tsx                    marketing assistant and approval inbox
    marketplace/page.tsx                  marketplace with search and filters
    marketplace/products/[id]/page.tsx    product page
    api/enhance-image/route.ts            AI photo enhancement
    api/enhance-story/route.ts            AI story enhancement
    api/describe/route.ts                 AI listing details
    api/products/route.ts                 create a product
    api/products/[id]/route.ts            update status, stock or price
    api/products/[id]/sale/route.ts       record a sale (stock down, khata entry)
    api/products/[id]/instagram/route.ts  post to Instagram
    api/products/[id]/image/route.ts      public photo link for Instagram
    api/instagram/caption/route.ts        AI Instagram caption
    api/khata/...                         khata entries and voice parsing
    api/yojana/route.ts                   scheme Q&A
    api/auth/...                          sign-in session and demo account
    login/page.tsx                        sign in, sign up, demo
  components/
    creator/                              ImageStep, StoryStep, PricingStep, DetailsStep
    inventory/                            InventoryView, InstagramPanel
    khata/                                KhataView, KhataChart
    yojana/                               YojanaMitra
    marketplace/                          MarketplaceView, ProductCard
    ui/                                   shadcn/ui components
  hooks/                                  speech recognition, speech synthesis, toasts
  lib/                                    auth (sessions), stores (Firestore or demo), Gemini client, schemes, khata, marketing
  proxy.ts                                redirects signed-out visitors to /login
```

## Notes

- The demo account is shared, so anyone trying the demo sees the same sample data.
- Scheme details were checked in December 2026 and can change; the app always links to the official portal.
- Voice recording works in Chrome, Edge and Safari. Audio playback uses the voices installed on the device.

## Scripts

- `npm run dev` starts the dev server
- `npm run build` builds for production
- `npm run lint` runs ESLint
