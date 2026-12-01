# Retratos pintados dos alunos (C-12)

Referência de estilo: `cida_passado.png` (Dona Cida, Passado).

## Como entra no jogo

1. Gere a imagem e salve aqui como `<id>_<era>.png` (ou `.jpg`/`.webp`). Ids: `cida`, `kenji`, `livia`, `duda`, `bene`, `rafa`, `tati`, `jonas`. Eras: `passado`, `futuro`.
2. Formato horizontal, perto de 16:10 (a referência tem 953x590). O retrato do jogo usa o centro da imagem em 5:3.
3. A miniatura da HUD é um quadrado no rosto. Sem recorte definido, o script pega um quadrado com metade da altura da imagem, centralizado no topo. Se o rosto estiver em outro lugar, defina o quadrado em `recortes.json` como `[x, y, lado]` em pixels da imagem original, como já está feito para `cida_passado`.
4. Rode `python art/tools/gerar_retratos.py`. O atlas `retratos_alunos` é refeito e o jogo usa a imagem nova. Quem ainda não tem imagem continua com o recorte do sprite.

## Prompt base (igual para todos)

```
pixel art portrait, detailed 16-bit fantasy RPG character art, three-quarter view bust,
character looking slightly to the right, head in the upper center of the frame,
holding their signature item in the foreground, rich warm rim light from the upper left,
plain near-black background (#1a1410), no text, no border, no logo, 16:10 horizontal
```

Some o prompt base com a descrição do aluno abaixo. Mantenha as cores do sprite do jogo para o aluno continuar reconhecível na arena.

## Passado (medieval, reino de Aurora)

| Arquivo | Descrição |
|---|---|
| `cida_passado` | pronta |
| `kenji_passado` | Kenji Flecha-Certa, 16-year-old Asian Brazilian boy, hunter in a green hood and green tunic with brown leather vest and quiver with red feathers, holding a wooden longbow |
| `livia_passado` | Livia of the Runes, 22-year-old woman with long straight brown hair, sorceress in a wine-red robe with gold belt, holding a wooden staff topped with a glowing orange rune orb |
| `duda_passado` | Duda Light-Fingers, 17-year-old boy, pickpocket in a brown hood, red scarf over the chin, leather jerkin, two short daggers |
| `bene_passado` | Friar Benedito, 58-year-old Black man with white hair and white beard, friar in a brown habit with a cream cross, holding a wooden staff with a golden head |
| `rafa_passado` | Rafa the Minstrel, 19-year-old joker with curly brown hair and a big grin, red feathered cap, red and yellow doublet, holding a lute |
| `tati_passado` | Tati the Apothecary, 20-year-old woman with teal headscarf and gold earrings, cream blouse and brown skirt, holding small potion flasks |
| `jonas_passado` | Brother Jonas, 18-year-old monk fighter, brown skin, white headband, bare-armed tan gi with dark belt, fists wrapped in cloth |

## Futuro (cyberpunk, Neo-Aurora)

| Arquivo | Descrição |
|---|---|
| `cida_futuro` | CDA-1 "Bulwark", 63-year-old grey-haired woman, security cyborg in navy armor with cyan neon lines and a cyan visor, holding a cyan plasma tower shield and a glowing cyan staff |
| `kenji_futuro` | Kenji.exe, 16-year-old Asian Brazilian boy, smartgun sniper in a violet hooded techwear coat with cyan visor, holding a neon compound bow rifle |
| `livia_futuro` | L1V14, 22-year-old woman with long brown hair, netrunner in black techwear with magenta neon trim and a pink visor, holding a staff with a white crystal |
| `duda_futuro` | Duda//Ghost, 17-year-old courier runner in a navy hood, green neon face mask, grey jacket with green strap, holding a glowing orange thermal blade |
| `bene_futuro` | Dr. Bene, 58-year-old Black street doctor with white hair and beard, grey medical coat with green neon cross, cyan monocle, holding an injector staff with a green crystal |
| `rafa_futuro` | DJ R4FA, 19-year-old with curly brown hair and a grin, black hat with orange neon band, dark jacket, red visor glasses, holding a speaker turntable |
| `tati_futuro` | T4T1, 20-year-old street chemist with violet bob hair and violet glasses, black jacket with violet neon panel, holding glowing chemical vials |
| `jonas_futuro` | J0NAS, 18-year-old ring fighter, brown skin, red and white headband, dark tank jacket with red belt, one bionic metal arm |
