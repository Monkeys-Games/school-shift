// GDD 15.6 — valida os JSONs de conteúdo no `npm run build` (falha se algo quebrar o schema).
// Roda em Node puro (type stripping do Node ≥ 22.6), sem bundler: `node tools/validate-data.ts`.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BUFF_EFFECTS, BUFF_TRIGGERS, ERAS, FINAL_SCENE_ERA, RARIDADES, STATS, TAGS } from '../src/config/constants.ts';

const DATA = join(import.meta.dirname, '..', 'src', 'data');
const errors: string[] = [];

type Json = Record<string, any>;
const read = (file: string): Json[] => JSON.parse(readFileSync(join(DATA, file), 'utf8'));
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);
const oneOf = (where: string, field: string, value: unknown, allowed: readonly unknown[]) => {
  if (!allowed.includes(value)) fail(where, `${field} inválido "${String(value)}" (esperado: ${allowed.join(', ')})`);
};

function uniqueIds(file: string, items: Json[]): Set<string> {
  const ids = new Set<string>();
  for (const it of items) {
    if (typeof it.id !== 'string') fail(file, `item sem id: ${JSON.stringify(it).slice(0, 60)}`);
    else if (ids.has(it.id)) fail(file, `id duplicado ${it.id}`);
    else ids.add(it.id);
  }
  return ids;
}

function checkEffects(where: string, efeitos: Json[]) {
  if (!Array.isArray(efeitos) || efeitos.length === 0) return fail(where, 'efeitos vazio');
  for (const e of efeitos) {
    oneOf(where, 'efeito.tipo', e.tipo, BUFF_EFFECTS);
    if (e.tipo === 'modStat') {
      oneOf(where, 'efeito.stat', e.stat, STATS);
      oneOf(where, 'efeito.op', e.op, ['add', 'mul']);
      if (typeof e.valor !== 'number') fail(where, 'modStat sem valor numérico');
    }
  }
}

// heroes
const heroes = read('heroes.json');
const heroIds = uniqueIds('heroes.json', heroes);
for (const h of heroes) {
  const w = `heroes.json ${h.id}`;
  oneOf(w, 'tagFavorita', h.tagFavorita, TAGS);
  for (const f of ['hp', 'velocidade']) if (!(h[f] > 0)) fail(w, `${f} deve ser > 0`);
  oneOf(w, 'ataque.tipo', h.ataque?.tipo, ['melee', 'projetil']);
  for (const era of ERAS) if (!h.figurino?.[era]) fail(w, `figurino ${era} ausente`);
}

// buffs
const buffs = read('buffs.json');
uniqueIds('buffs.json', buffs);
for (const b of buffs) {
  const w = `buffs.json ${b.id}`;
  oneOf(w, 'tag', b.tag, TAGS);
  oneOf(w, 'raridade', b.raridade, RARIDADES);
  oneOf(w, 'gatilho', b.gatilho, BUFF_TRIGGERS);
  if (!(b.max >= 1)) fail(w, 'max deve ser ≥ 1');
  checkEffects(w, b.efeitos);
}
// GDD 7.1: a roleta precisa de pelo menos 1 buff Comum por tag (fallback final).
for (const tag of TAGS) {
  if (!buffs.some((b) => b.tag === tag && b.raridade === 'comum')) fail('buffs.json', `nenhum buff Comum na tag ${tag}`);
}

// morais
const morals = read('morals.json');
const moralIds = uniqueIds('morals.json', morals);
for (const m of morals) {
  const w = `morals.json ${m.id}`;
  oneOf(w, 'gatilho', m.gatilho, BUFF_TRIGGERS);
  oneOf(w, 'icone', m.icone, ['espada', 'escudo', 'coracao', 'moeda', 'relogio']);
  if (m.visivel !== false) fail(w, 'Moral deve ter visivel: false');
  checkEffects(w, m.efeitos);
}

// buffs do inimigo
const enemyBuffs = read('enemyBuffs.json');
uniqueIds('enemyBuffs.json', enemyBuffs);
for (const x of enemyBuffs) {
  const w = `enemyBuffs.json ${x.id}`;
  oneOf(w, 'tag', x.tag, TAGS);
  if (!Array.isArray(x.valores) || x.valores.length !== 4) fail(w, 'valores precisa de 4 números (C/R/É/L)');
}
for (const tag of TAGS) {
  if (!enemyBuffs.some((x) => x.tag === tag)) fail('enemyBuffs.json', `nenhum buff de vilão na tag ${tag}`);
}

