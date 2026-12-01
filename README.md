# SHIFT: Turno da Noite

Roguelite de ação top-down para navegador, feito para a game jam com o tema **SHIFT**.
Design completo em [`GDD_SHIFT.md`](GDD_SHIFT.md). Stack (GDD 15.1, DA-17): **Phaser 3.90 + TypeScript (strict) + Vite**.

## Rodar

```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: lógica pura (RNG, tempo, party, roleta, narração, sinergias, animações, transição)
npm run typecheck  # tsc --noEmit
npm run validate   # valida os JSONs de src/data contra o vocabulário do jogo
npm run build      # validate + typecheck + build em dist/ (base './', pronto para itch.io)
```

Node ≥ 22.6 (o validador roda TypeScript direto no Node).

## O que já está jogável (esqueleto vertical)

Título → **Aula de Abertura** (escolha da era) → narração com dupla chamada pelo nome → **roleta 3+1** com freio no Shift →
cartas de buff + Ficha do Vilão → **ação** (ondas de inimigos) → Giz cheio → **Left Shift** congela o mundo e volta à aula
(transição com dessaturação, aberração cromática, zoom e hue-shift da era; versão suave com "Reduzir flashes") →
**recomposição da party** (regra do GDD 3.1 Q4) → retorno com invulnerabilidade. **Right Shift / E** trocam de aluno
(CD global, Troca Perfeita, Entrada com CD por herói, troca forçada na morte). Party caída → Salvo pelo Sinal (com Giz cheio) ou derrota.

Na **Aula de Abertura** do Cap. 1 o jogador escolhe a equipe: os Voluntários (Dona Cida, Kenji, Lívia e Duda) ou uma de duas equipes
aleatórias com peso para combos (mais sinergias possíveis, mais chance). Nas aberturas do Cap. 2 e 3, a primeira opção mantém a party
e as outras duas chamam uma dupla, que entra na hora com a regra da volta do Presente. Toda opção tem história e Moral. O Cap. 3
abre sempre com a cena da Convergência, que não aparece antes dele.

**Presente com arte (C-12):** cada opção da lousa mostra a medalha da tag, os pontos de Exagero, a palavra-chave sublinhada e, embaixo,
quem entra e quem sai da party ("entra Jonas · sai Kenji"); com o mouse, quem entra sobe e quem sai fica apagado na fileira da turma,
que mostra os alunos de corpo inteiro no traje da era. A roleta tem aro com luzes que andam a cada fatia e piscam ao parar, medalha
em cada fatia e brilho da raridade nas fatias sorteadas. Na revelação, as cartas pintadas (atlas `cartas_buff`) entram de costas e
viram uma a uma, a do vilão por último, nos grupos "A TURMA GANHOU" e "O VILÃO GANHOU"; A/D, as setas ou o mouse mostram o efeito,
Enter pula a animação e, ao guardar, as cartas voam para os cantos. "Reduzir flashes" desliga as piscadas e os flashes. Na HUD, a
party usa as miniaturas da era (atlas `retratos_alunos`, cinza quando o aluno cai) e o painel Turma mostra a ilustração de cada buff.

**Run completa em 3 capítulos:** cada capítulo tem um **mapa ramificado** (5 camadas + chefe, regras da GDD 9.3) gerado pela seed. Salas de
**Combate/Elite** são montadas a partir de templates (obstáculos baixos/altos, spawns, portas) com ondas do **SpawnDirector** (orçamento da
tabela 8.3, pool do 6.4, Enxame = 1 abate, "A Virada" na 3ª onda). Limpar a sala abre a porta → mapa. **Loja**, **Recreio** e **Evento**
(provisório) são resolvidos no mapa; **Sala de Aula** é visita grátis ao Presente. **Chefe** com fases (Left Shift bloqueado) → **Boletim** (revela Morais, zera a Ficha do Vilão) → Cap. 2 na era oposta → Cap. 3 (Convergência: a era inverte a cada
retorno do Presente) → vitória com o **Fim da Aula** (Final A, desenhado a giz).

**Abertura:** a logo da Monkeys Games cai quicando ("Monkeys Games apresenta"), depois a lousa mostra uma linha de giz que
acompanha o carregamento ("Preparando a aula…") e a câmera se afasta da lousa até o menu.
O som do navegador é liberado no primeiro clique ou tecla do jogador.

**Idiomas (inglês e português):** o jogo começa em inglês. A primeira linha da aba Vídeo das Opções, "Language / Idioma", troca
para português e de volta; a escolha fica no save e o jogo recarrega na hora. No menu inicial a troca é direta; durante uma run
(Opções pela pausa), o primeiro toque só mostra em vermelho que a aula de hoje será perdida, e a troca acontece se o jogador
apertar de novo (o aviso some depois de 5 s ou ao mudar de linha). O conteúdo continua
escrito em português nos JSONs de `src/data` e no código; o inglês vem do dicionário `src/data/i18n/en.json`, aplicado nos JSONs
ao carregar (`localized`) e nos textos do código com `tr('...')`. Texto novo que o jogador vê precisa de entrada no dicionário: o
teste `tests/i18n.test.ts` falha se faltar tradução de algum texto dos JSONs ou de algum `tr('...')`, ou se os `{marcadores}` e
os `__destaques__` não baterem.

