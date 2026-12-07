// Speaking coach: topics, built-in scoring, shared types. Pure and runs on server and client.

export interface CoachScores {
  fluency: number; // 0-100
  relevance: number; // 0-100
  wpm: number;
  fillers: number;
}
export interface CoachFeedback {
  source: "ai" | "built-in";
  scores: CoachScores;
  strengths: string[];
  improvements: string[];
  nextStep: string;
}

export const TOPICS = [
  "Is failing early the fastest way to learn?",
  "Should every college student run one small project before graduating?",
  "Describe a time you spoke up when it was uncomfortable.",
  "Is a degree still the best proof of skill?",
  "What makes a leader someone people actually follow?",
  "Social media: connecting India's youth or distracting them?",
  "Convince us that public speaking can be learned.",
  "What would you build if you had a free month and no fear?",
  "Is it better to be a specialist or a generalist early in your career?",
  "Talk about a person who changed how you think.",
  "Should colleges teach emotional wellbeing as a subject?",
  "Remote work or office: where do young professionals grow faster?",
  "Sell us your favourite book in thirty seconds.",
  "Is competition healthy for friendships?",
  "What small habit changed your life?",
  "Should startups be taught in schools?",
  "If you could change one rule in your college, what would it be and why?",
  "Describe your perfect Sunday in thirty seconds.",
  "Is it okay to quit something you started?",
  "Explain a thing you know well to a ten year old.",
  "Should every student learn to cook, code and budget?",
  "What is the best advice you ignored?",
  "Does failing in public make you braver or more afraid?",
  "Pitch an app that would help students in your city.",
  "Which matters more: talent or consistency?",
  "Tell us about a small win you are proud of.",
  "Should exams be replaced by projects?",
  "What does a good friend do that a great friend doesn't?",
  "Is it better to speak first or listen first?",
  "Describe the last time you changed your mind.",
  "Should India's cities ban private cars from city centres?",
  "What is one skill every young person should learn before 25?",
  "Make us laugh with a story about a mistake you made.",
  "Is social media making us lonelier?",
  "What would you tell your first-year self?",
  "Should students be paid for internships?",
  "If you ran a festival for your campus, what would it celebrate?",
  "Is AI a tool, a teacher or a threat for students?",
  "Talk about a place that feels like home to you.",
  "Is it ever right to break a promise?",
  "Defend an unpopular opinion you hold.",
  "What makes a speech memorable?",
  "Would you rather be famous or respected?",
  "Describe a moment you felt truly confident.",
  "Should every college have a mandatory day of silence?",
  "What does success look like at 30 for you?",
  "Convince us to try your favourite hobby.",
  "Is hustle culture helping or hurting young people?",
  "Who deserves more credit in society than they get?",
  "What would you do with one extra hour every day?",
  "Is it better to be early and imperfect or late and polished?",
  "Teach us one thing in thirty seconds.",
];

export const pickTopic = (seed: number): string => TOPICS[Math.abs(Math.floor(seed)) % TOPICS.length];

const FILLERS = ["um", "uh", "erm", "like", "basically", "actually", "literally", "you know", "i mean", "kind of", "sort of", "right"];
const STOP = new Set("the a an and or but of to in on for with is are was were be been it this that these those i you he she we they my your our their at as by from so if then than not no do does did have has had will would can could should about into over just very really".split(" "));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9'\s]/g, " ").split(/\s+/).filter(Boolean);
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));

export function countFillers(text: string): number {
  const t = ` ${words(text).join(" ")} `;
  return FILLERS.reduce((n, f) => n + (t.match(new RegExp(` ${f} `, "g"))?.length ?? 0), 0);
}

/** Deterministic scoring. Honest limits: it measures delivery signals, not truth or quality of ideas. */
export function scoreSpeech(topic: string, transcript: string, seconds: number): CoachFeedback {
  const w = words(transcript);
  const wc = w.length;
  const mins = Math.max(seconds, 1) / 60;
  const wpm = Math.round(wc / mins);
  const fillers = countFillers(transcript);
  const topicWords = words(topic).filter((x) => x.length > 2 && !STOP.has(x));
  const content = w.filter((x) => x.length > 2 && !STOP.has(x));
  const unique = new Set(content).size;
  const parrot = wc ? w.filter((x) => topicWords.includes(x)).length / wc : 0;
  const topicHit = topicWords.length ? topicWords.filter((x) => w.includes(x)).length / topicWords.length : 0;

  const empty = wc < 8;
  const pace = wpm < 90 ? 60 - (90 - wpm) * 0.4 : wpm > 190 ? 80 - (wpm - 190) * 0.5 : 90;
  const fillerRate = wc ? fillers / wc : 0;
  const fluency = empty ? 0 : clamp(pace - fillerRate * 220 + Math.min(10, unique / 6));
  const variety = content.length ? unique / content.length : 0;
  const relevance = empty ? 0 : clamp(35 + topicHit * 30 + variety * 35 - Math.max(0, parrot - 0.2) * 120);

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (empty) improvements.push("We could not hear enough to score. Try speaking for the full thirty seconds, or type your answer.");
  else {
    if (wpm >= 110 && wpm <= 170) strengths.push(`Your pace of ${wpm} words per minute is natural and easy to follow.`);
    else if (wpm < 110) improvements.push(`Your pace was ${wpm} words per minute. Aim for 120 to 160 by trimming pauses between ideas.`);
    else improvements.push(`Your pace was ${wpm} words per minute, which is fast. Slow down at the end of each point.`);
    if (fillers <= 2) strengths.push("Very few filler words, so your points land cleanly.");
    else improvements.push(`You used ${fillers} filler words. Replace each one with a silent beat.`);
    if (topicHit >= 0.5) strengths.push("You stayed on the topic from start to finish.");
    else improvements.push("Name the topic in your first sentence so listeners know where you are heading.");
    if (parrot > 0.25) improvements.push("You repeated the prompt a lot. Add your own example instead.");
    if (variety > 0.7) strengths.push("Good variety of vocabulary and ideas.");
    if (!strengths.length) strengths.push("You attempted it. That is the hardest part.");
  }
  return {
    source: "built-in",
    scores: { fluency, relevance, wpm, fillers },
    strengths,
    improvements,
    nextStep: empty ? "Run it again and start with one clear sentence." : "Do it again and open with a story or example, then state your point in one line.",
  };
}

export const certificateFor = (name: string, scores: CoachScores): { title: string; level: string } => {
  const avg = (scores.fluency + scores.relevance) / 2;
  return { title: `${name} completed the 30 second Speak Booth`, level: avg >= 80 ? "Distinction" : avg >= 60 ? "Merit" : "Completed" };
};
