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

**Post to Instagram.** Write a caption by hand or let Gemini write one in English, Hindi or both, then post the photo straight to a connected Instagram professional account through the Instagram Graph API. Without a connected account, a share kit copies the caption, downloads the photo and opens the phone's share sheet.

**Digital Khata.** A sales and expense ledger. Say “आज दो फूलदान 1500 में बेचे” or “spent 400 on clay” and Gemini fills in the entry (simple rules take over if AI is unavailable). Selling a listed product lowers its stock. Monthly sales, expenses, profit and top seller, a six-month chart, and a CSV download to show a bank.

**Yojana Mitra.** Answer a few questions (trade, age, category, village or town, new or existing business, loan needed) to see which central schemes fit: PM Vishwakarma, PM MUDRA Yojana, PMEGP, Stand-Up India and Udyam Registration, each with benefits, documents and the official link. Then ask questions by voice or text and get a short answer in Hindi or English, grounded in those scheme facts, that can be read aloud.

**Marketplace.** Buyers browse published products by category, search and sort them, and open a product page with the maker's story, which they can also listen to.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) with TypeScript
- Tailwind CSS 4 with shadcn/ui components and lucide icons
- [Google Gemini API](https://ai.google.dev) via `@google/genai`, called only from the server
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
| `GEMINI_API_KEY` | Yes | AI writer. Get one at [Google AI Studio](https://aistudio.google.com/apikey). |
| `GEMINI_MODEL` | No | Text model for descriptions and stories (default `gemini-3.8-flash`). |
| `GEMINI_IMAGE_MODEL` | No | Image model for photo enhancement (default `gemini-3.1-flash-image`). |
| `INSTAGRAM_USER_ID` | No | Instagram professional account ID, for posting directly. |
| `INSTAGRAM_ACCESS_TOKEN` | No | Long-lived token with `instagram_business_content_publish`. |
| `INSTAGRAM_GRAPH_HOST` | No | `graph.instagram.com` (default, Instagram Login) or `graph.facebook.com` (Facebook Login). |
| `PUBLIC_APP_URL` | No | Public URL of the site, used to give Instagram a photo link. Defaults to the request's own URL. |
| `FIREBASE_PROJECT_ID` | No | Firestore project for saved listings. |
| `FIREBASE_CLIENT_EMAIL` | No | Service account email. |
| `FIREBASE_PRIVATE_KEY` | No | Service account private key. Paste it with `\n` line breaks. |

All keys are server-side only. Nothing secret uses the `NEXT_PUBLIC_` prefix, so no key is sent to the browser.

## Deploying to Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new). The Next.js settings are detected automatically.
2. Add the environment variables above under **Settings → Environment Variables**.
3. Deploy. Every push to `main` redeploys.

If an AI button shows "GEMINI_API_KEY is missing" or "the key was rejected", fix the variable in Vercel and redeploy: environment variable changes only apply to new deployments.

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
  components/
    creator/                              ImageStep, StoryStep, PricingStep, DetailsStep
    inventory/                            InventoryView, InstagramPanel
    khata/                                KhataView, KhataChart
    yojana/                               YojanaMitra
    marketplace/                          MarketplaceView, ProductCard
    ui/                                   shadcn/ui components
  hooks/                                  speech recognition, speech synthesis, toasts
  lib/                                    stores (Firestore or demo), Gemini client, schemes, khata, validation
```

## Notes

- There is no login yet: anyone with the link can use the seller tools, so treat a public deploy as a demo.
- Scheme details were checked in December 2026 and can change; the app always links to the official portal.
- Voice recording works in Chrome, Edge and Safari. Audio playback uses the voices installed on the device.

## Scripts

- `npm run dev` starts the dev server
- `npm run build` builds for production
- `npm run lint` runs ESLint
