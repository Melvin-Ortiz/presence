export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  status_text: string | null;
  color: string;
  sharing_paused_until: string | null;
  permission_status: Record<string, unknown>;
  /** Social phase 3. */
  username?: string | null;
  bio?: string | null;
};

export type CircleRole = 'admin' | 'member';

export type Circle = {
  id: string;
  name: string;
  /** Only selected by the circle detail. */
  created_at?: string;
  /** Only selected by the circle detail. */
  created_by?: string;
  /** The owner: closes the circle and names admins. Only selected by the circle detail. */
  owner_id?: string | null;
  /** g:<n> gradient, s:#rrggbb color or p:<circle>/<file> photo; null = default gradient. */
  emblem?: string | null;
};

export type CircleMember = {
  user_id: string;
  role: CircleRole;
  joined_at: string;
  profile: Pick<Profile, 'id' | 'display_name' | 'avatar_url' | 'avatar_emoji' | 'color'> | null;
};
