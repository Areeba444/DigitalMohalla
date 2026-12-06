// Regression tests for API client middleware on React Native's fetch (whose response is not instanceof Response).
import { api, saveToken, setSessionLostHandler } from '@/api/client';

function fakeFetchResponse(status: number, body: unknown) {
  const text = JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Unauthorized',
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
    text: async () => text,
    clone: () => fakeFetchResponse(status, body),
  } as unknown as Response;
}

describe('api client middleware', () => {
  afterEach(async () => {
    setSessionLostHandler(null);
    await saveToken(null);
  });

  it('handles non-Response fetch objects without throwing in onResponse', async () => {
    const mockFetch = jest.fn(async () => fakeFetchResponse(200, { access_token: 'tok', token_type: 'bearer' }));
    const { data, error } = await api.POST('/api/v1/auth/login', {
      body: { email: 'a@example.com', password: 'secret' },
      fetch: mockFetch,
    });
    expect(error).toBeUndefined();
    expect(data).toEqual({ access_token: 'tok', token_type: 'bearer' });
  });

  it('triggers sessionLost on authenticated 401s but not on /auth/login', async () => {
    const onLost = jest.fn();
    setSessionLostHandler(onLost);
    await saveToken('my-jwt');

    const mockFetch = jest.fn(async () => fakeFetchResponse(401, { detail: 'Invalid credentials' }));
    await api.POST('/api/v1/auth/login', {
      body: { email: 'a@example.com', password: 'wrong' },
      fetch: mockFetch,
    });
    expect(onLost).not.toHaveBeenCalled();

    await api.GET('/api/v1/auth/me', { fetch: mockFetch });
    expect(onLost).toHaveBeenCalledTimes(1);
  });
});
