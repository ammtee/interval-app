/* Reminders on the device in your hand. Browser only. */

export type ReminderState = "unsupported" | "blocked" | "off" | "on";

const possible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const current = async () => (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription() ?? null;

const tell = (method: "POST" | "DELETE", body: object) =>
  fetch("/api/reminders", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });

/** What is true now. Tells the server again, so a device it has lost is put back. */
export async function reminderState(): Promise<ReminderState> {
  if (!possible()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const here = await current();
  if (!here || Notification.permission !== "granted") return "off";
  const reply = await tell("POST", here.toJSON()).catch(() => null);
  // No answer changes nothing. A clear no means the address belongs to somebody who signed in before.
  return reply && [400, 409].includes(reply.status) ? "off" : "on";
}

/** Asks for permission, then registers this device. Throws when it could not be saved. */
export async function startReminders(pushKey: string): Promise<ReminderState> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "blocked" : "off";
  const worker = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  await navigator.serviceWorker.ready;
  // Always a new address, so it can never be one that belonged to somebody else.
  await (await worker.pushManager.getSubscription())?.unsubscribe();
  const made = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKey });
  const reply = await tell("POST", made.toJSON()).catch(() => null);
  if (reply?.ok) return "on";
  await made.unsubscribe();
  throw new Error("The device was not saved");
}

/** Ending it in the browser is enough. If the server is not told, it finds out at the next reminder. */
export async function stopReminders(): Promise<void> {
  if (!possible()) return;
  const here = await current();
  if (!here) return;
  await tell("DELETE", { endpoint: here.endpoint }).catch(() => null);
  await here.unsubscribe();
}
