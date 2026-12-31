import { EmailProviderUnavailableError } from './bounced-client-email';
import { createProviderSuppressionList } from './resend-suppression-list';

const list = (
  answer: () => Promise<Response>,
  settings: Partial<Parameters<typeof createProviderSuppressionList>[0]> = {},
) => {
  const fetch = jest.fn(answer);
  return {
    fetch,
    suppressions: createProviderSuppressionList(
      {
        NODE_ENV: 'production',
        RESEND_SUPPRESSIONS_API_KEY: 're_full',
        ...settings,
      },
      fetch,
    ),
  };
};
const answer = (status: number) => () =>
  Promise.resolve(new Response('{}', { status }));

describe('Resend’s own list of blocked addresses', () => {
  it('takes the address off it', async () => {
    const { fetch, suppressions } = list(answer(200));
    await suppressions.remove('lucia+1@example.com');
    expect(fetch).toHaveBeenCalledWith(
      'https://api.resend.com/suppressions/lucia%2B1%40example.com',
      expect.objectContaining({
        method: 'DELETE',
        headers: { authorization: 'Bearer re_full' },
      }),
    );
  });

  it('is content when the address was not there', async () => {
    await expect(
      list(answer(404)).suppressions.remove('lucia@example.com'),
    ).resolves.toBeUndefined();
  });

  it.each([
    ['refuses the key', answer(401)],
    ['fails', answer(500)],
    ['does not answer', () => Promise.reject(new Error('network'))],
  ])('says it could not when Resend %s', async (_label, answered) => {
    await expect(
      list(answered).suppressions.remove('lucia@example.com'),
    ).rejects.toBeInstanceOf(EmailProviderUnavailableError);
  });

  it('without its key refuses in production and does nothing elsewhere', async () => {
    const keyless = { RESEND_SUPPRESSIONS_API_KEY: null };
    const production = list(answer(200), keyless);
    await expect(
      production.suppressions.remove('lucia@example.com'),
    ).rejects.toBeInstanceOf(EmailProviderUnavailableError);
    const local = list(answer(200), { ...keyless, NODE_ENV: 'development' });
    await local.suppressions.remove('lucia@example.com');
    expect(production.fetch).not.toHaveBeenCalled();
    expect(local.fetch).not.toHaveBeenCalled();
  });
});
