import { createClient } from "@supabase/supabase-js";

/**
 * Supabase Clients
 * Sources: Doc 03 §8 (AUTH-05, AUTH-07, NFR-SEC-03), Doc 04 §12 & §13, Hard Rule 4.
 * - createBrowserSupabaseClient(): uses public anon key only (protected by RLS).
 * - createServerSupabaseClient(): server-only, uses SUPABASE_SERVICE_ROLE_KEY.
 */

function getSupabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || "";
}

function getAnonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
}

export function isSupabaseConfigured() {
  return Boolean(getSupabaseUrl() && getAnonKey());
}

export function isServiceRoleConfigured() {
  return Boolean(getSupabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Browser-safe Supabase client (anon key, subject to Row-Level Security).
 */
export function createBrowserSupabaseClient() {
  const url = getSupabaseUrl();
  const anonKey = getAnonKey();
  if (!url || !anonKey) {
    throw new Error("Supabase public configuration is missing");
  }
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

/**
 * Server-only Supabase admin client (service role key, bypasses RLS for server tasks).
 * Never call or bundle in client components (Hard Rule 4, NFR-SEC-03).
 */
export function createServerSupabaseClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "createServerSupabaseClient must only be called on the server"
    );
  }
  const url = getSupabaseUrl();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase server configuration is missing");
  }
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Verify Bearer JWT from an incoming Request and return { user, role } or null.
 * Auth is checked server-side; client claims are never trusted (AUTH-05).
 */
export async function getUserFromRequest(request) {
  if (typeof window !== "undefined") {
    throw new Error("getUserFromRequest must only be called on the server");
  }
  const authHeader = request.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const token = match[1].trim();
  if (!token) return null;

  const client = isServiceRoleConfigured()
    ? createServerSupabaseClient()
    : createBrowserSupabaseClient();

  const { data, error } = await client.auth.getUser(token);
  if (error || !data || !data.user) {
    return null;
  }

  const role =
    data.user.app_metadata?.role ||
    data.user.user_metadata?.role ||
    "citizen";

  return { user: data.user, role };
}
