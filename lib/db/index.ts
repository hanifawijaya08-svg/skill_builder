import "server-only";
import { makeService } from "../service";
import { localStore } from "./local";
import { supabaseStore } from "./supabase";

const cache = globalThis as unknown as { skillService?: ReturnType<typeof makeService> };

export function getService() {
  if (cache.skillService) return cache.skillService;
  const { DATA_BACKEND, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (DATA_BACKEND === "local") return (cache.skillService = makeService(localStore(".data/db.json")));
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or DATA_BACKEND=local (see .env.example).");
  }
  return (cache.skillService = makeService(supabaseStore(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)));
}
