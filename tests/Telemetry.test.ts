import { describe, expect, it } from 'vitest';
import { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import { Telemetry, TELEMETRY_MAX_ENTRIES } from '@/core/Telemetry';

function setup(): { bus: EventBus<GameEvents>; telemetry: Telemetry } {
  const bus = new EventBus<GameEvents>();
  let clock = 0;
  const telemetry = new Telemetry(bus, () => ++clock);
  return { bus, telemetry };
}

describe('Telemetry', () => {
  it('records the events the playtest metrics need', () => {
    const { bus, telemetry } = setup();
    bus.emit('run:start', { seed: 'ABC' });
    bus.emit('room:enter', { sala: 1 });
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: true, forced: false });
    bus.emit('run:end', { victory: false, chapter: 2, layer: 3, rooms: 7 });
    expect(telemetry.entries().map((e) => e.event)).toEqual(['run:start', 'room:enter', 'party:swapIn', 'run:end']);
  });

  it('ignores raw input and per-hit combat noise', () => {
    const { bus, telemetry } = setup();
    bus.emit('input:attack');
    bus.emit('input:partySwap');
    bus.emit('player:attack', { heroId: 'rafa', comboStep: 0 });
    bus.emit('player:hit', { alvo: {}, dano: 5, crit: false, x: 0, y: 0 });
    bus.emit('roulette:tick', { speed: 1 });
    bus.emit('giz:changed', { valor: 10, desperdicio: 0 });
    expect(telemetry.entries()).toEqual([]);
  });

  it('keeps the run start after a long fight', () => {
    const { bus, telemetry } = setup();
    bus.emit('run:start', { seed: 'ABC' });
    for (let i = 0; i < TELEMETRY_MAX_ENTRIES * 2; i++) bus.emit('input:attack');
    expect(telemetry.count('run:start')).toBe(1);
  });

  it('drops the oldest entries past the limit', () => {
    const { bus, telemetry } = setup();
    for (let i = 0; i <= TELEMETRY_MAX_ENTRIES; i++) bus.emit('room:enter', { sala: i });
    const entries = telemetry.entries();
    expect(entries).toHaveLength(TELEMETRY_MAX_ENTRIES);
    expect(entries[0].payload).toEqual({ sala: 1 });
  });

  it('stores only plain values, not references to game objects', () => {
    const { bus, telemetry } = setup();
    const enemy = { def: { id: 'E01' }, scene: {} };
    bus.emit('player:damaged', { dano: 8, hpMax: 100, atacante: enemy });
    expect(telemetry.entries()[0].payload).toEqual({ dano: 8, hpMax: 100 });
  });

  it('keeps arrays of plain values', () => {
    const { bus, telemetry } = setup();
    bus.emit('buffs:granted', { ids: ['B03', 'B18'] });
    expect(telemetry.entries()[0].payload).toEqual({ ids: ['B03', 'B18'] });
  });

  it('stamps each entry with the clock', () => {
    const { bus, telemetry } = setup();
    bus.emit('room:enter', { sala: 1 });
    bus.emit('room:cleared', { sala: 1, semDano: true });
    expect(telemetry.entries().map((e) => e.t)).toEqual([1, 2]);
  });
});
