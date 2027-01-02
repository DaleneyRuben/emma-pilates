import { inviteLinkDestination } from './invite-link-page';

const android =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const iphone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const desktop =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
const lucia = { code: 'LUCIA', holderFirstName: 'Lucía', freeClass: true };
const page = (destination: ReturnType<typeof inviteLinkDestination>) =>
  destination.kind === 'page' ? destination.html : '';

// Walkthrough n.º 13 (CW01, CW01b, CW01c): the link a Client shares.
describe('the invite link', () => {
  it('sends Android straight to Google Play with the code as the install referrer', () => {
    expect(
      inviteLinkDestination({ userAgent: android, invite: lucia }),
    ).toEqual({
      kind: 'redirect',
      location:
        'https://play.google.com/store/apps/details?id=com.emmapilates.client&referrer=invite_code%3DLUCIA',
    });
  });

  it('gives an iPhone one button that copies the code and opens the App Store', () => {
    const html = page(
      inviteLinkDestination({ userAgent: iphone, invite: lucia }),
    );

    expect(html).toContain('Lucía te regala tu primera clase');
    expect(html).toContain('SU CÓDIGO');
    expect(html).toContain('>LUCIA<');
    expect(html).toContain('Copiar código y abrir App Store');
    expect(html).toContain('https://apps.apple.com/app/id6838534444');
    expect(html).not.toContain('Google Play');
  });

  // Follow-up 344p: 34 px up to 16 characters, 30 up to 18, 28 for 19 or 20. The
  // page goes smaller where that does not fit (e2e/invite-link.spec.ts).
  it.each([
    ['ANDREA-GUTIERREZ', 34],
    ['CAROLINA-MENDOZA-V', 30],
    ['MARIA-FERNANDA-LOPEZ', 28],
  ])('writes %s at its approved size', (code, size) => {
    const html = page(
      inviteLinkDestination({ userAgent: iphone, invite: { ...lucia, code } }),
    );

    expect(html).toMatch(new RegExp(`font-size:${size}px;[^>]*>${code}<`));
  });

  it('gives a computer both stores', () => {
    const html = page(
      inviteLinkDestination({ userAgent: desktop, invite: lucia }),
    );

    expect(html).toContain('>App Store<');
    expect(html).toContain('>Google Play<');
    expect(html).not.toContain('Copiar código');
  });

  it('carries a preview card for WhatsApp', () => {
    const html = page(
      inviteLinkDestination({ userAgent: 'WhatsApp/2.24', invite: lucia }),
    );

    expect(html).toContain(
      '<meta property="og:title" content="Lucía te invita a Emma Pilates Studio">',
    );
    expect(html).toContain(
      '<meta property="og:site_name" content="Emma Pilates Studio">',
    );
    expect(html).toMatch(
      /<meta property="og:image" content="https:\/\/[^"]+\.png\?v=\d+">/,
    );
  });

  // Owner, 2026-12-24 (R22): a chat keeps the preview it drew the first day, so
  // only the page, read when it is opened, says whether the class is free.
  it.each([true, false])(
    'previews the link the same with a free class: %s',
    (freeClass) => {
      const html = page(
        inviteLinkDestination({
          userAgent: desktop,
          invite: { ...lucia, freeClass },
        }),
      );
      expect(html).toContain(
        '<meta property="og:title" content="Lucía te invita a Emma Pilates Studio">',
      );
      expect(html).toContain(
        '<meta property="og:description" content="Usa su código LUCIA al crear tu cuenta.">',
      );
      expect(html).not.toContain('gratis');
      expect(html.includes('Lucía te regala tu primera clase')).toBe(freeClass);
    },
  );

  it('still leads to the stores when nobody holds the code', () => {
    const html = page(
      inviteLinkDestination({ userAgent: iphone, invite: null }),
    );

    expect(html).toContain('Tu primera clase en Emma Pilates Studio');
    expect(html).not.toContain('SU CÓDIGO');
    expect(inviteLinkDestination({ userAgent: android, invite: null })).toEqual(
      {
        kind: 'redirect',
        location:
          'https://play.google.com/store/apps/details?id=com.emmapilates.client',
      },
    );
  });

  it('escapes what it prints', () => {
    const html = page(
      inviteLinkDestination({
        userAgent: desktop,
        invite: {
          code: 'A<B',
          holderFirstName: '<script>alert(1)',
          freeClass: true,
        },
      }),
    );

    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;alert(1)');
    expect(html).not.toContain('A<B');
    expect(html).toContain('>A&lt;B<');
  });

  // Review (testing session): a code that opens no Guest Pass, a Trainer's
  // or a Client's without a paid Plan in force, promises no free class.
  it('promises no free class for a code that opens none', () => {
    const html = page(
      inviteLinkDestination({
        userAgent: desktop,
        invite: { ...lucia, freeClass: false },
      }),
    );

    expect(html).toContain('Lucía te invita a Emma Pilates Studio');
    expect(html).toContain('Usa su código LUCIA al crear tu cuenta.');
    expect(html).not.toContain('gratis');
    expect(html).not.toContain('te regala');
  });

  // CW01c (audit finding 1-59): the three fonts of 1.7.0, the block in the
  // middle of the window, and a flat rosa empolvado card.
  it('draws the board: its fonts, centred, with a flat card', () => {
    const html = page(
      inviteLinkDestination({ userAgent: desktop, invite: lucia }),
    );

    expect(html).toContain(
      'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@600&family=Oranienbaum&display=swap',
    );
    expect(html).toMatch(/<body[^>]*min-height:100vh[^>]*align-items:center/);
    expect(html).toContain('max-width:552px;padding:40px 16px;');
    expect(html).toContain('background:#DABDB8;color:#6A4643');
    expect(html).toContain(
      'font-family:Oranienbaum,Georgia,serif;font-size:34px;font-weight:400',
    );
    expect(html).toContain(
      'id="invite-code" style="font-family:Oranienbaum,Georgia,serif;font-size:34px;font-weight:400;line-height:1.1;letter-spacing:.04em;',
    );
    expect(html).not.toMatch(/box-shadow|Crimson|Lora|Work Sans/);
  });

  // CW01, CW01c: the page stands on lino with its two soft circles and no band, the
  // brand pill and the title straight on it.
  it('puts the title on the ground of 1.7.0, with no band', () => {
    const phone = page(
      inviteLinkDestination({ userAgent: iphone, invite: lucia }),
    );
    const computer = page(
      inviteLinkDestination({ userAgent: desktop, invite: lucia }),
    );

    for (const html of [phone, computer]) {
      expect(html).toMatch(/<body[^>]*background-color:#FAF7F2/);
      expect(html).toContain('radial-gradient(112% 38% at 100% 0');
      expect(html).not.toContain('<header');
    }
    expect(phone).toContain('padding:62px 16px 34px');
    expect(phone).not.toMatch(/<body[^>]*align-items:center/);
  });

  // CW01c: on a computer the two stores are outline buttons; the iPhone's
  // one button (CW01) stays solid. Both are 52 pt with an 18 pt radius.
  it('draws the computer stores as outline buttons', () => {
    const outline =
      'min-height:52px;padding:0 16px;border-radius:18px;background:#FFFDFA;color:#4A4A4A;border:1.5px solid #4A4A4A;box-sizing:border-box;font-size:16px;font-weight:600;';
    const solid =
      'min-height:52px;padding:0 16px;border-radius:18px;background:#93615D;color:#FFFFFF;border:1.5px solid #93615D;box-sizing:border-box;font-size:17px;font-weight:600;';
    const phone = page(
      inviteLinkDestination({ userAgent: iphone, invite: lucia }),
    );
    const computer = page(
      inviteLinkDestination({ userAgent: desktop, invite: lucia }),
    );

    expect(computer.split(outline)).toHaveLength(3);
    expect(computer).not.toContain(solid);
    expect(phone).toContain(solid);
  });
});
