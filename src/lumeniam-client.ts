export interface LumeniamClientConfig {
  apiKey: string;
  endpoint: string;
  service?: string;
  environment?: string;
  batchSize?: number;
  flushInterval?: number;
}

interface BrowserLogEntry {
  level: string;
  message: string;
  stackTrace?: string;
  service: string;
  environment: string;
  metadata?: Record<string, unknown>;
}

type RequiredClientConfig = Required<LumeniamClientConfig>;

export class LumeniamClient {
  private buffer: BrowserLogEntry[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly config: RequiredClientConfig;

  constructor(config: LumeniamClientConfig) {
    this.config = {
      service: 'web',
      environment: 'production',
      batchSize: 10,
      flushInterval: 5000,
      ...config,
    };
  }

  init() {
    this.startFlushTimer();
    this.setupGlobalHandlers();
  }

  captureError(error: Error, context?: Record<string, unknown>) {
    this.addEntry('error', error.message, error.stack, context);
  }

  captureMessage(level: string, message: string, meta?: Record<string, unknown>) {
    this.addEntry(level, message, undefined, meta);
  }

  destroy() {
    if (this.timer) clearInterval(this.timer);
    this.flush();
  }

  private setupGlobalHandlers() {
    if (typeof window === 'undefined') return;

    window.addEventListener('error', (event) => {
      this.addEntry('error', event.message, event.error?.stack, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      const message = reason instanceof Error ? reason.message : String(reason);
      const stack = reason instanceof Error ? reason.stack : undefined;
      this.addEntry('error', `Unhandled rejection: ${message}`, stack);
    });
  }

  private addEntry(
    level: string,
    message: string,
    stackTrace?: string,
    metadata?: Record<string, unknown>,
  ) {
    const base: Record<string, unknown> = {
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    };

    this.buffer.push({
      level,
      message,
      stackTrace,
      service: this.config.service,
      environment: this.config.environment,
      metadata: { ...base, ...metadata },
    });

    if (this.buffer.length >= this.config.batchSize) {
      this.flush();
    }
  }

  private startFlushTimer() {
    this.timer = setInterval(() => this.flush(), this.config.flushInterval);
  }

  async flush() {
    if (this.buffer.length === 0) return;
    const batch = [...this.buffer];
    this.buffer = [];

    try {
      await fetch(`${this.config.endpoint}/api/v1/logs/ingest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.config.apiKey,
        },
        body: JSON.stringify({ logs: batch }),
      });
    } catch {
      if (this.buffer.length < 1000) {
        this.buffer.push(...batch);
      }
    }
  }
}
