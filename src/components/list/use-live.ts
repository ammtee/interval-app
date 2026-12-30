import { useEffect, useMemo, useRef } from "react";
import type { Here } from "@/lib/domain/here";
import { sampleLink } from "@/lib/sample/link";

type Heard = {
  /** These titles changed, or anything may have. */
  onTitles: (ids: string[] | "all") => void;
  /** A swipe night began, or had a match. */
  onSwipe: () => void;
  /** Watch together began, played, paused or ended. */
  onTogether: () => void;
  /** Where the other person is in Watch together, and whether they are ready. */
  onHere: (others: Here[]) => void;
  /** They closed Watch together themselves, rather than losing the connection. */
  onLeft: (visit: string) => void;
};
type Row = Record<string, unknown>;
type Message = { new: Row; old: Row };

/** What the phones tell each other themselves. It names no title and carries no answer. */
const matched = "match";
const together = "together";
const left = "left";

const isHere = (value: object): value is Here & { presence_ref: string } =>
  "visit" in value && typeof value.visit === "string" &&
  "title" in value && typeof value.title === "string" &&
  "ready" in value && typeof value.ready === "boolean";

/**
 * Listens for what the other person does. A message only says what to fetch again, so a lost or
 * repeated one does no harm, and everything is fetched again whenever the connection comes back.
 */
export function useLive(listId: string | null, heard: Heard) {
  const latest = useRef(heard);
  useEffect(() => {
    latest.current = heard;
  }, [heard]);
  const tell = useRef<(event: string, payload?: object) => void>(() => {});
  /** Where this phone is, said again after every reconnection. */
  const here = useRef<Here | null>(null);
  const sayHere = useRef(() => {});

  useEffect(() => {
    if (listId === null) {
      // Sample titles have no other phone, but a second window can stand in for it.
      const link = sampleLink({
        heard: () => latest.current.onTogether(),
        here: (others) => latest.current.onHere(others),
        left: (visit) => latest.current.onLeft(visit),
      });
      tell.current = (event, payload) => link.tell(event, payload);
      sayHere.current = () => link.say(here.current);
      sayHere.current();
      return () => {
        tell.current = () => {};
        sayHere.current = () => {};
        link.close();
      };
    }
    let over = false;
    let leave = () => {};

    void (async () => {
      const { browserClient } = await import("@/lib/supabase/browser");
      const client = browserClient();
      await client.realtime.setAuth();
      const me = (await client.auth.getSession()).data.session?.user.id;
      if (over) return;

      const about = (column: string) => (message: Message) => {
        const id = message.new[column] ?? message.old[column];
        latest.current.onTitles(typeof id === "string" ? [id] : "all");
      };
      const on = { event: "*", schema: "public" } as const;
      const channel = client
        .channel(`list:${listId}`, {
          config: { private: true, postgres_changes_options: { wait: true }, ...(me && { presence: { key: me } }) },
        })
        .on("postgres_changes", { ...on, table: "titles" }, about("id"))
        .on("postgres_changes", { ...on, table: "wants" }, about("title_id"))
        .on("postgres_changes", { ...on, table: "progress" }, about("title_id"))
        .on("postgres_changes", { ...on, table: "list_members" }, () => {
          latest.current.onTitles("all");
          // A pile ends when one of the two leaves.
          latest.current.onSwipe();
        })
        .on("postgres_changes", { ...on, event: "INSERT", table: "swipe_rounds" }, () => latest.current.onSwipe())
        .on("postgres_changes", { ...on, table: "watch_sessions" }, () => latest.current.onTogether())
        .on("broadcast", { event: matched }, () => latest.current.onSwipe())
        .on("broadcast", { event: together }, () => latest.current.onTogether())
        .on("broadcast", { event: left }, ({ payload }) => {
          if (typeof payload?.visit === "string") latest.current.onLeft(payload.visit);
        })
        .on("presence", { event: "sync" }, () => {
          // Your own other devices are here under your own id.
          const others = Object.entries(channel.presenceState()).filter(([person]) => person !== me);
          latest.current.onHere(others.flatMap(([, entries]) => entries.filter((entry) => isHere(entry))));
        })
        // After every reconnection too. Whatever was said meanwhile was missed.
        .subscribe((status) => {
          if (status !== "SUBSCRIBED") return;
          latest.current.onTitles("all");
          latest.current.onSwipe();
          latest.current.onTogether();
          if (here.current) sayHere.current();
        });
      tell.current = (event, payload = {}) => void channel.send({ type: "broadcast", event, payload });
      sayHere.current = () => void (here.current ? channel.track(here.current) : channel.untrack());
      leave = () => void client.removeChannel(channel);
    })().catch(() => {
      // Without live updates the app still works, and fetches again when it comes to the front.
    });

    return () => {
      over = true;
      tell.current = () => {};
      sayHere.current = () => {};
      leave();
    };
  }, [listId]);

  // A phone in a pocket hears nothing.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== "visible") return;
      latest.current.onTitles("all");
      latest.current.onSwipe();
      latest.current.onTogether();
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
    };
  }, []);

  return useMemo(
    () => ({
      /** Lets the other phone know there is a match to look up. */
      tellMatch: () => tell.current(matched),
      /** Lets it know that Watch together changed. The database says so too, a little later. */
      tellTogether: () => tell.current(together),
      /** Says where this phone is, or with null, that this visit is over. */
      say: (visit: string, now: Here | null) => {
        if (now === null) {
          if (here.current?.visit !== visit) return;
          tell.current(left, { visit });
        }
        here.current = now;
        sayHere.current();
      },
    }),
    [],
  );
}
