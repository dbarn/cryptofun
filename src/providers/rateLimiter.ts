export class RateLimiter {
  private readonly timestamps: number[] = [];
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private readonly maxRequests: number, intervalSeconds: number) {
    this.intervalMs = intervalSeconds * 1000;
  }

  private readonly intervalMs: number;

  schedule<T>(task: () => Promise<T>): Promise<T> {
    const run = async () => {
      await this.waitForAvailability();
      const now = Date.now();
      this.timestamps.push(now);
      const result = await task();
      return result;
    };

    this.chain = this.chain.then(run, run);
    return this.chain as Promise<T>;
  }

  private async waitForAvailability(): Promise<void> {
    while (true) {
      const now = Date.now();
      while (this.timestamps.length > 0 && now - this.timestamps[0] >= this.intervalMs) {
        this.timestamps.shift();
      }

      if (this.timestamps.length < this.maxRequests) {
        return;
      }

      const earliest = this.timestamps[0];
      const waitTime = this.intervalMs - (now - earliest);
      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }
  }
}
