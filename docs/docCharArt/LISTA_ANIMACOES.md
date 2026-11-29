# Lista de animações — SHIFT: Turno da Noite

> Base: GDD 5.2 (kits), 5.3 (Sinergias), 6.2 e 6.3 (inimigos e chefes), 7 (buffs), 11.4 a 11.10 (assets e pipeline), 3.2.3 e 3.3.3 (feedbacks).
> Dono: Pessoa B (arte). Código dos efeitos feitos em código: Pessoa A.
> **Sem restrição de tempo** (decisão do time): esta lista é o escopo completo da 1.0.

## Legenda

| Marca | Significado |
|---|---|
| (GDD) | Quantidade de quadros já definida no GDD |
| [NOVO] | **Proposta nova**, não prevista no GDD. Precisa de validação |
| **[BL→AS]** | Blender (render em passos) → limpeza e export no Aseprite |
| **[AS]** | Desenhado à mão no Aseprite (com o MCP `diivi/aseprite-mcp` para recolor, tags e export) |
| **[COD]** | Feito em código no Phaser (shader, partícula, tween, gráfico). Sem sprite |
| **[FG]** | Figma (wireframe ou mockup; o arte final sai no Aseprite) |
| **[KR]** | Krita (paintover de cenário e retratos) |

**Convenções**
- **Taxa:** 8 a 12 fps, interpolação constante (como pixel art à mão). Efeitos curtos podem rodar a 12 a 16 fps.
- **Direções do herói (GDD 11.3):** baixo, cima e lado; o lado é espelhado (3 direções). O spike B-02 manteve as 3 direções (GDD 11.10, C-05); as 4 direções não foram testadas e custariam só o render.
- **Dano:** tint branco por código (0 quadros).
- **Nomes de tag (Aseprite):** `aluno_<id>_<era>_<acao>_<dir>` (padrão do workflow) e `inimigo_<id>_<era>_<acao>_<dir>` (aprovado pelo time; ex.: `inimigo_e01_passado_walk_side`). Tudo em minúsculas. Ações sem direção omitem o `_<dir>` (ex.: `aluno_cida_passado_death`). Chefes: `chefe_<id>_f<fase>_<acao>`, com o id do código e a fase a partir de 1 (ex.: `chefe_b1_f2_trono`). VFX: `fx<id>[_<era>]_<nome>[_<dir>]` (ex.: `fx03_poof`, `fx07_passado_flecha`; ver seção 3.1). Para o resto: `ui_<nome>`, `prop_<nome>`.
- **Vocabulário do carregador (A-07, já na `develop`):** qualquer nome de ação vale e entra no jogo sem mexer em código. Heróis usam `idle`, `walk`, `attack`, `skill`, `entry`, `death`, `dash` e `skill_hold`. Repetem em loop: `idle`, `walk`, `stunned`, `skill_hold`, `trono`, `espectro`, `superaquecer` e `vulneravel`; as demais tocam uma vez. Se a fase de um chefe não tiver `idle`, o jogo usa a animação em loop da fase. Direções: `down`, `up` e `side` (olhando para a direita; a esquerda é espelhada), ou `left` e `right` próprios; ações sem direção também são espelhadas para a esquerda. Fonte: `docs/WORKFLOW_EQUIPE.md`, seção 1.
- **Duas eras:** quando o asset existe nas duas eras, a base é Passado e o Futuro é repasse (recolor + overlays, DA-20) salvo indicação.

---

## 1. Alunos-heróis (8 alunos × 2 eras)

**Ferramenta:** **[BL→AS]**: o spike B-02 aprovou o Blender (GDD 11.10, C-05). Os 3 figurinos (civil, Passado, Futuro) saem do mesmo modelo e das mesmas animações.

### 1.1 Conjunto-padrão por herói e por era (GDD: 35 quadros)