**Tela inicial:** ilustração da sala (Passado à esquerda, Futuro à direita) com "School Shift" escrito na lousa e o menu no
corredor: Começar a aula, Opções e Créditos (os controles ficam na aba Controles das Opções). Escolher qualquer item dá zoom na lousa e entra na tela; ao voltar, a
câmera faz o caminho contrário e o cursor fica no item de onde o jogador saiu.

**Créditos:** no Título, "Créditos" abre uma tela com a logo da Monkeys Games animada (cai, quica, flutua e pisca; parada com
"Reduzir flashes"), a equipe e o agradecimento. A lista da equipe fica em `src/data/credits.json`.

**Combate (GDD 5.2, 6.2, 6.3):** cada aluno tem ataque, **Habilidade** (clique direito / K, com recarga própria na HUD) e **Entrada**
(Right Shift; +50% na Troca Perfeita) do seu kit. Cada inimigo tem comportamento próprio com telégrafo ≥ 0,4 s: Perseguidor, Atirador,
Investida (sobe de marcha, atordoa ao bater), Enxame, Suporte (escudo nos aliados), Bombardeiro (pavio), Brutamontes (armadura frontal,
giro) e Metamorfo (2 formas, janela vulnerável). Chefes: **Rei Sem Rosto** (Rei → Corte com Estandartes e correntes → Espectro),
**Diretora Nula** (leque e pisão → investida em L com rastro elétrico → Overdrive com lasers e superaquecimento) e **O Apagador**
(varridas e Borrões; Passado → Futuro forçado → Red/Blue, só toma dano do lado que brilha → A Lousa, que encolhe).

**Peso dos golpes (A-09):** todo golpe do jogador congela a ação por um instante (hit-stop de 40 ms no golpe comum, 60 ms no
crítico, 70 ms no abate e 80 ms no abate de elite/chefe; 50 ms quando o aluno toma dano), solta faíscas de giz para o lado
oposto ao golpe (douradas no crítico) e mostra o número de dano acima do inimigo com um "pulo" (maior no crítico, com `!`).
Crítico e abate tremem a tela (desligável em "Tremor de tela"); golpe comum não treme, para o tiro rápido continuar legível.
O congelamento pode ser desligado em "Congelar no golpe" (aba Acessibilidade).
Vários acertos no mesmo quadro (explosão em grupo) dão um congelamento só.

**Efeitos de combate (A-10):** o atlas `fx` entra no combate pela era: poof de giz na troca (FX03), faíscas no impacto (FX05,
lascas no Passado e glitch no Futuro), rastro de golpe nos ataques corpo a corpo (FX06), projéteis do Kenji (flecha/raio), da
Lívia (orbe rúnico/de dados) e a onda sonora do Rafa (FX07), e explosões do tamanho da área de dano (FX08). A Troca Perfeita
tem anel dourado (FX04, desenhado por código, some com "Reduzir flashes") e 2 quadros de congelamento. Os inimigos avisam o
golpe com um cone no chão e a investida com uma seta (FX11). Sem o atlas, cada efeito volta ao desenho por código.

**Buffs e Morais (GDD 7, 15.3):** o `BuffSystem` interpreta os JSONs — passivos, condições de estado (HP < 30%, alunos vivos,
parado, mesmo alvo, alvo controlado, elite/chefe), gatilhos do bus (troca, acerto, crítico, dash, dano, habilidade, abate, sala…)
com efeitos temporários e acumuláveis, cura, escudo, explosão, reflexo, torreta, isca, revive e Déjà Vu. As **Morais** ficam
ocultas e se revelam na 1ª vez que agem (FX14: balão de giz "MORAL DA HISTÓRIA" na HUD, 160×32, contorno riscado em
5 passos e o nome escrito a giz, seguido do "Ahhh!" da turma; usa a chave `fx14_balao_moral` do atlas `fx` quando a arte
existir, em qualquer densidade); no Presente aparecem a pista, o ✓ das já descobertas
(Diário), a reação dos alunos no hover e o rabisco do ícone na lousa; o Boletim revela as que não dispararam. A **Coleção de
cartas** (tecla C ou B, menu de pausa e título; abre também no mapa e na sala de aula) mostra os 25 buffs da turma e os 10 do
vilão: os da turma ficam em seções por raridade (Comum, Raro, Épico e Lendário), cada uma mais decorada que a anterior; os
que ainda não apareceram ficam com o verso e "???", e os que já saíram mostram a carta com raridade, tag e descrição (os do
vilão com os 4 valores de raridade). O que foi visto fica salvo entre aulas. Os **buffs do
vilão** valem no mundo: dano, HP de elite, Blindagem (barra cinza), projéteis, velocidade, Emboscada, Regeneração, Juramento,
Explosivos e Maldição do Giz, com aura (FX10): contorno de 1 px na silhueta do inimigo na cor da tag (alterna entre as
tags ativas) e a forma de cada tag sobre a cabeça (▲ Bravura, ■ Engenho, ◆ Astúcia, ● Coração, x Caos), para não depender
só da cor. **Escrita a giz (FX12):** a fala do professor no Presente, o nome da Sinergia sobre o aluno e o balão de Moral
aparecem letra a letra, com pó de giz caindo da ponta.

