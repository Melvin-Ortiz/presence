import type { ImagePickerAsset } from 'expo-image-picker';

import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

import { avatarPath } from './colors';

export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, display_name, avatar_url, avatar_emoji, status_text, color, sharing_paused_until, permission_status',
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
