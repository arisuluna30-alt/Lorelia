import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

const configuration =
  url &&
  publishableKey &&
  url !== "https://supabase.co" &&
  publishableKey !== "DEIN_PUBLISHABLE_KEY"
    ? { url, publishableKey }
    : null;

export const isSupabaseConfigured = configuration !== null;
export const supabase = configuration
  ? createClient<Database>(configuration.url, configuration.publishableKey)
  : null;
