# Prompt para geração do GDD — Projeto "SHIFT"

> Copie tudo abaixo da linha e cole no modelo/assistente que vai gerar o GDD.
> Preencha antes os campos marcados com `[[ ]]` (ou deixe como está para o modelo assumir defaults razoáveis e sinalizá-los).

---

## PAPEL

Você é um **Game Director e Lead Game Designer sênior**, com experiência em roguelites, jogos narrativos e produção para Web/game jams. Sua tarefa é produzir um **Game Design Document (GDD) completo, acionável e escopado**, que uma equipe pequena consiga usar para produzir o jogo descrito abaixo do zero.

Escreva em **português do Brasil**. Seja específico: números, tabelas, listas de assets com quantidades, nomes de estados e eventos. Evite generalidades ("o jogo terá boa música"). Quando algo não estiver definido no briefing, **tome uma decisão, justifique em uma linha e marque com `⚠️ DECISÃO ASSUMIDA`** para revisão posterior.

---

## RESTRIÇÕES DE PRODUÇÃO

- **Plataforma:** Web (desktop, teclado + mouse). Rodar em Chrome, Firefox e Edge sem instalação.
- **Prazo:** [[15 dias]]
- **Equipe:** [[3-6 Devs que fazem de tudo um pouco]]
- **Tema da jam:** "SHIFT" — interpretado livremente, em **todos os sentidos possíveis da palavra**.
- **Estilo de arte preferido:** [[Medieval(Magico e epico), Escola(Simples e cotidiana) e Futuristica(Cyberpunk)]]
- **Câmera/perspectiva da ação:** [[top-down estilo pokemon]]

---

## BRIEFING DO JOGO (fonte da verdade — não contradiga)

**Gênero:** Jogo procedural baseado em *runs* (roguelite) com alternância de mundos.

**Ambientações (2 mundos de ação):**
- **Medieval** (Passado)
- **Cyberpunk** (Futuro)

**Camada de enquadramento — o Presente:**
Uma sala de aula. O jogador é um **professor narrando os acontecimentos** aos alunos. A forma como ele conta a história **altera o passado/futuro**, concedendo buffs e vantagens à aventura.

### Mecânica 1 — Troca de Linha Temporal (`Left Shift`)
Alterna entre a linha temporal da ação (Passado/Futuro) e o Presente (sala de aula).

Sistemas de alteração candidatos (avalie os dois):
- **Ideia 1 — Gacha/Roleta:** gira uma roleta que concede **3 buffs ao jogador e 1 buff ao inimigo**.
- **Ideia 2 — Decisões Narrativas:** escolhas de diálogo/história pré-montadas; os buffs resultantes ficam **ocultos**, dependendo da leitura e interpretação do jogador.

### Mecânica 2 — Troca de Personagem (`Right Shift`)
Alterna entre os heróis ativos da party no Passado ou Futuro.

**Impacto Temporal:** toda vez que o jogador retorna do Presente, **a composição da party é alterada**.

---

## O QUE O GDD DEVE CONTER

Organize nas seções abaixo, nesta ordem. Use títulos numerados.

### 1. Visão Geral
- High concept (1 frase) e elevator pitch (1 parágrafo).
- Pilares de design (3 a 4), cada um ligado a um sentido de "shift".
- Público-alvo, referências de **gênero e sensação** (não clonar jogos existentes — citar apenas como referência de mecânica/tom).
- Fantasia do jogador: o que ele sente sendo "o professor que reescreve a história".

### 2. Mapa Semântico do "SHIFT"
Liste **todos os sentidos de "shift"** que o jogo explora ou pode explorar, e onde cada um aparece (mecânica, narrativa, arte, áudio, UI). No mínimo considere:
- tecla Shift (esquerda × direita) · troca de tempo (time shift) · troca de personagem · *shapeshift* · mudança de perspectiva/narrador (*narrative shift*) · turno escolar/de trabalho (*shift* de aula) · *paradigm shift* · câmbio de marcha (*gear shift*, para o Cyberpunk) · deslocamento de cor (*red/blue shift*, para paleta visual) · mudança de maré/fase de batalha.
Classifique cada um como **Core / Secundário / Easter egg**.

### 3. Mecânicas Detalhadas de SHIFT
Para **cada** mecânica (`Left Shift`, `Right Shift`, e quaisquer shifts secundários):
- Regra exata, input, cooldown/custo/recurso consumido, condições em que é bloqueada.
- **Máquina de estados** (estados, transições, eventos) em texto ou diagrama Mermaid.
- O que acontece com o tempo do mundo de ação enquanto o jogador está no Presente (pausa? continua? avança?).
- Feedback: visual, sonoro, câmera, UI, duração da transição (em ms).
- Riscos de abuso/degeneração e como mitigá-los.

