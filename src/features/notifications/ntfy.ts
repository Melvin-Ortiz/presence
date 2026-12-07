// ntfy guide data (docs/06-distribucion.md). Free apps, no account needed.
export const NTFY_SERVER = 'https://ntfy.sh';

export const NTFY_APPS = {
  ios: { label: 'Instalar ntfy (App Store)', url: 'https://apps.apple.com/app/ntfy/id1625396347' },
  android: {
    label: 'Instalar ntfy (Google Play)',
    url: 'https://play.google.com/store/apps/details?id=io.heckel.ntfy',
  },
  fdroid: { label: 'Instalar ntfy (F-Droid)', url: 'https://f-droid.org/packages/io.heckel.ntfy/' },
} as const;

/** Publishes a test notification to the person's own topic, from their own phone. */
export async function sendTestNotification(topic: string): Promise<void> {
  const res = await fetch(NTFY_SERVER, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic,
      title: 'Presence',
      message: 'Prueba: los avisos de mensajes funcionan.',
      tags: ['white_check_mark'],
    }),
  });
  if (!res.ok) throw new Error(`ntfy ${res.status}`);
}
