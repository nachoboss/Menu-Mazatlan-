type EventPayload = {
  type: "sale" | "inventory" | "product";
  data: unknown;
};

type Listener = (event: EventPayload) => void;

class EventBus {
  private listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: EventPayload): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}

export const eventBus = globalThis.__eventBus ?? new EventBus();

declare global {
  // eslint-disable-next-line no-var
  var __eventBus: EventBus | undefined;
}

if (process.env.NODE_ENV !== "production") {
  globalThis.__eventBus = eventBus;
}
