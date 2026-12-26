// Numbers that decide how the game plays. Change these to re-balance it.
export const WEAPONS = {
  pulse: { name: 'Pulse Rifle', short: 'PULSE', info: 'Fast and steady. Good at any range.', dmg: 13, rate: .095, mag: 36, reload: 1.2, spread: .011, pellets: 1, range: 80, kick: .010, color: 0x3fe0ff },
  scatter: { name: 'Scattergun', short: 'SCATTER', info: 'Huge damage up close.', dmg: 11, rate: .62, mag: 8, reload: 1.45, spread: .062, pellets: 9, range: 17, kick: .05, color: 0xffb02e },
  rail: { name: 'Rail Lance', short: 'RAIL', info: 'One heavy shot that goes through every robot in line.', dmg: 135, rate: .95, mag: 5, reload: 1.6, spread: 0, pellets: 1, range: 95, kick: .06, color: 0xff4fa3, pierce: true },
  plasma: { name: 'Plasma Mortar', short: 'PLASMA', info: 'Glowing shells that burst and hit groups.', dmg: 58, rate: .4, mag: 10, reload: 1.6, spread: .008, pellets: 1, range: 60, kick: .035, color: 0x9dff4a, shell: true },
  storm: { name: 'Storm Coil', short: 'STORM', info: 'Lightning that finds its target and jumps to three more.', dmg: 11, rate: .085, mag: 70, reload: 1.7, spread: 0, pellets: 1, range: 19, kick: .004, color: 0xb38cff, arc: true }
};
export const ORDER = ['pulse', 'scatter', 'rail', 'plasma', 'storm'];
export const TYPES = {
  trooper: { name: 'Trooper', hp: 58, speed: 3.1, r: .45, score: 100, coin: 3, glow: 0xff3b4e, dmg: 10, cost: 1.5, from: 1, hits: [['head', 0, .17, 0, .19, 1], ['torso', 0, .3, 0, .36, 0], ['hips', 0, -.1, 0, .28, 0], ['hips', 0, -.6, 0, .26, 0]] },
  hound: { name: 'Hound', tip: 'Dash when it crouches', hp: 36, speed: 6.6, r: .5, score: 120, coin: 3, glow: 0xffb02e, dmg: 16, cost: 1.1, from: 2, hits: [['head', 0, .02, .2, .22, 1], ['hips', 0, .02, .15, .38, 0], ['hips', 0, 0, -.35, .3, 0]] },
  drone: { name: 'Drone', tip: 'Look up, shoot the eye', hp: 40, speed: 3.6, r: .6, score: 150, coin: 4, glow: 0x2fd8ff, dmg: 10, cost: 1.5, from: 3, fly: true, hits: [['hips', 0, 0, .25, .17, 1], ['hips', 0, 0, 0, .42, 0], ['hips', -.6, 0, 0, .28, 0], ['hips', .6, 0, 0, .28, 0]] },
  bomber: { name: 'Roller', tip: 'Shoot it before it reaches you', hp: 34, speed: 5.4, r: .5, score: 110, coin: 3, glow: 0xff6a1f, dmg: 28, cost: 1.2, from: 4, hits: [['hips', 0, 0, 0, .5, 0]] },
  lancer: { name: 'Lancer', tip: 'Step aside when the beam locks', hp: 66, speed: 2.5, r: .45, score: 220, coin: 6, glow: 0xc06bff, dmg: 24, cost: 2.6, from: 6, hits: [['head', 0, .2, 0, .21, 1], ['torso', 0, .3, 0, .36, 0], ['hips', 0, -.1, 0, .28, 0], ['hips', 0, -.6, 0, .26, 0]] },
  brute: { name: 'Brute', tip: 'Aim for the head, avoid the slam', hp: 390, speed: 1.8, r: .85, score: 500, coin: 16, glow: 0xff2f8e, dmg: 7, cost: 6.5, from: 7, hits: [['head', 0, .1, .05, .24, 1], ['torso', 0, .6, 0, .72, 0], ['hips', 0, 0, 0, .5, 0], ['hips', 0, -.8, 0, .5, 0]] },
  guard: { name: 'Guard', tip: 'Shoot the head or get behind it', hp: 64, speed: 2.3, r: .5, score: 240, coin: 6, glow: 0x4f8dff, dmg: 9, cost: 2.4, from: 8, shield: 120, hits: [['head', 0, .17, 0, .2, 1], ['torso', 0, .3, 0, .4, 0], ['hips', 0, -.1, 0, .32, 0], ['hips', 0, -.6, 0, .28, 0]] },
  mender: { name: 'Mender', tip: 'It heals others, destroy it first', hp: 52, speed: 4.2, r: .5, score: 260, coin: 7, glow: 0x4dff9a, dmg: 0, cost: 2.2, from: 11, fly: true, hits: [['hips', 0, 0, .15, .2, 1], ['hips', 0, 0, 0, .5, 0]] },
  phantom: { name: 'Phantom', tip: 'It appears behind you, dash away', hp: 72, speed: 5.4, r: .45, score: 320, coin: 8, glow: 0xff4fd8, dmg: 20, cost: 2.6, from: 16, hits: [['head', 0, .2, 0, .21, 1], ['torso', 0, .3, 0, .36, 0], ['hips', 0, -.1, 0, .28, 0], ['hips', 0, -.6, 0, .26, 0]] },
  warden: { name: 'Boss', hp: 1450, speed: 2.2, r: 1.6, cy: 3.6, score: 5000, coin: 120, glow: 0xff3d6e, dmg: 12, cost: 0, from: 99, boss: true, hits: [['torso', 0, .82, .75, .5, 1], ['head', 0, .2, .2, .48, 1], ['torso', 0, .75, -.1, 1.15, 0], ['hips', 0, 0, 0, .8, 0], ['legLL', 0, -.5, 0, .5, 0], ['legLR', 0, -.5, 0, .5, 0], ['legUL', 0, -.5, 0, .5, 0], ['legUR', 0, -.5, 0, .5, 0]] },
  smelter: { name: 'Boss', hp: 1600, speed: 2, r: 2.3, cy: 2.8, score: 6000, coin: 140, glow: 0xffa01f, dmg: 12, cost: 0, from: 99, boss: true, hits: [['torso', 0, 1.25, 1.1, .82, 1], ['torso', 0, 1.25, -.1, 1.55, 0], ['head', 0, .3, .1, .55, 0], ['hips', 1.65, .8, .9, .9, 0], ['hips', -1.65, .8, .9, .9, 0], ['hips', 0, .9, 0, 1.2, 0], ['armUL', 0, .2, .6, .75, 0], ['armUR', 0, -.3, 0, .7, 0]] },
  glacier: { name: 'Boss', hp: 1500, speed: 3.4, r: 2.1, cy: 2.4, score: 7000, coin: 160, glow: 0x5ad7ff, dmg: 11, cost: 0, from: 99, boss: true, hits: [['head', 0, .02, .95, .55, 1], ['hips', 0, 0, .8, 1.05, 0], ['hips', 0, 0, -.8, 1.05, 0], ['hips', 0, 1.3, -.5, .8, 0]] },
  overlord: { name: 'Boss', hp: 1750, speed: 2.6, r: 1.6, cy: 4.6, score: 9000, coin: 200, glow: 0xff5a1f, dmg: 12, cost: 0, from: 99, boss: true, hits: [['hips', 0, .8, .45, .55, 1], ['head', 0, .4, .1, .52, 1], ['hips', 0, .75, 0, 1.2, 0], ['hips', 0, -.6, 0, .8, 0], ['hips', 0, -1.9, -.1, .7, 0], ['handL', 0, 0, .2, .75, 0], ['handR', 0, 0, .2, .75, 0]] },
  leviathan: { name: 'Boss', hp: 1700, speed: 7, r: 1.7, cy: 0, air: true, score: 12000, coin: 260, glow: 0x3dffc8, dmg: 12, cost: 0, from: 99, boss: true, hits: [['hips', 0, -.05, 1.1, .8, 1], ['hips', 0, .15, .1, 1.05, 0], ...Array.from({ length: 13 }, (_, i) => ['s' + i, 0, 0, 0, .9, 0])] }
};
// Cards offered after each wave. text(n) describes n levels at once: a rare card gives 2 levels, an epic card 3.
const t = (a, b = '') => n => `+${a * n}${b}`;
export const PERKS = [
  { id: 'dmg', name: 'Overcharge', text: t(20, '% weapon damage'), max: 6, icon: 'bolt' }, { id: 'rate', name: 'Fast Cycle', text: t(14, '% fire rate'), max: 6, icon: 'fast' },
  { id: 'crit', name: 'Weak Spot', text: t(50, '% damage to heads and cores'), max: 5, icon: 'aim' }, { id: 'chain', name: 'Arc Rounds', text: t(20, '% chance for hits to jump to another robot'), max: 5, icon: 'chain' },
  { id: 'boom', name: 'Volatile', text: n => `Destroyed robots explode${n > 1 ? `, ${n} times stronger` : ' and hurt others'}`, max: 5, icon: 'burst' }, { id: 'leech', name: 'Nanites', text: n => `Heal ${2 * n} health for each kill`, max: 4, icon: 'plus' },
  { id: 'shield', name: 'Phase Shell', text: t(25, ' shield, and it returns sooner'), max: 5, icon: 'shield' }, { id: 'hp', name: 'Titan Plate', text: n => `+${25 * n} max health, and heal ${50 * n} now`, max: 5, icon: 'heart' },
  { id: 'dash', name: 'Blink Drive', text: n => `+${n} dash${n > 1 ? 'es' : ''}, and they return faster`, max: 3, icon: 'dash' }, { id: 'reload', name: 'Quick Hands', text: n => `Reload ${Math.round((1 - .8 ** n) * 100)}% faster, magazines ${25 * n}% bigger`, max: 4, icon: 'reload' },
  { id: 'frost', name: 'Cryo Rounds', text: n => n > 1 ? 'Hits slow robots down a lot' : 'Hits slow robots down', max: 3, icon: 'snow' }, { id: 'nade', name: 'Bandolier', text: n => `+${n} grenade${n > 1 ? 's' : ''} each wave, ${30 * n}% stronger`, max: 3, icon: 'nade' },
  { id: 'greed', name: 'Scavenger', text: t(30, '% coins this run'), max: 3, icon: 'coin' }, { id: 'pierce', name: 'Tungsten', text: n => `Bullets go through ${n} more robot${n > 1 ? 's' : ''}`, max: 3, icon: 'pierce' },
  { id: 'wing', name: 'Wingman', text: n => n > 1 ? 'A drone flies with you and shoots very fast' : 'A small drone flies with you and shoots', max: 4, icon: 'wing' }, { id: 'strike', name: 'Dash Strike', text: n => `Dashing through robots does ${75 * n} damage`, max: 3, icon: 'strike' }, { id: 'surge', name: 'Surge', text: n => `Overdrive fills ${35 * n}% faster and lasts longer`, max: 3, icon: 'over' }];
