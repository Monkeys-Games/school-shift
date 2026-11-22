// Cálculo puro do tamanho da tela (sem Phaser), para poder testar.
//
// O jogo é pensado em 480×270 (coordenadas lógicas). Para não borrar, o canvas é desenhado na
// resolução real da tela (backW × backH) e as câmeras dão zoom de backW/480. Assim textos e
// formas ficam nítidos, e a pixel art continua com pixels duros (pixelArt: true).
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';

/** 'preencher': ocupa o máximo da janela em 16:9. 'inteira': só escalas inteiras (pixel perfeito, com bordas). */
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

  const cssW = Math.min(w, (h * GAME_WIDTH) / GAME_HEIGHT);
  const cssH = (cssW * GAME_HEIGHT) / GAME_WIDTH;
  let backW: number;
  if (render === 'retro') backW = GAME_WIDTH;
  else {
    const alvo = render === 'media' ? (cssW * ratio) / 2 : cssW * ratio;
    // Múltiplo de 16 → a altura (9/16) também é inteira.
    backW = Math.floor(Math.min(alvo, MAX_BACK_W) / 16) * 16; // para baixo: nunca passa da janela
    backW = Math.max(GAME_WIDTH, backW);
  }
  const backH = (backW * GAME_HEIGHT) / GAME_WIDTH;
  // Em 'alta' sem limite atingido, o canvas aparece 1:1 (sem o navegador re-escalar e duplicar colunas de pixels).
  if (render === 'alta' && cssW * ratio <= MAX_BACK_W && backW / ratio <= cssW) {
    return { cssW: backW / ratio, cssH: backH / ratio, backW, backH, zoom: backW / GAME_WIDTH };
  }
  return { cssW, cssH, backW, backH, zoom: backW / GAME_WIDTH };
}