| Animação | Quadros | Direções | Total | Notas |
|---|---|---|---|---|
| `idle` | 2 | 3 | 6 | respiração leve |
| `walk` | 4 | 3 | 12 | |
| `attack` | 3 | 3 | 9 | ataque básico do arquétipo (1.3) |
| `skill` | 3 | 1 | 3 | pose da Habilidade (1.3) |
| `entry` | 2 | 1 | 2 | aparição "desenhada" ao entrar pela troca (contorno branco 100 ms) |
| `death` | 3 | 1 | 3 | |
| **Total (GDD)** | | | **35** | × 8 alunos × 2 eras = 560 |

### 1.2 Extras por herói e por era [NOVO]

| Animação | Quadros | Para quê |
|---|---|---|
| `dash` [NOVO] | 2 × 3 direções = 6 | pose de esquiva (dash 64 px em 0,15 s). Se não houver, o dash usa `walk` com rastro por código |
| `hurt` [NOVO] | 0 (tint) | já é tint por código |
| `swap_out` [NOVO] | 0 | usa o FX03 (poof de giz) sobre o herói; o herói some por alpha |
| `skill_hold` [NOVO] (Guardiã e Atirador) | ver 1.3 | habilidades que seguram a pose (Bloqueio, Tiro Perfurante) |

### 1.3 Ataque, Habilidade e Entrada por kit

As colunas "efeito" são sprites de VFX (seção 3) ou código. O quadro do herói é o do conjunto-padrão, mais as poses extras indicadas.

| Aluno / arquétipo | `attack` (3f × 3 dir) | `skill` | Efeito da Habilidade | Efeito da Entrada |
|---|---|---|---|---|
| **Dona Cida / Guardiã** | golpe de escudo em arco 90° | segura o escudo à frente; [NOVO] `skill_hold` 2f em loop | **Bloqueio**: escudo frontal 2 s, 4f em loop + clarão de reflexo 3f | **Investida**: onda de choque raio 48 px, anel 6f + "provocado" (status) |
| **Kenji / Atirador** | disparo, 9 dano (muzzle 2f) | carregar: [NOVO] `skill_hold` 3f em loop (até 1 s) + tiro 2f | **Tiro Perfurante**: feixe/projétil grande, 3f | **Rajada**: 5 projéteis em leque 60°, flash 3f + FX07 |
| **Lívia / Feiticeira** | cajado/orbe, Lento 30% | gesto de conjuração | **Círculo Rúnico / Campo de Glitch**: zona raio 64 px, 6f em loop (por era) | **Congelar**: explosão de gelo 6f + sobreposição "congelado" |
| **Duda / Ladino** | combo 3 golpes (7/7/12): 3f por direção cobrem os 3 golpes | mergulho/corte | **Investida Sombria**: dash 96 px com rastro (smear FX06) + gotas de **sangramento** | **Emboscada**: fade de invisibilidade 4f (alpha por código) + brilho do crítico garantido |
| **Seu Bené / Clérigo** | cajado/agulha | gesto de bênção | **Santuário / Nanocura**: zona raio 56 px, 6f em loop, pulsos de cura | **Bênção**: pulso de cura 5f sobre os 4 retratos e sobre os heróis |
| **Rafa / Bardo** | onda sonora em cone 50° (cone 3f) | toca/solta nota | **Canção de Marcha**: aura de notas na party, 6f em loop (persiste após a troca) | **Refrão**: redemoinho de notas 5f |
| **Tati / Alquimista** | arremesso de frasco (alcance 96 px) + poça ácida 4f | prepara a mistura | **Caldeirão**: nuvem tóxica raio 56 px, 6f em loop | **Coquetel**: 3 frascos em arco + respingo 5f |
| **Jonas / Lutador** | 2 socos (3f cobrem os 2 golpes) | agarra à frente; [NOVO] `skill_throw` 3f | **Agarrão**: agarra e arremessa 80 px; rastro do inimigo 3f | **Queda**: salto com impacto raio 40 px, anel 6f + estrelas de atordoado 3f |

### 1.4 Estados visuais dos heróis [NOVO] (Sinergia, buffs e Morais)

Feitos em **[AS]** como overlay sobre o sprite (sem redesenhar o herói), em loop de 4 quadros salvo indicação.

