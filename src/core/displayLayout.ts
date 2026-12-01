// Cálculo puro do tamanho da tela (sem Phaser), para poder testar.
import { VIEW_HEIGHT, VIEW_WIDTH } from '@/config/constants';

export type ModoEscala = 'preencher' | 'inteira';
/** 'alta': resolução nativa da tela. 'media': metade (mais leve). 'retro': 480×270 esticado. */
export type QualidadeRender = 'alta' | 'media' | 'retro';

export interface DisplayLayout {
  /** Tamanho do canvas na página (px CSS). */
  cssW: number;
  cssH: number;
  /** Tamanho real do canvas (pixels desenhados). */
  backW: number;
  backH: number;
  /** Zoom das câmeras: pixels desenhados por pixel lógico. */
  zoom: number;
}

/** Limite de largura desenhada, para não pesar em telas 4K. */
export const MAX_BACK_W = 2560;
const MEDIUM_DOWNSCALE = 2;
const MIN_INTEGER_ZOOM = 2;

export function computeLayout(
  win: { w: number; h: number },
  dpr: number,
  escala: ModoEscala,
  render: QualidadeRender,
): DisplayLayout {
  const ratio = dpr > 0 ? dpr : 1;
  const w = Math.max(1, win.w);
  const h = Math.max(1, win.h);

  if (escala === 'inteira') {
    // Escala inteira em pixels do aparelho: cada pixel lógico vira n×n pixels reais.
    const n = Math.max(1, Math.floor(Math.min((w * ratio) / VIEW_WIDTH, (h * ratio) / VIEW_HEIGHT)));
    const cssW = (VIEW_WIDTH * n) / ratio;
    const cssH = (VIEW_HEIGHT * n) / ratio;
    const maxN = Math.max(1, Math.floor(MAX_BACK_W / VIEW_WIDTH));
    const k = render === 'retro' ? 1 : render === 'media' ? Math.max(1, Math.floor(n / 2)) : Math.min(n, maxN);
    return { cssW, cssH, backW: VIEW_WIDTH * k, backH: VIEW_HEIGHT * k, zoom: k };
  }

  if (render === 'retro') return retroLayout(w, h);
  return fillLayout(w * ratio, h * ratio, ratio, render);
}

function retroLayout(w: number, h: number): DisplayLayout {
  const cssW = Math.min(w, (h * VIEW_WIDTH) / VIEW_HEIGHT);
  const cssH = (cssW * VIEW_HEIGHT) / VIEW_WIDTH;
  return { cssW, cssH, backW: VIEW_WIDTH, backH: VIEW_HEIGHT, zoom: 1 };
}

function fillLayout(pixelW: number, pixelH: number, ratio: number, render: QualidadeRender): DisplayLayout {
  const downscale = render === 'media' ? MEDIUM_DOWNSCALE : Math.max(1, Math.ceil(pixelW / MAX_BACK_W));
  const backW = Math.max(1, Math.floor(pixelW / downscale));
  const backH = Math.max(1, Math.floor(pixelH / downscale));
  const fit = Math.min(backW / VIEW_WIDTH, backH / VIEW_HEIGHT);
  const zoom = fit >= MIN_INTEGER_ZOOM ? Math.floor(fit) : fit;
  return { cssW: (backW * downscale) / ratio, cssH: (backH * downscale) / ratio, backW, backH, zoom };
}

export interface ContentSpan {
  top: number;
  bottom: number;
}

export function cameraCenterY(viewHeight: number, span: ContentSpan): number {
  const contentHeight = span.bottom - span.top;
  if (viewHeight >= contentHeight) return (span.top + span.bottom) / 2;
  return span.bottom - viewHeight / 2;
}
