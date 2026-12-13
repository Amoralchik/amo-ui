/** Sample data for the chart examples: a made-up Discord server, deterministic (no Math.random). */
const wave = (i: number, base: number, amp: number, seed: number) =>
  Math.round(base + amp * Math.sin(i / 2.3 + seed) + (amp / 3) * Math.sin(i * 1.7 + seed * 3));

const DAYS = ["Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10", "Dec 11", "Dec 12", "Dec 13", "Dec 14"];

export const daily = DAYS.map((day, i) => ({
  day,
  messages: wave(i, 1180 + i * 22, 260, 1),
  voice: wave(i, 640, 180, 2.4),
  joins: Math.max(2, wave(i, 14, 8, 0.6)),
}));

/** A member total with the joins and leaves behind it. Leaves are negative, so they go below zero. */
export const growth = daily.reduce<{ day: string; total: number; joins: number; leaves: number }[]>((days, { day, joins }, i) => {
  const leaves = -Math.max(1, wave(i, 8, 5, 2));
  return [...days, { day, joins, leaves, total: (days.at(-1)?.total ?? 12480) + joins + leaves }];
}, []);

/** Time spent in voice per day, in minutes. */
export const voiceTime = DAYS.map((day, i) => ({ day, minutes: wave(i, 900, 380, 1.4) }));

const TRACKS = ["Messages", "Voice", "Reactions", "Threads", "Invites", "Boosts", "Events", "Uploads"];
export const tracks = TRACKS.map((label) => ({ key: label.toLowerCase(), label }));
export const activity = DAYS.map((day, i) => ({
  day,
  ...Object.fromEntries(tracks.map(({ key }, t) => [key, Math.max(0, wave(i, 900 - t * 95, 160 - t * 12, t * 1.3))])),
}));

export const weekly = ["W44", "W45", "W46", "W47", "W48", "W49", "W50"].map((week, i) => ({
  week,
  text: wave(i, 7200, 1200, 0.3),
  voice: wave(i, 4100, 900, 1.9),
  stage: wave(i, 900, 300, 3.1),
}));

export const hours = Array.from({ length: 24 }, (_, h) => ({
  label: String(h).padStart(2, "0"),
  value: Math.max(4, Math.round(40 + 160 * Math.exp(-((h - 21) ** 2) / 18) + 70 * Math.exp(-((h - 13) ** 2) / 10))),
}));

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
export const heat = WEEKDAYS.map((_, d) =>
  HOURS.map((__, h) => {
    const evening = Math.exp(-((h - (d >= 5 ? 20 : 21)) ** 2) / (d >= 5 ? 22 : 10));
    const lunch = d < 5 ? 0.5 * Math.exp(-((h - 13) ** 2) / 4) : 0;
    const night = h < 6 ? (d >= 5 ? 0.25 : 0.05) : 0;
    return Math.round(120 * (evening + lunch + night) * (d >= 5 ? 1.25 : 1));
  }),
);

export const channels = [
  { label: "#general", value: 4820 },
  { label: "#memes", value: 3110 },
  { label: "#art", value: 1940 },
  { label: "#music", value: 1205 },
  { label: "#dev-log", value: 640 },
  { label: "#support", value: 212 },
];
