import { ARTICLES } from './articles';
import { buildFaqs, HELP_TOPICS, searchFaqs } from './faqs';

const faqs = buildFaqs('Cada 2 min bajo 15 %.');

describe('help center', () => {
  it('has at least 25 articles and covers every topic', () => {
    expect(ARTICLES.length).toBeGreaterThanOrEqual(25);
    for (const topic of HELP_TOPICS) {
      expect(faqs.some((f) => f.topic === topic.id)).toBe(true);
    }
  });

  it('gives every article a unique, URL-safe slug', () => {
    const slugs = ARTICLES.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('keeps questions short enough for one line', () => {
    for (const a of ARTICLES) expect(a.q.length).toBeLessThanOrEqual(40);
  });

  it('searches questions, answers and steps ignoring accents and case', () => {
    const hits = searchFaqs(faqs, 'CODIGO', null, 'android');
    expect(hits.map((f) => f.q)).toContain('El código no funciona');
    expect(searchFaqs(faqs, 'bateria 15', null, 'android')).toHaveLength(1);
    expect(searchFaqs(faqs, 'xiaomi', null, 'android').map((f) => f.slug)).toEqual([
      'android-cierra-presence',
    ]);
  });

  it('filters by topic and platform', () => {
    expect(searchFaqs(faqs, '', 'chats', 'android').every((f) => f.topic === 'chats')).toBe(true);
    expect(searchFaqs(faqs, 'sideloadly', null, 'android')).toHaveLength(0);
    expect(searchFaqs(faqs, 'sideloadly', null, 'ios')).toHaveLength(1);
    expect(searchFaqs(faqs, 'xiaomi', null, 'ios')).toHaveLength(0);
  });

  it('lowercases the battery sentence it embeds', () => {
    const battery = faqs.find((f) => f.slug === 'bateria');
    expect(battery?.a).toContain('ahorro de batería: cada 2 min bajo 15 %.');
    expect(faqs.some((f) => f.a.includes('{saver}'))).toBe(false);
  });

  it('only links to screens that exist', () => {
    const fs = jest.requireActual<typeof import('fs')>('fs');
    const path = jest.requireActual<typeof import('path')>('path');
    const root = path.join(__dirname, '../../app/(app)');
    for (const a of ARTICLES) {
      if (!a.action) continue;
      const route = a.action.href.replace(/^\//, '');
      const exists = [`${route}.tsx`, `${route}/index.tsx`].some((f) =>
        fs.existsSync(path.join(root, f)),
      );
      expect({ href: a.action.href, exists }).toEqual({ href: a.action.href, exists: true });
    }
  });
});
