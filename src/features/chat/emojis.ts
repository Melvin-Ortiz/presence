// Emoji panel above the composer: sections like a phone keyboard, plus the ones I use most.
// Recents and the chosen skin tones are per phone (localStorage, expo-sqlite), like chat
// backgrounds. Pure rules here, unit-tested in emojis.test.ts.
// emoji-data.json holds Spanish names (for search) and the five skin tones of each emoji that
// has them, taken from emojibase-data (MIT, Unicode CLDR) for the emojis of this catalog only.
import emojiData from './emoji-data.json';

export type EmojiSection = { id: string; title: string; icon: string; emojis: readonly string[] };

const split = (s: string) => s.trim().split(/\s+/);

export const EMOJI_SECTIONS: readonly EmojiSection[] = [
  {
    id: 'faces',
    title: 'Caras',
    icon: '😀',
    emojis: split(`
      😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 😋 😛 😜 🤪 😝
      🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🥵
      🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱
      😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 💩 🤡 👻 👽 🤖
    `),
  },
  {
    id: 'gestures',
    title: 'Gestos',
    icon: '👍',
    emojis: split(`
      👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏
      🙌 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 👀 👁️ 👅 👄 🧠 🫶 🙋 🙆 🙅 🤷 🤦 🙇 💁 🏃 🚶 💃 🕺
    `),
  },
  {
    id: 'hearts',
    title: 'Corazones',
    icon: '❤️',
    emojis: split(`
      ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ♥️ 💋 💌 💐 🌹 🥀
    `),
  },
  {
    id: 'animals',
    title: 'Animales',
    icon: '🐶',
    emojis: split(`
      🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🦆 🦅 🦉
      🐺 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🦎 🐙 🦑 🦀 🐠 🐟 🐬 🐳 🦈 🐊 🐘 🦒 🐕 🐈 🌵 🌲
      🌳 🌴 🌱 🌿 🍀 🍁 🍂 🌷 🌸 🌼 🌻 🌞 🌝 🌚 🌙 ⭐ 🌟 ✨ ⚡ 🔥 🌈 ☀️ ⛅ ☁️ 🌧️
      ⛈️ ❄️ ☃️ 💧 🌊
    `),
  },
  {
    id: 'food',
    title: 'Comida',
    icon: '🍔',
    emojis: split(`
      🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🌽 🥕 🥔 🍞 🧀 🥚 🍳 🥓
      🍗 🍖 🌭 🍔 🍟 🍕 🌮 🌯 🥗 🍝 🍜 🍲 🍣 🍱 🍚 🍦 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍿
      ☕ 🍵 🧃 🥤 🍺 🍻 🥂 🍷 🍹 🍾
    `),
  },
  {
    id: 'activities',
    title: 'Actividades',
    icon: '⚽',
    emojis: split(`
      ⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🥋 ⛳ 🎣 🏊 🚴 🏋️ 🧘 🏆 🥇 🥈 🥉 🏅 🎖️ 🎫
      🎟️ 🎪 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎲 🎯 🎳 🎮 🧩 🎉 🎊 🎈 🎁 🎀 🎄
    `),
  },
  {
    id: 'travel',
    title: 'Viajes',
    icon: '🚗',
    emojis: split(`
      🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🛵 🏍️ 🚲 🛴 🚨 🚦 🚥 ⛽ 🚏 🗺️ 📍
      🚆 🚇 🚊 🚉 ✈️ 🛫 🛬 🚀 🚁 ⛵ 🚤 🛳️ ⚓ 🏠 🏡 🏢 🏬 🏥 🏦 🏨 🏫 ⛪ 🏰 🗽 🗼
      ⛲ 🏖️ 🏝️ 🏜️ 🏔️ ⛰️ 🏕️ 🌋 🌅 🌄 🌃 🌉 🎡 🎢
    `),
  },
  {
    id: 'objects',
    title: 'Objetos',
    icon: '💡',
    emojis: split(`
      ⌚ 📱 💻 ⌨️ 🖥️ 🖨️ 🖱️ 📷 📸 📹 🎥 📞 ☎️ 📺 📻 ⏰ ⏳ 🔋 🔌 💡 🔦 🕯️ 💸 💵 💳
      💎 🔧 🔨 🛠️ 🔑 🗝️ 🚪 🛏️ 🛋️ 🚿 🛁 🧴 🧹 🧺 🛒 🎒 👓 🕶️ 👕 👖 👗 👟 👠 🧢 ☂️
      ✏️ 📝 📚 📖 📌 📎 ✂️ 📅 📆 📦 ✉️ 📩 🔒 🔓 💊 💉 🩹
    `),
  },
  {
    id: 'symbols',
    title: 'Símbolos',
    icon: '✅',
    emojis: split(`
      ✅ ☑️ ✔️ ❌ ❎ ➕ ➖ ➗ ✖️ ❓ ❔ ❗ ❕ ‼️ ⁉️ 💯 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤
      🔺 🔻 🔸 🔹 ⬆️ ⬇️ ⬅️ ➡️ ↩️ ↪️ 🔄 🔁 ▶️ ⏸️ ⏹️ ⏺️ ⏭️ ⏮️ 🔊 🔇 🔔 🔕 💤 💬 💭
      🆗 🆕 🆒 🆘 ⚠️ 🚫 ⛔ ♻️ ✳️ ❇️ 🔆 ℹ️ 🆙 🔝 🔜
    `),
  },
];

