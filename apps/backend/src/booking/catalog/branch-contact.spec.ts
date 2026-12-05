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
