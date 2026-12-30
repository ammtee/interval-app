import "server-only";
import { z } from "zod";
import { tintOf } from "@/lib/art/tint";
import { foundKey, parseFoundKey } from "@/lib/domain/found";
import { titleColumns, titlesFromRows } from "@/lib/domain/from-rows";
import type { SaveReply, SaveRequest } from "@/lib/domain/save-request";
import type { Title } from "@/lib/domain/title";
import { toRow } from "@/lib/domain/to-row";
import { gameDetails } from "@/lib/igdb/client";
import type { createClient } from "@/lib/supabase/server";
import { tmdbDetails } from "@/lib/tmdb/client";

type Client = Awaited<ReturnType<typeof createClient>>;
type Failure = { code?: string; message: string } | null;

/** saved, already on the list as another title, or no longer on it. Anything else is thrown. */
export type Outcome =
  | ({ result: "saved" } & SaveReply)
  | { result: "duplicate"; title: Title }
  | { result: "gone" };

const saved = { result: "saved" } as const;
const gone = { result: "gone" } as const;
/** Postgres: something with this key is already there. */
const taken = "23505";

function check(error: Failure, doing: string): void {
  if (error) throw new Error(`${doing}: ${error.message}`);
}

/** Saves one change as the person signed in, within the database's access rules. */
export async function saveChange(db: Client, me: string, request: SaveRequest): Promise<Outcome> {
  const { id } = request;

  /** False when the other person has taken it off the list. */
  const change = async (row: object): Promise<Outcome> => {
    const { data, error } = await db.from("titles").update(row).eq("id", id).is("deleted_at", null).select("id");
    check(error, "changing a title");
    return data!.length === 1 ? saved : gone;
  };

  switch (request.type) {
    case "add":
    case "add-by-hand":
      return add(db, me, request);
    case "edit": {
      const { title, kind, region, genre, releaseYear, moods, moodsSuggested } = request.details;
      return change({
        title, kind, region, genre, moods,
        release_year: releaseYear,
        // A loose date such as "TBA" gives way to a year.
        ...(releaseYear ? { release_label: null } : {}),
        moods_suggested: moodsSuggested,
      });
    }
    case "finish":
      return change({ status: request.finished ? "finished" : "want" });
    case "note":
      return change({ note: request.note });
    case "want": {
      if (!(await onList(db, id))) return gone;
      if (request.wanted) {
        if (!(await want(db, id))) throw new Error("wanting a title failed");
      } else {
        const { error } = await db.from("wants").delete().eq("title_id", id).eq("user_id", me);
        check(error, "no longer wanting a title");
      }
      return saved;
    }
    case "progress": {
      if (!(await onList(db, id))) return gone;
      const { step, season, episode } = request;
      const where = { target: id, season_no: season, episode_no: episode };
      const { error } =
        step === "together"
          ? await db.rpc("watched_together", where)
          : await db.rpc("set_progress", { ...where, for_both: step === "both" });
      check(error, "saving an episode");
      return saved;
    }
    case "remove": {
      const { error } = await db
        .from("titles").update({ deleted_at: new Date().toISOString() }).eq("id", id).is("deleted_at", null);
      check(error, "removing a title");
      return saved;
    }
    case "restore": {
      const { data, error } = await db.from("titles").update({ deleted_at: null }).eq("id", id).select("id");
      if (error?.code === taken) {
        const old = await db.from("titles").select("list_id, tmdb_type, tmdb_id, igdb_id").eq("id", id).single();
        check(old.error, "finding a removed title");
        const { list_id, tmdb_type, tmdb_id, igdb_id } = old.data!;
        const there = await read(db, me, { list_id, tmdb_type, tmdb_id, igdb_id });
        if (there) return { result: "duplicate", title: there };
      }
      check(error, "putting a title back");
      return data!.length === 1 ? saved : gone;
    }
  }
}

async function onList(db: Client, id: string): Promise<boolean> {
  const { data, error } = await db.from("titles").select("id").eq("id", id).is("deleted_at", null).maybeSingle();
  check(error, "finding a title");
  return data !== null;
}

async function want(db: Client, id: string): Promise<boolean> {
  const { error } = await db.from("wants").insert({ title_id: id });
  return !error || error.code === taken;
}

/** The one title on the list with these values. Empty ones are not compared. */
async function read(db: Client, me: string, values: Record<string, unknown>): Promise<Title | null> {
  const known = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null));
  const { data, error } = await db.from("titles").select(titleColumns).match(known).is("deleted_at", null).maybeSingle();
  check(error, "reading a title");
  return data ? titlesFromRows([data], me)[0] : null;
}

/**
 * The phone chose the id, so asking twice adds it once. The details are looked up here, never taken
 * from the phone.
 */
async function add(
  db: Client,
  me: string,
  request: Extract<SaveRequest, { type: "add" | "add-by-hand" }>,
): Promise<Outcome> {
  const { id } = request;
  const opened = await db.rpc("open_list");
  check(opened.error, "opening the list");
  const list = z.uuid().parse(opened.data);

  const source = request.type === "add" ? parseFoundKey(request.from)! : null;
  const same = source
    ? source.source === "game"
      ? { list_id: list, igdb_id: source.sourceId }
      : { list_id: list, tmdb_type: source.source, tmdb_id: source.sourceId }
    : { list_id: list, id };

  let there = await read(db, me, same);
  if (!there) {
    const { error } = await db.from("titles").insert({ id, list_id: list, ...(await newRow(request)) });
    // Both people can tap at once. The database keeps the first.
    if (error && error.code !== taken) check(error, "adding a title");
    there = await read(db, me, same);
    if (!there) throw new Error("adding a title: it is not there afterwards");
  }
  if (there.id !== id) return { result: "duplicate", title: there };
  if (there.wants.you !== null) return { ...saved, title: there };

  const wanted = (await want(db, id)) || (await want(db, id));
  if (!wanted) return { ...saved, title: there, unwanted: true };
  return { ...saved, title: { ...there, wants: { ...there.wants, you: Date.now() } } };
}

async function newRow(request: Extract<SaveRequest, { type: "add" | "add-by-hand" }>): Promise<object> {
  if (request.type === "add-by-hand") {
    const { title, kind, region, genre, releaseYear, moods, moodsSuggested } = request.details;
    return {
      title, kind, genre, moods,
      region: kind === "game" ? null : region,
      release_year: releaseYear,
      moods_suggested: moodsSuggested,
    };
  }
  const { source, sourceId } = parseFoundKey(request.from)!;
  const details = source === "game" ? await gameDetails(sourceId) : await tmdbDetails(source, sourceId);
  if (foundKey(details) !== request.from) throw new Error(`asked for ${request.from} and got another`);
  const picture = details.cleanPosterUrl ?? details.posterUrl;
  return {
    ...toRow(null, details, picture && (await tintOf(picture))),
    details_at: new Date().toISOString(),
  };
}
