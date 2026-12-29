/** Runs asynchronous checks with bounded concurrency and stops at the first failure. */
export async function validateChangesAsync(checks, signal, concurrency = 8) {
  let next = 0, failed = false;
  const run = async () => {
    while (next < checks.length && !failed && !signal.aborted) {
      const check = checks[next++];
      try {
        const message = await check(signal);
        if (message) throw new Error(message);
      } catch (cause) {failed = true; throw cause;}
    }
  };
  await Promise.all(Array.from({length: Math.min(concurrency, checks.length)}, run));
}
