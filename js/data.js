// Every number and name that shapes the game.

// Each element beats the next one round the wheel.
export const WHEEL = ['flame', 'thorn', 'stone', 'storm', 'tide'];
export const ELEMENTS = {
  flame: { name: 'Flame', color: '#ff8a3c', move: 'Scorch', text: 'Burns for 2 rounds' },
  thorn: { name: 'Thorn', color: '#86c44f', move: 'Drain vines', text: 'Heals half the damage' },
  stone: { name: 'Stone', color: '#cfa873', move: 'Rockfall', text: 'Raises a small shield' },
  storm: { name: 'Storm', color: '#f4d73f', move: 'Jolt', text: 'May stun' },
  tide: { name: 'Tide', color: '#58b4ea', move: 'Undertow', text: 'Weakens attacks' },
};
export const beats = el => WHEEL[(WHEEL.indexOf(el) + 1) % 5];
export const beatenBy = el => WHEEL[(WHEEL.indexOf(el) + 4) % 5];

export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
export const RANK_LEVEL = [1, 8, 16, 24, 32, 40];
export const rankOf = lv => { let r = 0; while (r < 5 && lv >= RANK_LEVEL[r + 1]) r++; return r; };

// Signature moves, unlocked by the first evolution.
export const SIGS = {
  crush: { power: 2.1, cd: 4, text: 'One huge blow' },
  flurry: { power: 0.75, hits: 3, cd: 4, text: 'Three quick hits' },
  ward: { power: 0.9, cd: 4, shield: 0.3, text: 'Hits and raises a big shield' },
  leech: { power: 1.45, cd: 4, heal: 0.6, text: 'Heals most of the damage' },
  hex: { power: 1.1, cd: 4, weak: 3, sunder: 3, text: 'Weakens attack and defence' },
  dive: { power: 1.7, cd: 3, first: true, crit: 0.25, text: 'Always goes first, often critical' },
};

// hp, atk, def, spd at level 1
const sp = (el, sig, move, names, hp, atk, def, spd, lore) => ({ el, sig, move, names, hp, atk, def, spd, lore });
export const SPECIES = {
  hound: sp('flame', 'flurry', 'Pack frenzy', ['Ashpup', 'Pyrehound', 'Cinderjarl'], 37, 13, 9, 13, 'Runs down whatever smells of fear.'),
  candle: sp('flame', 'hex', 'Guttering curse', ['Wickling', 'Lampwraith', 'Beaconlord'], 35, 14, 9, 11, 'A votive flame nobody remembered to put out.'),
  kiln: sp('flame', 'crush', 'Furnace slam', ['Kilnback', 'Forgeback', 'Calderox'], 47, 12, 12, 6, 'Its shell is hot enough to bake bread.'),
  briar: sp('thorn', 'crush', 'Regal thorn', ['Briarimp', 'Hedgeknight', 'Thornregent'], 42, 13, 11, 8, 'Holds a gate that no longer has a castle.'),
  spider: sp('thorn', 'hex', 'Snare and sap', ['Burrspinner', 'Bramblewidow', 'Rootmatron'], 36, 12, 10, 13, 'Weaves with living vine.'),
  stag: sp('thorn', 'leech', 'Season\'s end', ['Stagling', 'Grovehart', 'Antlerking'], 44, 12, 10, 10, 'Flowers open where it has bled.'),
  golem: sp('stone', 'ward', 'Standing stones', ['Pebblit', 'Cairnguard', 'Menhirion'], 50, 11, 13, 5, 'Travellers stacked it. It remembers all of them.'),
  bat: sp('stone', 'dive', 'Shard dive', ['Slatebat', 'Shardwing', 'Obsidrake'], 35, 13, 10, 14, 'Hangs in quarries and chimes in the wind.'),
  boar: sp('stone', 'crush', 'Landslide', ['Flintboar', 'Quarrytusk', 'Mountainmaw'], 46, 13, 11, 7, 'Sparks fly when it sharpens its tusks.'),
  crow: sp('storm', 'dive', 'Lightning stoop', ['Staticrow', 'Galecrow', 'Tempestrix'], 34, 13, 9, 15, 'Arrives a second before the thunder.'),
  duelist: sp('storm', 'flurry', 'Three-count', ['Wireling', 'Arcduelist', 'Thunderduke'], 38, 14, 9, 12, 'Salutes first. Always salutes first.'),
  jelly: sp('storm', 'ward', 'Static bell', ['Driftbell', 'Squallbell', 'Stormcrown'], 43, 12, 11, 9, 'A thundercloud that learned to swim.'),
  crab: sp('tide', 'ward', 'Reef wall', ['Brineclaw', 'Reefplate', 'Leviclaw'], 47, 12, 13, 6, 'Carries a shipwreck for company.'),
  angler: sp('tide', 'crush', 'Swallow light', ['Murkfin', 'Lurelight', 'Abyssmaw'], 44, 14, 10, 7, 'The lamp is the last thing you notice.'),
  serpent: sp('tide', 'leech', 'Drowning coil', ['Siltwyrm', 'Eelwarden', 'Maelstrix'], 40, 12, 10, 12, 'Longer than the river it lives in.'),
};
export const SPECIES_KEYS = Object.keys(SPECIES);
export const EVOLVE_LEVEL = [10, 26];
export const EVOLVE_COST = [60, 190];
export const FORM_MULT = [1, 1.13, 1.28];

