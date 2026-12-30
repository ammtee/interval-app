/**
 * Runs the work a few at a time, and says how many went wrong. Nothing new is started after the
 * deadline, so what is left waits for the next day.
 */
export async function fewAtOnce<Item>(
  items: Item[],
  atOnce: number,
  work: (item: Item) => Promise<void>,
  deadline = Infinity,
): Promise<{ done: number; failed: number }> {
  let next = 0;
  let done = 0;
  let failed = 0;
  await Promise.all(Array.from({ length: atOnce }, async () => {
    while (next < items.length && Date.now() < deadline) {
      const item = items[next++];
      try {
        await work(item);
        done += 1;
      } catch (error) {
        failed += 1;
        console.error("Failed:", (error as Error).message);
      }
    }
  }));
  return { done, failed };
}
