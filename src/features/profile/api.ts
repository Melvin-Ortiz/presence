import type { ImagePickerAsset } from 'expo-image-picker';

import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

import { avatarPath } from './colors';
import type { UsernameStatus } from './handle';

export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, display_name, avatar_url, avatar_emoji, status_text, color, sharing_paused_until, permission_status, username, bio',
    )
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  userId: string,
  changes: Partial<
    Pick<
      Profile,
      | 'display_name'
      | 'color'
      | 'avatar_url'
      | 'avatar_emoji'
      | 'status_text'
      | 'permission_status'
      | 'sharing_paused_until'
      | 'username'
      | 'bio'
    >
  >,
) {
  const { error } = await supabase.from('profiles').update(changes).eq('id', userId);
  if (error) throw error;
}

/** Uploads to avatars/<userId>/ and returns the public URL. Old files are removed. */
export async function uploadAvatar(userId: string, asset: ImagePickerAsset): Promise<string> {
  const mimeType = asset.mimeType ?? 'image/jpeg';
  const path = avatarPath(userId, mimeType);
  const body = await (await fetch(asset.uri)).arrayBuffer();

  const bucket = supabase.storage.from('avatars');
  const { error } = await bucket.upload(path, body, { contentType: mimeType, upsert: false });
  if (error) throw error;

  const { data: existing } = await bucket.list(userId);
  const stale = (existing ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path);
  if (stale.length > 0) await bucket.remove(stale);

  return bucket.getPublicUrl(path).data.publicUrl;
}

/** 'available' | 'taken' | 'reserved' | 'invalid' | 'mine' (rate limited on the server). */
export async function checkUsername(name: string): Promise<UsernameStatus> {
  const { data, error } = await supabase.rpc('username_status', { name });
  if (error) throw error;
  return data as UsernameStatus;
}

export const birthYearKey = (userId: string) => ['birth-year', userId] as const;

/** My birth year. It lives apart from the profile so nobody else can ever read it. */
export async function fetchBirthYear(userId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('profile_private')
    .select('birth_year')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.birth_year ?? null;
}

/** Saved once; the database refuses changes afterwards (birth_year_locked). */
export async function saveBirthYear(userId: string, birthYear: number) {
  const { error } = await supabase
    .from('profile_private')
    .upsert({ user_id: userId, birth_year: birthYear });
  if (error) throw error;
}
