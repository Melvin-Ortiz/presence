import { buildFaqs, HELP_TOPICS, searchFaqs } from './faqs';

const faqs = buildFaqs('Cada 2 min bajo 15 %.');

describe('help center', () => {
  it('covers every topic', () => {
    for (const topic of HELP_TOPICS) {
      expect(faqs.some((f) => f.topic === topic.id)).toBe(true);
    }
  });

  it('searches questions and answers ignoring accents and case', () => {
    const hits = searchFaqs(faqs, 'CODIGO', null, 'android');
    expect(hits.map((f) => f.q)).toContain('El código no funciona');
    expect(searchFaqs(faqs, 'bateria 15', null, 'android')).toHaveLength(1);
  });

  it('filters by topic and platform', () => {
    expect(searchFaqs(faqs, '', 'chats', 'android').every((f) => f.topic === 'chats')).toBe(true);
    expect(searchFaqs(faqs, 'sidestore', null, 'android')).toHaveLength(0);
    expect(searchFaqs(faqs, 'sidestore', null, 'ios')).toHaveLength(1);
  });

  it('lowercases the battery sentence it embeds', () => {
    const battery = faqs.find((f) => f.q === '¿Gasta mucha batería?');
    expect(battery?.a).toContain('ahorro de batería: cada 2 min bajo 15 %.');
  });
});
