# SHIFT: Turno da Noite — Game Design Document

> **Versão:** 1.1 (pré-produção, revisada — ver Seção 20) · **Data:** 17/11/2026 · **Plataforma:** Web (desktop, teclado + mouse)
> **Prazo:** 15 dias · **Equipe:** 3–6 devs generalistas · **Tema da jam:** "SHIFT"
> **Status:** documento-base para o kickoff. Tudo marcado com `⚠️ DECISÃO ASSUMIDA (DA-xx)` deve ser validado pelo time no Dia 1 (lista consolidada na Seção 18).

---

## Sumário

0. [Análise do Briefing e Decisões-Chave](#0-análise-do-briefing-e-decisões-chave)
1. [Visão Geral](#1-visão-geral)
2. [Mapa Semântico do "SHIFT"](#2-mapa-semântico-do-shift)
3. [Mecânicas Detalhadas de SHIFT](#3-mecânicas-detalhadas-de-shift)
4. [Loop de Jogo e Estrutura da Run](#4-loop-de-jogo-e-estrutura-da-run)
5. [Personagens e Party](#5-personagens-e-party)
6. [Inimigos e Chefes](#6-inimigos-e-chefes)
7. [Buffs, Itens e Sistema de Alteração](#7-buffs-itens-e-sistema-de-alteração)
8. [Progressão](#8-progressão)
9. [Level Design e Geração Procedural](#9-level-design-e-geração-procedural)
10. [História e Narrativa](#10-história-e-narrativa)
11. [Direção de Arte e Lista de Assets](#11-direção-de-arte-e-lista-de-assets)
12. [Música](#12-música)
13. [Efeitos Sonoros](#13-efeitos-sonoros)
14. [UI/UX e Controles](#14-uiux-e-controles)
15. [Arquitetura Técnica (Web)](#15-arquitetura-técnica-web)
16. [Escopo, Roadmap e Riscos](#16-escopo-roadmap-e-riscos)
17. [Métricas de Sucesso e Playtest](#17-métricas-de-sucesso-e-playtest)
18. [Questões em Aberto](#18-questões-em-aberto)
19. [GDD on a Page](#19-gdd-on-a-page)
20. [Revisão v1.1 — Mudanças e Falhas Corrigidas](#20-revisão-v11--mudanças-e-falhas-corrigidas)

---

## 0. Análise do Briefing e Decisões-Chave

Antes do design, uma leitura crítica do briefing. Estas são as **tensões** encontradas e como o GDD as resolve:

| # | Tensão no briefing | Risco se ignorada | Resolução neste GDD |
|---|---|---|---|
| T1 | "Top-down estilo Pokémon" + roguelite de ação com inimigos e chefes. Pokémon é por turnos. | Time divide-se entre combate por turnos e ação. | Herdamos **só a câmera e a grade** (3/4 top-down, tiles 16×16, leitura limpa). Combate é **em tempo real**. ⚠️ DECISÃO ASSUMIDA (DA-02) |
| T2 | As duas mecânicas centrais estão nas **duas teclas Shift**. | Confusão esquerda/direita; Teclas de Aderência do Windows (5× Shift); notebooks com Right Shift minúsculo; ABNT2 tem a tecla `/?` encurtando o Right Shift. | Mapeamento espacial da HUD (tempo à esquerda, party à direita), teclas alternativas por padrão, rebind, detecção de spam de Shift, nunca exigir *segurar* Shift. (Seções 3, 14, 15) |
| T3 | Ideia 1 (roleta) dá **3 buffs + 1 inimigo** por visita ao Presente. | Inflação de poder; visitas spamadas. | Recurso **Giz** (medidor cheio = 1 visita), bloqueio em chefes, buffs inimigos resetam por capítulo. |
| T4 | Ideia 2 (buffs ocultos) vs. jurados de jam que jogam 5–10 min. | Jogador não percebe que a escolha teve efeito → "nada aconteceu". | **Híbrido**: a narração molda a roleta (efeito visível e imediato) **e** carrega uma "Moral da História" oculta (camada de descoberta). |
| T5 | "Toda vez que volta do Presente a party muda." | Perda de controle e de apego ao herói favorito. | **Regra narrada**: o aluno em campo fica (Protagonista); a narração chama a **dupla de alunos que entra** ("Tati e Jonas, vocês também foram…"); voltam para a carteira os 2 que estavam há mais tempo na história. |
| T6 | Dois mundos de ação + uma sala de aula = **3 conjuntos de arte** em 15 dias. | Arte vira gargalo e o jogo não fecha. | Mundos **compartilham silhuetas, animações e colisão**; Cyberpunk é um "repasse" (recolor + overlays) da base Medieval — o próprio *shift* vira técnica de produção. |
| T7 | Briefing não define se cada run é em um mundo ou nos dois. | Ambiguidade no gerador e no escopo. | A run atravessa os **dois**: Cap. 1 (escolhido na aula), Cap. 2 (o outro mundo), Cap. 3 "Convergência" (alterna). |
| T8 | 15 dias, 3–6 generalistas. | Tudo é "prioridade". | MVP fechado no **Dia 6** com 1 capítulo por mundo; lista de cortes ordenada (Seção 16). |

**Decisões estruturais (resumo):**

- Título de trabalho: **SHIFT: Turno da Noite** — a aula acontece no turno noturno de uma escola pública. ⚠️ DECISÃO ASSUMIDA (DA-01): reforça o sentido "turno" de *shift* e dá um elenco de alunos original e humano.
- Resolução base **480×270**, tiles **16×16**, escala inteira ×2 (960×540, embed do itch.io) e ×4 (1920×1080). ⚠️ DECISÃO ASSUMIDA (DA-03): é a maior resolução que mantém escala inteira em 1080p e embed padrão.
- Duração-alvo de uma run completa: **15–20 min**; primeira morte típica entre 6 e 10 min. ⚠️ DECISÃO ASSUMIDA (DA-22): cabe numa sessão de avaliação de jam.

---

## 1. Visão Geral

### 1.1 High concept

> **Um roguelite de ação top-down em que você é um professor do turno da noite: cada vez que aperta Shift, para a história para reescrevê-la na lousa — e o passado medieval e o futuro cyberpunk obedecem.**

### 1.2 Elevator pitch

Numa escola pública, às 19h, o Professor Teodoro Turno dá a última aula de História do semestre para uma turma cansada do trabalho. Ele conta a saga da cidade de **Aurora** — um reino medieval no passado, uma megacidade cyberpunk no futuro — e descobre que o giz que usa é mágico: o que ele narra **acontece**. Para prender a atenção, ele usa **4 alunos da turma como exemplo**: eles viram os heróis da história — a Dona Cida vira cavaleira, o Kenji vira atirador. Na ação, você controla esses 4 e troca entre eles com o **Right Shift**, encadeando habilidades de entrada. Quando o medidor de Giz enche, o **Left Shift** congela o mundo e te leva à sala de aula: você escolhe *como* a história continua, a roleta de giz gira com quatro ponteiros — três buffs para você, um para o vilão — e a party volta **diferente** ("Agora… Tati e Jonas, vocês também foram!"). Quanto mais você exagera, mais poderosa a recompensa... e o vilão também ouviu a história.

### 1.3 Pilares de design

| Pilar | Frase-guia | Sentido de "shift" | Como testar se está funcionando |
|---|---|---|---|
| **P1. Toda tecla é uma virada** | Shift é o verbo principal do jogador; cada aperto muda algo visível em < 1 s. | Tecla Shift · *time shift* | Jogadores usam Right Shift ≥ 1×/sala e Left Shift ≥ 1×/capítulo sem lembrete. |
| **P2. A história é sua — o preço também** | Narrar dá poder; exagerar dá mais poder ao herói **e** ao vilão. | *Narrative shift* · *paradigm shift* | Jogadores conseguem explicar por que escolheram uma opção narrativa. |
| **P3. A turma, duas eras** | Os alunos viram heróis nas duas eras; trocar de aluno é expressão de habilidade. | Troca de personagem · *shapeshift* | Jogadores citam combos de troca ("entro com a Lívia, congelo, troco pro Duda"). |
| **P4. A sala de aula é o coração** | O Presente é cotidiano, engraçado e humano — o respiro e o termômetro da aventura. | Turno escolar (*shift* de aula) | Jogadores lembram o nome de pelo menos 1 aluno após a sessão. |

### 1.4 Público-alvo

- **Primário:** jogadores de PC de 16–35 anos que curtem roguelites curtos (runs de 15–20 min) e jogos com identidade autoral; jurados e público de game jam.
- **Secundário:** jogadores narrativos que gostam de narrador reativo e humor brasileiro; professores/estudantes (o tema escolar é imediatamente reconhecível).
- **Habilidade esperada:** confortável com WASD + mouse; não precisa conhecer o gênero (onboarding de 60 s, Seção 14.3).

### 1.5 Referências de gênero e sensação (não clonar)

| Referência | O que pegamos (mecânica/tom) | O que **não** pegamos |
|---|---|---|
| Hades | Salas curtas com recompensas por sala; bênçãos temáticas que montam uma build | Estética, mitologia, estrutura de hub |
| Slay the Spire | Mapa de nós com caminhos ramificados por capítulo | Combate por cartas |
| Bastion | Narrador que comenta e "cria" o mundo enquanto você joga | Narrador onisciente sério; aqui o narrador é personagem jogável |
| Jogos de *tag-team* (ex.: action RPGs com troca de party) | Habilidade de entrada ao trocar de personagem | Gacha monetizado, mundo aberto |
| Zelda clássico top-down (mundo da luz/sombra) | Sensação de "virar" o mesmo lugar para outra versão | Puzzles de dungeon |
| Pokémon (2D) | Câmera 3/4, grade 16×16, legibilidade de sprites | Combate por turnos, captura |
| Inscryption | Moldura meta: alguém "conduz" o jogo que você joga | Horror |

### 1.6 Fantasia do jogador

> *"Eu sou o professor que todo mundo queria ter. Quando conto a história, a turma acorda — e o passado obedece."*

O jogador sente **duas fantasias sobrepostas**:

1. **Na ação:** líder tático de uma turma de alunos-heróis que troca de membro no meio do golpe, como uma banda que troca de solista.
2. **Na sala:** autor que tem a caneta (o giz) da história. A sensação-chave é o **"e se…?"**: *"E se eu contar que o Duda pulou o exército inteiro?"* — Rafa ri do exagero, a roleta brilha dourada, e o vilão fica mais forte também. O poder é **narrativo**, não numérico: o jogador "convence" o mundo.

O tom é o de uma aula boa: engraçada, um pouco dramática, e com uma ponta de emoção sincera no final.

---

## 2. Mapa Semântico do "SHIFT"

Classificação: **Core** (o jogo não existe sem) · **Secundário** (reforça, tem regra própria) · **Easter egg** (descoberta, custo baixo).

| # | Sentido de "shift" | Onde aparece | Mecânica | Narrativa | Arte | Áudio | UI | Classe |
|---|---|---|---|---|---|---|---|---|
| 1 | **Tecla Shift (esquerda × direita)** | Inputs principais | Left = tempo, Right = party | Professor diz "aperta o Shift aí" | Keycaps desenhados a giz | Clique de tecla mecânica no tutorial | HUD espelha o teclado: tempo à esquerda, party à direita | **Core** |
| 2 | **Time shift** (Passado/Presente/Futuro) | Left Shift | Congela a ação e abre o Presente | A aula *é* a viagem no tempo | Transição de giz + aberração cromática | Crossfade do mesmo tema em 3 arranjos | Medidor de Giz + ícone de relógio | **Core** |
| 3 | **Troca de personagem** | Right Shift | Troca o aluno em campo; habilidade de entrada | O professor chama os alunos pelo nome para entrar na história | Poof de giz na troca | Acorde curto por herói | Retratos à direita | **Core** |
| 4 | **Narrative shift** (mudar como se conta) | Escolhas na lousa | Escolha molda a roleta e concede Moral oculta | O professor reescreve a história em tempo real | Texto escrito a giz em tempo real | Giz riscando, reação dos alunos | Opções com palavras-chave sublinhadas | **Core** |
| 5 | **Turno escolar** (*night shift*) | Moldura do Presente | Relógio da sala avança a cada visita; o sinal marca o chefe final | Turno da noite em risco de ser extinto | Janela muda (pôr do sol → noite) | Sinal da escola em fins de capítulo | Relógio de parede | **Core** |
| 6 | **Shapeshift** | Inimigo Metamorfo; chefe Rei Sem Rosto (fase 3); heróis "shiftados" entre eras | Janela de vulnerabilidade na transformação | Cada aluno vira um arquétipo, com figurino de cada era | Mesma silhueta, figurino diferente | Som de "morph" | Ícone de forma no inimigo | **Secundário** |
| 7 | **Paradigm shift** | Mecânica de Exagero | Exagero sobe raridade de todos os ponteiros (inclusive do vilão) | Final verdadeiro: um aluno assume o giz (o narrador muda) | — | — | Indicador de Exagero (0–2) | **Secundário** |
| 8 | **Gear shift** (câmbio) | Cyberpunk: Motoqueiro Neon e Diretora Nula | Fases do chefe = marchas; investidas aceleram por marcha | Corporação "acelera o esquecimento" | Indicador de marcha no inimigo | Ronco de motor subindo de tom | Número da marcha sobre o inimigo | **Secundário** |
| 9 | **Red/Blue shift** (desvio de cor) | Paleta | Fase 3 do Apagador: lado quente/frio da arena | Passado é "vermelho", futuro é "azul" | Medieval quente, Cyberpunk frio, Presente neutro (giz) | — | Tags de buff codificadas por cor + forma | **Secundário** |
| 10 | **Mudança de maré / fase de batalha** | Chefes e ondas | Cada fase de chefe muda regras; "Virada" na última onda | Professor narra "e a maré virou!" | Arena muda entre fases | Stinger de fase | Barra de chefe com marcadores de fase | **Secundário** |
| 11 | **Troca de Turno** (passar o turno) | Final verdadeiro | Na última fase, o aluno mais atento assume o giz e narra; o professor entra na luta | Tema central: quem conta a história | Professor aparece como O Cronista | Tema tocado por um instrumento novo | — | **Secundário** |
| 12 | **Pitch shift** | Áudio de transição | — | — | — | Efeito "fita parando" (pitch cai) ao entrar no Presente | — | **Easter egg** |
| 13 | **Bit shift** (`<<`, `>>`) | Terminais hackeáveis no Cyberpunk | Terminal de evento mostra `1 << 3` como senha | — | Tela verde de terminal | Bipes | — | **Easter egg** |
| 14 | **Shift de humor** (*mood shift*) | Alunos | Atenção de cada aluno (dorme → atento → empolgado) | Turma cansada do trabalho | 3 poses por aluno | Ronco / "Aí sim!" | Bolhas de emoção | **Secundário** |
| 15 | **Shift + clique / Caps Lock** | Menu | Clicar com Shift no título faz o professor gritar em CAIXA ALTA | Professor: "SEM GRITAR, PESSOAL" | — | — | — | **Easter egg** |
| 16 | **Shift de layout (ABNT2)** | Opções de controle | Detecta tecla `IntlRo` e sugere alias | — | — | — | Aviso amigável no rebind | **Easter egg / QoL** |
| 17 | **Power shift** (balança de poder) | Ponteiro vermelho | O vilão ganha 1 buff a cada roleta | "Os inimigos também ouviram a história" | Aura colorida nos inimigos | "Xiii…" da turma | Ficha do Vilão | **Core** (parte da roleta) |

---

## 3. Mecânicas Detalhadas de SHIFT

### 3.0 Glossário rápido

| Termo | Definição |
|---|---|
| **Era** | Mundo de ação atual: **Passado** (Medieval) ou **Futuro** (Cyberpunk). |
| **Presente** | Sala de aula. Não há combate. |
| **Party** | 4 alunos "na história": 1 **em campo** + 3 **em espera**. |
| **Turma** | Os 8 alunos jogáveis. Os 4 que não estão na party ficam **na carteira** (fora de cena) e reagem à narração. |
| **Dupla** | Os 2 alunos chamados pela opção narrativa para entrar na história. |
| **Protagonista** | Aluno em campo no momento do Left Shift; permanece na party no retorno. |
| **Traço** | O efeito de combate que cada aluno "deixa no ar" ao sair da troca; é a peça das Sinergias (5.3). |
| **Sinergia** | Bônus de combate disparado por uma sequência de trocas de Right Shift: **Par** (2 alunos), **Trio** (3) ou **Quarteto** (4). Não tem relação com a narração (3.3.5, 5.3). |
| **Giz** | Recurso (0–100) que habilita o Left Shift voluntário. |
| **Tag** | Uma das 5 "matérias" que classificam buffs: ⚔️ Bravura, ⚙️ Engenho, 🌀 Astúcia, ❤️ Coração, 💀 Caos. |
| **Exagero** | 0–2. Nível de "lorota" da opção narrativa; sobe a raridade de todos os ponteiros. |
| **Moral** | Buff **oculto** concedido pela opção narrativa (ditado popular). |

### 3.1 Respostas às questões obrigatórias

#### Q1. Cada run é em um mundo ou nos dois?

**Nos dois.** ⚠️ DECISÃO ASSUMIDA (DA-04): justifica o custo de arte dos dois mundos e deixa o *time shift* presente na estrutura, não só no input.

| Capítulo | Era | Como é decidido |
|---|---|---|
| Cap. 1 | Passado **ou** Futuro | Na **Aula de Abertura**, a primeira escolha narrativa é a era: *"Hoje a aula é sobre… um reino antigo chamado Aurora / uma cidade do futuro chamada Neo-Aurora"*. |
| Cap. 2 | A era que **não** foi escolhida | Automático. O professor: *"E agora… vamos ver o que aconteceu com Aurora daqui a 400 anos."* |
| Cap. 3 — Convergência | Alterna | Começa na era escolhida na abertura do Cap. 3; **cada retorno do Presente inverte a era**. O chefe final força trocas de era por fase. |

O Presente é sempre o mesmo lugar (a sala) e serve de "corredor" entre as eras.

#### Q2. Roleta × Narrativa — comparação e recomendação

| Critério (1–5) | Ideia 1 — Roleta (3+1) | Ideia 2 — Narrativa oculta | **Híbrido: Narração → Roleta** |
|---|---|---|---|
| Agência do jogador | 2 — puro acaso | 4 — escolha significativa, mas às cegas | **4** — escolha define tag, dupla que entra e risco |
| Rejogabilidade | 4 — combinatória alta | 2 — cenas se repetem e "decoram" | **4** — cenas repetem, mas a roleta não |
| Custo de conteúdo | **5** (baixo) — só dados de buffs | 1 (alto) — muitas cenas escritas | **3** — 24 cenas com 3 opções; buffs data-driven |
| Clareza | 5 — resultado explícito | 1 — "o que eu ganhei?" | **4** — roleta explícita + 1 camada oculta com pistas |
| Encaixe no tema "SHIFT" | 2 — roleta é genérica | 5 — *narrative shift* puro | **5** — a narração literalmente "redesenha" a roleta |
| Satisfação imediata (jam) | 5 — luz, som, números | 2 | **5** |
| **Total** | 23 | 15 | **25** |

**Recomendação: Híbrido.** ⚠️ DECISÃO ASSUMIDA (DA-05).

Fluxo de uma visita ao Presente:

1. **Narração** — o professor começa uma frase; o jogador escolhe 1 de **3 opções** (2 em MVP). Cada opção define:
   - **Tag foco** → a roleta é redesenhada com 4 fatias dessa tag (vs. 2 das demais);
   - **Dupla** → os 2 alunos da carteira que entram na party no retorno, chamados pelo nome;
   - **Exagero 0–2** → sobe a raridade de **todos** os ponteiros, inclusive o do vilão;
   - **Moral oculta** → buff passivo revelado ao disparar pela primeira vez.
2. **Roleta** — roda de giz com **12 fatias** e **4 ponteiros fixos a 90°**: 3 dourados (jogador) e 1 vermelho (vilão). O jogador aperta Shift (qualquer um) para "frear"; a roda desacelera e para.
3. **Revelação** — 3 cartas de buff (visíveis, com números) + 1 carta "Ficha do Vilão".
4. **Recomposição** — a party é refeita (Q4) e o jogador volta à ação.

Por que funciona: a Ideia 1 entrega **dopamina e clareza**; a Ideia 2 entrega **autoria e mistério**; o híbrido faz a escolha narrativa ter **consequência visível imediata** (a roda muda de cor diante dos olhos) e ainda guarda um segredo (a Moral).

#### Q3. Como o jogador aprende a "ler" os buffs ocultos (Morais)

| Camada | Pista | Quando aparece |
|---|---|---|
| 1. Palavra-chave | Cada opção tem 1 expressão **sublinhada a giz** que alude ao ditado (ex.: "de mãos dadas" → *A união faz a força*). | Na leitura da opção |
| 2. Reação dos alunos | Cada aluno ama 1 tag; ao passar o mouse sobre uma opção, os alunos daquela tag reagem (❗/❤️/💡…). Rafa ri (😂) quando o Exagero ≥ 2. | Hover/seleção da opção |
| 3. Rabisco na lousa | Após a escolha, o professor desenha um **ícone de categoria** da Moral (escudo = defesa, espada = dano, coração = cura, moeda = economia, relógio = tempo). | Logo após a escolha |
| 4. Revelação ao disparar | Na primeira vez que a Moral age, surge um balão de giz: **"MORAL DA HISTÓRIA: A união faz a força"** + som de "Ahhh!" da turma + entrada no Diário de Classe. | Em jogo |
| 5. Boletim | Morais que não dispararam são reveladas no **Boletim** de fim de capítulo. | Fim do capítulo |
| 6. Aprendizado entre runs | Morais já descobertas mostram um **✓ de giz** ao lado da pista nas runs seguintes (o efeito continua "oculto" no texto, mas o jogador já sabe). | Runs seguintes |

Morais são **sempre benéficas** (nunca armadilhas) — a ocultação é sobre descoberta, não punição. ⚠️ DECISÃO ASSUMIDA (DA-14).

#### Q4. Regra da mudança de party ao voltar do Presente

**Narrada pelo professor, chamando os alunos pelo nome.** ✅ Party de 4 e turma de 8 confirmadas pelo time · regra de rotação ⚠️ DECISÃO ASSUMIDA (DA-08).

No Presente a party é **visível**: os 4 alunos "na história" ficam **de pé ao lado da lousa** (o professor os usa como exemplo); os outros 4 ficam **na carteira**. A recomposição é literal: 2 se levantam, 2 se sentam.

| Quem | Regra |
|---|---|
| **Protagonista** (fica) | O aluno que estava em campo ao apertar Left Shift. O jogador controla quem fica trocando antes de sair. |
| **Dupla que entra** | Os 2 alunos chamados pela opção narrativa escolhida — sempre 2 que estão na carteira. Cada opção chama uma **dupla diferente**. |
| **Dupla que sai** | Dos 3 alunos em espera, voltam para a carteira os **2 que estão há mais tempo na história** (empate: menor % de HP). Fica o mais recente. |

**Fala-modelo do retorno:** *"Agora… **Tati e Jonas**, vocês também foram! Desceram pelo esgoto do castelo e descobriram…"* — os dois se levantam e vão até a lousa; os que saem voltam às carteiras (*"Valeu, Kenji. Senta aí, Lívia."*).

**Prévia antes de confirmar:** cada opção mostra os 2 retratos que entram; o painel "Party no retorno" mostra quem fica e quem sai.

**Recursos dos alunos:**

| Recurso | O que acontece com quem volta para a carteira |
|---|---|
| HP | Fica salvo. Ao voltar para a história, HP = **máx(HP atual, 50% do máximo)** ("descansou na carteira"). Alunos caídos voltam com 50%. |
| Buffs | **Globais da party** — pertencem à "história", não ao aluno. Nada se perde. ⚠️ DECISÃO ASSUMIDA (DA-09) |
| XP / nível | **Compartilhado** ("Nível da Lenda"). Ninguém fica para trás. |
| Cooldowns | Zerados ao entrar. |

**Party inicial:** na Aula de Abertura da run o professor pede *"quatro voluntários"* e oferece 3 equipes, cada uma com sua história (opção da cena, com Moral): (1) **Voluntários**: Dona Cida, Kenji, Lívia e Duda (1 tank, 1 dano à distância, 1 controle, 1 corpo a corpo); (2) **Party da última vitória**: a party que venceu o chefe final na run anterior; (3) **Equipe aleatória** com peso para combos (mais sinergias possíveis, mais chance; sempre com pelo menos 1 Par). Enquanto o jogador não tiver vencido o chefe final, a opção 2 é trocada por outra equipe aleatória. ⚠️ DECISÃO ASSUMIDA (DA-29, DA-33)

**MVP (turma de 6):** só 2 alunos ficam na carteira, então só existe 1 dupla possível; as opções diferem em tag, Exagero e Moral, não em quem entra.

#### Q5. Como o buff do inimigo se manifesta

1. **Na roleta:** o ponteiro vermelho para numa fatia; a carta "Ficha do Vilão" mostra o efeito. O professor completa: *"…mas os inimigos também ouviram a história."* Rafa: *"Xiii."*
2. **No mundo:** todos os inimigos do capítulo nascem com uma **aura de contorno na cor/forma da tag** (ex.: Bravura = contorno vermelho triangular). Efeitos com leitura própria têm VFX dedicado (Blindagem = barra cinza sobre a vida; Explosivos = pavio piscando).
3. **Na HUD:** painel **Ficha do Vilão** (canto superior direito) com os 4 buffs mais recentes (e um contador "+N" se houver mais); tooltip no menu de pausa.
4. **Duração:** até o **fim do capítulo** (zera no Boletim). ⚠️ DECISÃO ASSUMIDA (DA-10): impede bola de neve e mantém o Cap. 3 legível.

#### Q6. O que impede o jogador de ir ao Presente a cada segundo

| Freio | Regra |
|---|---|
| **Custo** | Medidor de **Giz** precisa estar em **100/100**; zera ao usar. ⚠️ DECISÃO ASSUMIDA (DA-07) |
| **Ganho só em combate** | +2 por inimigo comum, +10 por elite, +15 por sala limpa, +10 bônus de sala sem dano. Não há ganho passivo → impossível "farmar" parado. Média: **~3 salas de combate por carga**. |
| **Sem acúmulo** | Máximo 1 carga. Giz acima de 100 é descartado (desperdício visível: o giz "esfarela"). |
| **Bloqueio em chefes** | Left Shift desabilitado na arena de chefe. ⚠️ DECISÃO ASSUMIDA (DA-11) |
| **Custo de oportunidade** | A roleta também fortalece o vilão; e guardar o Giz cheio é o seguro de vida do "Salvo pelo Sinal" (3.2.5). |

### 3.2 Left Shift — Troca de Linha Temporal

#### 3.2.1 Regra

| Item | Valor |
|---|---|
| Input | `ShiftLeft` (padrão) · alternativa `T` · gamepad `LB` |
| Disparo | No **keydown** (ignora `repeat`). Nunca exige segurar. |
| Custo | 100 de Giz |
| Visitas gratuitas | Aula de Abertura de cada capítulo; nó "Sala de Aula" no mapa. O Boletim pós-chefe é só resumo (sem roleta) e emenda na Abertura seguinte |
| Bloqueado quando | Giz < 100 · arena de chefe ativa · qualquer transição em andamento · herói em animação de morte · diálogo/menu aberto · até 2 s após retornar do Presente (anti-duplo-toque) |
| Feedback de bloqueio | Ícone do relógio treme + som "giz quebrando" curto + texto "Giz insuficiente" (máx. 1×/2 s) |
| Tempo no mundo de ação | **Pausado por completo.** ⚠️ DECISÃO ASSUMIDA (DA-06): sem pausa, o Presente vira punição; com pausa, vira respiro tático. O último quadro da ação aparece **desenhado a giz na lousa** (polimento; no MVP, screenshot dessaturado). |
| Ao retornar | 1.000 ms de invulnerabilidade; inimigos recebem 300 ms de "atordoamento de cena" (não atacam imediatamente). |

#### 3.2.2 Máquina de estados global de tempo

```mermaid
stateDiagram-v2
    [*] --> ABERTURA
    state "Presente: Aula de Abertura" as ABERTURA
    state "Transição de Retorno (700 ms)" as RETORNO
    state "Transição de Saída (600 ms)" as SAIDA
    state "Presente: Boletim do Capítulo" as BOLETIM

    ABERTURA --> RETORNO : narração e roleta concluídas

    state ACAO {
        [*] --> EXPLORANDO
        EXPLORANDO --> COMBATE : sala ativada
        COMBATE --> EXPLORANDO : sala limpa
        EXPLORANDO --> CHEFE : entrou na arena do chefe
    }

    RETORNO --> ACAO : animação concluída
    ACAO --> SAIDA : LSHIFT com Giz 100 e sem bloqueio
    ACAO --> SAIDA : último herói caiu com Giz 100 (Salvo pelo Sinal)
    ACAO --> DERROTA : último herói caiu sem Giz
    ACAO --> BOLETIM : chefe derrotado

    state PRESENTE {
        [*] --> NARRACAO
        NARRACAO --> ROLETA : opção escolhida
        ROLETA --> REVELACAO : roda parou
        REVELACAO --> RECOMPOSICAO : cartas confirmadas
    }

    SAIDA --> PRESENTE : congelamento concluído
    PRESENTE --> RETORNO : party recomposta

    BOLETIM --> ABERTURA : há próximo capítulo
    BOLETIM --> VITORIA : era o capítulo 3
    VITORIA --> [*]
    DERROTA --> [*]
```

**Variáveis do estado global:** `era: 'PASSADO' | 'FUTURO'`, `capitulo: 1..3`, `giz: 0..100`, `sinalUsado: boolean`, `visitasNoCapitulo: number`.

**Eventos (EventBus):** `time:shiftRequested`, `time:shiftDenied(reason)`, `time:freezeStart`, `time:presentEnter`, `narration:optionChosen`, `roulette:spinStart`, `roulette:stopped`, `buffs:granted`, `enemyBuff:granted`, `party:recomposed`, `time:returnStart`, `time:returnEnd`, `era:changed`.

#### 3.2.3 Feedback da transição

| Fase | Duração | Visual | Som | Câmera | UI |
|---|---|---|---|---|---|
| Saída 1 — "Freio" | 0–300 ms | Tempo desacelera (timeScale 1→0), dessaturação 0→100%, aberração cromática leve | "Fita parando" (pitch shift descendente) | Zoom-in 1.0→1.08 | HUD de ação some com fade |
| Saída 2 — "Giz" | 300–600 ms | Contornos viram traço de giz; cena desliza para dentro da lousa | Giz riscando + crossfade do tema para o arranjo Presente (250 ms) | Corte para a sala | Relógio da sala avança (ver 9.6) |
| Retorno 1 | 0–350 ms | Lousa "rasga" do centro; cor volta com hue-shift para a paleta da era | Assobio ascendente + crossfade para arranjo da era | — | — |
| Retorno 2 | 350–700 ms | Party nova "desenhada" em giz que se colore; flash suave | Acorde de entrada do Protagonista | Zoom-out 1.08→1.0 | HUD volta; retratos novos piscam 3× |
| **Modo "Reduzir flashes"** | 300 ms total | Fade simples sem aberração/flash | Igual | Sem zoom | Igual |

#### 3.2.4 Riscos de abuso e mitigação

| Abuso | Mitigação |
|---|---|
| Usar o Presente como "pausa de pânico" para escapar de dano | Pausa já é permitida pelo menu; o que o Presente dá é **buff + troca de party**, limitado pelo Giz. Inimigos mantêm posição; não há "reset" da sala. |
| Ir ao Presente só para curar heróis caídos | Heróis que saem voltam com 50% — benefício real, mas só com Giz cheio; custo de oportunidade do Salvo pelo Sinal. |
| Farmar Giz em salas fáceis | Giz só por inimigos/salas; salas não respawnam. |
| Escolher sempre Exagero 2 | O vilão também sobe de raridade; buffs inimigos Lendários são muito perigosos (ex.: Explosivos Lendário). |
| Duplo toque acidental | Bloqueio de 2 s após retorno; disparo só no keydown sem repeat. |

#### 3.2.5 "Salvo pelo Sinal" (shift secundário de emergência)

Se o último herói vivo cair **com Giz em 100**, o sinal da escola toca, o mundo congela e o jogador vai ao Presente (narração com **2 opções** apenas). Os 4 alunos caídos voltam para a carteira e os 4 que estavam na carteira entram (a dupla da narração + os outros 2): *"Pessoal, acorda! A história precisa de vocês!"*. Funciona também na arena de chefe (o chefe mantém HP e fase). **1× por run.** ⚠️ DECISÃO ASSUMIDA (DA-12): cria a tensão "gastar o Giz agora ou guardar como seguro".

### 3.3 Right Shift — Troca de Personagem

#### 3.3.1 Regra

| Item | Valor |
|---|---|
| Input | `ShiftRight` → próximo aluno vivo da party (ciclo pelos 4) ✅ confirmado pelo time · alternativa `E` (próximo), também no modo uma mão · sem roda do mouse e sem `1`–`4` · gamepad `RB` (DA-32) |
| Cooldown global | **0,8 s** |
| Animação de troca | 150 ms (sai em poof de giz, entra "desenhado") |
| Invulnerabilidade | 250 ms a partir do input |
| Habilidade de Entrada | Dispara ao entrar se o CD de entrada **daquele herói** (6 s) estiver zerado |
| **Troca Perfeita** | Se o herói que sai acertou um golpe nos últimos **0,4 s**, a Entrada ganha **+50%** de efeito + flash dourado + som "ding" |
| **Sinergia** | Se a troca encadeia os Traços certos dentro da janela, dispara um bônus de Par, Trio ou Quarteto. Regras completas em **3.3.5**; catálogo em **5.3** |
| Herdado pelo herói que entra | Posição, velocidade atual (momentum) e direção |
| Buffer de input | 150 ms (aperto durante ataque é executado ao fim do ataque) |
| Bloqueado quando | Só 1 herói vivo · atordoado/derrubado · durante dash · durante qualquer transição de tempo · no Presente |
| Morte do herói ativo | 0,6 s de câmera lenta (timeScale 0,3) → troca automática para o próximo vivo **sem** Entrada → 1 s de invulnerabilidade |

#### 3.3.2 Máquina de estados de troca

```mermaid
stateDiagram-v2
    [*] --> CONTROLANDO
    CONTROLANDO --> BLOQUEADA : atordoado, dash ou transição
    BLOQUEADA --> CONTROLANDO : bloqueio terminou
    CONTROLANDO --> SAINDO : RSHIFT com CD global zerado e outro herói vivo
    SAINDO --> ENTRANDO : 150 ms
    ENTRANDO --> ENTRADA : CD de entrada do herói zerado
    ENTRANDO --> CONTROLANDO : CD de entrada ainda ativo
    ENTRADA --> CONTROLANDO : efeito disparado
    CONTROLANDO --> TROCA_FORCADA : herói ativo caiu
    TROCA_FORCADA --> ENTRANDO : existe herói vivo
    TROCA_FORCADA --> [*] : ninguém vivo, delega ao estado global de tempo
```

**Eventos:** `party:swapRequested`, `party:swapDenied(reason)`, `party:swapOut(heroId)`, `party:swapIn(heroId, perfect)`, `party:entryFired(heroId)`, `party:synergy(id, nivel)`, `party:heroDown(heroId)`, `party:wiped`.

#### 3.3.3 Feedback

| Elemento | Detalhe |
|---|---|
| Visual | Poof de giz (8 quadros) no herói que sai; o que entra surge com contorno branco 100 ms. Troca Perfeita: anel dourado + 2 quadros de hit-stop. |
| Som | Whoosh curto + "acorde assinatura" do aluno que entra (8 acordes distintos). Troca Perfeita adiciona "ding" de sino. |
| Câmera | Sem movimento (preserva leitura); Troca Perfeita = shake 2 px / 80 ms. |
| UI | Retrato ativo cresce 120%; anel de CD global circula o próximo retrato; ícone de Entrada acinzentado enquanto em CD. |

#### 3.3.4 Riscos de abuso e mitigação

| Abuso | Mitigação |
|---|---|
| Spam de troca para invulnerabilidade infinita | CD global 0,8 s > invulnerabilidade 0,25 s → janela vulnerável de 0,55 s por ciclo. |
| Spam para disparar Entradas sem parar | CD **por herói** de 6 s nas Entradas. |
| Teclas de Aderência (5× Shift) no Windows | Alternativa `E` ativa por padrão; detecção de ≥4 toques em Shift em 3 s mostra dica; auto-pausa no `blur`. (Seção 15.4) |

#### 3.3.5 Sinergias (efeito de combate)

> ⚠️ DECISÃO ASSUMIDA (DA-31): as Sinergias são **core do combate** e têm prioridade alta de produção. Cada aluno tem um **Traço**; trocar de um aluno para outro, na ordem certa e no tempo certo, dispara um bônus. É só efeito de combate: não aparece na narração nem na história.

| Item | Regra |
|---|---|
| Gatilho do **Par** | Troca do aluno A para o aluno B em até **2 s** depois de A usar a **Habilidade** ou de a **Entrada** de A disparar |
| **Corrente** (Trio e Quarteto) | Cada nova troca precisa acontecer em até **2 s** da troca anterior, e o aluno que sai precisa ter usado Habilidade ou Entrada **depois de entrar**. A Entrada dispara ao entrar, então encadear trocas só pelas Entradas já cumpre isso |
| Ordem importa | A sequência é **A → B → C**. A mesma trinca em outra ordem não dispara o Trio (só os Pares que existirem) |
| **Hierarquia** | **Par** (2 alunos) < **Trio** (3) < **Quarteto** (4). Quando uma troca completa um nível mais alto, disparam **todos os níveis da corrente**, na ordem Par → Trio → Quarteto, e os bônus se somam. Uma Sinergia nomeada dispara no máximo 1× por corrente |
| **Coringas** | **Seu Bené** e **Rafa** formam Par com **qualquer** outro aluno (5.3). Bené dá **+30% de dano na próxima Habilidade** de quem entra (6 s) e Rafa dá **+25% de velocidade de ataque** a quem entra (5 s). Uma troca que passa por um Coringa **não quebra** a corrente de Pares nomeados: ela não conta como elo, e a corrente segue entre os outros alunos. Se a corrente completa um Trio nomeado depois de passar por um Coringa, dispara o **Extra do Coringa** (nível Quarteto, 5.3). Garantem ao menos 1 Par a qualquer party que os tenha |
| Recarga | Cada Sinergia nomeada tem **4 s** de recarga própria. Somada à recarga de 6 s das Entradas, impede spam |
| Bloqueios | Os mesmos da troca (3.3.1). Troca durante dash, transição ou Presente cancela a corrente |
| Troca Perfeita | Independente: pode ocorrer na mesma troca e os bônus se somam |
| **Garantia mínima** | A party tem de ter, no mínimo, **1 Par possível** em toda a run (ver 5.3). A party inicial do tutorial é o **Ciclo Completo**, o Quarteto que ensina a mecânica |
| Sorte do roguelike | Quem entra na party depois de cada Presente continua vindo da narração (3.1), por isso o conjunto de Sinergias possíveis muda a cada visita. Quarteto só sai quando a sorte entrega os 4 alunos certos |
| Feedback | Elo de luz entre os retratos da party; texto de giz com o nome da Sinergia sobre o herói; anel na cor da Sinergia (Par: branco, Trio: azul, Quarteto: dourado); SFX crescente por nível; no modo "Reduzir flashes" o anel vira um ícone fixo |
| Diário | Cada Sinergia aparece como **"????"** até ser acionada pela 1ª vez; depois o Diário mostra nome, alunos, ordem e efeito (8.2) |

### 3.4 Shifts secundários

| Shift | Regra | Estado/Eventos | Feedback |
|---|---|---|---|
| **Troca Perfeita** | Ver 3.3.1 | `party:swapIn(perfect=true)` | Anel dourado, "ding", hit-stop |
| **Sinergia (Par, Trio, Quarteto)** | Ver 3.3.5 e 5.3 | `party:synergy(id, nivel)` | Elo entre retratos, anel por nível, nome em giz |
| **Salvo pelo Sinal** | Ver 3.2.5 | `time:emergencyShift` | Sinal escolar + tela trincada de giz |
| **Virada de era na Convergência (Cap. 3)** | Cada retorno do Presente inverte `era`; as salas seguintes usam o tileset da nova era (layout igual) | `era:changed` | Transição de retorno usa hue-shift completo vermelho↔azul |
| **Shift forçado do chefe final** | Fases 1→2→3 do Apagador trocam a arena de era sem passar pelo Presente | `boss:phaseShift(era)` | 400 ms de "rasgo" de lousa; música troca de arranjo sem parar |
| **Gear shift (Cyberpunk)** | Motoqueiro Neon e Diretora Nula sobem de marcha: +20% velocidade por marcha (máx. 3) | `enemy:gearUp(n)` | Número da marcha sobre o inimigo; motor sobe de tom |
| **Shapeshift (Metamorfo)** | Alterna forma A/B a cada 6 s; 0,5 s vulnerável (+50% dano recebido) na troca | `enemy:morph` | Silhueta pisca branco; som de "morph" |
| **Mudança de maré** | Na última onda de salas de 3 ondas, "A Virada": todos os inimigos restantes ganham +15% velocidade, e o jogador ganha +15% dano | `room:tideTurn` | Professor (voz em texto): "E a maré virou!"; música sobe a camada de percussão |

---

## 4. Loop de Jogo e Estrutura da Run

### 4.1 Loops

| Loop | Escala | Ciclo |
|---|---|---|
| **Core** | segundo a segundo | Mover → atacar → esquivar (dash) → **Right Shift** → Habilidade de Entrada → encadear (Troca Perfeita) → repetir |
| **Encontro** | minuto a minuto | Entrar na sala → portas fecham → 1–3 ondas → sala limpa (Giz, XP, Notas) → escolher próximo nó no mapa → (Giz cheio? **Left Shift** → Presente → buffs + party nova) |
| **Run** | sessão (15–20 min) | Aula de Abertura → Capítulo 1 → Chefe → Boletim → Capítulo 2 → Chefe → Boletim → Capítulo 3 (Convergência) → O Apagador → Final → Estrelas Douradas → meta-progressão |
| **Meta** | entre runs | Gastar Estrelas → desbloquear melhorias, cenas, Planos de Aula → descobrir Morais no Diário de Classe → buscar o Final Verdadeiro |

### 4.2 Estrutura de uma run

| Elemento | Valor |
|---|---|
| Capítulos | 3 (Cap. 1 e 2 = uma era cada; Cap. 3 = Convergência) |
| Nós por capítulo | 5 camadas + 1 chefe = **6 encontros** (≈ 4 de combate, 1–2 de não-combate) |
| Duração de sala de combate | 40–75 s |
| Visitas ao Presente por run | ≈ 7–8 (3 aberturas + ≈ 1–2 voluntárias por capítulo + nós "Sala de Aula") |
| Duração de visita ao Presente | 20–35 s (texto pulável; roleta 3–4 s) |
| Duração por capítulo | 5–7 min |
| Chefes | Cap. 1/2: **O Rei Sem Rosto** (Passado) e **A Diretora Nula** (Futuro); Cap. 3: **O Apagador** |
| Vitória | Derrotar O Apagador → Final A ("Fim da Aula") ou Final B ("Troca de Turno", se requisitos cumpridos — Seção 10) |
| Derrota | Os 4 alunos da party caídos sem Giz cheio (ou com o Salvo pelo Sinal já usado) → "A história acabou… por hoje." |
| Desistência | Menu de pausa → "Encerrar aula" (conta como derrota, recebe Estrelas normalmente) |

### 4.3 Fluxo completo

```mermaid
flowchart TD
    A[Menu Principal] --> B[Presente: Aula de Abertura]
    B --> B1{Escolha da era do Cap. 1}
    B1 -->|Reino de Aurora| C[Mapa do Capítulo: Passado]
    B1 -->|Neo-Aurora| C2[Mapa do Capítulo: Futuro]
    C --> D[Sala: combate, elite, evento, loja, recreio ou sala de aula]
    C2 --> D
    D --> E{Giz em 100 e o jogador apertou Left Shift?}
    E -->|Sim| F[Presente: Narração, Roleta, Recomposição]
    F --> D
    E -->|Não| G{Próximo nó é o chefe?}
    G -->|Não| D
    G -->|Sim| H[Arena do Chefe: Left Shift bloqueado]
    H -->|Party caiu| X[Derrota: Resultado da Run]
    D -->|Party caiu sem Giz| X
    H -->|Chefe derrotado| I[Presente: Boletim do Capítulo]
    I --> J{Qual capítulo terminou?}
    J -->|Cap. 1| K[Aula de Abertura do Cap. 2, era oposta]
    K --> D
    J -->|Cap. 2| L[Aula de Abertura do Cap. 3: Convergência]
    L --> D
    J -->|Cap. 3| M[Final A ou Final B]
    M --> N[Resultado da Run e Estrelas Douradas]
    X --> N
    N --> O[Meta-progressão: Sala dos Professores]
    O --> A
```

### 4.4 Condições e ritmo

- **Picos de tensão:** salas de elite (camada 3 ou 5) e chefe; **vales:** Presente, loja, recreio.
- **Regra de ritmo:** nunca 3 salas de combate seguidas sem um nó de respiro disponível em algum caminho (garantido pelo gerador, Seção 9).

---

## 5. Personagens e Party

### 5.1 Party e turma

| Item | Valor |
|---|---|
| Party ativa | **4 alunos** (1 em campo + 3 em espera) ✅ confirmado pelo time |
| Turma jogável | **8 alunos**, todos disponíveis desde a 1ª run ✅ confirmado pelo time (MVP: 6) |
| Fora da party | 4 alunos **na carteira** — reagem à narração e são chamados para a história |
| Escolha inicial | 4 "voluntários" escolhidos na Aula de Abertura (DA-29) |
| Pós-jam | Alunos transferidos (9º e 10º arquétipos) |

### 5.2 A turma e seus heróis

Os heróis **são os alunos**: o professor os usa como exemplo e cada um vira **um arquétipo**, com uma versão em cada era. É o *shift* em três camadas: o mesmo aluno com roupa do dia a dia (sala), figurino medieval (Passado) e figurino cyberpunk (Futuro).

| Aluno | Vida real | Tag que ama | Arquétipo (papel) | Passado (Medieval) | Futuro (Cyberpunk) |
|---|---|---|---|---|---|
| **Dona Cida** | 63, costureira aposentada que voltou a estudar | ❤️ Coração | **Guardiã** (tank) | Dama Cida, cavaleira de escudo-torre | CDA-1 "Muralha", ciborgue de segurança com escudo de plasma |
| **Kenji** | 16, conserta celular na loja do tio | ⚙️ Engenho | **Atirador** (dano à distância) | Kenji Flecha-Certa, caçador | Kenji.exe, atirador de smartgun |
| **Lívia** | 22, caixa de supermercado, ama séries de mistério | 🌀 Astúcia | **Feiticeira** (controle / área) | Lívia das Runas | L1V14, netrunner |
| **Duda** (Eduardo) | 17, entregador de bike por app | ⚔️ Bravura | **Ladino** (corpo a corpo / crítico) | Duda Mão-Leve, batedor de carteiras | Duda//Ghost, corredor com lâmina térmica |
| **Seu Bené** (Benedito) | 58, porteiro que conserta tudo no prédio | ⚙️ Engenho | **Clérigo** (suporte / cura) | Frei Benedito | Dr. Bené, médico de rua |
| **Rafa** | 19, lava-rápido, o piadista do fundão | 💀 Caos | **Bardo** (buffer / ritmo) | Rafa, o Menestrel | DJ R4FA, rádio pirata |
| **Tati** | 20, manicure, especialista em barraco de novela | 💀 Caos | **Alquimista** (área / dano contínuo) | Tati, a Boticária | T4T1, química de rua |
| **Jonas** | 18, aprendiz de mecânico, luta jiu-jitsu no projeto social | ⚔️ Bravura | **Lutador** (agarrão / controle) | Irmão Jonas, monge lutador | J0NAS, lutador de ringue com braço biônico |

**Kits** (stats iguais nas duas eras):

| Arquétipo (aluno) | HP | Vel. (px/s) | Ataque básico | Habilidade (clique direito) | Entrada (Right Shift) |
|---|---|---|---|---|---|
| **Guardiã** (Dona Cida) | 160 | 80 | Golpe de escudo em arco 90°, 14 dano, 0,6 s | **Bloqueio**: escudo frontal 2 s, reflete projéteis, CD 6 s | **Investida**: onda de choque raio 48 px, 10 dano, empurra, provoca 3 s |
| **Atirador** (Kenji) | 90 | 95 | Projétil, 9 dano, 0,35 s | **Tiro Perfurante**: carrega até 1 s, 30–60 dano, atravessa, CD 5 s | **Rajada**: 5 projéteis em leque 60°, 8 dano cada |
| **Feiticeira** (Lívia) | 85 | 90 | Orbe 12 dano, 0,7 s, aplica Lento 30% por 2 s | **Círculo Rúnico / Campo de Glitch**: área raio 64 px, 3 s, Lento 50%, 6 dano a cada 0,5 s, CD 8 s | **Congelar**: congela inimigos em raio 48 px por 1,2 s |
| **Ladino** (Duda) | 100 | 110 | Combo 3 golpes: 7/7/12, 0,25 s; crítico base 15% | **Investida Sombria**: dash 96 px que atravessa, 20 dano + Sangramento (3 dano/s, 4 s), CD 4 s | **Emboscada**: invisível 1 s; próximo ataque é crítico garantido |
| **Clérigo** (Seu Bené) | 120 | 85 | Cajado/agulha curta, 10 dano, 0,5 s | **Santuário / Nanocura**: zona raio 56 px, cura 4% HP máx/s por 4 s, CD 10 s | **Bênção**: cura 12% HP máx dos 4 alunos da party |
| **Bardo** (Rafa) | 95 | 95 | Onda sonora em cone 50°, 8 dano, empurra, 0,45 s | **Canção de Marcha**: +20% dano e +15% velocidade para a party por 6 s (**persiste após a troca**), CD 12 s | **Refrão**: as próximas 2 trocas não têm CD global |
| **Alquimista** (Tati) | 90 | 95 | Frasco arremessado (alcance 96 px), 10 dano + poça ácida 2 s (3 dano/0,5 s), 0,6 s | **Caldeirão**: nuvem tóxica raio 56 px por 4 s, 5 dano a cada 0,5 s e −20% de dano dos inimigos dentro, CD 9 s | **Coquetel**: 3 frascos em área à frente, 12 dano cada + Lento 30% 2 s |
| **Lutador** (Jonas) | 130 | 95 | 2 socos 9/9, 0,3 s, alcance curto | **Agarrão**: agarra o inimigo à frente e o arremessa 80 px (25 dano nele + 15 em quem for atingido); elites e chefes só recebem 25 dano e 0,5 s de atordoamento, CD 6 s | **Queda**: salto com impacto raio 40 px, 15 dano, atordoa 0,8 s |

**Stats comuns:** dash 64 px em 0,15 s com 0,2 s de invulnerabilidade, CD 0,9 s. Crítico base 5% (Ladino 15%), dano crítico ×1,75.

### 5.3 Sinergias

Cada aluno carrega um **Traço**: o efeito que ele deixa no ar ao sair da troca e que o aluno seguinte aproveita. Encadeados pelo Right Shift, os Traços formam **Sinergias** de 3 níveis. As regras de disparo estão em **3.3.5**; aqui fica o catálogo. É efeito de combate, sem relação com a narração.

#### Traços (um por aluno)

| Aluno | Traço (o que deixa ao sair) | Alimenta |
|---|---|---|
| Lívia | Inimigos lentos ou congelados | Duda |
| Cida | Inimigos provocados | Kenji |
| Duda | Inimigos desprotegidos e sangrando | Cida |
| Kenji | Projéteis cravados nos inimigos | Lívia |
| Seu Bené | **Coringa**: Reforço (próxima Habilidade com mais dano) | Qualquer aluno |
| Rafa | **Coringa**: Compasso (mais velocidade de ataque) | Qualquer aluno |
| Tati | Inimigos envenenados | Jonas |
| Jonas | Inimigos atordoados | Kenji |

#### Nível 1: Pares (8)

Troca de A para B em até 2 s depois de A usar Habilidade ou Entrada.

| Par (sai → entra) | Nome | Efeito |
|---|---|---|
| Lívia → Duda | **Gelo Quebrado** | Inimigos congelados/lentos recebem +50% de dano crítico do Ladino por 3 s |
| Cida → Kenji | **Alvo Marcado** | Inimigos provocados recebem +25% de dano de projéteis por 3 s |
| Duda → Cida | **Cobertura** | A Investida da Guardiã ganha +100% de empurrão e atordoa 0,5 s |
| Kenji → Lívia | **Campo Minado** | O Congelar também aplica 10 dano em inimigos com projéteis cravados |
| Bené → qualquer | **Reforço** | A próxima Habilidade do aluno que entra causa +30% de dano (vale por 6 s) |
| Rafa → qualquer | **Compasso** | O aluno que entra ataca +25% mais rápido por 5 s |
| Tati → Jonas | **Coquetel no Ringue** | Inimigos envenenados arremessados pelo Agarrão explodem (20 dano, raio 32 px) |
| Jonas → Kenji | **Alvo Parado** | Inimigos atordoados recebem +30% de dano de projéteis por 3 s |

#### Nível 2: Trios (5)

Corrente de dois Pares seguidos (A → B → C). O bônus do Trio soma-se aos dois Pares.

| Corrente | Nome | Bônus do Trio |
|---|---|---|
| Lívia → Duda → Cida | **Muralha de Gelo** | A Investida da Guardiã congela por 1 s os inimigos já lentos ou congelados e causa +20 de dano neles |
| Duda → Cida → Kenji | **Cerco Fechado** | Alvo Marcado sobe para +40% por 4 s e a Rajada aplica Sangramento (3 dano/s por 3 s) |
| Cida → Kenji → Lívia | **Zona de Abate** | Os projéteis cravados explodem quando o Congelar os atinge (25 dano, raio 40 px) |
| Kenji → Lívia → Duda | **Estilhaço** | Inimigo congelado atingido por crítico do Ladino estilhaça: 30 dano em raio 32 px e deixa os vizinhos lentos |
| Tati → Jonas → Kenji | **Linha de Montagem** | Inimigos envenenados e atordoados explodem ao morrer (20 dano, raio 32 px) e recebem o bônus de Alvo Parado |

#### Nível 3: Quartetos (2 nomeados + 2 Extras de Coringa)

Corrente de três Pares seguidos (A → B → C → D). O bônus do Quarteto soma-se aos Trios e Pares.

| Corrente | Nome | Bônus do Quarteto |
|---|---|---|
| Lívia → Duda → Cida → Kenji | **Ciclo Completo** | Por 6 s a party causa +25% de dano e as Entradas dispensam o CD global. É a party do tutorial |
| Tati → Jonas → Kenji → Lívia | **Reação em Cadeia** | Por 6 s explosões e áreas têm +50% de dano e +50% de raio; o Congelar também envenena |

#### Extras de Coringa (nível Quarteto)

Só existem 2 Quartetos nomeados e eles usam 4 alunos com Traço, então nenhuma party com Coringa os alcançaria. Por isso cada Coringa tem um **Traço extra**: quando a corrente de um **Trio nomeado** é completada e a corrente **passou por um Coringa** da party (3 alunos nomeados + 1 Coringa = 4 integrantes), dispara o Extra daquele Coringa. Ele tem nível de Quarteto na hierarquia e soma-se ao Trio e aos Pares.

| Coringa | Nome | Extra (somado ao Trio completado) |
|---|---|---|
| Seu Bené | **Reforço Total** | A próxima Habilidade de **cada** aluno da party causa +30% de dano (vale por 6 s) e o bônus do Trio dura o dobro |
| Rafa | **Compasso Total** | Toda a party ataca +25% mais rápido por 6 s e o bônus do Trio ganha +50% de raio ou alcance |

> ⚠️ Números a validar nos playtests. Se os dois Coringas estiverem na party, só os 2 alunos nomeados restantes formam a corrente e não há Trio; os Pares dos Coringas se acumulam normalmente.

#### Hierarquia e raridade na run

- Toda Sinergia de nível maior contém as de nível menor: o Ciclo Completo contém os Trios Muralha de Gelo, Cerco Fechado e Zona de Abate e os Pares Gelo Quebrado, Cobertura, Alvo Marcado e Campo Minado.
- **Coringas (Bené e Rafa):** cada um forma Par com qualquer outro aluno. Se os dois caírem na mesma party, os Pares se acumulam: Bené → Rafa → aluno X dá a X o Reforço e o Compasso juntos (sem Sinergia nomeada extra). Se só um cair, ele é o único que dá bônus; os outros 3 podem não ter Sinergia entre si, e mesmo assim a party tem Par. Os Coringas ocupam vaga na party de 4: com um Coringa sobram 3 vagas, então a Sinergia **nomeada** máxima é um Trio, mas o Trio completado com o Coringa na corrente dispara o **Extra do Coringa**, de nível Quarteto (ver acima). Os 2 Quartetos nomeados exigem 4 alunos com Traço nomeado.
- **Garantia mínima:** a party da run sempre tem pelo menos 1 Par possível. O NarrationSystem descarta, na hora de montar as opções, qualquer dupla que deixaria a party sem Par.
- Se o tempo apertar, o recorte (16.5) é: Quartetos → Trios, nessa ordem. Os 8 Pares nunca saem.

### 5.4 O Professor

| Campo | Definição |
|---|---|
| Nome | **Teodoro Turno** ("Professor Turno", "Teo" para Dona Cida) |
| Idade / função | 54 anos, professor de História do **turno da noite** da Escola Estadual Aurora |
| Personalidade | Apaixonado, dramático, exagerado, piadista de tiozão, ditados populares a cada três frases; cansado, mas nunca cínico |
| Motivação | O turno da noite será **extinto no fim do semestre**. Esta é a última aula. Ele quer que a turma termine o ano — e que a história de Aurora não seja esquecida. |
| Relação com os alunos | Conhece a rotina de cada um (trabalho, cansaço, sonhos). Para prender a atenção, **coloca os alunos dentro da história**: "Imagina a Dona Cida de armadura…" |
| Relação com a história | Encontrou no almoxarifado uma caixa de giz antigo: o que ele narra com esse giz **acontece** na Crônica de Aurora (mistério central, Seção 10). |
| Jogabilidade | Não luta (exceto no Final Verdadeiro, como **O Cronista**). É a "mão" que escolhe a narração e chama os alunos. |

### 5.5 Os alunos na sala

⚠️ DECISÃO ASSUMIDA (DA-16): turma do noturno (adolescentes e adultos que trabalham de dia) — original, brasileira e dá motivo diegético para o "cansaço" (Atenção).

| Aluno | Reação positiva | Reação negativa | Bolha | Fala ao ser chamado para a história |
|---|---|---|---|---|
| Dona Cida | "Ai, que bonito, Teo." | "Coitadinhos…" | ❤️ | "Com esse joelho, Teo? Tá bom, eu vou." |
| Kenji | "Isso é física pura." | "Isso não faz sentido nenhum…" | 💡 | "Posso ter mira laser?" |
| Lívia | "Eu sabia! Plot twist!" | "Previsível." | 👀 | "Finalmente uma personagem esperta." |
| Duda | "Aí sim, professor!" | "Muito blá-blá-blá." | ❗ | "Partiu, entrega expressa!" |
| Seu Bené | "No meu tempo era assim mesmo." | "Isso aí não para em pé." | 🔧 | "Deixa que eu conserto." |
| Rafa | "KKKKK mentira!" | "Zzz…" | 😂 | "Eu? Herói? Já gostei." |
| Tati | "Gente, que babado!" | "Sem barraco? Fraco." | 😱 | "Espera que eu vou fazer a unha antes." |
| Jonas | "Finaliza ele!" | "Cadê a luta?" | 💪 | "Bora, professor!" |

**Posição na sala = estado da party:** os 4 da party ficam **de pé junto à lousa**, com um contorno de giz; os outros 4, **nas carteiras**. Todos reagem às opções.

**Atenção da turma (feedback de gameplay):**

- Cada aluno tem **Atenção 0–3** (dormindo / acordado / atento / empolgado), exibida pela pose.
- Escolher uma opção da tag favorita dele: +1; **ser chamado para a história**: +1; escolher a mesma tag 2 vezes seguidas: os demais −1 ("monotonia").
- **Aluno empolgado (3):** a próxima roleta tem 1 fatia da tag favorita dele **garantida Rara ou melhor**; ele volta para 1.
- **Engajamento da turma** (soma 0–24) dá bônus de dano no Final (Seção 6.3, fase 4 do Apagador) e conta para o Final Verdadeiro.

---

## 6. Inimigos e Chefes

### 6.1 Princípio de produção

Cada inimigo é **um comportamento com duas skins** (Passado/Futuro). Código único, arte dupla. Todo ataque tem **telégrafo** (aviso visual) de no mínimo 0,4 s.

### 6.2 Inimigos comuns e elites

Valores base (Cap. 1). Escala na Seção 6.4. "Custo" é usado pelo orçamento de spawn (Seção 8.4).

| ID | Arquétipo | Passado | Futuro | HP | Dano | Vel. | Custo | Comportamento / ataque | Counter |
|---|---|---|---|---|---|---|---|---|---|
| E01 | Perseguidor | Esqueleto Recruta | Androide de Patrulha | 30 | 8 | 60 | 1 | Anda até o jogador; golpe frontal com 0,4 s de telégrafo (brilho na arma) | Dash lateral; empurrão da Guardiã |
| E02 | Atirador | Goblin Besteiro | Drone Vigia | 22 | 10 | 50 | 1,5 | Mantém 120 px de distância; 1 projétil a cada 2 s, linha vermelha 0,5 s antes | Bloqueio reflete; Investida Sombria |
| E03 | Investida (*gear shift*) | Javali Corrompido | Motoqueiro Neon | 45 | 14 | 40 → 220 | 2 | Mira 0,8 s (seta no chão) e investe em linha reta; bater em parede = atordoado 1,5 s; cada investida sobe uma marcha (+20% vel., máx. 3) | Ficar na frente de paredes; atacar quando atordoado |
| E04 | Enxame | Ratazanas da Masmorra (grupo de 6) | Nanobots (grupo de 6) | 8 cada | 4 | 90 | 2 | Cercam o jogador; contato causa dano a cada 0,5 s. O grupo inteiro conta como **1 abate** para Giz, XP e Notas | Área: Feiticeira, Bardo, Rajada |
| E05 | Suporte | Monge Encapuzado | Hacker de Gangue | 35 | 6 | 50 | 2 | Foge do jogador; a cada 5 s dá escudo de 15 a aliados em 80 px (linha de luz liga os dois) | Matar primeiro; Tiro Perfurante |
| E06 | Bombardeiro | Alquimista Louco | Drone Kamikaze | 20 | 20 (área) | 70 | 1,5 | Corre até o jogador; pavio de 1 s com círculo de 40 px; explosão fere inimigos também | Dash; matar à distância; atrair para grupos |
| EL1 | Brutamontes (elite) | Cavaleiro Negro | Mecha Executor | 180 | 18 | 45 | 6 | Combo de 3 golpes; golpe giratório (raio 56 px) a cada 8 s com 0,8 s de telégrafo; **armadura frontal** (−50% dano pela frente) | Flanquear (Ladino); Congelar |
| EL2 | Metamorfo (elite, *shapeshift*) | Lobisomem | Polímero T-Líquido | 150 | 12 / 20 | 55 / 120 | 6 | Forma A (humanoide): projétil lento em 3 direções. Forma B (fera): investidas curtas rápidas. Troca a cada 6 s com **0,5 s vulnerável (+50% dano)** | Guardar habilidades para a janela de troca |

**Variações por era (custo zero de código, só dados):** no Futuro, projéteis são 10% mais rápidos e inimigos têm 10% menos HP; no Passado, o inverso. ⚠️ DECISÃO ASSUMIDA (DA-26): dá "sabor" diferente às eras sem conteúdo novo.

### 6.3 Chefes

Barra de vida com **marcadores de fase**. Cada fase é um *shift* de regras, anunciado por 1,2 s de invulnerabilidade + stinger musical + fala do professor em texto.

#### B1 — O Rei Sem Rosto (Passado) · HP 900

| Fase | Gatilho | Nome | Mecânicas |
|---|---|---|---|
| F1 | 100% | **O Rei** | 3 golpes de espada em arco (telégrafo 0,5 s); investida até o trono a cada 10 s deixando rastro |
| F2 | 66% | **A Corte** (*mudança de maré*) | Senta no trono, **invulnerável**; 2 Estandartes (60 HP cada) aparecem nos cantos; invoca ondas de Esqueletos (E01) a cada 6 s; correntes em cruz saem do trono. Destruir os 2 Estandartes encerra a fase. |
| F3 | 33% | **O Espectro** (*shapeshift*) | A coroa cai; vira espectro: teleporta a cada 4 s, deixa **poças de sombra** (4 dano/0,5 s, duram 6 s), golpes 30% mais rápidos |

#### B2 — A Diretora Nula (Futuro) · HP 950 — CEO da Omnis Arquivo

| Fase | Gatilho | Nome | Mecânicas |
|---|---|---|---|
| F1 | 100% | **1ª Marcha** | Exo-armadura: leque de 5 projéteis a cada 2,5 s; pisão em área (raio 64 px, telégrafo 0,7 s) |
| F2 | 66% | **2ª Marcha** (*gear shift*) | +40% velocidade; investida em "L" que deixa **rastro elétrico** por 4 s; invoca 2 Drones Vigia |
| F3 | 33% | **3ª Marcha — Overdrive** | 2 **lasers de varredura** giram pela arena; a cada 10 s ela superaquece: **3 s vulnerável com dano ×2** (vapor e alarme) |

#### B3 — O Apagador (Final, Cap. 3) · HP 1600

Uma figura feita de pó de giz com um apagador gigante no lugar do rosto. Apaga a Crônica.

| Fase | Gatilho | Arena | Mecânicas |
|---|---|---|---|
| F1 | 100% | **Passado** | Invoca 4 "Borrões" (E01 apagados, 15 HP); **Varrida**: apaga uma faixa horizontal da arena (telégrafo: contorno de giz 1 s) |
| F2 | 75% | **Futuro** (shift forçado) | Varridas verticais e diagonais; Borrões-drone que atiram; arena "glitcha" a cada 8 s (inverte controles por 0,5 s — **desligável** em Acessibilidade) |
| F3 | 50% | **Red/Blue Shift** | Arena dividida: metade quente (Passado) e metade fria (Futuro). O Apagador só toma dano **do lado que brilha**; o lado ativo troca a cada 6 s |
| F4 | 25% | **A Lousa** | A arena vira a lousa da sala. O Apagador apaga ladrilhos do chão (a arena encolhe 1 anel a cada 8 s). Os alunos que estão na carteira jogam bolinhas de papel: **+1,25% de dano por ponto de Engajamento da turma** (0–24; máx. +30%). No Final Verdadeiro, aqui ocorre a **Troca de Turno** (Seção 10). |

### 6.4 Escalonamento por profundidade

| Capítulo | Mult. HP | Mult. dano | Mult. vel. | Elites por capítulo | Inimigos novos liberados |
|---|---|---|---|---|---|
| Cap. 1 | ×1,00 | ×1,00 | ×1,00 | 1 | E01, E02, E03, E04 |
| Cap. 2 | ×1,35 | ×1,20 | ×1,05 | 1–2 | + E05, E06, EL2 |
| Cap. 3 | ×1,80 | ×1,40 | ×1,10 | 2 | Todos, misturando eras |

Dentro do capítulo: +5% HP por camada. Os chefes B1/B2 usam o multiplicador do capítulo em que aparecem (Cap. 1 ou 2).

---

## 7. Buffs, Itens e Sistema de Alteração

### 7.1 Tags e raridades

| Tag | Matéria (sabor) | Cor | Forma (daltonismo) | Alunos que amam |
|---|---|---|---|---|
| ⚔️ Bravura | Educação Física | Vermelho `#D9473F` | ▲ triângulo | Duda, Jonas |
| ⚙️ Engenho | Ciências | Azul `#3F7FD9` | ■ quadrado | Kenji, Seu Bené |
| 🌀 Astúcia | Matemática | Verde `#4FB06D` | ◆ losango | Lívia |
| ❤️ Coração | Artes | Rosa `#E07AB8` | ● círculo | Dona Cida |
| 💀 Caos | Química | Roxo `#8A5CD6` | ✖ xis | Rafa, Tati |

⚠️ DECISÃO ASSUMIDA (DA-25): 5 tags = 5 matérias; cada tag é a favorita de 1–2 alunos — amarra a sala de aula ao sistema de buffs.

**Raridade por fatia da roleta, conforme Exagero** (vale para ponteiros dourados **e** vermelho):

| Raridade | Moldura | Exagero 0 | Exagero 1 | Exagero 2 |
|---|---|---|---|---|
| Comum | Giz branco | 60% | 45% | 30% |
| Raro | Giz azul | 28% | 33% | 35% |
| Épico | Giz roxo | 10% | 17% | 25% |
| Lendário | Giz dourado | 2% | 5% | 10% |

**Composição da roleta:** 12 fatias = **4 da tag foco** + 2 de cada uma das outras 4 tags, em ordem embaralhada (seed). 4 ponteiros fixos a 90° (3 dourados, 1 vermelho) → cada ponteiro tem 33% de chance de cair na tag foco.

**Empilhamento:** buffs repetidos acumulam até o limite (`Máx.`); se o buff sorteado estiver no limite, é trocado por outro da mesma tag e raridade (sem opção: uma raridade abaixo; sem nenhuma: +20 Notas). Na mesma roleta, os buffs dourados são sorteados **sem repetição**.

### 7.2 Catálogo de buffs do jogador (roleta — todos visíveis)

| ID | Nome | Tag | Raridade | Efeito | Máx. | Sinergias |
|---|---|---|---|---|---|---|
| B01 | Lâmina Afiada | ⚔️ | Comum | +12% dano corpo a corpo | 3 | Ladino, Guardiã |
| B02 | Pele de Ferro | ⚔️ | Comum | +15 HP máximo (todos os heróis) | 3 | Guardiã |
| B03 | Grito de Guerra | ⚔️ | Raro | Ao entrar via Right Shift: +25% dano por 3 s | 2 | Troca Perfeita, Bardo |
| B04 | Fúria do Último | ⚔️ | Épico | Herói em campo com < 30% HP causa +40% dano | 1 | C04 |
| B05 | Lenda Viva | ⚔️ | Lendário | Cada inimigo derrotado: +1% dano até o fim do capítulo (máx. +30%) | 1 | Enxames |
| B06 | Pólvora / Overclock | ⚙️ | Comum | +15% dano de projéteis | 3 | Atirador, Feiticeira |
| B07 | Mira Calibrada | ⚙️ | Comum | +8% chance de crítico | 3 | Ladino, B10 |
| B08 | Ricochete | ⚙️ | Raro | Projéteis quicam 1 vez (60% do dano) | 2 | Atirador |
| B09 | Torre Portátil | ⚙️ | Épico | Ao usar Habilidade: torreta por 5 s (8 dano a cada 0,5 s) | 1 | Clérigo, Bardo (CDs longos) |
| B10 | Reação em Cadeia | ⚙️ | Lendário | Críticos explodem (raio 40 px, 50% do dano) | 1 | B07, Ladino |
| B11 | Pés Leves | 🌀 | Comum | +10% velocidade de movimento | 3 | — |
| B12 | Esquiva Treinada | 🌀 | Comum | CD do dash −20% | 2 | Moral M03 |
| B13 | Troca Relâmpago | 🌀 | Raro | CD global do Right Shift −40% | 1 | Entradas, B03 |
| B14 | Sombra no Dash | 🌀 | Épico | Dash deixa clone-isca por 1,5 s que atrai inimigos | 1 | Atirador |
| B15 | Déjà Vu | 🌀 | Lendário | 1× por capítulo, ao sofrer golpe letal, volta 3 s no tempo (posição e HP) | 1 | — (*time shift*) |
| B16 | Lanche da Cantina | ❤️ | Comum | Cura 15% HP da party ao limpar uma sala | 2 | Moral M08 |
| B17 | Fôlego | ❤️ | Comum | Heróis em espera regeneram 1,5% HP máx/s | 2 | Troca frequente |
| B18 | Escudo de Giz | ❤️ | Raro | Ao entrar em uma sala: escudo de 25 | 2 | Guardiã |
| B19 | Segunda Chance | ❤️ | Épico | Herói que cair revive 1× com 30% HP após 5 s em espera | 1 | B04 |
| B20 | Turma Unida | ❤️ | Lendário | +10% dano e +10% redução de dano por aluno vivo na party (máx. +30%) | 1 | Clérigo |
| B21 | Sangue Quente | 💀 | Comum | +20% dano, −10% HP máximo | 2 | B04 |
| B22 | Faísca Instável | 💀 | Comum | 10% de chance de o ataque gerar explosão de 15 dano (raio 32 px) | 3 | Ataques rápidos |
| B23 | Pacto do Giz | 💀 | Raro | Giz enche 40% mais rápido; cada Left Shift custa 10% do HP do Protagonista | 1 | Mais visitas ao Presente |
| B24 | Maldição Compartilhada | 💀 | Épico | Inimigos que te ferem recebem 50% do dano de volta | 1 | Guardiã |
| B25 | Paradoxo | 💀 | Lendário | A roleta ganha +1 ponteiro dourado **e** +1 vermelho (6 ponteiros a 60°) | 1 | Tudo (alto risco) |

### 7.3 Morais da História (ocultas)

Concedidas pela opção narrativa escolhida. Ditados populares. Cada Moral vale 1× por run: o `NarrationSystem` não oferece opção cuja Moral já esteja ativa (usa a variante da cena com outra Moral).

| ID | Moral | Efeito oculto | Ícone na lousa | Pistas típicas | Aluno que reage |
|---|---|---|---|---|---|
| M01 | A união faz a força | Ao trocar de herói, o que entra ganha +10% dano por 4 s (acumula 3×) | Espada | "juntos", "de mãos dadas", "lado a lado" | Dona Cida |
| M02 | Devagar se vai ao longe | Parado por 1 s: +25% redução de dano até se mover | Escudo | "firme", "passo a passo", "sem pressa" | Dona Cida |
| M03 | Quem não arrisca não petisca | Após um dash: +20% dano por 2 s | Espada | "sem pensar duas vezes", "pulou", "arriscou" | Duda |
| M04 | Água mole em pedra dura… | Golpes seguidos no mesmo alvo: +4% dano cada (máx. +40%) | Espada | "de novo e de novo", "insistiu" | Duda |
| M05 | O feitiço vira contra o feiticeiro | Projéteis refletidos causam ×2; explosões de inimigos ferem outros inimigos ×2 | Escudo | "trocou as taças", "devolveu" | Kenji |
| M06 | Em terra de cego, quem tem um olho é rei | +20% crítico contra inimigos lentos, congelados ou atordoados | Espada | "cegos", "no escuro", "só ela viu" | Lívia |
| M07 | Quem procura acha | Baús e eventos têm 25% de chance de recompensa extra | Moeda | "descobrir", "segredo", "procurar" | Lívia |
| M08 | Saco vazio não para em pé | Curas recebidas +25%; Recreio cura +20% | Coração | "fome", "banquete", "comeram" | Dona Cida / Rafa |
| M09 | Depois da tempestade vem a bonança | Ao sofrer golpe de > 20% do HP: regenera 10% em 3 s (CD 10 s) | Coração | "chuva", "tempestade", "passou" | Dona Cida |
| M10 | Quem ri por último ri melhor | O último inimigo de cada sala explode em confete de giz (30 dano, raio 64 px) e dá +10 Giz | Relógio | "no fim", "riu", "por último" | Rafa |
| M11 | De grão em grão a galinha enche o papo | +1 Nota por inimigo; +5 Giz por sala limpa | Moeda | "um por um", "aos pouquinhos" | Kenji |
| M12 | Cão que ladra não morde | Elites e chefes causam −15% dano nos primeiros 8 s do encontro | Escudo | "gritou", "rugiu", "ameaçou" | Rafa / Duda |

### 7.4 Catálogo de buffs do inimigo (ponteiro vermelho)

Valores por raridade: Comum / Raro / Épico / Lendário. Duram até o fim do capítulo.

| ID | Nome | Tag | Efeito (C / R / É / L) | Manifestação no mundo |
|---|---|---|---|---|
| X01 | Fúria Inimiga | ⚔️ | +10 / 15 / 20 / 30% dano | Contorno vermelho ▲, olhos brilham |
| X02 | Elite Inspirado | ⚔️ | Elites +20 / 30 / 45 / 70% HP | Coroa de giz sobre elites |
| X03 | Blindagem | ⚙️ | Escudo de 10 / 15 / 20 / 30% do HP | Barra cinza sobre a vida |
| X04 | Mira Treinada | ⚙️ | Projéteis +15 / 25 / 35 / 50% velocidade | Rastro azul nos projéteis |
| X05 | Passos Rápidos | 🌀 | +8 / 12 / 16 / 25% velocidade | Linhas de vento nos pés |
| X06 | Emboscada | 🌀 | +1 inimigo surge às costas do jogador na 1ª onda (C/R); +2 (É/L) | Fumaça verde no spawn |
| X07 | Regeneração | ❤️ | Regeneram 1 / 1,5 / 2 / 3% HP/s após 3 s sem dano | Partículas rosa subindo |
| X08 | Juramento | ❤️ | Ao morrer, curam aliados em 64 px: 10 / 15 / 20 / 30% | Anel rosa na morte |
| X09 | Explosivos | 💀 | Ao morrer, explodem após 0,8 s (raio 32 / 40 / 48 / 56 px, telegrafado) | Pavio piscando roxo |
| X10 | Maldição do Giz | 💀 | Giz enche 15 / 20 / 25 / 35% mais devagar | Medidor de Giz com rachadura roxa |

**Apagador (consumível):** apaga o resultado do ponteiro vermelho e gira **só ele** de novo. Fonte: loja (50 Notas) ou desbloqueio de meta (1 por run).

### 7.5 Itens da loja ("Cantina" no Passado / "Máquina de Venda" no Futuro)

| Item | Preço (Notas) | Efeito |
|---|---|---|
| Página Arrancada | 60–90 | Escolher 1 de 3 buffs (tag aleatória, raridade conforme capítulo) |
| Marmita | 25 | Cura 35% HP da party |
| Giz Novo | 45 | +40 Giz |
| Apagador | 50 | Ver 7.4 |
| Bilhete de Recuperação | 70 | Revive 1 herói caído da party com 50% HP |

### 7.6 Cenas narrativas de exemplo

Formato: fala do professor (incompleta) → opções. Cada opção: **Dupla que entra** (2 alunos que estão na carteira, chamados pelo nome), **Tag**, **Exagero**, **Moral oculta**, **Pista textual** (sublinhada a giz) e **reação dos alunos** ao passar o mouse. Cada cena indica quem está na carteira no exemplo.

#### Cena 0 (tipo especial) — Aula de Abertura: voluntários e era

> **Professor:** "Boa noite, pessoal. Acorda aí, Rafa. Última aula do semestre, então vou contar a melhor história que eu sei. E vou precisar de **quatro voluntários**…"

1. **Escolha dos voluntários:** depois da era, a cena normal da abertura mostra 3 equipes completas, cada uma ligada a uma das opções da cena (texto, tag, Exagero e Moral): Voluntários (Dona Cida, Kenji, Lívia, Duda), Party da última vitória (ou outra equipe aleatória, enquanto o chefe final não foi vencido, DA-33) e uma equipe aleatória com peso para combos. A história cita 2 alunos da equipe. Os escolhidos vão até a lousa.
2. **Escolha da era:**

| Opção | Resultado |
|---|---|
| A) "…a nossa história começa num reino antigo chamado **Aurora**, onde um rei sem rosto roubou a memória do povo." | Cap. 1 = **Passado**. Duda ❗ ("Tem espada?"), Jonas 💪 |
| B) "…a nossa história começa numa cidade do futuro chamada **Neo-Aurora**, onde uma corporação apaga o passado de todo mundo." | Cap. 1 = **Futuro**. Kenji 💡 ("Tem robô?"), Lívia 👀 |

A abertura de capítulo **sempre** inclui, em seguida, uma cena normal (com roleta). No Cap. 1 essa cena é a escolha da equipe (acima). Nas aberturas do Cap. 2 e 3, a 1ª opção mantém a party do capítulo anterior e as outras 2 chamam uma dupla; todas têm Moral. A Moral é da party inteira e fica ativa até o fim da run; a da Aula de Abertura é a primeira. Toda abertura mostra 3 opções: se a cena não tiver histórias suficientes com Moral nova, completa com histórias de Moral já ativa (escolher uma delas não dá Moral nova). A abertura do Cap. 3 é sempre a Convergência (Cena 5, cena com era `FINAL`), que não aparece nos Cap. 1 e 2; nas narrações do meio do Cap. 3 ela não volta.

#### Cena 1 — A Ponte do Desfiladeiro (Passado)

*Na carteira: Seu Bené, Rafa, Tati, Jonas.*

> **Professor:** "O grupo chegou à ponte de cordas. Lá embaixo, o abismo. E do outro lado…"

| Opção | Dupla | Tag | Exagero | Moral | Pista | Reação |
|---|---|---|---|---|---|---|
| A) "…um exército inteiro de esqueletos! Aí **Jonas e Tati**, vocês também foram: atravessaram correndo por cima das cabeças deles, __sem pensar duas vezes__!" | Jonas + Tati | 🌀 | 2 | M03 | "sem pensar duas vezes" | Jonas 💪 "Bora!" · Rafa 😂 "Mentira!" |
| B) "…um guarda gigante, __firme__ no meio da ponte. **Seu Bené e Rafa**, vocês chegaram pra conversar com ele." | Bené + Rafa | ⚔️ | 0 | M02 | "firme" | Seu Bené 🔧 "No meu tempo era assim." |
| C) "…nada. Só neblina. **Rafa e Jonas**, vocês atravessaram com o grupo __de mãos dadas__, um passo de cada vez." | Rafa + Jonas | ❤️ | 0 | M01 | "de mãos dadas" | Dona Cida ❤️ · Rafa 😂 "De mão dada com o Jonas?!" |

#### Cena 2 — O Banquete do Rei (Passado)

*Na carteira: Seu Bené, Rafa, Tati, Jonas.*

> **Professor:** "O Rei Sem Rosto convidou o grupo para um banquete. Uma armadilha, claro. Mas eles foram, porque…"

| Opção | Dupla | Tag | Exagero | Moral | Pista | Reação |
|---|---|---|---|---|---|---|
| A) "…a __fome__ falou mais alto! **Rafa e Tati**, vocês também foram e comeram tudo, até as velas." | Rafa + Tati | 💀 | 2 | M08 | "fome" | Rafa 😂 · Tati 😱 "Que babado!" |
| B) "…**Seu Bené e Jonas** já tinham visto o veneno e __trocaram as taças__ antes do brinde." | Bené + Jonas | ⚙️ | 1 | M05 | "trocaram as taças" | Kenji 💡 · Lívia 👀 |
| C) "…**Tati e Seu Bené** queriam __descobrir o segredo__ por trás daquela máscara." | Tati + Bené | 🌀 | 1 | M07 | "descobrir o segredo" | Lívia 👀 "Eu sabia!" |

#### Cena 3 — Perseguição na Via Expressa (Futuro)

*Na carteira: Lívia, Duda, Seu Bené, Rafa.*

> **Professor:** "Neo-Aurora, ano 2426. Chovia neon. Os drones da Omnis cercaram o grupo na via expressa, e…"

| Opção | Dupla | Tag | Exagero | Moral | Pista | Reação |
|---|---|---|---|---|---|---|
| A) "…**Duda e Rafa**, vocês pularam da moto em movimento em cima do drone líder. E pularam __de novo, e de novo__." | Duda + Rafa | ⚔️ | 2 | M04 | "de novo, e de novo" | Duda ❗ · Jonas 💪 · Rafa 😂 |
| B) "…**Lívia e Duda**: ela hackeou os sensores, ele cortou os cabos. Os drones ficaram __cegos__." | Lívia + Duda | ⚙️ | 1 | M06 | "cegos" | Kenji 💡 · Lívia 👀 |
| C) "…**Seu Bené e Lívia** abriram um guarda-chuva gigante sob a chuva ácida e esperaram. Toda __tempestade__ passa." | Bené + Lívia | ❤️ | 0 | M09 | "tempestade" | Dona Cida ❤️ |

#### Cena 4 — O Mercado Noturno (Futuro)

*Na carteira: Kenji, Rafa, Seu Bené, Tati.*

> **Professor:** "No Mercado Noturno de Neo-Aurora se vende de tudo: memórias, braços, até segundos de vida. O grupo precisava de dinheiro, então…"

| Opção | Dupla | Tag | Exagero | Moral | Pista | Reação |
|---|---|---|---|---|---|---|
| A) "…**Kenji e Seu Bené**, vocês consertaram drones quebrados, __um por um__, até o sol nascer." | Kenji + Bené | ⚙️ | 0 | M11 | "um por um" | Kenji 💡 "Isso eu faço!" · Seu Bené 🔧 |
| B) "…**Rafa e Tati** armaram uma rave no telhado e cobraram entrada até da polícia. __No fim__, quem riu foram eles." | Rafa + Tati | 💀 | 2 | M10 | "no fim" | Rafa 😂 · Tati 😱 · Duda ❗ |
| C) "…**Tati e Kenji** atenderam de graça quem não podia pagar, e a vizinhança inteira ajudou, __todos juntos__." | Tati + Kenji | ❤️ | 1 | M01 | "todos juntos" | Dona Cida ❤️ |

#### Cena 5 — A Convergência (abertura do Cap. 3)

*Na carteira: Dona Cida, Lívia, Jonas, Duda.*

> **Professor:** "Último capítulo. O Apagador já engoliu metade da Crônica. Passado e futuro estão se misturando. E o fim começou…"

| Opção | Dupla | Tag | Exagero | Moral | Pista | Reação |
|---|---|---|---|---|---|---|
| A) "…com um rugido. O Apagador __gritou__ tão alto que as estrelas tremeram — e **Jonas e Duda** gritaram de volta." | Jonas + Duda | ⚔️ | 2 | M12 | "gritou" | Duda ❗ · Jonas 💪 · Rafa 😂 |
| B) "…em silêncio. **Lívia e Dona Cida** entraram __no escuro__, mas a Lívia enxergava." | Lívia + Cida | 🌀 | 1 | M06 | "no escuro" | Lívia 👀 |
| C) "…__lado a lado__. **Dona Cida e Jonas**, passado e futuro, juntos." | Cida + Jonas | ❤️ | 0 | M01 | "lado a lado" | Dona Cida ❤️ · Kenji 💡 |

> **Nota de produção:** as cenas são *templates*. O texto usa `{a}` e `{b}` para a dupla e o tratamento "vocês" (evita concordância de gênero). O `NarrationSystem` monta as 3 opções assim: (1) lista os alunos na carteira; (2) gera duplas distintas, preferindo alunos cuja tag favorita é a tag da opção; (3) descarta opções cuja Moral já esteja ativa na run e usa a variante da cena com outra Moral. Com 4 alunos na carteira há 6 duplas possíveis; cada opção usa uma diferente.

---

## 8. Progressão

### 8.1 Dentro da run

**XP compartilhado — "Nível da Lenda"** (máx. 10). Por nível: **+6% HP máx, +4% dano**, cura 15% da party.

| Nível | XP acumulado | Esperado ao fim de… |
|---|---|---|
| 2 | 30 | — |
| 3 | 70 | — |
| 4 | 120 | Cap. 1 |
| 5 | 180 | — |
| 6 | 250 | — |
| 7 | 330 | Cap. 2 |
| 8 | 420 | — |
| 9 | 520 | — |
| 10 | 630 | Cap. 3, antes do chefe, se o jogador fizer elites e eventos (sem eles, nível 9) |

XP: comum 3 · elite 15 · chefe 50 · sala limpa 5.

**Moeda da run — Notas** (trocadilho: nota de dinheiro e nota escolar): comum 1 · elite 8 · sala limpa 5 · evento 10–30. Média: ~50–90 Notas por capítulo (cresce com o orçamento de spawn).

**Curva de poder esperada** (dano efetivo relativo ao início):

| Momento | Buffs (roleta) | Morais | Nível | Poder relativo do jogador | Poder relativo do inimigo |
|---|---|---|---|---|---|
| Início | 3 | 1 | 1 | 1,0 | 1,0 |
| Fim Cap. 1 | 6–9 | 2 | 4 | 1,6 | 1,35 (chefe Cap. 2) |
| Fim Cap. 2 | 12–15 | 3–4 | 7 | 2,5 | 1,8 (Cap. 3) |
| Chefe final | 18–24 | 5–6 | 10 | 3,2 | 2,2 |

Meta de balanceamento: o jogador **sente-se mais forte** ao longo da run (curva do jogador acima da do inimigo), mas buffs do vilão em Exagero 2 podem inverter isso temporariamente.

### 8.2 Meta-progressão entre runs

**Moeda: Estrelas Douradas ⭐** (o adesivo de estrela que o professor dá).

| Fonte | ⭐ |
|---|---|
| Sala limpa | 2 |
| Elite derrotado | 5 |
| Chefe de capítulo | 15 |
| O Apagador | 40 |
| Moral descoberta pela 1ª vez (todas as runs) | 5 |
| Sinergia descoberta pela 1ª vez | Par 3 · Trio 5 · Quarteto 10 |

Run fracassada típica: 30–50 ⭐. Run vencida: 120–160 ⭐.

**Sala dos Professores (lista de desbloqueios):**

| # | Desbloqueio | Custo ⭐ | Efeito | Fase |
|---|---|---|---|---|
| U01 | **Recuperação** | 60 | Alunos que voltam para a história voltam com 75% do HP (em vez de 50%) | Entrega |
| U02 | **Quarta Opção** | 100 | O Presente mostra 4 opções narrativas | Entrega |
| U03 | Caixa de Giz Nova | 40 | Começa a run com 50 de Giz | Entrega |
| U04 | Apagador de Bolso | 50 | 1 Apagador por run | Entrega |
| U05 | Plano de Aula: Cenas do Mercado | 30 | +4 cenas narrativas no pool | Entrega |
| U06 | Plano de Aula: Cenas da Corte | 30 | +4 cenas narrativas no pool | Entrega |
| U07 | Lugar na Primeira Fileira | 70 | Escolha 1 aluno antes da run: a tag dele começa com +1 fatia na roleta | Entrega |
| U08 | Café da Sala dos Professores | 45 | +10% HP máximo para todos os heróis | Entrega |
| U09 | Cola na Borracha | 80 | Ver o efeito da Moral ao passar o mouse sobre opções já descobertas | Entrega |
| U10 | Prova Surpresa 1–5 | após 1ª vitória | Níveis de dificuldade (+20% HP/dano inimigo por nível, ponteiro vermelho +1 raridade no nível 3+) | Entrega |
| U11 | Aluno Novo (transferido) | 120 | 9º aluno com arquétipo novo | Polimento |
| U12 | Modo Seed do Dia | grátis após 1ª vitória | Seed diária compartilhável | Polimento |

**Diário de Classe** (códex): Morais, Sinergias, buffs vistos, inimigos e cenas — preenchido ao descobrir. Cada Sinergia aparece como **"????"** (só o nível: Par, Trio ou Quarteto) até ser acionada pela 1ª vez; depois mostra nome, alunos, ordem da corrente e efeito. Mostra o progresso rumo ao Final Verdadeiro.

### 8.3 Curva de dificuldade

| Cap. | Camada | Orçamento de spawn (custo) | Ondas | Chance de elite (nó Combate) | Mult. HP | Mult. dano |
|---|---|---|---|---|---|---|
| 1 | 1 | 6 | 1 | 0% | 1,00 | 1,00 |
| 1 | 2 | 8 | 2 | 0% | 1,05 | 1,00 |
| 1 | 3 | 10 | 2 | 10% | 1,10 | 1,00 |
| 1 | 4 | 11 | 2 | 15% | 1,15 | 1,00 |
| 1 | 5 | 12 | 3 | 20% | 1,20 | 1,00 |
| 2 | 1 | 11 | 2 | 10% | 1,35 | 1,20 |
| 2 | 2 | 12 | 2 | 15% | 1,42 | 1,20 |
| 2 | 3 | 14 | 3 | 20% | 1,49 | 1,20 |
| 2 | 4 | 15 | 3 | 25% | 1,56 | 1,20 |
| 2 | 5 | 16 | 3 | 30% | 1,63 | 1,20 |
| 3 | 1 | 15 | 3 | 25% | 1,80 | 1,40 |
| 3 | 2 | 16 | 3 | 30% | 1,89 | 1,40 |
| 3 | 3 | 18 | 3 | 35% | 1,98 | 1,40 |
| 3 | 4 | 19 | 3 | 40% | 2,07 | 1,40 |
| 3 | 5 | 20 | 3 | 45% | 2,16 | 1,40 |

Nós "Elite" usam orçamento + 6 com 1 elite garantido.

### 8.4 Como a geração respeita a curva

1. O **SpawnDirector** recebe `(capitulo, camada, tipoDeNo, seed)` e lê o orçamento da tabela 8.3.
2. Divide o orçamento entre as ondas (40% / 35% / 25%).
3. Compra inimigos do pool liberado para o capítulo (6.4), respeitando: no máx. 2 Suportes e 1 Enxame por onda, no máx. 1 Investida por onda no Cap. 1, sem Bombardeiros na 1ª sala de cada capítulo.
4. Aplica multiplicadores de HP/dano e os buffs inimigos ativos.
5. Os spawn points vêm do template da sala (objetos `spawn` no Tiled), escolhidos com distância mínima de 96 px do jogador.

---

## 9. Level Design e Geração Procedural

### 9.1 Abordagem escolhida

**Grafo de nós por capítulo (estilo mapa ramificado) + salas pré-montadas no Tiled com camada de colisão compartilhada e camadas de decoração por era.**

| Abordagem | Prós | Contras | Veredito para 15 dias |
|---|---|---|---|
| **Grafo de nós + salas pré-montadas** | Controle total de ritmo e legibilidade; escolha de caminho = agência; conteúdo testável sala a sala | Precisa de 12+ templates | ✅ **Escolhida** |
| BSP (dungeon contínua) | Variedade "infinita" | Salas genéricas, difícil equilibrar combate, câmera e portas | ❌ |
| WFC | Visual orgânico | Tempo de implementação e depuração alto; resultados ilegíveis para combate | ❌ |
| Salas 100% manuais em sequência fixa | Rápido | Não é roguelite | ❌ |

### 9.2 Tipos de nó/sala

| Tipo | Ícone no mapa | Conteúdo | Recompensa | Templates (entrega) |
|---|---|---|---|---|
| **Combate** | ⚔ | 1–3 ondas (Seção 8.3) | XP, Notas, Giz | 12 layouts compartilhados |
| **Elite** | 💀 | Orçamento +6, 1 elite garantido | + 1 escolha de 3 buffs (Página Arrancada grátis) | 2 |
| **Evento** | ❓ | Cena curta com 2 escolhas (troca HP por buff, aposta de Notas etc.) | Variável | 6 eventos × 2 variantes de era (texto) em 2 layouts |
| **Loja** | 🪙 | Cantina (Passado) / Máquina de Venda (Futuro) | Itens 7.5 | 1 |
| **Recreio** | ☕ | Descanso: curar 30% **ou** +1 nível de raridade num buff aleatório | Cura/upgrade | 1 |
| **Sala de Aula** | 📖 | Visita **gratuita** ao Presente (não consome Giz) | Roleta completa | 1 (é só um portal) |
| **Chefe** | 👑 | Arena dedicada | 15 ⭐ + Boletim | 1 por chefe |

### 9.3 Regras de geração do mapa

1. 5 camadas + chefe. Cada camada tem **2 ou 3 nós**; cada nó liga a 1–2 nós da camada seguinte; nenhuma aresta cruza outra.
2. Camada 1: sempre **Combate** (aquecimento).
3. Camada 3: pelo menos 1 **Loja** em algum nó (garantido).
4. Camada 4 ou 5: pelo menos 1 caminho com **Recreio** ou **Sala de Aula** antes do chefe.
5. Nunca 2 Elites seguidas no mesmo caminho; nunca o mesmo layout de combate 2× no mesmo capítulo.
6. Todo caminho tem no mínimo 3 nós de combate/elite (garante Giz e XP mínimos).
7. Seed: `mapRng = rng.stream('map:' + capitulo)`.

**Tabela de pesos por camada** (após aplicar as garantias):

| Tipo | Camada 1 | Camada 2 | Camada 3 | Camada 4 | Camada 5 |
|---|---|---|---|---|---|
| Combate | 100 | 55 | 40 | 35 | 40 |
| Elite | 0 | 10 | 20 | 15 | 25 |
| Evento | 0 | 30 | 15 | 20 | 10 |
| Loja | 0 | 5 | 25* | 5 | 0 |
| Recreio | 0 | 0 | 0 | 15 | 15 |
| Sala de Aula | 0 | 0 | 0 | 10 | 10 |

\* garantida em pelo menos 1 nó da camada 3.

### 9.4 Salas: formato e montagem

| Item | Valor |
|---|---|
| Tamanhos | Pequena 24×14 tiles · Média 30×17 (1 tela, câmera fixa) · Grande 44×26 (câmera segue o jogador, estilo Pokémon) |
| Camadas do Tiled | `chao`, `paredes` (colisão), `slots_obstaculo` (objetos), `slots_perigo` (objetos), `deco_passado`, `deco_futuro`, `spawns`, `portas` |
| Portas | 1 de entrada, 1–2 de saída (fecham durante o combate) |
| Montagem | `RoomBuilder` carrega o template, liga só a camada `deco_<era>` e resolve cada slot genérico pelo dicionário da era (9.5) |

### 9.5 Mesma estrutura, eras diferentes

A **colisão é idêntica**; o que muda é a "pele" e o comportamento dos perigos.

| Slot genérico | Passado (Medieval) | Futuro (Cyberpunk) | Regra de jogo |
|---|---|---|---|
| Obstáculo baixo (bloqueia movimento, não projéteis) | Pedras, fardos de feno | Barreiras de concreto, caixas de carga | Igual |
| Obstáculo alto (bloqueia tudo) | Pilares, árvores | Racks de servidor, pilares de neon | Igual |
| Cobertura destrutível (30 HP) | Barris (soltam Notas) | Máquinas de venda quebradas (soltam Notas) | Igual |
| Perigo periódico | Armadilha de espinhos (ativa 1 s a cada 3 s) | Piso eletrificado (ativa 1 s a cada 3 s) | Igual — 10 dano |
| Perigo exclusivo | **Fogueira** fixa (5 dano/0,5 s, ilumina) | **Laser de varredura** móvel (12 dano, gira 45°/s) | Diferente |
| Interativo | Alavanca abre passagem secreta | Terminal hackeável (easter egg *bit shift*) | Abre baú bônus |
| Iluminação | Tochas quentes (luz pontual laranja) | Letreiros neon (luz ciano/magenta) | Cosmético |

### 9.6 O Presente (sala de aula)

**Cena fixa, um único cenário**, com elementos que mudam a cada visita (barato de produzir, forte em narrativa):

| Elemento | Como muda |
|---|---|
| **Lousa** | Título do capítulo; rabiscos dos buffs e Morais conquistados (ícones de giz acumulam); a Ficha do Vilão escrita no canto |
| **Relógio de parede** (*turno*) | Marca o progresso da aula, não o nº de visitas: Cap. 1 de 19:00 a 20:10; intervalo (Boletim do Cap. 1) às 20:10; Cap. 2 de 20:30 a 21:40; Cap. 3 de 21:40 a 22:30; o sinal final (22:30) toca antes do Apagador |
| **Janela** | Pôr do sol (Cap. 1) → noite (Cap. 2) → céu "rasgado" com luz quente e fria misturadas (Cap. 3) |
| **Alunos** | Os 4 da party de pé junto à lousa; os outros 4 nas carteiras. Pose conforme Atenção (dormindo / sentado / inclinado para frente / empolgado) |
| **Objetos** | Garrafa térmica da Dona Cida, aviãozinho de papel do Rafa, celular do Kenji com tela trincada — trocam de lugar entre capítulos |
| **Eventos raros** (10% por visita) | Um aluno faz uma pergunta (1 linha de diálogo extra, +1 Atenção) |

---

## 10. História e Narrativa

### 10.1 Premissa

Escola Estadual Aurora, turno da noite, último dia de aula antes de o turno ser extinto. O Professor Teodoro Turno encontra no almoxarifado uma caixa de giz antigo com uma etiqueta: *"Para quem ainda conta histórias."* Ao escrever na lousa, ele percebe que a **Crônica de Aurora** — a lenda que ele conta todo semestre — está acontecendo de verdade, em algum lugar do tempo. E está sendo **apagada**.

### 10.2 Mistério central

> **Quem está apagando a Crônica de Aurora — e por que as cadeiras da sala ficam vazias quando a história falha?**

- O **Esquecimento** é uma força que devora histórias que ninguém mais conta. No Passado, ele tem a forma do **Rei Sem Rosto** (que rouba a memória do povo); no Futuro, da **Diretora Nula** (cuja corporação, a Omnis Arquivo, "otimiza" o passado deletando-o). No fim, aparece em forma pura: **O Apagador**.
- **Por que o professor consegue alterar a história:** o giz é feito do mesmo pó das ruínas de Aurora — a escola foi construída onde ficava o reino (e onde um dia estará Neo-Aurora). A sala de aula é o **ponto fixo** entre as duas eras: o Presente é literalmente o meio da linha do tempo. Quem narra ali, com aquele giz, escreve a Crônica.

### 10.3 Passado, Futuro e Presente

É **a mesma história contada em duas eras**: Aurora (reino) e Neo-Aurora (megacidade, ano 2426) são o mesmo lugar em tempos diferentes, e a escola fica entre os dois — o Presente é o ponto fixo da linha do tempo. Os heróis são **os próprios alunos**, colocados na história pelo professor: cada um vira um arquétipo, com figurino de cada era. Isso é declarado desde a primeira aula (não é mais segredo) — o mistério está em outro lugar.

### 10.4 Arco entre runs, twist e finais

**Twist:** a etiqueta da caixa de giz — *"Para quem ainda conta histórias"* — está escrita **na letra do próprio Teodoro**. Ele a escreveu no futuro, depois desta aula, para o professor que viria depois dele… que é ele mesmo. É um laço no tempo: o giz só funciona porque alguém continuou contando a história. ⚠️ DECISÃO ASSUMIDA (DA-30)

| Marco (gatilho) | Revelação |
|---|---|
| 1ª run (qualquer resultado) | O professor percebe que o giz é mágico. Na derrota, uma carteira fica vazia por um instante ("Fulano faltou?") e volta. |
| 1ª vitória sobre um chefe de capítulo | Seu Bené nota que a caixa de giz "é mais velha que a escola". |
| 5 Morais descobertas | Lívia compara a letra da etiqueta com a da lousa: "Professor… essa letra é sua." **(Twist)** |
| 1ª vitória sobre O Apagador | **Final A — "Fim da Aula":** o sinal toca, a turma vai embora, a lousa ainda brilha numa rachadura. "Continua na próxima aula." Libera Prova Surpresa. |
| Vitória com **as 5 Morais-chave** no Diário (uma por tag: M01, M03, M06, M10, M11) **e** Engajamento ≥ 16 na fase 4 | **Final B — "Troca de Turno" (verdadeiro):** na fase 4, o aluno com mais Atenção acumulada na run pega o giz e narra; o professor entra na luta como **O Cronista**. Epílogo: a turma faz um abaixo-assinado, o turno da noite continua, e Teodoro escreve a etiqueta da caixa de giz — fechando o laço. |
| Pós-jam | **Final secreto — "Página em Branco":** vencer sem nenhuma Moral. |

O verdadeiro *shift* final é de **narrador**: a história passa a ser contada por quem a ouviu.

### 10.5 Tom e estilo de escrita

- **Tom:** comédia leve de sala de aula + épico sincero na aventura + uma ponta de emoção no final. Meta-narrativa sem cinismo.
- **Professor:** fala como professor brasileiro querido: informal, ditados, exageros, pausas dramáticas ("E aí… adivinha?"). Frases ≤ 90 caracteres por linha de caixa de texto.
- **Alunos:** interjeições curtas (≤ 40 caracteres), gírias leves, sem palavrão.
- **Opções narrativas:** sempre completam a frase do professor; 1 expressão-pista sublinhada; ≤ 140 caracteres.
- **Proibido:** paredes de texto, exposição sem piada, referências que exijam conhecer outros jogos.
- **Chamada pelo nome:** as opções usam `{a}` e `{b}` (a dupla que entra) e o tratamento "vocês", que evita concordância de gênero ("{a} e {b}, vocês também foram…"). Cada aluno tem um campo `artigo` (o/a) para os casos inevitáveis.

### 10.6 Lista de textos e volume

| Texto | Quantidade | Palavras (estim.) | Fase |
|---|---|---|---|
| Cenas narrativas (abertura + 3 opções) | 24 (12 por era) + 3 de abertura de capítulo + 1 de era | ~4.000 | MVP: 6 cenas; Entrega: 20; Polimento: 28 |
| Variantes de opção (encaixe de duplas) | ~2 por opção | ~2.500 | Entrega |
| Reações dos alunos | 8 alunos × 2 (positiva/negativa) × 3 variações + 8 de exagero = 56 linhas | ~450 | MVP: 24 |
| Chamadas para a história / volta à carteira | 8 alunos × (3 + 2) = 40 linhas | ~400 | MVP: 6 alunos × 2 |
| Morais (nome + texto de revelação) | 12 | ~250 | MVP: 6 |
| Buffs (nome + descrição) | 25 + 10 inimigos | ~600 | MVP: 15 + 6 |
| Eventos de sala | 6 × 2 variantes | ~1.500 | Entrega |
| Falas de chefe (intro + 3 fases + derrota) | 3 chefes × 5 | ~300 | MVP: 1 chefe |
| Boletim (frases de fim de capítulo) | 15 | ~300 | Entrega |
| Finais A e B + epílogo | 2 | ~800 | A: Entrega; B: Desejável |
| Tutorial / dicas de carregamento | 20 + 30 | ~700 | MVP: tutorial |
| UI (menus, opções, acessibilidade) | ~120 strings | ~600 | MVP |
| **Total** | | **~12.000 palavras** (MVP ≈ 3.300) | |

Todo texto vive em `data/loc/pt-BR.json` (permite tradução para inglês pós-jam).

---

## 11. Direção de Arte e Lista de Assets

### 11.1 Estilo

- **Pixel art top-down 3/4** (perspectiva de RPG 2D clássico), contorno escuro de 1 px, sombreamento com 2–3 tons por material.
- **Resolução base 480×270**, tiles **16×16**, escala inteira (×2, ×4), `pixelArt: true` e `roundPixels`.
- **Decisão de tela (spike A-01, `docs/WORKFLOW_EQUIPE.md`):** as coordenadas do jogo continuam 480×270, mas o canvas é desenhado na resolução real da tela e as câmeras dão zoom (`src/ui/display.ts`). Textos e formas ficam nítidos; a pixel art segue com pixels duros. No menu **Opções → Vídeo**: *Modo de tela* (Preencher / Escala inteira), *Resolução* (Alta nativa / Média / Retro 480×270), tela cheia e FPS. Padrão: Preencher + Alta.
- **Personagens:** heróis 16×24 em quadro 32×32 (espaço para arma); inimigos 16×16 / 24×24; elites 32×32; chefes 64×64; Apagador 96×96.
- **Linguagem do *shift*:** o Presente é desenhado com **traço de giz** (linhas brancas irregulares) — tudo que "vem da história" (texto, roleta, ícones de buff, transições) usa esse traço, mesmo dentro das eras.

### 11.2 Paleta e *color shift*

| Contexto | Regra de matiz | Cores-chave (hex) |
|---|---|---|
| **Passado — Medieval** ("red shift") | Matizes 0°–50° dominantes; verdes terrosos de apoio | `#2B1D14` contorno · `#5C3A21` · `#8C5A2B` · `#C98B3A` · `#F2C46D` · `#7A2E2E` · `#B84A3A` · `#3E5E2B` · `#6E8B3D` · `#E8DCC0` |
| **Futuro — Cyberpunk** ("blue shift") | Matizes 180°–310° dominantes; neon como acento | `#0B0B1A` contorno · `#1C1A3A` · `#2E2A6B` · `#142E4A` · `#3FE0FF` · `#FF3FD2` · `#7A5CFF` · `#00FF9C` · `#E6F0FF` · `#FF6B3F` |
| **Presente — Sala de aula** (neutro/giz) | Saturação < 25%, exceto cores de tag a giz | `#2F4A3A` lousa · `#F2F2E8` giz · `#8A6A4A` madeira · `#CFC6B0` parede · `#7E7A70` piso · `#EAF4E8` luz fluorescente |

⚠️ DECISÃO ASSUMIDA (DA-20): o **Cyberpunk é produzido como repasse da base Medieval** (mesmas silhuetas e animações, recolor via paleta + 1–2 overlays por sprite: visor, linhas de neon, implantes). Economiza ~60% do tempo do segundo mundo e reforça "o mesmo arquétipo em outra era".

### 11.3 Ferramentas e convenções

Aseprite (sprites e tags de animação) → export de spritesheet + JSON → empacotamento em atlas (free-tex-packer) → Phaser `load.atlas`. Mapas no **Tiled** (`.tmj`). Nomes: `aluno_cida_passado_walk_down_0`. Pipeline alternativo 3D → pixel com Blender e lista completa de ferramentas: Seção 11.10. Atlas máx. 2048×2048.

**Animações-padrão de herói (por versão de era):** idle 2f × 3 direções · andar 4f × 3 · atacar 3f × 3 · habilidade 3f · troca (entrada) 2f · morte 3f = **35 quadros**. Direção "lado" espelhada. Dano = tint branco via código (0 quadros).

### 11.4 Alunos-heróis, professor e sala

Cada aluno tem **3 figurinos**: civil (sala), Passado e Futuro. Os figurinos de era são sprites de combate; o civil é usado na sala de aula e nos retratos.

| ID | Nome | Tipo | Mundo | Dimensões | Nº de frames/animações | Prioridade |
|---|---|---|---|---|---|---|
| CH01 | Dona Cida — Dama Cida / CDA-1 Muralha | Sprite de herói | P / F | 32×32 (corpo 16×24) | 35 / 7 anims, por era | MVP |
| CH02 | Kenji — Flecha-Certa / Kenji.exe | Sprite de herói | P / F | 32×32 | 35 / 7, por era | MVP |
| CH03 | Lívia — das Runas / L1V14 | Sprite de herói | P / F | 32×32 | 35 / 7, por era | MVP |
| CH04 | Duda — Mão-Leve / Duda//Ghost | Sprite de herói | P / F | 32×32 | 35 / 7, por era | MVP |
| CH05 | Seu Bené — Frei Benedito / Dr. Bené | Sprite de herói | P / F | 32×32 | 35 / 7, por era | MVP |
| CH06 | Rafa — o Menestrel / DJ R4FA | Sprite de herói | P / F | 32×32 | 35 / 7, por era | MVP |
| CH07 | Tati — a Boticária / T4T1 | Sprite de herói | P / F | 32×32 | 35 / 7, por era | Desejável |
| CH08 | Jonas — Irmão Jonas / J0NAS | Sprite de herói | P / F | 32×32 | 35 / 7, por era | Desejável |
| CH09 | Retratos dos alunos (civil + 2 eras) | Retrato UI | Todos | 48×48 | 8 × 3 = 24 imagens | MVP (6 × 2) / Desejável (resto) |
| CH10 | Alunos na sala (figurino civil) | Sprites | Presente | 32×32 | por aluno: 4 poses de Atenção + de pé na lousa 2f + levantar/sentar 3f + reação 1 = 10 (80 no total) | MVP (6 alunos) |
| CH11 | Professor Turno (cena) | Sprite | Presente | 32×48 | idle 2f, gesticular 3f, escrever na lousa 4f, virar 2f = 11 | MVP |
| CH12 | Professor Turno (retrato) | Retrato UI | Presente | 64×64 | 4 expressões | Desejável |
| CH13 | O Cronista (professor-herói do Final B) | Sprite de herói | Todos | 32×32 | 35 / 7 | Polimento |
| CH14 | Bolhas de reação (❤️ 💡 👀 ❗ 🔧 😂 😱 💪 💤) | Ícones | Presente | 16×16 | 9 × 2f | MVP |

### 11.5 Inimigos e chefes

| ID | Nome | Tipo | Mundo | Dimensões | Nº de frames/animações | Prioridade |
|---|---|---|---|---|---|---|
| EN01 | Esqueleto Recruta / Androide de Patrulha | Inimigo E01 | P / F | 16×16 | 10 / 4 anims (idle 2, andar 4, atacar 3, telégrafo 1) cada | MVP |
| EN02 | Goblin Besteiro / Drone Vigia | Inimigo E02 | P / F | 16×16 | 10 / 4 cada | MVP |
| EN03 | Javali Corrompido / Motoqueiro Neon | Inimigo E03 | P / F | 24×24 | 12 / 5 (+ atordoado 2) cada | MVP |
| EN04 | Ratazana / Nanobot | Inimigo E04 | P / F | 8×8 | 4 / 2 cada | Desejável |
| EN05 | Monge Encapuzado / Hacker de Gangue | Inimigo E05 | P / F | 16×24 | 10 / 4 cada | Desejável |
| EN06 | Alquimista Louco / Drone Kamikaze | Inimigo E06 | P / F | 16×16 | 8 / 3 cada | Desejável |
| EN07 | Cavaleiro Negro / Mecha Executor | Elite EL1 | P / F | 32×32 | 16 / 5 cada | MVP (1 era) / Desejável |
| EN08 | Lobisomem / Polímero T-Líquido | Elite EL2 | P / F | 32×32 | 20 / 2 formas × 4 anims + morph 4f | Desejável |
| BO01 | O Rei Sem Rosto | Chefe | Passado | 64×64 | ~36 (idle 4, andar 4, golpe 6, trono 4, espectro 12, morte 6) | MVP |
| BO02 | A Diretora Nula | Chefe | Futuro | 64×64 | ~34 (3 marchas: idle/ataque por marcha, superaquecer 4, morte 6) | Desejável |
| BO03 | O Apagador | Chefe final | Todos | 96×96 | ~30 (idle 4, varrida 6, invocar 4, vulnerável 4, fase lousa 6, morte 6) | Desejável |
| BO04 | Borrões | Inimigo de invocação | Todos | 16×16 | 6 (reaproveita silhueta E01 em giz) | Desejável |
| BO05 | Estandartes / Lasers / Trono | Props de chefe | P / F | 16×32 – 32×32 | 2–4 cada | MVP (Rei) |

### 11.6 Tilesets e props

| ID | Nome | Tipo | Mundo | Dimensões | Nº de frames/animações | Prioridade |
|---|---|---|---|---|---|---|
| TS01 | Terreno Medieval (pedra, grama, terra, masmorra) | Tileset | Passado | 16×16 · ~48 tiles | estático | MVP |
| TS02 | Paredes Medieval (autotile simplificado 16 peças × 2 estilos) | Tileset | Passado | 16×16 · 32 tiles | estático | MVP |
| TS03 | Terreno Cyberpunk (asfalto, metal, grade, piso molhado) | Tileset | Futuro | 16×16 · ~48 tiles | 4 tiles animados (poça neon 3f) | MVP |
| TS04 | Paredes Cyberpunk | Tileset | Futuro | 16×16 · 32 tiles | estático | MVP |
| PR01 | Props Medieval (pedras, feno, pilar, árvore, barril, tocha, estandarte, baú, alavanca, cantina) | Props | Passado | 16×16 – 32×48 | tocha 4f, baú 3f, barril quebrando 3f | MVP (8) / Desejável (6) |
| PR02 | Props Cyberpunk (barreira, caixa de carga, rack, pilar neon, máquina de venda, letreiro, terminal, baú-cofre) | Props | Futuro | 16×16 – 32×48 | letreiro 4f, terminal 2f, cofre 3f | MVP (8) / Desejável (6) |
| PR03 | Perigos (espinhos / piso elétrico; fogueira / laser) | Props animados | P / F | 16×16 / 16×48 | 4f cada | MVP (periódicos) / Desejável (exclusivos) |
| PR04 | Portas de sala (aberta/fechando/fechada) | Props | P / F | 32×32 | 4f cada | MVP |
| CL01 | Sala de aula — fundo (lousa, parede, janela, piso, carteiras) | Cenário pintado | Presente | 480×270 | 1 + 3 variações de janela | MVP |
| CL02 | Relógio, lousa (camada de giz), objetos dos alunos | Props | Presente | 16×16 – 64×32 | ponteiros por código | MVP |
| MP01 | Mapa do capítulo (pergaminho / holograma) + ícones de nó (7 tipos) | UI de mapa | P / F | 480×270 + 16×16 | ícone ativo 2f | MVP |

### 11.7 UI / HUD

| ID | Nome | Tipo | Mundo | Dimensões | Nº de frames/animações | Prioridade |
|---|---|---|---|---|---|---|
| UI01 | Medidor de Giz (barra em forma de giz, rachaduras, cheio brilhando) | HUD | Ação | 96×16 | cheio pulsando 4f | MVP |
| UI02 | Indicador de linha temporal (ícone de relógio + era: escudo/chip) | HUD | Ação | 24×24 | 2 eras + bloqueado | MVP |
| UI03 | Retratos da party + molduras (ativo/espera/caído/CD) | HUD | Ação | 32×32 | 4 estados | MVP |
| UI04 | Barra de vida do herói + escudo | HUD | Ação | 64×6 | — | MVP |
| UI05 | Barra de chefe com marcadores de fase | HUD | Ação | 240×10 | — | MVP |
| UI06 | Ficha do Vilão (painel + 10 ícones de buff inimigo) | HUD | Ação | 64×24 + 12×12 | — | MVP |
| UI07 | Roleta de giz (roda 12 fatias, 4 ponteiros, centro) | Presente | Presente | 160×160 | brilho por raridade 4f | MVP |
| UI08 | Cartas de buff (4 molduras de raridade + verso) | Presente | Presente | 64×88 | virar 4f | MVP |
| UI09 | Ícones de tag (5) + ícones de buff (25) + Morais (5 categorias) | Ícones | Todos | 16×16 | — | MVP (tags + 15 buffs) |
| UI10 | Caixa de diálogo / opções narrativas a giz | Presente | Presente | 440×80 | sublinhado animado 3f | MVP |
| UI11 | Keycaps desenhados (LShift, RShift, E, T, WASD, mouse) | Tutorial | Todos | 32×16 / 48×16 | pressionado 2f | MVP |
| UI12 | Menus (título, pausa, opções, rebind, resultado, Sala dos Professores, Diário) | Telas | Todos | 480×270 | botões 3 estados | MVP (título/pausa/resultado) |
| UI13 | Fonte pixel (licença OFL) | Fonte | Todos | 8 px e 16 px | — | MVP |
| UI14 | Logotipo "SHIFT: Turno da Noite" | Marca | — | 240×80 | brilho 4f | Desejável |

### 11.8 VFX

| ID | Nome | Tipo | Mundo | Dimensões | Nº de frames/animações | Prioridade |
|---|---|---|---|---|---|---|
| FX01 | Transição de tempo (dessaturação, aberração cromática, hue-shift) | Shader (código) | Todos | tela | 600/700 ms | MVP (versão simples) |
| FX02 | Cena congelada em traço de giz na lousa | Shader (detecção de borda) | Presente | 480×270 | — | Polimento |
| FX03 | Poof de giz (troca de personagem) | Sprite | Todos | 32×32 | 8f | MVP |
| FX04 | Anel dourado de Troca Perfeita | Sprite | Todos | 48×48 | 6f | Desejável |
| FX05 | Faíscas de impacto (Passado: lascas; Futuro: glitch) | Sprite | P / F | 16×16 | 4f cada | MVP |
| FX06 | Rastro de golpe (smear) | Sprite | Todos | 32×32 | 3f × 3 direções | MVP |
| FX07 | Projéteis (flecha/raio; orbe rúnico/orbe de dados; onda sonora) | Sprite | P / F | 8×8 – 16×16 | 2f cada × 6 | MVP |
| FX08 | Explosão | Sprite | P / F | 32×32 | 6f cada | MVP |
| FX09 | Cura, escudo, congelado, lento, sangramento | Sprite/partícula | Todos | 16×16 – 32×32 | 4f cada | Desejável |
| FX10 | Aura de buff inimigo (contorno na cor/forma da tag) | Shader de contorno | Todos | — | — | MVP |
| FX11 | Telégrafos (linha, círculo, cone, seta) | Gráficos por código | Todos | — | — | MVP |
| FX12 | Escrita a giz em tempo real (texto revelado com partículas de pó) | Código + partícula | Presente | — | — | MVP |
| FX13 | Confete de giz (Moral M10, vitória) | Partícula | Todos | 4×4 | — | Polimento |
| FX14 | Revelação de Moral (balão de giz) | Sprite + texto | Todos | 160×32 | 5f | MVP |

### 11.9 Totais e estimativa de horas

Premissas (feito à mão): quadro de animação 16×24 ≈ 12 min; pose-chave ≈ 45 min; repasse Cyberpunk ≈ 35% do tempo da base; ícone 16×16 ≈ 20 min. Premissas (pipeline Blender, 11.10): montagem do pipeline ≈ 14 h; por aluno ≈ 9 h (modelo, 3 figurinos, animações próprias do arquétipo, limpeza dos sprites).

| Categoria | Itens | Quadros/peças (aprox.) | Horas — MVP | Horas — Entrega (à mão) | Horas — Entrega (com Blender) |
|---|---|---|---|---|---|
| Alunos-heróis (sprites + retratos) | 16 versões + 24 retratos | 560 quadros + 24 | 78 h | 104 h | 94 h |
| Professor e alunos na sala | 1 + 8 + bolhas | ~100 | 18 h | 26 h | 12 h (poses saem do mesmo modelo) |
| Inimigos e elites | 16 versões | ~170 | 18 h | 36 h | 30 h |
| Chefes e props de chefe | 3 + 4 | ~110 | 15 h | 48 h | 32 h |
| Tilesets, props, sala, mapa | 4 tilesets + ~30 props + cenário | ~200 tiles + 30 props | 34 h | 50 h | 46 h |
| UI/HUD e ícones | ~60 peças | — | 20 h | 32 h | 32 h |
| VFX (sprites + shaders) | 14 | ~90 quadros + 4 shaders | 10 h + 8 h código | 18 h + 14 h código | 18 h + 14 h código |
| **Total de arte** | | | **≈ 193 h** | **≈ 314 h** | **≈ 264 h** |

**Capacidade de arte disponível** (≈ 11 dias úteis × 7 h por pessoa):

| Pessoas em arte | Horas | O que cabe |
|---|---|---|
| 1 | ≈ 77 h | Só com tilesets CC0, turma de 6, 1 chefe. Não recomendado. |
| 2 | ≈ 154 h | MVP de arte com Blender **e** tilesets CC0; Tati, Jonas e Diretora entram como corte (16.5) |
| 3 | ≈ 231 h | Entrega quase completa com Blender; polimento parcial |

> **Leitura honesta:** a turma de 8 (confirmada) aumentou o volume de arte de personagens em ~45%. O pipeline do Blender **não** torna cada personagem muito mais barato; o ganho real está em: (a) os 3 figurinos e as poses da sala saem do **mesmo modelo**; (b) mudar uma animação atualiza os 8 alunos; (c) chefes grandes (64–96 px) ficam bem mais rápidos; (d) 8 direções saem de graça. Para fechar a entrega com 2 artistas: Blender + tilesets CC0 (⚠️ DECISÃO ASSUMIDA (DA-24) — confirmar regras da jam) + cortes da Seção 16.5.

### 11.10 Ferramentas recomendadas e pipeline 3D → pixel (Blender)

**Ferramentas**

| Área | Ferramenta | Uso no projeto | Custo / licença | Prioridade |
|---|---|---|---|---|
| Personagens 3D → pixel | **Blender 4.x** | Modelos low-poly dos 8 alunos, chefes e props; render em sprite sheets | Grátis (GPL; o que você cria é seu) | Recomendado (decidir no spike do D1–D2) |
| Rig e animação base | Rigify (dentro do Blender) ou Mixamo | Um esqueleto único para os 8 alunos; animações-base (andar, idle) | Rigify grátis; Mixamo grátis com conta Adobe — conferir termos e regras da jam | Desejável |
| Pixel art e limpeza | **Aseprite** | Limpeza dos renders, ícones, tiles, VFX, export de spritesheet | Pago (~US$ 20) ou compilado do código-fonte | MVP |
| Automação do Aseprite | **MCP `diivi/aseprite-mcp`** (https://github.com/diivi/aseprite-mcp) | Claude Code controla o Aseprite por scripts Lua: redução de cor para a paleta da era, recolor do Cyberpunk (DA-20), tags de animação, export de spritesheet + JSON | Grátis (código aberto); exige Aseprite instalado e `ASEPRITE_PATH` configurado | Desejável (validar no spike do D1–D2) |
| Pixel art (alternativa grátis) | Pixelorama / LibreSprite | O mesmo, sem custo | Grátis | Alternativa |
| Pintura | Krita | Fundo da sala de aula (paintover do render), retratos, capa do itch.io | Grátis | Desejável |
| Mapas | **Tiled** | Templates de sala (suporte nativo no Phaser) | Grátis | MVP |
| Mapas (alternativa) | LDtk | Editor com auto-layers, bom para salas de roguelite; exige loader próprio no Phaser | Grátis | Opcional |
| Atlas | free-tex-packer (ou TexturePacker) | Empacotar sprites em atlas | Grátis / pago | MVP |
| UI e wireframes | Figma | Mockups da HUD, roleta, cartas, telas de menu | Plano grátis | Desejável |
| Música | Reaper ou LMMS + Surge XT | Composição dos 3 arranjos (Surge XT para o synthwave) | Reaper: avaliação de 60 dias; LMMS e Surge XT grátis | MVP |
| Música (rascunho rápido) | BeepBox / Bosca Ceoil | Esboçar o tema antes dos arranjos | Grátis | Opcional |
| Instrumentos | Bibliotecas de samples gratuitas (alaúde, flauta, piano) | Arranjos Medieval e Presente | Conferir licença de cada biblioteca | Desejável |
| SFX | ZzFX / jsfxr / ChipTone + Audacity | Síntese (60% dos SFX) e gravação/edição (giz, vozes) | Grátis | MVP |
| Código | VS Code, Git + GitHub (Actions, Projects), Vite, Vitest | Desenvolvimento, CI e build diária | Grátis | MVP |
| Playtest | OBS Studio + formulário (ex.: Google Forms) | Gravar sessões e coletar respostas | Grátis | Desejável |
| IA generativa | Geradores de música, imagem ou texto | **Só se as regras da jam permitirem** — e declarado na página do jogo | Varia | Decidir no D1 |

**Pipeline 3D → pixel no Blender** ⚠️ DECISÃO ASSUMIDA (DA-27): adotar só se o spike do D1–D2 passar.

1. **Modelagem low-poly** (~1,5–3 mil triângulos) com proporção "chibi" (cabeça grande): lê melhor em 32 px.
2. **Um rig compartilhado** para os 8 alunos (mesma escala e esqueleto) → as mesmas *actions* (idle, andar, dano, morte, entrada) servem para todos; só ataque e habilidade são por arquétipo.
3. **Figurinos como coleções** `civil`, `passado`, `futuro`: o *shift* de era é ligar/desligar coleções e trocar a paleta do material.
4. **Material toon:** *Shader to RGB* → *Color Ramp* constante com 3 tons da paleta da era; cores lisas por material (sem texturas detalhadas).
5. **Contorno de 1 px:** Freestyle ou casco invertido; luz direcional fixa vindo do alto à esquerda.
6. **Câmera ortográfica fixa**, elevação ~30–35° (3/4 top-down), idêntica para todos os assets; render **direto na resolução final** (ex.: 32×32 por quadro) com filtro de pixel 0 px, para pixels duros.
7. **Animação em passos** (8–12 fps, interpolação *Constant*), como pixel art feita à mão.
8. **Script Python (bpy)** que percorre aluno × figurino × ação × direção (4 ou 8) × quadro e exporta PNGs → spritesheet via Aseprite CLI (`--sheet`) ou free-tex-packer. Com o Claude Code e o MCP do Blender conectados, o assistente pode escrever e rodar esse script direto no Blender do time. Na etapa seguinte, o MCP do Aseprite (`diivi/aseprite-mcp`) faz a limpeza, a paleta e o export.
9. **Redução de cor** para a paleta da era (Aseprite: modo indexado) e **limpeza manual** de 1–2 quadros-chave por animação (olhos, mãos, armas).

**Spike (D1–D2), critério de aprovação:** 1 aluno, 2 figurinos, andar + atacar em 4 direções, rodando no jogo **ao lado de um sprite feito à mão**. O time aprova se (a) o visual for coerente com o tile art, (b) o 2º figurino levar < 2 h e (c) a sprite sheet sair do script sem retrabalho manual pesado. Se reprovar: pixel art à mão (números da coluna "à mão" acima) e Blender só para os chefes e para o fundo da sala.

**Resultado do spike (B-02, 2026-11-25): aprovado** (confirmação C-05). Feito com o Kenji, nas duas eras, e comparado no jogo com a versão desenhada à mão:

- **(a) Visual:** o render do Blender ficou mais coerente e com mais volume que a versão à mão, e foi o escolhido.
- **(b) Segundo figurino:** o Kenji.exe (Futuro) saiu do mesmo modelo e das mesmas animações, só com troca de materiais para a paleta do Futuro e detalhes desenhados por cima (DA-20), bem abaixo de 2 h.
- **(c) Script:** as 20 animações de cada era saem do script direto para o atlas, sem retrabalho manual nos quadros.
- **Direções:** os heróis ficam em 3 direções (baixo, cima e lado espelhado). As 4 direções não foram testadas; como cada vista é só uma câmera no script, passar para 4 depois custa apenas o render.

Ajustes em relação ao plano acima, já aplicados no pipeline (`art/tools/blender/`):

- Sprites dos alunos em 64×64 (densidade 2×, guia em `docs/docCharArt/GUIA_PERSONAGENS_COMBATE.md`), não 32×32.
- Câmera ortográfica frontal (sem elevação de 30–35°), igual à vista dos sprites feitos à mão.
- Esqueleto por pivôs (objetos vazios), sem Rigify; as poses saem de tabelas no script.
- Contorno de 1 px, redução para a paleta e detalhes pequenos (rosto, botões, visor) feitos em Python depois do render, não com Freestyle.
- O Aseprite entra no fim, pela linha de comando, para montar o `.aseprite` com as camadas e exportar o atlas.

**Outros usos do Blender:** fundo da sala de aula (modelar a sala, renderizar a 480×270 e fazer paintover no Krita: perspectiva consistente e variações de janela/luz de graça); props com versão das duas eras (troca de material); chefes de 64–96 px.

---

## 12. Música

### 12.1 Direção por contexto

| Contexto | Direção | Instrumentação |
|---|---|---|
| **Presente** | Aconchegante, nostálgico, levemente cômico; "aula boa à noite" | Piano de armário levemente desafinado, assobio, pizzicato de cordas, escovinha na caixa, ruído sutil de ventilador de teto |
| **Passado (Medieval)** | Aventura épica de taverna; dança rápida | Alaúde, flauta doce, viela de roda, tambor de moldura, coro "ahh" curto |
| **Futuro (Cyberpunk)** | Synthwave noturno, pulsante | Arpejador, baixo saw, pad analógico, bateria eletrônica, guitarra com chorus |
| **Chefe** | Mesmo motivo, agressivo, mais rápido | Por era (orquestral-medieval / synth agressivo) |
| **Menu** | Tema no piano solo, rubato, convidativo | Piano + chiado de giz |
| **Vitória** | Sinal da escola vira fanfarra do tema em maior | Todos os arranjos juntos |
| **Derrota** | Tema em menor, piano desacelerando (*pitch shift* descendente) | Piano solo |

### 12.2 Sistema adaptativo de "shift"

**O mesmo tema — "A Crônica de Aurora" — em 3 arranjos sincronizados.** ⚠️ DECISÃO ASSUMIDA (DA-21).

| Parâmetro | Valor |
|---|---|
| BPM | **100** (1 tempo = 0,6 s; 1 compasso 4/4 = 2,4 s) |
| Tonalidade | **Ré dórico** (Ré menor com Si natural): soa modal/medieval no alaúde e "synthwave melancólico" no sintetizador |
| Forma | 16 compassos (A 8 + B 8) = **38,4 s** de loop; todos os stems com **exatamente 1.693.440 amostras** a 44,1 kHz |
| Ponto de sincronização | Compasso 1, tempo 1 de cada ciclo; os 3 arranjos começam no **mesmo `AudioContext.currentTime`** e tocam sempre juntos, com ganho 0 nos inativos |
| Troca no Left Shift | Crossfade de ganho de **250 ms** (sem quantização: como harmonia e posição coincidem, a troca é instantânea e musical) |
| Camadas verticais | Cada era tem um stem de **percussão de combate** (mesmo comprimento) que entra em 500 ms quando a sala ativa e sai 2 s após limpar |
| Chefes | Tema de chefe a **128 BPM**, Ré menor, 16 compassos = 30 s de loop, com intro de 4 compassos (7,5 s). O Apagador tem **3 arranjos sincronizados** (Passado / Futuro / Lousa) para as trocas forçadas de fase |
| Composição | Um único MIDI-mestre do tema; cada arranjo é orquestrado a partir dele (garante encaixe harmônico) |

### 12.3 Lista de faixas

| ID | Faixa | Contexto | BPM / Tom | Duração | Loop points | Prioridade |
|---|---|---|---|---|---|---|
| M01 | A Crônica — Presente | Sala de aula | 100 / Ré dórico | 38,4 s | 0,000 → 38,400 s | MVP |
| M02 | A Crônica — Passado | Exploração Medieval | 100 / Ré dórico | 38,4 s | 0,000 → 38,400 s | MVP |
| M03 | A Crônica — Futuro | Exploração Cyberpunk | 100 / Ré dórico | 38,4 s | 0,000 → 38,400 s | MVP |
| M04 | Camada de Combate — Passado | Combate | 100 | 38,4 s | 0,000 → 38,400 s | Desejável |
| M05 | Camada de Combate — Futuro | Combate | 100 | 38,4 s | 0,000 → 38,400 s | Desejável |
| M06 | Chefe — O Rei Sem Rosto | Chefe Passado | 128 / Ré menor | 7,5 s intro + 30 s | 7,500 → 37,500 s | MVP (usado nos 2 chefes no MVP) |
| M07 | Chefe — A Diretora Nula | Chefe Futuro | 128 / Ré menor | 7,5 s + 30 s | 7,500 → 37,500 s | Desejável |
| M08 | O Apagador — Passado | Final F1 | 128 / Ré menor | 30 s | 0,000 → 30,000 s | Polimento |
| M09 | O Apagador — Futuro | Final F2 | 128 / Ré menor | 30 s | 0,000 → 30,000 s | Polimento |
| M10 | O Apagador — A Lousa | Final F3–F4 | 128 / Ré menor | 30 s | 0,000 → 30,000 s | Polimento |
| M11 | Menu — Crônica ao piano | Menu | ~80 rubato / Ré dórico | 60 s | 4,000 → 60,000 s | Desejável |
| M12 | Jingle de Vitória | Fim de run | — | 6 s | sem loop | MVP |
| M13 | Jingle de Derrota | Fim de run | — | 5 s | sem loop | MVP |
| M14 | Jingle de Fim de Capítulo (sinal + acorde) | Boletim | — | 4 s | sem loop | Desejável |
| M15 | Troca de Turno | Final verdadeiro | 100 / Ré maior | 120 s | sem loop | Polimento |

Formato: **OGG Vorbis** (qualidade 5, ~128 kbps), decodificado para `AudioBuffer` (loop sample-accurate). Não usar MP3 para loops (padding do encoder quebra a sincronia).

---

## 13. Efeitos Sonoros

Legenda **Fonte:** **S** = sintetizável via Web Audio / jsfxr / ZzFX · **G** = gravação própria · **B** = biblioteca com licença CC0/CC-BY.

| ID | Evento | Mundo | Descrição do som | Variações | Prioridade | Fonte |
|---|---|---|---|---|---|---|
| SFX01 | Left Shift — saída | Ação → Presente | "Fita parando": pitch cai 1 oitava em 300 ms + whoosh reverso | 1 | MVP | S |
| SFX02 | Left Shift — retorno | Presente → Ação | Assobio ascendente + "rasgo" de papel | 2 | MVP | S + G |
| SFX03 | Left Shift negado | Ação | Giz quebrando curto, abafado | 2 | MVP | G |
| SFX04 | Giz cheio | Ação | Brilho "tlin" + giz raspando | 1 | MVP | S |
| SFX05 | Giz esfarelando (desperdício) | Ação | Pó caindo | 1 | Polimento | G |
| SFX06 | Right Shift — troca | Ação | Whoosh curto | 3 | MVP | S |
| SFX07 | Acorde assinatura de aluno-herói (×8) | Ação | Acorde de 2 notas no timbre da era (alaúde / synth) | 8 × 2 eras | Desejável | S |
| SFX08 | Troca Perfeita | Ação | Sino "ding" agudo | 2 | Desejável | S |
| SFX09 | Troca negada | Ação | "Tuc" grave | 1 | MVP | S |
| SFX10 | Roleta — girando | Presente | Catraca de madeira acelerando (cliques por fatia) | 1 (pitch por velocidade) | MVP | S |
| SFX11 | Roleta — freio | Presente | Catraca desacelerando + rangido | 1 | MVP | S |
| SFX12 | Roleta — parou (Comum/Raro/Épico/Lendário) | Presente | Escala crescente de brilho: 1/2/3/4 notas | 4 | MVP | S |
| SFX13 | Ponteiro vermelho parou | Presente | Acorde dissonante grave + "Xiii" da turma | 1 | MVP | S + G |
| SFX14 | Carta virando | Presente | Papel virando | 3 | MVP | G |
| SFX15 | Escolha narrativa (hover/seleção) | Presente | Giz tocando a lousa (hover) / sublinhado rápido (seleção) | 3 + 2 | MVP | G |
| SFX16 | Escrita a giz contínua | Presente | Loop de giz riscando, sincronizado com o texto | 3 loops | MVP | G |
| SFX17 | Apagador | Presente | Feltro esfregando a lousa | 2 | Desejável | G |
| SFX18 | Reação dos alunos (×8 + turma) | Presente | Vozes em "gromelô" (fala inventada) gravadas pelo time: "Aí sim!", "Ahhh!", "Uuuh", risada, ronco | 3 por aluno + 3 turma | MVP (turma) / Desejável (por aluno) | G |
| SFX19 | Sinal da escola | Presente | Campainha elétrica escolar | 2 (curto/longo) | MVP | B |
| SFX20 | Relógio avançando | Presente | Tique-taque acelerado 0,5 s | 1 | Polimento | S |
| SFX21 | Revelação de Moral | Todos | "Ahhh!" da turma + acorde maior de piano | 1 | MVP | G + S |
| SFX22 | Ataque corpo a corpo | Passado | Lâmina cortando ar | 3 | MVP | B |
| SFX23 | Ataque corpo a corpo | Futuro | Lâmina térmica (zumbido + corte) | 3 | MVP | S |
| SFX24 | Projétil disparado | Passado / Futuro | Corda de arco / disparo laser | 3 cada | MVP | B / S |
| SFX25 | Impacto em inimigo | Passado / Futuro | Pancada seca / estalo digital | 4 cada | MVP | B / S |
| SFX26 | Crítico | Todos | Impacto + "ting" metálico | 2 | MVP | S |
| SFX27 | Dano no herói | Todos | Grunhido curto (gromelô) + pancada | 3 por herói (genérico no MVP) | MVP | G |
| SFX28 | Herói caído | Todos | Queda + nota descendente | 2 | MVP | S + G |
| SFX29 | Morte de inimigo | Passado / Futuro | Ossos desmontando / curto-circuito | 3 cada | MVP | B / S |
| SFX30 | Telégrafo de ataque | Todos | "Fwip" agudo crescente | 2 | MVP | S |
| SFX31 | Explosão | Todos | Explosão curta 8-bit + grave | 3 | MVP | S |
| SFX32 | Dash | Todos | Whoosh curtíssimo | 3 | MVP | S |
| SFX33 | Habilidades (Bloqueio, Tiro Perfurante, Círculo, Investida Sombria, Santuário, Canção, Caldeirão, Agarrão) | Todos | Um som de assinatura por habilidade | 8 × 2 eras | MVP (6) / Desejável (2) | S + B |
| SFX34 | Entradas (8) | Todos | Variações curtas das habilidades | 8 | Desejável | S |
| SFX35 | Buff adquirido | Todos | Brilho ascendente por raridade | 4 | MVP | S |
| SFX36 | Buff inimigo ativo (spawn com aura) | Todos | Rosnado/zumbido grave curto | 2 | Desejável | S |
| SFX37 | Gear shift (Motoqueiro / Diretora) | Futuro | Ronco de motor subindo de marcha | 3 (1ª/2ª/3ª) | Desejável | S |
| SFX38 | Morph (Metamorfo, Rei F3) | P / F | Som líquido/uivo invertido | 2 | Desejável | S |
| SFX39 | Fase de chefe | Todos | Stinger orquestral/synth 1,2 s | 3 | MVP | S |
| SFX40 | Portas fechando/abrindo | P / F | Grade de ferro / porta pneumática | 2 cada | MVP | B / S |
| SFX41 | Notas coletadas | Todos | Moedinha | 3 | MVP | S |
| SFX42 | UI — mover / confirmar / voltar | Todos | Clique de tecla mecânica / giz / borracha | 3 | MVP | S + G |
| SFX43 | UI — subir de nível | Todos | Arpejo maior rápido | 1 | MVP | S |
| SFX44 | Perigos (espinhos, piso elétrico, fogueira, laser) | P / F | Lâminas saindo / zap / crepitar / zumbido | 1 cada | Desejável | S + B |
| SFX45 | Passos | P / F | Pedra/grama / metal molhado | 4 cada | Polimento | B |
| SFX46 | Aluno chamado para a história / volta à carteira | Presente | Cadeira arrastando + passos + "Eu?!" (gromelô) | 3 + 2 | MVP | G |

**Contagem:** 46 eventos, ~170 arquivos/variações; ≈ 60% sintetizáveis (ZzFX permite gerar em código, zero bytes de arquivo). Gravações próprias: giz, apagador, papel, vozes dos alunos (sessão de 1 h com celular em ambiente silencioso).

---

## 14. UI/UX e Controles

### 14.1 Mapa de controles

Regra de ouro: **nenhuma ação exige segurar Shift**; toda ação em Shift tem alternativa ativa por padrão. ⚠️ DECISÃO ASSUMIDA (DA-23).

| Ação | Teclado (padrão) | Alternativa (ativa por padrão) | Gamepad (opcional) | Rebind |
|---|---|---|---|---|
| Mover | WASD | Setas | Analógico esquerdo | Sim |
| Atacar (mira no mouse) | Clique esquerdo | `J` (mira na direção do movimento / inimigo mais próximo) | `X` / `□` | Sim |
| Habilidade | Clique direito | `K` | `Y` / `△` | Sim |
| Dash | Espaço | `L` | `A` / `✕` | Sim |
| **Troca de Linha Temporal** | **Left Shift** | `T` | **LB** (esquerda = tempo) | Sim |
| **Troca de Personagem** (próximo) | **Right Shift** | `E` (DA-32) | **RB** (direita = party) | Sim |
| Interagir | `F` | — | `B` / `○` | Sim |
| Pausa | `P` | `Esc` (fora de tela cheia) | Start | Não |
| Presente: escolher opção | `1`–`3` (`4` com a Quarta Opção) / clique | Setas + Enter | D-pad + `A` | — |
| Presente: frear roleta | Qualquer Shift | Espaço / clique | `A` | — |
| Avançar texto | Espaço / Enter / clique | — | `A` | — |

**Rebind:** tela de Opções → Controles; captura o próximo `KeyboardEvent.code`; detecta conflitos; mostra o nome da tecla no layout do usuário via `navigator.keyboard.getLayoutMap()` (só Chromium; fallback: tabela própria de nomes). Salvo em `localStorage`. Botão "Restaurar padrão".

**Modo uma mão (acessibilidade):** remapeia tudo para o lado esquerdo do teclado — `Q` = Left Shift (tempo), `E` = Right Shift (party), `R` = Habilidade, Espaço = Dash, mira automática.

### 14.2 Wireframes textuais

**HUD de ação (480×270)** — o espaço espelha o teclado: **tempo à esquerda, party à direita**.

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ⏱ PASSADO  [▓▓▓▓▓▓▓░░░] GIZ 70/100          CAP.1 · SALA 3/6    VILÃO: ▲ ■ │
│ [L-SHIFT]                                                                  │
│                                                                            │
│                                                                            │
│                            ( área de jogo )                                │
│                                                                            │
│                                                                            │
│ NV 4 [■■■■□] XP     🪙 42             ┌────┐ ┌────┐ ┌────┐ ┌────┐           │
│                                       │CIDA│ │KENJ│ │LÍVI│ │DUDA│ [R-SHIFT] │
│ Morais: ? ? ✓                         └────┘ └────┘ └────┘ └────┘           │
│                                       ████▒▒ ██▒▒▒▒ █████▒ ███▒▒▒           │
└────────────────────────────────────────────────────────────────────────────┘
  CIDA = em campo (moldura maior)  ·  anel de CD global ao redor do próximo retrato
```

**Presente — Narração**

```
┌──────────────────────────── 19:40 · TURNO DA NOITE ────────────────────────┐
│ [relógio]    ┌──────────────────── LOUSA ────────────────────┐   [janela]  │
│              │ CAP. 1 — A PONTE DO DESFILADEIRO               │             │
│              │ (cena da ação congelada, desenhada a giz)      │             │
│              │ rabiscos: ▲ ■ ●            Vilão: ▲ Fúria      │             │
│              └────────────────────────────────────────────────┘             │
│ PROF. TURNO: "O grupo chegou à ponte de cordas. E do outro lado…"           │
│ ┌────────────────────────────────────────────────────────────────────────┐ │
│ │ [1] …exército inteiro… sem pensar duas vezes!  ◆ ASTÚCIA ●● → Jonas+Tati │ │
│ │ [2] …um guarda gigante, firme no meio da ponte. ▲ BRAVURA ○○ → Bené+Rafa │ │
│ │ [3] …nada. Só neblina… de mãos dadas.          ● CORAÇÃO ○○ → Rafa+Jonas │ │
│ └────────────────────────────────────────────────────────────────────────┘ │
│ NA LOUSA: Cida 🙂 Kenji 💡 Lívia 👀 Duda ❗  ·  CARTEIRAS: Bené 💤 Rafa 😂 Tati 😱 Jonas 💪 │
└────────────────────────────────────────────────────────────────────────────┘
  ●● = Exagero 2 · "→ Jonas+Tati" = dupla que entra · expressão sublinhada = pista da Moral
```

**Presente — Roleta e Revelação**

```
┌────────────────────────────────────────────────────────────────────────────┐
│                         ▼ (dourado)                                        │
│                    ┌────────────────┐                                      │
│      (dourado) ▶   │  ROLETA 12     │   ◀ (VERMELHO — vilão)               │
│                    │  fatias: ◆◆◆◆  │                                      │
│                    │  ▲▲ ■■ ●● ✖✖   │                                      │
│                    └────────────────┘                                      │
│                         ▲ (dourado)                                        │
│                  [ APERTE SHIFT PARA FREAR ]                               │
│ ┌────────┐ ┌────────┐ ┌────────┐      ┌──────────────┐                     │
│ │ ◆ RARO │ │▲ COMUM │ │◆ ÉPICO │      │ FICHA DO     │                     │
│ │ Troca  │ │ Lâmina │ │ Sombra │      │ VILÃO        │                     │
│ │Relâmp. │ │ Afiada │ │no Dash │      │ ◆ Passos     │                     │
│ │ CD −40%│ │ +12%   │ │ isca   │      │ Rápidos +12% │                     │
│ └────────┘ └────────┘ └────────┘      └──────────────┘                     │
│ PARTY NO RETORNO: [Duda ★ fica] [Kenji fica] [Cida → carteira] [Lívia → carteira] │
│ "Agora… Jonas e Tati, vocês também foram!"  [Duda][Kenji][Jonas][Tati] [CONTINUAR] │
└────────────────────────────────────────────────────────────────────────────┘
```

**Resultado da run**

```
┌──────────────────────────── BOLETIM FINAL ─────────────────────────────────┐
│  "A história acabou… por hoje."                     Aula nº 7 · Seed 7F3K29 │
│  Chegou até: Cap. 2 · Camada 4 · 12 min 40 s                               │
│  ┌──────────────┬──────────┐   MORAIS DESCOBERTAS:                         │
│  │ Salas        │ 9  (+18⭐)│   ✓ A união faz a força  (NOVA! +5⭐)          │
│  │ Elites       │ 2  (+10⭐)│   ✓ Quem não arrisca não petisca              │
│  │ Chefes       │ 1  (+15⭐)│   BUFFS: ▲▲ ■ ◆◆◆ ●  (14)                     │
│  │ Morais novas │ 1  (+5⭐) │   ALUNO DESTAQUE: Lívia (Atenção 3)            │
│  └──────────────┴──────────┘   TOTAL: 48 ⭐                                 │
│        [SALA DOS PROFESSORES]     [NOVA AULA]     [MENU]                   │
└────────────────────────────────────────────────────────────────────────────┘
```

**Meta-progressão — Sala dos Professores**

```
┌──────────────────────── SALA DOS PROFESSORES ───── ⭐ 126 ─────────────────┐
│  MURAL (desbloqueios)                          │  DIÁRIO DE CLASSE         │
│  [✓] Caixa de Giz Nova ........ 40⭐            │  Morais     5/12 ▓▓▓▓░░░  │
│  [ ] Recuperação ............... 60⭐  [COMPRAR] │  Sinergias  2/17          │
│  [ ] Apagador de Bolso ......... 50⭐  [COMPRAR] │  Buffs     17/25          │
│  [ ] Quarta Opção ............. 100⭐  [COMPRAR] │  Inimigos   9/16          │
│  [🔒] Prova Surpresa (vença 1×)                 │  Final Verdadeiro: 2/5    │
│                                                │  Morais-chave             │
│                                [VOLTAR PARA A SALA]                        │
└────────────────────────────────────────────────────────────────────────────┘
```

### 14.3 Onboarding: Left × Right Shift nos primeiros 60 s

A primeira run começa com a **"Primeira Aula"** (roteirizada, depois vira run normal). Os Voluntários (Dona Cida, Kenji, Lívia, Duda, o Quarteto Ciclo Completo) são a 1ª opção da abertura; o jogador pode trocar por outra equipe, e aí o tutorial do Quarteto não acontece nessa run. Cada Shift é ensinado **quando o jogador precisa dele**.

| Tempo | O que acontece | O que o jogador aprende |
|---|---|---|
| 0–8 s | Sala de aula. Professor: "Preciso de 4 voluntários… Dona Cida, Kenji, Lívia, Duda, aqui na frente!" Os 4 vão até a lousa. "Quando eu disser *e então*, aperta o **Shift da esquerda**." Keycap gigante desenhado a giz no **lado esquerdo** da lousa. | Os alunos são os heróis; Left Shift = entrar na história (tempo) |
| 8–12 s | Jogador aperta Left Shift → primeira transição completa (giz → cor); os 4 alunos "viram" seus heróis medievais. | Feedback do *time shift* |
| 12–25 s | Passado. 2 Esqueletos. Dica: "WASD move · clique ataca". Dona Cida (Guardiã) em campo. | Combate básico |
| 25–40 s | Entra um Goblin Besteiro atrás de uma pedra. Professor (balão de texto): "A Dona Cida é lenta demais… chama a Lívia! **Shift da direita!**" Keycap aparece no **lado direito**, ao lado dos 4 retratos. Ao trocar: a Entrada da Lívia congela o Besteiro. | Right Shift = trocar de aluno, e a troca **faz algo** |
| 40–50 s | Sala limpa. O Giz enche por roteiro e brilha **no canto esquerdo**: "Giz cheio! Shift da esquerda pra voltar pra aula." | Giz = recurso do Left Shift |
| 50–60 s | Presente: 2 opções narrativas + roleta. Professor: "Aperta qualquer Shift pra frear!" Na volta: "Agora… **Rafa e Seu Bené**, vocês também foram!" — 2 se levantam, 2 se sentam. | Narração → roleta → party muda, com nomes |

Reforços: os keycaps ficam visíveis na HUD nas 3 primeiras salas; se o jogador apertar o Shift "errado" para a intenção óbvia (ex.: Right Shift com Giz cheio fora de combate), um balão discreto lembra: "Esquerda = tempo · Direita = turma". Aviso de Teclas de Aderência na tela de primeira execução (só no Windows, via `navigator.userAgent`).

### 14.4 Acessibilidade

| Área | Recurso |
|---|---|
| **Daltonismo** | Tags com **forma + ícone + cor** (▲ ■ ◆ ● ✖); telégrafos inimigos usam forma e animação, não só vermelho; filtro opcional Protanopia/Deuteranopia/Tritanopia na HUD; paleta testada com simulador de daltonismo |
| **Alternativa ao Shift** | `T`/`E` ativos por padrão (a troca de aluno é só Right Shift ou `E`, DA-32); modo uma mão; rebind total; gamepad LB/RB; opção "Shift alterna em vez de disparar" desnecessária (já é toque único) |
| **Flashes** | "Reduzir flashes": transição vira fade de 300 ms, sem aberração cromática, sem flash da Troca Perfeita, screen shake desligado; aviso de fotossensibilidade na primeira execução |
| **Movimento** | Desligar screen shake e zoom de câmera separadamente |
| **Leitura** | Texto em 2 tamanhos (8/16 px); texto do Presente nunca avança sozinho; contraste mínimo 4,5:1 nas caixas |
| **Dificuldade** | Modo Assistido: velocidade do jogo 70–100%, +50% HP dos heróis, desligar "glitch" de controles invertidos do Apagador |
| **Áudio** | Volumes separados (música / efeitos / vozes); legendas para reações dos alunos (as bolhas já cumprem) |
| **Pausa** | Pausa em qualquer momento; pausa automática ao perder o foco |

---

## 15. Arquitetura Técnica (Web)

### 15.1 Escolha de stack

| Critério | **Phaser 3 + TS** | PixiJS + código próprio | Godot 4 (export HTML5) | Three.js |
|---|---|---|---|---|
| Velocidade de desenvolvimento | ⭐⭐⭐⭐⭐ cenas, input, Arcade Physics, tilemaps Tiled, tweens, partículas, áudio prontos | ⭐⭐ só renderização; física, cenas, tilemap e áudio por conta própria | ⭐⭐⭐⭐ editor excelente, se o time já conhece | ⭐ — o jogo é 2D |
| Tamanho do build | ~1 MB min (~350 KB gzip) | ~0,3–0,5 MB | ~25–40 MB sem compressão (engine em WASM) | ~0,6 MB + tudo à mão |
| Performance (2D, ~300 sprites) | Folgada em WebGL | A melhor | Boa; carregamento inicial lento | N/A |
| Curva da equipe (web devs) | Baixa; documentação e exemplos abundantes | Média | Média/alta (GDScript, export, threads/SharedArrayBuffer em alguns hosts) | Alta |
| Riscos no navegador | Baixos | Baixos | Áudio com latência, tamanho, travamentos no primeiro load, input de teclado via engine | — |
| **Veredito** | ✅ **Recomendado** | Só se alguém já tiver framework próprio | Só se o time inteiro já domina Godot | ❌ |

⚠️ DECISÃO ASSUMIDA (DA-17): **Phaser 3 (versão 3.x estável mais recente) + TypeScript + Vite**. Se o time já usa Phaser 4 com segurança, a arquitetura abaixo vale igual.

- **Linguagem:** TypeScript `strict`.
- **Bundler:** Vite (dev server com HMR; `base: './'` para itch.io).
- **Mapas:** Tiled (`.tmj`). **Sprites:** Aseprite → atlas.
- **Lint/format:** ESLint + Prettier. **Testes:** Vitest só para lógica pura (RNG, gerador de mapa, sistema de buffs).

### 15.2 Estrutura de pastas

```
shift/
├─ index.html
├─ vite.config.ts
├─ public/
│  └─ assets/
│     ├─ atlases/        (heroes.png/.json, enemies.png/.json, ui.png/.json, fx.png/.json)
│     ├─ tilemaps/       (rooms/*.tmj, tilesets/*.png)
│     ├─ audio/          (music/*.ogg, sfx/*.ogg)
│     └─ fonts/
├─ src/
│  ├─ main.ts                    (config Phaser, registro de cenas)
│  ├─ config/                    (constants.ts, balance.ts, binds.ts)
│  ├─ core/
│  │  ├─ EventBus.ts             (pub/sub tipado)
│  │  ├─ TimeStateMachine.ts     (estado global Passado/Presente/Futuro)
│  │  ├─ RunState.ts             (dados da run: seed, capítulo, era, giz, party, buffs)
│  │  ├─ Rng.ts                  (PRNG com seed e streams nomeados)
│  │  ├─ InputManager.ts         (KeyboardEvent.code, rebind, sticky keys)
│  │  ├─ AudioDirector.ts        (stems sincronizados, crossfade, SFX)
│  │  ├─ SaveManager.ts          (localStorage versionado)
│  │  └─ Telemetry.ts            (log local de playtest)
│  ├─ systems/
│  │  ├─ PartySystem.ts          (troca, entradas, recomposição)
│  │  ├─ SinergiaSystem.ts       (traços, correntes, hierarquia Par/Trio/Quarteto)
│  │  ├─ BuffSystem.ts           (modificadores + gatilhos data-driven)
│  │  ├─ GizMeter.ts
│  │  ├─ NarrationSystem.ts      (seleção de cenas, escolha das duplas, {a}/{b})
│  │  ├─ RouletteSystem.ts       (composição de fatias, sorteio, raridade)
│  │  ├─ MapGenerator.ts         (grafo de nós por capítulo)
│  │  ├─ RoomBuilder.ts          (template Tiled + skin da era)
│  │  ├─ SpawnDirector.ts        (orçamento, ondas)
│  │  └─ CombatSystem.ts         (dano, crítico, status)
│  ├─ entities/                  (Hero.ts, Enemy.ts, behaviors/*.ts, bosses/*.ts, Projectile.ts)
│  ├─ scenes/                    (Boot, Preload, Title, Classroom, Map, World, Hud, RunEnd, StaffRoom, Journal, Options)
│  ├─ ui/                        (componentes: Card, Wheel, ChalkText, Portrait, Bar)
│  ├─ shaders/                   (TimeShiftPipeline.ts, ChalkOutlinePipeline.ts, TagOutlinePipeline.ts)
│  └─ data/
│     ├─ heroes.json · enemies.json · bosses.json
│     ├─ buffs.json · enemyBuffs.json · morals.json · shop.json
│     ├─ scenes/*.json           (cenas narrativas)
│     ├─ events/*.json           (eventos de sala)
│     └─ loc/pt-BR.json
└─ tools/
   ├─ validate-data.ts           (valida JSONs contra schemas no build)
   └─ pack-atlas.sh
```

### 15.3 Arquitetura

**Princípio:** dados da run em `RunState` (objeto simples, serializável); **sistemas** mudam o estado e emitem eventos; **cenas Phaser** só desenham e capturam input. Isso permite testar sistemas sem renderizar e reproduzir runs por seed.

**Cenas:**

| Cena | Papel | Paralela a |
|---|---|---|
| `BootScene` / `PreloadScene` | Carrega atlas e áudio; tela "Clique para começar a aula" (desbloqueia o AudioContext) | — |
| `TitleScene` | Menu | — |
| `ClassroomScene` | Presente: narração, roleta, revelação, recomposição, Boletim | — |
| `MapScene` | Mapa do capítulo | — |
| `WorldScene` | Ação (salas, combate) | `HudScene` |
| `HudScene` | HUD de ação | `WorldScene` |
| `RunEndScene` · `StaffRoomScene` · `JournalScene` · `OptionsScene` | Telas de fim, meta, diário, opções | — |

Ao entrar no Presente, `WorldScene` é **pausada** (`scene.pause`), não destruída — o retorno é instantâneo e preserva inimigos e projéteis.

**Máquina de estados global de tempo** (`TimeStateMachine`): tabela explícita `estado × evento → próximo estado + ações`, idêntica ao diagrama 3.2.2. Toda tentativa inválida emite `time:shiftDenied(reason)` (a UI decide o feedback).

**Sistema de buffs (data-driven):** cada buff é JSON com **gatilho** + **efeitos**; o `BuffSystem` registra listeners no EventBus.

```json
{
  "id": "B03",
  "nome": "Grito de Guerra",
  "tag": "bravura",
  "raridade": "raro",
  "max": 2,
  "visivel": true,
  "gatilho": "party:swapIn",
  "efeitos": [{ "tipo": "modStat", "stat": "dano", "op": "mul", "valor": 0.25, "duracao": 3 }]
}
```

```json
{
  "id": "M01",
  "nome": "A união faz a força",
  "tipo": "moral",
  "visivel": false,
  "revelar": "primeiroDisparo",
  "icone": "espada",
  "gatilho": "party:swapIn",
  "efeitos": [{ "tipo": "modStat", "stat": "dano", "op": "mul", "valor": 0.10, "duracao": 4, "acumulaAte": 3 }]
}
```

Gatilhos suportados (lista fechada para a jam): `passivo`, `party:swapIn`, `player:hit`, `player:crit`, `player:dash`, `player:damaged`, `player:lethal`, `player:idle1s`, `enemy:killed`, `room:enter`, `room:cleared`, `time:shiftRequested`. Tipos de efeito: `modStat`, `heal`, `shield`, `spawnTurret`, `explosion`, `reflect`, `rewind`, `gizGain`, `currencyGain`, `rouletteExtraPointer`.

**Cena narrativa (JSON):**

```json
{
  "id": "PASSADO_PONTE",
  "era": "PASSADO",
  "abertura": "O grupo chegou à ponte de cordas. Lá embaixo, o abismo. E do outro lado…",
  "opcoes": [
    { "texto": "…um exército inteiro de esqueletos. Aí {a} e {b}, vocês também foram: atravessaram correndo por cima deles, __sem pensar duas vezes__!",
      "tag": "astucia", "exagero": 2, "moral": "M03", "duplaPreferida": { "tagsFavoritas": ["bravura", "caos"] } }
  ]
}
```

**Gerador com seed reprodutível:** seed de 6 caracteres (ex.: `7F3K29`) exibida no Boletim. Um PRNG por **stream** nomeado, para que uma escolha diferente do jogador não "desalinhe" o resto da run:

```ts
// Rng.ts — mulberry32 + hash de string FNV-1a
export function hash(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export class Rng {
  private streams = new Map<string, () => number>();
  constructor(private seed: string) {}
  stream(name: string) {
    if (!this.streams.has(name)) this.streams.set(name, mulberry32(hash(`${this.seed}:${name}`)));
    return this.streams.get(name)!;
  }
}
// Uso: rng.stream('map:cap1'), rng.stream('roleta'), rng.stream('spawn:cap2:c3'), rng.stream('loot')
```

O resultado da roleta é **sorteado pelo stream `roleta` no início do giro**; o aperto de Shift só controla a animação de freio. ⚠️ DECISÃO ASSUMIDA (DA-15): garante reprodutibilidade por seed e justiça; a sensação de controle vem da animação.

**Save:** ⚠️ DECISÃO ASSUMIDA (DA-18) — **só meta-progressão e opções** em `localStorage` (chave `shift.save.v1`, JSON < 20 KB, com campo `version` e migração). Sem salvar run no meio (runs de 15–20 min). IndexedDB desnecessário. Se o `localStorage` estiver bloqueado (aba anônima/política), cai para memória e avisa "progresso não será salvo".

```json
{ "version": 1, "estrelas": 126, "desbloqueios": ["U03"], "diario": { "morais": ["M01","M03"], "sinergias": [], "buffs": ["B01"], "inimigos": ["E01"] },
  "opcoes": { "binds": { "timeShift": ["ShiftLeft","KeyT"], "partySwap": ["ShiftRight","KeyE"] }, "reduzirFlashes": false, "volume": { "musica": 0.8, "sfx": 1 } },
  "stats": { "aulas": 7, "vitorias": 0 } }
```

### 15.4 Detalhes críticos de input no navegador

1. **Diferenciar Left e Right Shift por `KeyboardEvent.code`** (`'ShiftLeft'` / `'ShiftRight'`), **nunca** por `key` (ambos são `'Shift'`) nem por `keyCode` (ambos 16). Fallback: `e.location` (1 = esquerda, 2 = direita).
2. **Não usar `Phaser.Input.Keyboard.KeyCodes.SHIFT`** nem `addKey('SHIFT')`: o Phaser 3 mapeia por `keyCode`, que não distingue os lados. Usar listener próprio (abaixo) ou ler `event.code` do evento nativo em `this.input.keyboard.on('keydown', e => …)`.
3. **Disparo no keydown, ignorando `e.repeat`.** Nunca depender de keyup do Shift: no Windows, com os dois Shifts pressionados, soltar um pode **não** gerar keyup. Limpar o estado de teclas no `blur`.
4. **`preventDefault`** nas teclas mapeadas (evita rolagem com Espaço/setas e atalhos); listener com `{ passive: false }`. **Nunca** mapear combinações com Ctrl (Ctrl+W fecha a aba, Ctrl+Shift+Q/W/T são atalhos do navegador).
5. **Foco do canvas:** `tabindex="0"` no canvas, foco no primeiro clique, overlay "Clique para continuar" quando perder o foco; `user-select: none` e `touch-action: none` no container.
6. **Shift + clique:** Shift+clique pode iniciar seleção de texto ou abrir link em nova janela → `preventDefault` em `mousedown`. No **Firefox, Shift + clique direito força o menu de contexto nativo** mesmo com `contextmenu` cancelado → a Habilidade também aceita `K`; documentar na dica de controles.
7. **Teclas de Aderência (Windows):** 5 toques em Shift abrem o diálogo do sistema (o navegador **não** consegue bloquear). Mitigações: (a) `E`/`T` ativos por padrão; (b) contador de toques em Shift: ≥ 4 em 3 s → dica não-bloqueante "Use `E` para trocar"; (c) auto-pausa em `blur`/`visibilitychange` (o diálogo rouba o foco); (d) texto no tutorial e em Opções explicando como desativar o atalho em *Configurações → Acessibilidade → Teclado*; (e) CD global do Right Shift (0,8 s) reduz o ritmo natural de toques. Validar no Dia 1 se outra tecla entre os Shifts zera a contagem do Windows — se sim, documentar como dica. **Segurar Right Shift por 8 s ativa as Teclas de Filtragem** → reforça a regra "nunca segurar Shift".
8. **ABNT2:** o Right Shift é mais curto por causa da tecla `/?` (`code: 'IntlRo'`), fácil de apertar sem querer. Oferecer em Opções "Usar a tecla `/?` como troca de personagem" (desligado por padrão). **Notebooks** sem Right Shift confortável: alternativas já ativas.
9. **Tela cheia:** o navegador consome `Esc` para sair de tela cheia → pausar também no evento `fullscreenchange`; `P` é a pausa principal.

```ts
// InputManager.ts (trecho)
type Action = 'timeShift' | 'partySwap' | 'hero1' | 'hero2' | 'hero3' | 'hero4' | 'dash' | 'skill' | 'interact' | 'pause';

export class InputManager {
  private shiftTaps: number[] = [];
  constructor(private bus: EventBus, private binds: Record<Action, string[]>) {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('blur', this.onFocusLost);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.onFocusLost(); });
    document.addEventListener('fullscreenchange', this.onFocusLost);
  }
  private lookup(code: string): Action | undefined {
    return (Object.keys(this.binds) as Action[]).find(a => this.binds[a].includes(code));
  }
  private onKeyDown = (e: KeyboardEvent) => {
    const action = this.lookup(e.code);
    if (!action) return;
    e.preventDefault();
    if (e.repeat) return;                         // Shift segurado não dispara de novo
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.trackStickyKeys(performance.now());
    this.bus.emit(`input:${action}`);
  };
  private trackStickyKeys(t: number) {
    this.shiftTaps = this.shiftTaps.filter(x => t - x < 3000);
    this.shiftTaps.push(t);
    if (this.shiftTaps.length >= 4) { this.bus.emit('ui:hintStickyKeys'); this.shiftTaps = []; }
  }
  private onFocusLost = () => this.bus.emit('game:autoPause');
}
```

### 15.5 Áudio

- **Desbloqueio:** o `AudioContext` só toca após gesto do usuário. A `PreloadScene` termina numa tela "Clique para começar a aula" → `ctx.resume()`; reaproveitar o contexto do Phaser (`this.sound.context`) para que SFX e música dividam o mesmo relógio.
- **Música sincronizada:** decodificar os stems em `AudioBuffer`, criar um `AudioBufferSourceNode` por stem com `loop = true` e iniciar **todos no mesmo instante**; trocar só os ganhos.

```ts
// AudioDirector.ts (trecho)
type Layer = 'presente' | 'passado' | 'futuro' | 'combatePassado' | 'combateFuturo';

export class AudioDirector {
  private gains = new Map<Layer, GainNode>();
  constructor(private ctx: AudioContext, private master: GainNode) {}
  startTheme(buffers: Record<Layer, AudioBuffer>, initial: Layer) {
    const t0 = this.ctx.currentTime + 0.1;          // mesmo instante para todos
    for (const layer of Object.keys(buffers) as Layer[]) {
      const src = this.ctx.createBufferSource();
      src.buffer = buffers[layer];
      src.loop = true;                              // loop sample-accurate (OGG decodificado)
      const g = this.ctx.createGain();
      g.gain.value = layer === initial ? 1 : 0;
      src.connect(g).connect(this.master);
      src.start(t0);
      this.gains.set(layer, g);
    }
  }
  crossfade(to: Layer, ms = 250) {
    const t = this.ctx.currentTime;
    for (const [layer, g] of this.gains) {
      if (layer.startsWith('combate')) continue;    // camadas de combate têm controle próprio
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(layer === to ? 1 : 0, t + ms / 1000);
    }
  }
}
```

- Ao **ocultar a aba**, `ctx.suspend()`; ao voltar, `ctx.resume()` (os stems continuam alinhados porque compartilham o relógio).

### 15.6 Pipeline de assets, metas de build e desempenho

| Item | Padrão |
|---|---|
| Sprites | Aseprite → PNG + JSON → atlas ≤ 2048×2048 por grupo (heróis, inimigos, UI, FX, tiles) → `oxipng`/`pngquant` |
| Mapas | Tiled `.tmj` (JSON) com tilesets embutidos por referência |
| Música | OGG Vorbis q5 (~128 kbps); stems de 38,4 s ≈ 0,6 MB cada |
| SFX | OGG q3 mono; ou ZzFX em código (0 bytes) |
| Validação | `tools/validate-data.ts` roda no `npm run build` e falha se um JSON quebrar o schema |
| **Meta de tamanho** | Download inicial ≤ **8 MB**; build total ≤ **20 MB** |
| **Meta de FPS** | **60 FPS estáveis** em GPU integrada (ex.: notebook com Intel UHD) no Chrome; ≤ 300 sprites e ≤ 150 corpos físicos ativos; pools para projéteis/partículas |
| Física | Arcade Physics, passo fixo; movimento por delta (suporta monitores 144 Hz) |
| Memória | ≤ 300 MB |

### 15.7 Deploy e compatibilidade

| Destino | Uso | Notas |
|---|---|---|
| **itch.io** | Entrega oficial | ZIP com `index.html` na raiz; embed **960×540**; botão de tela cheia ligado; "iniciar ao carregar" desligado (o clique desbloqueia áudio) |
| **GitHub Pages** | Builds diárias para playtest | GitHub Actions: `npm ci && npm run build` → publica `dist/` a cada push na `main` |
| Netlify | Alternativa / previews por PR | Opcional |

**Checklist de compatibilidade (rodar no D12 e D14):**

- [ ] Chrome, Firefox e Edge (versões atuais) no Windows 10/11
- [ ] Pelo menos 1 navegador no macOS e no Linux
- [ ] Teclado **ABNT2** e **US**; notebook sem teclado numérico
- [ ] Left/Right Shift distinguidos corretamente; `T`/`E` funcionando; rebind persistindo
- [ ] Teclas de Aderência: diálogo aparece → jogo pausa sozinho → volta sem tecla "presa"
- [ ] Perda de foco, troca de aba, tela cheia (entrar/sair), zoom do navegador 100% e 125%
- [ ] Áudio: começa após o clique; crossfade sem estalos; volta após trocar de aba
- [ ] Monitores 60 Hz e 144 Hz (mesma velocidade de jogo)
- [ ] Aba anônima (localStorage bloqueado → aviso, jogo funciona)
- [ ] Embed do itch.io (iframe) e página aberta direto
- [ ] Gamepad (se implementado) em Chrome e Firefox

---

## 16. Escopo, Roadmap e Riscos

### 16.1 Fases e features

| Feature | MVP (D6) — "prova o shift" | Entrega (D15) | Polimento / Pós-jam |
|---|---|---|---|
| Left Shift + Presente + pausa do mundo | ✅ (transição simples) | ✅ transição completa | Cena congelada a giz na lousa |
| Right Shift + Entradas | ✅ party de 4 | ✅ + Troca Perfeita | — |
| **Sinergias (3.3.5, 5.3)** | ✅ Pares | ✅ 8 Pares + 5 Trios + 2 Quartetos + 2 Extras de Coringa + Diário "????" | Mais Trios e Quartetos |
| Narração → Roleta (híbrido) | ✅ 2 opções, 6 cenas | ✅ 3 opções, 20 cenas | 28+ cenas |
| Morais ocultas | ✅ 6 | ✅ 12 | Final secreto |
| Recomposição da party narrada com nomes | ✅ turma de 6 (1 dupla possível) | ✅ turma de 8 | 9º aluno |
| Pipeline Blender (se aprovado no spike) | Spike D1–D2 | Alunos, chefes, fundo da sala | Mais direções / animações |
| Eras | ✅ Passado e Futuro (arte placeholder aceita) | ✅ arte final | — |
| Capítulos | 2 (um por era), 4 camadas | 3 (com Convergência), 5 camadas | Prova Surpresa 1–5 |
| Inimigos | E01–E03 + EL1 | Todos (E01–E06, EL1, EL2) | — |
| Chefes | Rei Sem Rosto (2 fases) | Rei (3 fases), Diretora (3), Apagador (4) | — |
| Mapa de nós | Linear com 1 bifurcação | Grafo completo + 7 tipos de nó | — |
| Buffs | 15 jogador + 6 inimigo | 25 + 10 | 40+ |
| Meta-progressão | — | Estrelas + 10 desbloqueios + Diário | Seed do dia, Aluno Novo |
| Música | M01–M03 sincronizadas | + M04–M07, M12–M14 | M08–M11, M15 |
| SFX | 20 essenciais | 45 eventos | Passos, variações |
| Acessibilidade | Rebind + alternativas | + daltonismo, reduzir flashes, modo uma mão | Modo Assistido completo |
| Finais | — | Final A + Final B (texto ilustrado) | Cinemática do Final B |

### 16.2 Papéis

| Papel | Responsabilidades |
|---|---|
| **R1 — Tech Lead / Gameplay** | Estrutura do projeto, TimeStateMachine, InputManager, heróis, combate, build/deploy |
| **R2 — Sistemas** | Buffs, roleta, narração (motor), mapa, spawn, balanceamento, save |
| **R3 — Arte de Personagens** | Heróis, inimigos, chefes, retratos, professor e alunos |
| **R4 — Arte de Mundo / UI / VFX** | Tilesets, props, sala de aula, HUD, roleta, cartas, ícones, VFX |
| **R5 — Narrativa e UX** | Cenas, Morais, falas, tutorial, textos de UI, wireframes, playtests |
| **R6 — Áudio e QA** | Música, SFX, AudioDirector (com R1), checklist de compatibilidade, telemetria |

| Tamanho do time | Distribuição |
|---|---|
| 3 pessoas | A = R1 + R2 · B = R3 + R4 · C = R5 + R6 (C também implementa UI) |
| 4 pessoas | A = R1 · B = R2 + R6 · C = R3 · D = R4 + R5 |
| 5 pessoas | A = R1 · B = R2 · C = R3 · D = R4 · E = R5 + R6 |
| 6 pessoas | 1 papel por pessoa |

### 16.3 Cronograma (15 dias)

| Dia | Foco | Programação (R1/R2) | Arte (R3/R4) | Narrativa / Áudio / QA (R5/R6) | Marco |
|---|---|---|---|---|---|
| D1 | Kickoff | Repositório, Vite + Phaser + TS, CI no GitHub Pages; teste de Shift esquerdo/direito e Teclas de Aderência em 3 navegadores | Guia de estilo + **spike do Blender** (1 aluno, 2 figurinos, andar/atacar no jogo) vs. 1 sprite à mão → decisão do pipeline | Revisar este GDD e fechar as DAs; MIDI-mestre do tema | **GDD congelado** |
| D2 | Protótipo | Movimento, ataque, dash, 4 alunos em caixas coloridas, Right Shift com Entradas | Dona Cida (Passado) completa pelo pipeline escolhido; tiles placeholder | 6 cenas MVP (rascunho); SFX sintetizados (ZzFX) | — |
| D3 | Protótipo | TimeStateMachine + ClassroomScene cinza + roleta funcional | Kenji, Lívia (base) | M01 (Presente) rascunho | **Protótipo de Shift**: os 2 Shifts funcionando |
| D4 | MVP | Inimigos E01–E03, sala com ondas, Giz, BuffSystem com 15 buffs | Duda, Seu Bené; TS01/TS02 | Textos de buffs; M02 | — |
| D5 | MVP | Recomposição de party, Morais, **Sinergias (Pares)**, mapa linear, Rei (2 fases) | Inimigos E01–E03 (Passado); sala de aula (fundo) | M03 + sincronia; tutorial (roteiro) | — |
| D6 | MVP | Integração e correções | Rafa; repasse Cyberpunk de 3 alunos | **Playtest interno #1** (todos jogam, métricas 17.1) | **MVP jogável** ✅ |
| D7 | Conteúdo | Mapa em grafo + tipos de nó; loja/recreio/sala de aula | Repasse Cyberpunk restante; TS03/TS04 | Cenas 7–14; reações dos alunos | — |
| D8 | Conteúdo | E04–E06, EL1; escalonamento 8.3; **Sinergias: Trios e Quartetos** | Inimigos Futuro; HUD final | Cenas 15–20; M06 | — |
| D9 | Conteúdo | Diretora Nula; Convergência (Cap. 3) | Rei Sem Rosto; props | Eventos de sala; SFX gravados (giz, vozes) | **Alpha** (tudo existe, mesmo feio) |
| D10 | Conteúdo | Apagador (4 fases); meta-progressão + save | Diretora; roleta e cartas finais | **Playtest externo #1** (3–5 pessoas de fora) | — |
| D11 | Conteúdo | Tati, Jonas (Pares e Trio deles); Telemetria | Tati/Jonas; Apagador | Finais A e B (texto); M07, M12–M14 | — |
| D12 | Fechamento | Balanceamento com dados dos playtests; acessibilidade | VFX finais; ícones restantes | Checklist de compatibilidade; **Playtest externo #2** | **Content lock / Beta** |
| D13 | Polimento | Só correção de bugs + juice (hit-stop, shake) | Polimento de animações; logotipo | Mixagem; textos revisados | — |
| D14 | Polimento | Build de release; itch.io (página, capturas, GIF) | Capturas e capa | Checklist completo de novo | **Release Candidate** |
| D15 | Entrega | Buffer para emergências; envio até o meio-dia | — | — | **Entrega** 🎓 |

Regras: **nenhuma feature nova depois do D12**; build jogável na `main` todos os dias; cada pessoa joga 1 run completa por dia a partir do D6.

### 16.4 Matriz de riscos

Probabilidade (P) e Impacto (I) de 1 a 5; Severidade = P × I.

| # | Risco | P | I | Sev. | Mitigação | Gatilho de alerta |
|---|---|---|---|---|---|---|
| R01 | **Dois mundos dobram a arte** e a arte não fecha | 5 | 5 | 25 | Repasse Cyberpunk ou troca de figurino no Blender (DA-20, DA-27); placeholders até o D9; tilesets CC0 se permitidos (DA-24); cortes 16.5 | Arte < 50% do MVP no D6 |
| R02 | **Escopo de conteúdo narrativo** (20 cenas × 3 opções × variantes) | 4 | 4 | 16 | Cenas como templates com `{a}`/`{b}`; MVP com 6; reaproveitar Morais em várias cenas | < 10 cenas escritas no D9 |
| R03 | **Confusão entre os dois Shifts** | 4 | 4 | 16 | HUD espelhada (tempo à esquerda, party à direita); tutorial contextual; alternativas `T`/`E`; ícones distintos (relógio × silhuetas) | > 30% dos testadores trocam os Shifts após o tutorial |
| R04 | **Buffs ocultos pouco claros** ("o que eu ganhei?") | 4 | 3 | 12 | Híbrido: roleta visível + Moral com 6 camadas de pista (3.1-Q3); revelação ao disparar | < 50% percebem que existe Moral até o fim da 1ª run |
| R05 | Teclas de Aderência interrompem o jogo | 3 | 4 | 12 | Seção 15.4 item 7 | Relato em playtest |
| R06 | Roleta 3+1 gera inflação de poder / runs triviais | 3 | 3 | 9 | Giz caro, bloqueio em chefes, buffs inimigos por capítulo, limites `Máx.` | Taxa de vitória > 50% na 2ª run |
| R07 | Mudança forçada de party frustra | 3 | 3 | 9 | Protagonista fica; a dupla que entra é escolhida pela narração; rotação previsível (saem os mais antigos) | Pergunta 17.2 com nota < 3 |
| R08 | Sincronia musical falha (estalos, deriva) | 2 | 3 | 6 | Stems com mesmo nº de amostras; um só `AudioContext`; OGG (não MP3) | Teste D5 |
| R09 | Performance ruim em notebooks | 2 | 4 | 8 | Pools, limite de entidades, shaders opcionais | < 50 FPS no notebook de referência |
| R10 | Integração tardia (cada um no seu galho) | 3 | 4 | 12 | Build diária na `main`; dono de integração = R1 | Build quebrada > 4 h |
| R11 | Membro do time indisponível | 3 | 3 | 9 | Papéis duplicáveis (16.2); documentação nos JSONs | — |
| R12 | Regras da jam (assets de terceiros, IA, tema) | 2 | 5 | 10 | Ler regras no D1; registrar licenças em `CREDITS.md` | — |
| R13 | **Turma de 8** aumenta arte (16 versões + 24 retratos) e texto (falas com nomes) | 4 | 4 | 16 | Pipeline Blender com 3 figurinos por modelo; MVP com 6 alunos; textos-template com `{a}`/`{b}` e "vocês" | Menos de 4 alunos com arte final no D9 |
| R14 | Spike do Blender consome dias e reprova | 3 | 3 | 9 | Spike limitado a 2 dias com critério objetivo (11.10); fallback à mão definido | Spike sem sprite no jogo ao fim do D2 |

### 16.5 Cortes recomendados (em ordem, do primeiro ao último)

1. Final secreto, Aluno Novo e Seed do Dia (já são Polimento).
2. Cena congelada desenhada a giz (FX02) → screenshot dessaturado.
3. Camadas de combate da música (M04/M05) e arranjos do Apagador (M08–M10) → usar M06/M07.
4. Vozes individuais dos alunos → só reações da turma.
5. Elite Metamorfo (EL2).
6. Apagador com 4 fases → 2 fases (Passado/Futuro).
7. Tati e Jonas → turma de 6 (só 1 dupla possível por visita; a escolha fica na tag, Exagero e Moral). Saem também os Pares deles, o Trio Linha de Montagem e o Quarteto Reação em Cadeia.
8. Capítulo 3 (Convergência) → run de 2 capítulos com o Apagador como chefe do Cap. 2.
9. Morais: 12 → 6 (**não cortar todas**: são o *narrative shift*).
10. Diretora Nula → chefe do Futuro reaproveita o código do Rei com nova pele.

**Nunca cortar:** Left Shift + Presente, Right Shift + Entradas, **Sinergias (ao menos os 8 Pares)**, roleta híbrida, as duas eras, a sala de aula com os alunos-heróis chamados pelo nome.

---

## 17. Métricas de Sucesso e Playtest

### 17.1 O que medir

⚠️ DECISÃO ASSUMIDA (DA-19): **sem serviços externos de analytics**. O módulo `Telemetry` registra eventos em memória; no build de playtest, `F9` copia um relatório JSON para a área de transferência, que o testador cola num formulário. Nada é enviado automaticamente.

| Métrica | Como medir | Meta |
|---|---|---|
| Uso do Right Shift | Trocas por sala de combate | ≥ 2 por sala (mediana) |
| Rotação da turma | Alunos diferentes usados por run | ≥ 6 de 8 |
| Uso do Left Shift voluntário | Visitas voluntárias por capítulo | 1–2 (mediana) |
| Tempo até o 1º Left Shift voluntário | Segundos desde o fim do tutorial | < 4 min |
| Trocas Perfeitas | % das trocas | ≥ 15% após 2 runs |
| Taxa de vitória | Vitórias / runs | 1ª run: 5–15% · após 5 runs: 30–40% |
| Duração da run | Minutos | Vitória: 15–20 · Derrota: mediana 8–12 |
| Capítulo de morte | Distribuição | Pico no Cap. 2 |
| Compreensão das Morais | Pergunta pós-run + revelações | ≥ 60% explicam 1 Moral após 2 runs |
| Escolhas narrativas | Distribuição de tag e Exagero | Nenhuma tag > 35%; Exagero 2 entre 25–45% |
| Leitura das opções | Tempo médio na tela de narração | 6–15 s (menos = não lê; mais = confuso) |
| Uso de alternativas | % de trocas por `E`/`T` vs. Shifts | Informativo (decide padrões) |
| Teclas de Aderência | Nº de `ui:hintStickyKeys` e `blur` durante combate | Tendência a zero |
| Salvo pelo Sinal | % de runs em que ocorre | 15–30% |

Eventos registrados: `run:start/end`, `room:enter/clear`, `time:shiftRequested/Denied`, `party:swapIn(perfect)`, `narration:optionChosen(tag, exagero, moral)`, `roulette:stopped(resultados)`, `moral:revealed`, `player:death(capitulo, camada, inimigo)`, `input:alternativeUsed`.

### 17.2 Perguntas para testadores

Escala 1–5 quando aplicável; perguntas abertas no fim.

1. Explique com suas palavras o que fazem o **Shift da esquerda** e o **Shift da direita**.
2. Em algum momento você apertou o Shift "errado"? Quando?
3. Você sentiu que as escolhas na sala de aula **mudaram** algo na aventura? O quê? (1–5)
4. Você percebeu que existiam efeitos escondidos ("Morais da História")? Lembra de algum? Como descobriu?
5. Quando a party mudou ao voltar da aula, você se sentiu: frustrado / surpreso / animado / indiferente? Por quê?
6. Você escolheu opções exageradas? O que esperava que acontecesse?
7. Entendeu o que o ponteiro vermelho faz? Como os inimigos mostraram isso?
8. Qual aluno-herói você mais gostou de usar? Qual troca (de quem para quem) funcionou melhor? Ouvir o professor chamar os alunos pelo nome ajudou a entender quem entrou na party?
9. Lembra o nome de algum aluno? Qual foi o seu favorito?
10. A sala de aula foi um respiro bom ou uma interrupção chata? (1–5)
11. Algum momento ficou confuso, injusto ou chato? Descreva.
12. Você jogaria outra run agora? (1–5) Por quê?
13. Em uma frase: sobre o que é este jogo?

**Protocolo:** observar sem ajudar nos primeiros 10 min; anotar todo momento em que o testador hesita ou pergunta algo; gravar a tela (com permissão).

---

## 18. Questões em Aberto

### 18.1 Decisões assumidas e confirmadas

**Confirmadas pelo time (v1.1):**

| ID | Decisão | Seção |
|---|---|---|
| ✅ C-01 | Right Shift cicla pela party no combate; Left Shift leva ao Presente | 3.3 |
| ✅ C-02 | Os heróis são os alunos; o professor usa 4 alunos como exemplo e chama as duplas pelo nome na troca | 3.1, 5 |
| ✅ C-03 | Party de 4, turma jogável de 8 | 5.1 |
| ✅ C-04 | Blender e outras ferramentas que elevem a qualidade podem ser usados | 11.10 |
| C-05 | Pipeline 3D → pixel no Blender aprovado no spike B-02 para os alunos (confirma a DA-27); heróis em 3 direções | 11.10 |

**Assumidas (validar no D1):**

| ID | Decisão | Seção | Alternativa se rejeitada |
|---|---|---|---|
| DA-01 | Título "SHIFT: Turno da Noite"; aula no turno noturno | 0, 10 | Escola diurna genérica |
| DA-02 | Combate em tempo real; Pokémon só como câmera/grade | 0 | Combate por turnos (refazer seções 3–8) |
| DA-03 | Resolução 480×270, tiles 16×16 | 0, 11 | 320×180 (menos arte, menos leitura) |
| DA-04 | Run atravessa as duas eras (Cap. 1 escolhido, Cap. 2 oposto, Cap. 3 alterna) | 3.1 | Uma era por run |
| DA-05 | Sistema híbrido Narração → Roleta | 3.1 | Só roleta (mais barato) |
| DA-06 | Mundo de ação pausa no Presente | 3.2 | O tempo continua (Presente vira risco) |
| DA-07 | Left Shift custa 100 de Giz; Giz só por combate | 3.1 | Cooldown de tempo fixo |
| DA-08 | Rotação: Protagonista fica, a dupla da narração entra, saem os 2 há mais tempo na história; HP de quem volta ≥ 50% | 3.1 | Jogador escolhe quem sai |
| DA-09 | Buffs globais da party; XP compartilhado | 3.1 | Buffs por aluno |
| DA-10 | Buffs inimigos duram até o fim do capítulo | 3.1 | Duram a run toda |
| DA-11 | Left Shift bloqueado na arena de chefe (o Salvo pelo Sinal funciona) | 3.1, 3.2 | Liberado com custo dobrado |
| DA-12 | "Salvo pelo Sinal" 1× por run | 3.2 | Sem segunda chance |
| DA-14 | Morais são ditados populares, sempre benéficas, 1× por run | 3.1, 7.3 | Morais com custo |
| DA-15 | Resultado da roleta sorteado no início do giro; Shift só freia a animação | 15.3 | Resultado depende do instante do aperto |
| DA-16 | Alunos do noturno (adolescentes e adultos trabalhadores) | 5.5 | Turma de ensino médio diurno |
| DA-17 | Phaser 3 + TypeScript + Vite | 15.1 | Godot 4, se o time inteiro dominar |
| DA-18 | Save só de meta e opções (localStorage) | 15.3 | Salvar run entre salas |
| DA-19 | Telemetria local, sem serviços externos | 17.1 | Formulário + analytics anônimo |
| DA-20 | Cyberpunk como repasse da base Medieval (ou troca de figurino no Blender) | 11.2 | Arte própria (dobra horas) |
| DA-21 | Tema único 100 BPM em Ré dórico, 3 arranjos sincronizados | 12.2 | Faixas independentes com fade |
| DA-22 | Run completa de 15–20 min | 0, 4 | Runs de 30+ min |
| DA-23 | `T`/`E` como alternativas ativas por padrão; nunca segurar Shift | 14.1 | Alternativas só via rebind |
| DA-24 | Tilesets-base CC0 de terceiros, se a jam permitir | 11.9 | 100% arte própria |
| DA-25 | 5 tags = 5 matérias; cada tag é a favorita de 1–2 alunos | 7.1 | 3 tags (menos conteúdo) |
| DA-26 | Variação leve de stats por era (projéteis/HP ±10%) | 6.2 | Stats idênticos |
| DA-27 | Pipeline 3D → pixel no Blender, condicionado ao spike do D1–D2 | 11.10 | Pixel art à mão |
| DA-29 | Abertura da run oferece 3 equipes com história e Moral: Voluntários, Party da última vitória e equipe aleatória com peso para combos | 3.1, 7.6 | Party inicial fixa no tutorial |
| DA-30 | Twist: a etiqueta da caixa de giz foi escrita pelo próprio Teodoro (laço no tempo) | 10.4 | Sem twist; só o mistério do Esquecimento |
| DA-31 | Sinergias são core: 8 Traços (1 por aluno), níveis Par/Trio/Quarteto, Coringas (Bené e Rafa) e garantia de 1 Par por run; só efeito de combate, fora da narração | 3.3.5, 5.3 | Só os 8 Pares |
| DA-32 | Troca de aluno só pelo Right Shift ou pelo `E`: sem roda do mouse e sem `1`–`4` (troca direta) | 3.3.1, 14.1 | Roda do mouse e `1`–`4` também trocam |
| DA-33 | Party da última vitória: o save guarda a party que venceu o chefe final e a oferece na abertura da run seguinte. Pendente: o chefe B3 já existe, mas ainda falta o caminho jogável até ele e o balanceamento; até lá, a vaga é outra equipe aleatória | 3.1, 7.6, 15.3 | Party da última run, vencida ou não |

(DA-13 foi substituída pela confirmação C-03; a DA-27 foi confirmada pela C-05; o número DA-28 não é usado.)

### 18.2 Perguntas que só o time pode responder

1. **Regras da jam:** assets de terceiros (CC0) são permitidos? Ferramentas de IA para arte/música/texto são permitidas? Há limite de tamanho de build?
2. **Composição real do time:** quantas pessoas desenham pixel art com fluência? Alguém já usa Blender? Alguém compõe música? (Define o papel R6 e a viabilidade dos 3 arranjos.)
3. **Experiência com Phaser/TypeScript** — ou alguém prefere Godot? (Decidir no D1, não depois.)
4. O tom de humor (piadas de professor, gírias) agrada ao time? Há limite de linguagem desejado?
5. O tema "turno da noite em risco de fechar" é sensível para alguém do time ou do público? Ajustar o peso dramático?
6. A jam será avaliada por jurados que jogam poucos minutos? Se sim, considerar um **modo "Aula Rápida"** (run de 1 capítulo) na tela de título.
7. Gamepad entra na entrega ou fica para depois?
8. Idioma da entrega: só pt-BR ou também inglês (o `loc/` já permite)?
9. Quem é o dono da decisão final de design quando houver empate?
10. Os nomes provisórios (Teodoro Turno, Aurora, Omnis Arquivo, heróis) estão aprovados? Verificar se não colidem com marcas ou obras existentes.

---

## 19. GDD on a Page

> **SHIFT: Turno da Noite** — roguelite de ação top-down para navegador · 15 dias · 3–6 devs

**Pitch:** você é o Professor Turno, dando a última aula do turno da noite. Para prender a atenção da turma, ele coloca os alunos dentro da história que conta — o reino medieval de Aurora e a megacidade cyberpunk de Neo-Aurora — e a história acontece de verdade. Na ação, você comanda 4 alunos-heróis e troca entre eles no meio do combate; na sala de aula, você reescreve a história: escolhe como ela continua e quem entra nela ("Agora… Tati e Jonas, vocês também foram!"), gira a roleta de giz (3 buffs para você, 1 para o vilão) e a party volta diferente. Exagere, e tudo fica mais forte — inclusive o inimigo.

**Controles**

| Ação | Tecla | Alternativa |
|---|---|---|
| Mover / Atacar / Habilidade / Dash | WASD / Clique esq. / Clique dir. / Espaço | Setas / J / K / L |
| **Ir para a aula (tempo)** | **Left Shift** (precisa de Giz cheio) | T · LB |
| **Trocar de aluno (party de 4)** | **Right Shift** (cicla) | E · RB |
| Pausa | P | Esc |

**Core loop:** lutar → trocar de aluno (Right Shift, habilidade de entrada, Troca Perfeita) → limpar sala (Giz, XP, Notas) → escolher caminho no mapa → com Giz cheio, Left Shift → narrar (tag, dupla de alunos que entra, Exagero, Moral oculta) → roleta 3+1 → 2 alunos voltam para a carteira e 2 entram na história → voltar à ação. 3 capítulos (Passado, Futuro, Convergência) com chefe; run de 15–20 min; Estrelas Douradas desbloqueiam melhorias e cenas.

**Escopo do MVP (Dia 6):** os 2 Shifts funcionando · Presente com 6 cenas (2 opções) e roleta 3+1 · 6 Morais · party de 4 com turma de 6 alunos e Entradas · recomposição narrada com nomes · 2 capítulos curtos (um por era) · 3 inimigos + 1 elite · Rei Sem Rosto (2 fases) · 15 buffs + 6 de inimigo · tema musical em 3 arranjos sincronizados · rebind e teclas alternativas · decisão do pipeline (Blender ou à mão) tomada no D2.

**Top-5 riscos**

| Risco | Mitigação |
|---|---|
| Arte: duas eras × turma de 8 | Blender com 3 figurinos por modelo (se o spike passar); tilesets CC0; cortar Tati/Jonas primeiro |
| Conteúdo narrativo demais | Cenas-template com `{a}`/`{b}` e "vocês"; 6 no MVP, 20 na entrega |
| Confusão entre os dois Shifts | HUD espelha o teclado (tempo à esquerda, turma à direita); tutorial contextual; `T`/`E` |
| Buffs ocultos pouco claros | Híbrido: roleta visível + Moral com pistas, reação dos alunos e revelação ao disparar |
| Teclas de Aderência do Windows | Alternativas por padrão, detecção de spam de Shift, auto-pausa no `blur`, aviso no tutorial |

---

## 20. Revisão v1.1 — Mudanças e Falhas Corrigidas

### 20.1 Mudanças pedidas pelo time

| Pedido | Como entrou no GDD | Seções |
|---|---|---|
| Usar o Shift nos mundos de combate para ir trocando os membros da party | Confirmado: **Right Shift cicla pelos 4 alunos** da party (e `1`–`4` trocam direto); Left Shift continua levando ao Presente | 3.3, 14.1, 18.1 |
| Os membros da party são alunos; o professor usa 4 alunos como exemplo | Heróis = alunos (**party de 4, turma de 8**). Cada aluno tem um arquétipo e figurinos de Passado e Futuro; os 4 da party ficam de pé junto à lousa | 3.0, 3.1 (Q4), 5, 9.6, 11.4 |
| Na troca: "Agora… João e Maria, vocês também foram… descobriram…" | A opção narrativa chama uma **dupla pelo nome**; ela entra e os 2 há mais tempo na história voltam para a carteira. Cenas reescritas com duplas; textos-template com `{a}`/`{b}` | 3.1 (Q4), 7.6, 10.5, 14.2, 14.3 |
| Blender e outras ferramentas que melhorem a qualidade | Nova Seção 11.10: ferramentas por área e **pipeline 3D → pixel** no Blender (rig único, 3 figurinos por aluno, script de render), com spike de 2 dias e critério de aprovação | 11.9, 11.10, 16.3, 16.4 |

Efeitos colaterais dessas mudanças, já aplicados: 2 arquétipos novos (Alquimista e Lutador) e 2 Duplas novas; os desbloqueios de herói da meta viraram melhorias (Recuperação, Quarta Opção); novo twist (o anterior, "os heróis são os alunos", deixou de ser segredo); Engajamento máximo passou de 15 para 24; novos riscos R13 e R14.

### 20.2 Falhas encontradas na reanálise e correções

| # | Tipo | Falha na v1.0 | Correção na v1.1 | Seção |
|---|---|---|---|---|
| F01 | Contradição | A regra da party dizia que, sem ninguém fora de cena, ficava o herói de **menor** HP; o parágrafo seguinte dizia **maior** HP | Regra única: saem os 2 há mais tempo na história (empate: menor % de HP) | 3.1 |
| F02 | Lacuna | A party inicial da run não estava definida | 4 voluntários escolhidos na Aula de Abertura (fixos no tutorial) | 3.1, 7.6 |
| F03 | Ambiguidade | Boletim e Abertura eram ambos "visitas gratuitas" seguidas → podiam gerar 2 roletas em sequência | Boletim é só resumo, sem roleta | 3.2.1 |
| F04 | Lacuna | "Salvo pelo Sinal" × Left Shift bloqueado na arena de chefe: não dizia se funcionava | Funciona no chefe; ele mantém HP e fase | 3.2.5 |
| F05 | Lacuna | No Salvo pelo Sinal, a regra "o Protagonista fica" mandava ficar um herói caído | A party inteira é trocada pelos 4 da carteira | 3.2.5 |
| F06 | Número | Relógio +10 min por visita (≈ 8 visitas) nunca chegava às 22:30 do sinal final | O relógio marca o progresso por capítulo | 3.2.3, 9.6 |
| F07 | Número | Nível 10 "antes do chefe final" exigia ~630 XP; a soma por capítulo dá ~520 (nível 9) | Tabela ajustada (nível 10 só com elites e eventos) | 8.1 |
| F08 | Número | Média de 70–90 Notas por capítulo acima do que os orçamentos do Cap. 1 geram (~55) | 50–90, crescendo com o capítulo | 8.1 |
| F09 | Exploit | Enxame (6 corpos, custo 2) rendia 12 de Giz por grupo e podia lotar uma onda inteira | O grupo conta como 1 abate; máx. 1 Enxame por onda | 6.2, 8.4 |
| F10 | Lacuna | O buff Paradoxo adiciona ponteiros, mas a roleta só definia 4 a 90° | 6 ponteiros a 60° | 7.2 |
| F11 | Lacuna | A mesma roleta podia dar o mesmo buff 2×; e não havia saída quando todos os buffs de uma tag/raridade estavam no limite | Sorteio sem repetição + regra de fallback | 7.1 |
| F12 | Design | Morais reaproveitadas em várias cenas podiam ser escolhidas de novo na mesma run sem efeito (escolha "vazia" e invisível) | O sistema não oferece opção com Moral já ativa; exceção: nas aberturas de capítulo, que sempre mostram 3 opções, as vagas que faltarem são completadas com Moral já ativa, por último | 7.3, 7.6 |
| F13 | Inconsistência | Ficha do Vilão com "até 3 ícones", mas um capítulo pode gerar 4–6 buffs inimigos | Mostra os 4 mais recentes + contador | 3.1 (Q5) |
| F14 | Balanceamento | Turma Unida (+10% por aluno vivo) sem limite: com party de 4, daria +40% de redução de dano | Máx. +30% | 7.2 |
| F15 | Código | Comentário dizia "cyrb53", mas a função de hash é FNV-1a | Comentário corrigido | 15.3 |
| F16 | Texto | Pronome inconsistente do Ladino numa cena (corrigido já na v1.0 entregue) | — | 7.6 |
| F17 | Narrativa | O twist "os heróis são os alunos" deixou de ser segredo com a nova party | Novo twist: a etiqueta da caixa de giz foi escrita pelo próprio professor (laço no tempo) | 10.4 |
| F18 | Escala | Com 8 alunos, o Engajamento vai a 24: o bônus da fase 4 do Apagador e o requisito do Final B ficariam errados | +1,25% por ponto (máx. +30%); Final B exige ≥ 16 | 6.3, 10.4 |
| F19 | Escopo | Com a turma de 8, a arte estimada (≈ 264–314 h) passa da capacidade de 2 artistas (≈ 154 h) | Sem "correção" possível no papel: tabela de capacidade por tamanho de equipe, riscos R13/R14 e cortes ordenados | 11.9, 16.4, 16.5 |

**Validações feitas:**

- Os 3 diagramas Mermaid foram analisados com o parser oficial do Mermaid (v10.9.1): **3/3 sem erro** (com controle negativo: um diagrama quebrado de propósito foi rejeitado).
- Somas conferidas: pesos de raridade (100% por coluna), pesos de nós por camada (100), divisão de ondas (40/35/25), fatias da roleta (4 + 4×2 = 12), totais de horas de arte, duração dos loops musicais (16 compassos a 100 BPM = 38,4 s = 1.693.440 amostras; a 128 BPM = 30 s).
- Referências cruzadas entre seções e links do sumário conferidos.

### 20.3 O que continua em aberto

1. **Capacidade de arte (F19):** decidir no D1 entre ter uma 3ª pessoa na arte, Blender + tilesets CC0, ou cortar Tati e Jonas (turma de 6).
2. **Regras da jam:** assets de terceiros e ferramentas de IA (afeta DA-24 e a Seção 11.10).
3. **Spike do Blender (D1–D2):** só depois dele o pipeline de personagens está definido.
4. **Balanceamento:** todos os números (HP, dano, Giz, XP, preços) são estimativas de papel; validar nos playtests do D6, D10 e D12.
5. As **28 decisões assumidas** da Seção 18.1 continuam aguardando validação do time.

### 20.4 Revisão v1.2 — Sinergias

| Mudança | Como entrou no GDD | Seções |
|---|---|---|
| "Duplas de sinergia" viraram **Sinergias** (Par, Trio, Quarteto), cada aluno com um Traço | Novo catálogo (8 Pares, 5 Trios, 2 Quartetos e 2 Extras de Coringa), regras de corrente e hierarquia, Coringas e garantia de 1 Par por run | 3.3.5, 5.3 |
| "Dupla" passa a significar só os 2 alunos que a narração chama | A Sinergia é puro efeito de combate e não é citada na história | 3.0, 5.3 |
| Sinergias saíram da lista de cortes e viraram core | Removidas de 16.5 e incluídas em "Nunca cortar"; agendadas em D5 e D8 | 16.1, 16.3, 16.5 |
| Diário de Classe mostra Sinergias como "????" até a 1ª descoberta | Estrelas por nível: Par 3, Trio 5, Quarteto 10 | 8.2 |
| Save: `diario.duplas` vira `diario.sinergias` | Ajuste de nomenclatura | 15.3 |