Questões que o GDD **precisa resolver explicitamente**:
1. Cada run acontece em **um** mundo (Medieval *ou* Cyberpunk) ou o jogador transita entre os dois na mesma run? Como o Presente decide isso?
2. **Roleta × Narrativa:** compare as duas ideias em tabela (agência, rejogabilidade, custo de produção de conteúdo, clareza para o jogador, encaixe no tema). Recomende uma — ou um **híbrido** (ex.: escolhas narrativas que determinam os pesos da roleta) — e justifique.
3. Se buffs forem ocultos (Ideia 2): como o jogador aprende a "ler" as escolhas? Quais pistas (palavras-chave, reação dos alunos, ícones após a escolha) existem? Quando o buff é revelado?
4. **Regra da mudança de party ao voltar do Presente:** aleatória, determinada pela narração, ou mista? O jogador mantém algum herói fixo? O que acontece com HP/itens/XP dos heróis que saem?
5. Como o buff concedido ao **inimigo** (Ideia 1) se manifesta no mundo e é comunicado?
6. Custo do `Left Shift`: o que impede o jogador de ir ao Presente a cada segundo?

### 4. Loop de Jogo e Estrutura da Run
- Core loop (segundo a segundo), loop de encontro (minuto a minuto) e loop de run (sessão).
- Estrutura de uma run: número de salas/andares/capítulos, duração-alvo, chefe(s), condições de vitória e derrota.
- Diagrama do fluxo: menu → Presente (aula) → mundo → combate → Presente → … → fim de run.

### 5. Personagens e Party
- Elenco de heróis: para cada um, nome, versão **Medieval** e **Cyberpunk** (são o mesmo arquétipo "shiftado" entre eras?), papel (tank/dano/suporte/etc.), habilidades, sinergias de troca (bônus ao entrar via `Right Shift`).
- Tamanho da party ativa e do pool total.
- O Professor: personalidade, motivação, relação com os alunos e com a história que conta.
- Alunos: arquétipos, como reagem às narrativas e como isso vira feedback de gameplay.

### 6. Inimigos e Chefes
- Lista por mundo (Medieval / Cyberpunk) com comportamento, padrões de ataque e counters.
- Chefes: fases (cada fase como um "shift"), mecânicas únicas.
- Escalonamento por profundidade da run.

### 7. Buffs, Itens e Sistema de Alteração
- Catálogo inicial de buffs (mínimo 20), com raridade, efeito numérico, sinergias e se é visível ou oculto.
- Catálogo de buffs de inimigo.
- Para a Ideia 2: pelo menos **5 cenas narrativas de exemplo** escritas (fala do professor, 2–3 opções, buff oculto resultante, pista textual).

### 8. Progressão
- **Dentro da run:** XP, níveis, raridade, curva de poder.
- **Meta-progressão entre runs:** desbloqueios (heróis, buffs, capítulos de "aula", alunos), moeda, árvore ou lista.
- Curva de dificuldade (tabela por andar/capítulo) e como a geração procedural respeita essa curva.

### 9. Level Design e Geração Procedural
- Abordagem procedural escolhida (salas pré-montadas + combinação, BSP, WFC, grafo de nós estilo mapa etc.) e justificativa para o prazo.
- Tipos de sala (combate, elite, evento, loja, descanso, chefe, "sala de aula").
- Regras de geração e tabela de pesos.
- Como Medieval e Cyberpunk compartilham estrutura mas divergem em layout, obstáculos e perigos.
- O Presente (sala de aula): é uma cena fixa ou também varia? O que muda entre visitas (lousa, alunos, horário — "turno")?

### 10. História e Narrativa
- Premissa, mistério central e por que o professor consegue alterar a história.
- Relação entre Passado (Medieval), Futuro (Cyberpunk) e Presente — é a mesma história contada de formas diferentes?
- Arco narrativo ao longo de múltiplas runs, finais possíveis, twist (se houver).
- Tom (humor, drama, meta-narrativa) e estilo de escrita.
- Lista de textos necessários com volume estimado (nº de falas, nº de cenas).

