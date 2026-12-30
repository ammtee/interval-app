import type { Here } from "@/lib/domain/here";

type Heard = { heard: () => void; here: (others: Here[]) => void; left: (visit: string) => void };
type Message =
  | { type: "hello"; from: string }
  | { type: "here"; from: string; here: Here | null }
  | { type: "together" | "left"; from: string; visit?: string };

/**
 * Stands in for the live connection on sample titles, between two windows of one browser. With
 * npm run dev:sample, open Watch together in both and be both people.
 */
export function sampleLink({ heard, here, left }: Heard) {
  const channel = new BroadcastChannel("interval-sample");
  const from = String(Math.random());
  const others = new Map<string, Here>();
  let mine: Here | null = null;
  const send = (message: Message) => channel.postMessage(message);
  const say = (now: Here | null) => {
    mine = now;
    send({ type: "here", from, here: mine });
  };
  const gone = () => send({ type: "here", from, here: null });

  channel.onmessage = ({ data }: MessageEvent<Message>) => {
    if (data.type === "hello") {
      if (mine) say(mine);
    } else if (data.type === "here") {
      if (data.here) others.set(data.from, data.here);
      else others.delete(data.from);
      here([...others.values()]);
    } else if (data.type === "left") left(data.visit ?? "");
    else heard();
  };
  window.addEventListener("pagehide", gone);
  send({ type: "hello", from });

  return {
    say,
    tell: (event: string, payload?: object) => {
      if (event === "together" || event === "left") send({ type: event, from, ...payload });
    },
    close: () => {
      window.removeEventListener("pagehide", gone);
      gone();
      channel.close();
    },
  };
}