// Legendary powers. Every boss gives one, and very lucky cards can be one. Some are unlocked by rank (see LADDER in meta.js).
export const POWERS = [
  { id: 'twin', name: 'Twin Shot', text: 'Every shot fires twice', icon: 'twin' }, { id: 'orbital', name: 'Orbital Strike', text: 'Every 12 kills, beams from the sky hit the nearest robots', icon: 'orbit' }, { id: 'phoenix', name: 'Second Life', text: 'The first time you fall, you rise again in a huge blast', icon: 'rise' },
  { id: 'thunder', name: 'Thunder', text: 'Lightning strikes up to 3 robots every 3 seconds', icon: 'bolt' }, { id: 'blades', name: 'Orbit Blades', text: 'Three blades circle you and cut anything close', icon: 'strike' }, { id: 'time', name: 'Bullet Time', text: 'Each dash slows every robot for 2 seconds', icon: 'time' },
  { id: 'midas', name: 'Golden Touch', text: 'Twice the coins, and every coin heals 1 health', icon: 'coin' }, { id: 'endless', name: 'Endless Overdrive', text: 'Each kill keeps your Overdrive going', icon: 'over' }];
// Tougher versions of ordinary robots
export const ELITES = {
  armored: { name: 'Armored', color: 0xffc53d, hp: 2.3, speed: .95, size: 1.2 }, swift: { name: 'Swift', color: 0xd8f6ff, hp: 1.2, speed: 1.5, size: 1.05 }, volatile: { name: 'Volatile', color: 0x9dff3a, hp: 1.5, speed: 1.05, size: 1.12 }
};
// Permanent upgrades bought with coins
export const ARMORY = [
  { id: 'power', name: 'Power', text: '+6% damage', max: 10, base: 120, icon: 'bolt' }, { id: 'armor', name: 'Armor', text: '+10 health', max: 10, base: 100, icon: 'heart' }, { id: 'shield', name: 'Shield', text: '+6 shield', max: 10, base: 100, icon: 'shield' },
  { id: 'hands', name: 'Handling', text: '4% faster reload', max: 10, base: 90, icon: 'reload' }, { id: 'greed', name: 'Salvage', text: '+8% coins', max: 10, base: 150, icon: 'coin' }];
