InstaGrade targeted fix for two current issues.

1) Goal page labels and selected account note are rendered with inline styles so they cannot disappear when global CSS is patched.
2) Apify start route now normalizes common APIFY_ACTOR_ID formats and returns the real provider error instead of a generic message.

Replace:
components/analyzer.tsx
lib/apify.ts
app/api/profile/start/route.ts

No npm install required.
Restart with: Ctrl+C then npm run dev

Do not change .env.local.
