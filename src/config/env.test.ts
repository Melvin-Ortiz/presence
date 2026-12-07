import { parsePublicEnv } from './env';

describe('parsePublicEnv', () => {
  it('accepts complete values and trims them', () => {
    expect(
      parsePublicEnv({
        supabaseUrl: ' https://abc.supabase.co ',
        supabasePublishableKey: 'sb_publishable_x',
      }),
    ).toEqual({
      ok: true,
      env: { supabaseUrl: 'https://abc.supabase.co', supabasePublishableKey: 'sb_publishable_x' },
    });
  });

  it('lists every missing variable', () => {
    expect(parsePublicEnv({ supabaseUrl: '  ' })).toEqual({
      ok: false,
      missing: ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'],
    });
  });
});
