import synergies from '@/data/synergies.json';
import type { HeroId, SynergyDef } from '@/data/types';
import { PartySystem } from '@/systems/PartySystem';
import { SynergySystem } from '@/systems/SynergySystem';
import { makeRun, recordingBus } from './helpers';

export const SYNERGY_CATALOG = synergies as SynergyDef[];

export function synergyHarness(partyOrder: HeroId[] = ['cida', 'kenji', 'livia', 'duda']) {
  const run = makeRun(partyOrder);
  const { bus, log } = recordingBus();
  const party = new PartySystem(run, bus);
  const system = new SynergySystem(run, bus, SYNERGY_CATALOG);
  const clock = { now: 0 };
  system.useClock(() => clock.now);
  const swapTo = (heroId: HeroId, at: number) => {
    clock.now = at;
    return party.swapTo(run.party.indexOf(heroId), at);
  };
  const useSkill = (at: number) => {
    clock.now = at;
    bus.emit('player:skill');
  };
  const swapInOrder = (order: HeroId[], start = 0, stepMs = 1000) => {
    order.forEach((heroId, index) => swapTo(heroId, start + index * stepMs));
  };
  const fired = () => log.filter((entry) => entry.event === 'party:synergy').map((entry) => (entry.payload as { id: string }).id);
  return { run, bus, party, system, clock, swapTo, useSkill, swapInOrder, fired };
}
