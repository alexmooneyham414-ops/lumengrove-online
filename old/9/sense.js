// The Common Sense update, second half: taking things out of your bar, and panels that go back to where you came from.
SENSE.away = id => { const i = S.bar.indexOf(id); if (i < 0) return; S.bar[i] = 0; (S.away ||= {})[id] = 1; HAND.id = 0; look1 = id; sound('place'); dirtySave = true; drawBar(); drawBag(); };
SENSE.clear = () => { for (const id of S.bar) if (id) (S.away ||= {})[id] = 1; S.bar = S.bar.map(() => 0); HAND.id = 0; sound('place'); dirtySave = true; drawBar(); drawBag(); };
{
  const row = el('div'), one = el('button', '', 'Put back in bag'), all = el('button', '', 'Empty my bar'); row.id = 'bagAway'; one.type = all.type = 'button'; row.append(one, all); $('bagBar').after(row);
  one.onclick = () => SENSE.away(S.bar[sel]); all.onclick = SENSE.clear;
  SENSE.draw = () => { row.hidden = tab === 'make' || tab === 'wear'; one.disabled = !S.bar[sel]; all.disabled = S.bar.every(b => !b); one.textContent = S.bar[sel] ? `Put ${BLOCKS[S.bar[sel]].n} back` : 'Put back in bag'; };
  $('bagBar').addEventListener('contextmenu', e => { e.preventDefault(); const b = e.target.closest('.slot'); if (b) SENSE.away(S.bar[[...$('bagBar').children].indexOf(b)]); });
  // opened from inside the game with a key: closing it puts you back in the game
  for (const id of ['keys', 'set']) new MutationObserver(() => { if ($(id).hidden && SENSE.back === id) { SENSE.back = ''; if (!$('menu').hidden && started) play(S.mode); } }).observe($(id), { attributes: true, attributeFilter: ['hidden'] });
  // pressing beside a panel closes it
  for (const id of ['set', 'keys', 'worlds', 'notes']) $(id).addEventListener('click', e => { if (e.target === $(id)) $(id + 'X') ? $(id + 'X').click() : panel(id, false); });
}
