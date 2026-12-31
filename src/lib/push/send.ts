import { sendNotification, WebPushError } from "web-push";
import { keptSize } from "../offline/names.ts";
import { isPushService, type PushMessage } from "./message.ts";

/* Server only. Also run by scripts, so it cannot import "server-only". */

export type SavedDevice = { endpoint: string; p256dh: string; auth: string };
/** Gone: the person removed the app or its permission, so the device can be forgotten. */
export type Sent = "sent" | "gone" | "failed";

function vapidDetails() {
  const need = (name: string, value: string | undefined): string => {
    if (!value) throw new Error(`${name} is missing`);
    return value;
  };
  return {
    subject: need("VAPID_SUBJECT", process.env.VAPID_SUBJECT),
    publicKey: need("NEXT_PUBLIC_VAPID_PUBLIC_KEY", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
    privateKey: need("VAPID_PRIVATE_KEY", process.env.VAPID_PRIVATE_KEY),
  };
}

/** Never logs the address of a device, which is all anybody would need to find it. */
export async function sendPush(to: SavedDevice, message: PushMessage, seconds: number): Promise<Sent> {
  // The database refuses these too. No device is lost by forgetting one.
  if (!isPushService(to.endpoint)) return "gone";
  const details = vapidDetails();
  const payload = JSON.stringify({ ...message, picture: message.picture && keptSize(message.picture) });
  try {
    await sendNotification({ endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } }, payload, {
      vapidDetails: details,
      // After this it is no longer true, so a phone that was off is not told.
      TTL: seconds,
      urgency: "high",
      timeout: 10_000,
    });
    return "sent";
  } catch (error) {
    const status = error instanceof WebPushError ? error.statusCode : null;
    if (status === 404 || status === 410) return "gone";
    console.error("A push was not accepted:", status ?? "no answer");
    return "failed";
  }
}
