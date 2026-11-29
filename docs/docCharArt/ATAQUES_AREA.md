# Ataques e áreas desenhados por código

Inventário de todo efeito de ataque que hoje é desenhado com círculo, arco, retângulo ou linha do Phaser, com a ficha para desenhar cada um como sprite. O que já tem arte no atlas `fx` (smear FX06, projéteis FX07, explosão FX08, poof FX03, onda sonora do Rafa) fica de fora.

## Regras para todos

- **A hitbox não muda.** O tamanho vem da regra de jogo (raio em px do mundo). O sprite cobre exatamente esse raio; o código escala o sprite se o raio crescer por sinergia.
- **Desenho circular de cima, não elipse.** O chão está em 3/4 a 30 graus, mas a área de dano é um círculo no mundo. Desenhar a área achatada faria o jogador errar a distância. Áreas no chão são desenhadas redondas (como em Hades), com o detalhe interno sugerindo o chão (runas, rachaduras).
- **Perigo do inimigo sempre vermelho-laranja** (`perigo` `#D9473F`) e mais contrastado que o cenário escuro; área do aluno nas cores do kit. Nunca usar vermelho em área do aluno.
- **Telégrafo em 2 tempos:** contorno pulsando durante a preparação e preenchimento que cresce até o instante do golpe. O jogador lê "quando" pelo preenchimento.
- **Duas eras quando o efeito existe nas duas:** Passado (giz, pedra, runas, tinta) e Futuro (holograma, grade de dados, neon). Chave com `<era>` como o FX07.
- **Opção "reduzir flashes":** os sprites não podem depender de piscar branco. O pulso é feito por alpha no código e é desligado com a opção.
- **Tamanho do quadro:** o diâmetro da área arredondado para cima em múltiplo de 16. Círculo de raio 64 → quadro 128×128.
- **Segmentos esticáveis (FX29, FX30, FX31, FX33):** o código repete o quadro ao longo da linha e usa a altura do próprio quadro como espessura. Um quadro de 16×4 vira uma faixa de 4 px.
- **Formato de entrega:** atlas `fx_areas` (gerado por `art/tools/fx/build_area_fx.py`), tags no padrão `fxNN_<era>_<nome>`, com `_idle` no fim quando o efeito fica em loop.

## Alunos

### FX15 Onda de Choque (Dona Cida, entrada; Jonas, Queda)
- **Código:** `ondaDeChoque` em `src/combat/kits.ts`. Hoje: círculo de giz com 15% de preenchimento e contorno de 1 px, cresce 10% e some em 250 ms.
- **Área:** raio 48 px (Cida, cresce com sinergia) e 40 px (Jonas). Quadro 96×96.
- **Ideia:** anel de impacto que se abre do centro para fora, com poeira de giz e lascas de pedra no Passado; anel de energia azul-branca com estilhaços de pixel no Futuro. Para o Jonas, rachaduras curtas no chão no primeiro quadro (ele cai de um salto).
- **Quadros:** 5 × 50 ms, toca uma vez. Q1 brilho pequeno no centro, Q2 e Q3 anel abrindo até o raio, Q4 e Q5 anel desfazendo em poeira.
- **Chave:** `fx15_<era>_onda_choque`.

### FX16 Escudo frontal (Dona Cida, Bloqueio)
- **Código:** `Hero.ts`, `escudoGfx`. Hoje: arco de 2 px, raio 12, 103 graus à frente, cor giz, enquanto bloqueia (2 s).
- **Área:** arco à frente do herói, raio 12 px. Quadro 32×32, apontando para a direita (o código gira).
- **Ideia:** escudo de luz em meia-lua com borda dourada; no Futuro, painel hexagonal translúcido. Um quadro extra de "reflexo" quando um projétil bate.
- **Quadros:** loop de 3 × 100 ms (`_idle`) + reflexo de 3 × 50 ms.
- **Chave:** `fx16_<era>_escudo_idle`, `fx16_<era>_escudo_reflexo`.

