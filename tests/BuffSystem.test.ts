import { describe, expect, it } from 'vitest';
import buffs from '@/data/buffs.json';
import morals from '@/data/morals.json';
import enemyBuffs from '@/data/enemyBuffs.json';
import type { BuffDef, EnemyBuffDef, MoralDef } from '@/data/types';
import { BuffSystem, type BuffContexto, type BuffWorld } from '@/systems/BuffSystem';
import { computeEnemyMods } from '@/systems/EnemyBuffs';
import { GizMeter } from '@/systems/GizMeter';
import { PartySystem } from '@/systems/PartySystem';
import { heroDef, makeRun, recordingBus } from './helpers';

const CATALOGO = [...(buffs as BuffDef[]), ...(morals as MoralDef[])];

function setup(ctx: Partial<BuffContexto> = {}) {
  const run = makeRun(); // party: cida, kenji, livia, duda
  const { bus, log, names } = recordingBus();
  const b = new BuffSystem(run, bus, CATALOGO, { enemyCatalog: enemyBuffs as EnemyBuffDef[], baseHp: (id) => heroDef(id).hp, rnd: () => 0 });
  const party = new PartySystem(run, bus);
  const giz = new GizMeter(run, bus);
  b.link({ party, giz });
  party.setCuraMult(() => b.curaMult()); // como em services.startRun
  const contexto: BuffContexto = { now: 0, hpFrac: 1, vivos: 4, parado: false, msNoEncontro: 0, ...ctx };
  const chamadas: string[] = [];
  const world: BuffWorld = {
    shield: (n) => chamadas.push(`shield ${n}`),
    regenActive: (f, ms) => chamadas.push(`regen ${f} ${ms}`),
    explosion: (_x, _y, r, d) => chamadas.push(`explosion r${r} d${d}`),
    reflect: (_a, d) => chamadas.push(`reflect ${d}`),
    spawnTurret: () => chamadas.push('turret'),
    spawnDecoy: () => chamadas.push('decoy'),
    revive: (id, f, ms) => chamadas.push(`revive ${id} ${f} ${ms}`),
    rewind: () => (chamadas.push('rewind'), true),
    announceMoral: (n) => chamadas.push(`moral ${n}`),
  };
  b.attach(world, () => contexto);
  return { run, bus, log, names, b, party, giz, contexto, chamadas };
}

describe('BuffSystem — passivos e condições de estado', () => {
  it('passivo simples empilha (B01 ×2 = +24% corpo a corpo)', () => {
    const { run, b } = setup();
    run.buffs.B01 = 2;
    expect(b.mul('danoMelee')).toBeCloseTo(1.24);
  });

  it('B04 Fúria do Último só vale com HP < 30%', () => {
    const { run, b, contexto } = setup();
    run.buffs.B04 = 1;
    expect(b.mul('dano')).toBe(1);
    contexto.hpFrac = 0.2;
    expect(b.mul('dano')).toBeCloseTo(1.4);
  });

  it('B20 Turma Unida: +10% por aluno vivo, máx. +30% (F14)', () => {
    const { run, b, contexto } = setup();
    run.buffs.B20 = 1;
    expect(b.mul('dano')).toBeCloseTo(1.3);
    contexto.vivos = 2;
    expect(b.mul('dano')).toBeCloseTo(1.2);
    expect(b.add('reducaoDano')).toBeCloseTo(0.2);
  });

  it('M06 só contra alvo controlado; M12 só contra elite/chefe nos primeiros 8 s', () => {
    const { run, b, contexto } = setup();
    run.morais = ['M06', 'M12'];
    expect(b.add('critChance', { alvo: { ref: 1, controlado: false } })).toBe(0);
    expect(b.add('critChance', { alvo: { ref: 1, controlado: true } })).toBeCloseTo(0.2);
    expect(b.add('reducaoDano', { atacanteEliteOuChefe: true })).toBeCloseTo(0.15);
    contexto.msNoEncontro = 9000;
    expect(b.add('reducaoDano', { atacanteEliteOuChefe: true })).toBe(0);
  });

  it('M04: golpes seguidos no mesmo alvo +4% cada, zera ao trocar de alvo', () => {
    const { run, b, bus } = setup();
    run.morais = ['M04'];
    const alvo = {};
    const hit = (a: object) => bus.emit('player:hit', { alvo: a, dano: 5, crit: false, x: 0, y: 0 });
    hit(alvo);
    hit(alvo);
    hit(alvo);
    expect(b.mul('dano', { alvo: { ref: alvo, controlado: false } })).toBeCloseTo(1.12);
    hit({});
    expect(b.mul('dano', { alvo: { ref: alvo, controlado: false } })).toBe(1);
  });
});