**Sinergias (GDD 3.3.5, 5.3):** trocar de aluno na ordem certa, até 2 s depois da Habilidade ou da Entrada de quem sai, dispara um
**Par** com efeito no combate: Gelo Quebrado, Alvo Marcado, Cobertura, Campo Minado, Coquetel no Ringue e Alvo Parado. Os Coringas
**Seu Bené** (Reforço) e **Rafa** (Compasso) formam Par com qualquer aluno, não quebram a corrente e se acumulam. Cada sinergia tem
recarga de 4 s; ir ao Presente ou trocar por morte cancela a corrente. A narração nunca oferece uma dupla que deixaria a party sem Par.
Encadeando trocas (cada uma em até 2 s da anterior, na ordem A → B → C) saem os 5 **Trios** (Muralha de Gelo, Cerco Fechado, Zona de
Abate, Estilhaço, Linha de Montagem) e os 2 **Quartetos** (Ciclo Completo, que é a party do tutorial, e Reação em Cadeia); um Trio
completado com um Coringa na corrente dispara o **Extra** dele (Reforço Total ou Compasso Total). Os níveis disparam em ordem
Par → Trio → Quarteto e somam bônus, cada sinergia 1× por corrente. Feedback: nome a giz por nível, anel branco/azul/dourado (ícone
fixo com "Reduzir flashes"), elo entre os retratos e acorde sintetizado que cresce com o nível. A 1ª descoberta de cada sinergia
fica no save (`diario.sinergias`) e rende Estrelas (Par 3, Trio 5, Quarteto 10).

**Menu de Opções** (Título e pausa): abas Vídeo (preencher, que ocupa a janela toda com zoom inteiro e mostra o entorno da sala, ou escala inteira, com bordas; resolução interna, tela cheia, FPS), Áudio (volumes),
Controles e Acessibilidade. Lousa cheia com abas em etiqueta, faixa na linha escolhida, barra de volume, chave liga/desliga e teclas
desenhadas; Esc fecha. Nova opção é uma linha em `src/config/options.ts`.

**Acessibilidade (A-14, GDD 14.1, 14.3, 14.4):**
- **Troca de teclas** na aba Controles: Enter captura a próxima tecla, ←→ escolhe a tecla principal ou a alternativa, Backspace apaga,
  Esc cancela. Tecla que já é de outra ação troca de lugar com ela (com aviso). "Restaurar padrão" volta tudo. As teclas ficam no save.
- **Modo uma mão:** tudo do lado esquerdo do teclado (Q aula, E trocar, R habilidade, F ataca com mira automática, Espaço dash,
  G interage). As teclas travadas por ele aparecem apagadas na aba Controles.
- **Filtro de daltonismo** (Protanopia, Deuteranopia, Tritanopia): shader que corrige as cores da tela inteira.
- **Reduzir flashes** e **Tremor de tela**, já respeitados pela transição, sinergias e câmera.
- **Congelar no golpe:** desliga o hit-stop dos golpes e do dano no aluno; números, faíscas e tremor continuam.
- **Dicas do tutorial** (desligáveis): "WASD move · J ataca" ao entrar na sala, a tecla de trocar perto dos retratos depois da 1ª
  morte de inimigo, "Giz cheio! Volte para a aula." e "freia a roleta" na sala de aula. Cada dica some quando o jogador faz a ação e o
  aprendizado fica no save. Trocar de aluno com o Giz cheio e a sala limpa lembra que Shift da esquerda é tempo e o da direita é turma.