### FX17 Carga do Tiro Perfurante (Kenji)
- **Código:** `Hero.ts`. Hoje: círculo dourado de 1 px que fecha de raio 14 para 6 ao longo de 1 s.
- **Área:** em volta do herói, quadro 32×32.
- **Ideia:** partículas douradas sendo puxadas para o arco, anel fechando. O tiro sai sozinho ao completar 1 s, então não há estado de "carga cheia" para desenhar.
- **Quadros:** 6 × ~166 ms, tocados ao longo de 1 s de carga.
- **Chave:** `fx17_carga`.

### FX18 Escudo recebido (qualquer aluno com escudo)
- **Código:** `Hero.ts`. Hoje: círculo azul-claro de 1 px, raio 10, enquanto houver escudo.
- **Ideia:** bolha fina azul com dois brilhos girando. Combina com o ícone de escudo do FX09.
- **Quadros:** loop 4 × 120 ms. Quadro 32×32. **Chave:** `fx18_escudo_idle`.

### FX19 Círculo Rúnico (Lívia, habilidade)
- **Código:** `poca` com `r: 64, ms: 3000, cor: 0x4fb06d` em `kits.ts`; desenho em `Arena.addZone`. Hoje: círculo verde com 22% de preenchimento e contorno 70%. É o círculo verde da imagem de referência.
- **Área:** raio 64 px, 3 s, Lento 50%, dano a cada 0,5 s. Quadro 128×128.
- **Ideia:** Passado: círculo de runas verdes desenhado a giz no chão, com anel externo de símbolos girando devagar. Futuro ("Campo de Glitch"): grade de pixels verdes com linhas de varredura e quadrados falhando.
- **Quadros:** entrada 4 × 60 ms (o círculo se desenha), loop 4 × 120 ms (`_idle`, runas pulsando), saída 3 × 60 ms (some antes dos 3 s acabarem).
- **Chave:** `fx19_<era>_circulo_runico` (entrada e saída) e `fx19_<era>_circulo_runico_idle`.

### FX20 Congelar (Lívia, entrada)
- **Código:** `kits.ts` (`FREEZE_RADIUS = 48`). Hoje: círculo azul-gelo com 25% de preenchimento que some.
- **Área:** raio 48 px, quadro 96×96.
- **Ideia:** explosão de cristais de gelo que nascem do chão em anel, com névoa branca. Futuro: estilhaços de vidro ciano e o texto "FREEZE" em pixel opcional.
- **Quadros:** 5 × 60 ms, toca uma vez. O "congelado" no inimigo é o FX09.
- **Chave:** `fx20_<era>_congelar`.

### FX21 Santuário (Seu Bené, habilidade)
- **Código:** `kits.ts`, `addZone` com `r: 56, cor: 0xf2e08a`, 4 s. Hoje: círculo amarelo-claro.
- **Área:** raio 56 px, cura 4% por segundo. Quadro 112×112 (arredondar para 128×128).
- **Ideia:** Passado: círculo de luz dourada com uma cruz/estrela de giz no centro e partículas subindo. Futuro ("Nanocura"): anel de nanorrobôs verde-água com cruz de hospital holográfica.
- **Quadros:** entrada 3 × 60 ms, loop 4 × 150 ms com partículas subindo, saída 3 × 60 ms.
- **Chave:** `fx21_<era>_santuario` e `fx21_<era>_santuario_idle`.

### FX22 Poça tóxica (Tati, ataque)
- **Código:** `kits.ts`, impacto do frasco: `poca` com `r: 16, ms: 2000, cor: 0x9ad94f`.
- **Área:** raio 16 px, 2 s, envenena. Quadro 32×32.
- **Ideia:** respingo de líquido verde com bolhas que estouram, vidro quebrado no primeiro quadro. Futuro: gosma de dados verde-limão com pixels borbulhando.
- **Quadros:** impacto 3 × 50 ms, loop 3 × 120 ms (bolhas), saída 2 × 80 ms.
- **Chave:** `fx22_<era>_poca`, `fx22_<era>_poca_idle`.

