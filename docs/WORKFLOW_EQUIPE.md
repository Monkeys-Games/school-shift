# Workflow da equipe — SHIFT: Turno da Noite (3 pessoas)

> Base: GDD 16.2 (papéis), 16.3 (cronograma de 15 dias) e 16.5 (cortes).
> Ponto de partida: a estrutura jogável já existe (run completa de 3 capítulos com placeholders, commit `28f9e75`).
> Produto final: **estrutura + animações + VFX + música/SFX, tudo integrado e polido.**

---

## 1. Quem faz o quê

| Pessoa | Papéis do GDD | Dono de | Ferramentas |
|---|---|---|---|
| **A — Programação** (Lucas Vieira e Henrique Dias) | R1 Tech Lead + R2 Sistemas | Código do jogo, menu de opções/resolução, integração de assets, shaders de VFX, AudioDirector, build e deploy | VS Code, Claude Code, Phaser 3, Vitest |
| **B — Arte** (Lucas Nery) | R3 Personagens + R4 Mundo/UI/VFX | Sprites e animações (alunos, inimigos, chefes), tilesets, sala de aula, HUD final, sprites de VFX | Blender + MCP do Blender, Aseprite + MCP `diivi/aseprite-mcp`, Tiled, free-tex-packer |
| **C — Áudio, UX e QA** (Vinicius Cordeiro) | R5 Narrativa/UX + R6 Áudio/QA | Música (M01–M15), SFX, textos, layout dos menus, playtests, checklist de compatibilidade | Reaper ou LMMS + Surge XT, ZzFX, Figma |

**Regras de handoff**
- **B → A:** sprites entram em `public/assets/atlases/` como atlas do Aseprite (PNG + JSON), com tags de animação no padrão `aluno_cida_passado_walk_down` (GDD 11.x). A não precisa abrir o Aseprite para integrar.
  - **Basta copiar** `<nome>.png` + `<nome>.json` para a pasta: o jogo descobre o atlas sozinho (no `npm run dev` a página recarrega). Sem atlas, ficam os placeholders.
  - **Chave da animação:** `<prefixo>_<acao>[_<dir>]`, tudo em minúsculas (mesma convenção do `docs/docCharArt/LISTA_ANIMACOES.md`). Heróis: `aluno_<id>_<era>` (ex.: `aluno_cida_passado`); inimigos: `inimigo_<id>_<era>` (ex.: `inimigo_e01_futuro`); chefes: `chefe_<id>_f<fase>` com o id do código e a fase a partir de 1 (ex.: `chefe_b1_f2_trono`).
  - **Ações:** qualquer nome vale (`charge`, `cast`, `golpe`...). Heróis: `idle`, `walk`, `attack`, `skill`, `entry`, `death`, `dash` e `skill_hold` (em loop enquanto segura o Bloqueio ou a carga do tiro). Repetem: `idle`, `walk`, `stunned`, `skill_hold`, `trono`, `espectro`, `superaquecer`, `vulneravel`; as demais tocam uma vez. Se a fase de um chefe não tiver `idle`, o jogo usa a animação em loop da fase (ex.: `trono`). **Direções:** `down`, `up`, `side` (olhando para a direita; a esquerda é espelhada). Se exportar 4 direções (spike, GDD 11.10), `left` e `right` próprios têm prioridade e não são espelhados. Ações sem direção (ex.: `inimigo_e01_passado_walk`) também valem e são espelhadas para a esquerda.
  - **Duas formas de exportar:** frames nomeados `<chave>_<n>` (Aseprite: `--filename-format "{tag}_{tagframe}"`) **ou** tags do Aseprite com o nome da chave. A duração de cada frame do Aseprite é respeitada; sem duração, 10 fps.
  - **Tamanho:** a arte entra na escala 1 (32×32 heróis, 16×16 inimigos comuns, 64×64 chefes…). A caixa de colisão não muda quando a arte entra.
  - **Efeitos (atlas `fx`):** o jogo procura `fx03_poof`, `fx05_<era>_faiscas`, `fx06_smear_<down|up|side>`, `fx07_<era>_<flecha|raio|orbe_runico|orbe_dados|onda_sonora>` e `fx08_<era>_explosao` (`<era>` = `passado` ou `futuro`). Os sprites apontam para a direita; o jogo gira. Efeito que faltar continua desenhado por código.
