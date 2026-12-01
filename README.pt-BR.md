# School Shift

[English](README.md) | **Português**

Roguelite de ação top-down para navegador, feito para a [GitHub Game Off 2026](https://itch.io/jam/game-off-2026) com o tema **SHIFT**.

É a última aula de História do semestre numa escola pública, e o professor quer manter acordada uma turma cansada. Ele conta a lenda de Aurora, um reino medieval no passado e uma megacidade cyberpunk no futuro, e coloca quatro alunos na história como heróis. Aí ele descobre que o giz é mágico: o que ele escreve na lousa acontece de verdade.

## Como jogar

As duas teclas Shift são o centro do jogo:

- **Right Shift** troca o aluno que está lutando. Cada aluno tem um golpe de entrada, e trocar na ordem certa dispara sinergias (Pares, Trios e Quartetos).
- **Left Shift** congela o mundo quando o medidor de Giz enche e leva de volta à sala de aula. Lá você escolhe como a história continua e quem entra na party, e gira a roleta de giz: três buffs para a turma e um para o vilão.

Uma run tem três capítulos com mapas ramificados, salas de combate, elites, loja, eventos e um chefe no fim de cada capítulo. Quanto mais você exagera a história, mais fortes ficam as recompensas, para você e para o vilão.

A **coleção de cartas** (C, menu de pausa ou menu do título) mostra todos os buffs da turma e do vilão. As cartas que você nunca viu ficam viradas, com "???", e os buffs da turma ficam separados por raridade.

### Controles

| Ação | Teclas |
|---|---|
| Mover | WASD ou setas |
| Atacar | J ou clique esquerdo |
| Habilidade | K ou clique direito |
| Dash | Espaço ou L |
| Voltar para a aula (troca de tempo) | Left Shift ou T |
| Trocar de aluno | Right Shift ou E |
| Interagir | F |
| Pausa | P ou Esc |
| Mostrar ou ocultar os controles | H |
| Guia da tela | G |
| Coleção de cartas | C ou B |

Todas as teclas podem ser trocadas nas Opções. Também há um modo uma mão, que leva tudo para o lado esquerdo do teclado.

### Opções e acessibilidade

- Inglês (padrão) e português, com a troca nas Opções.
- Troca de teclas e modo uma mão.
- Filtros de daltonismo (protanopia, deuteranopia e tritanopia).
- Chaves para reduzir flashes, tremor de tela, congelamento no golpe e dicas do tutorial.

## Rodar localmente

Precisa do Node 22.6 ou mais novo.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes (Vitest)
npm run typecheck  # tsc --noEmit
npm run validate   # confere os JSONs de src/data
npm run build      # validate + typecheck + build em dist/
```

O build usa caminhos relativos (`base: './'`), então o conteúdo de `dist/` pode ser compactado e enviado ao itch.io como jogo HTML.

## Tecnologia

- Phaser 3.90, TypeScript (strict) e Vite.
- Música e efeitos sonoros sintetizados em código, com stems OGG opcionais em `public/assets/audio/`.
- Sprites modelados no Blender e montados no Aseprite. Os atlas ficam em `public/assets/atlases/` e entram sozinhos no build.

## Estrutura do projeto

```
src/
├─ config/     números de balanceamento, vocabulário fechado e teclas padrão
├─ core/       lógica pura do jogo, sem Phaser, testada no Node
├─ systems/    party, sinergias, buffs, roleta, narração, mapa, spawns, música
├─ combat/     arena, dano, projéteis, os 8 kits dos alunos e efeitos de combate
├─ entities/   heróis, inimigos e um comportamento por inimigo
├─ scenes/     uma cena por tela (título, sala de aula, mundo, HUD, mapa, opções, créditos)
├─ shaders/    pipelines de WebGL (transição de tempo, filtro de daltonismo)
├─ ui/         texto a giz, menus, peças da HUD, roleta e cartas de buff
└─ data/       conteúdo em JSON: alunos, buffs, morais, inimigos, chefes, cenas da história, salas, traduções
tests/         testes do Vitest
tools/         validador dos dados, que roda no build
public/assets/ atlas, áudio, fontes e imagens da UI
docs/          documento de design do jogo (GDD_SHIFT.pt-BR.pdf e GDD_SHIFT.en-US.pdf)
```

O estado da run fica no `RunState`. Os sistemas mudam esse estado e publicam eventos no `EventBus`, e as cenas só desenham e leem o input. Cenas novas da história são arquivos JSON em `src/data/scenes/`.

## Equipe

Monkeys Games:

- Henrique Dias, desenvolvedor
- Lucas Nery, game designer
- Lucas Vieira, desenvolvedor
- Vinicius Cordeiro, desenvolvedor

## Código de terceiros

`src/core/zzfx.ts` é adaptado do [ZzFX](https://github.com/KilledByAPixel/ZzFX) 1.4.0, (c) 2019 Frank Force, licença MIT.
