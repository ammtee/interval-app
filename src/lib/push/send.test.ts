import { expect, it, vi } from "vitest";
import { sendPush } from "./send";

const call = vi.hoisted(() => vi.fn());
vi.mock("web-push", () => ({ sendNotification: call, WebPushError: class extends Error {} }));

it("never calls an address that is not a push service", async () => {
  const device = { endpoint: "https://example.com/inside", p256dh: "a", auth: "b" };
  const message = { title: "", body: "", picture: null, path: "/", tag: "" };
  expect(await sendPush(device, message, 60)).toBe("gone");
  expect(call).not.toHaveBeenCalled();
});
