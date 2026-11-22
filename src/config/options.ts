// Lista de opções do menu (dados puros, sem Phaser).
// Para adicionar uma opção nova: acrescente uma linha em OPTIONS (e o campo em SaveData.opcoes,
// com valor padrão em defaultSave). A OptionsScene desenha e navega sozinha.
import type { SaveData } from '@/core/SaveManager';
import { ACTIONS, type Action } from './binds';

export type Opcoes = SaveData['opcoes'];

export const OPTION_TABS = [
  { id: 'video', label: 'Vídeo' },
  { id: 'audio', label: 'Áudio' },
  { id: 'controles', label: 'Controles' },
  { id: 'acessibilidade', label: 'Acessib.' },
] as const;
export type OptionTab = (typeof OPTION_TABS)[number]['id'];

/** Efeito colateral que a cena aplica depois de mudar a opção. */
export type OptionEffect = 'display' | 'audio' | 'fps' | 'nenhum';

interface Base {
  id: string;
  tab: OptionTab;
  label: string;
  /** Texto curto mostrado no rodapé quando a linha está selecionada. */
  dica?: string;
  efeito: OptionEffect;
}

export interface ChoiceOption extends Base {
  kind: 'choice';
  choices: readonly { value: string; label: string }[];
  get(o: Opcoes): string;
  set(o: Opcoes, value: string): void;
}

export interface ToggleOption extends Base {
  kind: 'toggle';
  get(o: Opcoes): boolean;
  set(o: Opcoes, value: boolean): void;
}

export interface SliderOption extends Base {
  kind: 'slider';
  min: number;
  max: number;
  step: number;
  get(o: Opcoes): number;
  set(o: Opcoes, value: number): void;
}

/** Botão que dispara uma ação da cena (ex.: tela cheia). */
export interface ActionOption extends Base {
  kind: 'action';
  action: 'telaCheia';
}

/** Linha só de leitura (ex.: teclas atuais, enquanto o remapeamento não existe). */
export interface InfoOption extends Base {
  kind: 'info';
  value(o: Opcoes): string;
}

export type OptionDef = ChoiceOption | ToggleOption | SliderOption | ActionOption | InfoOption;

const NOMES_ACAO: Partial<Record<Action, string>> = {
  attack: 'Atacar',
  skill: 'Habilidade',
  dash: 'Dash',
  timeShift: 'Ir para a aula',
  partySwap: 'Trocar aluno',
  interact: 'Interagir',
  pause: 'Pausa',
};

/** "KeyW" → "W", "ShiftLeft" → "L-Shift"… */
export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    Space: 'Espaço',
    Escape: 'Esc',
    Enter: 'Enter',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
  };
  return map[code] ?? code;
}

const bindRows: InfoOption[] = ACTIONS.filter((a) => NOMES_ACAO[a]).map((a) => ({
  id: `bind.${a}`,
  tab: 'controles',
  label: NOMES_ACAO[a]!,
  kind: 'info',
  efeito: 'nenhum',
  dica: 'Remapear teclas: em breve.',
  value: (o) => o.binds[a].map(keyLabel).join(' / '),
}));