### FX23 Caldeirão (Tati, habilidade)
- **Código:** `kits.ts`, `poca` com `r: 56, ms: 4000, cor: 0x7ac94f`, inimigos dentro causam -20% de dano.
- **Área:** raio 56 px, 4 s. Quadro 128×128.
- **Ideia:** nuvem tóxica baixa sobre o chão, com 3 ou 4 bolhas grandes e caveirinhas de vapor saindo. Diferente da FX22 no formato (nuvem com bordas fofas, não poça lisa).
- **Quadros:** entrada 4 × 60 ms, loop 4 × 150 ms, saída 3 × 80 ms.
- **Chave:** `fx23_<era>_caldeirao`, `fx23_<era>_caldeirao_idle`.

### FX24 Estouro dos frascos (Tati, entrada)
- **Código:** `kits.ts` linha do `circle(x, y, 18, 0x9ad94f, 0.4)`.
- **Área:** raio 18 px, quadro 48×48.
- **Ideia:** explosão de vidro verde, menor que a FX08 e na cor do kit.
- **Quadros:** 4 × 50 ms. **Chave:** `fx24_<era>_frasco`.

## Inimigos comuns e elites

### FX25 Golpe frontal do inimigo (E01, EL1, chefes no combo)
- **Código:** `golpeFrontal` em `src/entities/behaviors/common.ts`. Hoje: fatia vermelha com 30% de alpha, some em 150 ms. É o leque vermelho da imagem de referência.
- **Área:** cone com o alcance e a abertura de cada um (E01: 24 px, 120 graus). Quadro 64×64 apontando para a direita.
- **Ideia:** rastro de golpe pesado em vermelho-laranja, mais grosso e sujo que o smear do aluno (FX06), com faíscas na ponta. É do inimigo: nunca branco.
- **Quadros:** 3 × 40 ms. O código escala pela razão alcance/32.
- **Aberturas:** uma versão por abertura de cone (90, 120 e 144 graus); o código escolhe a mais próxima da abertura de cada inimigo (E01 120, B1 90, EL1 144).
- **Chave:** `fx25_golpe_inimigo_90`, `fx25_golpe_inimigo_120`, `fx25_golpe_inimigo_144`.

### FX26 Telégrafo de cone (E01, EL1 e chefes antes do golpe)
- **Código:** `Telegraphs.cone`, chamado pelo `Combo` (400 ms padrão).
- **Ideia:** contorno do cone em vermelho tracejado, com preenchimento que avança do herói-alvo para trás até encher no instante do golpe.
- **Quadros:** 6 quadros de preenchimento (o código escolhe pelo tempo de preparação) + contorno separado. Quadro 64×64.
- **Aberturas:** as mesmas três do golpe (90, 120 e 144 graus), escolhidas pela abertura do inimigo.
- **Chave:** `fx26_aviso_cone_90`, `fx26_aviso_cone_120`, `fx26_aviso_cone_144`.

### FX27 Telégrafo de círculo (E06, EL1, chefes e explosivos)
- **Código:** `Telegraphs.circle`. Usado por E06 Bombardeiro (40 px, 1 s), EL1 giro (56 px, 0,8 s), B2 pisão (64 px, 0,7 s), Explosivos do vilão (raio do buff, 0,8 s, cor Caos `#8A5CD6`), invocação de inimigos (10 px, 0,5 s, cor giz).
- **Ideia:** anel de perigo com marcas nos 4 pontos cardeais e preenchimento que cresce do centro. Uma versão base em branco para o código tingir (vermelho para golpes, roxo para Explosivos, giz para invocações).
- **Quadros:** anel em loop 2 × 120 ms + 6 quadros de preenchimento escolhidos pelo tempo. Desenhar em 128×128 e o código reduz.
- **Chave:** `fx27_aviso_circulo_idle`, `fx27_aviso_circulo_preenche`.

