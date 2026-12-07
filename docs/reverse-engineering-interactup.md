# Reverse engineering report: www.interactup.in

Method: public HTML, CSS and JavaScript downloaded read-only (`index.html` 191 KB, `immersion.html` 1.3 MB, `app.js` 8,074 lines, `index.css` 6,971 lines). The REA command line could not run (it needs Node 24.22.1 or newer; this machine has 24.14.0), so the analysis used standard static tools with REA's discipline: every claim below is **observed** in the downloaded code unless marked *inferred*. Nothing was executed against the live backend. Credentials and configuration values are deliberately not recorded here.

## 1. Technology (observed)

| Area | Finding |
|---|---|
| Front end | One static `index.html` + `app.js` + `index.css`, plus `immersion.html`. Vanilla JS, no framework. Hash/section navigation (`#home`, `#booth`, `#streak`, ...). |
| Backend | Firebase **Auth** (email + password: `createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `onAuthStateChanged`) and **Firestore** (collection `interactup_config`, document `team_data`), loaded from the Firebase 10.12.0 compat CDN. |
| Own API | `fetch` to `/api/public-data`, `/api/portal-data`, `/api/member-action`, `/api/admin-save`. |
| Local state | `localStorage`: `interactup_team_portal_data`, `interactup_theme`, `interactup_events`. |
| Browser APIs | Web Speech API (`SpeechRecognition`), `getUserMedia`, `AudioContext` (click sounds, EQ bars), Clipboard. |
| Fonts | Montserrat, Inter. Theme "MIDNIGHT NEON" with a dark theme switch. |
| Media | Gallery: 19 images and 4 MP4 reels. Committee: 11 portraits. 4 hologram hero images. |

## 2. Public experience (observed sections)

1. **Startup loader**: 3D loader animation, page swipe loader between views.
2. **Home**: hero "hologram" carousel (4 slides: friends, networking, speaking, stage) with a rotating question, live events carousel with dots, "see all events" modal, stat tiles (initiatives, wellness, speaking, cost), WhatsApp CTAs.
3. **Immersion** (`immersion.html`, also a view): long-form story page.
4. **Speak Booth ("the 30-second ...")**: random topic, 30 second timer, live transcript from speech recognition, EQ bars, then a **scorecard**: fluency, relevance, words per minute, filler count, transcript, written feedback, and a downloadable **certificate**. Scoring (`analyzeSpeechCoherence`) is local heuristics: silence detection, topic keyword knowledge, "parroting" ratio against the prompt, absurdity patterns, stop-word filtering.
5. **Event Gallery**: grid of talks and showcases with a lightbox for images and video.
6. **Streak Arena**: streak **ladder visualizer**, a **Streak Simulator** (status display, activity log feed), and a **Viral LinkedIn Portfolio Builder** (milestone + win input, generated post preview, copy to clipboard).
7. **Circle Matches ("matchmaker")**: 3-step quiz (current profile, top upskilling priority, weekly commitment) producing curated initiative recommendations, plus a **live peers directory** (co-ed peer cards).
8. **Announcements**: dated posts (fluency chapter slots, city meetup, 5,000 members milestone).
9. **National Core Committee**: tenure tabs, an **orbital 3D stage** view and a plain grid view, member cards, empty state, and a **committee benefits page**.
10. **Startup Launch**: check-in guidelines and a co-founder matching portal.
11. **Mind Nutrients**: invite-only weekly micro-sharing network, apply flow.
12. **Impact & Brand**: national impact showcase modal (scroll body, editable content).
13. **Centralized portal**: about 10 application forms (Google Forms) and WhatsApp group links, rendered from data.

## 3. Team portal (observed, behind login)

- **Login**: email + passcode modal; hash-based access check; separate admin mode.
- **Leaderboard**: appreciation points, ranks, search, "my rank" badge, public logs.
- **Tasks**: admin-created tasks with points; members **claim** them; admin awards points to claims.
- **Peer ratings**: 1 to 5 stars with project name and description; list of ratings given.
- **Activity / claims**, **demerits** and **warnings** (with an "Accountability Standing & Proportionality Policy" modal), **personal logs**.
- **Teammate invitations** banner (accept or decline).
- **Career Vault** (unlocks by points or tenure): official executive offer letter (request flow with email), certificate of tenure completion, letter of recommendation, alumni guild, board share and community fund, "many more privileges".
- **Admin Master Console** tabs: points, committee roster (by tenure, photos, traits, passwords, reorder), tasks and claims, ratings feed, events, vault settings (lock mode, minimum points, exempt past members), passwords, export (copy JSON), cloud sync status.

## 4. Data model (inferred from the `appTeamData` object)

`tenures[]`, `leaderboard[]`, `committeeMembers[]`, `competitions[]`, `peerRatings[]`, `demerits[]`, `warnings[]`, `offerLetterRequests[]`, `appreciations[]`, `appreciationTasks[]`, `impactContent{}`, `vaultContent{}`, plus `events`.

## 5. Coverage check: what the reimagined build must contain

| Original feature | Status in our build |
|---|---|
| Events carousel, all events, registration | Done (`/events`), carousel to add |
| Hero hologram + stats | Done as 3D globe hero |
| Speak Booth + scorecard + certificate | **Missing**: AI Speaking Coach (in progress, paused for this analysis) |
| Gallery with lightbox | **Missing** |
| Streak ladder + simulator | Streak + XP + check-in done; **ladder visual and simulator missing** |
| LinkedIn portfolio builder | **Missing** (AI-assisted) |
| Matchmaker quiz + live peers | Circle matchmaker done; **quiz flow and peers directory missing** |
| Announcements | Seeded, shown on home; **dedicated feed missing** |
| Committee directory (tenures, orbital view) | **Missing** |
| Startup launch + co-founder matching | **Missing** |
| Mind Nutrients apply flow | **Missing** |
| Impact showcase | Done (`/impact`) |
| Application forms (10 Google Forms) | Chapter + partner forms done; **unified application hub missing** |
| Team portal: leaderboard, tasks, ratings, demerits, logs | **Missing** (only member XP/ranks) |
| Career Vault (offer letter, certificate, LOR) | **Missing** |
| Admin Master Console depth | Partial: events, attendance, chapters, announcements, leads |
| Themes | Dark/light done |
| Certificates + verification | Done and **new** (`/verify`) |

## 6. Limitations

- Static analysis of shipped code only. Server behaviour behind `/api/*` and Firestore rules were not observed.
- The Immersion page and long data arrays (default committee, competitions, vault content) were inventoried by structure, not read line by line.
- Anything about how the real team portal protects its data is unknown and was not tested.
