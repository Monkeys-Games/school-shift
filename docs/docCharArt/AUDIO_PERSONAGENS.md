# Áudio dos personagens

Descrição dos sons de cada aluno-herói, por ação e por era. Base: tabela de kits (GDD 5.2), lista de efeitos sonoros (GDD 13) e os sprites de combate de 64 px.

## Regras gerais

- **Timbre por era.** Passado: madeira, metal, couro, cordas acústicas, sopros. Futuro: synth, zumbido elétrico, bitcrush leve, estalos digitais. O mesmo gesto soa nas duas eras; muda o material do som.
- **Momento do som.** O som de impacto toca no começo do quadro de golpe da animação (coluna "Toca em"). Tempos medidos a partir do início da animação.
- **Duração.** Ataque básico até 250 ms (ele repete muito). Habilidade até 800 ms. Entrada até 600 ms.
- **Variações.** 3 variações por ataque básico (pitch ±5% já resolve parte), 1 a 2 por habilidade e Entrada.
- **Volume.** Ataque básico mais baixo que habilidade e Entrada; o impacto no inimigo (SFX25) é separado e soma por cima.
- **Fonte.** S = sintetizável (ZzFX / jsfxr), G = gravação própria, B = biblioteca CC0/CC-BY.

## Sons comuns a todos

| Ação | Passado | Futuro | Toca em | Fonte |
|---|---|---|---|---|
| Dash | Whoosh curto de pano, com leve raspar de bota no chão no começo | Whoosh com filtro passa-alta e um "zip" elétrico no fim | 0 ms, dura cerca de 150 ms | S |
| Passos (walk) | Bota em pedra, alternando pé (4 variações) | Sola em metal molhado (4 variações) | Quadros 1 e 4 do walk | B |
| Dano no herói | Grunhido curto em gromelô + pancada surda | Mesmo grunhido + estalo digital curto | No acerto | G + S |
| Queda (death) | Corpo caindo + nota descendente de alaúde | Corpo caindo + nota descendente de synth com glitch | Quadro 3 da morte (cerca de 270 ms) | S + G |
| Entrada em campo (entry) | Giz riscando rápido na lousa | Giz riscando + chiado de holograma | 0 ms, dura cerca de 220 ms | G |
| Acorde de troca | 2 notas no alaúde, uma tônica por aluno | As mesmas 2 notas em synth | Ao entrar com Right Shift | S |

## Dona Cida (Guardiã)

Escudo-torre no Passado, escudo de plasma no Futuro. Sons pesados, graves e metálicos.

| Ação | Passado (Dama Cida) | Futuro (CDA-1 "Muralha") | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: golpe de escudo em arco | Whoosh grave do escudo + "tum" metálico abafado de escudo de madeira com borda de ferro | Whoosh + baque de placa de energia, com zumbido grave curto | 200 ms | B / S |
| Habilidade: Bloqueio (2 s) | Escudo erguendo com rangido de couro + "clang" ao firmar; projétil refletido toca um "ting" agudo | Campo de força ligando (subida de zumbido) + loop baixo enquanto dura; reflexão com "zap" | 80 ms (firmar) | B / S |
| Entrada: Investida | Passos pesados acelerando + impacto de escudo no chão com tremor grave | Propulsor curto + impacto com onda de choque grave e reverb curto | No impacto | S |
| Acorde | Notas graves, firmes (intervalo de quinta) | Mesmo intervalo em synth grave | | S |

## Kenji (Atirador)

Arco de caçador no Passado, smartgun no Futuro. Sons secos e precisos.

| Ação | Passado (Kenji Flecha-Certa) | Futuro (Kenji.exe) | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: projétil | Corda de arco soltando + flecha cortando o ar | Disparo laser curto, agudo, com cauda descendente | 120 ms | B / S |
| Habilidade: Tiro Perfurante (carrega até 1 s) | Corda esticando com rangido crescente (loop enquanto segura) + disparo forte e mais grave | Carga elétrica subindo de pitch (loop) + disparo grosso com chiado longo | Carga: ao segurar; disparo: ao soltar | S |
| Entrada: Rajada (5 tiros em leque) | 5 cordas em sequência rápida, quase sobrepostas | 5 lasers em sequência rápida, pitch subindo | No disparo | S |
| Acorde | Notas médias, intervalo de terça maior | Mesmo intervalo em synth | | S |

## Lívia (Feiticeira)

Cajado com orbe. Sons mágicos, cristalinos, com brilho.

| Ação | Passado (Lívia das Runas) | Futuro (L1V14) | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: orbe que deixa Lento | Sino de vidro curto + sopro mágico saindo do cajado | Bip digital + "glitch" curto (bitcrush rápido) | 240 ms | S |
| Habilidade: Círculo Rúnico / Campo de Glitch (3 s) | Cajado batendo no chão + acorde de sinos girando, loop baixo enquanto a área existe | Pancada digital + loop de estática e chiado rítmico | 80 ms (cajado no chão) | S |
| Entrada: Congelar | Gelo cristalizando (estalos agudos subindo) | Tela congelando: som parando de repente com zumbido agudo | No acerto | S + B |
| Acorde | Notas agudas, intervalo de sexta | Mesmo intervalo em synth brilhante | | S |

## Duda (Ladino)

Duas adagas, combo rápido. Sons curtos, cortantes, discretos.