| Estado | Quadros | Usado por |
|---|---|---|
| Aura **Reforço** (laranja) | 4 em loop | Par do Bené; Extra "Reforço Total" (aura em toda a party) |
| Aura **Compasso** (amarela, notas) | 4 em loop | Par do Rafa; Extra "Compasso Total" |
| Aura **Ciclo Completo** (dourada) | 6 em loop | Quarteto Ciclo Completo (dano +25%) |
| Aura **Reação em Cadeia** (laranja/vermelha) | 6 em loop | Quarteto Reação em Cadeia |
| Escudo de Giz | 4 em loop | buff B18 e escudos de Santuário |
| Invulnerabilidade (piscada) | 0 (por código) | 1 s de retorno do Presente, dash |
| Clone-isca | 4 (sprite do herói translúcido) | buff B14 Sombra no Dash |
| Torreta | idle 2 + atirar 2 + sumir 3 = 7 | buff B09 Torre Portátil |
| Revive / Déjà Vu | 6 (rebobinar) | buffs B15 e B19 |

---

## 2. Alunos na sala de aula e Professor (Presente)

**Ferramenta:** **[BL→AS]** (mesmo modelo, figurino civil) ou **[AS]**.

| ID | Animação | Quadros | Total | Notas |
|---|---|---|---|---|
| CH10 | Aluno: `atencao` (4 poses: olhar a lousa, anotar, cochichar, cabecear) | 4 (poses) | 32 (8 alunos) | reage à narração |
| CH10 | Aluno: `lousa_idle` (de pé na lousa) | 2 | 16 | os 4 da party |
| CH10 | Aluno: `levantar` / `sentar` | 3 | 24 | entrada e saída da party |
| CH10 | Aluno: `reacao` | 1 | 8 | acompanha a bolha CH14 |
| CH11 | Professor: `idle` | 2 | 2 | 32×48 |
| CH11 | Professor: `gesticular` | 3 | 3 | |
| CH11 | Professor: `escrever_lousa` | 4 | 4 | sincroniza com FX12 |
| CH11 | Professor: `virar` | 2 | 2 | |
| CH12 | Professor retrato: 4 expressões | 4 (poses) | 4 | 64×64, estático |
| CH14 | Bolhas de reação (coração, ideia, olhar, exclamação, ferramenta, risada, susto, força, sono) | 2 | 18 | 16×16, loop |

Os alunos também precisam de uma versão **"desenhada em giz"** que se colore ao retornar (**[COD]**, shader de revelação; sem sprite extra).

---

## 3. VFX, skills e efeitos de combate

### 3.1 Sprites de VFX (GDD 11.8)

| ID | Nome | Ferramenta | Quadros | Tamanho | Eras |
|---|---|---|---|---|---|
| FX03 | Poof de giz (troca) | [AS] | 8 | 32×32 | única |
| FX04 | Anel dourado (Troca Perfeita; também Quarteto) | [AS] | 6 | 48×48 | única |
| FX05 | Faíscas de impacto (lascas / glitch) | [AS] | 4 por era | 16×16 | 2 |
| FX06 | Rastro de golpe (smear) | [AS] | 3 × 3 direções | 32×32 | única |
| FX07 | Projéteis: flecha / raio, orbe rúnico / orbe de dados, onda sonora | [AS] | 2 × 6 | 8×8 a 16×16 | 2 |
| FX08 | Explosão | [AS] | 6 por era | 32×32 | 2 |
| FX09 | Cura, escudo, congelado, lento, sangramento | [AS] | 4 cada | 16×16 a 32×32 | única |
| FX13 | Confete de giz (Moral M10, vitória) | [COD] partícula | — | 4×4 | única |
| FX14 | Balão de Moral | [AS] + texto | 5 | 160×32 | única |
| FX15–FX39 | Ataques e áreas hoje desenhados por código (ondas, círculos, avisos, lasers dos chefes) | [AS] | ver ficha | 16×16 a 128×128 | 1 ou 2 |

Ficha de cada FX15–FX39 (tamanho, duração, quadros e chave): `docs/docCharArt/ATAQUES_AREA.md`.

