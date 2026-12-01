// Lista de opções do menu (dados puros, sem Phaser).
// Para adicionar uma opção nova: acrescente uma linha em OPTIONS (e o campo em SaveData.opcoes,
// com valor padrão em defaultSave). A OptionsScene desenha e navega sozinha.
import { COLOR_FILTERS, type ColorFilter } from '@/core/colorFilters';
import { REBINDABLE_ACTIONS, effectiveBinds, isOneHandLocked, type BindSlot, type RebindableAction } from '@/core/keyBindings';
import { keyLabel } from '@/core/keyNames';
import type { SaveData } from '@/core/SaveManager';
import { tr } from '@/core/i18n';
import { isLocale, LOCALE_NAMES, LOCALES } from '@/core/locale';

export type Opcoes = SaveData['opcoes'];

export const OPTION_TABS = [
  { id: 'video', label: tr('Vídeo') },
  { id: 'audio', label: tr('Áudio') },
  { id: 'controles', label: tr('Controles') },
  { id: 'acessibilidade', label: tr('Acessib.') },
] as const;
export type OptionTab = (typeof OPTION_TABS)[number]['id'];

/** Efeito colateral que a cena aplica depois de mudar a opção. */
export type OptionEffect = 'display' | 'audio' | 'fps' | 'binds' | 'colorFilter' | 'idioma' | 'nenhum';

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
  moveUp: tr('Mover para cima'),
  moveDown: tr('Mover para baixo'),
  moveLeft: tr('Mover para a esquerda'),
  moveRight: tr('Mover para a direita'),
  attack: tr('Atacar'),
  skill: tr('Habilidade'),
  dash: tr('Dash'),
  timeShift: tr('Ir para a aula'),
  partySwap: tr('Trocar aluno'),
  interact: tr('Interagir'),
  help: tr('Mostrar ou ocultar controles'),
  guide: tr('Guia da tela'),
  collection: tr('Coleção de cartas'),
};

const BIND_HINT = tr('Enter troca a tecla · ←→ escolhe principal ou alternativa · Backspace apaga');
const ONE_HAND_HINT = tr('Definida pelo modo uma mão (aba Acessibilidade).');

