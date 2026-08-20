import type { AccountTypeId } from './data';

type BioResult = { score: number; findings: string[]; rewrite: string };
type CaptionResult = { score: number; findings: string[]; rewrite: string };
type HighlightResult = { score: number; findings: string[]; suggested: string[] };
type UsernameResult = { score: number; findings: string[] };
type AestheticResult = { mood: string; palette: string[]; photo: string[]; covers: string[]; feed: string[] };

const profileNames: Record<AccountTypeId, string> = {
  personal: 'Personal', creator: 'Creator', educator: 'Educator', business: 'Business', portfolio: 'Portfolio', influencer: 'Influencer', freelancer: 'Freelancer', aesthetic: 'Aesthetic',
};

const bioTemplates: Record<AccountTypeId, string> = {
  personal: 'ANURAG | Tech, life & everyday ideas\nSharing what I learn, build and enjoy\n↓ More from me',
  creator: 'Creator • [NICHE]\nI make [CONTENT] for [AUDIENCE]\n↓ Latest work / links',
  educator: '[SUBJECT] educator\nI help [AUDIENCE] learn [OUTCOME]\n↓ Free resources / lessons',
  business: '[BRAND] • [CATEGORY]\n[OFFER] for [AUDIENCE]\n↓ Shop / book / contact',
  portfolio: '[ROLE] • [SPECIALTY]\nSelected work in [NICHE]\n↓ Portfolio / contact',
  influencer: '[NICHE] creator\nStories, style & [TOPIC]\n↓ Collabs / latest content',
  freelancer: '[ROLE] for [CLIENT TYPE]\nI help with [OUTCOME]\n↓ Work with me',
  aesthetic: '[IDENTITY / MOOD]\nVisual diary • [TOPICS]\n↓ Archive / links',
};

const accountHighlights: Record<AccountTypeId, string[]> = {
  personal: ['About', 'Life', 'Travel', 'Friends', 'Favorites'],
  creator: ['About', 'Best Work', 'Behind', 'Collabs', 'Favorites'],
  educator: ['About', 'Lessons', 'Resources', 'Results', 'FAQ'],
  business: ['About', 'Services', 'Reviews', 'FAQ', 'Contact'],
  portfolio: ['Work', 'Projects', 'Case Studies', 'About', 'Contact'],
  influencer: ['About', 'Style', 'Travel', 'Brands', 'Life'],
  freelancer: ['Services', 'Work', 'Results', 'Process', 'Contact'],
  aesthetic: ['Archive', 'Mood', 'Places', 'Details', 'Favorites'],
};

function clamp(n: number) { return Math.max(0, Math.min(100, Math.round(n))); }
function norm(value: string) { return value.toLowerCase().replace(/\s+/g, ' ').trim(); }

export function analyzeBio(bio: string, accountType: AccountTypeId): BioResult {
  const text = norm(bio);
  const findings: string[] = [];
  let score = text ? 35 : 8;
  if (text.length >= 45) score += 15; else if (text.length >= 25) score += 7; else if (text) findings.push('Too short to quickly explain who you are and why someone should follow or contact you.');
  if (text.length <= 180) score += 8;
  const markers = /\n|•|\||—/.test(bio);
  if (markers) score += 7; else if (text.length > 60) findings.push('Use short lines or separators so the bio scans cleanly on a phone.');
  const action = /dm|email|book|learn|shop|contact|link|work with me|follow|download|join|hire|order/.test(text);
  if (action) score += 18; else if (accountType !== 'personal' && accountType !== 'aesthetic') findings.push(`Add one clear next action that fits a ${profileNames[accountType].toLowerCase()} account.`);
  const accountSignals: Record<AccountTypeId, RegExp> = {
    personal: /life|me|my|tech|travel|work|ideas/,
    creator: /creator|content|video|reels|youtube|podcast|posts|collab/,
    educator: /teach|learn|education|educator|course|mentor|student|tips|python|coding/,
    business: /shop|store|service|book|order|official|studio|agency|contact/,
    portfolio: /designer|developer|photographer|artist|portfolio|projects|case study|ui|ux/,
    influencer: /creator|lifestyle|fashion|beauty|travel|brand|collab|style/,
    freelancer: /freelance|hire|developer|designer|writer|consultant|coach|available/,
    aesthetic: /visual|creative|photography|art|style|design|mood|film/,
  };
  if (accountSignals[accountType].test(text)) score += 16; else findings.push(`Make the ${profileNames[accountType]} identity more explicit.`);
  if (!findings.length) findings.push('The structure is clear. Focus next on making the wording specific to your niche.');
  return { score: clamp(score), findings, rewrite: bio.trim() ? improveBioTemplate(bio, accountType) : bioTemplates[accountType] };
}

function improveBioTemplate(bio: string, accountType: AccountTypeId) {
  const clean = bio.replace(/\s+/g, ' ').trim();
  const first = clean.split(/[.!?]/)[0].slice(0, 58).trim();
  const action = accountType === 'business' ? '↓ Shop / book / contact' : accountType === 'educator' ? '↓ Free resources / lessons' : accountType === 'creator' ? '↓ Latest work / links' : accountType === 'freelancer' ? '↓ Work with me' : '↓ More from me';
  return `${first || `[YOUR ${profileNames[accountType].toUpperCase()} IDENTITY]`}\nWhat I share: [TOPIC / OUTCOME]\n${action}`;
}