// Hunter skills. Using one never ends your turn, but only one per round.
export const SKILLS = {
  cut: { name: 'Quick cut', rank: 0, cost: 3, text: 'You strike once.' },
  step: { name: 'Shadowstep', rank: 1, cost: 4, text: 'Your lead dodges the next hit.' },
  mend: { name: 'Mend', rank: 1, cost: 5, text: 'Heal your lead by 35%.' },
  sunder: { name: 'Sunder', rank: 2, cost: 4, text: 'Enemy defence falls by 40% for 3 rounds.' },
  rally: { name: 'War cry', rank: 2, cost: 5, text: 'Your lead hits 50% harder for 3 rounds.' },
  relay: { name: 'Relay', rank: 3, cost: 3, text: 'Your next swap this round is free.' },
  silence: { name: 'Silence', rank: 3, cost: 6, text: 'Cancel the enemy\'s next move.' },
  rise: { name: 'Second rising', rank: 4, cost: 9, text: 'Raise a fallen shadow at half health. Once per raid.' },
  brand: { name: 'Grave brand', rank: 4, cost: 6, text: 'You strike hard. Three times as hard under 35% health.' },
  legion: { name: 'Legion', rank: 5, cost: 9, text: 'Every standing shadow strikes at once.' },
  eclipse: { name: 'Eclipse', rank: 5, cost: 10, text: 'You strike with everything you have.' },
};

export const STATS = {
  str: { name: 'Strength', text: 'You hit harder: skills and your own attacks.' },
  vit: { name: 'Vitality', text: 'You have more health and defence.' },
  agi: { name: 'Agility', text: 'Everyone lands more critical hits. You act sooner.' },
  wil: { name: 'Will', text: 'Shadows hit harder, are easier to raise, and you hold more mana.' },
};

// What the first skill you passed over costs in gold, and how much more each one after it.
export const SKILL_PRICE = [600, 300];

// Bought with gold, without a limit. The name changes every 4 levels.
export const GEAR = {
  blade: { name: 'Blade', per: 5, text: 'You and your skills hit harder', tiers: ['Chipped dagger', 'Gate-iron dagger', 'Fang of the deep', 'Nightglass edge', 'Crownbreaker'] },
  coat: { name: 'Coat', per: 3, text: 'More health for the whole party', tiers: ['Torn coat', 'Boiled hide', 'Wraithcloth', 'Black scale', 'Mantle of dusk'] },
  banner: { name: 'Banner', per: 3, text: 'Your shadows hit harder', tiers: ['Rag on a spear', 'Guild colours', 'Grave standard', 'Howling banner', 'Banner of the last night'] },
};
export const gearCost = n => Math.round(45 * 1.27 ** n);
// Essence the hunter takes in for one stat point; dearer each time.
export const absorbCost = n => Math.round(60 * 1.18 ** n);
// Insight for one stat point, once there is nothing left to research.
export const studyCost = n => Math.round(120 * 1.2 ** n);
// Essence for each further star.
export const TEMPER_COST = [90, 240, 600, 1400];

