InstaGrade V7 — Apify public-profile provider

Replace/add these files in your current project:
- lib/instagram.ts
- .env.example
- components/meta-status.tsx
- app/connect/page.tsx
- app/api/provider/status/route.ts
- .gitignore

Then create/update .env.local with:
APIFY_API_TOKEN=YOUR_APIFY_TOKEN
APIFY_ACTOR_ID=apify~instagram-profile-scraper

Keep your existing GEMINI_* entries.
Meta variables can remain blank; Meta is now only an optional fallback.

No npm install is required; no new package was added.
Restart with:
Ctrl+C
npm run dev

Test:
http://localhost:3000/connect
http://localhost:3000/analyze
