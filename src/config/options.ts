// Lista de opções do menu (dados puros, sem Phaser).
// Para adicionar uma opção nova: acrescente uma linha em OPTIONS (e o campo em SaveData.opcoes,
// com valor padrão em defaultSave). A OptionsScene desenha e navega sozinha.
import { COLOR_FILTERS, type ColorFilter } from '@/core/colorFilters';
import { REBINDABLE_ACTIONS, effectiveBinds, isOneHandLocked, type BindSlot, type RebindableAction } from '@/core/keyBindings';
import { keyLabel } from '@/core/keyNames';
import type { SaveData } from '@/core/SaveManager';

export type Opcoes = SaveData['opcoes'];

export const OPTION_TABS = [
  { id: 'video', label: 'Vídeo' },
  { id: 'audio', label: 'Áudio' },
  { id: 'controles', label: 'Controles' },
  { id: 'acessibilidade', label: 'Acessib.' },
] as const;
export type OptionTab = (typeof OPTION_TABS)[number]['id'];

/** Efeito colateral que a cena aplica depois de mudar a opção. */
export type OptionEffect = 'display' | 'audio' | 'fps' | 'binds' | 'colorFilter' | 'nenhum';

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
  action: 'telaCheia' | 'restaurarTeclas';
}

export interface BindOption extends Base {
  kind: 'bind';
  action: RebindableAction;
}

/** Linha só de leitura (ex.: teclas atuais, enquanto o remapeamento não existe). */
export interface InfoOption extends Base {
  kind: 'info';
  value(o: Opcoes): string;
}

export type OptionDef = ChoiceOption | ToggleOption | SliderOption | ActionOption | InfoOption | BindOption;

export const ACTION_NAMES: Record<RebindableAction, string> = {
  moveUp: 'Mover para cima',
  moveDown: 'Mover para baixo',
  moveLeft: 'Mover para a esquerda',
  moveRight: 'Mover para a direita',
  attack: 'Atacar',
  skill: 'Habilidade',
  dash: 'Dash',
  timeShift: 'Ir para a aula',
  partySwap: 'Trocar aluno',
  interact: 'Interagir',
};

const BIND_HINT = 'Enter troca a tecla · ←→ escolhe principal ou alternativa · Backspace apaga';
const ONE_HAND_HINT = 'Definida pelo modo uma mão (aba Acessibilidade).';

const COLOR_FILTER_LABELS: Record<ColorFilter, string> = {
  nenhum: 'Desligado',
  protanopia: 'Protanopia',
  deuteranopia: 'Deuteranopia',
  tritanopia: 'Tritanopia',
};

const bindRows: BindOption[] = REBINDABLE_ACTIONS.map((action) => ({
  id: `bind.${action}`,
  tab: 'controles',
  label: ACTION_NAMES[action],
  kind: 'bind',
  efeito: 'binds',
  dica: BIND_HINT,
  action,
}));

const pauseRow: InfoOption = {
  id: 'bind.pause',
  tab: 'controles',
  label: 'Pausa',
  kind: 'info',
  efeito: 'nenhum',
  value: (o) => o.binds.pause.map(keyLabel).join(' / '),
};

export function bindHint(def: BindOption, o: Opcoes): string {
  return isOneHandLocked(def.action, o.umaMao) ? ONE_HAND_HINT : BIND_HINT;
}

export interface BindSlotView {
  label: string;
  selected: boolean;
  empty: boolean;
}

const EMPTY_SLOT = '-';
const CAPTURING_SLOT = '...';

export function bindSlots(def: BindOption, o: Opcoes, selectedSlot: BindSlot | null, capturing: boolean): BindSlotView[] {
  const codes = effectiveBinds(o.binds, o.umaMao)[def.action];
  return ([0, 1] as const).map((slot) => {
    const code = codes[slot];
    const selected = slot === selectedSlot;
    const label = capturing && selected ? CAPTURING_SLOT : code ? keyLabel(code) : EMPTY_SLOT;
    return { label, selected, empty: !code && !(capturing && selected) };
  });
}

export function bindValueLabel(def: BindOption, o: Opcoes, selectedSlot: BindSlot | null, capturing: boolean): string {
  return bindSlots(def, o, selectedSlot, capturing)
    .map((slot) => (slot.selected ? `[${slot.label}]` : slot.label))
    .join(' / ');
}

export function sliderPercent(def: SliderOption, o: Opcoes): string {
  return `${Math.round(def.get(o) * 100)}%`;
}

export function sliderFraction(def: SliderOption, o: Opcoes): number {
  return Math.min(1, Math.max(0, (def.get(o) - def.min) / (def.max - def.min)));
}

export const OPTIONS: OptionDef[] = [
  {
    id: 'video.escala',
    tab: 'video',
    label: 'Modo de tela',
    kind: 'choice',
    efeito: 'display',
    dica: 'Preencher ocupa a janela toda e mostra o entorno da sala; Escala inteira mostra só a sala, com bordas.',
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
  pauseRow,
  {
    id: 'bind.restaurar',
    tab: 'controles',
    label: 'Restaurar padrão',
    kind: 'action',
    action: 'restaurarTeclas',
    efeito: 'binds',
    dica: 'Volta todas as teclas para o padrão do jogo.',
  },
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
    dica: 'Tremor da câmera em golpes, dano e explosões.',
    get: (o) => o.tremorTela,
    set: (o, v) => (o.tremorTela = v),
  },
  {
    id: 'acess.hitStop',
    tab: 'acessibilidade',
    label: 'Congelar no golpe',
    kind: 'toggle',
    efeito: 'nenhum',
    dica: 'A ação para por um instante a cada golpe e quando o aluno toma dano.',
    get: (o) => o.hitStop,
    set: (o, v) => (o.hitStop = v),
  },
  {
    id: 'acess.daltonismo',
    tab: 'acessibilidade',
    label: 'Filtro de daltonismo',
    kind: 'choice',
    efeito: 'colorFilter',
    dica: 'Ajusta as cores da tela inteira para separar melhor vermelho, verde e azul.',
    choices: COLOR_FILTERS.map((value) => ({ value, label: COLOR_FILTER_LABELS[value] })),
    get: (o) => o.daltonismo,
    set: (o, v) => (o.daltonismo = v as ColorFilter),
  },
  {
    id: 'acess.umaMao',
    tab: 'acessibilidade',
    label: 'Modo uma mão',
    kind: 'toggle',
    efeito: 'binds',
    dica: 'Tudo no lado esquerdo: Q aula, E trocar, R habilidade, F ataca com mira automática, Espaço dash.',
    get: (o) => o.umaMao,
    set: (o, v) => (o.umaMao = v),
  },
  {
    id: 'acess.dicas',
    tab: 'acessibilidade',
    label: 'Dicas do tutorial',
    kind: 'toggle',
    efeito: 'nenhum',
    dica: 'Balões que ensinam o Shift da esquerda (tempo) e o da direita (turma).',
    get: (o) => o.dicasTutorial,
    set: (o, v) => (o.dicasTutorial = v),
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
      const cheios = Math.round(sliderFraction(def, o) * 10);
      return `${'■'.repeat(cheios)}${'□'.repeat(10 - cheios)} ${sliderPercent(def, o)}`;
    }
    case 'action':
      if (def.action === 'restaurarTeclas') return 'Enter';
      return extra.telaCheia ? 'Sair' : 'Entrar';
    case 'info':
      return def.value(o);
    case 'bind':
      return bindValueLabel(def, o, null, false);
  }
}
