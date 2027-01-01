import type { Budget } from "./budget";

export class BudgetRequestError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Each browser keeps its own revision; the server arbitrates competing devices.
export class BudgetSync {
  private revision = 0;
  private baseline: Budget | null = null;
  getBaseline(): Budget | null {
    return this.baseline ? structuredClone(this.baseline) : null;
  }
  /** The server answered (or refused the session): the last known figures no longer have a say. */
  private answered = false;
  /** Start from the last figures kept on this device, as a tab left open would. False once the server has answered. */
  seed(budget: Budget, revision: number): boolean {
    if (this.answered || this.writing) return false;
    this.revision = revision;
    this.baseline = structuredClone(budget);
    return true;
  }
  /** The revision of the budget last confirmed here, if any. */
  known(): { revision: number } | null {
    return this.baseline ? { revision: this.revision } : null;
  }
  private generation = 0;
  private readSequence = 0;
  private writing = false;
  private request: typeof fetch;
  private readonly timeoutMs: number;
  private readonly ownerId?: string;
  constructor(request: typeof fetch = (...args) => fetch(...args), timeoutMs = 20_000, ownerId?: string) {
    this.timeoutMs = timeoutMs;
    this.ownerId = ownerId;
    // Never invoke Window.fetch as a method of this class (illegal receiver).
    this.request = (...args) => request(...args);
  }

  private async exchange(options: RequestInit) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new BudgetRequestError(
            "La connexion prend trop de temps. Votre saisie est conservée ; vérifiez la synchronisation avant de réessayer.",
            504,
          ),
        );
        controller.abort();
      }, this.timeoutMs);
    });
    try {
      return await Promise.race([
        (async () => {
          const response = await this.request("/api/budget", { ...options, signal: controller.signal });
          const result = await response.json();
          return { response, result };
        })(),
        timeout,
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  invalidateReads(): void {
    this.generation++;
  }

  async load(): Promise<{ budget: Budget | null } | null> {
    if (this.writing) return null;
    const generation = this.generation,
      sequence = ++this.readSequence;
    const current = () => generation === this.generation && sequence === this.readSequence && !this.writing;
    try {
      const { response, result } = await this.exchange({ cache: "no-store" });
      if (!current()) return null;
      if (response.ok || response.status === 401) this.answered = true;
      if (!response.ok)
        throw new BudgetRequestError(result.error || "Impossible de charger votre budget.", response.status);
      if (this.ownerId && result.userId !== this.ownerId)
        throw new BudgetRequestError("La session active a changé. Reconnectez-vous au compte de ces saisies.", 401);
      this.revision = result.revision;
      this.baseline = result.budget ? structuredClone(result.budget) : null;
      return { budget: result.budget };
    } catch (error) {
      if (!current()) return null;
      throw error;
    }
  }

  async save(budget: Budget): Promise<void> {
    if (this.writing) throw new Error("Un enregistrement est déjà en cours.");
    this.writing = true;
    this.generation++;
    try {
      const { response, result } = await this.exchange({
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Pecule-Import-Metadata": "1",
          ...(this.ownerId ? { "X-Pecule-Owner": this.ownerId } : {}),
        },
        body: JSON.stringify({ budget, revision: this.revision }),
      });
      if (!response.ok)
        throw new BudgetRequestError(result.error || "Impossible d’enregistrer votre budget.", response.status);
      this.answered = true;
      this.revision = result.revision;
      this.baseline = structuredClone(budget);
    } finally {
      this.writing = false;
    }
  }
}
