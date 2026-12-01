# Arte pintada das cartas de buff (B-11, UI08 e UI09)

Mesmo estilo dos retratos dos alunos (`art/source/retratos/`). Use um retrato como referência de estilo no gerador.

## Como entra no jogo

1. Salve cada imagem nesta pasta com o nome da tabela (`.png`, `.jpg` ou `.webp`).
2. Rode `python art/tools/gerar_cartas.py`. O atlas `cartas_buff` é refeito e o jogo usa a imagem nova.
3. Pode mandar aos poucos. O que ainda não tiver imagem continua com a arte de pixel gerada pelo script:
   - carta sem moldura pintada: moldura de pixel da raridade;
   - buff sem ilustração própria: ilustração da tag dele;
   - tag sem ilustração: ícone da tag.
4. As cartas do vilão usam a ilustração da tag do buff inimigo.

Formatos:
- Molduras e verso: vertical, 2:3 (por exemplo 832x1248). O jogo usa a imagem inteira como a carta.
- Ilustrações (tags e buffs): quadrada, 1:1 (por exemplo 1024x1024). A ilustração ocupa quase a carta inteira e o jogo usa um recorte vertical do centro (mais ou menos 3:4), então mantenha o assunto no meio e de pé, sem se espalhar para os lados.

## Prompt base das ilustrações

```
pixel art illustration, detailed 16-bit fantasy RPG item art, single centered subject,
dramatic warm rim light from the upper left, plain near-black background (#1a1410),
subject centered and fills the middle of the image, vertical composition, no text, no letters, no border, square 1:1
```

## Molduras e verso

```
pixel art trading card frame, ornate 16-bit fantasy RPG style, vertical 2:3, front view,
thick decorated border, large plain dark slate interior left empty for text,
no text, no letters, no illustration inside, plain near-black background (#1a1410)
```

| Arquivo | Descrição |
|---|---|
| `moldura_comum` | simple worn chalk-white stone border, minimal ornament |
| `moldura_raro` | blue enamel and silver border with small sapphire studs in the corners |
| `moldura_epico` | violet arcane border with glowing purple runes and amethyst corners |
| `moldura_lendario` | heavy gold filigree border with a sun crest at the top and warm golden glow |
| `moldura_vilao` | dark iron border with blood-red cracks, thorns and a small skull at the top |
| `verso` | card back: dark green chalkboard surface, chalk-drawn clock in the center, chalk doodle border, school-meets-fantasy feel |

## Ilustração por tag

| Arquivo | Tag | Descrição |
|---|---|---|
| `tag_bravura` | Bravura | crossed sword and fist over a red banner, fiery red glow |
| `tag_engenho` | Engenho | brass gear with a lens and spark, steel blue glow |
| `tag_astucia` | Astúcia | silver fox mask with a green diamond rune, emerald glow |
| `tag_coracao` | Coração | glowing pink heart held by two hands, warm pink light |
| `tag_caos` | Caos | cracked purple potion bottle spilling sparks and smoke, violet glow |

## Ilustração por buff

| Arquivo | Buff | Descrição |
|---|---|---|
| `buff_B01` | Lâmina Afiada | sword edge being sharpened on a whetstone, bright sparks |
| `buff_B02` | Pele de Ferro | forearm turning into iron plates, metallic sheen |
| `buff_B03` | Grito de Guerra | war horn blowing a red shockwave |
| `buff_B04` | Fúria do Último | cracked helmet with burning red eyes in its visor |
| `buff_B05` | Lenda Viva | golden laurel crown over a pile of defeated enemy helmets |
| `buff_B06` | Pólvora / Overclock | powder keg with a glowing circuit fuse, half medieval half cyber |
| `buff_B07` | Mira Calibrada | brass scope crosshair locked on a target, blue glint |
| `buff_B08` | Ricochete | arrow bouncing off a stone wall leaving a bright trail |
| `buff_B09` | Torre Portátil | small brass turret on a tripod firing a bolt |
| `buff_B10` | Reação em Cadeia | chain of small explosions linked by lightning |
| `buff_B11` | Pés Leves | winged boots leaving green wind trails |
| `buff_B12` | Esquiva Treinada | cloaked figure dodging, motion afterimages |
| `buff_B13` | Troca Relâmpago | two hands passing a glowing baton, green lightning |
| `buff_B14` | Sombra no Dash | shadow clone splitting from a running figure |
| `buff_B15` | Déjà Vu | broken hourglass with sand flowing upwards, green glow |
| `buff_B16` | Lanche da Cantina | school lunch tray with bread, fruit and juice, cozy light |
| `buff_B17` | Fôlego | resting figure surrounded by soft pink healing motes |
| `buff_B18` | Escudo de Giz | round shield drawn in glowing white chalk lines |
| `buff_B19` | Segunda Chance | pink phoenix feather rising from ashes |
| `buff_B20` | Turma Unida | four hands stacked together in a circle, golden light |
| `buff_B21` | Sangue Quente | bubbling red vial with steam, angry purple sparks |
| `buff_B22` | Faísca Instável | crackling purple spark about to explode |
| `buff_B23` | Pacto do Giz | chalk stick bound by a glowing purple contract scroll |
| `buff_B24` | Maldição Compartilhada | cursed purple mirror reflecting a strike back |
| `buff_B25` | Paradoxo | spinning wheel with six pointers inside a purple vortex |
