// GDD 15.3 (DA-18) — só meta-progressão e opções em localStorage, versionado.
// Se o localStorage estiver bloqueado (aba anônima/política), cai para memória e avisa.
import type { Binds } from '@/config/binds';
import { SAVE_KEY } from '@/config/constants';
import { isColorFilter, type ColorFilter } from './colorFilters';
import { DEFAULT_LOCALE, isLocale, type Locale } from './locale';
import { defaultBinds, sanitizeBinds } from './keyBindings';
import type { ModoEscala, QualidadeRender } from './displayLayout';

export const SAVE_VERSION = 2;

export interface SaveData {
  version: typeof SAVE_VERSION;
  estrelas: number;
  desbloqueios: string[];
  diario: { morais: string[]; sinergias: string[]; buffs: string[]; inimigos: string[]; vilao: string[] };
  opcoes: {
    binds: Binds;
    reduzirFlashes: boolean;
    /** Tremor de câmera em golpes e explosões (acessibilidade). */
    tremorTela: boolean;
    hitStop: boolean;
    daltonismo: ColorFilter;
    umaMao: boolean;
    dicasTutorial: boolean;
    janelaControles: boolean;
    idioma: Locale;
    video: { escala: ModoEscala; render: QualidadeRender; mostrarFps: boolean };
    volume: { geral: number; musica: number; sfx: number };
  };
  stats: { aulas: number; vitorias: number };
  tutorial: string[];
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    estrelas: 0,
    desbloqueios: [],
    diario: { morais: [], sinergias: [], buffs: [], inimigos: [], vilao: [] },
    opcoes: {
      binds: defaultBinds(),
      reduzirFlashes: false,
      tremorTela: true,
      hitStop: true,
      daltonismo: 'nenhum',
      umaMao: false,
      dicasTutorial: true,
      janelaControles: true,
      idioma: DEFAULT_LOCALE,
      video: { escala: 'preencher', render: 'alta', mostrarFps: false },
      volume: { geral: 1, musica: 0.8, sfx: 1 },
    },
    stats: { aulas: 0, vitorias: 0 },
    tutorial: [],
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

type SavedJournal = Partial<SaveData['diario']> & { duplas?: unknown };
type SavedData = Omit<Partial<SaveData>, 'version' | 'diario'> & { version?: unknown; diario?: SavedJournal };

const SUPPORTED_VERSIONS: readonly unknown[] = [1, SAVE_VERSION];

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function migrateJournal(base: SaveData['diario'], saved: SavedJournal = {}): SaveData['diario'] {
  const { duplas, ...rest } = saved;
  const sinergias = [...new Set([...stringList(saved.sinergias), ...stringList(duplas)])];
  return { ...base, ...rest, sinergias, buffs: stringList(saved.buffs), vilao: stringList(saved.vilao) };
}

export function migrate(raw: SavedData): SaveData {
  const base = defaultSave();
  if (!SUPPORTED_VERSIONS.includes(raw.version)) return base;
  return {
    ...base,
    ...raw,
    version: SAVE_VERSION,
    diario: migrateJournal(base.diario, raw.diario),
    opcoes: {
      ...base.opcoes,
      ...raw.opcoes,
      hitStop: typeof raw.opcoes?.hitStop === 'boolean' ? raw.opcoes.hitStop : base.opcoes.hitStop,
      janelaControles: typeof raw.opcoes?.janelaControles === 'boolean' ? raw.opcoes.janelaControles : base.opcoes.janelaControles,
      daltonismo: isColorFilter(raw.opcoes?.daltonismo) ? raw.opcoes.daltonismo : base.opcoes.daltonismo,
      idioma: isLocale(raw.opcoes?.idioma) ? raw.opcoes.idioma : base.opcoes.idioma,
      binds: sanitizeBinds(raw.opcoes?.binds),
      video: { ...base.opcoes.video, ...raw.opcoes?.video },
      volume: { ...base.opcoes.volume, ...raw.opcoes?.volume },
    },
    stats: { ...base.stats, ...raw.stats },
    tutorial: stringList(raw.tutorial),
  };
}
