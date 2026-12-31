// Written notes: a short tour of the menu, small notes the first time you meet something, and a notebook to read any time.
const JN = typeof stepJourney === 'function';
const NOTES = [
  ['The menu', [
    ['Journey', 'The main game. Survive, gather and make things, and follow the yellow star through quests and stories. Want it quiet? Turn off quests in Settings, under Controls.', 'goJourney'],
    ['Build', 'Every block, flying, and no danger. Good for trying things out.', 'goBuild'],
    ['Sandbox', 'Real physics. Call creatures, cars, bombs and buildings, then push, cut or blow them up.', 'openYard'],
    ['Friends', 'Put in your name, then join a public server, host your own, or type a friend\'s code.', 'openFriends'],
    ['Racing', 'Its own game: a garage, cars to upgrade, and rivals as good or bad as you like.', 'openRace'],
    ['Mods', 'Add weapons, vehicles and rules. Make your own, or ask the AI to make one.', 'openMods'],
    ['Shop', 'Spend lumens on ores, characters and things to wear. Achievements are here too.', 'openShop'],
    ['Your look', 'Change your skin, hair, clothes and colours. It is saved for next time.', 'openLook'],
    ['Settings', 'Graphics, light, sound and controls. If it feels slow, choose Fast or Smooth at the top.', 'openSet'],
    ['Worlds', 'You have five worlds. Switch between them or start a new one.', 'openWorlds'],
    ['Your gear', 'Weapons, tools, armour, cores and boss prizes follow you into every Journey world. Blocks stay where they are.'],
    ['Notes', 'All of these notes are kept here, so you can read them again.', 'openNotes']]],
  ['First day', [
    ['Get wood', 'Hold left click on a tree trunk. Logs become planks, and planks become almost everything.'],
    ['Make things', 'Press E, then Make. Lit recipes are ones you can make now.'],
    ['Better picks', 'A slate pick digs faster and gets ores that your hands cannot. Make one early.'],
    ['Torches', 'Press L while looking at the ground. If you have a log, it makes the torches for you.'],
    ['Move items', 'In your bag, drag an item onto the spot in your bar where you want it.'],
    ['Put things back', 'Drag an item off your bar, or right click it. It stays in your bag until you want it again.'],
    ['One bag', 'Everything you carry in Journey goes with you into every world, your own or a friend\'s. You can turn this off in Settings, Controls.'],
    ['Drop things', 'Press Backspace (delete on a Mac) to drop what you hold, or hold Shift too for the whole pile. The bag has Drop buttons. Anyone can walk over it to pick it up.'],
    ['Get around', 'Tab opens and closes the menu, and closes anything that is open. F1 or / is controls, F2 or , is settings, F4 or N is the map.']]],
  ['Staying alive', [
    ['Your light is your health', 'It comes back slowly by itself, and faster in bright places.'],
    ['Food', 'Hold food and right click to eat. Peaceful creatures drop food too.'],
    ['Night', 'More foes come out in the dark. Put torches around your home.'],
    ['Daytime', 'Three creatures hunt by day. A Bramblecat hides as a bush, a Sunkite dives from the sky, and a Clodback curls up and rolls at you.'],
    ['Sneaking', 'Foes must see you first. Go around behind them, or put a wall between you, and they lose track of you.'],
    ['Where you wake up', 'Press E, then Wake up here. If your light goes out, you can start again from that spot.']]],
  ['Fighting', [
    ['Reach', 'The dot in the middle turns gold when your weapon can reach. If it is white, step closer.'],
    ['Aim at the body', 'Blows only count if they touch the creature. Swinging over its head misses.'],
    ['Night packs', 'Some nights a small boss leads a group. Press F4: the leader is red on the map. They do not see you until you come close.'],
    ['Dash', 'Press R to jump out of the way when a foe winds up.'],
    ['Bosses', 'A boss drops a core. Collect the cores to make stronger gear and reach harder fights.'],
    ['Make it stronger', 'Press K, then Upgrades. Any weapon, tool or armour can go up 10 steps, even your first one. It stays that way in every world.'],
    ['The Stolen Lamp', 'A seventh story. Press K, open Stories, and chase a storm on foot, by car and by boat.'],
    ['Two newer bosses', 'Make a Sunken bell rope to call the Drowned Bell, or an Evening thread for Mother Loom. Their cores break into storm pearls.'],
    ['Too busy on screen?', 'Settings, Screen, Fighting effects turns the sparks and flashes down.']]],
  ['Storms and lanterns', [
    ['Chase a storm', 'Some creatures only come with thunder. Stay near a Stormfin for five seconds, or run after a Zapling until it is tired and touch it.'],
    ['Storm pearls', 'Storm creatures share them. High upgrades need them.'],
    ['Call a storm', 'Make a Storm whistle and blow it. In a friend\'s world only the host can.'],
    ['Lost lanterns', 'Every land hides small lanterns with sparks rising from them. Walk up to one to light that land.'],
    ['Find one', 'Press K, then Lights, and press a land. A gold light shows the way.'],
    ['The Lantern Garden', 'It opens at 3 lands. More bridges and better gifts come at 6, 9 and 13.'],
    ['Train your pet', 'Press K, then Pet. It can learn a stronger bite, a kind heart and quick paws.']]],
  ['Lumens and the shop', [
    ['Earn them', 'Achievements, bosses and hard goals pay lumens. They are meant to be rare.'],
    ['Open the shop', 'Press U while you play, or Shop in the menu.'],
    ['Make your own', 'Shop, then Make your own. Build it by hand or describe it to the AI.'],
    ['Change what you bought', 'Press Customize on a character you own to pick new colours and parts.']]],
  ...(JN ? [['Journey', [
    ['The yellow star', 'It points at your goal. If it is at the side of the screen, turn that way.'],
    ['How do I do this?', 'Press I for a picture card of what to do and what you need.'],
    ['Find what you need', 'Press J and the star moves to the nearest thing you are missing.'],
    ['Light a lamp', 'Stand close, look at the lamp, and right click it. Do not dig it up.'],
    ['Road, powers and pet', 'Press K. Your upgrades, stories and the trader are all there.'],
    ['Talk to people', 'Right click someone in a town. Some trade, and some have a book.']]]] : []),
  ['Friends', [
    ['Join anyone', 'Friends, then Public servers. Pick one and press Join.'],
    ['Play with a friend', 'One of you hosts and reads out the code. The other types it in under Join a friend.'],
    ['Keep it open', 'The world runs on the host\'s computer, so it closes when the host leaves.'],
    ['Fight each other', 'Host PvP. The first to 10 knockouts wins.']]],
  ['Sandbox with friends', [
    ['Host', 'Open Sandbox. Under Play together, type your name and press Host. Then send the code or the link.'],
    ['Join', 'Open Sandbox, type the code and press Join. Up to six can play.']]],
  ['Racing', [
    ['Pick a place', 'In the garage press Place. There are four for cars, on dirt, asphalt and sand, and four for boats, from a calm lagoon to the open sea.'],
    ['Boats', 'Pick a water place and your boat comes out by itself. Same keys as a car. Boats need longer to slow down, so let go early.'],
    ['Drive', 'W is gas, S is brake, A and D steer, Space is the handbrake.'],
    ['Cameras', 'Press C to change the view. There are six.'],
    ['Stuck?', 'Press R and you are put back on the road.'],
    ['Follow the arrows', 'Green means go, yellow means ease off, red means brake. Turn them off in Settings under Guide line.'],
    ['Barriers', 'They are solid. Slide along them and you only lose speed. A very hard hit can cost a part.'],
    ["Today's race", 'A new track every day, with its own weather. It is the same for everybody. Pick it at the top of Place and try as often as you like.'],
    ['Ghost', 'Your best lap drives along as a see-through car. The number under the lap time shows if you are in front of it (−) or behind (+). Switch it off in Settings.'],
    ['Upgrades and settings', 'Every upgrade has a setting under it. Upgrading moves it up by itself and lets you set it higher. If you go too high, it stops and tells you what to upgrade. Save a setup to use it again on any car or boat.'],
    ['Your rivals', 'In Rivals, press a name to choose their car, how good they are, upgrades, driving style and colour. Save the whole group for later.'],
    ['Leaderboards', 'Your ten best laps and races for every place, today\'s race, and the story. Open them from the menu or under Times in the garage.'],
    ['Comebacks', 'Fall far behind and still beat someone, and it goes on the Comebacks board. The further back you were, the higher it ranks. Being slow does not matter.'],
    ['FPS counter', 'The small number in the corner is in every mode. Switch it off in Settings, in the garage settings or in the Sandbox menu.'],
    ['Lantern boost', 'Cars only. Slide through bends or follow close behind someone to fill the bar, then hold Shift.'],
    ['Weather', 'Rain, thunderstorms and snow can roll in during a race. Brake earlier. Snow gets deeper the longer it falls.'],
    ['Waves and currents', 'Boats only. Ride down the front of a big wave, or steer into the glowing water, to go faster.'],
    ['Get faster', 'Finish races to earn parts. Spend them on the engine, tyres, springs and more.'],
    ['How many rivals', 'In the garage press Rivals. Choose how many, how good, and how big they are.']]],
  ['Map', [
    ['Open the map', 'Press F4 or N, or click the small map in the corner. Tab closes it.'],
    ['Move it', 'Drag it. Roll the mouse wheel, or pinch, to zoom.'],
    ['Find friends', 'Everyone in your world is on it with their name. They are hidden during PvP.']]],
  ['Mods', [
    ['Get one', 'Mods, Get mods, then switch it on. Its items show up in your bag.'],
    ['Make one', 'Make a mod lets you choose every part. Ask AI builds one from a sentence.'],
    ['Drive', 'Place the vehicle, right click it to get in, and press X to get out.']]],
  ['Handy keys', [
    ['C', 'Change the camera: your eyes, behind you, in front of you.'], ['H', 'Hide or show everything on the screen.'], ['Z', 'Zoom in.'], ['Q', 'Pick the block you are looking at.'], ['B', 'Wave to your friends.'], ['V', 'Full screen.']]]];