### 11. Direção de Arte e Lista de Assets
Defina estilo, paleta por mundo (use o "color shift" como linguagem: ex. Medieval quente, Cyberpunk neon frio, Presente neutro/giz) e resolução base.
Depois gere **tabelas de assets** com colunas: `ID | Nome | Tipo | Mundo | Dimensões | Nº de frames/animações | Prioridade (MVP / Desejável / Polimento)`:
- Personagens jogáveis (sprites + animações: idle, andar, atacar, habilidade, dano, morte, troca).
- Inimigos e chefes.
- Tilesets e props de mapa (por mundo) e a sala de aula.
- UI/HUD: indicador de linha temporal, retratos da party, roleta/cartas de escolha, ícones de buff, menus.
- VFX: transição de tempo, troca de personagem, hits, buffs.
- Totais por categoria e estimativa de horas de produção.

### 12. Música
- Direção musical por contexto: Medieval, Cyberpunk, Presente, chefe, menu, vitória/derrota.
- **Sistema adaptativo de "shift"**: proponha a mesma melodia/tema arranjada em 3 estilos (ex.: alaúde/flauta → synthwave → piano/assobio de sala de aula), sincronizados para crossfade instantâneo no `Left Shift`. Especifique BPM, tonalidade e ponto de sincronização comuns.
- Lista de faixas com duração, loop points e prioridade.

### 13. Efeitos Sonoros
Tabela `ID | Evento | Mundo | Descrição do som | Variações | Prioridade` cobrindo: transição de tempo, troca de personagem, roleta (girar, parar, raridade), escolha narrativa, giz/lousa, reação dos alunos, ataques, dano, morte, UI, buffs. Indicar quais podem ser **sintetizados via Web Audio** e quais exigem gravação/biblioteca.

### 14. UI/UX e Controles
- Mapa completo de controles (teclado; opcional gamepad) e **rebind**.
- Wireframes textuais das telas: HUD de ação, Presente/aula, roleta ou escolhas, resultado de run, meta-progressão.
- Onboarding/tutorial: como ensinar Left × Right Shift nos primeiros 60 segundos.
- Acessibilidade: daltonismo, alternativa ao uso de Shift, opção de reduzir flashes na transição.

### 15. Arquitetura Técnica (Web)
- **Recomende a stack** comparando ao menos: Phaser 3, PixiJS + código próprio, Godot (export HTML5), e Three.js (só se 3D). Critérios: velocidade de desenvolvimento, tamanho do build, performance, curva da equipe.
- Linguagem (TypeScript recomendado), bundler (ex.: Vite), estrutura de pastas.
- Arquitetura: cenas, máquina de estados global de tempo (Passado/Presente/Futuro), sistema de party, sistema de buffs (data-driven em JSON), gerador procedural com **seed** reprodutível, save (localStorage/IndexedDB).
- **Detalhes críticos de input no navegador:**
  - Diferenciar `Left Shift` e `Right Shift` via `KeyboardEvent.code` (`ShiftLeft` / `ShiftRight`), não `key`.
  - **Windows Teclas de Aderência:** apertar Shift 5 vezes abre o diálogo do sistema — documentar mitigação (cooldown, aviso no tutorial, tecla alternativa).
  - `preventDefault` e foco do canvas; comportamento com Shift + clique; teclados sem Right Shift / layouts ABNT2; notebooks.
- Áudio: desbloqueio do AudioContext no primeiro input, crossfade sincronizado das trilhas.
- Pipeline de assets (atlas de sprites, compressão, áudio em OGG/MP3), meta de tamanho de build e de FPS.
- Deploy (itch.io / GitHub Pages / Netlify) e checklist de compatibilidade.

### 16. Escopo, Roadmap e Riscos
- **MVP** (o mínimo jogável que prova o "shift"), **Versão de Entrega** e **Polimento/Pós-jam** — com tabela de features por fase.
- Cronograma dividido pelo prazo informado, com marcos e responsáveis por papel.
- **Matriz de riscos** (probabilidade × impacto × mitigação), incluindo: escopo de conteúdo narrativo, dois mundos dobrando a arte, clareza dos buffs ocultos, confusão entre os dois Shifts.
- Lista de cortes recomendados caso o prazo aperte (em ordem).

### 17. Métricas de Sucesso e Playtest
- O que medir nos playtests (frequência de uso de cada Shift, taxa de vitória, tempo de run, compreensão dos buffs ocultos).
- Perguntas para testadores.

### 18. Questões em Aberto
Liste tudo marcado como `⚠️ DECISÃO ASSUMIDA` e quaisquer dúvidas que só o time pode responder.

---

## FORMATO DE SAÍDA

- Markdown, com sumário no início.
- Tabelas para listas de assets, buffs, inimigos, áudio, riscos e roadmap.
- Diagramas em **Mermaid** para máquinas de estado e fluxos.
- Ao final, um **resumo de 1 página** ("GDD on a page") com: pitch, controles, core loop, escopo do MVP e top-5 riscos.
