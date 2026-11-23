# CLAUDE.md

Guia para o Claude Code (e para quem programa) neste repositório.

## Projeto


School Shift: roguelite de ação top-down para navegador, feito para uma game jam com o tema SHIFT.

- Stack: Phaser 3.90, TypeScript (strict), Vite, Vitest.
- Design: `GDD_SHIFT.md`. Divisão de tarefas e fluxo da equipe: `docs/WORKFLOW_EQUIPE.md`. Itens fora da 1.0: `docs/BACKLOG_POS_1.0.md`.
- Design de personagens e animações (guias, listas, especificações de arte): `docs/docCharArt/`. Todo documento novo desse assunto entra nessa pasta.
- O jogo é em português do Brasil (textos de UI, falas, dados em `src/data`). O código é em inglês.

## Comandos

```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest
npm run typecheck  # tsc --noEmit
npm run validate   # valida os JSONs de src/data
npm run build      # validate + typecheck + build (precisa passar antes de abrir PR)
```

## Regras obrigatórias

### Sem emojis
- Nenhum emoji em código, testes, mensagens de log, commits, PRs, issues ou documentos escritos pelo Claude.

### Sem comentários
- Não escrever comentários no código (nem `//`, nem `/* */`, nem JSDoc).
- O código precisa se explicar sozinho: nomes claros, funções pequenas, constantes com nome em vez de números soltos.
- Referências ao GDD, decisões e explicações vão na descrição do PR, na issue ou em `docs/`, não no código.
- Código existente com comentários: não remover em massa; só não acrescentar novos. Ao reescrever um trecho, ele sai sem comentários.

### Código em inglês
- Identificadores em inglês: variáveis, funções, classes, tipos, arquivos, chaves de evento novas, nomes de teste.
- Ficam em português apenas os textos que o jogador vê e os dados de conteúdo (`src/data/*.json`).
- Grande parte do código atual ainda tem nomes em português. Código novo é em inglês; renomear o legado só quando a task pedir ou quando o trecho já estiver sendo reescrito, sem misturar renomeação em massa com mudança de comportamento no mesmo PR.

## Boas práticas

### Arquitetura
- Estado da run em `RunState`; sistemas mudam o estado e emitem eventos pelo `EventBus`; cenas só desenham e capturam input.
- `src/core/` não importa Phaser: é lógica pura, testável no Node. Código que depende do Phaser fica em `entities/`, `systems/`, `combat/`, `scenes/` ou `ui/`.
- Regra de jogo nova nasce como função ou classe pura com teste no Vitest; a cena só chama.
- Números de balanceamento ficam em `src/config/balance.ts`; vocabulário fechado em `src/config/constants.ts`; conteúdo em `src/data/*.json`.
- Regras de jogo usam a caixa de colisão (ex.: `Enemy.hitRadius`), nunca o tamanho visual do sprite (`displayWidth`), para a arte não mudar o balanceamento.

### TypeScript
- `strict` sempre; sem `any` e sem `@ts-ignore`. Prefira tipos estreitos (`as const`, uniões de literais).
- Uma responsabilidade por arquivo e por função. Funções curtas, retorno antecipado em vez de `if` aninhado.
- Sem código morto, sem `console.log` esquecido. `console.warn` só para erro de conteúdo que a equipe precisa ver.
- Imports com o alias `@/` para `src/`.

### Testes
- Toda lógica pura nova ou alterada tem teste em `tests/<Nome>.test.ts`.
- Testes descrevem comportamento (`it('keeps the hitbox when art replaces the placeholder')`), não implementação.
- `npm run build` e `npm test` passam antes de qualquer PR.

### Assets
- Atlas do Aseprite (PNG + JSON) em `public/assets/atlases/` entram sozinhos (plugin `atlas-manifest` no `vite.config.ts`). Convenção de nomes das animações: `docs/WORKFLOW_EQUIPE.md`, seção 1.
- Música e SFX em OGG em `public/assets/audio/`.

### Git
- Uma branch por task, em inglês, a partir da `develop`: `feat/a-07-animation-loader`, `fix/b-03-hero-offset`.
- Conventional Commits em inglês (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`), mensagens curtas e no imperativo.
- PR pequeno para a `develop`, com o ID da task no título, revisão de um colega e a definição de pronto do `WORKFLOW_EQUIPE.md` cumprida.
- Nunca commitar `dist/`, `node_modules/` nem assets de teste.

### Descrição do PR
Todo PR segue este padrão, em português e nesta ordem: Status, O que já está feito, O que falta para fechar, Fora do escopo.

- **Status**: a branch e o destino, em uma linha (ex.: `Branch: feat/a-07-animation-loader (PR para a develop)`).
- **O que já está feito**: lista do que a entrega cobre, do ponto de vista de quem usa (equipe de arte, jogador, outros devs). Inclui convenções seguidas, o que foi testado no jogo e o resultado do build e dos testes (ex.: `Build e 94 testes passando`).
- **O que falta para fechar**: checklist do GitHub (`- [ ]`), um item por pendência, com o `@responsável` no início. Itens já resolvidos ficam marcados (`- [x]`). O último item é sempre `Merge na develop`.
- **Fora do escopo (para outras tasks)**: o que ficou de fora de propósito, com o ID da task que vai cuidar disso quando houver.

Modelo:

```markdown
Branch: `feat/<id>-<nome>` (PR para a `develop`)

**O que já está feito**

- ...
- Build e N testes passando.

**O que falta para fechar**

- [ ] @responsavel: ...
- [ ] @revisor: revisar o PR e ver rodando (definição de pronto)
- [ ] Merge na `develop`

**Fora do escopo (para outras tasks)**

- ... (fica com a <ID da task>)
```
