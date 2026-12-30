import { z } from "zod";

/** What a notification says. Encrypted for one device, so the push service cannot read it. */
export type PushMessage = {
  title: string;
  body: string;
  picture: string | null;
  /** The page a tap opens. */
  path: string;
  /** A second one with the same tag takes the place of the first. */
  tag: string;
};

/** Only the services browsers really use, so our server is never made to call anywhere else. */
const services = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com", ".push.apple.com", ".notify.windows.com"];

export function isPushService(address: string): boolean {
  if (!URL.canParse(address)) return false;
  const { protocol, hostname, port, username } = new URL(address);
  return protocol === "https:" && port === "" && username === "" &&
    services.some((service) => (service.startsWith(".") ? hostname.endsWith(service) : hostname === service));
}

const key = z.string().regex(/^[A-Za-z0-9_-]+=*$/).max(200);

/** A browser's own description of itself, from PushSubscription.toJSON(). */
export const device = z.object({
  endpoint: z.string().max(1000).refine(isPushService),
  keys: z.object({ p256dh: key, auth: key }),
});
export type Device = z.infer<typeof device>;