- **C → A:** músicas em OGG em `public/assets/audio/music/`, todos os stems com o mesmo número de amostras (GDD 12.2). SFX em `public/assets/audio/sfx/` com o nome do evento (ex.: `sfx_giz_poof.ogg`).
- **A → B/C:** a `main` é publicada no GitHub Pages a cada merge; B e C testam os próprios assets *no jogo*, não só no editor.

---

## 2. Fluxo de trabalho (git e quadro)

1. **Quadro** (GitHub Projects ou Trello) com colunas `Backlog → Esta fase → Fazendo → Revisão → Feito`. Cada task abaixo vira um card com o ID (`A-01`, `B-03`…).
2. **Uma branch por task:** `feat/a-01-menu-opcoes`, `feat/b-03-cida-passado`, `feat/c-03-musica-m01`.
3. **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`), PR pequeno, revisão de 1 colega, merge na `main` no mesmo dia.
4. **`main` sempre jogável:** `npm run build` (typecheck + validação de dados + testes) passa antes do merge.
5. **Daily de 10 min** (texto serve): o que fiz, o que vou fazer, o que me trava.
6. **Fim de cada fase:** os 3 jogam 1 run completa e anotam problemas no quadro.

**Definição de pronto (DoD):** está no jogo, no lugar e na escala certos, sem erro no console, e outra pessoa viu rodando.

---

## 3. Fases e tasks

Os dias seguem o GDD (D1–D15). Se a jam já começou, mantenha a **ordem** das fases e comprima as datas; marcos e cortes continuam valendo.

### Fase 0 — Tela, menu e pipeline (prioridade muito alta) · D1–D2

**Diagnóstico da resolução:** o jogo renderiza em 480×270 e é esticado com `Scale.FIT` (`src/main.ts`). Em telas comuns a escala não é inteira (1366×768 → ×2,84), então os pixels ficam desiguais; e os textos são rasterizados a 480×270 antes de esticar, por isso ficam borrados.

| ID | Task | Dono | Pronto quando |
|---|---|---|---|
| A-01 ✅ | **Spike de resolução (½ dia):** comparar (1) escala inteira (zoom inteiro/`snap` + `image-rendering: pixelated`) e (2) resolução interna maior (canvas 960×540 ou 1920×1080 com câmeras em zoom ×2/×4, mantendo coordenadas lógicas 480×270). Decidir e registrar no GDD. | A | Decisão escrita, com print das duas opções |
| A-02 ✅ | **Texto nítido:** fonte bitmap pixel (UI13, licença OFL) ou texto gerado na resolução interna. | A (C escolhe a fonte) | HUD e Título legíveis em 1366×768 e 1920×1080 |
| A-03 ✅ | **Cena de Opções (estrutura base):** `OptionsScene` aberta pelo Título e pela pausa (Esc). Abas **Vídeo · Áudio · Controles · Acessibilidade**. Cada opção é uma entrada numa lista de dados (`src/config/options.ts`: id, rótulo, tipo, valores, padrão) — nova opção = nova linha, sem mexer na cena. | A | Abre/fecha por teclado e mouse; opção nova entra só pela lista |
| A-04 ✅ | **Vídeo:** modo de escala (Inteira / Preencher), resolução interna (×1 / ×2 / ×4), tela cheia (F11 e botão), mostrar FPS. Salvo em `SaveManager.opcoes` e aplicado sem recarregar. | A | Muda na hora e persiste após F5 |
| A-05 ✅ | **Áudio:** volumes Geral / Música / SFX (já existe `volume` no save) ligados ao AudioDirector. | A | Sliders mudam o som na hora |
| A-06 ✅ | **Menu principal:** Jogar / Opções / Créditos, navegação por setas + Enter e mouse, foco visível. | A + C (layout) | Título → Opções → volta funcionando |
| C-01 | **Wireframe do menu e das opções** no Figma (480×270, estilo giz na lousa). | C | Entregue antes de A-06 |
| B-01 | **Guia de estilo:** paletas das 3 eras, contorno, escala dos personagens, 1 mockup de tela por era. | B | Aprovado pelos 3 |
| B-02 | **Spike Blender → pixel** (GDD 11.10): 1 aluno, 2 figurinos, andar + atacar em 4 direções, limpo e exportado pelo MCP do Aseprite. | B | Sprite rodando no jogo ao lado de um feito à mão; decisão registrada |
| A-07 | **Carregador de animações:** lê atlas do Aseprite + tags e cria as animações pelo nome (`aluno_<id>_<era>_<acao>_<dir>`); se o atlas não existe, mantém o placeholder. | A | Trocar placeholder por arte não exige mudar código |
| C-02 | **MIDI-mestre do tema "A Crônica de Aurora"** (100 BPM, Ré dórico, 16 compassos). | C | Aprovado; base de M01–M03 |

**Marco:** opções funcionando, resolução resolvida, pipeline de arte decidido.

> ✅ A-01 a A-06 feitos. A-02 resolvido com texto na resolução da tela; a fonte bitmap pixel (UI13) entra quando C escolher a fonte.

### Fase 1 — Núcleo audiovisual do MVP · D3–D6

| ID | Task | Dono | Pronto quando |
|---|---|---|---|
| B-03 | Dona Cida, Kenji e Lívia (Passado): 35 quadros cada | B | Andam, atacam, trocam e morrem no jogo |
| B-04 | Tilesets TS01/TS02 (Medieval) e fundo da sala de aula | B | Salas medievais e Presente sem placeholder |
| B-05 | Inimigos E01–E03 (Passado) | B | Idle, andar, ataque e morte no jogo |
| B-06 | Sprites de VFX do MVP: FX03 poof de giz, FX05 faíscas, FX06 smear, FX07 projéteis, FX08 explosão | B | Exportados no atlas `fx` |
| A-08 | **FX01 transição de tempo:** dessaturação + aberração cromática + hue-shift (PostFX do Phaser 3) no Left Shift | A | 600/700 ms sem queda de FPS |
| A-09 | **Juice de combate:** hit-stop (40–80 ms), screen shake, números de dano, partículas de impacto | A | Golpes "pesam" no playtest |
| A-18 | **Sinergias: Pares e Coringas** (GDD 3.3.5 e 5.3): `SinergiaSystem`, 6 Pares nomeados, Coringas Bené e Rafa, garantia de 1 Par por run | A | Trocar Lívia → Duda dispara Gelo Quebrado; qualquer party com Bené ou Rafa tem Par |
| A-10 | Integrar FX03–FX08 e FX11 (telégrafos) nos eventos de combate | A | Todo ataque e troca tem efeito visual |
| C-03 | **M01, M02, M03** sincronizados, OGG com o mesmo nº de amostras | C | Loop sem estalo por 5 min |
| A-11 | **AudioDirector ao vivo:** carrega stems, crossfade de 250 ms no Left Shift, suspende ao ocultar a aba | A | Troca de era muda a música no tempo certo |
| C-04 | **20 SFX essenciais** (ZzFX primeiro, gravados depois): golpe, dano, morte, poof, Shift, roleta, giz cheio, UI | C | Tocam pelos eventos do EventBus |
| C-05 | **Playtest interno #1** com as métricas do GDD 17.1 | C | Relatório no quadro |

**Marco MVP (D6):** Passado com arte, VFX e música finais; o resto ainda em placeholder.

### Fase 2 — Conteúdo completo · D7–D11

| ID | Task | Dono | Pronto quando |
|---|---|---|---|
| B-07 | Duda, Seu Bené, Rafa, Tati e Jonas (Passado) | B | 8 alunos com arte |
| B-08 | **Repasse Cyberpunk** dos 8 alunos (recolor + overlays, DA-20) pelo MCP do Aseprite | B | 16 versões no jogo |
| B-09 | Tilesets TS03/TS04 (Futuro), props PR01–PR03, inimigos E04–E06 e elites | B | Futuro sem placeholder |
| B-10 | Chefes: Rei Sem Rosto, Diretora Nula, Apagador | B | Fases dos chefes com animação própria |
| B-11 | **HUD final de ação e de batalha, roleta, cartas e ícones de buff** (escopo e levantamento em "Escopo da B-11", abaixo da tabela) | B (Lucas Nery) | UI sem placeholder; arena centralizada com moldura e parallax temático; HUD lateral e de batalha no jogo |
| B-14 | Sprites dos ataques e áreas FX15–FX39 (ficha em `docs/docCharArt/ATAQUES_AREA.md`), com variantes de abertura do cone | B | Todo ataque em área com sprite nas duas eras |
| A-19 | **Sinergias: Trios, Quartetos e Diário** (GDD 5.3 e 8.2): 5 Trios, 2 Quartetos, 2 Extras de Coringa, hierarquia, registro de descoberta e estrelas | A | A party do tutorial dispara o Ciclo Completo e a descoberta fica salva |
| A-12 | FX10 aura de buff inimigo, FX12 escrita a giz, FX14 balão de Moral | A | Visíveis no jogo |
| A-13 | Camadas de combate (M04/M05) entrando e saindo com a sala | A | Música reage ao combate |
| A-14 | Acessibilidade no menu: reduzir flashes/shake, filtros de daltonismo, rebind de teclas | A | Cada opção ajusta o efeito |
| A-20 | **Integrar FX15–FX39** (ataques e áreas, ficha em `docs/docCharArt/ATAQUES_AREA.md`): sprite escalado pelo raio da regra, zonas tocando entrada → `_idle` → saída dentro da duração, avisos com preenchimento escolhido pelo tempo de preparo, segmentos esticáveis para linhas, correntes e lasers; sem a chave no atlas, continua desenhado por código; pulso desligado com "reduzir flashes" | A | Todo ataque em área usa o sprite quando a arte existe, sem mudar hitbox |
| A-21 | **HUD sobre a parede do fundo:** a linha de cima da HUD (capítulo, camada, relógio, buffs, notas, Ficha do Vilão) fica em cima da parede iluminada e disputa com as tochas e estandartes; mover, dar fundo próprio ou abrir espaço na parede | A | A HUD lê bem sem cobrir as tochas da arena |
| A-22 | **Enquadramento em janela larga:** com a janela mais larga que 16:9 a câmera corta o topo da sala e a parede alta do fundo some; conferir `displayLayout` e a câmera do `WorldScene` | A | Parede do fundo inteira visível em 16:9, 21:9 e janela estreita |
| C-06 | M06, M07 (chefes) e M12–M14 (jingles) | C | Tocam nos eventos certos |
| C-07 | 45 eventos de SFX (GDD 16.1) | C | Lista completa ligada |
| C-08 | Textos finais de cenas, Morais, UI e tutorial | C | Revisados e nos JSONs |
| C-09 | **Playtests externos #1 (D10) e #2 (D12)** | C | Top 5 problemas de cada um no quadro |
| C-12 | **Retratos e miniaturas dos 8 alunos** (imagens geradas, no estilo da Dona Cida: pixel art, busto em 3/4 com cajado e escudo, fundo escuro). Cada aluno entrega o retrato e a miniatura quadrada para a HUD, na coluna esquerda da HUD (layout da B-11), no lugar dos retângulos coloridos atuais. Os estados da party (ativo, espera, caído, recarga) seguem o UI03 | C (Vinicius Cordeiro) | 8 retratos e 8 miniaturas em `public/assets/`, legíveis no tamanho da HUD; a integração na HUD fica com A |

#### Escopo da B-11 (levantamento da HUD, GDD 11.7 e 14.2)

**Layout alvo** (imagem de referência do time, só como referência de organização): a arena fica centralizada, levemente deslocada para a direita, com as bordas livres para um parallax temático por era. A coluna da esquerda guarda os retratos da party. Os cantos que seriam de minimapa e inventário (o jogo não tem os dois) viram painéis de buffs.

**Já existe (texto e retângulos provisórios em `HudScene`)**
- Medidor de Giz, tecla do Left Shift, 4 caixas de retrato com vida, marcador de Entrada pronta, recarga global (alfa), elo de sinergia entre retratos, Habilidade com recarga, buffs temporários em texto, linha de capítulo, era, camada, relógio, buffs e notas, Ficha do Vilão em texto, toasts e dicas do tutorial.
- Barra de chefe (`WorldScene.makeBossBar`), com arte provisória.

**Falta (arte da B-11, integração em A com a arte pronta)**
1. **Layout e moldura da arena:** arena centralizada e deslocada à direita, moldura de pedra e parallax temático nas bordas (Passado e Futuro), sem cobrir tochas e estandartes (A-21) e sem cortar a parede do fundo (A-22).
2. **Coluna de retratos (UI03):** moldura por aluno com os 4 estados (ativo 120%, espera, caído, recarga), anel de recarga global, marcador de Entrada e tecla do slot. As imagens vêm da C-12.
3. **Barras por herói (UI04):** vida, escudo e Giz/energia no estilo da referência, com nível quando houver.
4. **Painel de buffs da party:** buffs permanentes da run (hoje só a contagem "buffs N") e buffs temporários com tempo restante, em ícones (UI09), no lugar do texto.
5. **Painel de buffs de troca e combo:** Refrão (trocas livres), Entrada, sinergias ativas e a descoberta de sinergia, em ícones com contador.
6. **Painel Ficha do Vilão (UI06):** 4 buffs mais recentes com ícone 12×12 e "+N", no lugar do texto vermelho.
7. **Painel de Habilidade e teclas (UI11):** ícone da Habilidade com anel de recarga e keycaps de Left Shift e Right Shift (a Habilidade hoje é só texto).
8. **Indicador de linha temporal (UI02) e Medidor de Giz (UI01):** relógio, era (escudo ou chip), estado bloqueado, giz com rachaduras e pulso de cheio.
9. **Capítulo, camada e relógio:** painel único de estado da sala, no lugar das duas linhas de texto.
10. **Roleta (UI07) e cartas de buff (UI08):** 4 raridades, verso e virar; ícones de 5 tags, 25 buffs e 5 Morais (UI09).

**HUD em batalha (a adicionar)**
- **Barra de chefe (UI05):** 240×10 com marcadores de fase e nome do chefe.
- **Aura e leitura de buff inimigo no mundo:** contorno por forma e cor da tag (acessível a daltonismo), barra cinza de Blindagem e pavio de Explosivos.
- **Feedback de combate:** vida do herói em campo perto do corpo, aviso de "Giz insuficiente", nome do inimigo-alvo e telégrafos de ataque legíveis sobre a parede iluminada.
- **Estados de transição:** HUD some com fade no Left Shift (Freio) e volta com os retratos piscando 3× no retorno.

**Decisão a validar com o time:** o GDD 14.2 e o risco R03 pedem "tempo à esquerda, party à direita" (espelho do teclado) para evitar a confusão entre os dois Shifts. A referência põe os retratos à esquerda. Se mantivermos a esquerda, o Left Shift e o relógio precisam ficar em um lugar claramente separado dos retratos (por exemplo, no canto inferior esquerdo) e o tutorial reforça qual Shift faz o quê.

**Alpha (D9):** tudo existe. **Content lock (D12):** nenhuma feature nova depois disso.

### Fase 3 — Polimento e entrega · D12–D15

| ID | Task | Dono | Pronto quando |
|---|---|---|---|
| A-15 | Balanceamento com dados dos playtests; correção de bugs | A | Nenhum bug bloqueante aberto |
| A-16 | Performance: pools, limite de partículas, opção "Qualidade dos efeitos" | A | ≥ 50 FPS no notebook de referência |
| B-12 | Polimento de animações, logotipo, capa e capturas do itch.io | B | Página do itch.io montada |
| B-13 | FX09 e FX13 se sobrar tempo | B | — |
| C-10 | **Mixagem final** (música × SFX, limiter); M11 menu se der | C | Nada estoura |
| C-11 | Checklist de compatibilidade: Chrome, Firefox, Edge; teclas de aderência; 3 resoluções | C | Checklist verde |
| A-17 | Build de release no itch.io e GitHub Pages; D15 é buffer | A | Enviado até o meio-dia do D15 |

**Se atrasar:** corte na ordem do GDD 16.5. Não corte o menu de opções/resolução nem a música sincronizada M01–M03.

---

## 4. Referências de estética

Consultar **antes do B-01 e do C-02**. Seguindo o GDD 1.5: pegar a sensação, não copiar arte nem música.

**Visual (pixel art top-down 3/4)**
- *Eastward*, *Moonlighter*, *Children of Morta* — ambientes ricos, luz quente (Presente e Medieval).
- *Wizard of Legend*, *Enter the Gungeon* — roguelite top-down: leitura de golpes, telégrafos, VFX de magia.
- *Hyper Light Drifter*, *Katana ZERO*, *REPLACED* — neon, aberração cromática e brilho (Cyberpunk e FX01).
- *CrossCode* — HUD pixel legível em perspectiva 3/4.

**Música e som**
- *Hades* — versões calma e pesada do mesmo tema por estágio (nossas camadas de combate).
- *Crypt of the NecroDancer* — a mesma faixa com arranjos trocados ao vivo.
- *Katana ZERO*, *Hotline Miami* — synthwave para o Futuro (M03, M07).
- *Moonlighter*, *Stardew Valley* — piano e cordas aconchegantes para o Presente (M01, M11).
- *Celeste* — piano e sintetizador no mesmo tema: modelo para o "shift" musical.
