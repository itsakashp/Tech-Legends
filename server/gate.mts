export type GateOptions = {
  /** How many pages may be built at the same time. */
  maxActive: number;
  /** How many requests may wait for a turn; more are turned away at once. */
  maxQueue: number;
  /** How long a request may wait before it is turned away. */
  maxWaitMs: number;
  /** A turn ends after this long even if the page isn't finished, so slow readers can't block the site. */
  maxHoldMs: number;
};

export type Turn = { leave: () => void; refused?: undefined } | { refused: "full" | "timeout" | "gone"; leave?: undefined };

/**
 * Limits how many pages are built at once.
 *
 * Next.js finishes building a page even after the visitor has left, so without a limit a burst of
 * visits piles up in memory until Node runs out of heap. Requests wait here instead, where they cost
 * almost nothing, and are dropped if the visitor leaves before their turn.
 */
export class Gate {
  #options: GateOptions;
  #active = 0;
  #queue: (() => void)[] = [];

  constructor(options: GateOptions) {
    this.#options = options;
  }

  get active() {
    return this.#active;
  }

  get waiting() {
    return this.#queue.length;
  }

  /** Waits for a turn. Call `leave` when the page is built; calling it again does nothing. */
  enter(gone: AbortSignal): Promise<Turn> {
    if (gone.aborted) return Promise.resolve({ refused: "gone" });
    if (this.#active < this.#options.maxActive) return Promise.resolve(this.#start());
    if (this.#queue.length >= this.#options.maxQueue) return Promise.resolve({ refused: "full" });

    return new Promise((resolve) => {
      const settle = (turn: Turn) => {
        clearTimeout(timer);
        gone.removeEventListener("abort", onGone);
        resolve(turn);
      };
      const start = () => settle(this.#start());
      const refuse = (refused: "timeout" | "gone") => {
        this.#queue.splice(this.#queue.indexOf(start), 1);
        settle({ refused });
      };
      const onGone = () => refuse("gone");
      const timer = setTimeout(() => refuse("timeout"), this.#options.maxWaitMs);
      gone.addEventListener("abort", onGone);
      this.#queue.push(start);
    });
  }

  #start(): Turn {
    this.#active++;
    let done = false;
    const leave = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      this.#active--;
      this.#queue.shift()?.();
    };
    const timer = setTimeout(leave, this.#options.maxHoldMs);
    timer.unref();
    return { leave };
  }
}
