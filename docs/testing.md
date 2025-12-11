# Testing Guide

## Overview

WebOS uses **[Vitest](https://vitest.dev/)** as its testing framework. Vitest provides a fast, modern testing experience with first-class TypeScript support and seamless Vite integration.

## Running Tests

```bash
# Run all tests once
npm test

# Run tests in watch mode (auto-rerun on changes)
npm run test:watch

# Run tests with UI dashboard
npm run test:ui

# Generate coverage report
npm run test:coverage
```

## Test Structure

Tests are located in the `tests/` directory, mirroring the source structure:

```
tests/
  core/
    scheduler.test.ts        # Scheduler unit tests
    event-bus.test.ts        # EventBus unit tests
    process-manager.test.ts  # ProcessManager unit tests
  ui/
    ...
  fs/
    ...
```

## Writing Tests

### Basic Test Structure

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MyClass } from '@core/path/to/module';

describe('MyClass', () => {
  let instance: MyClass;

  beforeEach(() => {
    instance = new MyClass();
  });

  describe('myMethod', () => {
    it('should do something', () => {
      const result = instance.myMethod('input');
      expect(result).toBe('expected');
    });

    it('should handle edge cases', () => {
      expect(() => instance.myMethod(null)).toThrow();
    });
  });
});
```

### Mocking Functions

```typescript
import { vi } from 'vitest';

// Create a mock function
const mockFn = vi.fn();

// Mock with return value
const mockFn = vi.fn(() => 'result');

// Check calls
expect(mockFn).toHaveBeenCalledTimes(1);
expect(mockFn).toHaveBeenCalledWith('arg1', 'arg2');
```

### Testing Async Code

```typescript
it('should handle async operations', async () => {
  const result = await asyncFunction();
  expect(result).toBe('expected');
});
```

### Fake Timers

```typescript
import { vi, beforeEach, afterEach } from 'vitest';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('should throttle function calls', () => {
  const fn = vi.fn();
  const throttled = throttle(fn, 100);

  throttled();
  throttled();
  throttled();

  expect(fn).toHaveBeenCalledTimes(1);

  vi.advanceTimersByTime(100);
  expect(fn).toHaveBeenCalledTimes(1);
});
```

## Test Configuration

### vitest.config.ts

```typescript
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      globals: true,
      environment: 'happy-dom',
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
      },
    },
  }),
);
```

### Path Aliases

Tests use the same path aliases as the main codebase:

```typescript
import { Kernel } from '@core/kernel/kernel';
import { WindowManager } from '@ui/windowing/window-manager';
import { VFS } from '@fs/vfs/vfs';
```

These are configured in `tsconfig.test.json` and automatically resolved by Vitest.

## Coverage

Generate and view coverage reports:

```bash
npm run test:coverage
```

Coverage reports are generated in `coverage/` directory:

- `coverage/index.html` - HTML report (open in browser)
- `coverage/lcov.info` - LCOV format (for CI integration)

### Coverage Goals

| Component      | Target | Status  |
| -------------- | ------ | ------- |
| Core Kernel    | 80%    | ✅ 100% |
| EventBus       | 80%    | ✅ 100% |
| ProcessManager | 80%    | ✅ 100% |
| Scheduler      | 80%    | ✅ 92%  |
| VFS            | 70%    | ⏳ TODO |
| UI Framework   | 60%    | ⏳ TODO |
| Window Manager | 70%    | ⏳ TODO |

## Current Test Coverage

### ✅ Completed

**Scheduler** (`tests/core/scheduler.test.ts`)

- ✅ throttle - frequency limiting, argument passing
- ✅ debounce - delayed execution, timer reset
- ✅ scheduleTask - immediate execution, task ID generation
- ✅ batchUpdates - operation batching
- ✅ rateLimit - call limiting within time windows
- ⚠️ cancelTask - skipped (requires Scheduler refactoring)
- ⚠️ deadline handling - skipped (requires timer ID tracking)
- ⚠️ clearAll - skipped (doesn't cancel active timers)

**EventBus** (`tests/core/event-bus.test.ts`)

- ✅ on/emit - handler registration and invocation
- ✅ off - handler removal
- ✅ middleware - execution pipeline
- ✅ async handlers - promise handling
- ✅ security - kernel channel isolation

**ProcessManager** (`tests/core/process-manager.test.ts`)

- ✅ startProcess - PID generation, auto-increment
- ✅ stopProcess - cleanup and removal
- ✅ list - process enumeration
- ✅ lifecycle - start/stop callbacks

## Best Practices

### 1. Test Behavior, Not Implementation

❌ **Bad:**

```typescript
it('should have tasks Map', () => {
  expect(scheduler.tasks).toBeDefined();
});
```

✅ **Good:**

```typescript
it('should schedule and execute task', () => {
  const fn = vi.fn();
  scheduler.scheduleTask(fn, 'normal');
  vi.runAllTimers();
  expect(fn).toHaveBeenCalled();
});
```

### 2. Use Descriptive Test Names

```typescript
// ❌ Bad
it('works', () => { ... });

