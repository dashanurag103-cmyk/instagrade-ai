# InstaGrade AI

Goal-aware Instagram profile auditor for public profiles.

## Final frontend pass
- Soft light / ivory theme with subtle Instagram-inspired gradient accents
- Mobile-first responsive layouts
- Profile preview with public post previews
- AI audit + Ask InstaGrade chat
- Founder footer and Instagram link
- Existing Apify + Gemini functionality preserved

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment

Create `.env.local` from `.env.example` and keep secrets server-side.

```env
APIFY_API_TOKEN=
APIFY_ACTOR_ID=apify~instagram-profile-scraper
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.6-flash
```
