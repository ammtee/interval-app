import { expect, it } from "vitest";
import { device, isPushService } from "./message";

it("knows the services browsers use", () => {
  for (const address of ["https://fcm.googleapis.com/fcm/send/abc", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-am3p.notify.windows.com/w/?token=x"]) {
    expect(isPushService(address), address).toBe(true);
  }
});
it("refuses to call anywhere else", () => {
  for (const address of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.test/x", "https://evil.test/fcm.googleapis.com", "https://fcm.googleapis.com:8443/x", "https://127.0.0.1/", "https://notify.windows.com.evil.test/", "nonsense"]) {
    expect(isPushService(address), address).toBe(false);
  }
});
it("needs both keys", () => {
  expect(device.safeParse({ endpoint: "https://fcm.googleapis.com/x", keys: { p256dh: "abc" } }).success).toBe(false);
});