export const price = (a, lv) => Math.round(a.base * Math.pow(1.42, lv) / 10) * 10;

// Weapon paints: colour, how metallic, how rough
export const PAINTS = {
  std: { name: 'Standard', price: 0 }, hazard: { name: 'Hazard', price: 300, c: 0xf2b90f, m: .15, r: .4 }, ivory: { name: 'Ivory', price: 300, c: 0xe9e4d6, m: .1, r: .32 }, crimson: { name: 'Crimson', price: 450, c: 0xb31232, m: .55, r: .28 }, jade: { name: 'Jade', price: 450, c: 0x118a63, m: .5, r: .25 },
  cobalt: { name: 'Cobalt', price: 600, c: 0x1f3fd1, m: .65, r: .22 }, violet: { name: 'Ultraviolet', price: 800, c: 0x6a1fd0, m: .75, r: .2 }, chrome: { name: 'Chrome', price: 1200, c: 0xf4f6ff, m: 1, r: .08 }, gold: { name: 'Solid Gold', price: 2500, c: 0xffb52a, m: 1, r: .16 },
  ember: { name: 'Ember', from: 'Rank 5', c: 0xff4a14, m: .35, r: .25 }, aurora: { name: 'Aurora', from: 'Rank 9', c: 0x19e0b4, m: .9, r: .14 }, void: { name: 'Void', from: 'Rank 15', c: 0x14101f, m: .8, r: .12 }
};

