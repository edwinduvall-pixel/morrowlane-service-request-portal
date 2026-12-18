import { createClient } from "@supabase/supabase-js";

export const TABLE = "entries";

let client = null;

// Server-side Supabase client, built from SUPABASE_URL and SUPABASE_ANON_KEY.
// Throws a clear error if either variable is missing.
export function getSupabase() {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_ANON_KEY must be set (in .env.local locally, or in Netlify's environment variables)."
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

// Every request, newest first.
export async function fetchAllRequests() {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("id, created_at, requester_name, location, description, priority, status")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) throw error;
  return data;
}
