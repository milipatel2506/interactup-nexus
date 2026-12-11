# InteractUp: The Growth Universe

**Live site: https://interactup-nexus-beryl.vercel.app** (open it, no login needed)

A reimagined InteractUp platform for the InteractUp Nexus National Hackathon. The home page is an explorable galaxy of six planets (Voice, Connect, Achieve, Build, Explore, Lead). Behind it sits a working community platform on a real shared database: members, events, circles, chapters, partners, a team portal and an admin console.

## Try it in two minutes

1. Open the live site and drag the galaxy to spin it. Scroll to take the story tour, or click a planet.
2. The Cosmic Guide astronaut asks **"Who do you want to become?"** and sends you to the right planet.
3. Go to **Sign in** and pick one of the demo users:
   - **Member** (Diya Patel): passport, streak check-in, event sign-up, circles
   - **Team member** (Kabir Singh): task board, peer ratings, Career Vault
   - **Admin**: full console (events, approvals, attendance and certificates, applications)
   - Demo users work in a private sandbox on your device, so nothing you do affects the shared database.
4. Or **create a real account** (email and password). Your profile, check-ins, registrations and circle memberships are saved to the shared database and are visible to other people.
5. The footer shows **"Live shared database connected"** when the database is reachable. If it isn't, the site falls back to demo mode automatically.

## What is built

| Area | What it does |
|---|---|
| Galaxy home | 3D planets, 360° drag-to-spin, story chapters, day and night themes, Cosmic Guide astronaut |
| Atlas | Interactive 3D map of India with chapter pins, search, and "plant a flag" applications |
| Events | Registration with capacity limits, certificates with verification codes |
| Speak Booth | Practice prompts with feedback and a verifiable certificate |
| Streak Arena | Daily check-ins, XP, levels, leaderboard |
| Circles | Peer groups ranked by interest match, with the reasons shown |
| Partners, Sponsor Studio, Launch Kit, Chapters, Impact, Apply | Pathways for colleges, companies and founders |
| Team portal and Admin | Tasks, ratings, accountability policy, Career Vault, approvals |
| Phone layout | Responsive; no sideways scrolling on any route at 390px, with the galaxy, guide and menu tuned for phones |

## Technology

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, three.js with react-three-fiber, framer-motion, and **Supabase** (Postgres, Auth, row-level security). Deployed on Vercel.

**Security model.** Row-level security and database triggers enforce the rules, not the browser:
roles cannot be self-assigned, attendance and certificates are admin-only, circle and event capacity are enforced, partner leads and applications are admin-only, and team data is visible only to team members and admins. These rules are covered by an automated check that ran against a local Postgres copy and against the live project.

## Honest notes

- People, chapters and partners shown are **fictional demonstration data**. Only the figures labelled "reported by InteractUp" come from the public InteractUp site.
- Game logic (XP, streaks) runs in the browser. The database rejects impossible jumps, but a determined user could still nudge their own XP slightly. A production version would move that logic into database functions.
- The Speak Booth coach and the concierge can use the Claude API when `ANTHROPIC_API_KEY` is set. Without it they use built-in fallback responses, which is how the live site runs.

## AI and tools disclosure

This project was built with **Claude Code** (Anthropic) as a coding assistant, guided and reviewed by the team. Libraries are open source (see `package.json`). No third-party content is copied; the astronaut, planets and logo are drawn in code.

## Run it locally

```bash
npm install
cp env.example .env.local   # then fill in the two public Supabase values (optional: the site runs in demo mode without them)
npm run dev                 # http://localhost:3000
```

To set up your own database, run `supabase/schema.sql` and then `supabase/seed.sql` in the Supabase SQL editor. `node scripts/gen-seed.cjs` regenerates the seed from `src/lib/seed.ts`.