**Atlas `fx` (B-06):** `public/assets/atlases/fx.png` + `fx.json`, gerado por `art/tools/fx/build_fx.py` a partir dos arquivos em `art/source/fx/`. Os quadros são nomeados `<chave>_<n>` (sem tags no JSON), então o loader cria uma animação por chave. A chave segue o padrão dos heróis: `fx<id>_<era>_<nome>`, sem a era quando o efeito vale para todas, e com a direção no fim quando houver.

| ID | Chave no atlas | Quadros × tempo |
|---|---|---|
| FX03 | `fx03_poof` | 8 × 50 ms |
| FX05 | `fx05_passado_faiscas`, `fx05_futuro_faiscas` | 4 × 50 ms |
| FX06 | `fx06_smear_down`, `fx06_smear_up`, `fx06_smear_side` | 3 × 40 ms |
| FX07 | `fx07_passado_flecha`, `fx07_futuro_raio`, `fx07_passado_orbe_runico`, `fx07_futuro_orbe_dados`, `fx07_passado_onda_sonora`, `fx07_futuro_onda_sonora` | 2 × 80 a 100 ms |
| FX08 | `fx08_passado_explosao`, `fx08_futuro_explosao` | 6 × 70 ms |

Os projéteis (FX07) apontam para a direita; o código gira o sprite na direção do tiro. Nenhuma chave do `fx` termina numa ação de loop, então todas tocam uma vez: quem integrar (A-10) passa `repeat: -1` nos projéteis.

### 3.2 VFX por shader ou código (Pessoa A; B entrega referência de paleta)

| ID | Nome | Ferramenta | Duração |
|---|---|---|---|
| FX01 | Transição de tempo (dessaturação, aberração cromática, hue-shift) | [COD] PostFX | 600 ms saída / 700 ms retorno |
| FX02 | Cena congelada a giz (detecção de borda) | [COD] | polimento |
| FX10 | Aura de buff inimigo (contorno na cor da tag) | [COD] shader de contorno | contínuo |
| FX11 | Telégrafos (linha, círculo, cone, seta) | [COD] | 0,4 a 1,2 s |
| FX12 | Escrita a giz (texto revelado com pó) | [COD] + partícula | — |

### 3.3 Status sobre inimigos [NOVO] (Sinergias e kits)

As Sinergias dependem de o jogador **ler** o estado do inimigo. Ícone/overlay em **[AS]**, 16×16 sobre o inimigo, 2 a 4 quadros.

| Status | Quadros | Usado por |
|---|---|---|
| Congelado (gelo sobre o sprite) | 2 | Congelar, Muralha de Gelo, Estilhaço |
| Lento (redemoinho azul) | 3 em loop | Orbe da Lívia, Círculo Rúnico, Coquetel |
| Sangramento (gotas) | 3 em loop | Investida Sombria, Cerco Fechado |
| Envenenado (bolhas verdes) | 3 em loop | Tati, Linha de Montagem, Reação em Cadeia |
| Atordoado (estrelas) | 3 em loop | Queda, Cobertura, Alvo Parado |
| Provocado (exclamação vermelha) | 2 em loop | Investida da Cida, Alvo Marcado |
| Alvo marcado (retículo) | 4 em loop | Alvo Marcado, Alvo Parado, Cerco Fechado |
| Projétil cravado (flechas fincadas) | 1 (estático) | Campo Minado, Zona de Abate |
| Escudo de inimigo (Suporte, X03 Blindagem) | 2 | E05 e buff inimigo |
| "Vulnerável +50%" (brilho) | 3 em loop | Metamorfo na troca, Diretora superaquecida |

### 3.4 Sinergias (GDD 3.3.5 e 5.3) [NOVO]

Todos os efeitos de Sinergia são **[AS]** com tamanho 32×32 a 48×48, salvo indicação.

**Feedback comum a todas**

| Elemento | Ferramenta | Quadros | Notas |
|---|---|---|---|
| Elo de luz entre os retratos da party (HUD) | [AS] | 4 em loop | percorre do retrato que saiu ao que entrou |
| Anel de **Par** (branco), **Trio** (azul), **Quarteto** (dourado) | [AS] | 6 cada | formas diferentes (círculo simples, duplo, com raios) para daltonismo; o do Quarteto reaproveita o FX04 |
| Nome da Sinergia sobre o herói | [COD] (FX12) | — | texto de giz |
| Ícone no Diário: 17 Sinergias + silhueta "????" | [AS] | 1 (estático) | 16×16 |

