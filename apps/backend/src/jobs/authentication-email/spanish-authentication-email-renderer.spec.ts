import { SpanishAuthenticationEmailRenderer } from './spanish-authentication-email-renderer';

// EML-001: the copy accepted in follow-ups 33–38 and the IDN-008 rule, in
// neutral Bolivian Spanish («tú»), plain text plus HTML in the look of
// 1.7.0 (3B), the link as a button and as a bare URL, no other secret.
describe('SpanishAuthenticationEmailRenderer', () => {
  const renderer = new SpanishAuthenticationEmailRenderer({
    linkBaseUrl: 'https://links.emmapilates.test',
  });

  it.each([
    [
      'verification',
      'https://links.emmapilates.test/client/authentication/verify-email?token=secret-1',
    ],
    [
      'activation',
      'https://links.emmapilates.test/client/authentication/activate-account?token=secret-1',
    ],
    [
      'password_recovery',
      'https://links.emmapilates.test/client/authentication/recover-password?token=secret-1',
    ],
    [
      'email_change',
      'https://links.emmapilates.test/client/authentication/confirm-email-change?token=secret-1',
    ],
  ] as const)(
    'renders the %s email with its link as a button and a bare URL',
    (purpose, link) => {
      const message = renderer.render({
        recipient: 'lucia@example.com',
        purpose,
        identityKind: 'client',
        linkSecret: 'secret-1',
        ...(purpose === 'email_change'
          ? { newEmail: 'lucia@example.com' }
          : {}),
      });

      expect(message.recipient).toBe('lucia@example.com');
      expect(message.purpose).toBe(purpose);
      expect(message.link).toBe(link);
      expect(message.text).toContain(link);
      expect(message.html).toContain(`href="${link}"`);
      expect(message.html).toContain(`>${link}<`);
      expect(message.text).not.toMatch(/token=(?!secret-1)/);
      // Walkthrough of 2026-11-02: the brand is «Emma Pilates Studio» alone.
      expect(message.text).not.toContain('Bienestar');
      expect(message.html).not.toContain('Bienestar');
      expect({
        subject: message.subject,
        text: message.text,
      }).toMatchSnapshot();
      expect(message.html).toMatchSnapshot();
    },
  );

  // ADR-0095: the prefix names the app that claims the link.
  it.each([
    ['activation', 'activate-account'],
    ['password_recovery', 'recover-password'],
  ] as const)(
    'points the %s link of a Staff Member at the staff prefix',
    (purpose, path) => {
      const message = renderer.render({
        recipient: 'paola@example.com',
        purpose,
        identityKind: 'staff',
        linkSecret: 'secret-1',
      });

      expect(message.link).toBe(
        `https://links.emmapilates.test/staff/authentication/${path}?token=secret-1`,
      );
    },
  );

  it('renders the old-address notice without any link, naming the new address', () => {
    const message = renderer.render({
      recipient: 'lucia@example.com',
      purpose: 'email_change_notice',
      identityKind: 'client',
      linkSecret: null,
      newEmail: 'lucia.nueva@example.com',
    });

    expect(message.link).toBeNull();
    expect(message.text).toContain('lucia.nueva@example.com');
    expect(message.text).not.toContain('http');
    expect(message.html).not.toContain('href');
    expect({ subject: message.subject, text: message.text }).toMatchSnapshot();
    expect(message.html).toMatchSnapshot();
  });

  // 3B (owner, 2026-12-24): the seven emails in the look of the apps.
  describe('in the look approved for 1.7.0', () => {
    const verification = () =>
      renderer.render({
        recipient: 'lucia@example.com',
        purpose: 'verification',
        identityKind: 'client',
        linkSecret: 'secret-1',
      }).html;
    const notice = () =>
      renderer.render({
        recipient: 'lucia@example.com',
        purpose: 'email_change_notice',
        identityKind: 'client',
        linkSecret: null,
        newEmail: 'lucia.nueva@example.com',
      }).html;

    it('opens with the logo of the public site, or its name in pink when images are blocked', () => {
      for (const html of [verification(), notice()]) {
        expect(html.match(/<img /g)).toHaveLength(1);
        expect(html).toMatch(
          /<img src="https:\/\/app\.emmapilatesstudio\.com\/imagenes\/logo-correo\.png" width="264" height="124" alt="Emma Pilates Studio"[^>]*color:#93615D;/,
        );
      }
    });

    it('loads nothing but that logo', () => {
      expect(verification()).not.toMatch(/url\(|<link|<script|@import/);
    });

    it('says what to do if the button fails at the foot, after the rest', () => {
      const html = verification();
      const at = (text: string) => html.indexOf(text);

      expect(at('Confirmar mi correo')).toBeLessThan(
        at('Este enlace vence en 24 horas.'),
      );
      expect(at('solo el más reciente funciona.')).toBeLessThan(
        at('Si el botón no funciona, copia este enlace en tu navegador:'),
      );
      expect(notice()).not.toContain('Si el botón no funciona');
    });

    it('brings the colours of the dark board for the programs that ask', () => {
      const html = verification();
      const dark =
        /@media \(prefers-color-scheme:dark\)\{(.*?\})\}/.exec(html)?.[1] ?? '';

      expect(html).toContain('<meta name="color-scheme" content="light dark">');
      expect(dark).toBe(
        '.page{background:#1F1C1B!important}' +
          '.text{color:#E6E1DE!important}' +
          '.accent{color:#D9ABA6!important}' +
          '.footer{background:#352A28!important}',
      );
      for (const name of ['page', 'text', 'accent', 'footer']) {
        expect(html).toContain(`class="${name}"`);
      }
    });

    // Classic Outlook for Windows ignores a maximum width and the padding of
    // a link, so it gets both in its own words.
    it('keeps its width and the height of its button in Outlook for Windows', () => {
      const html = verification();

      expect(html).toContain(
        '<!--[if mso]><table role="presentation" width="560"',
      );
      expect(html.match(/<!--\[if mso\]>/g)).toHaveLength(2);
      expect(html.match(/<!\[endif\]-->/g)).toHaveLength(2);
      expect(html).toContain('mso-padding-alt:17px 20px;');
    });

    it('breaks a long new address instead of widening the email', () => {
      expect(notice()).toMatch(/overflow-wrap:anywhere;[^>]*>Desde tu cuenta/);
    });

    it('gives the staff the same look with their own words', () => {
      const staff = (purpose: 'email_change' | 'email_change_notice') =>
        renderer.render({
          recipient: 'andrea@example.com',
          purpose,
          identityKind: 'staff',
          linkSecret: purpose === 'email_change' ? 'secret-1' : null,
          newEmail: 'andrea.nueva@example.com',
        });

      for (const { html, text } of [
        staff('email_change'),
        staff('email_change_notice'),
      ]) {
        expect(html.match(/<img /g)).toHaveLength(1);
        for (const line of text.split('\n').filter((words) => words !== ''))
          expect(html).toContain(line);
      }
    });
  });

  it('escapes the new address in the HTML and states each link lifetime', () => {
    const notice = renderer.render({
      recipient: 'lucia@example.com',
      purpose: 'email_change_notice',
      identityKind: 'client',
      linkSecret: null,
      newEmail: 'x<script>@example.com',
    });
    expect(notice.html).toContain('x&lt;script&gt;@example.com');
    expect(notice.html).not.toContain('<script>');

    const lifetimes: Record<string, string> = {
      verification: '24 horas',
      activation: '7 días',
      password_recovery: '30 minutos',
      email_change: '24 horas',
    };
    for (const [purpose, lifetime] of Object.entries(lifetimes)) {
      expect(
        renderer.render({
          recipient: 'a@example.com',
          purpose: purpose as 'verification',
          identityKind: 'client',
          linkSecret: 's',
        }).text,
      ).toContain(lifetime);
    }
  });

  // FIX-039 (DES-012): a Staff Member's email changes only when the studio
  // asks (the Staff app has no self-service change), so her two emails say so.
  it("words a Staff Member's email change as the studio's", () => {
    const link = renderer.render({
      recipient: 'daniela.nueva@example.com',
      purpose: 'email_change',
      identityKind: 'staff',
      linkSecret: 'secret-1',
      newEmail: 'daniela.nueva@example.com',
    });
    const notice = renderer.render({
      recipient: 'daniela.ortiz@example.com',
      purpose: 'email_change_notice',
      identityKind: 'staff',
      linkSecret: null,
      newEmail: 'daniela.nueva@example.com',
    });

    expect(link.subject).toBe('Confirma tu correo nuevo');
    expect(link.text).toContain(
      'El estudio cambió el correo con el que entras a la app del equipo de Emma Pilates Studio por este. Abre el enlace para confirmarlo.',
    );
    expect(link.text).toContain(
      'Este enlace vence en 24 horas. Hasta que lo confirmes, sigues entrando con tu correo anterior.',
    );
    expect(link.text).toContain(
      'Si no esperabas este cambio, habla con el estudio.',
    );
    expect(link.link).toBe(
      'https://links.emmapilates.test/staff/authentication/confirm-email-change?token=secret-1',
    );
    expect(link.text).not.toContain('Pediste');

    expect(notice.subject).toBe('El estudio está cambiando tu correo');
    expect(notice.text).toContain(
      'El estudio pidió que entres a la app del equipo de Emma Pilates Studio con daniela.nueva@example.com. Nada cambia hasta que ese correo confirme el enlace que le enviamos.',
    );
    expect(notice.text).toContain(
      'Si no lo esperabas, habla con el estudio: pueden cancelar el cambio.',
    );
    expect(notice.link).toBeNull();
    expect(notice.text).not.toContain('Editar perfil');
  });
});