- As teclas mostradas no Título, na HUD e nas dicas vêm das teclas atuais (com o nome da tecla no layout do teclado do jogador).
- **Janela de controles:** nas telas jogáveis (Opções, Aula de Abertura e cada etapa da sala de aula, mapa e seus painéis,
  combate, chefe e pausa; o Título não tem janela) a margem esquerda mostra só os controles que valem ali, lidos das teclas atuais (inclusive no modo uma mão).
  O que a tela já escreve (escolha da era e da história, que agora aparece na lousa, freio da roleta, guardar as cartas, voltar para a história, caminho do mapa, rodapé das Opções, "Esc
  continua" da pausa) não se repete na janela; no combate e na sala do chefe ela lista todos os controles.
  Em combate ela fica no pé da coluna esquerda, abaixo da Ficha do Vilão, sem entrar na arena. **H** (ou **/**) oculta e mostra; oculta,
  sobra só "H · Controles". O estado fica no save e também é uma chave em Acessibilidade.
- **Guias de cada tela:** na primeira vez em cada parte abre um cartão a giz curto (A aula, A roleta, As cartas, O mapa com a legenda
  dos círculos, Salas de combate, Buffs da Turma e da Ficha do Vilão, O chefe). Enter, Espaço, clique ou Esc fecham; **G** (ou **I**)
  reabre o guia da tela a qualquer hora, inclusive na pausa. Enquanto o cartão está aberto, as cenas de baixo ficam paradas. Seguem a
  opção "Dicas do tutorial" e "Reduzir flashes" (sem fade).

**Música adaptativa (A-11, GDD 12.2, 15.5):** o tema toca em 5 camadas sincronizadas (Presente, Passado, Futuro e as duas de
combate), que começam no clique "Clique para começar a aula" e só trocam de volume. No Left Shift o crossfade de 250 ms para o
Presente termina no instante em que a sala de aula aparece; no retorno volta para o arranjo da era. A camada de combate da era (A-13:
M04 no Passado, M05 no Futuro) entra em 500 ms quando a sala de combate, elite ou chefe começa e sai em 2 s quando a sala é limpa ou o
chefe cai; ela troca junto com a era, sai no Left Shift e volta no retorno se a sala ainda tiver inimigos. Os stems M01 a M05 colocados em
`public/assets/audio/music/` entram sozinhos (o nome do arquivo só precisa começar pelo ID, ex.: `M02_cronica_passado.ogg`); camada
sem OGG usa o arranjo sintetizado em código (`docs/MUSICA.md`).

Os 8 alunos já têm sprites de combate nas duas eras (Passado e Futuro), feitos no Blender e montados no Aseprite. O
Esqueleto Recruta (E01), o Goblin Besteiro (E02) e o Javali Corrompido (E03) do Passado também já têm arte, assim como as
versões do Futuro (Androide de Patrulha, Drone Vigia e Motoqueiro Neon): andam, avisam o ataque (golpe, mira ou investida),
atacam, ficam atordoados (javali e motoqueiro) e caem ao morrer. Os demais inimigos comuns e os elites também têm arte nas
duas eras: Ratazanas e Nanobots (E04), Monge Encapuzado e Hacker de Gangue (E05, erguem o cajado ou o tablet ao dar escudo),
Alquimista Louco e Drone Kamikaze (E06, pavio aceso antes de explodir), Cavaleiro Negro e Mecha Executor (EL1, combo de 3
golpes e giro) e Lobisomem e Polímero T-Líquido (EL2, forma humanoide que atira e forma fera que investe, com a
transformação entre elas). Todos ficam atordoados e caem ao morrer. Os chefes O Rei Sem Rosto (Passado) e A Diretora Nula
(Futuro) têm arte própria em cada fase, com o dobro do tamanho de um aluno: o Rei troca de rei para o trono e depois para o
Espectro; a Diretora troca a cor das luzes a cada marcha e trava, soltando vapor, quando superaquece. O Apagador, chefe do
capítulo 3, é uma figura de pó de giz com um apagador no lugar do rosto, uma vez e meia maior que os outros chefes: muda de cor
a cada fase (giz quente, ciano frio com falhas, um braço quente e outro frio no Red/Blue Shift e verde de lousa no fim), ergue
o braço antes de cada varrida e abre os braços ao invocar os Borrões. A arena do Passado escurece
a cada camada do capítulo (guarda, masmorra, catacumbas e sala do trono com braseiros e tapete) e
está em vista 3/4 a 30 graus, com parede de fundo alta, tochas animadas com poças de luz e brasas, estandartes, caixotes,
barris, sombra nos pés dos personagens, quem passa atrás de pilares e caixotes fica encoberto e desgaste no chão concentrado perto das paredes (sem tremulação com "reduzir flashes"). A arena do Futuro (Neo-Aurora) usa a mesma
composição num terraço de prédio da cidade cyberpunk: horizonte de prédios com janelas e letreiros, outdoors holográficos da Omnis,
parapeito com grade e postes de neon, cidade iluminada lá embaixo, chão de lajes molhadas, ar-condicionado, jardineiras, barreiras
e torres de letreiro; a luz muda de cor a cada clima (ciano, violeta, alarme vermelho e magenta na sala da Diretora, com passarela
iluminada). O Left Shift troca a arena inteira. A câmera mostra a arena inteira com moldura de pedra (Passado) ou metal (Futuro); embaixo fica a barra da
party (retrato com os quatro estados, vida em números e barra de vida), com o Giz à esquerda e a Habilidade à direita; nas laterais ficam o
capítulo, a Ficha do Vilão e os buffs da turma, sem cobrir a arena. O resto da
arte e o áudio ainda são placeholders gerados em código (`PreloadScene`). Atlas do Aseprite (PNG + JSON) colocados em
`public/assets/atlases/` entram sozinhos e substituem os placeholders de heróis, inimigos e chefes (convenção de nomes em
`docs/WORKFLOW_EQUIPE.md`, seção 1).

## Estrutura

```
src/
├─ main.ts                 config do Phaser, foco do canvas, Shift+clique
├─ config/                 constants.ts (vocabulário: eras, tags, raridades, gatilhos), balance.ts (todos os números), binds.ts
├─ core/                   sem Phaser — testável no Node
│  ├─ EventBus.ts          pub/sub tipado · events.ts = catálogo de eventos (GDD 3.2.2 / 3.3.2)
│  ├─ TimeStateMachine.ts  estado global de tempo: tabela estado × evento (GDD 3.2.2)
│  ├─ RunState.ts          dados serializáveis da run
│  ├─ Rng.ts               mulberry32 + FNV-1a, streams nomeados por seed
│  ├─ InputManager.ts      Left/Right Shift por KeyboardEvent.code, sem repeat, Teclas de Aderência (GDD 15.4)
│  ├─ SaveManager.ts       localStorage versionado com fallback em memória (v2: `diario.duplas` virou `diario.sinergias`)
│  ├─ synergyJournal.ts    registro de descoberta das sinergias e estrelas por nível
│  ├─ synergyChime.ts      notas do acorde das sinergias por nível
│  ├─ AudioDirector.ts     stems sincronizados + crossfade com atraso
│  ├─ musicCues.ts         atraso do crossfade na saída do Left Shift e busca dos OGG pelo ID (M01–M05)
│  ├─ Telemetry.ts         log local de playtest (`F9` ou `shiftTelemetry.dump()` no console)
│  ├─ animations.ts        nomes das animações do atlas e escolha por ação e direção
│  ├─ timeTransitionFx.ts  curvas da transição do Left Shift (dessaturação, aberração, hue)
│  ├─ combatJuice.ts       peso do golpe: hit-stop, tremor, faíscas e tamanho do número por tipo de acerto
│  ├─ logoMotion.ts        queda, flutuação, sombra e piscada da logo nos créditos
│  ├─ boardZoom.ts         conta do zoom da câmera na lousa da tela inicial
│  ├─ introTimeline.ts     tempo da abertura e progresso da linha de giz do carregamento
│  ├─ bossHealth.ts        fração da barra de vida do chefe (0 quando o golpe final passa do HP)
│  ├─ reportCard.ts        os 3 números do Boletim (Salas, Abates, Notas)
│  ├─ shopPurchase.ts      regra da compra na Loja: cada item uma vez por visita, Notas suficientes
│  ├─ runEnding.ts         último capítulo e qual final aparece (Fim da Aula ou derrota)
│  ├─ countLabel.ts        número com a palavra no singular ou plural ("1 moral", "2 morais")
│  ├─ numberFormat.ts      números em pt-BR: vírgula decimal, segundos ("1,5 s") e porcentagem
│  ├─ textTemplate.ts      preenche as {chaves} dos textos dos JSONs
│  ├─ combatFx.ts          nomes das animações do atlas `fx` por era, posição do smear, escala da explosão, ponta da seta
│  ├─ enemyAura.ts         aura do buff do vilão (FX10): cor da tag no tempo, contorno de 1 px, profundidade e forma das tags
│  ├─ chalkWriting.ts      escrita a giz (FX12): quantas letras já apareceram, texto sem deslocar o layout, ponta do giz e pó
│  ├─ moralBalloon.ts      balão de Moral (FX14): tamanho 160×32, escala da arte, contorno com rabicho e tempo de leitura
│  ├─ areaFx.ts            catálogo dos sprites de ataque e área FX15–FX39: chave do atlas, tamanho do quadro e escala pelo raio
│  ├─ areaFxRadii.json     raio desenhado de cada sprite de área, gerado pelo build_area_fx.py
│  ├─ displayLayout.ts     contas de escala e resolução interna (zoom inteiro que preenche a janela)
│  ├─ hudLayout.ts         enquadramento da arena com os gaps, regiões da HUD, posição e estado de cada card da party
│  ├─ hudLists.ts          listas de buffs da turma e da Ficha do Vilão nas colunas laterais, grade de ícones dos buffs
│  ├─ cardReveal.ts        tempo da revelação das cartas (entrar, virar, vilão por último) e posição e escala de cada carta
│  ├─ rouletteLights.ts    quais luzes do aro da roleta estão acesas a cada fatia
│  ├─ listLabel.ts         lista "A, B e C", cartas ganhas e quem entra ou sai da party na opção da lousa
│  ├─ keywordLine.ts       em que linha e depois de qual trecho fica a palavra-chave da opção quebrada em linhas
│  ├─ arenaTiles.ts        qual tile do TS01/TS02/PR01 vai em cada célula da sala e do entorno
│  ├─ arenaMood.ts         clima da arena pela profundidade: guarda, masmorra, catacumbas e sala do trono
│  ├─ arenaMoodDecor.ts    tochas acesas/apagadas, correntes, velas, ossos e tapete de cada clima
│  ├─ arenaTheme.ts        tema da arena por era: atlas de cada peça, cor da luz por clima, faíscas e estilo da cintilação
│  ├─ futuroRooftop.ts     terraço do Futuro: horizonte de prédios, parapeito, borda da laje, céu e cidade lá embaixo
│  ├─ futuroExtras.ts      neon e máquinas do Futuro: anel de neon no chão, setas, emblema central, vapor e máquinas
│  ├─ arenaDecor.ts        tochas e estandartes da parede de fundo e decalques do chão (PR05), por regras de composição
│  ├─ cellHash.ts          sorteio determinístico por célula, usado pelos tiles e pela decoração
│  ├─ depthSort.ts         ordem de desenho pela altura dos pés (quem está mais embaixo fica na frente)
│  ├─ bodyAnchors.ts       corpo de dano a partir dos pés, ponto de saída dos ataques e altura de voo dos tiros
│  ├─ teamDraw.ts          sorteio ponderado das equipes da Aula de Abertura
│  ├─ keyBindings.ts       troca de teclas, modo uma mão e saneamento das teclas do save
│  ├─ interruption.ts     quando um controle (atordoar, congelar, pausa) cancela o preparo do ataque do inimigo
│  ├─ keyNames.ts          nome de cada tecla na tela (segue o layout do teclado)
│  ├─ colorFilters.ts      matrizes de cor dos filtros de daltonismo
│  ├─ onboarding.ts        quando cada dica do tutorial aparece e some
│  ├─ onboardingHints.ts   texto, tecla e posição de cada dica
│  ├─ controlsPanel.ts     controles de cada tela (contexto), teclas atuais por ação e lugar da janela de controles
│  ├─ cardCollection.ts    cartas da Coleção: "???" das não vistas, descrição, contagem, grade e foco
│  ├─ screenGuides.ts      guias de cada tela: quais abrem sozinhos, páginas com as teclas atuais, legenda do mapa e guias vistos
│  ├─ locale.ts            idiomas (inglês padrão), tradução pelo dicionário, campos dos JSONs que não se traduzem, idioma do save
│  ├─ i18n.ts              idioma atual lido do save, `tr()` para os textos do código e `localized()` para os JSONs
│  └─ services.ts          serviços globais + sessão da run
├─ systems/                PartySystem, GizMeter, RouletteSystem, NarrationSystem, BuffSystem (interpretador), EnemyBuffs,
│                          MapGenerator (grafo 9.3), SpawnDirector (8.3/8.4), RoomBuilder (Phaser: monta a sala do template),
│                          ArenaPainter (desenha a arena de cada era: Passado com TS01, TS02, PR01, PR04 e PR05; Futuro com TS03, TS04, PR02, PR06 e PR07),
│                          ArenaLighting (escurecimento, poças de luz das tochas, brilho e brasas),
│                          FuturoExtras (emblema holográfico, vapor, máquinas animadas e pulsos de luz no anel de neon),
│                          ArenaFrame (moldura de pedra ou metal em volta da arena, por era),
│                          SynergySystem + SynergyEffects (sinergias e seus efeitos), SynergySfx (acorde em WebAudio),
│                          AtlasLoader (atlas do Aseprite),
│                          TimeTransitionFx (efeito da transição na câmera), ColorFilterFx (filtro de daltonismo nas cenas),
│                          HitStop (congela física e relógio da cena),
│                          MusicPlayer (carrega os OGG ou sintetiza as camadas, volume e aba oculta),
│                          lineupPreview (quem entra e quem sai da party em cada opção da lousa)
├─ combat/                 Arena (dano, status, projéteis, zonas, lasers, telégrafos) · kits.ts (os 8 kits do GDD 5.2)
│                          AreaFx (toca os sprites FX15–FX39 e cai no desenho por código quando a arte não existe)
│                          · CombatJuice (números de dano, faíscas de impacto, pedidos de hit-stop e tremor)
│                          · CombatFx (sprites do atlas `fx` com fallback por código) · Telegraphs (linha, círculo, retângulo, cone, seta)
│                          · EnemyAura (contorno na cor da tag e formas sobre os inimigos com buff do vilão; anéis sem WebGL)
├─ entities/               Hero (um corpo, troca o def no Right Shift), Enemy (atributos e status),
│                          SpriteAnimator (animação do atlas ou placeholder, caixa de colisão fixa; heróis de 64 px em escala 0,5)
│                          GroundShadow (sombra nos pés de heróis e inimigos), HeroOverlays (escudo, carga e bolha sobre o aluno)
│  └─ behaviors/           um comportamento por inimigo: basic (E01–E06), elites (EL1, EL2), bosses (B1–B3)
├─ scenes/                 Boot, Preload, Title, Classroom (Presente), World (ação), Hud, Map, Boletim, RunEnd, Options, Credits (logo da Monkeys animada e equipe),
│                          Controls (por cima de tudo: janela de controles e cartões de guia), Collection (Coleção de cartas)
├─ shaders/                pipelines de WebGL (aberração cromática da transição, ColorFilterPipeline do daltonismo)
├─ ui/                     texto "a giz", relógio da aula (GDD 9.6), menus navegáveis, opções de vídeo, synergyFeedback (anel e ícone),
│                          keycapHint (balão de dica com a tecla desenhada), optionWidgets (barra, chave e teclas das Opções), pauseOverlay (quadro da pausa),
│                          chalkDoodles (sino, rachadura, estrela e giz desenhados), chalkWriter (texto escrito a giz com pó),
│                          moralBalloon (balão "MORAL DA HISTÓRIA", arte do atlas ou riscado por código), warningPlate (aviso em placa vermelha sobre painéis),
│                          titleBackdrop (ilustração da tela inicial), boardTransition (zoom na lousa ao entrar e sair das telas do menu),
│                          introSequence (abertura do jogo), partyBar (cards da party: retrato com estado, vida em números, barra de vida, tecla e anel de recarga), bossBar (barra do chefe: placa com o nome, vida e marcadores de fase por era), hpFill (preenchimento estilizado das barras de vida), raritySection (seções por raridade da Coleção),
│                          studentThumbnail (miniatura do aluno na HUD, normal ou caído), studentFigure (aluno de corpo inteiro na sala de aula),
│                          rouletteWheel (aro, fatias com medalha, centro e luzes da roleta), wheelGlow (brilho das fatias sorteadas e pó de giz no freio),
│                          buffCard (carta de buff: verso, frente, virar, foco e voo), cardRevealStage (revelação das cartas: grupos, foco, pular e guardar),
│                          buffGrid (grade de ícones dos buffs no painel Turma),
│                          controlsWindow (janela de controles e aba "H · Controles"), guideCard (cartão a giz dos guias)
└─ data/                   heroes, buffs, morals, enemyBuffs, enemies, bosses, synergies, credits, endings (.json) + scenes/*.json (cenas narrativas)
                           + lines (falas do Professor e da turma), map (nós, Loja, Recreio, Evento), tutorial (dicas, controles e guias) (.json)
                           + rooms/*.json (templates de sala 30×17 tiles: 6 de combate, arena, vazia)
                           + i18n/en.json (dicionário português → inglês de todos os textos do jogo)
tests/                     Vitest (setup/portugueseLocale.ts roda os testes em português; i18n.test.ts confere o inglês)
tools/validate-data.ts     roda no build
public/assets/             atlases/ (lidos automaticamente no build), tilemaps/, audio/, fonts/ (ainda vazios)
```

**Princípio (GDD 15.3):** o estado da run fica em `RunState`; **sistemas** mudam o estado e emitem eventos; **cenas** só desenham
e capturam input. Novas cenas narrativas: basta soltar um `.json` em `src/data/scenes/` (o validador confere `{a}`, `{b}`, `__pista__` e a Moral).

## Próximos passos (por área do GDD)

| Área | Falta | GDD |
|---|---|---|
| Salas | trocar os templates JSON por `.tmj` do Tiled (`RoomBuilder` já separa colisão e pele); tilesets do Futuro (TS03/TS04, B-09; o Passado já usa TS01/TS02); chegar a 12 layouts; perigos, coberturas destrutíveis e interativos por era; salas Pequena/Grande com câmera que segue | 9.4–9.5 |
| Mapa | eventos reais (6 × 2 eras), itens restantes da loja (Página Arrancada, Apagador, Bilhete), escolha de 3 buffs após Elite, limite de elites por capítulo (6.4) | 7.5, 9.2 |
| Inimigos | VFX próprios dos buffs do vilão além da aura (coroa de elite, linhas de vento, partículas de Regeneração); animações de ataque dos inimigos ligadas aos comportamentos; pathfinding em volta de obstáculos; gamepad | 6, 7.4 |
| Heróis | tela do Diário com as sinergias como "????" (meta-progressão); Nível da Lenda (8.1); números das sinergias a calibrar no playtest | 5.3, 8.1, 8.2 |
| Buffs | Apagador (consumível) e o resto da loja; Morais ainda sem efeito visual próprio além do balão; arte do balão FX14 (`fx14_balao_moral`); balancear valores | 7.4, 7.5 |
| Presente | Atenção da turma, reações no hover, Diário de Classe, nível da Lenda (XP já é contado) | 5.5, 3.1 Q3, 8.1 |
| Meta | Estrelas Douradas, Sala dos Professores | 8.2 |
| Acessibilidade | teclas da sala de aula (frear, escolher opção) ainda fixas, fora da troca de teclas | 14.1 |
| Feedback | traço de giz da transição (FX02), VFX das sinergias (A-12), faixas M01–M05 em OGG (C-03), SFX | 3.2.3, 12, 13 |

## Pontos para o time decidir

- **Inglês como padrão e termos traduzidos:** o jogo abre em inglês por causa da Game Off. Notas viraram "Grades", Giz "Chalk",
  Recreio "Recess" e Professor "Teacher"; os nomes dos alunos, de Aurora e de Neo-Aurora ficam iguais. As Morais (ditados
  populares) foram trocadas por ditados ingleses equivalentes, e as palavras-chave das cenas foram traduzidas junto, mantendo o
  `__destaque__`. Na revisão, duas foram ajustadas para a pista casar com o ditado: M02 virou "Slow and steady wins the race" com a
  pista "__slow and steady__" na ponte (antes "firm"), e M05 virou "Hoist by his own petard" (a pista continua "swapped the goblets").
  O vínculo entre pista e Moral é pela id, então mudar o texto não quebra o jogo.

- **Lista fechada de gatilhos/efeitos (GDD 15.3) não cobre o catálogo 7.2.** Acrescentei e marquei com `(+)` em `config/constants.ts`:
  gatilhos `player:skill` (B09) e `party:heroDown` (B19); efeitos `spawnDecoy` (B14), `revive` (B19) e `selfDamage` (B23).
- **Equipes da Aula de Abertura (DA-29 e DA-33, já no GDD):** o peso de cada equipe aleatória é 1 + 1 por sinergia possível
  (`BALANCE.party.openingTeamBaseWeight` e `openingTeamWeightPerSynergy`); equipe sem nenhum Par tem peso 0. A opção "Party da última
  vitória" espera o caminho jogável até o chefe final e o balanceamento: até lá, a vaga é uma segunda equipe aleatória. A história de cada equipe cita 2 alunos dela, de
  preferência os que gostam da tag da opção. A Moral vale para a party inteira até o fim da run; toda abertura mostra 3 opções e,
  se faltar história com Moral nova, completa com uma de Moral já ativa (que não dá Moral nova).
- **Janela de controles e guias (sem definição no GDD):** H mostra e oculta a janela (alternativa /), G abre o guia da tela
  (alternativa I, porque G é o interagir do modo uma mão); as quatro são remapeáveis na aba Controles. Numa layout ABNT2 a tecla
  física do `/` americano é o `;`, e a janela mostra `;`. A janela fica na margem esquerda em todas as telas; o estado oculto e os
  guias vistos ficam no save. No primeiro combate os guias Salas de combate e Buffs abrem juntos, em duas páginas.
- **Left Shift no mapa:** o mapa não é "ação", então o Left Shift só funciona dentro das salas (inclusive depois de limpas, antes de sair).
- **Salas por enquanto em JSON**, não em Tiled: só 6 layouts de combate, então eles se repetem quando um capítulo tem mais de 6 salas de combate (a regra 9.3 pede 12 layouts).
- **Interpretações de buffs** (GDD ambíguo): Segunda Chance revive 1× por aluno por capítulo; o Pacto do Giz cobra HP só no Left Shift
  voluntário que deu certo; Explosivos do vilão só ferem outros inimigos com a M05; "Quem procura acha" vale nos eventos do mapa.
- **Juice de combate (A-09), números que o GDD não define:** a faixa de 40–80 ms foi dividida por peso do golpe (comum, crítico,
  abate, abate de elite/chefe); o aluno tomando dano também congela 50 ms; golpe comum não treme a tela; depois de um congelamento,
  golpes iguais ou mais leves esperam 120 ms para congelar de novo (abate sempre passa). Tudo em `BALANCE.combatJuice`.
- **Efeitos de combate (A-10):** o atlas `fx` não trouxe o FX04, então o anel da Troca Perfeita segue desenhado por código; os
  "2 quadros de hit-stop" da Troca Perfeita (GDD 3.3.1) viraram 33 ms (`BALANCE.partySwap.trocaPerfeitaHitStopMs`, desligável em
  "Congelar no golpe"). A onda sonora do Rafa é um sprite que percorre o cone do golpe; o frasco da Tati e a torreta não
  têm sprite no FX07 e continuam no placeholder; o ricochete reaproveita a arte do tiro que quicou. Projéteis com arte mantêm a
  caixa de colisão do placeholder. Os efeitos só crescem em escala inteira, para os pixels da arte não ficarem desiguais: a
  explosão de raio 40 (80 px de dano) é desenhada com 96 px. Frames de 64 px no FX08 (B-06) deixariam o desenho mais perto da
  área de dano.
- **Camadas de combate (A-13), leitura do GDD 12.2:** "sai 2 s após limpar" virou um fade de 2 s que começa no instante em que a
  sala é limpa (ou o chefe cai), e não uma espera de 2 s antes de sair. Os tempos ficam em `COMBAT_IN_MS` e `COMBAT_OUT_MS`
  (`src/systems/MusicPlayer.ts`).
- **Turma de 8 vs. 6** (F19): o corte fica em `TURMA`, em `src/data/content.ts`.
- **Sinergias (A-18), números que o GDD não define:** Coquetel no Ringue dura 3 s como os outros Pares; o Reforço vale por 3 s depois
  de usar a Habilidade (cobre o tiro carregado do Kenji) e não afeta áreas de dano direto; "envenenado" é uma marca de 3 s nos
  inimigos atingidos pela Tati (ela não aplica veneno); Alvo Parado conta qualquer atordoamento. Valores em `src/data/synergies.json`.
- **Trios e Quartetos (A-19), leituras do GDD:** "atordoado" agora é só o atordoamento de golpe (Queda, Agarrão, Cobertura), não o
  tranco de 90 ms do empurrão; Muralha de Gelo e Zona de Abate duram 1 s (valem para a Entrada que acontece na troca), Estilhaço e
  Linha de Montagem 3 s; Cerco Fechado substitui o +25% do Alvo Marcado por +40% (não soma); Linha de Montagem explode inimigos
  envenenados **ou** atordoados e dá a eles o bônus de Alvo Parado; o Estilhaço descongela o alvo para não repetir; "as Entradas
  dispensam o CD global" do Ciclo Completo virou trocas sem CD global por 6 s; Reação em Cadeia vale para explosões e poças do
  jogador (não para as ondas de impacto da Cida e do Jonas); Compasso Total soma com o Compasso de quem entrou (+50% para ele) e o
  "+50% de raio ou alcance" vale para a onda da Cida (Muralha), o alcance da Rajada (Cerco) e as explosões dos outros Trios. O Extra
  de Coringa conta se o Coringa passou pela corrente em qualquer ponto antes do Trio fechar.
- **Acessibilidade (A-14), escolhas que o GDD não define:** o filtro de daltonismo vale para o jogo inteiro, não só para a HUD; no
  modo uma mão o ataque fica no F (com mira automática) e Interagir passa para o G; as dicas do tutorial seguem o fluxo atual do jogo
  (aparecem quando a situação acontece) em vez do roteiro de segundos do GDD 14.3; Esc, Tab, Ctrl, Alt e F5/F11/F12 não podem ser
  usadas na troca de teclas.
