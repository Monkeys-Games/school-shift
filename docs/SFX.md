# SFX do jogo (C-04)

Os efeitos sonoros do MVP são sintetizados em código com ZzFX, sem arquivo de áudio. Fonte da lista: GDD, seção 13.

## Onde fica cada parte

| Arquivo | O que faz |
|---|---|
| `src/core/sfx.ts` | Catálogo `SFX` (id, linha do GDD, parâmetros do ZzFX) e `SfxRouter`, que liga cada evento do `EventBus` a um som |
| `src/core/attackSounds.ts` | Som da arma de cada aluno por era: camadas, momento do golpe (`hitAtMs`), golpe final do combo e som de acerto próprio |
| `src/core/skillSounds.ts` | Som da Habilidade, da Entrada e da soltura do Tiro Perfurante de cada aluno por era, em camadas com atraso e tom próprios |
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
- Catraca da roleta: o `ClassroomScene` emite `roulette:tick` a cada fatia que passa pelo ponteiro, e o `SfxRouter` toca duas camadas juntas, como a palheta de uma roda de prêmios: `rouletteClick` (estalo seco de ruído) e `rouletteTick` (o "tac" de plástico). O tom do `rouletteTick` cai só um pouco na freada; quem dá a sensação de desacelerar é o espaço entre os tiques. O tique precisa ser mais curto que o intervalo entre fatias no giro livre (50 ms). A freada começa na velocidade do giro livre (`quadBrakeDurationMs`), para os tiques só desacelerarem.
- Whoosh (dash e golpes corpo a corpo): onda seno ou triângulo com `noise` alto (2 a 3) vira um ruído com tom central, mais encorpado que a forma 4. O `attack` de algumas dezenas de ms dá o "crescer" do whoosh.
- Habilidades e Entradas seguem `docs/docCharArt/AUDIO_PERSONAGENS.md` e ficam dentro dos limites dele: até 800 ms por Habilidade e 600 ms por Entrada (o teste cobra). Elas não passam pelo `minGapMs`, porque várias camadas repetem o mesmo som de propósito.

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
| `player:attack` | A arma do aluno na era atual, conforme `docs/docCharArt/AUDIO_PERSONAGENS.md`: camadas tocadas juntas no quadro do golpe (ex.: Kenji no Passado = `bowString` + `arrowWhoosh` a 120 ms). O último golpe do combo da Duda e do Jonas sai mais grave |
| `player:hit` / `player:crit` | Som de acerto da arma, quando o aluno tem um (Kenji: `arrowThunk` / `laserHit`); senão `impact` (pancada grave curta) com `impactSnap` (estalo seco). O crítico soma `crit`. O `player:swing`, emitido antes do kit aplicar o dano, marca o quadro do golpe: um acerto que chega antes dele espera esse quadro, junto com a arma, e um projétil que acerta depois toca na hora |
| `player:damaged` | `heroHurt` |
| `player:dash` | `dash` |
| `player:blocked` (golpe no escudo da Dona Cida) | Passado: `shieldClang` (+ `reflectTing` se refletiu um projétil). Futuro: `plasmaBlock` (+ `reflectZap`) |
| `player:skill` | Habilidade do aluno na era (ex.: Kenji estica o arco com `bowDraw`; Rafa toca uma escala no alaúde) |
| `player:chargeReleased` | Soltura do Tiro Perfurante: corda ou laser mais graves |
| `party:entryFired` | Entrada do aluno na era (ex.: Rajada = 5 cordas seguidas; Coquetel = 3 vidros quebrando) |
| `enemy:killed` | `enemyDeathPast` / `enemyDeathFuture` |
| `roulette:tick` (uma por fatia) / `roulette:brake` / `roulette:stopped` | `rouletteClick` + `rouletteTick` / `rouletteBrake` (atrito) / `rouletteStop` |
| `roulette:cardFlipped` (uma por carta da revelação) | `cardFlip` (papel virando); na carta do vilão, `villainCard` (acorde grave) |
| `buffs:granted` | `buffGranted` |
| `moral:revealed` | `moralRevealed` |
| `ui:navigate` / `ui:confirm` / `narration:optionChosen` | `uiMove` / `uiConfirm`. Emitidos pelo `MenuList`, pelas Opções (linha, aba, valor e ativar), pelo mapa (passar o mouse num caminho, escolher o nó e as opções de loja, recreio e evento) e pela escolha de era da Aula |

Sons gravados (giz, papel, vozes) vão em OGG para `public/assets/audio/sfx/` (convenção do `WORKFLOW_EQUIPE.md`). O `SfxPlayer` ainda só toca os sintetizados; carregar os OGG fica para quando eles existirem.