| Ação | Passado (Duda Mão-Leve) | Futuro (Duda//Ghost) | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: combo de 3 golpes | Lâmina curta cortando o ar, bem seca; o 3º golpe é mais forte e grave | Lâmina térmica: zumbido curto + corte; 3º golpe com chiado maior | 0 ms em cada golpe (o golpe é o 1º quadro, 60 ms) | B / S |
| Crítico | Impacto + "ting" metálico (SFX26) | Impacto + "ting" digital | No acerto | S |
| Habilidade: Investida Sombria (dash que atravessa) | Whoosh rápido e escuro + corte no fim | Teleporte curto (zip agudo) + corte térmico | 80 ms | S |
| Entrada: Emboscada (invisível 1 s) | Sopro abafado, som some como fumaça | Camuflagem ligando: chiado descendente até o silêncio | 0 ms | S |
| Acorde | Notas médias, intervalo de quarta, staccato | Mesmo intervalo em synth staccato | | S |

## Seu Bené (Clérigo)

Cajado de madeira no Passado, ferramentas e nanomedicina no Futuro. Sons calmos, quentes, de cura.

| Ação | Passado (Frei Benedito) | Futuro (Dr. Bené) | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: cajado / agulha curta | Cajado de madeira batendo, seco e oco | Agulha pneumática: "tss" curto + clique | 170 ms | B / S |
| Habilidade: Santuário / Nanocura (zona de cura 4 s) | Coro curto "aaah" + sino suave, loop leve enquanto a zona existe | Zumbido suave de nanomáquinas + bips de monitor cardíaco em ritmo lento | 80 ms | S + G |
| Entrada: Bênção (cura a party) | Sino de igreja pequeno + acorde maior ascendente | Bip de sistema + acorde maior em synth, ascendente | 0 ms | S |
| Acorde | Notas graves e suaves, intervalo de oitava | Mesmo intervalo em synth macio | | S |

## Rafa (Bardo)

Alaúde no Passado, DJ de rádio pirata no Futuro. O som é a arma: ritmo e melodia.

| Ação | Passado (Menestrel) | Futuro (DJ R4FA) | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: onda sonora em cone que empurra | Acorde forte de alaúde (strum de cima para baixo), com sopro grave curto | Batida de grave (kick) + "wub" curto de sintetizador | 150 ms | S + G |
| Habilidade: Canção de Marcha (buff 6 s) | Melodia curta e alegre de alaúde (4 a 6 notas) que sobe | Scratch de vinil + drop curto de batida eletrônica | 80 ms | S + G |
| Entrada: Refrão | Refrão de 2 compassos curtos, assobiado + alaúde | Sample vocal cortado ("hey!") + batida | 0 ms | G + S |
| Acorde | Acorde maior completo de alaúde (é o bardo) | Mesmo acorde em synth com chiado de rádio | | S |

## Tati (Alquimista)

Frascos e poções. Sons de vidro, líquido borbulhando e ácido.

| Ação | Passado (Boticária) | Futuro (T4T1) | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: frasco arremessado + poça ácida | Soltura: whoosh curto; impacto: vidro quebrando + chiado de ácido no chão | Soltura: whoosh; impacto: cápsula estourando + chiado químico com borbulhas | Soltura a 200 ms; vidro no impacto do projétil | B / G |
| Poça ácida (2 s) | Borbulhar baixo e contínuo | Borbulhar com zumbido elétrico | Enquanto dura | S |
| Habilidade: Caldeirão (nuvem 4 s) | Frasco quebrando aos pés + "puff" de gás e borbulhar de caldeirão em loop | Cápsula estourando + gás pressurizado escapando, loop de chiado | 80 ms | B / S |
| Entrada: Coquetel (3 frascos) | 3 vidros quebrando em sequência rápida | 3 estouros de cápsula em sequência | Nos impactos | B |
| Acorde | Notas médias com leve desafino (é o caos) | Mesmo intervalo em synth com vibrato | | S |

## Jonas (Lutador)

Punhos enfaixados no Passado, braço biônico no Futuro. Sons de impacto físico, pesados e curtos.

| Ação | Passado (Irmão Jonas) | Futuro (J0NAS) | Toca em | Fonte |
|---|---|---|---|---|
| Ataque: 2 socos | Soco cortando o ar + pancada surda de mão enfaixada; o 2º soco um pouco mais grave | Servo do braço biônico (zumbido curto) + pancada metálica | 0 ms em cada soco (o golpe é o 1º quadro, 60 ms) | B / S |
| Habilidade: Agarrão (agarra e arremessa) | Agarrar: pano puxando + grunhido; arremesso: whoosh grave; queda do inimigo: baque forte | Agarrar: garra mecânica travando; arremesso: servo forçando + whoosh; queda: baque metálico | Agarrar a 0 ms; arremesso a 300 ms | G + B / S |
| Entrada: Queda (salto com impacto) | Grito curto + impacto no chão com tremor grave | Propulsor do braço + impacto com onda elétrica grave | No pouso | S + G |
| Acorde | Notas graves e curtas, intervalo de quinta, batidas fortes | Mesmo intervalo em synth com distorção | | S |

## Pontos para o time decidir

- As tônicas exatas do acorde de cada aluno (8 notas que não se choquem quando dois alunos trocam em sequência).
- Se os loops de habilidade (Bloqueio, Círculo, Santuário, Caldeirão) tocam o tempo todo ou só no início, para não poluir a mixagem com 4 alunos.
- Quem grava os sons de voz (grunhidos, "hey!", grito do Jonas) na sessão de gravação prevista no GDD 13.