describe('BuffSystem — gatilhos', () => {
  it('B03 Grito de Guerra: +25% por 3 s ao entrar via Right Shift (não na troca forçada)', () => {
    const { run, b, bus, contexto } = setup();
    run.buffs.B03 = 1;
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: false, forced: true });
    expect(b.mul('dano')).toBe(1);
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: false, forced: false });
    expect(b.mul('dano')).toBeCloseTo(1.25);
    contexto.now = 3001;
    expect(b.mul('dano')).toBe(1);
  });

  it('M01 acumula até 3× e se revela na primeira vez', () => {
    const { run, b, bus, names, chamadas } = setup();
    run.morais = ['M01'];
    for (let i = 0; i < 5; i++) bus.emit('party:swapIn', { heroId: 'kenji', perfect: false, forced: false });
    expect(b.mul('dano')).toBeCloseTo(1.3);
    expect(names().filter((n) => n === 'moral:revealed')).toHaveLength(1);
    expect(run.moraisReveladas).toEqual(['M01']);
    expect(chamadas).toContain('moral A união faz a força');
  });

  it('B05 Lenda Viva: +1% por abate até +30%, só no capítulo atual', () => {
    const { run, b, bus } = setup();
    run.buffs.B05 = 1;
    for (let i = 0; i < 40; i++) bus.emit('enemy:killed', { enemyId: 'E01', elite: false });
    expect(b.mul('dano')).toBeCloseTo(1.3);
    run.capitulo = 2;
    expect(b.mul('dano')).toBe(1);
  });

  it('B16 cura a party ao limpar a sala; M08 aumenta as curas em 25%', () => {
    const { run, bus } = setup();
    run.buffs.B16 = 1;
    run.heroes.cida.hp = 10;
    bus.emit('room:cleared', { sala: 1, semDano: false });
    expect(run.heroes.cida.hp).toBe(10 + 24); // 15% de 160
    run.morais = ['M08'];
    run.heroes.cida.hp = 10;
    bus.emit('room:cleared', { sala: 2, semDano: false });
    expect(run.heroes.cida.hp).toBe(10 + 30); // 24 × 1,25
  });

  it('M09: golpe > 20% do HP regenera, com CD de 10 s', () => {
    const { run, bus, chamadas, contexto } = setup();
    run.morais = ['M09'];
    bus.emit('player:damaged', { dano: 10, hpMax: 100 });
    expect(chamadas.filter((c) => c.startsWith('regen'))).toHaveLength(0);
    bus.emit('player:damaged', { dano: 30, hpMax: 100 });
    bus.emit('player:damaged', { dano: 30, hpMax: 100 });
    expect(chamadas.filter((c) => c.startsWith('regen'))).toEqual(['regen 0.1 3000']);
    contexto.now = 10_001;
    bus.emit('player:damaged', { dano: 30, hpMax: 100 });
    expect(chamadas.filter((c) => c.startsWith('regen'))).toHaveLength(2);
  });

  it('M10/M11: último inimigo da sala explode e dá Giz; +1 Nota por abate', () => {
    const { run, bus, chamadas } = setup();
    run.morais = ['M10', 'M11'];
    bus.emit('enemy:killed', { enemyId: 'E01', elite: false, x: 1, y: 2, ultimoDaSala: false });
    expect(run.giz).toBe(0);
    expect(run.notas).toBe(1);
    bus.emit('enemy:killed', { enemyId: 'E01', elite: false, x: 1, y: 2, ultimoDaSala: true });
    expect(run.giz).toBe(10);
    expect(chamadas).toContain('explosion r64 d30');
    bus.emit('room:cleared', { sala: 1, semDano: true });
    expect(run.giz).toBe(15);
  });

  it('B22 com chance; B10 explode crítico com 50% do dano; B24 reflete', () => {
    const { run, bus, chamadas } = setup();
    run.buffs = { B22: 1, B10: 1, B24: 1 };
    bus.emit('player:hit', { alvo: {}, dano: 20, crit: false, x: 0, y: 0 });
    bus.emit('player:crit', { alvo: {}, dano: 20, crit: true, x: 0, y: 0 });
    bus.emit('player:damaged', { dano: 30, hpMax: 100, atacante: {} });
    expect(chamadas).toEqual(['explosion r32 d15', 'explosion r40 d10', 'reflect 15']);
  });

  it('B23 Pacto do Giz: Left Shift voluntário custa 10% do HP do Protagonista', () => {
    const { run, bus } = setup();
    run.buffs.B23 = 1;
    bus.emit('time:presentEnter', { motivo: 'salaDeAula' });
    expect(run.heroes.cida.hp).toBe(160);
    bus.emit('time:presentEnter', { motivo: 'voluntario' });
    expect(run.heroes.cida.hp).toBe(144);
  });

  it('B19 revive 1× por aluno por capítulo; B15 impede 1 morte por capítulo', () => {
    const { run, b, bus, chamadas } = setup();
    run.buffs = { B19: 1, B15: 1 };
    bus.emit('party:heroDown', { heroId: 'kenji' });
    bus.emit('party:heroDown', { heroId: 'kenji' });
    expect(chamadas.filter((c) => c.startsWith('revive'))).toEqual(['revive kenji 0.3 5000']);
    expect(b.tryPreventLethal()).toBe(true);
    expect(b.tryPreventLethal()).toBe(false);
  });

  it('M07: recompensa extra em eventos do mapa (25%, aqui forçado pelo rnd)', () => {
    const { run, b } = setup();
    run.morais = ['M07'];
    b.trigger('room:cleared', { sala: 1, semDano: true }); // sala comum: não vale
    expect(run.notas).toBe(0);
    b.trigger('evento:recompensa', { fonte: 'evento' });
    expect(run.notas).toBe(10);
    expect(run.moraisReveladas).toContain('M07');
  });

  it('dispose() para de ouvir o bus', () => {
    const { run, b, bus } = setup();
    run.buffs.B03 = 1;
    b.dispose();
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: false, forced: false });
    expect(b.mul('dano')).toBe(1);
  });
});

