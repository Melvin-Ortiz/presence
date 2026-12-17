import { foldText } from '@/features/chat/model';
import { SITE_URL } from '@/lib/site';

import { ARTICLES, HELP_TOPICS, type Article, type HelpTopic } from './articles';

export { HELP_TOPICS, type HelpTopic };

export type Faq = Article;

/** Public help center (site/ayuda): each article has an anchor with its slug. */
export const HELP_URL = `${SITE_URL}ayuda/`;

/** The articles with the battery saver sentence of this phone filled in. */
export function buildFaqs(saver: string): Faq[] {
  const sentence = `${saver.charAt(0).toLowerCase()}${saver.slice(1)}`;
  return ARTICLES.map((a) =>
    a.a.includes('{saver}') ? { ...a, a: a.a.replace('{saver}', sentence) } : a,
  );
}

/** Accent- and case-insensitive search over questions, answers and steps. */
export function searchFaqs(
  faqs: Faq[],
  query: string,
  topic: HelpTopic | null,
  platform: 'ios' | 'android' | string,
): Faq[] {
  const words = foldText(query.trim()).split(/\s+/).filter(Boolean);
  return faqs.filter((f) => {
    if (f.platform && f.platform !== platform) return false;
    if (topic && f.topic !== topic) return false;
    if (!words.length) return true;
    const hay = foldText(`${f.q} ${f.a} ${(f.steps ?? []).join(' ')}`);
    return words.every((w) => hay.includes(w));
  });
}
