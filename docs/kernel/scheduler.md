# Scheduler

The Scheduler is a core kernel service that manages task execution timing and prioritization.

## Features

- **Throttle** - Limit function execution frequency
- **Debounce** - Delay execution until after a quiet period
- **Task Priority** - Queue tasks with different priorities
- **Frame Scheduling** - Sync with requestAnimationFrame
- **Idle Callbacks** - Execute during browser idle time
- **Rate Limiting** - Limit calls within a time window
- **Batch Updates** - Group operations into a single frame

## Usage

### Getting the Scheduler

```typescript
const scheduler = await kernel.getService<Scheduler>('scheduler');
```

### Throttle

Limit how often a function can be called:

```typescript
const throttledScroll = scheduler.throttle(() => {
  console.log('Scroll handler');
}, 100); // Max once per 100ms

window.addEventListener('scroll', throttledScroll);
```

### Debounce

Delay execution until after user stops typing/clicking:

```typescript
const debouncedSearch = scheduler.debounce((query: string) => {
  // API call happens only after user stops typing for 300ms
  searchAPI(query);
}, 300);

input.addEventListener('input', e => debouncedSearch(e.target.value));
```

### Task Priority

Schedule tasks with different priorities:

```typescript
// Immediate - executes synchronously
scheduler.scheduleTask(() => {
  console.log('Critical task');
}, 'immediate');

// High priority - executes in next microtask
scheduler.scheduleTask(() => {
  console.log('Important task');
}, 'high');

// Normal - executes in next macrotask
scheduler.scheduleTask(() => {
  console.log('Regular task');
}, 'normal');

// Low priority - deferred
scheduler.scheduleTask(() => {
  console.log('Can wait');
}, 'low');

// Idle - executes when browser is idle
scheduler.scheduleTask(() => {
  console.log('Background work');
}, 'idle');
```

### Animation Frame Scheduling

Sync operations with browser rendering:

```typescript
scheduler.requestAnimationFrame(time => {
  // Update animations
  element.style.transform = `translateX(${time / 10}px)`;
});
```

### Batch Updates

Group multiple DOM updates into a single frame:

```typescript
scheduler.batchUpdates([
  () => (element1.textContent = 'Updated'),
  () => (element2.style.color = 'red'),
  () => element3.classList.add('active'),
]);
```

### Rate Limiting

Limit API calls:

```typescript
const rateLimitedAPI = scheduler.rateLimit(
  (data: string) => {
    fetch('/api/endpoint', { body: data });
  },
  5, // Max 5 calls
  1000, // Per 1 second
);

// Only first 5 calls within 1 second will execute
for (let i = 0; i < 10; i++) {
  rateLimitedAPI(`request ${i}`);
}
```

### Task Cancellation

Cancel scheduled tasks:

```typescript
const taskId = scheduler.scheduleTask(() => {
  console.log('This might not run');
}, 'normal');

// Cancel before it executes
scheduler.cancelTask(taskId);
```

### Task Deadline

Set expiration time for tasks:

```typescript
scheduler.scheduleTask(
  () => {
    console.log('This task will expire if not run within 5 seconds');
  },
  'normal',
  Date.now() + 5000, // Deadline: 5 seconds from now
);
```

## Real-World Examples

### Scroll Performance

```typescript
const scheduler = await kernel.getService<Scheduler>('scheduler');

const handleScroll = scheduler.throttle(() => {
  // Update scroll position indicator
  updateScrollIndicator();
}, 16); // ~60fps

window.addEventListener('scroll', handleScroll);
```

### Search Input

```typescript
const search = scheduler.debounce(async (query: string) => {
  const results = await searchAPI(query);
  displayResults(results);
}, 300);

searchInput.addEventListener('input', e => search(e.target.value));
```

### Window Resize

```typescript
const handleResize = scheduler.debounce(() => {
  // Recalculate layout
  recalculateLayout();
}, 150);

window.addEventListener('resize', handleResize);
```

### Animation Loop

```typescript
const animate = (time: number) => {
  // Update game/animation state
  updateState(time);
  renderFrame();

  // Continue animation
  scheduler.requestAnimationFrame(animate);
};

scheduler.requestAnimationFrame(animate);
```

### Background Processing

```typescript
// Heavy computation that can wait
scheduler.scheduleTask(
  () => {
    processLargeDataset();
    generateStatistics();
  },
  'idle', // Run when browser is idle
);
```

## API Reference

### Methods

#### `throttle<T>(fn: T, delay: number): T`

Creates a throttled function that only invokes `fn` at most once per `delay` milliseconds.

#### `debounce<T>(fn: T, delay: number): T`

Creates a debounced function that delays invoking `fn` until after `delay` milliseconds have elapsed since the last call.

#### `scheduleTask(fn: () => void, priority: TaskPriority, deadline?: number): number`

Schedules a task with specified priority. Returns task ID for cancellation.

#### `cancelTask(taskId: number): void`

Cancels a previously scheduled task.

#### `requestAnimationFrame(callback: (time: number) => void): void`

Schedules a callback for the next animation frame.

#### `cancelAnimationFrame(callback: (time: number) => void): void`

Cancels a previously scheduled animation frame callback.

#### `batchUpdates(operations: Array<() => void>): void`

Batches multiple operations into a single animation frame.

#### `rateLimit<T>(fn: T, maxCalls: number, timeWindow: number): T`

Creates a rate-limited function that allows at most `maxCalls` within `timeWindow` milliseconds.

#### `requestIdleCallback(callback: () => void): number`

Schedules a callback to run during browser idle time (with fallback).

#### `clearAll(): void`

Clears all scheduled tasks and callbacks.

### Types

```typescript
type TaskPriority = 'immediate' | 'high' | 'normal' | 'low' | 'idle';

interface ScheduledTask {
  id: number;
  fn: () => void;
  priority: TaskPriority;
  deadline?: number;
}
```

## Performance Considerations

- **Throttle** is better for events that fire continuously (scroll, mousemove)
- **Debounce** is better for events that should wait for user to finish (input, resize)
- Use **idle** priority for non-critical background tasks
- **Batch updates** to minimize browser repaints
- **Rate limiting** prevents API abuse and improves performance

## Integration with Apps

Apps can access scheduler through sandbox:

```typescript
export default function (sandbox) {
  // Apps have access to scheduler utilities
  const debouncedSave = sandbox.scheduler.debounce(() => {
    saveData();
  }, 1000);

  // Use in app logic
  editor.on('change', debouncedSave);
}
```

## Browser Support

- requestAnimationFrame: All modern browsers
- requestIdleCallback: Chrome/Edge (with fallback for others)
- Throttle/Debounce: Pure JavaScript (universal support)
