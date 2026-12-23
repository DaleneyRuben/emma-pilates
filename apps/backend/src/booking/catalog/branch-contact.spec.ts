import { branchContactInput } from './branch-contact';

const parse = (value: unknown) => branchContactInput.safeParse(value);

describe('branchContactInput', () => {
  it('normalizes a WhatsApp number typed with spaces and drops a blank label', () => {
    expect(
      parse({
        mapsUrl: ' https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7?g_st=ic ',
        whatsappNumbers: [
          { phone: '+591 690-41516', label: '  ' },
          { phone: '+59170000001', label: ' Recepción ' },
        ],
      }),
    ).toEqual({
      success: true,
      data: {
        mapsUrl: 'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7?g_st=ic',
        whatsappNumbers: [
          { phone: '+59169041516', label: null },
          { phone: '+59170000001', label: 'Recepción' },
        ],
      },
    });
  });

  it('treats a blank Maps link as none and leaves omitted fields unchanged', () => {
    expect(parse({ mapsUrl: '' })).toEqual({
      success: true,
      data: { mapsUrl: null },
    });
    expect(parse({})).toEqual({ success: true, data: {} });
  });

  it.each([
    'https://g.page/r/CdEfGh123/review',
    'https://search.google.com/local/writereview?placeid=ChIJ123',
    'https://www.google.com/maps/place/Emma',
    'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7',
    'https://share.google/abc123',
  ])('accepts the review link %s', (reviewUrl) => {
    expect(parse({ reviewUrl: ` ${reviewUrl} ` })).toEqual({
      success: true,
      data: { reviewUrl },
    });
  });

  it('treats a blank review link as none', () => {
    expect(parse({ reviewUrl: ' ' })).toEqual({
      success: true,
      data: { reviewUrl: null },
    });
  });

  it.each([
    'http://g.page/r/CdEfGh123/review',
    'https://www.facebook.com/emma/reviews',
    'https://google.com.example.com/review',
    'https://g.page.example.com/r/1/review',
    'https://g.page@example.com/r/1/review',
    'https://user:pass@g.page/r/1/review',
    'https://notgoogle.com/review',
    'https://sites.google.com/view/anyone',
    'https://',
    'HTTPS://g.page/r/CdEfGh123/review',
    'https:g.page/r/CdEfGh123/review',
    'g.page/r/CdEfGh123/review',
    `https://g.page/r/${'x'.repeat(500)}/review`,
  ])('rejects the review link %s', (reviewUrl) => {
    expect(parse({ reviewUrl }).success).toBe(false);
  });

  it.each([
    ['an http Maps link', { mapsUrl: 'http://maps.example.com' }],
    [
      'a number without a country code',
      { whatsappNumbers: [{ phone: '69041516' }] },
    ],
    [
      'a label over 40 characters',
      { whatsappNumbers: [{ phone: '+59169041516', label: 'x'.repeat(41) }] },
    ],
    [
      'six numbers',
      {
        whatsappNumbers: Array.from({ length: 6 }, (_, index) => ({
          phone: `+5917000000${index}`,
        })),
      },
    ],
    [
      'the same number twice',
      {
        whatsappNumbers: [
          { phone: '+59169041516' },
          { phone: '+591 69041516' },
        ],
      },
    ],
  ])('rejects %s', (_case, value) => {
    expect(parse(value).success).toBe(false);
  });
});
