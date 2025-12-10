/**
 * Task Scheduler
 * Manages task execution timing and prioritization
 */

export type TaskPriority = 'immediate' | 'high' | 'normal' | 'low' | 'idle';

export interface ScheduledTask {
  id: number;
  fn: () => void;
  priority: TaskPriority;
  deadline?: number;
}

export class Scheduler {
  private tasks: Map<number, ScheduledTask> = new Map();
  private taskIdCounter = 0;
  private frameCallbacks: Set<(time: number) => void> = new Set();
  private isProcessingFrame = false;

  /**
   * Throttle - limits function execution to once per specified time
   */
  throttle<T extends (...args: unknown[]) => void>(
    fn: T,
    delay: number,
  ): (...args: Parameters<T>) => void {
    let lastCall = 0;
    let timeoutId: number | null = null;

    return (...args: Parameters<T>) => {
      const now = Date.now();

      if (now - lastCall >= delay) {
        lastCall = now;
        fn(...args);
      } else {
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
        }
        timeoutId = window.setTimeout(
          () => {
            lastCall = Date.now();
            fn(...args);
          },
          delay - (now - lastCall),
        );
      }
    };
  }

  /**
   * Debounce - delays function execution until after specified time has elapsed
   * since the last time it was invoked
   */
  debounce<T extends (...args: unknown[]) => void>(
    fn: T,
    delay: number,
  ): (...args: Parameters<T>) => void {
    let timeoutId: number | null = null;

    return (...args: Parameters<T>) => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }

      timeoutId = window.setTimeout(() => {
        fn(...args);
      }, delay);
    };
  }

  /**
   * Schedule a task with priority
   */
  scheduleTask(fn: () => void, priority: TaskPriority = 'normal', deadline?: number): number {
    const id = ++this.taskIdCounter;
    const task: ScheduledTask = { id, fn, priority, deadline };

    this.tasks.set(id, task);
    this.processTaskQueue();

    return id;
  }

  /**
   * Cancel a scheduled task
   */
  cancelTask(taskId: number): void {
    this.tasks.delete(taskId);
  }

  /**
   * Process task queue based on priority
   */
  private processTaskQueue(): void {
    if (this.tasks.size === 0) return;

    const now = Date.now();
    const sortedTasks = Array.from(this.tasks.values()).sort((a, b) => {
      // Priority order: immediate > high > normal > low > idle
      const priorityOrder = { immediate: 0, high: 1, normal: 2, low: 3, idle: 4 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    for (const task of sortedTasks) {
      // Check if task has expired deadline
      if (task.deadline && now > task.deadline) {
        this.tasks.delete(task.id);
        continue;
      }

      // Execute based on priority
      if (task.priority === 'immediate') {
        this.tasks.delete(task.id);
        task.fn();
      } else if (task.priority === 'high') {
        this.tasks.delete(task.id);
        Promise.resolve().then(() => task.fn());
      } else if (task.priority === 'idle') {
        this.tasks.delete(task.id);
        this.requestIdleCallback(() => task.fn());
      } else {
        this.tasks.delete(task.id);
        setTimeout(() => task.fn(), 0);
      }
    }
  }

  /**
   * Request idle callback (fallback for browsers without native support)
   */
  requestIdleCallback(callback: () => void): number {
    if ('requestIdleCallback' in window) {
      return window.requestIdleCallback(() => callback());
    }

    // Fallback: use setTimeout
    return setTimeout(() => callback(), 1) as unknown as number;
  }

  /**
   * Schedule a callback to run on next animation frame
   */
  requestAnimationFrame(callback: (time: number) => void): void {
    this.frameCallbacks.add(callback);

    if (!this.isProcessingFrame) {
      this.isProcessingFrame = true;
      requestAnimationFrame(time => this.processFrameCallbacks(time));
    }
  }

  /**
   * Cancel an animation frame callback
   */
  cancelAnimationFrame(callback: (time: number) => void): void {
    this.frameCallbacks.delete(callback);
  }

  /**
   * Process all frame callbacks
   */
  private processFrameCallbacks(time: number): void {
    const callbacks = Array.from(this.frameCallbacks);
    this.frameCallbacks.clear();

    for (const callback of callbacks) {
      callback(time);
    }

    this.isProcessingFrame = false;

    // Schedule next frame if there are still callbacks
    if (this.frameCallbacks.size > 0) {
      this.isProcessingFrame = true;
      requestAnimationFrame(time => this.processFrameCallbacks(time));
    }
  }

  /**
   * Batch multiple operations into a single frame
   */
  batchUpdates(operations: Array<() => void>): void {
    this.requestAnimationFrame(() => {
      for (const op of operations) {
        op();
      }
    });
  }

  /**
   * Create a rate-limited version of a function
   */
  rateLimit<T extends (...args: unknown[]) => void>(
    fn: T,
    maxCalls: number,
    timeWindow: number,
  ): T {
    let calls: number[] = [];

    return ((...args: Parameters<T>) => {
      const now = Date.now();

      // Remove calls outside the time window
      calls = calls.filter(time => now - time < timeWindow);

      if (calls.length < maxCalls) {
        calls.push(now);
        fn(...args);
      }
    }) as T;
  }

  /**
   * Clear all scheduled tasks
   */
  clearAll(): void {
    this.tasks.clear();
    this.frameCallbacks.clear();
  }
}