### FX28 Círculo de invocação (B1 Esqueletos, B3 Borrões)
- **Código:** `telegraphCircle(..., 10, 500, COLORS.giz)` em `bosses.ts`.
- **Ideia:** pequeno círculo de giz com símbolo de caveira (Passado) ou portal de pixels (Futuro) que se abre; o inimigo aparece no último quadro.
- **Quadros:** 5 × 100 ms, quadro 32×32. **Chave:** `fx28_<era>_invocacao`.

### FX29 Telégrafo de linha e seta (E02, E03, EL2, B1, B2)
- **Código:** `Telegraphs.line` e `Telegraphs.arrow`. E02 Atirador: linha de 220 px por 0,5 s. E03 e investidas: seta até a parede. EL2 e B2: leque de 3 e 5 linhas.
- **Ideia:** linha de mira tracejada que fica mais densa até o disparo; a seta da investida com pontas em chevron que correm na direção do avanço.
- **Quadros:** segmento repetível de 16×4 px (o código estica ao longo da linha) com 3 quadros de animação + ponta de seta 16×16.
- **Chave:** `fx29_aviso_linha_idle`, `fx29_aviso_seta`.

### FX30 Elo de escudo (E05 Suporte)
- **Código:** `basic.ts`, linha amarela de 0,9 de alpha entre o Suporte e cada aliado, some em 400 ms.
- **Ideia:** feixe de luz amarelo-pálido com partículas correndo do Suporte para o aliado; pode reusar o segmento esticável da FX29.
- **Quadros:** segmento 16×4 com 3 × 60 ms. **Chave:** `fx30_elo_escudo`.

## Chefes

### FX31 Correntes em cruz (B1 Rei Sem Rosto, fase A Corte)
- **Código:** `addLaser` em `bosses.ts` com `cor: 0xc0c0c0`, 4 feixes de 150 px girando 22 graus/s a partir do trono. Hoje: linha cinza de 2 px.
- **Ideia:** corrente de ferro com elos visíveis, presa ao trono, girando. Faíscas onde ela raspa o chão.
- **Quadros:** segmento de elo 16×8 repetível (o código estica e gira). Loop 2 × 100 ms.
- **Chave:** `fx31_corrente_idle`.

### FX32 Poça de sombra (B1, teleporte) e rastro de investida (B1)
- **Código:** `ReiSemRosto.poca`: raio 24 px por 6 s, cor `#402060` no teleporte; raio 12 px por 3 s, cor `#C0A060` no rastro.
- **Ideia:** sombra roxa líquida com olhos/brilhos fracos (teleporte) e poeira dourada assentada (rastro).
- **Quadros:** loop 3 × 150 ms. Quadros 48×48 e 32×32. **Chave:** `fx32_poca_sombra_idle`, `fx32_rastro_poeira_idle`.

### FX33 Lasers giratórios (B2 Diretora Nula, Overdrive)
- **Código:** `addLaser` com 2 feixes de 260 px girando 45 graus/s, cor padrão `#FF3FA0`.
- **Ideia:** feixe neon magenta com núcleo branco e bordas tremendo, com fagulhas no ponto onde toca a parede.
- **Quadros:** segmento 16×6 repetível, loop 3 × 60 ms + emissor 16×16 + impacto 16×16.
- **Chave:** `fx33_laser_idle`, `fx33_laser_emissor_idle`, `fx33_laser_impacto_idle`.

### FX34 Rastro elétrico (B2, investida em L)
- **Código:** `addZone` com raio 10 px por 4 s, cor `#5AD1E0`, deixado ao longo do caminho.
- **Ideia:** poça de eletricidade ciano com raios curtos pulando. Também troca a linha de aviso da investida para ciano (já é ciano no código).
- **Quadros:** loop 3 × 80 ms, quadro 24×24. **Chave:** `fx34_rastro_eletrico_idle`.

