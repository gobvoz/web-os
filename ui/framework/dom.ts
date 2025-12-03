export function setEvent<K extends string>(
  el: EventTarget,
  eventName: K,
  handler?: (ev: Event) => void,
) {
  if (handler) {
    el.addEventListener(eventName, handler as EventListener);
  }
}
