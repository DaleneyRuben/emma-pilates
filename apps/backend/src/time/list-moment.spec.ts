import { civilListDate, listMoment } from './list-moment';

describe('list moment', () => {
  it('writes a civil date the way every list does', () => {
    expect(civilListDate(new Date('2026-11-26T00:00:00.000Z'))).toBe(
      'jue 26 nov',
    );
  });

  it('writes a Session start in Bolivia with its time', () => {
    expect(listMoment(new Date('2026-11-26T22:00:00.000Z'))).toBe(
      'jue 26 nov, 18:00',
    );
  });

  it('takes the Bolivia day of a late class', () => {
    expect(listMoment(new Date('2026-11-27T02:30:00.000Z'))).toBe(
      'jue 26 nov, 22:30',
    );
  });
});