const COLOR_FILTER_LABELS: Record<ColorFilter, string> = {
  nenhum: tr('Desligado'),
  protanopia: tr('Protanopia'),
  deuteranopia: tr('Deuteranopia'),
  tritanopia: tr('Tritanopia'),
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
  label: tr('Pausa'),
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
    id: 'geral.idioma',
    tab: 'video',
    label: tr('Idioma'),
    kind: 'choice',
    efeito: 'idioma',
    dica: tr('Muda o idioma de todo o jogo. O jogo recarrega e a aula em andamento é perdida.'),
    choices: LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] })),
    get: (o) => o.idioma,
    set: (o, v) => {
      if (isLocale(v)) o.idioma = v;
    },
  },
  {
    id: 'video.escala',
    tab: 'video',
    label: tr('Modo de tela'),
    kind: 'choice',
    efeito: 'display',
    dica: tr('Preencher ocupa a janela toda e mostra o entorno da sala; Escala inteira mostra só a sala, com bordas.'),
    choices: [
      { value: 'preencher', label: tr('Preencher') },
      { value: 'inteira', label: tr('Escala inteira') },
    ],
    get: (o) => o.video.escala,
    set: (o, v) => (o.video.escala = v as Opcoes['video']['escala']),
  },
  {
    id: 'video.render',
    tab: 'video',
    label: tr('Resolução'),
    kind: 'choice',
    efeito: 'display',
    dica: tr('Alta = resolução nativa do monitor (em tela cheia, ocupa o monitor inteiro). Média é mais leve. Retro = 480×270.'),
    choices: [
      { value: 'alta', label: tr('Alta (nativa)') },
      { value: 'media', label: tr('Média') },
      { value: 'retro', label: tr('Retro 480×270') },
    ],
    get: (o) => o.video.render,
    set: (o, v) => (o.video.render = v as Opcoes['video']['render']),
  },
  { id: 'video.telaCheia', tab: 'video', label: tr('Tela cheia'), kind: 'action', action: 'telaCheia', efeito: 'display', dica: tr('Também funciona com F11.') },
  {
    id: 'video.fps',
    tab: 'video',
    label: tr('Mostrar FPS'),
    kind: 'toggle',
    efeito: 'fps',
    get: (o) => o.video.mostrarFps,
    set: (o, v) => (o.video.mostrarFps = v),
  },
  volume('audio.geral', tr('Volume geral'), 'geral'),
  volume('audio.musica', tr('Música'), 'musica'),
  volume('audio.sfx', tr('Efeitos sonoros'), 'sfx'),
  ...bindRows,
  pauseRow,
  {
    id: 'bind.restaurar',
    tab: 'controles',
    label: tr('Restaurar padrão'),
    kind: 'action',
    action: 'restaurarTeclas',
    efeito: 'binds',
    dica: tr('Volta todas as teclas para o padrão do jogo.'),
  },
  {
    id: 'acess.flashes',
    tab: 'acessibilidade',
    label: tr('Reduzir flashes'),
    kind: 'toggle',
    efeito: 'nenhum',
    dica: tr('Transições de tempo mais curtas e sem zoom.'),
    get: (o) => o.reduzirFlashes,
    set: (o, v) => (o.reduzirFlashes = v),
  },
  {
    id: 'acess.tremor',
    tab: 'acessibilidade',
    label: tr('Tremor de tela'),
    kind: 'toggle',
    efeito: 'nenhum',
    dica: tr('Tremor da câmera em golpes, dano e explosões.'),
    get: (o) => o.tremorTela,
    set: (o, v) => (o.tremorTela = v),
  },
  {
    id: 'acess.hitStop',
    tab: 'acessibilidade',
    label: tr('Congelar no golpe'),
    kind: 'toggle',
    efeito: 'nenhum',
    dica: tr('A ação para por um instante a cada golpe e quando o aluno toma dano.'),
    get: (o) => o.hitStop,
    set: (o, v) => (o.hitStop = v),
  },
  {
    id: 'acess.daltonismo',
    tab: 'acessibilidade',
    label: tr('Filtro de daltonismo'),
    kind: 'choice',
    efeito: 'colorFilter',
    dica: tr('Ajusta as cores da tela inteira para separar melhor vermelho, verde e azul.'),
    choices: COLOR_FILTERS.map((value) => ({ value, label: COLOR_FILTER_LABELS[value] })),
    get: (o) => o.daltonismo,
    set: (o, v) => (o.daltonismo = v as ColorFilter),
  },
  {
    id: 'acess.umaMao',
    tab: 'acessibilidade',
    label: tr('Modo uma mão'),
    kind: 'toggle',
    efeito: 'binds',
    dica: tr('Tudo no lado esquerdo: Q aula, E trocar, R habilidade, F ataca com mira automática, Espaço dash.'),
    get: (o) => o.umaMao,
    set: (o, v) => (o.umaMao = v),
  },
  {
    id: 'acess.dicas',
    tab: 'acessibilidade',
    label: tr('Dicas do tutorial'),
    kind: 'toggle',
    efeito: 'nenhum',
    dica: tr('Balões que ensinam o Shift da esquerda (tempo) e o da direita (turma), e o guia de cada tela na primeira vez.'),
    get: (o) => o.dicasTutorial,
    set: (o, v) => (o.dicasTutorial = v),
  },
  {
    id: 'acess.controles',
    tab: 'acessibilidade',
    label: tr('Janela de controles'),
    kind: 'toggle',
    efeito: 'nenhum',
    dica: tr('Mostra os controles da tela atual na lateral esquerda. A tecla de mostrar ou ocultar fica em Controles.'),
    get: (o) => o.janelaControles,
    set: (o, v) => (o.janelaControles = v),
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
      return def.get(o) ? tr('Ligado') : tr('Desligado');
    case 'slider': {
      const cheios = Math.round(sliderFraction(def, o) * 10);
      return `${'■'.repeat(cheios)}${'□'.repeat(10 - cheios)} ${sliderPercent(def, o)}`;
    }
    case 'action':
      if (def.action === 'restaurarTeclas') return 'Enter';
      return extra.telaCheia ? tr('Sair') : tr('Entrar');
    case 'info':
      return def.value(o);
    case 'bind':
      return bindValueLabel(def, o, null, false);
  }
}
