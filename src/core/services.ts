// Serviços globais do jogo (vivem do boot até fechar a aba) e a sessão da run atual.
import { BUFFS, ENEMY_BUFFS, HEROES, MORALS, NARRATIVE_SCENES, PARTY_TUTORIAL, SYNERGIES, TURMA, hero } from '@/data/content';
import { recordSeen } from './cardCollection';
import type { HeroId } from '@/data/types';
import { BuffSystem } from '@/systems/BuffSystem';
import { GizMeter } from '@/systems/GizMeter';
import { NarrationSystem } from '@/systems/NarrationSystem';
import { PartySystem } from '@/systems/PartySystem';
import { SynergySystem, partyHasPair, teamComboWeight } from '@/systems/SynergySystem';
import { EventBus } from './EventBus';
import type { GameEvents } from './events';
import { InputManager } from './InputManager';
import { effectiveBinds } from './keyBindings';
import { OnboardingGuide } from './onboarding';
import { Rng, randomSeed } from './Rng';
import { createRunState, type RunState } from './RunState';
import { SaveManager } from './SaveManager';
import { Telemetry } from './Telemetry';
import { TimeStateMachine } from './TimeStateMachine';
import { recordSynergyDiscovery } from './synergyJournal';

export const bus = new EventBus<GameEvents>();
export const save = new SaveManager();
export const activeBinds = () => effectiveBinds(save.data.opcoes.binds, save.data.opcoes.umaMao);
export const input = new InputManager(bus, activeBinds());
export const applyBinds = () => {
  input.setBinds(activeBinds());
  bus.emit('settings:bindsChanged');
};
export const telemetry = new Telemetry(bus);

// Diário de Classe (meta, GDD 8.2): Morais descobertas ficam marcadas entre runs (GDD 3.1 Q3, camada 6).
bus.on('moral:revealed', ({ id }) => {
  if (save.data.diario.morais.includes(id)) return;
  save.data.diario.morais.push(id);
  save.save();
});

bus.on('buffs:granted', ({ ids }) => {
  if (recordSeen(save.data.diario.buffs, ids)) save.save();
});

bus.on('enemyBuff:granted', ({ id }) => {
  if (recordSeen(save.data.diario.vilao, [id])) save.save();
});

bus.on('party:synergy', ({ id, level }) => {
  const stars = recordSynergyDiscovery(save.data.diario, id, level);
  if (stars === 0) return;
  save.data.estrelas += stars;
  save.save();
  bus.emit('synergy:discovered', { id, level, stars });
});

export const onboarding = new OnboardingGuide(bus, {
  enabled: () => save.data.opcoes.dicasTutorial,
  learned: () => save.data.tutorial,
  persist: () => save.save(),
  gizFull: () => current?.giz.cheio ?? false,
});

/** Tudo o que pertence a UMA run. Recriado a cada "nova aula". */
export interface Session {
  run: RunState;
  rng: Rng;
  time: TimeStateMachine;
  party: PartySystem;
  giz: GizMeter;
  buffs: BuffSystem;
  narration: NarrationSystem;
  synergies: SynergySystem;
}

let current: Session | null = null;

export function startRun(opts: { seed?: string; partyInicial?: HeroId[] } = {}): Session {
  const seed = opts.seed ?? randomSeed();
  const turma = HEROES.filter((h) => TURMA.includes(h.id));
  const run = createRunState({ seed, turma, partyInicial: opts.partyInicial ?? PARTY_TUTORIAL });
  current?.buffs.dispose(); // a run anterior deixa de ouvir o bus
  current?.synergies.dispose();
  const buffs = new BuffSystem(run, bus, [...BUFFS, ...MORALS], { enemyCatalog: ENEMY_BUFFS, baseHp: (id) => hero(id).hp });
  const synergies = new SynergySystem(run, bus, SYNERGIES);
  const swapCooldownMultiplier = () => (synergies.swapCooldownWaived() ? 0 : Math.max(0.2, buffs.mul('cdTroca')));

  current = {
    run,
    rng: new Rng(seed),
    time: new TimeStateMachine(bus),
    party: new PartySystem(run, bus, swapCooldownMultiplier),
    // X10 Maldição do Giz reduz o ganho; B23 Pacto do Giz aumenta.
    giz: new GizMeter(run, bus, () => buffs.mul('gizGanho') * (1 - buffs.enemyMods().gizPenalidade)),
    buffs,
    narration: new NarrationSystem(
      NARRATIVE_SCENES,
      hero,
      (party) => partyHasPair(party, SYNERGIES),
      (team) => teamComboWeight(team, SYNERGIES),
    ),
    synergies,
  };
  buffs.link({ party: current.party, giz: current.giz });
  current.party.setCuraMult(() => buffs.curaMult());
  save.data.stats.aulas++;
  save.save();
  bus.emit('run:start', { seed });
  return current;
}

export function session(): Session {
  if (!current) throw new Error('Nenhuma run em andamento');
  return current;
}

export function hasSession(): boolean {
  return current !== null;
}

export function endRun(): void {
  current?.buffs.dispose();
  current?.synergies.dispose();
  current = null;
}

// Acesso pelo console do navegador durante o playtest.
Object.assign(globalThis, { shiftTelemetry: telemetry, shiftSession: () => current });
