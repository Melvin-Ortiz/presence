// Emoji panel above the composer: sections like a phone keyboard, plus the ones I use most.
// Recents are per phone (localStorage, expo-sqlite), like chat backgrounds. Pure rules here,
// unit-tested in emojis.test.ts.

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

const KNOWN = new Set(EMOJI_SECTIONS.flatMap((s) => s.emojis));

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
