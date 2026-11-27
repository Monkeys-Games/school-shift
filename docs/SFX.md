# SFX do jogo (C-04)

Os efeitos sonoros do MVP são sintetizados em código com ZzFX, sem arquivo de áudio. Fonte da lista: GDD, seção 13.

## Onde fica cada parte

| Arquivo | O que faz |
|---|---|
| `src/core/sfx.ts` | Catálogo `SFX` (id, linha do GDD, parâmetros do ZzFX) e `SfxRouter`, que liga cada evento do `EventBus` a um som |
| `src/core/zzfx.ts` | Gerador de amostras do ZzFX (licença em `docs/THIRD_PARTY_LICENSES.md`) |
| `src/systems/SfxPlayer.ts` | Toca as amostras no `AudioContext` do Phaser (GDD 15.5), com o volume de SFX das Opções |

## Como ajustar um som

1. `npm run dev`, clique na tela para liberar o áudio.
2. No console do navegador: `shiftSfx.play('swap')` (qualquer id do catálogo).
3. Ajuste no [ZzFX Designer](https://killedbyapixel.github.io/ZzFX/) e cole o array no campo `zzfx` do id em `src/core/sfx.ts`.

Ordem dos parâmetros (a mesma do Designer): volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo, filter.

- `shape`: 0 seno, 1 triângulo, 2 serra, 3 tan, 4 ruído, 5 quadrada.
- `filter`: negativo é passa-baixa, positivo é passa-alta.
- `minGapMs`: intervalo mínimo entre dois toques do mesmo som (hits seguidos).
- `loop`: toca até o `SfxRouter` mandar parar (catraca da roleta). Para emendar sem estalo, a duração deve ser múltipla de `repeatTime`.

## Evento → som

| Evento | Som |
|---|---|
| `time:freezeStart` | `shiftExit` |
| `time:returnStart` | `shiftReturn` |
| `time:shiftDenied` (exceto `antiDuploToque` e `transicao`) | `shiftDenied` |
| `giz:changed` ao encher | `chalkFull` |
| `party:swapOut` | `chalkPoof` |
| `party:swapIn` | `swap` (+ `perfectSwap` na Troca Perfeita) |
| `party:swapDenied` (exceto `mesmoHeroi`) | `swapDenied` |
| `party:heroDown` | `heroDown` |
| `player:attack` | `attackPast` / `attackFuture` |
| `player:hit` / `player:crit` | `impact` (+ `crit`) |
| `player:damaged` | `heroHurt` |
| `player:dash` | `dash` |
| `enemy:killed` | `enemyDeathPast` / `enemyDeathFuture` |
| `roulette:spinStart` → `roulette:brake` → `roulette:stopped` | `rouletteSpin` (loop) → `rouletteBrake` → `rouletteStop` |
| `buffs:granted` | `buffGranted` |
| `moral:revealed` | `moralRevealed` |
| `ui:navigate` / `ui:confirm` / `narration:optionChosen` | `uiMove` / `uiConfirm` |

Sons gravados (giz, papel, vozes) vão em OGG para `public/assets/audio/sfx/` (convenção do `WORKFLOW_EQUIPE.md`). O `SfxPlayer` ainda só toca os sintetizados; carregar os OGG fica para quando eles existirem.
