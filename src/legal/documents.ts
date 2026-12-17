// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Legal documents shown at /legal (public, no session needed). Reviewed by a lawyer; every
// {LLAVE} in the texts is filled in from LEGAL_VALUES.
// Bump a document's `version` whenever its meaning changes; for `required` documents the app
// then asks everyone to accept the new version (src/features/legal).
import type { IconName } from '@/ui/components';

import almacenamiento from './content/almacenamiento';
import eliminacion from './content/eliminacion';
import menores from './content/menores';
import normas from './content/normas';
import permisos from './content/permisos';
import privacidad from './content/privacidad';
import propiedadIntelectual from './content/propiedad-intelectual';
import terminos from './content/terminos';
import usoAceptable from './content/uso-aceptable';

export const COMPANY = 'Quisoft One';
export const PRODUCT = 'Presence';
export const LEGAL_EMAIL = 'soporte@getpresenceapp.com';
export const COPYRIGHT_YEAR = 2026;
export const COPYRIGHT = `© ${COPYRIGHT_YEAR} ${COMPANY}. Todos los derechos reservados.`;
/** Effective date of the current versions. They have no end date: they apply until replaced. */
export const EFFECTIVE_DATE = '10 de diciembre de 2026';
export const EFFECTIVE_DATE_SHORT = '10 dic 2026';

/** Values substituted in every document. Quisoft One has no registered legal entity or tax ID
 * yet: once it does, add them to the owner line of terminos and privacidad and bump versions. */
export const LEGAL_VALUES: Record<string, string> = {
  EDAD_MÍNIMA: '13',
  DIRECCIÓN: 'República Dominicana',
  'PAÍS/JURISDICCIÓN': 'República Dominicana',
  PLAZO_INACTIVIDAD: '2 años',
};

export type LegalSlug =
  | 'terminos'
  | 'privacidad'
  | 'almacenamiento'
  | 'uso-aceptable'
  | 'normas'
  | 'propiedad-intelectual'
  | 'permisos'
  | 'eliminacion'
  | 'menores';

export type LegalDocument = {
  slug: LegalSlug;
  title: string;
  /** One line for the list. */
  summary: string;
  icon: IconName;
  version: string;
  /** Must be accepted to use the app (registration and re-acceptance). */
  required: boolean;
  /** When this version took effect, if later than EFFECTIVE_DATE: [long, short]. */
  effective?: readonly [string, string];
  body: string;
};

export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  {
    slug: 'terminos',
    title: 'Términos de Uso',
    summary: 'Las reglas del servicio.',
    icon: 'document-text-outline',
    version: '1.2',
    effective: ['16 de diciembre de 2026', '16 dic 2026'],
    required: true,
    body: terminos,
  },
  {
    slug: 'privacidad',
    title: 'Política de Privacidad',
    summary: 'Qué datos usamos y para qué.',
    icon: 'shield-checkmark-outline',
    version: '1.4',
    required: true,
    effective: ['16 de diciembre de 2026', '16 dic 2026'],
    body: privacidad,
  },
  {
    slug: 'almacenamiento',
    title: 'Almacenamiento local',
    summary: 'Lo que guarda tu teléfono.',
    icon: 'phone-portrait-outline',
    version: '1.2',
    effective: ['16 de diciembre de 2026', '16 dic 2026'],
    required: false,
    body: almacenamiento,
  },
  {
    slug: 'uso-aceptable',
    title: 'Uso Aceptable',
    summary: 'Lo que no se permite.',
    icon: 'hand-left-outline',
    version: '1.2',
    effective: ['16 de diciembre de 2026', '16 dic 2026'],
    required: false,
    body: usoAceptable,
  },
  {
    slug: 'normas',
    title: 'Normas de la comunidad',
    summary: 'Qué se permite y cómo reportar.',
    icon: 'people-circle-outline',
    version: '1.0',
    required: false,
    body: normas,
  },
  {
    slug: 'propiedad-intelectual',
    title: 'Propiedad Intelectual',
    summary: 'Derechos, marcas y licencias.',
    icon: 'ribbon-outline',
    version: '1.0',
    required: false,
    body: propiedadIntelectual,
  },
  {
    slug: 'permisos',
    title: 'Permisos del dispositivo',
    summary: 'Ubicación, fotos y micrófono.',
    icon: 'key-outline',
    version: '1.1',
    effective: ['16 de diciembre de 2026', '16 dic 2026'],
    required: false,
    body: permisos,
  },
  {
    slug: 'eliminacion',
    title: 'Eliminación de cuenta y datos',
    summary: 'Qué se borra y cómo.',
    icon: 'trash-outline',
    version: '1.1',
    effective: ['16 de diciembre de 2026', '16 dic 2026'],
    required: false,
    body: eliminacion,
  },
  {
    slug: 'menores',
    title: 'Aviso de Menores',
    summary: `Edad mínima: ${LEGAL_VALUES['EDAD_MÍNIMA']} años.`,
    icon: 'people-outline',
    version: '1.2',
    effective: ['16 de diciembre de 2026', '16 dic 2026'],
    required: false,
    body: menores,
  },
];

export const REQUIRED_DOCUMENTS = LEGAL_DOCUMENTS.filter((d) => d.required);

export function legalDocument(slug: string): LegalDocument | undefined {
  return LEGAL_DOCUMENTS.find((d) => d.slug === slug);
}

/** Body with the decided values filled in; pending placeholders stay visible. */
export function documentBody(doc: LegalDocument): string {
  return doc.body.trim().replace(/\{([^{}\n]+)\}/g, (m, key: string) => LEGAL_VALUES[key] ?? m);
}

/** Placeholders still to be filled in, e.g. "{RAZÓN_SOCIAL}". */
export function pendingPlaceholders(text: string): string[] {
  return [...new Set(text.match(/\{[^{}\n]+\}/g) ?? [])];
}

function header(doc: LegalDocument): string {
  return [
    `# ${doc.title}`,
    '',
    `${PRODUCT}™, un producto de ${COMPANY}™. Versión ${doc.version}. Vigente desde el ${effectiveDate(doc)[0]}, por tiempo indefinido.`,
  ].join('\n');
}

/** A full document as Markdown, ready to download. */
export function documentMarkdown(doc: LegalDocument): string {
  return `${header(doc)}\n\n${documentBody(doc)}\n\n---\n\n${COPYRIGHT}\n`;
}

/** Every document in one Markdown file. */
export function allDocumentsMarkdown(): string {
  const index = LEGAL_DOCUMENTS.map((d, i) => `${i + 1}. ${d.title} (versión ${d.version})`);
  const parts = LEGAL_DOCUMENTS.map((d) => `${header(d)}\n\n${documentBody(d)}`);
  return [
    `# Documentos legales de ${PRODUCT}`,
    '',
    `${PRODUCT}™ es un producto de ${COMPANY}™. Contacto: ${LEGAL_EMAIL}.`,
    '',
    ...index,
    '',
    parts.join('\n\n---\n\n'),
    '',
    '---',
    '',
    COPYRIGHT,
    '',
  ].join('\n');
}

export function documentFileName(doc: LegalDocument): string {
  return `presence-${doc.slug}-v${doc.version}.md`;
}
export const ALL_DOCUMENTS_FILE = 'presence-documentos-legales.md';

/** [long, short] effective date of a document's current version. */
export function effectiveDate(doc: LegalDocument): readonly [string, string] {
  return doc.effective ?? [EFFECTIVE_DATE, EFFECTIVE_DATE_SHORT];
}
