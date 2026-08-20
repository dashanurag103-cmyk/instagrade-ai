export type AccountTypeId =
  | "personal"
  | "creator"
  | "educator"
  | "business"
  | "portfolio"
  | "influencer"
  | "freelancer"
  | "aesthetic";

export type GoalId =
  | "professional"
  | "attractive"
  | "trustworthy"
  | "growth"
  | "branding"
  | "conversion"
  | "community";

export const accountTypes: Array<{ id: AccountTypeId; label: string; description: string }> = [
  { id: "personal", label: "Personal", description: "A clean profile that still feels like you." },
  { id: "creator", label: "Creator", description: "Clear niche, recognisable content and growth." },
  { id: "educator", label: "Educator", description: "Credible, clear and approachable." },
  { id: "business", label: "Business", description: "Turn visits into trust and action." },
  { id: "portfolio", label: "Portfolio", description: "Show your work without clutter." },
  { id: "influencer", label: "Influencer", description: "Build a memorable personal brand." },
  { id: "freelancer", label: "Freelancer", description: "Make skills and services obvious fast." },
  { id: "aesthetic", label: "Aesthetic", description: "Create an intentional visual identity." },
];

export const goals: Array<{ id: GoalId; label: string }> = [
  { id: "professional", label: "Look more professional" },
  { id: "attractive", label: "Look more attractive" },
  { id: "trustworthy", label: "Build more trust" },
  { id: "growth", label: "Grow my audience" },
  { id: "branding", label: "Improve personal branding" },
  { id: "conversion", label: "Get more enquiries" },
  { id: "community", label: "Build community" },
];
