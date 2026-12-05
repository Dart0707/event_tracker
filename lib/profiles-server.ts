import "server-only";

import { getCurrentUser } from "@/lib/auth";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import {
  createDefaultProfile,
  validateProfileUpdate,
  type ProfileUpdateInput,
  type UserProfile,
} from "@/lib/profiles";

const profileFields =
  "username, display_name, flairs, updated_at";

export type ProfileResult<T> =
  | { data: T; error: null; status?: number }
  | { data: null; error: string; status: number };

const CONFIG_ERROR =
  "Set SUPABASE_URL and use a Supabase server secret key (sb_secret_...) or legacy service_role key for SUPABASE_SECRET_KEY.";

export async function getProfileByUsername(
  username: string,
): Promise<ProfileResult<UserProfile>> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { data: null, error: CONFIG_ERROR, status: 503 };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(profileFields)
    .eq("username", username)
    .maybeSingle();

  if (error) {
    console.error("Could not load profile from Supabase:", error.message);
    return { data: null, error: "Could not load profile.", status: 500 };
  }

  return { data: data ?? createDefaultProfile(username), error: null };
}

export async function getCurrentUserProfile(): Promise<
  ProfileResult<UserProfile>
> {
  const user = await getCurrentUser();
  if (!user) {
    return { data: null, error: "Sign in to continue.", status: 401 };
  }

  return getProfileByUsername(user.username);
}

export async function updateCurrentUserProfile(
  rawInput: ProfileUpdateInput | unknown,
): Promise<ProfileResult<UserProfile>> {
  const user = await getCurrentUser();
  if (!user) {
    return { data: null, error: "Sign in to continue.", status: 401 };
  }

  const validated = validateProfileUpdate(rawInput);
  if (validated.error) {
    return { data: null, error: validated.error, status: 400 };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { data: null, error: CONFIG_ERROR, status: 503 };
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        username: user.username,
        ...validated.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "username" },
    )
    .select(profileFields)
    .single();

  if (error) {
    console.error("Could not update profile in Supabase:", error.message);
    return { data: null, error: "Could not save profile.", status: 500 };
  }

  return { data, error: null };
}

export async function getProfilesByUsernames(
  usernames: string[],
): Promise<Record<string, UserProfile>> {
  const unique = Array.from(new Set(usernames.filter(Boolean)));
  if (unique.length === 0) return {};

  const supabase = getSupabaseServerClient();
  if (!supabase) return {};

  const { data, error } = await supabase
    .from("profiles")
    .select(profileFields)
    .in("username", unique);

  if (error || !data) {
    if (error) {
      console.error("Could not load profiles from Supabase:", error.message);
    }
    return {};
  }

  return Object.fromEntries(data.map((profile) => [profile.username, profile]));
}