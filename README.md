# School Shift

**English** | [Português](README.pt-BR.md)

A top-down action roguelite for the browser, made for [GitHub Game Off 2026](https://itch.io/jam/game-off-2026) on the theme **SHIFT**.

It is the last History class of the semester at a public school, and the teacher wants to keep a tired class awake. He tells the legend of Aurora, a medieval kingdom in the past and a cyberpunk megacity in the future, and puts four students in the story as its heroes. Then the chalk turns out to be magic: whatever he writes on the board really happens.

## How to play

The two Shift keys are the heart of the game:

- **Right Shift** swaps the student in the fight. Each student has an entry move, and swapping in the right order triggers synergies (Pairs, Trios and Quartets).
- **Left Shift** freezes the world when the Chalk meter is full and takes you back to the classroom. There you choose how the story goes on and who joins the party, then spin the chalk roulette: three buffs for your class and one for the villain.

A run has three chapters with branching maps, combat rooms, elites, shops, events and a boss at the end of each chapter. The more you exaggerate the story, the stronger the rewards, for you and for the villain.

The **card collection** (C, the pause menu or the title menu) shows every buff for your class and for the villain. Cards you have never seen stay face down as "???", and class buffs are grouped by rarity.

### Controls

| Action | Keys |
|---|---|
| Move | WASD or arrow keys |
| Attack | J or left click |
| Skill | K or right click |
| Dash | Space or L |
| Back to class (time shift) | Left Shift or T |
| Swap student | Right Shift or E |
| Interact | F |
| Pause | P or Esc |
| Show or hide controls | H |
| Screen guide | G |
| Card collection | C or B |

Every key can be remapped in Options. There is also a one-hand mode that moves everything to the left side of the keyboard.

### Options and accessibility

- English (default) and Portuguese, switched in Options.
- Key remapping and one-hand mode.
- Color-blind filters (protanopia, deuteranopia and tritanopia).
- Toggles for reduced flashes, screen shake, hit-stop and tutorial hints.

## Running locally

Requires Node 22.6 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run typecheck  # tsc --noEmit
npm run validate   # checks the JSON content in src/data
npm run build      # validate + typecheck + build into dist/
```

The build uses relative paths (`base: './'`), so the contents of `dist/` can be zipped and uploaded to itch.io as an HTML game.

## Tech

- Phaser 3.90, TypeScript (strict) and Vite.
- Music and sound effects are synthesized in code, with optional OGG stems in `public/assets/audio/`.
- Sprites were modeled in Blender and assembled in Aseprite. The atlases live in `public/assets/atlases/` and are picked up automatically by the build.

## Project structure

```
src/
├─ config/     balance numbers, closed vocabulary and default key bindings
├─ core/       pure game logic with no Phaser dependency, tested in Node
├─ systems/    party, synergies, buffs, roulette, narration, map, spawns, music
├─ combat/     arena, damage, projectiles, the 8 student kits and combat effects
├─ entities/   heroes, enemies and one behavior per enemy
├─ scenes/     one scene per screen (title, classroom, world, HUD, map, options, credits)
├─ shaders/    WebGL pipelines (time transition, color-blind filter)
├─ ui/         chalk text, menus, HUD pieces, roulette and buff cards
└─ data/       content in JSON: students, buffs, morals, enemies, bosses, story scenes, rooms, translations
tests/         Vitest suites
tools/         data validator that runs in the build
public/assets/ atlases, audio, fonts and UI images
docs/          game design document (GDD_SHIFT.en-US.pdf and GDD_SHIFT.pt-BR.pdf)
```

Run state lives in `RunState`. Systems change that state and publish events on the `EventBus`, and scenes only draw and read input. New story scenes are JSON files in `src/data/scenes/`.

## Team

Monkeys Games:

- Henrique Dias, game developer
- Lucas Nery, game designer
- Lucas Vieira, game developer
- Vinicius Cordeiro, game developer

## Third-party code

`src/core/zzfx.ts` is adapted from [ZzFX](https://github.com/KilledByAPixel/ZzFX) 1.4.0, (c) 2019 Frank Force, MIT License.