// Robot files: name, one line about it, and how big it is on the stand
export const FILES = [
  ['trooper', 'Trooper', 'The rank and file. Fires bursts of three, then pauses. Move in the pause.', 2], ['hound', 'Hound', 'Runs you down and leaps. It crouches first, so dash as it springs.', 1.5], ['drone', 'Drone', 'Circles overhead. The eye is its weak point.', 1.7], ['bomber', 'Roller', 'Rolls in and blows up. Shoot it next to its friends.', 1.2],
  ['lancer', 'Lancer', 'Tracks you with a thin beam. When the beam locks, step aside.', 2.3], ['brute', 'Brute', 'Slow and heavy. The slam sends out a ring you can dash through.', 3.2], ['guard', 'Guard', 'Bullets stop at the shield. Shoot the head, get behind it, or use the Rail Lance.', 2], ['mender', 'Mender', 'Heals other robots. Always destroy it first.', 1.6], ['phantom', 'Phantom', 'Nearly invisible, and it likes to appear behind you.', 2.2],
  ['warden', 'Warden', 'Boss of sector 1. Its chest core takes the most damage.', 7], ['smelter', 'Smelter', 'Boss of sector 2. After it charges, its furnace hangs open. That is your chance.', 6.4], ['glacier', 'Glacier', 'Boss of sector 3. Watch the ground: the circle shows where it will land.', 6], ['overlord', 'Overlord', 'Boss of sector 4. Keep walking with the turning beams, or hide behind cover.', 8], ['leviathan', 'Leviathan', 'Boss of sector 5. Any part of the body can be hurt, but the head hurts most.', 8.4]
];