**Efeitos por Sinergia**

| Sinergia | Efeito visual | Quadros |
|---|---|---|
| Gelo Quebrado (Par) | brilho de crítico em inimigo congelado | 4 |
| Alvo Marcado (Par) | retículo + ícone de bônus | 4 |
| Cobertura (Par) | empurrão extra da Investida (onda maior) + estrelas | 6 |
| Campo Minado (Par) | detonação dos projéteis cravados | 6 (reusa FX08 em escala) |
| Reforço (Par, Bené) | aura laranja na Habilidade seguinte | ver 1.4 |
| Compasso (Par, Rafa) | aura amarela com notas | ver 1.4 |
| Coquetel no Ringue (Par) | inimigo envenenado explode ao ser arremessado | 6 (FX08 verde) |
| Alvo Parado (Par) | retículo sobre inimigo atordoado | 4 |
| Muralha de Gelo (Trio) | parede de gelo na Investida | 6 |
| Cerco Fechado (Trio) | retículo ampliado + sangramento | 4 |
| Zona de Abate (Trio) | detonação em cadeia (raio 40 px) | 6 |
| Estilhaço (Trio) | gelo se estilhaça (raio 32 px) | 6 |
| Linha de Montagem (Trio) | explosão verde ao morrer | 6 |
| Ciclo Completo (Quarteto) | aura dourada na party 6 s | ver 1.4 |
| Reação em Cadeia (Quarteto) | explosões ampliadas (+50% raio) | 6 |
| Extras de Coringa (Reforço Total / Compasso Total) | aura em toda a party | ver 1.4 |

### 3.5 Efeitos dos buffs com entidade visual [NOVO]

| Buff | Efeito | Quadros |
|---|---|---|
| B08 Ricochete | faísca no quique | 3 |
| B10 Reação em Cadeia / B22 Faísca Instável | explosão pequena (raio 32–40 px) | reusa FX08 |
| B09 Torre Portátil | torreta (ver 1.4) | 7 |
| B14 Sombra no Dash | clone-isca (ver 1.4) | 4 |
| B15 Déjà Vu / B19 Segunda Chance | rebobinar / reviver | 6 |
| B24 Maldição Compartilhada | reflexo de dano | 3 |
| M10 Confete de giz | FX13 [COD] | — |
| X08 Juramento | cura em área dos inimigos | 4 |
| X09 Explosivos | pavio piscando 0,8 s + explosão | 4 + FX08 |

---

## 4. Inimigos comuns e elites

Estados comuns a todos (exceto onde diz outro): `idle`, `walk`, `attack` e `telegraph` (GDD). A **morte** é um FX compartilhado por era [NOVO] (evita 16 animações de morte): **Passado** poeira e lascas de giz, **Futuro** glitch/pixel, 5 quadros cada, 16×16 a 32×32. Se o time quiser morte própria por inimigo, soma 3 quadros × 16 versões.

**Ferramenta:** **[AS]** à mão (inimigos pequenos; custo baixo). Elites e chefes: **[BL→AS]** se o spike aprovar.

