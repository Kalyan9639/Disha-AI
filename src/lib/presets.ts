export interface GoalPreset {
  id: string;
  label: string;
  goal: string;
  tag: string;
}

export const GOAL_PRESETS: GoalPreset[] = [
  {
    id: 'no-9to5',
    label: 'Escape 9-to-5 with high income',
    goal: 'I do not want a traditional 9-to-5 office job. I want schedule freedom, location independence, and at least ₹80,000 to ₹1.5 lakh per month within 12-18 months.',
    tag: 'Freedom',
  },
  {
    id: 'hometown-income',
    label: 'Earn well from my hometown',
    goal: 'I live in a Tier-2 Indian city and do not want to relocate to Bengaluru or Mumbai. I want to build a reliable ₹50,000+ monthly income working with Indian or global clients remotely.',
    tag: 'Remote',
  },
  {
    id: 'people-over-code',
    label: 'High pay using people skills, not coding',
    goal: 'I hate coding all day. I enjoy talking, convincing, organizing, and solving business problems. Show me realistic high-income paths where communication and negotiation are my edge.',
    tag: 'Soft Skills',
  },
  {
    id: 'hinglish-self-reliant',
    label: 'Hinglish: Job se zyada self-reliant banna',
    goal: 'Mujhe sirf degree aur ek job par depend nahi rehna. Mujhe practical soft skills aur client handling seekh kar khud ki strong monthly income build karni hai.',
    tag: 'Hinglish',
  },
];
