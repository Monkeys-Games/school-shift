// Pub/sub tipado (GDD 15.2). Sistemas emitem; cenas escutam e desenham.
// Sem dependência de Phaser, para que os sistemas possam ser testados no Node.

type Args<T> = [T] extends [void] ? [] : [T];
type Handler<T> = (...args: Args<T>) => void;
type AnyHandler = (event: string, payload: unknown) => void;

export class EventBus<E extends object> {
  private handlers = new Map<keyof E, Set<Handler<never>>>();
  private anyHandlers = new Set<AnyHandler>();

  /** Assina um evento. Retorna a função que cancela a assinatura. */
  on<K extends keyof E>(event: K, fn: Handler<E[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(fn as Handler<never>);
    return () => this.off(event, fn);
  }

  once<K extends keyof E>(event: K, fn: Handler<E[K]>): () => void {
    const wrapper = ((...args: Args<E[K]>) => {
      off();
      fn(...args);
    }) as Handler<E[K]>;
    const off = this.on(event, wrapper);
    return off;
  }

  off<K extends keyof E>(event: K, fn: Handler<E[K]>): void {
    this.handlers.get(event)?.delete(fn as Handler<never>);
  }

  /** Escuta todos os eventos (telemetria, debug). */
  onAny(fn: AnyHandler): () => void {
    this.anyHandlers.add(fn);
    return () => this.anyHandlers.delete(fn);
  }

  emit<K extends keyof E>(event: K, ...args: Args<E[K]>): void {
    const set = this.handlers.get(event);
    if (set) for (const fn of [...set]) (fn as Handler<E[K]>)(...args);
    for (const fn of this.anyHandlers) fn(String(event), args[0]);
  }

  clear(): void {
    this.handlers.clear();
    this.anyHandlers.clear();
  }
}

/** Agrupa cancelamentos de assinatura — útil no `shutdown` das cenas. */
export class Subscriptions {
  private offs: Array<() => void> = [];
  add(off: () => void): void {
    this.offs.push(off);
  }
  dispose(): void {
    for (const off of this.offs.splice(0)) off();
  }
}
