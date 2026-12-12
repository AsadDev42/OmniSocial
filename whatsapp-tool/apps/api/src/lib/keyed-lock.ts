// Keyed mutual exclusion (Phase 5 QA fix).
// Owner decisions (approve/reject a draft, approve/reject a payment) are
// check-then-act: read the record, refuse if already decided, then act.
// Two simultaneous requests could both pass the check before either saved,
// sending a reply twice or creating two orders for one payment. This lock
// serialises work per key (one draft id, one verification id) so the second
// caller always sees the first caller's saved decision.
// Scope note: this protects the single-process deployment the tool is
// designed for (the rate limiter and event hub are in-process too). A
// multi-process deployment would need a database compare-and-swap instead.

export class KeyedLock {
  private readonly tails = new Map<string, Promise<void>>();

  async run<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(key) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => current);
    this.tails.set(key, tail);
    await previous;
    try {
      return await fn();
    } finally {
      release();
      if (this.tails.get(key) === tail) {
        this.tails.delete(key);
      }
    }
  }
}
