/** Sample members for the data table examples: made up and deterministic. */
export interface Member {
  id: string;
  name: string;
  role: "Admin" | "Mod" | "Member";
  status: "online" | "idle" | "offline";
  level: number;
  messages: number;
  voiceMin: number;
  topChannel: string;
  joined: string;
}

const A = ["Moss", "Pixel", "Cobalt", "Echo", "Juniper", "Static", "Velvet", "Orbit"];
const B = ["fox", "wave", "byte", "moth", "lynx", "drift"];
const CHANNELS = ["general", "memes", "art", "music", "dev-log", "support"];

export const members: Member[] = A.flatMap((a, i) => B.map((b, j): Member => {
  const n = i * B.length + j;
  const k = (n * 37 + 11) % 48; // a fixed shuffle
  return {
    id: String(7100 + n * 13),
    name: `${a}${b}`,
    role: k < 2 ? "Admin" : k < 7 ? "Mod" : "Member",
    status: k % 3 === 0 ? "online" : k % 3 === 1 ? "offline" : "idle",
    level: 1 + ((k * 7) % 42),
    messages: 40 + ((k * 613) % 9200),
    voiceMin: (k * 271) % 4100,
    topChannel: CHANNELS[k % CHANNELS.length]!,
    joined: `202${4 + (k % 3)}-${String(1 + (k % 12)).padStart(2, "0")}-${String(1 + ((k * 5) % 28)).padStart(2, "0")}`,
  };
}));
