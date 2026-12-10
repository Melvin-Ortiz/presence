// Copyright © 2026 Quisoft One. Todos los derechos reservados.
import { REQUIRED_DOCUMENTS, type LegalDocument } from '@/legal/documents';

export type Acceptance = { document: string; version: string; accepted_at: string };

/** Versions sent with the sign-up form: every required document, at its current version. */
export function signupAcceptances(): Record<string, string> {
  return Object.fromEntries(REQUIRED_DOCUMENTS.map((d) => [d.slug, d.version]));
}

/** Required documents whose current version the person has not accepted yet. */
export function missingAcceptances(
  accepted: Pick<Acceptance, 'document' | 'version'>[],
  required: readonly LegalDocument[] = REQUIRED_DOCUMENTS,
): LegalDocument[] {
  const have = new Set(accepted.map((a) => `${a.document}@${a.version}`));
  return required.filter((d) => !have.has(`${d.slug}@${d.version}`));
}