describe('BuffSystem — HP máximo', () => {
  it('B02 +15 e B21 −10% recalculam o HP máximo da turma', () => {
    const { run, bus } = setup();
    run.buffs = { B02: 1 };
    bus.emit('buffs:granted', { ids: ['B02'] });
    expect(run.heroes.cida.hpMax).toBe(175);
    expect(run.heroes.cida.hp).toBe(175);
    run.buffs = { B02: 1, B21: 1 };
    bus.emit('buffs:granted', { ids: ['B21'] });
    expect(run.heroes.cida.hpMax).toBe(158); // (160 + 15) × 0,9
    expect(run.heroes.cida.hp).toBe(158);
  });
});

describe('Buffs do vilão (GDD 7.4)', () => {
  it('somam por raridade e guardam as tags para a aura', () => {
    const m = computeEnemyMods(
      [
        { id: 'X01', raridade: 'comum' },
        { id: 'X01', raridade: 'lendario' },
        { id: 'X03', raridade: 'raro' },
        { id: 'X09', raridade: 'epico' },
        { id: 'X10', raridade: 'comum' },
      ],
      enemyBuffs as EnemyBuffDef[],
    );
    expect(m.dano).toBeCloseTo(1.4);
    expect(m.escudo).toBeCloseTo(0.15);
    expect(m.explosivos).toBe(48);
    expect(m.gizPenalidade).toBeCloseTo(0.15);
    expect(m.tags).toEqual(['bravura', 'engenho', 'caos']);
  });
});