// ---------- the notebook ----------
let noteP = 0; const noteSeen = new Set(store.get('lumengrove.notes') || []), noteKeep = () => store.set('lumengrove.notes', [...noteSeen]);
function drawNotes() {
  $('notesT').replaceChildren(...NOTES.map(([n], i) => { const b = el('button', '', n); b.setAttribute('aria-pressed', i === noteP); b.onclick = () => { noteP = i; drawNotes(); }; return b; }));
  $('notesB').replaceChildren(...NOTES[noteP][1].map(([h, t]) => el('div', 'note', null, el('strong', '', h), el('p', '', t)))); $('notesB').scrollTop = 0;
  $('noteOff').textContent = opt.tips ? 'Notes while playing: on' : 'Notes while playing: off';
}
$('openNotes').onclick = () => { drawNotes(); panel('notes', true); }; $('notesX').onclick = () => panel('notes', false);
$('noteOff').onclick = () => { opt.tips = opt.tips ? 0 : 1; keepOpt(); drawNotes(); };
$('noteAgain').onclick = () => { noteSeen.clear(); noteKeep(); panel('notes', false); tour(0); };
// ---------- the tour: a note beside each menu button ----------
let tourN = -1; const stops = NOTES[0][1];
function tour(i) {
  if (i === 0 && !document.querySelector('#menu .links').classList.contains('open')) $('moreB').click();
  document.querySelectorAll('.toured').forEach(e => e.classList.remove('toured')); while (i < stops.length && (!$(stops[i][2]) || $(stops[i][2]).hidden || !$(stops[i][2]).offsetWidth)) i++;
  if (i >= stops.length || $('menu').hidden) { tourN = -1; $('tour').hidden = true; noteSeen.add('menu'); return noteKeep(); }
  tourN = i; const [h, t, id] = stops[i], b = $(id), box = $('tour'); b.classList.add('toured'); b.scrollIntoView({ block: 'nearest' }); $('tourH').textContent = h; $('tourP').textContent = t; $('tourC').textContent = `${i + 1} of ${stops.length}`; $('tourN').textContent = i === stops.length - 1 ? 'Done' : 'Next'; box.hidden = false;
  const r = b.getBoundingClientRect(), w = box.offsetWidth, hh = box.offsetHeight, under = r.bottom + 12 + hh < innerHeight; box.style.left = clamp(r.left + r.width / 2 - w / 2, 10, Math.max(10, innerWidth - w - 10)) + 'px'; box.style.top = (under ? r.bottom + 12 : Math.max(8, r.top - hh - 12)) + 'px';
}
$('tourN').onclick = () => tour(tourN + 1); $('tourX').onclick = () => tour(stops.length); addEventListener('resize', () => tourN >= 0 && tour(tourN));
// ---------- small notes while you play, each one only once ----------
const near = (f, r) => mobs.some(m => !m.dead && f(m) && Math.hypot(m.p[0] - P.pos[0], m.p[2] - P.pos[2]) < r), dark = () => { const h = S.time % 1; return h > .6 && h < .96; };
const WHEN = [
  ['wood', () => S.mode === 'wander' && !(S.dug[7] > 0), 'Hold left click on a tree trunk to get wood.', 'Hold your finger on a tree trunk to get wood.'],
  ['make', () => S.mode === 'wander' && S.inv[7] > 0 && !S.made[11], 'You have wood. Press E, then Make, to turn it into planks.', 'You have wood. Tap Bag, then Make, to turn it into planks.'],
  ['foe', () => near(m => LIFE[m.k], 9), 'Aim at the foe\'s body. The dot turns gold when you can reach it.', 'Aim at the foe\'s body, then tap it. The dot turns gold when you can reach it.'],
  ['hurt', () => S.glow < 45 && S.mode !== 'build', 'Your light is low. Step back, stand somewhere bright, or eat something.'],
  ['dark', () => S.mode === 'wander' && dark(), 'It is getting dark. Press L to put down a torch.', 'It is getting dark. Tap Torch to put one down.'],
  ['folk', () => near(m => MOBS[m.k].folk, 5), 'This person will talk. Right click them.', 'This person will talk. Tap them.'],
  ['boss', () => near(m => MOBS[m.k].boss, 26), 'A boss. Watch how it moves, and press R to dash away before it strikes.', 'A boss. Watch how it moves, and tap Dash before it strikes.'],
  ['ride', () => !!P.ride, 'W and S drive, A and D steer. Press X to get out.', 'The left stick drives. Tap Ride to get out.'],
  ['lum', () => LUM.v >= 25, 'You have some lumens. Press U to see what you can buy.', 'You have some lumens. Open the menu, then Shop.'],
  ['build', () => S.mode === 'build', 'Press E for every block, and F to fly.', 'Tap Bag for every block. Jump twice to fly.']];
let tipT = 9, tipGone = 0;
function stepNotes() {
  const box = $('tip'); if (tipGone > 0 && ((tipGone -= dt) <= 0 || !playing || hideHud)) { tipGone = 0; box.hidden = true; }
  if (!playing || !opt.tips || TUT || hideHud || (tipT -= dt) > 0) return; tipT = 1.5; const n = WHEN.find(([k, f]) => { try { return !noteSeen.has(k) && f(); } catch (e) { return false; } }); if (!n) return;
  noteSeen.add(n[0]); noteKeep(); $('tipP').textContent = coarse && n[3] || n[2]; box.hidden = false; tipGone = 8; tipT = 22;
}
