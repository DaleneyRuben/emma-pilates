import { renderLinkFallbackPage } from './link-fallback-page';

// ADR-0095: what a browser without the app sees. It never uses the token.
describe('renderLinkFallbackPage', () => {
  const adminWebOrigin = 'https://emma-pilates-admin.vercel.app';

  it.each([
    ['verify-email', 'confirmar tu correo'],
    ['activate-account', 'activar tu cuenta'],
    ['recover-password', 'crear tu contraseña nueva'],
    ['confirm-email-change', 'confirmar tu correo nuevo'],
  ])('tells a Client to open the %s link in the app', (purpose, action) => {
    const page = renderLinkFallbackPage({
      identityKind: 'client',
      purpose,
      token: 'secret-1',
      adminWebOrigin,
    });

    expect(page).toContain('<html lang="es">');
    expect(page).toContain(
      `Para ${action}, abre este enlace desde el teléfono`,
    );
    expect(page).toContain('la app Emma Pilates');
    expect(page).toContain(
      'href="https://play.google.com/store/apps/details?id=com.emmapilates.client"',
    );
    expect(page).toContain('href="https://apps.apple.com/app/id6838534444"');
    expect(page).toContain('Descargar en App Store');
    expect(page).not.toContain('secret-1');
    expect(page).not.toContain('Continuar en el navegador');
    expect(page).toContain('Emma Pilates Studio');
    expect(page).not.toContain('Bienestar');
  });

  it.each([
    ['activate-account', 'activar tu cuenta'],
    ['recover-password', 'crear tu contraseña nueva'],
  ])(
    'offers a Staff Member the admin web for the %s link',
    (purpose, action) => {
      const page = renderLinkFallbackPage({
        identityKind: 'staff',
        purpose,
        token: 'secret/1&x',
        adminWebOrigin,
      });

      expect(page).toContain(`Para ${action}, abre este enlace`);
      expect(page).toContain('la app Emma Pilates Staff');
      expect(page).toContain(
        'href="https://play.google.com/store/apps/details?id=com.emmapilates.staff"',
      );
      expect(page).toContain('href="https://apps.apple.com/app/id6838534425"');
      expect(page).toContain(
        'href="https://emma-pilates-admin.vercel.app/crear-contrasena?token=secret%2F1%26x"',
      );
      expect(page).toContain('Continuar en el navegador');
      // WEA-015: no line over the browser's option.
      expect(page).not.toContain('border-top');
    },
  );

  // 3B (owner, 2026-12-24): both stores weigh the same, so no button is filled.
  it('shows the logo of the public site and only outlined buttons', () => {
    const page = renderLinkFallbackPage({
      identityKind: 'staff',
      purpose: 'activate-account',
      token: 'secret-1',
      adminWebOrigin,
    })!;

    expect(page.match(/<img /g)).toHaveLength(1);
    expect(page).toContain(
      '<img src="https://app.emmapilatesstudio.com/imagenes/logo-correo.png" width="264" height="124" alt="Emma Pilates Studio"',
    );
    const buttons = page.match(/<a [^>]*>/g) ?? [];
    expect(buttons).toHaveLength(3);
    for (const button of buttons) {
      expect(button).toContain('border:1.5px solid #93615D');
      expect(button).not.toContain('background');
    }
    expect(page).not.toMatch(/url\(|<link|<script|@import/);
  });

  it('leaves out the browser option when the link has no token', () => {
    const page = renderLinkFallbackPage({
      identityKind: 'staff',
      purpose: 'recover-password',
      token: null,
      adminWebOrigin,
    });

    expect(page).not.toBeNull();
    expect(page).not.toContain('crear-contrasena');
  });

  it.each([
    ['client', 'unknown'],
    ['staff', 'verify-email'],
  ] as const)('has no page for the %s %s link', (identityKind, purpose) => {
    expect(
      renderLinkFallbackPage({
        identityKind,
        purpose,
        token: 'secret-1',
        adminWebOrigin,
      }),
    ).toBeNull();
  });

  // FIX-039: the studio's email change is confirmed in the Staff app or, on a
  // computer, on the admin web's own page.
  it('offers a Staff Member the admin web to confirm a new email', () => {
    const page = renderLinkFallbackPage({
      identityKind: 'staff',
      purpose: 'confirm-email-change',
      token: 'secret/1&x',
      adminWebOrigin,
    });

    expect(page).toContain('Para confirmar tu correo nuevo, abre este enlace');
    expect(page).toContain(
      'href="https://emma-pilates-admin.vercel.app/confirmar-correo?token=secret%2F1%26x"',
    );
  });
});
