import { EventContext } from './types/event-bus.type';

export interface EventTrace {
  id: string;
  channel: string;
  sender?: string;
  timestamp: number;
  duration?: number;
  middlewares: string[];
  handlersCount: number;
  blocked: boolean;
  error?: string;
  payload?: any;
}

/**
 * Event Tracer - provides observability into EventBus operations
 * Tracks event flow through middlewares and handlers for debugging
 */
export class EventTracer {
  private traces: EventTrace[] = [];
  private maxTraces = 1000; // Keep last 1000 events
  private enabled = false;

  /**
   * Enable/disable tracing (performance impact when enabled)
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.traces = [];
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Start tracing an event
   */
  startTrace(ctx: EventContext, payload?: any): string {
    if (!this.enabled) return '';

    const traceId = `${ctx.channel}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const trace: EventTrace = {
      id: traceId,
      channel: ctx.channel,
      sender: ctx.sender,
      timestamp: ctx.timestamp,
      middlewares: [],
      handlersCount: 0,
      blocked: false,
      payload,
    };

    this.traces.push(trace);

    // Keep only last N traces
    if (this.traces.length > this.maxTraces) {
      this.traces.shift();
    }

    return traceId;
  }

  /**
   * Record middleware execution
   */
  recordMiddleware(traceId: string, middlewareName: string): void {
    if (!this.enabled || !traceId) return;

    const trace = this.traces.find(t => t.id === traceId);
    if (trace) {
      trace.middlewares.push(middlewareName);
    }
  }

  /**
   * Record handler execution
   */
  recordHandler(traceId: string): void {
    if (!this.enabled || !traceId) return;

    const trace = this.traces.find(t => t.id === traceId);
    if (trace) {
      trace.handlersCount++;
    }
  }

  /**
   * Record event blocked by middleware
   */
  recordBlocked(traceId: string, middlewareName: string): void {
    if (!this.enabled || !traceId) return;

    const trace = this.traces.find(t => t.id === traceId);
    if (trace) {
      trace.blocked = true;
      trace.middlewares.push(`BLOCKED: ${middlewareName}`);
    }
  }

  /**
   * Record error during event processing
   */
  recordError(traceId: string, error: Error): void {
    if (!this.enabled || !traceId) return;

    const trace = this.traces.find(t => t.id === traceId);
    if (trace) {
      trace.error = error.message;
    }
  }

  /**
   * Finish trace and record duration
   */
  finishTrace(traceId: string): void {
    if (!this.enabled || !traceId) return;

    const trace = this.traces.find(t => t.id === traceId);
    if (trace) {
      trace.duration = Date.now() - trace.timestamp;
    }
  }

  /**
   * Get all traces
   */
  getTraces(): EventTrace[] {
    return [...this.traces];
  }

  /**
   * Get traces for specific channel
   */
  getTracesForChannel(channel: string): EventTrace[] {
    return this.traces.filter(t => t.channel === channel);
  }

  /**
   * Get blocked events
   */
  getBlockedEvents(): EventTrace[] {
    return this.traces.filter(t => t.blocked);
  }

  /**
   * Get events with errors
   */
  getErrorEvents(): EventTrace[] {
    return this.traces.filter(t => t.error);
  }

  /**
   * Get slow events (> threshold ms)
   */
  getSlowEvents(thresholdMs = 100): EventTrace[] {
    return this.traces.filter(t => t.duration && t.duration > thresholdMs);
  }

  /**
   * Clear all traces
   */
  clear(): void {
    this.traces = [];
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalEvents: number;
    blockedEvents: number;
    errorEvents: number;
    avgDuration: number;
    channelCounts: Record<string, number>;
  } {
    const channelCounts: Record<string, number> = {};
    let totalDuration = 0;
    let durationCount = 0;

    for (const trace of this.traces) {
      channelCounts[trace.channel] = (channelCounts[trace.channel] || 0) + 1;
      if (trace.duration) {
        totalDuration += trace.duration;
        durationCount++;
      }
    }

    return {
      totalEvents: this.traces.length,
      blockedEvents: this.traces.filter(t => t.blocked).length,
      errorEvents: this.traces.filter(t => t.error).length,
      avgDuration: durationCount > 0 ? totalDuration / durationCount : 0,
      channelCounts,
    };
  }
}