// inimigos
const enemies = read('enemies.json');
uniqueIds('enemies.json', enemies);
for (const e of enemies) {
  for (const era of ERAS) if (!e.skin?.[era]) fail(`enemies.json ${e.id}`, `skin ${era} ausente`);
}

// chefes (GDD 6.3)
const bosses = read('bosses.json');
uniqueIds('bosses.json', bosses);
for (const id of ['B1', 'B2', 'B3']) if (!bosses.some((b) => b.id === id)) fail('bosses.json', `chefe ${id} ausente`);
for (const b of bosses) if (typeof b.derrota !== 'string' || b.derrota.trim() === '') fail(`bosses.json ${b.id}`, 'derrota vazia');

const synergies = read('synergies.json');
uniqueIds('synergies.json', synergies);
const chainLengthByLevel: Record<string, number> = { par: 2, trio: 3, quarteto: 4 };
for (const synergy of synergies) {
  const where = `synergies.json ${synergy.id}`;
  oneOf(where, 'nivel', synergy.nivel, Object.keys(chainLengthByLevel));
  const chain: unknown[] = Array.isArray(synergy.corrente) ? synergy.corrente : [];
  if (chain.length !== chainLengthByLevel[synergy.nivel]) fail(where, `corrente com ${chain.length} alunos para o nível ${synergy.nivel}`);
  const firstWildcard = chain.indexOf('*');
  const wildcardTail = firstWildcard > 0 && chain.slice(firstWildcard).every((heroId) => heroId === '*');
  if (firstWildcard !== -1 && !wildcardTail) fail(where, 'o "*" só pode aparecer no fim da corrente, depois do Coringa');
  if (wildcardTail && synergy.nivel === 'trio') fail(where, 'Trio não pode ter "*" (Extras de Coringa são de nível quarteto)');
  if (wildcardTail && synergy.nivel === 'par' && firstWildcard !== 1) fail(where, 'Par de Coringa precisa de 1 "*"');
  chain.forEach((heroId) => {
    if (heroId === '*') return;
    oneOf(where, 'corrente', heroId, [...heroIds]);
  });
  for (const field of ['efeitoMs', 'danoPorSegundo', 'lento', 'multDuracaoTrio', 'multRaioTrio', 'raio', 'atordoamentoMs']) {
    if (synergy[field] !== undefined && !(typeof synergy[field] === 'number' && synergy[field] > 0)) fail(where, `${field} precisa ser positivo`);
  }
  if (typeof synergy.nome !== 'string' || synergy.nome.length === 0) fail(where, 'sem nome');
  if (typeof synergy.duracaoMs !== 'number' || synergy.duracaoMs <= 0) fail(where, 'duracaoMs precisa ser positivo');
  if (typeof synergy.valor !== 'number') fail(where, 'valor precisa ser numérico');
}

