# Música de fundo (provisória)

Enquanto as faixas M01 a M03 da C-03 não chegam em OGG, o tema "A Crônica de Aurora" é sintetizado em código com o ZzFX. Ele segue o GDD 12.2: 100 BPM, Ré dórico, 16 compassos (A 8 + B 8), loop de 38,4 s com exatamente 1.693.440 amostras a 44,1 kHz.

## Onde fica cada parte

| Arquivo | O que faz |
|---|---|
| `src/core/musicTheme.ts` | A partitura: acordes por compasso e a melodia em notação `Nota:colcheias` (ex.: `D5:2`, `-:2` é pausa) |
| `src/core/music.ts` | Instrumentos, os cinco arranjos (três calmos e dois de combate) e o render do loop (as caudas das notas dão a volta para o início, então o loop não estala) |
| `src/core/musicRouter.ts` | Escolhe o arranjo pelos eventos (Presente no título e na sala de aula, a era atual durante a história) e liga a camada de combate enquanto a sala tem inimigos |
| `src/core/AudioDirector.ts` | Toca os cinco arranjos juntos, sincronizados, e troca só o ganho (crossfade de 250 ms, com atraso opcional) |
| `src/core/musicCues.ts` | Atraso do crossfade na saída do Left Shift e busca dos OGG pelo ID da faixa |
| `src/systems/MusicPlayer.ts` | Carrega os OGG que existirem, renderiza os arranjos que faltam no `AudioContext` do Phaser e aplica o volume de Música das Opções |

## Arranjos

| Camada | Quando toca | Instrumentos |
|---|---|---|
| Presente | Título, sala de aula, boletim | Piano (melodia e acordes), baixo suave, escovinha nos tempos 2 e 4 |
| Passado | História no Passado, sala limpa | Flauta doce (melodia), alaúde em colcheias, bordão de viela em Ré e Lá |
| Futuro | História no Futuro, sala limpa | Lead serra com eco (melodia), arpejo em colcheias, baixo serra em mínimas, pad |
| Combate Passado (M04) | Por cima do Passado enquanto há inimigos | Tambor de guerra com pele, caixa medieval no 2 e 4 com rufo, viela em colcheias, baixo de alaúde |
| Combate Futuro (M05) | Por cima do Futuro enquanto há inimigos | Bumbo em todos os tempos, caixa com palma no 2 e 4, chimbal e baixo serra em semicolcheias, acorde curto no contratempo |

As camadas de combate passam por uma saturação suave (`tanh`) antes de normalizar, para os picos da percussão não deixarem o resto baixo. Elas precisam soar na faixa média e aguda: caixinha de notebook e fone simples quase não reproduzem o grave abaixo de 300 Hz. O teste `makes the combat layer stand out on laptop speakers` cobra isso.

A camada de combate entra em 500 ms no evento `room:combatStart` (sala com inimigos ou chefe) e sai em 2 s com `room:cleared` ou `boss:defeated`, como no GDD 12.2. Ao ir para o Presente no meio da luta ela sai junto com a troca; ao voltar para a sala ainda ativa, ela volta. O arranjo calmo é normalizado para pico 0,55 e o de combate para 0,45, então os dois juntos não estouram.

## Como ajustar

1. `npm run dev`, clique na tela para liberar o áudio.
2. Edite a melodia ou os acordes em `src/core/musicTheme.ts`, ou o timbre de um instrumento em `INSTRUMENTS` (`src/core/music.ts`). Cada compasso da melodia precisa somar 8 colcheias; o teste acusa se não somar.
3. No console do navegador, `shiftMusic` é o player ativo.

A música começa no clique da tela "Clique para começar a aula" (evento `ui:gameStarted`), antes do logo da abertura. Os navegadores bloqueiam áudio até o primeiro clique ou tecla, então essa tela garante a música desde a abertura em qualquer navegador; nos que liberam áudio sozinhos, ela também espera o clique, para o comportamento ser o mesmo.

Cada arranjo leva cerca de 300 ms para renderizar. O Presente é renderizado no boot e os outros quatro logo depois, entrando no loop já sincronizados.

## Tempo da troca no Left Shift

A saída do Left Shift dura 600 ms (300 ms com "reduzir flashes"). O GDD 3.2.3 põe o crossfade para o Presente na "Saída 2", então a troca espera e só começa 350 ms depois do Shift (50 ms com "reduzir flashes"): os 250 ms terminam no instante em que a sala de aula aparece. A camada de combate sai junto. A conta fica em `exitCrossfadeDelayMs` e usa `BALANCE.timeShift.musicCrossfadeMs`. No retorno o crossfade para a era começa na hora, como pede a "Retorno 1".

## Aba oculta

O Phaser suspende o `AudioContext` quando a janela perde o foco (`pauseOnBlur`, ligado por padrão) e retoma ao voltar; como todos os stems usam o mesmo relógio, eles seguem alinhados. O `MusicPlayer` também zera o volume da música com a aba oculta, por garantia.

## Faixas em OGG

Coloque os stems em `public/assets/audio/music/`. O nome só precisa começar pelo ID da faixa (M01 Presente, M02 Passado, M03 Futuro, M04 Combate Passado, M05 Combate Futuro), por exemplo `M02_cronica_passado.ogg`; o plugin `music-manifest` do `vite.config.ts` lista a pasta sozinho. Cada camada com OGG usa o arquivo; as que não têm continuam com o arranjo sintetizado. Se um arquivo não puder ser lido, aparece um aviso no console e a camada cai no sintetizado. Todos os stems precisam ter exatamente 1.693.440 amostras a 44,1 kHz (GDD 12.2) para não saírem de sincronia. Um stem com outro tamanho também gera aviso no console (com o tamanho lido e o esperado) e a camada cai no sintetizado, para não tocar fora de sincronia.
