# Guia de personagens de combate (sprites 64×64)

> Especificação de design e de movimento para criar os sprites de combate de **todos os alunos**, a partir do modelo aprovado da **Dama Cida (Passado)**.
> Retratos e miniaturas **não** entram aqui: serão imagens geradas, fora deste pipeline.
> Base: GDD 5.2 (kits), 11.1 a 11.3 (estilo e paleta), `docs/docCharArt/LISTA_ANIMACOES.md` (lista completa) e `docs/WORKFLOW_EQUIPE.md` seção 1 (convenção do loader A-07).

---

## 1. Padrão técnico

| Item | Regra |
|---|---|
| **Quadro** | 64×64 px por frame, fundo transparente |
| **Densidade** | 2× (desenhado em 64×64, exibido no jogo em escala 0,5, ocupando os mesmos 32×32 de mundo do GDD). A Pessoa A aplica a escala; colisão, câmera e salas não mudam |
| **Altura do corpo** | ~58 px do topo do cabelo à sola (cabeça ~19 px, cerca de 3 cabeças de altura: proporção chibi) |
| **Linha do chão** | sola das botas em **y = 60**, contorno em y = 61. Nunca muda entre frames (exceto salto/queda) |
| **Eixo central** | x ≈ 30–31. O corpo fica centrado; arma e escudo podem sair do eixo |
| **Margem** | pelo menos 1 px livre em todas as bordas do quadro |
| **Luz** | uma só, vindo do **alto à esquerda**. Realce no lado esquerdo/superior, sombra à direita e sob saliências (queixo, braços, gola) |
| **Contorno** | 1 px, cor `#2B1D14` (Passado). Contorno externo sempre; contorno interno só entre materiais que precisam se separar (escudo × corpo, mão × arma) |
| **Sombreamento** | 3 a 4 tons por material, **sem anti-aliasing** e **sem dithering**. Proibido "pillow shading" (centro claro com borda escura em volta) |
| **Cores por sprite** | no máximo ~24, todas da paleta da era (`art/source/paletas/<era>.gpl`) |
| **Direções** | `down`, `up` e `side` (olhando para a **direita**; a esquerda é espelhada pelo jogo). Desenhar `left`/`right` próprios só se um design for assimétrico demais para espelhar |

---

## 2. Camadas obrigatórias (`.aseprite`)

Cada parte que se move de forma independente fica numa camada própria, de baixo para cima:

| Ordem | Camada | Conteúdo | Por quê |
|---|---|---|---|
| 1 | `corpo` | cabeça, tronco, roupa, pernas, botas | base de toda animação |
| 2 | `arma` | arma principal (ex.: cetro da Cida) | anima golpe sem redesenhar o corpo |
| 3 | `mao` | mão/luva que segura a arma | fica **na frente** da arma, como se a segurasse |
| 4 | `secundario` | escudo, livro, frasco, instrumento… | habilidades (Bloqueio, Canção…) mexem só nela |

Personagens sem item secundário deixam a camada vazia. Nomes de camada sempre em minúsculas, sem acento.

---

## 3. Paleta e materiais

- A paleta da era é a fonte da verdade (`passado.gpl`; o Futuro é repasse, seção 8).
- Cada material tem uma rampa de 3–4 tons. Materiais vizinhos precisam diferir em **claridade**, não só em matiz.
- Rampas usadas na Cida (Passado), que servem de base para os outros alunos:

| Material | Tons (escuro → claro) |
|---|---|
| Contorno | `#2B1D14` |
| Pele | `#9A5F45` · `#C88A65` · `#E8B48F` |
| Cabelo grisalho / pelo | `#8E8780` · `#C4BDB2` · `#EDE8E0` |
| Tecido verde | `#2A3F1F` · `#3E5E2B` · `#6E8B3D` |
| Ouro | `#8C5A2B` · `#C98B3A` · `#F2C46D` |
| Creme | `#C9B994` · `#E8DCC0` |
| Vermelho | `#7A2E2E` · `#B84A3A` |
| Couro | `#5C3A21` · `#8C5A2B` |

Cada aluno troca as cores de roupa pela identidade dele, mantendo pele, contorno e ouro da era.

---

## 4. Ficha de design (preencher uma por aluno antes de desenhar)

```
Aluno / arquétipo:
Era:
Silhueta (o que identifica de longe, em 1 frase):
Cabeça (cabelo, acessório):
Tronco (peça principal, cor dominante):
Pernas / pés:
Arma (camada arma):            mão que segura:
Item secundário (camada secundario):
Cor dominante / cor de destaque:
Detalhe de personalidade (idade, profissão na vida real):
Pixel boxes (y inicial–final): cabeça | tronco | pernas | botas
```

### Exemplo aprovado: Dama Cida (Passado)