// Some gates come with a twist, so which one to raid is a real question. after: the gate of the story whose boss teaches others its way of
// fighting (see battle.js), once it is shut. hp, swing, pips: what else that does to them (their health, rounds from one heavy blow to the next, balance).
// loot: what is multiplied. stars: how good its shadow is at least. risk: how many levels harder it makes the gate, measured over thousands of raids.
export const TWISTS = {
  hoard: { name: 'Hoard', text: 'Double loot, but the boss is tougher.', risk: 1, loot: { gold: 2, ess: 2, ins: 2 } },
  frenzy: { name: 'Blood scent', text: 'Foes hit a third harder. 50% more experience.', risk: 2 },
  dark: { name: 'Blind dark', text: 'The enemy hides its next move. Triple insight.', loot: { ins: 3 } },
  twins: { name: 'Twins', text: 'Two weaker bosses in a row, the last easier to raise.' },
  deep: { name: 'Deep', text: 'One more room, and a shadow with 3 stars or more.', risk: 1, stars: 3 },
  still: { name: 'Dead air', text: 'No mana comes back by itself in fights. Triple essence.', risk: 2, loot: { ess: 3 } },
  brace: { name: 'Braced', text: 'Blows only chip the boss until it stumbles. Double loot.', after: 'warden', risk: 1, hp: 0.75, swing: 5, pips: 3, loot: { gold: 2, ess: 2, ins: 2 } },
  toll: { name: 'Tolling', text: 'Every third round hurts everyone. Triple essence.', after: 'bell', risk: 1, hp: 0.9, loot: { ess: 3 } },
  turn: { name: 'Turncoat', text: 'It becomes what beats you. A shadow of 3 stars or more.', after: 'understudy', risk: 1, hp: 1.1, stars: 3 },
  tally: { name: 'Reckoning', text: 'Swap often, or it hits ever harder. Double loot.', after: 'tally', risk: 1, hp: 1, loot: { gold: 2, ess: 2, ins: 2 } },
  crown: { name: 'Crowned', text: 'Its splinter weakens the Sovereign.', rare: true, risk: 1, hp: 0.8, hold: true, stars: 3 },
};
// Late in a campaign the crowns of the Last Gate begin to come apart, and something turns up wearing a piece of one: from this day on,
// every third day, until you have five. It does what that crown does, and it is as strong as you are at your best and a little more.
export const CROWN = { from: 34, every: 3, most: 5, days: 6, more: 2, cut: 0.03, ways: { tally: 'It counts.', toll: 'It tolls.', turn: 'It changes.' }, hp: { tally: 1, toll: 1, turn: 1.2 } };
export const twistText = (twist, way) => `${CROWN.ways[way] ? `${CROWN.ways[way]} ` : ''}${TWISTS[twist].text}`;

export const TERRAIN = {
  plain: { name: 'Plains', gold: 8, ess: 0, ins: 0, def: 0 },
  forest: { name: 'Forest', gold: 6, ess: 1, ins: 0, def: 1 },
  hill: { name: 'Hills', gold: 5, ess: 0, ins: 0, def: 4 },
  marsh: { name: 'Marsh', gold: 4, ess: 2, ins: 0, def: 1 },
  ruin: { name: 'Old ruins', gold: 4, ess: 0, ins: 2, def: 1 },
};

export const BUILDINGS = {
  market: { name: 'Market', best: 'plain', vals: [9, 19, 32], unit: 'gold a day' },
  shrine: { name: 'Shrine', best: 'marsh', vals: [3, 7, 12], unit: 'essence a day' },
  archive: { name: 'Archive', best: 'ruin', vals: [3, 7, 12], unit: 'insight a day' },
  tower: { name: 'Watchtower', best: 'hill', vals: [6, 12, 20], unit: 'defence' },
  yard: { name: 'Training yard', best: 'forest', vals: [4, 8, 13], unit: '% of a level a day for every shadow' },
};
export const BUILD_COST = [50, 120, 250];

