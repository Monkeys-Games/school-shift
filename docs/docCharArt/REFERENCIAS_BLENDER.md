# Referências para o pipeline do Blender

O que cada personagem precisa de referência visual antes de ser modelado e animado no Blender (pipeline em `art/tools/blender/`). Serve para quem prepara as imagens de referência e para conferir se está tudo lá antes de começar.

O Kenji (Passado) foi o primeiro feito assim e é o padrão de proporção e de estilo.

## 1. Padrão de proporção (igual ao Kenji)

- Quadro 64x64, sola em y60, 1 px de margem em volta.
- Personagem chibi: cabeça grande, cerca de 2,5 cabeças de altura no total (cabeça com cerca de 22 px de 60).
- Corpo curto, braços curtos, botas ocupando o último quarto da altura.
- Luz vinda de cima à esquerda em todas as vistas.

Não precisa vir pronto na referência (o pipeline faz sozinho): sombreamento em 3 tons, contorno de 1 px, conversão para a paleta da era, encaixe no quadro de 64x64.

## 2. Lista de referências por personagem

### 2.1 Folha de modelo (obrigatória)

Uma folha com o personagem parado, mesma escala e fundo liso, nas vistas:

| Vista | Para quê |
|---|---|
| Frente | vista `down` e modelagem principal |
| Costas | vista `up` (capa, cabelo, o que vai nas costas) |
| Lado direito | vista `side` (o jogo espelha para a esquerda) |
| Esquerda (opcional) | só se o lado esquerdo for diferente do direito (arma ou escudo de um lado só) |

A pose parada é a mesma que vira o `idle`: arma e item secundário nas mãos, do jeito que o personagem fica em combate.

### 2.2 Detalhes ampliados (obrigatória)

Em 64 px, rosto e detalhes pequenos são desenhados à mão por cima do render. Por isso precisam de imagem própria:

- Rosto de frente e de perfil (olhos, sobrancelhas, boca, cabelo que aparece).
- Cabelo ou cabeça de costas, se tiver penteado (coque, trança, rabo).
- Enfeites pequenos: joias, broches, fivelas, alfinetes, botões.

### 2.3 Arma e item secundário (obrigatória)

Cada um sozinho, de frente e de lado, na escala do personagem:

| Camada | O que é | Exemplo |
|---|---|---|
| `arma` | arma principal | arco do Kenji |
| `mao` | mão que segura a arma (luva, manopla) | luva do Kenji |
| `secundario` | item que não é a arma | aljava do Kenji |

### 2.4 Cores (recomendada)

Uma faixa com as cores de cada material (tecido, couro, metal, pele, cabelo). Basta uma cor por material: o pipeline gera os 3 tons e encaixa na paleta da era (`art/source/paletas/<era>.gpl`).

### 2.5 Poses de ação (recomendada)

Uma referência por ação, mostrando as poses-chave. Não precisa ter todos os quadros: o pipeline gera os intermediários. Basta a pose mais forte de cada fase.

| Ação | Direções | Quadros | Poses-chave que a referência deve mostrar |
|---|---|---|---|
| `idle` | frente, costas, lado | 4 | só a pose parada (vem da folha de modelo) |
| `walk` | frente, costas, lado | 6 | passada de lado: perna da frente esticada, perna de trás dobrada, braços em oposição |
| `attack` | frente, costas, lado | 4 | preparação → golpe → extensão → recuperação |
| `skill` | frente, costas, lado | 4 | pose da Habilidade do kit |
| `skill_hold` | frente, costas, lado | 2 | só Guardiã e Atirador: pose segurando a Habilidade |
| `dash` | frente, costas, lado | 2 | corpo inclinado na direção do movimento |
| `entry` | sem direção | 3 | gerada sozinha a partir do `idle` (traço → cores chapadas → completo) |
| `death` | sem direção | 5 | perde o equilíbrio → joelhos → cai → no chão |

## 3. Lista da Dama Cida (Passado)

Base: ficha e prévia aprovadas em `GUIA_PERSONAGENS_COMBATE.md` e `art/preview/cida_passado_idle_down_64.png`. A referência nova deve manter o figurino e passar para a proporção do Kenji.

### 3.1 Folha de modelo

- [ ] Frente, costas e lado direito, parada, com cetro e escudo.
- [ ] Esquerda: o cetro fica na mão direita e o escudo na esquerda, então o lado esquerdo mostra o escudo à frente do corpo. Precisa de referência própria ou da confirmação de que o lado espelhado serve.

### 3.2 Detalhes ampliados

- [ ] Rosto de frente e de perfil: 63 anos, rugas leves, brincos dourados.
- [ ] Coque grisalho com tiara dourada, de frente, de lado e de costas.
- [ ] Estola de pelo branco nos ombros, broche com joia vermelha, medalhão do cinto.

### 3.3 Arma e item secundário

- [ ] `arma`: cetro dourado com ponta em estrela, de frente e de lado.
- [ ] `mao`: luva de couro da mão do cetro.
- [ ] `secundario`: escudo de pipa creme com borda e cruz douradas, de frente, de lado e de costas (o lado de dentro aparece na vista de costas).

### 3.4 Cores

- [ ] Capa verde com acabamento dourado, túnica creme, tabardo vermelho, cruz e cetro dourados, estola branca, botas de couro, pele, cabelo grisalho.

### 3.5 Poses de ação

| Ação | O que a referência deve mostrar | Tempo (guia 5.1) |
|---|---|---|
| `walk` | passada de senhora firme, capa balançando atrás | 90 a 110 ms por quadro |
| `attack` | golpe de escudo e cetro em arco de 90°: preparação com o escudo recuado, golpe varrendo, extensão, volta | 200 · 60 · 160 · 180 ms |
| `skill` (Bloqueio) | escudo erguido à frente do corpo, firme | 80 a 150 ms por quadro |
| `skill_hold` | mesma pose do Bloqueio, escudo vibrando 1 px | 150 ms, em loop |
| `dash` | corpo inclinado, capa esticada para trás | 60 a 80 ms |
| `death` | cai apoiada no escudo ou solta o cetro | 100 a 200 ms |
| `entry` (Investida) | não precisa: sai do `idle`; a onda de choque é efeito separado | 60 a 80 ms |