// salas (GDD 9.4): grade 30×17, borda de 1 tile é parede; a linha 8 nas colunas 1–2 e 27–28 fica livre (portas)
const roomFiles = readdirSync(join(DATA, 'rooms')).filter((f) => f.endsWith('.json'));
const rooms: Json[] = roomFiles.map((f) => ({ file: f, ...JSON.parse(readFileSync(join(DATA, 'rooms', f), 'utf8')) }));
uniqueIds('rooms/', rooms);
const dentro = (x: number, y: number) => x >= 1 && x <= 28 && y >= 1 && y <= 15;
for (const r of rooms) {
  const w = `rooms/${r.file}`;
  oneOf(w, 'tipo', r.tipo, ['combate', 'arena', 'vazia']);
  for (const o of r.obstaculos ?? []) {
    oneOf(w, 'obstaculo.tipo', o.tipo, ['baixo', 'alto']);
    if (!dentro(o.x, o.y) || !dentro(o.x + o.w - 1, o.y + o.h - 1)) fail(w, `obstáculo fora da sala em (${o.x},${o.y})`);
    const bloqueiaPorta = o.y <= 8 && o.y + o.h - 1 >= 8 && (o.x <= 2 || o.x + o.w - 1 >= 27);
    if (bloqueiaPorta) fail(w, `obstáculo bloqueia uma porta em (${o.x},${o.y})`);
  }
  for (const [x, y] of r.spawns ?? []) {
    if (!dentro(x, y)) fail(w, `spawn fora da sala em (${x},${y})`);
    const emObstaculo = (r.obstaculos ?? []).some((o: Json) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
    if (emObstaculo) fail(w, `spawn dentro de obstáculo em (${x},${y})`);
  }
  if (r.tipo !== 'vazia' && (r.spawns ?? []).length === 0) fail(w, 'sala sem spawns');
}
for (const tipo of ['combate', 'arena', 'vazia']) {
  if (!rooms.some((r) => r.tipo === tipo)) fail('rooms/', `nenhuma sala do tipo ${tipo}`);
}

// cenas narrativas
const sceneFiles = readdirSync(join(DATA, 'scenes')).filter((f) => f.endsWith('.json'));
const scenes: Json[] = sceneFiles.map((f) => ({ file: f, ...JSON.parse(readFileSync(join(DATA, 'scenes', f), 'utf8')) }));
uniqueIds('scenes/', scenes);
for (const s of scenes) {
  const w = `scenes/${s.file}`;
  oneOf(w, 'era', s.era, [...ERAS, FINAL_SCENE_ERA]);
  if (!Array.isArray(s.opcoes) || s.opcoes.length < 2) fail(w, 'precisa de pelo menos 2 opções');
  for (const [i, o] of (s.opcoes ?? []).entries()) {
    const wo = `${w} opção ${i + 1}`;
    oneOf(wo, 'tag', o.tag, TAGS);
    oneOf(wo, 'exagero', o.exagero, [0, 1, 2]);
    if (!moralIds.has(o.moral)) fail(wo, `Moral desconhecida ${o.moral}`);
    if (!o.texto.includes('{a}') || !o.texto.includes('{b}')) fail(wo, 'texto precisa de {a} e {b} (dupla chamada pelo nome)');
    if (!/__.+?__/.test(o.texto)) fail(wo, 'texto sem __pista__ sublinhada');
  }
}

const credits = read('credits.json');
if (credits.length === 0) fail('credits.json', 'a equipe precisa de pelo menos uma pessoa');
for (const [i, c] of credits.entries()) {
  const w = `credits.json item ${i + 1}`;
  if (typeof c.nome !== 'string' || c.nome.trim() === '') fail(w, 'nome vazio');
  if (typeof c.funcao !== 'string' || c.funcao.trim() === '') fail(w, 'funcao vazia');
  const previous = credits[i - 1];
  if (previous && String(previous.nome).localeCompare(String(c.nome), 'pt-BR') > 0) fail(w, `fora da ordem alfabética (${c.nome} antes de ${previous.nome})`);
}

const endings = read('endings.json');
uniqueIds('endings.json', endings);
for (const e of endings) {
  const w = `endings.json ${e.id}`;
  oneOf(w, 'id', e.id, ['fimDaAula', 'derrota']);
  if (typeof e.titulo !== 'string' || e.titulo.length === 0) fail(w, 'titulo vazio');
  if (!Array.isArray(e.linhas) || e.linhas.some((l: unknown) => typeof l !== 'string')) fail(w, 'linhas precisa ser uma lista de textos');
}

const readObject = (file: string): Json => JSON.parse(readFileSync(join(DATA, file), 'utf8'));
function requireText(where: string, value: unknown, placeholders: readonly string[] = []) {
  if (typeof value !== 'string' || value.trim() === '') return fail(where, 'texto vazio ou ausente');
  for (const key of placeholders) if (!value.includes(`{${key}}`)) fail(where, `texto sem {${key}}`);
}
function requireTexts(file: string, root: Json, spec: Record<string, readonly string[]>) {
  for (const [path, placeholders] of Object.entries(spec)) {
    const value = path.split('.').reduce<unknown>((node, key) => (node as Json | undefined)?.[key], root);
    requireText(`${file} ${path}`, value, placeholders);
  }
}
const perEra = (prefix: string, placeholders: readonly string[] = []) =>
  Object.fromEntries(ERAS.map((era) => [`${prefix}.${era}`, placeholders]));

requireTexts('lines.json', readObject('lines.json'), {
  'presente.boasVindas': [],
  ...perEra('presente.eras'),
  'presente.revelacao': [],
  'presente.reacaoRevelacao': [],
  'presente.equipeNova': ['nomes'],
  'presente.voluntarios': ['nomes'],
  'presente.mesmaTurma': ['nomes'],
  'presente.salvoPeloSinal': [],
  'presente.dupla': ['a', 'b', 'x', 'y'],
  'presente.freioRoleta': [],
  'presente.cartasGanhas': ['cartas'],
  'presente.turmaGanhou': [],
  'presente.vilaoGanhou': [],
  'presente.guardarCartas': ['teclas'],
  'presente.escolherEra': ['teclas'],
  'presente.escolherHistoria': ['teclas'],
  'presente.previaEntra': ['nomes'],
  'presente.previaEntram': ['nomes'],
  'presente.previaSai': ['nomes'],
  'presente.previaSaem': ['nomes'],
  'presente.previaMesmaTurma': [],
  'acao.mareVirou': [],
  'acao.reacaoMoral': [],
  'acao.gizEsfarelou': ['giz'],
  'acao.recarga': ['tempo'],
  'acao.refrao': ['trocas'],
  'acao.trocaLivre': [],
  'acao.trocasLivres': [],
  'acao.refraoCurto': ['trocas'],
});

const MAP_NODE_TYPES = ['combate', 'elite', 'evento', 'loja', 'recreio', 'salaDeAula', 'chefe'];
requireTexts('map.json', readObject('map.json'), {
  ...Object.fromEntries(MAP_NODE_TYPES.flatMap((tipo) => [[`nos.${tipo}.nome`, []], [`nos.${tipo}.descricao`, []]])),
  instrucao: [],
  ...perEra('loja.nome'),
  'loja.saldo': ['notas'],
  'loja.marmita': ['preco', 'cura'],
  'loja.gizNovo': ['preco', 'giz'],
  'loja.sair': [],
  'loja.semNotas': [],
  'recreio.titulo': [],
  'recreio.texto': [],
  'recreio.descansar': ['cura'],
  'recreio.estudar': [],
  'recreio.nadaParaEstudar': [],
  ...perEra('evento.titulo'),
  ...perEra('evento.texto'),
  'evento.aceitar': ['hp', 'giz'],
  'evento.recusar': ['notas'],
});

const ONBOARDING_HINTS = ['move', 'partySwap', 'timeShift', 'brake', 'shiftSides'];
requireTexts('tutorial.json', readObject('tutorial.json'), {
  ...Object.fromEntries(ONBOARDING_HINTS.map((hint) => [`dicas.${hint}`, hint === 'move' ? ['ataque'] : []])),
  'teclasDeAderencia.abertura': [],
  'teclasDeAderencia.usar': ['usos'],
  'teclasDeAderencia.usarTroca': ['teclas'],
  'teclasDeAderencia.usarAula': ['teclas'],
  'teclasDeAderencia.semTecla': ['acoes'],
  'teclasDeAderencia.acaoTroca': [],
  'teclasDeAderencia.acaoAula': [],
});

const CONTROL_LABELS = ['escolher', 'confirmar', 'mover', 'atacar', 'habilidade', 'dash', 'trocar', 'aula', 'pausa', 'ocultar', 'guia'];
const GUIDES = ['aula', 'roleta', 'cartas', 'mapa', 'salas', 'buffs', 'chefe'];
const tutorialTexts = readObject('tutorial.json');
requireTexts('tutorial.json', tutorialTexts, {
  'controles.titulo': [],
  'controles.mostrar': [],
  'controles.clique': [],
  'controles.cliqueDireito': [],
  ...Object.fromEntries(CONTROL_LABELS.map((label) => [`controles.acoes.${label}`, []])),
  'guias.rodape': ['teclas'],
  'guias.rodapeProxima': ['teclas'],
  ...Object.fromEntries(GUIDES.map((guide) => [`guias.${guide}.titulo`, []])),
});
for (const guide of GUIDES) {
  const linhas: unknown = tutorialTexts.guias?.[guide]?.linhas;
  if (!Array.isArray(linhas) || linhas.length === 0) fail(`tutorial.json guias.${guide}.linhas`, 'lista vazia ou ausente');
  else linhas.forEach((line, i) => requireText(`tutorial.json guias.${guide}.linhas[${i}]`, line));
}

if (heroIds.size < 6) fail('heroes.json', 'a turma precisa de pelo menos 6 alunos (party 4 + 2 na carteira)');

if (errors.length > 0) {
  console.error(`✗ ${errors.length} erro(s) nos dados:\n  - ${errors.join('\n  - ')}`);
  process.exit(1);
}
console.log(`✓ dados válidos: ${heroes.length} alunos, ${buffs.length} buffs, ${morals.length} morais, ${enemyBuffs.length} buffs de vilão, ${enemies.length} inimigos, ${bosses.length} chefes, ${scenes.length} cenas, ${rooms.length} salas, ${synergies.length} sinergias`);
