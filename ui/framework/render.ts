import { Component } from './component';

export function render(component: Component, container: HTMLElement) {
  component.mount(container);
}
