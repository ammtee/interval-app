/*
 * What the reminders would say on a day, without sending any: npm run remind -- --day 2027-04-01
 * Goes by the dates known now. Only people who turned reminders on are counted.
 */
import { planReminders } from "../src/lib/daily/reminders.ts";
import { dayOf } from "../src/lib/domain/release.ts";
import { openList } from "./list.ts";

const asked = process.argv.indexOf("--day");
const day = asked === -1 ? dayOf(Date.now()) : (process.argv[asked + 1] ?? "");
const at = /^\d{4}-\d\d-\d\d$/.test(day) ? Date.parse(`${day}T18:00:00+03:00`) : NaN;
if (Number.isNaN(at)) {
  console.error("Write the day like this: npm run remind -- --day 2027-04-01");
  process.exit(1);
}
const people = await planReminders(openList(), at);
if (people.length === 0) console.log("Nobody has turned reminders on yet.");
people.forEach(({ devices, reminders }, index) => {
  console.log(`Person ${index + 1}, on ${devices.length} ${devices.length === 1 ? "device" : "devices"}, on ${day}:`);
  if (reminders.length === 0) console.log("  nothing");
  for (const { title, body } of reminders) console.log(`  ${title}. ${body}`);
});