export const OPTIONS: OptionDef[] = [
  {
    id: 'video.escala',
    tab: 'video',
    label: 'Modo de tela',
    kind: 'choice',
    efeito: 'display',
    dica: 'Preencher ocupa a janela; Escala inteira deixa os pixels perfeitos (com bordas).',
    choices: [
      { value: 'preencher', label: 'Preencher' },
      { value: 'inteira', label: 'Escala inteira' },
    ],
    get: (o) => o.video.escala,
    set: (o, v) => (o.video.escala = v as Opcoes['video']['escala']),
  },
  {
    id: 'video.render',
    tab: 'video',
    label: 'Resolução',
    kind: 'choice',
    efeito: 'display',
    dica: 'Alta = resolução nativa do monitor (em tela cheia, ocupa o monitor inteiro). Média é mais leve. Retro = 480×270.',
    choices: [
      { value: 'alta', label: 'Alta (nativa)' },
      { value: 'media', label: 'Média' },
      { value: 'retro', label: 'Retro 480×270' },
    ],
    get: (o) => o.video.render,
    set: (o, v) => (o.video.render = v as Opcoes['video']['render']),
  },
  { id: 'video.telaCheia', tab: 'video', label: 'Tela cheia', kind: 'action', action: 'telaCheia', efeito: 'display', dica: 'Também funciona com F11.' },
  {
    id: 'video.fps',
    tab: 'video',
    label: 'Mostrar FPS',
    kind: 'toggle',
    efeito: 'fps',
    get: (o) => o.video.mostrarFps,
    set: (o, v) => (o.video.mostrarFps = v),
  },
  volume('audio.geral', 'Volume geral', 'geral'),
  volume('audio.musica', 'Música', 'musica'),
  volume('audio.sfx', 'Efeitos sonoros', 'sfx'),
  ...bindRows,
  {
    id: 'acess.flashes',
    tab: 'acessibilidade',
    label: 'Reduzir flashes',
    kind: 'toggle',
    efeito: 'nenhum',
    dica: 'Transições de tempo mais curtas e sem zoom.',
    get: (o) => o.reduzirFlashes,
    set: (o, v) => (o.reduzirFlashes = v),
  },
  {
    id: 'acess.tremor',
    tab: 'acessibilidade',
    label: 'Tremor de tela',
    kind: 'toggle',
    efeito: 'nenhum',
    get: (o) => o.tremorTela,
    set: (o, v) => (o.tremorTela = v),
  },
];

function volume(id: string, label: string, canal: keyof Opcoes['volume']): SliderOption {
  return {
    id,
    tab: 'audio',
    label,
    kind: 'slider',
    efeito: 'audio',
    min: 0,
    max: 1,
    step: 0.1,
    get: (o) => o.volume[canal],
    set: (o, v) => (o.volume[canal] = v),
  };
}

export function optionsOf(tab: OptionTab): OptionDef[] {
  return OPTIONS.filter((o) => o.tab === tab);
}

/** Muda o valor da opção em `dir` passos (−1 ou +1). Devolve true se algo mudou. */
export function stepOption(def: OptionDef, o: Opcoes, dir: -1 | 1): boolean {
  switch (def.kind) {
    case 'choice': {
      const i = def.choices.findIndex((c) => c.value === def.get(o));
      const n = def.choices.length;
      def.set(o, def.choices[(((i + dir) % n) + n) % n]!.value);
      return true;
    }
    case 'toggle':
      def.set(o, !def.get(o));
      return true;
    case 'slider': {
      const atual = def.get(o);
      const novo = Math.min(def.max, Math.max(def.min, Math.round((atual + dir * def.step) / def.step) * def.step));
      const arred = Math.round(novo * 100) / 100;
      if (arred === atual) return false;
      def.set(o, arred);
      return true;
    }
    default:
      return false;
  }
}

/** Texto do valor da opção para a tela. */
export function optionValueLabel(def: OptionDef, o: Opcoes, extra: { telaCheia?: boolean; resolucao?: string } = {}): string {
  switch (def.kind) {
    case 'choice': {
      const label = def.choices.find((c) => c.value === def.get(o))?.label ?? '?';
      // Mostra a resolução real em uso (ex.: "Alta (1920×1080)").
      return def.id === 'video.render' && extra.resolucao ? `${label.split(' (')[0]} (${extra.resolucao})` : label;
    }
    case 'toggle':
      return def.get(o) ? 'Ligado' : 'Desligado';
    case 'slider': {
      const v = def.get(o);
      const cheios = Math.round(((v - def.min) / (def.max - def.min)) * 10);
      return `${'■'.repeat(cheios)}${'□'.repeat(10 - cheios)} ${Math.round(v * 100)}%`;
    }
    case 'action':
      return extra.telaCheia ? 'Sair' : 'Entrar';
    case 'info':
      return def.value(o);
  }
}