// ✅ Good
it('should throttle function calls to once per interval', () => { ... });
```

### 3. Arrange-Act-Assert Pattern

```typescript
it('should add two numbers', () => {
  // Arrange
  const calculator = new Calculator();

  // Act
  const result = calculator.add(2, 3);

  // Assert
  expect(result).toBe(5);
});
```

### 4. Test Edge Cases

```typescript
describe('divide', () => {
  it('should divide two numbers', () => {
    expect(calculator.divide(10, 2)).toBe(5);
  });

  it('should throw when dividing by zero', () => {
    expect(() => calculator.divide(10, 0)).toThrow('Division by zero');
  });

  it('should handle negative numbers', () => {
    expect(calculator.divide(-10, 2)).toBe(-5);
  });
});
```

### 5. Keep Tests Independent

```typescript
// ❌ Bad - tests depend on each other
let sharedState: any;

it('test 1', () => {
  sharedState = doSomething();
});

it('test 2', () => {
  expect(sharedState).toBeDefined();
});

// ✅ Good - each test is independent
it('test 1', () => {
  const state = doSomething();
  expect(state).toBeDefined();
});

it('test 2', () => {
  const state = doSomething();
  expect(state).toBeDefined();
});
```

## Continuous Integration

Tests run automatically on every push and pull request via GitHub Actions:

```yaml
# .github/workflows/ci.yml
- name: Run tests
  run: npm test

- name: Generate coverage
  run: npm run test:coverage
```

## Known Limitations

### Scheduler Implementation

The current Scheduler implementation has limitations with task cancellation and deadline handling:

1. **cancelTask()** - Removes task from internal Map but doesn't cancel scheduled timers
2. **deadline** - Checked on execution but task is already scheduled via setTimeout
3. **clearAll()** - Clears task Map but active timers continue

These are marked as skipped tests and require refactoring the Scheduler to:

- Store timer IDs for cancellation
- Wrap setTimeout/RAF/requestIdleCallback with cancellation support
- Implement proper deadline checking before execution

## Next Steps

1. **Add VFS Tests**
   - File CRUD operations
   - Path resolution
   - Mount points
   - Permissions

2. **Add UI Framework Tests**
   - Component lifecycle
   - Reactive signals
   - DOM rendering
   - Event handling

3. **Add Window Manager Tests**
   - Window creation/destruction
   - Focus management
   - Z-index ordering
   - Drag and drop

4. **Integration Tests**
   - App lifecycle
   - IPC communication
   - Service initialization
   - Boot sequence

5. **E2E Tests**
   - User workflows
   - App interactions
   - System behavior

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Mock Service Worker](https://mswjs.io/) - API mocking
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)
