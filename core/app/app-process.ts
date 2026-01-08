import { AppDefinition } from './app-definition';

export class AppProcess {
  private destroyCallback?: () => void;
  private errorHandler?: (error: Error) => void;

  constructor(
    public readonly pid: number,
    public readonly def: AppDefinition,
    private readonly entry: (api: any, payload?: any) => void,
  ) {}

  /**
   * Set error handler for uncaught errors
   */
  setErrorHandler(handler: (error: Error) => void) {
    this.errorHandler = handler;
  }

  start(api: any, payload?: any) {
    try {
      const result = this.entry(api, payload);

      // Handle async entry functions
      if (result instanceof Promise) {
        result.catch(err => {
          console.error(`[AppProcess] Error in async app ${this.def.id}:`, err);

          // Call error handler if available
          if (this.errorHandler) {
            this.errorHandler(err);
          }
        });
      }
    } catch (err) {
      console.error(`[AppProcess] Error starting app ${this.def.id}:`, err);

      // Call error handler if available
      if (this.errorHandler) {
        this.errorHandler(err as Error);
      }
    }
  }

  setDestroyCallback(callback: () => void) {
    this.destroyCallback = callback;
  }

  destroy() {
    if (this.destroyCallback) {
      this.destroyCallback();
    }
  }
}
