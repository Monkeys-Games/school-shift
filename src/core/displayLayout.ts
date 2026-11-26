// Cálculo puro do tamanho da tela (sem Phaser), para poder testar.
//
// O jogo é pensado em 480×270 (coordenadas lógicas). Para não borrar, o canvas é desenhado na
// resolução real da tela (backW × backH) e as câmeras dão zoom de backW/480. Assim textos e
// formas ficam nítidos, e a pixel art continua com pixels duros (pixelArt: true).
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';

/** 'preencher': ocupa a janela inteira com zoom inteiro; a sobra mostra o entorno da sala. 'inteira': só escalas inteiras, com bordas. */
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
    const n = Math.max(1, Math.floor(Math.min((w * ratio) / GAME_WIDTH, (h * ratio) / GAME_HEIGHT)));
    const cssW = (GAME_WIDTH * n) / ratio;
    const cssH = (GAME_HEIGHT * n) / ratio;
    const maxN = Math.max(1, Math.floor(MAX_BACK_W / GAME_WIDTH));
    const k = render === 'retro' ? 1 : render === 'media' ? Math.max(1, Math.floor(n / 2)) : Math.min(n, maxN);
    return { cssW, cssH, backW: GAME_WIDTH * k, backH: GAME_HEIGHT * k, zoom: k };
  }

  if (render === 'retro') return retroLayout(w, h);
  return fillLayout(w * ratio, h * ratio, ratio, render);
}

function retroLayout(w: number, h: number): DisplayLayout {
  const cssW = Math.min(w, (h * GAME_WIDTH) / GAME_HEIGHT);
  const cssH = (cssW * GAME_HEIGHT) / GAME_WIDTH;
  return { cssW, cssH, backW: GAME_WIDTH, backH: GAME_HEIGHT, zoom: 1 };
}

function fillLayout(pixelW: number, pixelH: number, ratio: number, render: QualidadeRender): DisplayLayout {
  const downscale = render === 'media' ? MEDIUM_DOWNSCALE : Math.max(1, Math.ceil(pixelW / MAX_BACK_W));
  const backW = Math.max(1, Math.floor(pixelW / downscale));
  const backH = Math.max(1, Math.floor(pixelH / downscale));
  const fit = Math.min(backW / GAME_WIDTH, backH / GAME_HEIGHT);
  const zoom = fit >= 1 ? Math.floor(fit) : fit;
  return { cssW: (backW * downscale) / ratio, cssH: (backH * downscale) / ratio, backW, backH, zoom };
}
