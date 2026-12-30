import { useCallback, useEffect, useRef } from "react";

type Heard = {
  /** These titles changed, or anything may have. */
  onTitles: (ids: string[] | "all") => void;
  /** A swipe night began, or had a match. */
  onSwipe: () => void;
};
type Row = Record<string, unknown>;
type Message = { new: Row; old: Row };

/** What the phones tell each other themselves. It names no title and carries no answer. */
const matched = "match";

/**
 * Listens for what the other person does. A message only says what to fetch again, so a lost or
 * repeated one does no harm, and everything is fetched again whenever the connection comes back.
 */
export function useLive(listId: string | null, heard: Heard) {
  const latest = useRef(heard);
  useEffect(() => {
    latest.current = heard;
  }, [heard]);
  const tell = useRef<(event: string) => void>(() => {});

  useEffect(() => {
    if (listId === null) return;
    let over = false;
    let leave = () => {};

    void (async () => {
      const { browserClient } = await import("@/lib/supabase/browser");
      const client = browserClient();
      await client.realtime.setAuth();
      if (over) return;

      const about = (column: string) => (message: Message) => {
        const id = message.new[column] ?? message.old[column];
        latest.current.onTitles(typeof id === "string" ? [id] : "all");
      };
      const on = { event: "*", schema: "public" } as const;
      const channel = client
        .channel(`list:${listId}`, { config: { private: true, postgres_changes_options: { wait: true } } })
        .on("postgres_changes", { ...on, table: "titles" }, about("id"))
        .on("postgres_changes", { ...on, table: "wants" }, about("title_id"))
        .on("postgres_changes", { ...on, table: "progress" }, about("title_id"))
        .on("postgres_changes", { ...on, table: "list_members" }, () => {
          latest.current.onTitles("all");
          // A pile ends when one of the two leaves.
          latest.current.onSwipe();
        })
        .on("postgres_changes", { ...on, event: "INSERT", table: "swipe_rounds" }, () => latest.current.onSwipe())
        .on("broadcast", { event: matched }, () => latest.current.onSwipe())
        // After every reconnection too. Whatever was said meanwhile was missed.
        .subscribe((status) => {
          if (status !== "SUBSCRIBED") return;
          latest.current.onTitles("all");
          latest.current.onSwipe();
        });
      tell.current = (event) => void channel.send({ type: "broadcast", event, payload: {} });
      leave = () => void client.removeChannel(channel);
    })().catch(() => {
      // Without live updates the app still works, and fetches again when it comes to the front.
    });

    return () => {
      over = true;
      tell.current = () => {};
      leave();
    };
  }, [listId]);

  // A phone in a pocket hears nothing.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== "visible") return;
      latest.current.onTitles("all");
      latest.current.onSwipe();
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
    };
  }, []);

  /** Lets the other phone know there is a match to look up. */
  return useCallback(() => tell.current(matched), []);
}
