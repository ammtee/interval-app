import type { NextRequest } from "next/server";
import { z } from "zod";
import { search, shortestQuery } from "@/lib/domain/search";
import { sampleMode } from "@/lib/sample-mode";
import { sampleResults } from "@/lib/sample/titles";
import { find } from "@/lib/search/find";
import { createClient, signedInId } from "@/lib/supabase/server";

const words = z.string().trim().min(shortestQuery).max(100);
const refuse = (status: number, message: string) =>
  Response.json({ message }, { status, headers: { "cache-control": "no-store" } });

/** Titles to add, from TMDB and IGDB. For the two people signed in only. */
export async function GET(request: NextRequest) {
  // Sample mode has no accounts, and never asks outside services.
  if (!sampleMode && !(await signedInId(await createClient()))) return refuse(401, "Sign in first.");

  const query = words.safeParse(request.nextUrl.searchParams.get("q"));
  if (!query.success) return refuse(400, "Type between 2 and 100 letters.");

  if (sampleMode) return Response.json({ results: search(sampleResults, query.data), missing: null });

  const reply = await find(query.data.toLowerCase());
  if (!reply) return refuse(502, "Neither TMDB nor IGDB answered.");
  // A day on this device, unless something is missing from it.
  return Response.json(reply, {
    headers: { "cache-control": reply.missing ? "no-store" : "private, max-age=86400" },
  });
}
