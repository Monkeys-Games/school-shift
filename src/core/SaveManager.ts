// GDD 15.3 (DA-18) — só meta-progressão e opções em localStorage, versionado.
// Se o localStorage estiver bloqueado (aba anônima/política), cai para memória e avisa.
import { DEFAULT_BINDS, type Binds } from '@/config/binds';
import { SAVE_KEY } from '@/config/constants';
import type { ModoEscala, QualidadeRender } from './displayLayout';

export interface SaveData {
  version: 1;
  estrelas: number;
  desbloqueios: string[];
  diario: { morais: string[]; duplas: string[]; buffs: string[]; inimigos: string[] };
  opcoes: {
    binds: Binds;
    reduzirFlashes: boolean;
    /** Tremor de câmera em golpes e explosões (acessibilidade). */
    tremorTela: boolean;
    video: { escala: ModoEscala; render: QualidadeRender; mostrarFps: boolean };
    volume: { geral: number; musica: number; sfx: number };
  };
  stats: { aulas: number; vitorias: number };
}

export function defaultSave(): SaveData {
  return {
    version: 1,
    estrelas: 0,
    desbloqueios: [],
    diario: { morais: [], duplas: [], buffs: [], inimigos: [] },
    opcoes: {
      binds: structuredClone(DEFAULT_BINDS),
      reduzirFlashes: false,
      tremorTela: true,
      video: { escala: 'preencher', render: 'alta', mostrarFps: false },
      volume: { geral: 1, musica: 0.8, sfx: 1 },
    },
    stats: { aulas: 0, vitorias: 0 },
  };
}

export class SaveManager {
  data: SaveData;
  /** false quando o progresso não pode ser persistido (a UI deve avisar). */
  readonly persistente: boolean;

  constructor(private storage: Storage | null = SaveManager.detectStorage()) {
    this.persistente = this.storage !== null;
    this.data = this.load();
  }

  save(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Cota cheia ou storage revogado no meio da sessão: segue em memória.
    }
  }

  reset(): void {
    this.data = defaultSave();
    this.save();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return migrate(JSON.parse(raw));
    } catch {
      return defaultSave();
    }
  }

  private static detectStorage(): Storage | null {
    try {
      const s = globalThis.localStorage;
      const probe = '__shift_probe__';
      s.setItem(probe, '1');
      s.removeItem(probe);
      return s;
    } catch {
      return null;
    }
  }
}

/** Migração de versões antigas do save. Hoje só existe a v1: completa campos faltantes. */
export function migrate(raw: Partial<SaveData>): SaveData {
  const base = defaultSave();
  if (raw.version !== 1) return base;
  return {
    ...base,
    ...raw,
    diario: { ...base.diario, ...raw.diario },
    opcoes: {
      ...base.opcoes,
      ...raw.opcoes,
      binds: { ...base.opcoes.binds, ...raw.opcoes?.binds },
      video: { ...base.opcoes.video, ...raw.opcoes?.video },
      volume: { ...base.opcoes.volume, ...raw.opcoes?.volume },
    },
    stats: { ...base.stats, ...raw.stats },
  };
}