| ID | Passado / Futuro | Tamanho | Quadros (GDD) | Animações |
|---|---|---|---|---|
| E01 | Esqueleto Recruta / Androide de Patrulha | 16×16 | 10 | `idle` 2, `walk` 4, `attack` 3, `telegraph` 1 |
| E02 | Goblin Besteiro / Drone Vigia | 16×16 | 10 | `idle` 2, `walk` 4, `attack` 3, `telegraph` 1; projétil FX07 |
| E03 | Javali Corrompido / Motoqueiro Neon | 24×24 | 12 + 2 | `idle` 2, `walk` 4, `charge` 3 (investida), `telegraph` 1 (mira 0,8 s), `stunned` 2; número de marcha [COD] |
| E04 | Ratazanas / Nanobots (grupo de 6) | 8×8 | 4 | `idle` 2, `walk` 2; 6 instâncias |
| E05 | Monge Encapuzado / Hacker de Gangue | 16×24 | 10 | `idle` 2, `walk` 4, `cast` 3 (escudo), `telegraph` 1; **linha de luz** entre inimigos 3f [NOVO] |
| E06 | Alquimista Louco / Drone Kamikaze | 16×16 | 8 | `walk` 4, `fuse` 4 (pavio); círculo 40 px [COD]; explosão FX08 |
| EL1 | Cavaleiro Negro / Mecha Executor (elite) | 32×32 | 16 | `idle` 2, `walk` 4, `combo` 6 (3 golpes), `spin` 4 (giratório, raio 56 px); armadura frontal visível |
| EL2 | Lobisomem / Polímero T-Líquido (elite) | 32×32 | 20 | 2 formas × (`idle` 2, `walk`/`dash` 2); `morph` 4 (silhueta pisca branco); `shoot` na forma A |

**Variações por era (DA-26):** só dados (±10%); sem arte nova.

---

## 5. Chefes

**Ferramenta:** **[BL→AS]** (64×64 e 96×96), com limpeza manual de 1 a 2 quadros-chave por animação.

### 5.1 BO01 — O Rei Sem Rosto (Passado, 64×64, ≈36 quadros GDD)

| Fase | Animação | Quadros |
|---|---|---|
| F1 O Rei | `idle` | 4 |
| | `walk` | 4 |
| | `golpe` (3 espadadas em arco, telégrafo 0,5 s) | 6 |
| | `investida` até o trono + rastro | [NOVO] 3 + rastro [COD] |
| F2 A Corte | `trono` (sentado, invulnerável) | 4 |
| | Estandartes ×2 (BO05): idle 2 + destruído 3 | [NOVO] 5 cada |
| | correntes em cruz (BO05) | [NOVO] 4 em loop |
| | invocação das ondas de E01 | [NOVO] 3 |
| F3 O Espectro | `espectro` (idle + golpes) | 12 |
| | teleporte (some / aparece) | [NOVO] 4 + 4 |
| | poça de sombra (4 dano/0,5 s, 6 s) | [NOVO] 4 em loop |
| | coroa caindo (transição F2→F3) | [NOVO] 4 |
| Todas | `morte` | 6 |
| | stinger de fase (1,2 s de invulnerabilidade): flash/aura | [NOVO] 4 |

### 5.2 BO02 — A Diretora Nula (Futuro, 64×64, ≈34 quadros GDD)

| Fase | Animação | Quadros |
|---|---|---|
| F1 1ª Marcha | `idle` | 3 |
| | `leque` (5 projéteis) | 4 |
| | `pisao` (telégrafo 0,7 s, raio 64 px) | 4 + anel [COD] |
| F2 2ª Marcha | `idle` e `attack` por marcha | 3 + 4 |
| | investida em "L" + **rastro elétrico** (4 s) | [NOVO] 3 + 4 em loop |
| | invocar 2 Drones Vigia | [NOVO] 3 |
| F3 3ª Marcha | `idle` e `attack` | 3 + 4 |
| | **lasers de varredura** (2) girando | [NOVO] feixe 4 em loop [AS] + rotação [COD] |
| | `superaquecer` (vapor, alarme, ×2 dano, 3 s) | 4 em loop |
| Todas | número da marcha sobre a chefe | [COD] |
| | `morte` | 6 |

### 5.3 BO03 — O Apagador (Final, 96×96, ≈30 quadros GDD)

| Fase | Animação | Quadros |
|---|---|---|
| F1 Passado | `idle` | 4 |
| | `varrida` (faixa horizontal; contorno de giz 1 s) | 6 + contorno [COD] |
| | `invocar` 4 Borrões | 4 |
| F2 Futuro | varridas vertical e diagonal | [NOVO] reaproveita `varrida` com rotação; +2 de variação |
| | Borrões-drone que atiram | ver BO04 |
| | glitch da arena a cada 8 s | [COD] shader |
| F3 Red/Blue | `vulneravel` (brilho do lado ativo) | 4 em loop |
| | metade quente / metade fria, troca a cada 6 s | [COD] + overlay [NOVO] 4 |
| F4 A Lousa | `fase_lousa` | 6 |
| | ladrilhos apagados (arena encolhe 1 anel / 8 s) | [NOVO] 4 por tipo de tile |
| | bolinhas de papel dos alunos | [NOVO] 2 (projétil) |
| Todas | `morte` | 6 |
| BO04 | **Borrões** (16×16): idle 2, walk 4, atacar 3; silhueta de giz do E01 e versão drone | 6 (GDD) |