### FX35 Varrida (B3 Apagador)
- **Código:** `Apagador.varrida`: aviso em retângulo de giz por 1 s, depois retângulo branco 60% que some; faixa horizontal ou vertical da arena.
- **Ideia:** a faixa vira lousa sendo apagada: no aviso, contorno de giz tracejado com setas; no golpe, a esponja/apagador gigante passando e deixando rastro de pó branco.
- **Quadros:** aviso como segmento repetível 16×16 com 2 quadros; golpe 6 × 50 ms com o apagador (32×32) correndo pela faixa e pó atrás.
- **Chave:** `fx35_varrida_aviso_idle`, `fx35_varrida_apagador`, `fx35_varrida_po`.

### FX36 Lado quente e lado frio (B3, fase Red/Blue Shift)
- **Código:** retângulo de metade da arena, laranja `#FF8A3A` ou azul `#3A9AFF` com 14% de alpha.
- **Ideia:** sobreposição com textura: brasas subindo no lado quente, cristais de gelo no lado frio.
- **Quadros:** textura repetível 32×32 em loop 4 × 120 ms por lado.
- **Chave:** `fx36_lado_quente_idle`, `fx36_lado_frio_idle`.

## Efeitos gerais

### FX37 Anel do Juramento (buff do vilão X08)
- **Código:** `Arena.ts`, círculo rosa (cor Coração `#E07AB8`) de raio 64 que some em 400 ms quando o inimigo morre e cura aliados.
- **Ideia:** anel de corações/notas rosas abrindo, para o jogador entender que os inimigos em volta foram curados.
- **Quadros:** 5 × 60 ms, quadro 128×128. **Chave:** `fx37_juramento`.

### FX38 Torre Portátil (buff B09)
- **Código:** `Arena.addTurret`, quadrado de giz 8×8 com contorno azul (cor Engenho).
- **Ideia:** mini-torre de madeira com besta (Passado) ou drone-torreta (Futuro), 16×16, com quadro de disparo.
- **Quadros:** idle 2 × 200 ms + tiro 2 × 60 ms. **Chave:** `fx38_<era>_torre_idle`, `fx38_<era>_torre_tiro`.

### FX39 Fumaça da Emboscada (evento de sala)
- **Código:** `WorldScene.ts`, círculo verde de raio 12 que dobra de tamanho e some em 500 ms onde um E01 aparece.
- **Ideia:** nuvem de fumaça verde-escura saindo do chão. Pode ser o FX03 tingido se não houver tempo.
- **Quadros:** 5 × 100 ms, quadro 48×48. **Chave:** `fx39_fumaca`.

### Fora deste inventário
- **Anel da Troca Perfeita:** já previsto como FX04 (arte no fluxo do B-06).
- **Aura de buff do inimigo e barra de escudo:** FX10, feito por shader/código de propósito; não vira sprite.
- **Ondas sonoras do Rafa, smear, projéteis e explosões:** já têm arte (FX06, FX07, FX08).

## Prioridade sugerida

1. O que aparece em toda sala: FX25 golpe do inimigo, FX26 aviso de cone, FX27 aviso de círculo, FX29 linha e seta.
2. Habilidades que o jogador usa sempre: FX19 Círculo Rúnico, FX21 Santuário, FX22 e FX23 da Tati, FX15 Onda de Choque, FX16 Escudo.
3. Chefes: FX31, FX33, FX35, FX36, FX28, FX32, FX34.
4. Restante: FX17, FX18, FX20, FX24, FX30, FX37, FX38, FX39.

## Para integrar (trilha A, task A-20)

Cada efeito acima segue o mesmo caminho dos FX06 a FX08: se a chave existir no atlas, o código toca o sprite; se não, continua desenhando por código. Os efeitos em área precisam de duas coisas que hoje não existem: escalar o sprite pelo raio da regra e tocar `entrada` → `_idle` → `saída` dentro da duração da zona.