export const TECH = {
  medics: { branch: 'Raiding', tier: 0, name: 'Field medics', text: 'Your party heals 15% between rooms.' },
  march: { branch: 'Raiding', tier: 1, name: 'Long marches', text: 'One more raid every day.' },
  lore: { branch: 'Raiding', tier: 2, name: 'Element lore', text: 'Strong hits do 75% more damage instead of 50%.' },
  vanguard: { branch: 'Raiding', tier: 3, name: 'Vanguard drills', text: 'Your party has 12% more attack and health.' },
  rites: { branch: 'Shadows', tier: 0, name: 'Waking rites', text: 'Raising a shadow is 12% more likely to work.' },
  shade: { branch: 'Shadows', tier: 1, name: 'Deeper shade', text: 'Room for 4 more shadows.' },
  quick: { branch: 'Shadows', tier: 2, name: 'Quickened forms', text: 'Evolving costs 40% less, 3 levels sooner.' },
  oath: { branch: 'Shadows', tier: 3, name: 'Grave oath', text: 'The first shadow to fall in a raid stands back up.' },
  roads: { branch: 'Guild', tier: 0, name: 'Trade roads', text: 'Each region earns 3 more gold a day.' },
  wardens: { branch: 'Guild', tier: 1, name: 'Gate wardens', text: 'New gates on your land last 2 days longer.' },
  masonry: { branch: 'Guild', tier: 2, name: 'Masonry', text: 'Buildings cost 30% less. All regions gain 5 defence.' },
  chancery: { branch: 'Guild', tier: 3, name: 'Chancery', text: 'Gifts and pacts are worth half as much again.' },
};
export const TECH_COST = [45, 110, 210, 340];

export const GUILDS = {
  tithe: { name: 'Iron Tithe', color: '#d9654a', trait: 'Conquerors', grow: 0.36, anger: 1.7, start: -8, line: 'Land is owed to whoever can hold it.' },
  salt: { name: 'Saltmarsh Company', color: '#e3b341', trait: 'Traders', grow: 0.28, anger: 0.5, start: 14, line: 'Every gate is a market if you squint.' },
  vigil: { name: 'The Vigil', color: '#b9a7e8', trait: 'Gatekeepers', grow: 0.22, anger: 0.6, start: 6, line: 'We have closed gates since before there were guilds.' },
  lantern: { name: 'Red Lantern House', color: '#e889a8', trait: 'Opportunists', grow: 0.32, anger: 1.2, start: 0, line: 'We noticed your eastern border is very quiet.' },
  bell: { name: 'Ninth Bell', color: '#a3cf6b', trait: 'Scholars', grow: 0.26, anger: 0.8, start: 4, line: 'The Last Gate has a date. We have done the sums.' },
};

export const QUESTS = {
  win: { text: 'Win 3 fights', n: 3 },
  strong: { text: 'Land 4 strong hits', n: 4 },
  guard: { text: 'Use Guard twice in fights', n: 2 },
  clear: { text: 'Clear a gate', n: 1 },
  swap: { text: 'Swap your lead twice', n: 2 },
  skill: { text: 'Use 3 hunter skills', n: 3 },
  land: { text: 'Claim or build something', n: 1 },
};

// How tough wild creatures are next to a shadow of the same level: at level 1, then at level 40 and beyond.
// Above 1, bend keeps the middle gentler, because gear, stars and research come late.
export const FOES = {
  bend: 1.6, king: 44,
  hp: { fight: [0.85, 2.1], elite: [1.35, 3.5], boss: [1.7, 5], sovereign: [10.2, 10.2] },
  atk: { fight: [0.7, 1.5], elite: [0.8, 1.8], boss: [0.8, 1.9], sovereign: [2.4, 2.4] },
};
// Gate levels by day, and how much likelier a group is to close a gate for each shadow of the gate's own level.
export const GATE_PACE = [2, 0.84];
// Between these days gates begin to keep up with a hunter who is ahead of the calendar.
export const KEEP_UP = [18, 30];
// From then on, a foe this many levels above its day teaches as much as one can: otherwise the hard gates would make the last fight the easiest.
export const TEACH = 3;
export const SEND_EACH = 0.28;

export const LEVELS = {
  story: { name: 'Story', text: 'Forgiving fights and calmer neighbours.', edge: 4, hp: 1, atk: 1.08, war: 0.5, xp: 1.2 },
  standard: { name: 'Standard', text: 'The full challenge. Losing is possible.', edge: 0, hp: 1.2, atk: 1.45, war: 1, xp: 1 },
  hard: { name: 'Nightfall', text: 'Stronger gates, greedier rivals.', edge: -3, hp: 1.32, atk: 1.67, war: 1.5, xp: 1 },
};

export const FINAL_DAY = 50;
export const LAST_DAY = 60;