Troca de Turno do Final Verdadeiro e ilustrações dos Finais A/B: **pós-1.0** (ver `BACKLOG_POS_1.0.md`).

---

## 6. Props, tilesets e cenário

| ID | Asset | Ferramenta | Animações | Quadros |
|---|---|---|---|---|
| TS01 / TS02 | Terreno e paredes Medieval | [AS] | estático | — |
| TS03 | Terreno Cyberpunk | [AS] | 4 tiles animados: poça neon | 3 cada |
| TS04 | Paredes Cyberpunk | [AS] | estático | — |
| PR01 | Props Medieval | [AS] ou [BL→AS] (versão das duas eras) | tocha 4, baú 3 (abrindo), barril quebrando 3, alavanca 2 [NOVO], cantina (idle) 2 [NOVO] | — |
| PR02 | Props Cyberpunk | idem | letreiro 4, terminal 2, cofre 3 (abrindo), máquina de venda (idle) 2 [NOVO] | — |
| PR03 | Perigos | [AS] | espinhos / piso elétrico; fogueira / laser | 4 cada |
| PR04 | Portas de sala | [AS] | aberta, fechando, fechada | 4 por era |
| CL01 | Sala de aula (fundo) | [BL] + [KR] | 3 variações de janela (luz) | 1 + 3 |
| CL02 | Relógio, lousa (camada de giz), objetos dos alunos | [AS] | ponteiros por código; giz [COD] | — |
| MP01 | Mapa do capítulo (pergaminho / holograma) + 7 ícones de nó | [AS] | ícone ativo | 2 |

**Arena do Passado (primeira versão):** `art/tools/tiles/build_tiles.py` gera um atlas por ID em `public/assets/atlases/` (fontes em `art/source/tiles/`), com os quadros nomeados `<chave>_<n>`, no mesmo padrão do atlas `fx`:

| ID | Atlas | Chaves | Tamanho |
|---|---|---|---|
| TS01 | `ts01_terreno_passado` | `ts01_piso` (4 variações), `ts01_piso_sombra` (sombra da parede de cima, da esquerda e do canto), `ts01_masmorra` (entorno da sala, 2) | 16×16 |
| TS02 | `ts02_paredes_passado` | `ts02_parede_frente` (face de tijolos da parede de cima, 2), `ts02_parede_topo` (topo das outras paredes, 2) | 16×16 |
| PR01 | `pr01_props_passado` | `pr01_pedras` (2), `pr01_feno` (obstáculo baixo), `pr01_pilar_topo`, `pr01_pilar_corpo` (obstáculo alto) | 16×16 |
| PR04 | `pr04_portas_passado` | `pr04_porta_fechada`, `pr04_porta_aberta` | 16×32 (a porta ocupa 1×2 tiles na parede lateral) |

O `RoomBuilder` desenha a sala e o entorno com esses tiles quando a era é o Passado; o entorno preenche a sobra da tela no modo "preencher". No Futuro ainda ficam os retângulos provisórios até a TS03/TS04 (B-09). Faltam do GDD: os ~48 tiles de terreno (grama, terra), o autotile de 2 estilos de parede, os outros props e os quadros "fechando" das portas.

---

## 7. UI / HUD e menus

**Ferramenta:** layout e wireframes em **[FG]**; arte final e animações em **[AS]**.