export const RECENT_MAX = 24;
const KEY = 'presence.emoji-recent.v1';

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

function storage(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

const DATA = emojiData as { names: Record<string, string>; tones: Record<string, string[]> };

/** The five skin tones (light to dark) of an emoji that has them, or null. */
export function tonesOf(emoji: string): readonly string[] | null {
  return DATA.tones[emoji] ?? null;
}

const BASE_OF = new Map<string, string>(
  Object.entries(DATA.tones).flatMap(([base, variants]) => variants.map((v) => [v, base])),
);

/** The catalog emoji behind a skin-tone variant (or the emoji itself). */
export function baseOf(emoji: string): string {
  return BASE_OF.get(emoji) ?? emoji;
}

const KNOWN = new Set([...EMOJI_SECTIONS.flatMap((s) => s.emojis), ...BASE_OF.keys()]);
const CATALOG = [...new Set(EMOJI_SECTIONS.flatMap((s) => s.emojis))];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Emojis whose Spanish name or tags start with every word typed ("cora roj" finds ❤️), in
 * catalog order. Typing an emoji finds it too.
 */
export function searchEmojis(query: string, limit = 64): string[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const out: string[] = [];
  for (const e of CATALOG) {
    const names = (DATA.names[e] ?? '').split(' ');
    const hit = words.every((w) => e === w || names.some((n) => n.startsWith(w)));
    if (hit) out.push(e);
    if (out.length >= limit) break;
  }
  return out;
}

const TONE_KEY = 'presence.emoji-tone.v1';

/** The skin tone chosen for each emoji (base → variant), as WhatsApp remembers it. */
export function loadTones(s: KeyValue | null = storage()): Record<string, string> {
  try {
    const raw = JSON.parse(s?.getItem(TONE_KEY) ?? '{}') as unknown;
    if (!raw || typeof raw !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [base, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === 'string' && (v === base || tonesOf(base)?.includes(v))) out[base] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveTones(tones: Record<string, string>, s: KeyValue | null = storage()) {
  try {
    s?.setItem(TONE_KEY, JSON.stringify(tones));
  } catch {
    // A full or unavailable store only forgets the tones.
  }
}

/** What the grid shows for a catalog emoji: the tone chosen for it, or the emoji itself. */
export function withTone(emoji: string, tones: Record<string, string>): string {
  return tones[emoji] ?? emoji;
}

/** Most recent first, no repeats, capped. */
export function pushRecent(recent: readonly string[], emoji: string): string[] {
  return [emoji, ...recent.filter((e) => e !== emoji)].slice(0, RECENT_MAX);
}

/** Stored recents, keeping only emojis from the catalog (anything else is dropped). */
export function loadRecent(s: KeyValue | null = storage()): string[] {
  try {
    const raw = JSON.parse(s?.getItem(KEY) ?? '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((e): e is string => typeof e === 'string' && KNOWN.has(e))
      .slice(0, RECENT_MAX);
  } catch {
    return [];
  }
}

export function saveRecent(recent: readonly string[], s: KeyValue | null = storage()) {
  try {
    s?.setItem(KEY, JSON.stringify(recent.slice(0, RECENT_MAX)));
  } catch {
    // A full or unavailable store only loses the recents.
  }
}
