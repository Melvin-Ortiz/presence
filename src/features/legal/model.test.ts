import { LEGAL_DOCUMENTS, REQUIRED_DOCUMENTS } from '@/legal/documents';

import { missingAcceptances, signupAcceptances } from './model';

describe('legal acceptance model', () => {
  it('sends every required document at its current version at sign-up', () => {
    expect(signupAcceptances()).toEqual(
      Object.fromEntries(REQUIRED_DOCUMENTS.map((d) => [d.slug, d.version])),
    );
  });

  it('asks for everything required when nothing was accepted', () => {
    expect(missingAcceptances([])).toEqual(REQUIRED_DOCUMENTS);
  });

  it('asks nothing when the current versions were accepted', () => {
    const accepted = REQUIRED_DOCUMENTS.map((d) => ({ document: d.slug, version: d.version }));
    expect(missingAcceptances(accepted)).toEqual([]);
  });

  it('asks again when a document has a new version', () => {
    const terms = { ...LEGAL_DOCUMENTS[0], version: '2.0' };
    const privacy = LEGAL_DOCUMENTS[1];
    const accepted = [
      { document: 'terminos', version: '1.0' },
      { document: 'privacidad', version: privacy.version },
    ];
    expect(missingAcceptances(accepted, [terms, privacy])).toEqual([terms]);
  });
});
