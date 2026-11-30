// Números de balanceamento (GDD 3.2, 3.3, 5.2, 7.1). Todos são estimativas de papel:
// validar nos playtests do D6, D10 e D12 (GDD 20.3 item 4). Mude aqui, não espalhe pelo código.
import type { Raridade } from './constants';

export const BALANCE = {
  giz: {
    max: 100,
    porInimigoComum: 2,
    porElite: 10,
    porSalaLimpa: 15,
    bonusSalaSemDano: 10,
  },

  /** Left Shift — Troca de Linha Temporal (GDD 3.2.1 / 3.2.3). */
  timeShift: {
    custo: 100,
    antiDuploToqueMs: 2000,
    invulRetornoMs: 1000,
    atordoamentoInimigosMs: 300,
    saidaMs: 600,
    retornoMs: 700,
    reduzirFlashesMs: 300,
    musicCrossfadeMs: 250,
    feedbackBloqueioIntervaloMs: 2000,
    transitionFx: {
      exitBrakeFraction: 0.5,
      returnColorFraction: 0.5,
      exitAberration: 0.006,
      returnAberration: 0.016,
      returnHueDegrees: 40,
      eraFlipHueDegrees: 180,
    },
  },

  /** Right Shift — Troca de Personagem (GDD 3.3.1). */
  partySwap: {
    cdGlobalMs: 800,
    animMs: 150,
    invulMs: 250,
    cdEntradaMs: 6000,
    trocaPerfeitaJanelaMs: 400,
    trocaPerfeitaBonus: 0.5,
    trocaPerfeitaHitStopMs: 33,
    bufferMs: 150,
    morteSlowMoMs: 600,
    morteTimeScale: 0.3,
    morteInvulMs: 1000,
  },

  synergy: {
    chainWindowMs: 2000,
    cooldownMs: 4000,
    reinforcedSkillWindowMs: 3000,
    statusMarkMs: 3000,
    discoveryStars: { par: 3, trio: 5, quarteto: 10 },
  },

  combatJuice: {
    hitStopMs: { light: 40, crit: 60, kill: 70, heavyKill: 80, heroHurt: 50 },
    hitStopCooldownMs: 120,
    shake: {
      light: null,
      crit: { durationMs: 70, pixels: 1.5 },
      kill: { durationMs: 90, pixels: 2 },
      heavyKill: { durationMs: 140, pixels: 3 },
    },
    sparks: { light: 4, crit: 7, kill: 10, heavyKill: 16 },
    sparkSpreadDegrees: 70,
    damageNumber: {
      size: { light: 7, crit: 10, kill: 8, heavyKill: 10 },
      popScale: 1.6,
      risePixels: 14,
      durationMs: 650,
      jitterPixels: 5,
    },
  },

  dash: { distancia: 64, duracaoMs: 150, invulMs: 200, cdMs: 900 },
  critico: { base: 0.05, mult: 1.75 },

  party: {
    tamanho: 4,
    /** Ao voltar para a história: HP = máx(HP atual, 50% do máximo). */
    hpMinimoAoEntrar: 0.5,
    openingTeamBaseWeight: 1,
    openingTeamWeightPerSynergy: 1,
  },

  roleta: {
    fatias: 12,
    fatiasTagFoco: 4,
    fatiasOutrasTags: 2,
    ponteirosJogador: 3,
    ponteirosVilao: 1,
    notasSemBuffDisponivel: 20,
    /** GDD 7.1 — chance de raridade por nível de Exagero (0, 1, 2). Cada coluna soma 100. */
    raridadePorExagero: [
      { comum: 60, raro: 28, epico: 10, lendario: 2 },
      { comum: 45, raro: 33, epico: 17, lendario: 5 },
      { comum: 30, raro: 35, epico: 25, lendario: 10 },
    ] as Record<Raridade, number>[],
  },

  /** GDD 8.1 — XP e Notas por fonte. */
  recompensas: {
    xp: { comum: 3, elite: 15, chefe: 50, salaLimpa: 5 },
    notas: { comum: 1, elite: 8, salaLimpa: 5 },
  },

  /** GDD 7.5 — itens da loja implementados até agora. */
  loja: {
    marmita: { preco: 25, cura: 0.35 },
    gizNovo: { preco: 45, giz: 40 },
  },

  /** GDD 9.2 — Recreio: curar 30% ou subir a raridade de um buff. */
  recreio: { cura: 0.3 },

  evento: { custoHp: 0.15, giz: 30, notasRecusa: 10 },

  salas: {
    intervaloOndasMs: 600,
    /** Distância mínima do jogador para um ponto de spawn (GDD 8.4, item 5). */
    distanciaMinSpawn: 96,
    /** "A Virada" (GDD 3.4): +15% velocidade dos inimigos e +15% dano do jogador na última onda. */
    viradaBonus: 0.15,
  },

  /** GDD 15.4 (7) — Teclas de Aderência do Windows. */
  stickyKeys: { toques: 4, janelaMs: 3000 },
} as const;
