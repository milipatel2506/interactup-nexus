// Concierge: page index and keyword ranking shared by the Ctrl+K palette and /api/concierge.
// The ranking works with no AI at all; Claude only re-ranks and explains when a key is configured.

export interface IndexItem { href: string; title: string; blurb: string; keywords: string }

export const PAGE_INDEX: IndexItem[] = [
  { href: "/atlas", title: "Living Atlas", blurb: "Explore chapters on a 3D map, join a chapter or plant a flag for your college.", keywords: "map chapters cities india globe college campus flag near me location" },
  { href: "/events", title: "Events", blurb: "Debates, workshops, challenges and summits you can register for.", keywords: "event register debate workshop summit challenge webinar calendar upcoming join attend" },
  { href: "/coach", title: "Speak Booth", blurb: "A 30 second speech with an instant scorecard and a verifiable certificate.", keywords: "speak speech public speaking stage fear anxiety nervous scared fluency pitch practice coach feedback filler words confidence" },
  { href: "/streak", title: "Streak Arena", blurb: "Daily streaks, a ladder, a simulator and a LinkedIn post builder.", keywords: "streak daily habit xp ladder linkedin post consistency leaderboard motivation" },
  { href: "/circles", title: "Circles and matchmaker", blurb: "Small peer circles ranked for you, plus a quiz to find the right initiative.", keywords: "circle friends community wellness lonely peers quiz match initiative mentor support group" },
  { href: "/passport", title: "My Passport", blurb: "Your XP, level, badges, streak and certificates.", keywords: "profile passport xp level badge certificate progress me account" },
  { href: "/chapters", title: "Chapters", blurb: "Campus chapters and their leaderboards.", keywords: "chapter college campus leaderboard university school start" },
  { href: "/launch", title: "Chapter Launch Kit", blurb: "A 90 day plan, roles and a proposal to start a chapter at your college.", keywords: "start chapter college principal proposal plan launch campus ambassador administration student leader" },
  { href: "/studio", title: "Sponsor Studio", blurb: "Design a brand campaign, see a reach estimate and send it to our team.", keywords: "sponsor sponsorship brand company campaign partner marketing reach budget proposal b2b advertise" },
  { href: "/partners", title: "Partners", blurb: "Partner tiers, impact and a partnership enquiry form.", keywords: "partner partnership company brand sponsor csr talent hire recruit" },
  { href: "/impact", title: "Impact", blurb: "Community figures reported by InteractUp and live demo dashboards.", keywords: "impact numbers stats students colleges showcases proof results" },
  { href: "/startup", title: "Co-founder matching and Mind Nutrients", blurb: "Find a complementary co-founder or apply to the weekly micro-sharing network.", keywords: "startup founder cofounder co-founder entrepreneur idea team build business nutrients" },
  { href: "/apply", title: "Apply", blurb: "One form for ambassador, volunteer, speaker, mentor and more.", keywords: "apply application volunteer ambassador speaker mentor join team form" },
  { href: "/gallery", title: "Gallery", blurb: "Moments from debates, workshops, summits and circles.", keywords: "photos gallery pictures moments memories" },
  { href: "/committee", title: "Committee", blurb: "The volunteers who run InteractUp, by tenure.", keywords: "committee leadership team who runs president heads people" },
  { href: "/updates", title: "Updates", blurb: "Announcements and news.", keywords: "news updates announcements latest" },
  { href: "/team", title: "Team portal", blurb: "Leaderboard, tasks, peer ratings, standing and the Career Vault for core team members.", keywords: "team portal tasks points leaderboard vault offer letter recommendation core member" },
  { href: "/signin", title: "Sign in or join", blurb: "Create your passport or try a demo account.", keywords: "sign in login join register signup account demo" },
];

const STOP = new Set(["the", "a", "an", "i", "to", "for", "of", "and", "in", "on", "my", "me", "how", "do", "can", "want", "need", "with", "is", "it", "at", "find", "get"]);

export function tokens(q: string): string[] {
  return q.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t));
}

export interface Ranked { item: IndexItem; score: number }

/** Keyword ranking: title hits beat keyword hits beat blurb hits. Prefix matches count too. */
export function rank(query: string, items: IndexItem[] = PAGE_INDEX): Ranked[] {
  const ts = tokens(query);
  if (ts.length === 0) return [];
  return items
    .map((item) => {
      const title = item.title.toLowerCase();
      const kw = item.keywords.split(" ");
      const blurb = item.blurb.toLowerCase();
      let score = 0;
      for (const t of ts) {
        if (title.includes(t)) score += 5;
        if (kw.some((k) => k === t)) score += 4;
        else if (kw.some((k) => k.startsWith(t) || (t.length > 3 && k.includes(t)))) score += 2;
        if (blurb.includes(t)) score += 1;
      }
      return { item, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}

export interface ConciergeAnswer { source: "ai" | "local"; answer: string; picks: { href: string; title: string; reason: string }[] }