| Campo | Valor |
|---|---|
| Arquétipo | Guardiã (tank) |
| Silhueta | senhora de coque com capa verde aberta, cetro em estrela à esquerda e escudo de pipa à direita |
| Cabeça | coque grisalho, tiara dourada, rugas leves, brincos dourados |
| Tronco | estola de pelo branco nos ombros, broche com joia vermelha, capa verde com acabamento dourado, túnica creme, tabardo vermelho com cruz dourada, cinto com medalhão |
| Pernas / pés | barra dourada da capa, botas de couro |
| Arma | cetro dourado em estrela (camada `arma`), mão direita com luva de couro (camada `mao`) |
| Secundário | escudo de pipa creme com borda e cruz douradas (camada `secundario`) |
| Cores | verde dominante; ouro e vermelho de destaque |
| Personalidade | 63 anos, costureira aposentada: postura firme, roupa bem acabada |
| Pixel boxes | cabeça y1–19 · tronco y20–57 · botas y58–60 · chão y60 |

Arquivo de referência: `art/source/alunos/aluno_cida_passado.aseprite` (kit completo, gerado no Blender por `art/tools/blender/render_cida.py` + `finish_student.py cida`) · prévias: `art/preview/cida_passado_blender_*.png`.
Rascunho original desenhado por código: `art/tools/gerar_cida_64.py` · prévia: `art/preview/cida_passado_idle_down_64.png` (molde para o primeiro rascunho dos outros alunos).

---

## 5. Animações: conjunto, quadros e tempos

Os nomes seguem o loader (A-07). Frames por direção:

| Ação (tag) | Direções | Frames | Tempo por frame | Loop | Observação |
|---|---|---|---|---|---|
| `idle` | down, up, side | 4 | 180–250 ms | sim (pingpong) | respiração; nunca parado |
| `walk` | down, up, side | 6 | 90–110 ms | sim | ciclo de passos |
| `attack` | down, up, side | 4 | ver 5.1 | não | preparação → golpe (smear) → extensão → recuperação |
| `skill` | sem direção | 4 | 80–150 ms | não | pose da Habilidade do kit |
| `skill_hold` | sem direção | 2 | 150 ms | sim | só Guardiã (Bloqueio) e Atirador (carga) |
| `entry` | sem direção | 3 | 60–80 ms | não | aparição "desenhada" ao entrar pela troca |
| `dash` | down, up, side | 2 | 60–80 ms | não | esquiva de 0,15 s |
| `death` | sem direção | 5 | 100–200 ms | não | último frame fica no chão |

> Os totais ficam acima dos 35 quadros do GDD 11.3 (que foi pensado para 32×32). A diferença é proposital para a densidade 2×; o GDD 11.3 deve ser atualizado quando a Cida estiver 100% aprovada.

Tag no Aseprite: `aluno_<id>_<era>_<acao>_<dir>` (ex.: `aluno_cida_passado_walk_side`); ações sem direção omitem o `_<dir>` (ex.: `aluno_cida_passado_death`).

### 5.1 Tempo do ataque por kit (GDD 5.2)

O ataque inteiro precisa caber no tempo de ataque do kit, para a animação acompanhar o golpe:

| Aluno | Ataque | Duração total | Distribuição sugerida (4 frames) |
|---|---|---|---|
| Cida | golpe de escudo/cetro em arco 90° | 0,6 s | 200 · 60 · 160 · 180 ms |
| Kenji | disparo | 0,35 s | 120 · 50 · 80 · 100 ms |
| Lívia | orbe | 0,7 s | 240 · 70 · 180 · 210 ms |
| Duda | combo 3 golpes | 0,25 s por golpe | 3 golpes de 2 frames (60 · 190 ms) |
| Seu Bené | cajado | 0,5 s | 170 · 60 · 120 · 150 ms |
| Rafa | onda sonora | 0,45 s | 150 · 60 · 110 · 130 ms |
| Tati | arremesso de frasco | 0,6 s | 200 · 60 · 160 · 180 ms |
| Jonas | 2 socos | 0,3 s | 2 socos de 2 frames (60 · 90 ms) |

---

## 6. Orientação de movimento (pose a pose)

Regras gerais (valem para todas as ações):

1. **Planeje as poses-chave antes de desenhar.** Cada pose-chave vai num frame próprio.
2. **Copie o frame anterior, apague só a parte que se move e redesenhe.** Nunca desenhe o membro novo por cima do antigo.
3. **O corpo inteiro participa.** Em movimento grande, o peso muda, o tronco inclina e a cabeça acompanha o tronco. Em movimento pequeno, pelo menos 1 px de sobe-e-desce.
4. **Pés na mesma linha do chão** (y = 60), salvo salto/queda.
5. **A cabeça mantém altura e largura** em todos os frames (mesmo pixel box).
6. **Antecipação** antes de movimentos grandes (recua antes de golpear).
7. **Movimento rápido = 1 frame de smear** (a cor da arma esticada ao longo do arco, 50–80 ms) em vez de quadros intermediários.
8. **Tecido, cabelo e capa atrasam 1 frame** em relação ao corpo (movimento secundário).
9. **Deslocar camadas inteiras** (tween/offset) só para objetos rígidos e movimento secundário, nunca como o movimento principal.
10. **Loops fecham:** o último frame flui para o primeiro.

