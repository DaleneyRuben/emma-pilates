import { AdministrationError } from '../administration/administration-errors';
import { parseContact } from './client-contacts';

const codeOf = (work: () => unknown): string => {
  try {
    work();
    return 'returned';
  } catch (error) {
    return error instanceof AdministrationError ? error.code : String(error);
  }
};

// Staff usability 4.2 (owner, 2026-12-09): «Anotar» logs the result of a
// WhatsApp or a call by hand, with an optional note.
describe('client contact input', () => {
  it('takes one of the five results and a trimmed note', () => {
    expect(
      parseContact({ outcome: 'will_renew', note: '  Pasa el lunes ' }),
    ).toEqual({
      outcome: 'will_renew',
      note: 'Pasa el lunes',
      contactAlertId: null,
    });
    expect(parseContact({ outcome: 'no_answer', note: '   ' })).toMatchObject({
      note: null,
    });
  });

  it('refuses another result, a long note, or a bad alert', () => {
    expect(codeOf(() => parseContact({ outcome: 'maybe' }))).toBe(
      'contact_invalid',
    );
    expect(
      codeOf(() =>
        parseContact({ outcome: 'responded', note: 'x'.repeat(501) }),
      ),
    ).toBe('contact_invalid');
    expect(
      codeOf(() =>
        parseContact({ outcome: 'responded', contactAlertId: 'nope' }),
      ),
    ).toBe('contact_invalid');
  });
});
