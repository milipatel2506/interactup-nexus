// Static demo content for gallery, committee and startup matching. All people and moments are fictional demo data.

export interface GalleryItem { id: string; title: string; caption: string; tag: "Debate" | "Workshop" | "Summit" | "Circle"; city: string; hue: number }

export const GALLERY: GalleryItem[] = [
  { id: "g1", title: "Impromptu night, Mumbai", caption: "Two minutes, one surprise topic, forty first-time speakers.", tag: "Debate", city: "Mumbai", hue: 260 },
  { id: "g2", title: "Storytelling lab", caption: "Turning a messy week into a three-beat story.", tag: "Workshop", city: "Pune", hue: 190 },
  { id: "g3", title: "National summit keynote", caption: "Chapter leads from across the country on one stage.", tag: "Summit", city: "Delhi", hue: 320 },
  { id: "g4", title: "Circle check-in", caption: "A Connect Circle meets for its monthly reset.", tag: "Circle", city: "Bengaluru", hue: 150 },
  { id: "g5", title: "Casing challenge finals", caption: "Teams of three present a solution in six minutes.", tag: "Workshop", city: "Hyderabad", hue: 30 },
  { id: "g6", title: "Campus debate open", caption: "Chapter-hosted open floor with peer feedback cards.", tag: "Debate", city: "Chennai", hue: 220 },
  { id: "g7", title: "Founders corner", caption: "Blueprint Syndicate members pitch to each other.", tag: "Summit", city: "Jaipur", hue: 0 },
  { id: "g8", title: "Walk and talk circle", caption: "Outdoor circle session, no slides, just conversation.", tag: "Circle", city: "Kochi", hue: 120 },
];

export interface CommitteeMember { id: string; name: string; role: string; team: string; tenure: string; bio: string }

export const TENURES = ["2025-26", "2024-25"] as const;

export const COMMITTEE: CommitteeMember[] = [
  { id: "c1", name: "Aarav Menon", role: "President", team: "Leadership", tenure: "2025-26", bio: "Sets the yearly direction and represents the community to partners." },
  { id: "c2", name: "Ishita Rao", role: "Vice President", team: "Leadership", tenure: "2025-26", bio: "Runs weekly operations and keeps every team unblocked." },
  { id: "c3", name: "Kabir Shah", role: "Head of Events", team: "Events", tenure: "2025-26", bio: "Designs the debate and summit calendar." },
  { id: "c4", name: "Meera Nair", role: "Head of Chapters", team: "Chapters", tenure: "2025-26", bio: "Onboards and mentors college chapter leads." },
  { id: "c5", name: "Rohan Gupta", role: "Head of Partnerships", team: "Partnerships", tenure: "2025-26", bio: "Builds long-term sponsor and institutional relationships." },
  { id: "c6", name: "Sana Qureshi", role: "Head of Community", team: "Community", tenure: "2025-26", bio: "Looks after circles, wellness and member care." },
  { id: "c7", name: "Dev Patel", role: "President", team: "Leadership", tenure: "2024-25", bio: "Led the previous tenure through its first national summit." },
  { id: "c8", name: "Anaya Iyer", role: "Head of Events", team: "Events", tenure: "2024-25", bio: "Introduced the impromptu debate format." },
  { id: "c9", name: "Nikhil Das", role: "Head of Chapters", team: "Chapters", tenure: "2024-25", bio: "Grew the first set of campus chapters." },
];

export interface Founder { id: string; name: string; city: string; idea: string; has: string[]; needs: string[] }

export const SKILLS = ["Product", "Engineering", "Design", "Marketing", "Sales", "Finance", "Operations", "Research"] as const;

export const FOUNDERS: Founder[] = [
  { id: "f1", name: "Tara", city: "Mumbai", idea: "Campus mental-wellness check-ins", has: ["Product", "Design"], needs: ["Engineering", "Marketing"] },
  { id: "f2", name: "Vikram", city: "Bengaluru", idea: "Low-cost lab kits for schools", has: ["Engineering", "Operations"], needs: ["Sales", "Design"] },
  { id: "f3", name: "Zoya", city: "Delhi", idea: "Micro-scholarship marketplace", has: ["Finance", "Sales"], needs: ["Engineering", "Product"] },
  { id: "f4", name: "Arjun", city: "Pune", idea: "Peer-led interview practice", has: ["Marketing", "Research"], needs: ["Engineering", "Design"] },
  { id: "f5", name: "Leela", city: "Chennai", idea: "Regional-language learning clips", has: ["Design", "Marketing"], needs: ["Engineering", "Finance"] },
];

export interface FounderMatch { founder: Founder; score: number; reasons: string[] }

/** Complementary matching: what you offer vs what they need, and what they offer vs what you need. */
export function matchFounders(offer: string[], need: string[]): FounderMatch[] {
  return FOUNDERS.map((founder) => {
    const give = founder.needs.filter((n) => offer.includes(n));
    const get = founder.has.filter((h) => need.includes(h));
    const score = Math.min(100, give.length * 30 + get.length * 30 + (give.length && get.length ? 10 : 0));
    const reasons = [
      ...give.map((g) => `They need ${g.toLowerCase()}, which you offer`),
      ...get.map((g) => `They bring ${g.toLowerCase()}, which you need`),
    ];
    return { founder, score, reasons };
  }).sort((a, b) => b.score - a.score);
}

export const APPLICATION_KINDS = [
  { id: "ambassador", label: "Campus ambassador", blurb: "Represent InteractUp at your college." },
  { id: "volunteer", label: "Volunteer", blurb: "Help run events and circles." },
  { id: "speaker", label: "Guest speaker", blurb: "Share a talk or workshop." },
  { id: "mentor", label: "Mentor", blurb: "Guide members one to one." },
  { id: "nutrients", label: "Mind Nutrients", blurb: "Join the invite-only weekly micro-sharing network." },
  { id: "cofounder", label: "Co-founder match", blurb: "Be listed for startup co-founder matching." },
] as const;
export type ApplicationKind = (typeof APPLICATION_KINDS)[number]["id"];