### 6.1 `idle` (4 frames, pingpong)
- Tronco, ombros e cabeça sobem/descem **1 px juntos** no mesmo frame.
- Braços e arma acompanham os ombros com 1 px; a ponta da arma pode atrasar 1 frame.
- Capa, cabelo solto e estola atrasam 1 frame.
- **Os pés nunca mexem.**

### 6.2 `walk` (6 frames)
- Sequência: contato (pé da frente no chão) → descida → passagem → contato do outro pé → descida → passagem.
- Corpo sobe 1 px nas passagens e desce 1 px nas descidas.
- Braço livre balança oposto à perna; a arma balança pouco (é pesada).
- Capa/saia balançam com 1 frame de atraso.
- `down`/`up`: as pernas alternam à frente/atrás com 1–2 px de altura; `side`: passada lateral clara.

### 6.3 `attack` (4 frames)
1. **Preparação:** tronco recua, arma atrás/acima (frame mais longo).
2. **Golpe:** smear da arma no arco (frame mais curto).
3. **Extensão:** braço e arma totalmente à frente, tronco virado.
4. **Recuperação:** arma baixa, peso assentando, volta ao `idle`.

### 6.4 `skill`, `skill_hold`, `entry`, `dash`, `death`
- **`skill`:** pose própria do kit (ver tabela 1.3 de `docs/docCharArt/LISTA_ANIMACOES.md`). Começa e termina perto do `idle`.
- **`skill_hold`:** loop curto mantendo a pose (Bloqueio: escudo à frente vibrando 1 px).
- **`entry`:** 3 frames do personagem sendo "desenhado": só contorno → contorno com cores chapadas → sprite completo. O poof de giz (FX03) é um efeito separado.
- **`dash`:** corpo inclinado na direção do movimento, capa e cabelo esticados para trás.
- **`death`:** perde o equilíbrio → joelhos → cai → no chão → (último frame parado). Arma solta pode cair junto.

---

## 7. Fluxo de produção (com o MCP do Aseprite)

1. **Ficha de design** preenchida (seção 4).
2. **Frame base** `idle_down` 1: silhueta em cor chapada → paleta por material → sombreamento → contorno. Validação do time.
3. **`idle`** nas 3 direções → validação.
4. **`walk`** → validação → **export para o jogo** (já destrava a galera das mecânicas).
5. `attack` → `skill`/`skill_hold` → `entry` → `dash` → `death`, cada um com validação.
6. **Checagens automáticas a cada frame:**
   - `view_sprite` (olhar o frame ampliado);
   - `lint_sprite` (pixels soltos e partes desconectadas);
   - `get_color_stats` (mesmas cores em todos os frames);
   - `compare_frames` na região dos pés (pés não podem mudar no `idle`);
   - `get_bounds` (topo da cabeça varia no máximo 1 px no `idle`);
   - `audit_animation` (cels faltando, camadas).
7. **Export** (seção 9).

---

## 8. Repasse para o Futuro (DA-20)

- Mesmas silhuetas, mesmas animações e mesmos frames do Passado.
- Recolor pela paleta do Futuro (GDD 11.2) mais 1–2 overlays por sprite (visor, linhas de neon, implantes).
- O contorno passa a `#0B0B1A`.
- Arquivo separado: `aluno_<id>_futuro.aseprite`, gerado a partir do Passado.

---

## 9. Export e integração no jogo

- Fonte: `art/source/alunos/aluno_<id>_<era>.aseprite`.
- Export: `public/assets/atlases/aluno_<id>_<era>.png` + `.json` (formato do Aseprite, com tags), por exemplo:
  ```
  aseprite -b art/source/alunos/aluno_cida_passado.aseprite --sheet public/assets/atlases/aluno_cida_passado.png --data public/assets/atlases/aluno_cida_passado.json --format json-array --list-tags --sheet-pack
  ```
- O loader (A-07) cria as animações sozinho a partir das tags.
- **Pendência da Pessoa A:** exibir os sprites de densidade 2× em escala 0,5 (hoje o loader usa escala 1).
- **Pronto quando:** o sprite aparece no jogo no lugar e na escala certos, sem erro no console, e outra pessoa viu rodando.

---

## 10. Checklist de aprovação por personagem

- [ ] Ficha de design preenchida e aprovada
- [ ] Frame base aprovado
- [ ] Silhueta legível em tamanho real (64 px) e reduzida (32 px)
- [ ] Paleta só da era; mesmas cores em todos os frames
- [ ] Pés na linha y = 60; cabeça com o mesmo pixel box
- [ ] Camadas `corpo`, `arma`, `mao`, `secundario` com os nomes certos
- [ ] Tags no padrão do loader; loops fecham
- [ ] Tempos do ataque batem com o kit (5.1)
- [ ] Rodando no jogo e validado por outra pessoa
