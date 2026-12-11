import {
  ALL_DOCUMENTS_FILE,
  COPYRIGHT,
  LEGAL_DOCUMENTS,
  LEGAL_EMAIL,
  REQUIRED_DOCUMENTS,
  allDocumentsMarkdown,
  documentBody,
  documentFileName,
  documentMarkdown,
  legalDocument,
  pendingPlaceholders,
} from './documents';
import { blockText, parseInline, parseMarkdown } from './markdown';

describe('legal documents', () => {
  it('has the nine documents with unique slugs', () => {
    expect(LEGAL_DOCUMENTS.map((d) => d.slug)).toEqual([
      'terminos',
      'privacidad',
      'almacenamiento',
      'uso-aceptable',
      'normas',
      'propiedad-intelectual',
      'permisos',
      'eliminacion',
      'menores',
    ]);
  });

  it('requires accepting the terms and the privacy policy only', () => {
    expect(REQUIRED_DOCUMENTS.map((d) => d.slug)).toEqual(['terminos', 'privacidad']);
  });

  it('versions every document', () => {
    for (const d of LEGAL_DOCUMENTS) expect(d.version).toMatch(/^\d+\.\d+$/);
  });

  it('names Quisoft One and the legal email, never a person', () => {
    for (const d of LEGAL_DOCUMENTS) {
      const md = documentMarkdown(d);
      expect(md).toContain('Quisoft One');
      expect(md).toContain(COPYRIGHT);
      expect(md).not.toMatch(/ortiz|cysero|melvin/i);
    }
    expect(documentBody(legalDocument('privacidad')!)).toContain(LEGAL_EMAIL);
  });

  it('fills in every value and leaves no placeholder behind', () => {
    const terms = documentBody(legalDocument('terminos')!);
    expect(terms).toContain('13 años');
    expect(terms).toContain('República Dominicana');
    expect(documentBody(legalDocument('eliminacion')!)).toContain('más de 2 años');
    for (const d of LEGAL_DOCUMENTS) {
      expect(pendingPlaceholders(documentMarkdown(d))).toEqual([]);
    }
    expect(pendingPlaceholders(allDocumentsMarkdown())).toEqual([]);
    expect(documentMarkdown(legalDocument('terminos')!)).toContain(
      'Vigente desde el 10 de diciembre de 2026, por tiempo indefinido.',
    );
  });

  it('includes the protective clauses in the terms', () => {
    const terms = documentBody(legalDocument('terminos')!);
    for (const clause of [
      'tal cual',
      'Limitación de responsabilidad',
      'Indemnización',
      'Suspensión',
      'Cambios en estos Términos',
      'Ley aplicable',
    ]) {
      expect(terms).toContain(clause);
    }
  });

  it('says where the data lives and that Vercel is not used', () => {
    const privacy = documentBody(legalDocument('privacidad')!);
    expect(privacy).toContain('Supabase');
    expect(privacy).toContain('Estados Unidos');
    expect(privacy).toContain('no usa Vercel');
    expect(privacy).toContain('7 días');
  });

  it('builds download files', () => {
    expect(documentFileName(legalDocument('terminos')!)).toBe('presence-terminos-v1.1.md');
    expect(ALL_DOCUMENTS_FILE).toMatch(/\.md$/);
    const all = allDocumentsMarkdown();
    for (const d of LEGAL_DOCUMENTS) expect(all).toContain(`# ${d.title}`);
  });

  it('returns undefined for unknown slugs', () => {
    expect(legalDocument('nada')).toBeUndefined();
  });

  it('parses into headings, paragraphs and bullets only', () => {
    for (const d of LEGAL_DOCUMENTS) {
      const blocks = parseMarkdown(documentBody(d));
      expect(blocks[0]).toMatchObject({ type: 'h2' });
      for (const b of blocks) {
        expect(blockText(b)).not.toMatch(/^\s*[#|]/);
        expect(blockText(b)).not.toContain('**');
      }
    }
  });
});

describe('legal markdown', () => {
  it('splits bold and placeholders', () => {
    expect(parseInline('Hola **Quisoft One** en {DIRECCIÓN}.')).toEqual([
      { text: 'Hola ' },
      { text: 'Quisoft One', bold: true },
      { text: ' en ' },
      { text: '{DIRECCIÓN}', placeholder: true },
      { text: '.' },
    ]);
  });

  it('marks a placeholder inside bold', () => {
    expect(parseInline('**{PAÍS/JURISDICCIÓN}**')).toEqual([
      { text: '{PAÍS/JURISDICCIÓN}', bold: true, placeholder: true },
    ]);
  });

  it('joins paragraph lines and separates blocks', () => {
    const blocks = parseMarkdown('## Uno\n\nlinea a\nlinea b\n\n- punto\n---\n### Dos');
    expect(blocks.map((b) => b.type)).toEqual(['h2', 'p', 'li', 'hr', 'h3']);
    expect(blockText(blocks[1])).toBe('linea a linea b');
  });
});
