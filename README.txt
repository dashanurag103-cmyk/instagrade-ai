InstaGrade V8.4 targeted fix

Replace/add these files:
components/profile-audit.tsx
lib/types.ts
lib/apify.ts
lib/ai.ts
app/api/ai/analyze/route.ts
app/api/image-proxy/route.ts (NEW)
app/globals.css

No npm install required.
Restart with:
Ctrl+C
npm run dev

V8.4 adds:
- server-side image proxy for Instagram/FB CDN images
- profile photo fallback
- recent public post photo gallery
- Ask InstaGrade chat box with quick prompts and custom questions
- AI endpoint supports conversational requests using current audit context
