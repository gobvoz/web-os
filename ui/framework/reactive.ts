type Subscriber<T> = (value: T) => void;

export class Signal<T> {
  private _value: T;
  private subscribers: Set<Subscriber<T>> = new Set();

  constructor(value: T) {
    this._value = value;
  }

  get value() {
    return this._value;
  }

  set value(newValue: T) {
    this._value = newValue;
    this.subscribers.forEach(fn => fn(newValue));
  }

  subscribe(fn: Subscriber<T>) {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }
}