| ID | Elemento | Animação | Quadros | Notas |
|---|---|---|---|---|
| UI01 | Medidor de Giz | cheio pulsando | 4 | rachaduras por estado; "Giz insuficiente" treme [COD] |
| UI02 | Indicador de linha temporal | 2 eras + bloqueado | 3 estados | relógio treme [COD] |
| UI03 | Retratos da party | ativo / espera / caído / CD | 4 estados | ativo cresce 120% e anel de CD [COD]; retratos piscam 3× no retorno [COD] |
| UI04 | Barra de vida do herói + escudo | — | — | |
| UI05 | Barra de chefe | marcadores de fase | — | |
| UI06 | Ficha do Vilão + 10 ícones de buff inimigo | — | — | 12×12 |
| UI07 | **Roleta de giz** | brilho por raridade | 4 | giro e freio no Shift [COD] |
| UI08 | **Cartas de buff** (4 raridades + verso) | virar | 4 | |
| UI09 | Ícones: 5 tags, 25 buffs, 5 categorias de Moral | — | — | 16×16 estáticos |
| UI10 | Caixa de diálogo / opções narrativas | sublinhado animado | 3 | |
| UI11 | Keycaps (LShift, RShift, E, T, WASD, mouse) | pressionado | 2 | |
| UI12 | Menus: título, pausa, opções, rebind, resultado, Boletim, Sala dos Professores, Diário | botões 3 estados | 3 | Diário: entradas "????" [NOVO] |
| UI14 | Logotipo "SHIFT: Turno da Noite" | brilho | 4 | polimento |
| [NOVO] | Painéis de Loja, Evento e Recreio; 5 ícones de item da loja | — | — | 16×16 |

---

## 8. Transições e efeitos de tela

| Efeito | Ferramenta | Duração | Notas |
|---|---|---|---|
| Saída 1 "Freio": dessaturação, aberração leve, zoom 1,0→1,08 | [COD] | 0 a 300 ms | HUD some com fade |
| Saída 2 "Giz": contornos viram traço, cena entra na lousa | [COD] (FX02 no polimento) | 300 a 600 ms | |
| Retorno 1: a lousa "rasga" do centro e a cor volta | [COD] máscara + [NOVO] sprite de rasgo opcional [AS] 6f | 0 a 350 ms | |
| Retorno 2: party "desenhada" que se colore | [COD] shader de revelação | 350 a 700 ms | |
| Salvo pelo Sinal: tela trincada de giz [NOVO] | [AS] overlay 6f + [COD] | ~1 s | |
| Shift forçado do Apagador: rasgo de lousa | [COD] | 400 ms | |
| Modo "Reduzir flashes" | [COD] | 300 ms | fade simples, sem aberração |

---

## 9. Quadros aproximados (resumo)

| Categoria | Quadros / peças (aprox.) | Origem do número |
|---|---|---|
| Alunos-heróis (35 quadros × 16 versões) | 560 | GDD |
| Extras de herói (dash, skill_hold, skill_throw) [NOVO] | ~110 | proposta |
| Estados visuais de herói, torreta, clone etc. [NOVO] | ~75 | proposta |
| Alunos na sala e Professor | ~120 | GDD |
| VFX (sprites base) | ~110 | GDD |
| Status sobre inimigos [NOVO] | ~35 | proposta |
| Sinergias [NOVO] | ~100 | proposta |
| Inimigos e elites (16 versões) | ~190 | GDD |
| Chefes e props de chefe (3 + extras [NOVO]) | ~190 | GDD + proposta |
| Props, tilesets e portas | ~110 | GDD |
| UI e menus | ~60 peças + ~60 quadros | GDD |

Os números marcados [NOVO] são estimativas desta lista e devem ser conferidos no spike B-02 e no primeiro playtest.

---

## 10. Pontos a decidir

1. **Direções do herói:** resolvida no spike B-02: 3 direções, com o lado espelhado (GDD 11.10, C-05).
2. **Morte de inimigo:** FX compartilhado por era (proposto) ou animação própria por inimigo?
3. **Dash:** pose própria (6 quadros por herói e era) ou `walk` com rastro?
4. **Chefes e elites no Blender:** o spike B-02 aprovou o pipeline para os alunos; falta decidir chefe a chefe e elite a elite.
5. **Anéis das Sinergias:** formas distintas por nível para daltonismo (proposto).
