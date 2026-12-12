// Job queue — interface + in-memory stub.
// Outgoing messages, AI drafts and media processing run as background jobs so
// a slow step never blocks a webhook response and nothing is lost on restart
// once the Redis-backed implementation lands (Phase 2, BullMQ on REDIS_URL).
// The skeleton uses an in-process queue with the same surface.

export type JobName =
  | "message.send"
  | "message.processInbound"
  | "ai.draftReply"
  | "media.download"
  | "payment.verify";

export interface Job<T = unknown> {
  id: string;
  name: JobName;
  data: T;
  attempts: number;
}

export type JobHandler<T = unknown> = (job: Job<T>) => Promise<void>;

export interface JobQueue {
  add<T>(name: JobName, data: T): Promise<Job<T>>;
  process<T>(name: JobName, handler: JobHandler<T>): void;
  /** Number of jobs waiting (in-memory stub: exact; Redis impl: approximate). */
  size(): number;
}

export class InMemoryQueue implements JobQueue {
  private readonly handlers = new Map<JobName, JobHandler>();
  private readonly waiting: Job[] = [];
  private counter = 0;

  async add<T>(name: JobName, data: T): Promise<Job<T>> {
    this.counter += 1;
    const job: Job<T> = { id: `job-${this.counter}`, name, data, attempts: 0 };
    const handler = this.handlers.get(name);
    if (handler) {
      job.attempts += 1;
      void handler(job as Job).catch((err) => {
        console.error(`[queue] job ${job.id} (${name}) failed`, err);
      });
    } else {
      this.waiting.push(job as Job);
    }
    return job;
  }

  process<T>(name: JobName, handler: JobHandler<T>): void {
    this.handlers.set(name, handler as JobHandler);
    // Drain anything queued before the handler was registered.
    for (let i = this.waiting.length - 1; i >= 0; i -= 1) {
      if (this.waiting[i].name === name) {
        const [job] = this.waiting.splice(i, 1);
        void this.add(job.name, job.data);
      }
    }
  }

  size(): number {
    return this.waiting.length;
  }
}
