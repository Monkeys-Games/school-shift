# Música de fundo (provisória)

Enquanto as faixas M01 a M03 da C-03 não chegam em OGG, o tema "A Crônica de Aurora" é sintetizado em código com o ZzFX. Ele segue o GDD 12.2: 100 BPM, Ré dórico, 16 compassos (A 8 + B 8), loop de 38,4 s com exatamente 1.693.440 amostras a 44,1 kHz.

## Onde fica cada parte

| Arquivo | O que faz |
|---|---|
| `src/core/musicTheme.ts` | A partitura: acordes por compasso e a melodia em notação `Nota:colcheias` (ex.: `D5:2`, `-:2` é pausa) |
| `src/core/music.ts` | Instrumentos, os cinco arranjos (três calmos e dois de combate) e o render do loop (as caudas das notas dão a volta para o início, então o loop não estala) |
| `src/core/musicRouter.ts` | Escolhe o arranjo pelos eventos (Presente no título e na sala de aula, a era atual durante a história) e liga a camada de combate enquanto a sala tem inimigos |
| `src/core/AudioDirector.ts` | Toca os cinco arranjos juntos, sincronizados, e troca só o ganho (crossfade de 250 ms no Left Shift) |
| `src/systems/MusicPlayer.ts` | Renderiza os arranjos no `AudioContext` do Phaser e aplica o volume de Música das Opções |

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

## Quando os OGG chegarem

Trocar `renderMusicLayer` por buffers decodificados dos stems em `MusicPlayer`. O `AudioDirector` e o `MusicRouter` continuam iguais.