export function analyzeCaption(caption: string, accountType: AccountTypeId): CaptionResult {
  const text = norm(caption);
  const findings: string[] = [];
  let score = text ? 28 : 10;
  if (text.length >= 70) score += 20; else if (text.length >= 40) score += 10; else if (text) findings.push('The caption is short enough to feel generic; add one concrete detail or story beat.');
  if (/how|why|mistake|learned|guide|before|after|story|tips|what i|3 |5 /.test(text)) score += 22; else findings.push('Open with a specific hook, observation, result or question instead of a broad statement.');
  if (/comment|dm|save|share|follow|link|tell me|try this/.test(text)) score += 13; else if (accountType !== 'personal' && accountType !== 'aesthetic') findings.push('Add a CTA only if there is a useful next step for this post.');
  if (/because|for example|when i|after|before|instead|from this|last year|today/.test(text)) score += 10;
  if (/[0-9]|%|₹|$/.test(text)) score += 5;
  if (!findings.length) findings.push('Strong baseline. Keep the specificity and avoid forcing a CTA onto every post.');
  const rewrite = caption.trim() ? `Hook: ${pickHook(caption)}\n\nContext: [add the specific story, result or lesson]\n\nTakeaway: [one useful point]\n\nCTA: ${accountType === 'educator' ? 'Save this for later.' : accountType === 'creator' ? 'Follow for more like this.' : accountType === 'business' ? 'DM us if you want the details.' : 'What would you add?'}` : 'Hook: [specific observation / result]\n\nContext: [short story]\n\nTakeaway: [useful point]\n\nCTA: [natural next step]';
  return { score: clamp(score), findings, rewrite };
}

function pickHook(caption: string) {
  const first = caption.trim().split(/[.!?\n]/)[0].trim();
  if (!first) return '[specific result, mistake or observation]';
  return first.length > 90 ? `${first.slice(0, 87)}…` : first;
}

export function analyzeHighlights(raw: string, accountType: AccountTypeId): HighlightResult {
  const items = raw.split(/[\n,•]+/).map((x) => x.trim()).filter(Boolean);
  const suggested = accountHighlights[accountType];
  const findings: string[] = [];
  let score = items.length ? (items.length >= 3 ? 55 : 40) : 22;
  if (items.length >= 3 && items.length <= 8) score += 10;
  const normalized = items.map(norm);
  const overlap = suggested.filter((item) => normalized.some((x) => x === norm(item) || x.includes(norm(item)))).length;
  score += overlap * 6;
  if (items.length > 8) findings.push('Too many highlights can weaken the hierarchy. Keep the categories that help a new visitor first.');
  if (!items.length) findings.push('No highlights yet. Start with the 3–5 categories most useful for your account type.');
  else if (overlap < 2) findings.push(`The current names do not strongly match a ${profileNames[accountType].toLowerCase()} visitor journey.`);
  else findings.push('The structure is directionally good. Keep naming short and cover design consistent.');
  return { score: clamp(score), findings, suggested };
}

export function analyzeUsername(username: string, name: string): UsernameResult {
  const u = username.replace(/^@/, '').trim();
  const n = name.trim();
  let score = 25;
  const findings: string[] = [];
  if (u) score += 25; else findings.push('Add the exact username so it can be evaluated.');
  if (u.length >= 3 && u.length <= 24) score += 15; else if (u) findings.push('Aim for a username that is easy to read, say and remember.');
  if (/[0-9]{3,}/.test(u)) { score -= 10; findings.push('A long number string makes the handle harder to remember.'); }
  if (/[^a-zA-Z0-9._]/.test(u)) { score -= 10; findings.push('Avoid unusual characters that reduce searchability.'); }
  if (n) score += 20; else findings.push('Use the visible name field to clarify your real name, role or niche.');
  if (n.length > 40) { score -= 5; findings.push('Keep the visible name concise so the role/niche remains readable.'); }
  if (!findings.length) findings.push('The identity is easy to understand. Keep the handle consistent across platforms where possible.');
  return { score: clamp(score), findings };
}

export function buildAestheticBrief(description: string, accountType: AccountTypeId): AestheticResult {
  const text = norm(description);
  const dark = /dark|black|cinematic|moody/.test(text);
  const soft = /soft|pastel|warm|dreamy/.test(text);
  const minimal = /clean|minimal|simple|modern/.test(text);
  const mood = dark ? 'Cinematic minimal' : soft ? 'Soft editorial' : minimal ? 'Clean modern' : `${profileNames[accountType]} editorial`;
  const palette = dark ? ['#111111', '#2A2A2A', '#F2F2F2', '#A7A7A7'] : soft ? ['#F5EFE8', '#D8C7B8', '#FFFFFF', '#8E7D6D'] : ['#0F172A', '#334155', '#F8FAFC', '#64748B'];
  return {
    mood,
    palette,
    photo: ['Keep the subject clearly separated from the background.', 'Repeat a similar crop or framing language across portraits.', 'Use one consistent editing direction instead of a different filter per post.'],
    covers: ['Use one typography system.', 'Keep highlight labels short.', 'Repeat the same cover treatment across categories.'],
    feed: ['Alternate close, medium and environmental shots.', 'Keep the visual tone consistent without forcing every post to match.', 'Use the same contrast/temperature family for recognition.'],
  };
}
