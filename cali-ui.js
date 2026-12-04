/* FIT-OS Cali screen UI. Loaded by cali.js together with cali-core.js. */
// ===== FIT-OS integration: adds a native "Cali" tab to FIT-OS =====
// Runs inside an IIFE (see build), so names here never clash with FIT-OS globals.
// Reads Cali progress from the same localStorage (same site), and links into coach.html.
const W = window;
const reload = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); S = s && s.v ? Object.assign(blankState(), s) : blankState(); } catch (e) { S = blankState(); } };
const hasCali = () => !!localStorage.getItem(KEY);
const COACH = 'coach.html';
const curView = () => (location.hash.slice(1).split('/')[0] || 'today');
const CSS = `
.cali .clh{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 0 12px}
.cali h1{font-size:clamp(52px,16vw,76px)}
.cali .wood{color:var(--cw)}
.cali svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.cali .cring svg{width:100%;height:100%}
.cali .cempty .wood svg{width:40px;height:40px}
.cali .cring{position:relative;width:104px;height:104px;flex:none}.cali .cring svg{width:100%;height:100%}
.cali .cring .in{position:absolute;inset:0;display:grid;place-content:center;text-align:center;line-height:1}
.cali .cring b{font:700 28px var(--cond)}.cali .cring span{font-size:11.5px;color:var(--mute);margin-top:3px}
.cali .cst{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}
.cali .cst div{background:var(--s1);border:1px solid var(--line);border-radius:16px;padding:12px}
.cali .cst b{display:block;font:700 26px/1 var(--cond)}.cali .cst span{font-size:12.5px;color:var(--mute)}
.cali .cbig{display:flex;align-items:center;gap:12px;width:100%;padding:16px;border-radius:18px;background:var(--cw);color:#1a0f05;text-decoration:none;margin-bottom:12px}
.cali .cbig b{font:700 24px/1 var(--cond);display:block}.cali .cbig span{font-size:13.5px;opacity:.8}.cali .cbig .sp{flex:1}
.cali .ccard{background:var(--s1);border:1px solid var(--line);border-radius:18px;padding:6px 16px 10px;margin-bottom:12px}
.cali .ccard h2{display:flex;justify-content:space-between;align-items:baseline;padding:10px 0 4px}
.cali .ccard h2 a{font:600 14px Barlow,system-ui,sans-serif;color:var(--cw);text-decoration:none}
.cali .crow{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line);color:inherit;text-decoration:none;min-height:56px}
.cali .crow:first-of-type{border-top:0}
.cali .crow .sp{flex:1;min-width:0}.cali .crow b{display:block;font:600 19px/1.15 var(--cond)}
.cali .crow .s{font-size:13px;color:var(--mute)}
.cali .crow .ico{width:36px;height:36px;border-radius:11px;background:var(--s2);display:grid;place-items:center;flex:none;color:var(--mute)}
.cali .crow.done .ico{background:#0e2a1a;color:var(--grn)}.cali .crow.lock{opacity:.5}
.cali .crow svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.cali .nodes{display:flex;gap:4px;margin-top:6px}.cali .nodes i{width:11px;height:11px;border-radius:50%;border:2.5px solid var(--s3)}
.cali .nodes i.d{background:var(--cw);border-color:var(--cw)}.cali .nodes i.c{border-color:var(--cw);box-shadow:0 0 0 3px #3a2614}
.cali .lk{display:inline-flex;gap:3px;margin-left:6px;vertical-align:1px}.cali .lk i{width:7px;height:7px;border-radius:50%;background:var(--s3)}.cali .lk i.ok{background:var(--grn)}
.cali .cwarn{background:#33280a;color:var(--yel,#ffc21a);border-radius:14px;padding:11px 14px;margin-bottom:12px;font-size:14px}
.cali .cbad{background:#3a1512;border:1px solid var(--red);border-radius:14px;padding:12px 14px;margin-bottom:12px;font-size:14px}
.cali .pgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 0 6px}
.cali .pgrid a{background:var(--s2);border-radius:14px;padding:12px;color:inherit;text-decoration:none;min-height:72px;display:flex;flex-direction:column;justify-content:space-between}
.cali .pgrid a b{font:600 17px/1.1 var(--cond)}.cali .pgrid a span{font-size:12px;color:var(--mute)}.cali .pgrid a.done{box-shadow:inset 0 0 0 1.5px #2fd27a66}
.cali .cempty{text-align:center;padding:26px 12px}.cali .cempty b{font:700 26px var(--cond);display:block;margin:10px 0 6px}
nav.tabs button.on[data-v=cali] svg{stroke:var(--cw)}
.calitoday{display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;margin-bottom:12px;border-radius:16px;background:var(--s1);border:1px solid var(--line);color:inherit;text-decoration:none}
.calitoday .e{width:34px;height:34px;border-radius:11px;background:#3a2614;color:var(--cw);display:grid;place-items:center;flex:none}
.calitoday .sp{flex:1;min-width:0}.calitoday b{display:block;font-weight:700}.calitoday span{font-size:13px;color:var(--mute)}
.calitoday svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
:root{--cw:#d39a5c}
.cali h1{background:linear-gradient(180deg,#fff 30%,#bdb8ae);-webkit-background-clip:text;background-clip:text;color:transparent}
.cali .ccard,.cali .cst div{background:linear-gradient(180deg,#1b1d21,#141619);border:1px solid #ffffff12;box-shadow:inset 0 1px 0 #ffffff0d,0 10px 30px -12px #000a;border-radius:22px}
.cali .pgrid a{background:linear-gradient(180deg,#24272c,#1c1f23);border:1px solid #ffffff10;box-shadow:inset 0 1px 0 #ffffff10}
.cali .pgrid a.done{box-shadow:inset 0 0 0 1.5px #2fd27a66;background:linear-gradient(180deg,#12301f,#0e2a1a)}
.cali .cbig{background:linear-gradient(180deg,#ff5b49,#e5291b);color:#fff;box-shadow:inset 0 1px 0 #ffffff55,0 10px 26px -8px #ff3b2fb0}
.cali .cbig span{opacity:.88}
.cali .cst span{white-space:nowrap}
.cali .crow .mr{position:relative;width:36px;height:36px;flex:none;display:grid;place-items:center;color:var(--cw)}
.cali .crow .mr svg.r{position:absolute;inset:0;width:36px;height:36px}.cali .crow .mr svg.i2{width:15px;height:15px;position:relative}
.cali .chk{display:flex;gap:10px;margin-top:6px;font-size:12px;color:var(--dim)}.cali .chk span.ok{color:var(--grn)}
.cali .wk{display:flex;gap:3px;margin-top:8px}.cali .wk b{flex:1;height:4px;border-radius:2px;background:var(--s3)}.cali .wk b.on{background:var(--cw)}
.calitoday .mr{position:relative;width:40px;height:40px;flex:none;display:grid;place-items:center;font:700 13px var(--cond);color:var(--cw)}.calitoday .mr svg{position:absolute;inset:0;width:40px;height:40px}`;
const sv = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const ringC = (pct, col = 'var(--cw)', size = 104, sw = 11) => { const r = (size - sw) / 2, c = 2 * Math.PI * r; return `<svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--s3)" stroke-width="${sw}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.max(0, Math.min(1, pct)))}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`; };
const mini = (pct, icon, size = 36) => `<span class="mr">${ringC(pct, 'var(--cw)', size, 4).replace('<svg ', '<svg class="r" ')}<svg class="i2" viewBox="0 0 24 24">${ICONS[icon] || ''}</svg></span>`;
const pctOf = st => st ? Math.min(1, (st.side ? Math.min(best(st.id, 'L'), best(st.id, 'R')) : best(st.id)) / st.target) : 0;
const stepIcon = st => st.det ? 'cam' : st.kind === 'hold' ? 'timer' : 'plus';
const nodes = sk => { const p = S.prog[sk.id]; return `<span class="nodes">${sk.steps.map((st, i) => `<i class="${p ? (p.done || i < p.cur ? 'd' : i === p.cur ? 'c' : '') : ''}"></i>`).join('')}</span>`; };
const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function todayItems() { const t = todayPlan(); return { plan: t.plan, items: t.items }; }
function itemState(x) {
  const sess = S.sessions.find(y => y.d === today()) || { items: [] };
  if (x.kind === 'routine') return { kind: 'routine', r: x.r, done: S.routines.some(y => y.d === today() && y.id === x.id) };
  return { kind: 'skill', sk: x.sk, st: x.st, gate: x.gate, unlocks: x.unlocks, did: x.st && (sess.items.find(i => i.step === x.st.id) || { sets: [] }).sets.length >= 3 ? sess.items.find(i => i.step === x.st.id) : null, part: x.st && sess.items.find(i => i.step === x.st.id) };
}

function vCali() {
  reload();
  const left = rebuildDaysLeft(); const R = rank(); const stk = streak();
  const { plan, items } = todayItems(); const states = items.map(itemState).filter(Boolean);
  const done = states.filter(x => x.kind === 'routine' ? x.done : x.did).length;
  const wDone = S.routines.some(r => r.d === today() && r.id === 'wrist_warmup');
  const active = SKILLS.filter(s => S.prog[s.id] && !S.prog[s.id].done);
  const passed = Object.keys(S.passed).length;
  let h = `<div class="cali"><div class="top"><div class="date">${e(new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' }))}</div></div>`;
  const dial = left > 0 ? { p: (REBUILD_DAYS - left) / REBUILD_DAYS, b: Math.min(REBUILD_DAYS, REBUILD_DAYS - left + 1), s: `day of ${REBUILD_DAYS}` } : { p: items.length ? done / items.length : 1, b: `${done}/${items.length}`, s: 'done today' };
  h += `<div class="clh"><div><h1>Cali</h1><div class="muted small">${left > 0 ? `Rebuild phase · skills open in ${left} day${left > 1 ? 's' : ''}` : `${e(plan.gym)} day · ${e(R.name)}`}</div></div><div class="cring">${ringC(dial.p)}<div class="in"><b>${dial.b}</b><span>${dial.s}</span></div></div></div>`;
  if (!hasCali()) {
    h += `<div class="ccard cempty"><span class="wood">${sv('skills')}</span><b>Start calisthenics</b><p class="muted small">Front lever, handstand, muscle-up and more. Wrists and shoulder first, then a skill tree that unlocks as your tendons catch up. The camera checks your form.</p>
      <a class="cbig" href="${COACH}#tab/today" style="justify-content:center;margin-top:12px"><b>Open the Cali coach</b></a></div>`;
    return h + '</div>';
  }
  h += `<div class="cst"><div><b>${R.x}</b><span>XP</span></div><div><b>${stk}</b><span>streak</span></div><div><b>${passed}</b><span>rings</span></div></div>`;
  const paused = pausedSkills();
  if (paused.length) h += `<div class="cwarn"><b>Paused for pain:</b> ${paused.map(x => `${e(x.sk.name)} (until ${fmtDay(x.until)})`).join(', ')}.</div>`;
  const next = states.find(x => !(x.kind === 'routine' ? x.done : x.did) && (x.kind === 'routine' || x.st));
  if (S.flags.active) h += `<div class="cbad"><b>Red flag logged.</b> Skills that load that area are locked until a physio clears you.</div>`;
  if (needsMorningCheck()) h += `<a class="cbig" href="${COACH}#pain/morning"><span class="sp"><b>Morning joint check</b><span>5 seconds. Better, same or worse than yesterday?</span></span>${sv('chev')}</a>`;
  else if (!wDone && items.length) h += `<a class="cbig" href="${COACH}#routine/wrist_warmup"><span class="sp"><b>Start with the wrist warm-up</b><span>5 minutes · before any upper-body work</span></span>${sv('play')}</a>`;
  else if (next) h += `<a class="cbig" href="${COACH}#${next.kind === 'routine' ? 'routine/' + Object.keys(ROUTINES).find(k => ROUTINES[k] === next.r) : 'train/' + next.st.id}"><span class="sp"><b>Next: ${e(next.kind === 'routine' ? next.r.name : next.st.name)}</b><span>${next.kind === 'routine' ? e(next.r.when) : `target ${fmtVal(next.st, next.st.target)}${next.st.side ? ' per side' : ''}`}</span></span>${sv('play')}</a>`;
  warnings().forEach(w => h += `<div class="cwarn">${e(w)}</div>`);
  // Today
  h += `<div class="ccard"><h2>Today <a href="${COACH}#tab/today">Open session</a></h2>`;
  if (!states.length) h += `<div class="crow"><span class="ico">${sv('flame')}</span><span class="sp"><b>Rest day</b><span class="s">Tendons catch up with your muscles today.</span></span></div>`;
  states.forEach(x => {
    if (x.kind === 'routine') h += `<a class="crow ${x.done ? 'done' : ''}" href="${COACH}#routine/${Object.keys(ROUTINES).find(k => ROUTINES[k] === x.r)}"><span class="ico">${sv(x.done ? 'check' : 'prehab')}</span><span class="sp"><b>${e(x.r.name)}</b><span class="s">${x.done ? 'Done today' : e(x.r.when)}</span></span>${sv('chev')}</a>`;
    else if (x.st) h += `<a class="crow ${x.did ? 'done' : ''}" href="${COACH}#train/${x.st.id}">${x.did ? `<span class="ico">${sv('check')}</span>` : mini(pctOf(x.st), stepIcon(x.st))}<span class="sp"><b>${e(x.st.name)}</b><span class="s">${paused.some(p => p.sk === x.sk) ? 'Paused for pain · ' : x.unlocks ? `Unlocks ${e(x.unlocks)} · ` : ''}${x.part ? `${Math.min(3, x.part.sets.length)}/3 sets · ` : ''}target ${fmtVal(x.st, x.st.target)}${x.st.side ? ' per side' : ''}</span></span>${sv('chev')}</a>`;
    else if (!x.gate.length) h += `<a class="crow" href="${COACH}#skill/${x.sk.id}"><span class="ico">${sv('plus')}</span><span class="sp"><b>${e(x.sk.name)}</b><span class="s">Not started. Tap to start.</span></span>${sv('chev')}</a>`;
    else h += `<a class="crow lock" href="${COACH}#skill/${x.sk.id}"><span class="ico">${sv('lock')}</span><span class="sp"><b>${e(x.sk.name)}</b><span class="s">${e(x.gate[0])}</span></span>${sv('chev')}</a>`;
  });
  h += `</div>`;
  // Skills
  h += `<div class="ccard"><h2>Your skills <a href="${COACH}#tab/skills">Skill tree</a></h2>`;
  if (!active.length) h += `<div class="crow"><span class="ico">${sv('skills')}</span><span class="sp"><b>No skills started</b><span class="s">Start the foundations in the skill tree.</span></span></div>`;
  active.forEach(sk => { const st = curStep(sk); const L = locks(sk);
    const lk = L ? `<span class="chk"><span class="${L.pass ? 'ok' : ''}">${L.pass ? '✓' : '○'} Pass</span><span class="${L.time ? 'ok' : ''}">${L.time ? '✓' : '○'} Time${L.time ? '' : ' · ' + L.daysLeft + 'd'}</span><span class="${L.pain ? 'ok' : ''}">${L.pain ? '✓' : '○'} No pain</span></span>` : '';
    const bst = st.side ? best(st.id, 'L') + best(st.id, 'R') : best(st.id);
    const ready = L && L.pass && L.time && L.pain;
    h += `<a class="crow" href="${COACH}#${ready ? 'skill/' + sk.id : 'train/' + st.id}">${ready ? `<span class="ico" style="background:#3a2614;color:var(--cw)">${sv('unlock')}</span>` : mini(pctOf(st), stepIcon(st))}<span class="sp"><b>${e(sk.name)}</b><span class="s">${ready ? 'Next ring ready to unlock!' : `${e(st.name)} · ${bst ? `best ${st.side ? `L ${best(st.id, 'L')} / R ${best(st.id, 'R')}` : fmtVal(st, best(st.id))} of ${fmtVal(st, st.target)}` : `not tried yet · target ${fmtVal(st, st.target)}`}`}</span>${nodes(sk)}${lk}</span>${sv('chev')}</a>`; });
  h += `</div>`;
  // Prehab
  h += `<div class="ccard"><h2>Prehab <a href="${COACH}#tab/prehab">All</a></h2><div class="pgrid">${Object.entries(ROUTINES).map(([id, r]) => { const n = S.routines.filter(x => x.id === id && x.d >= addDays(today(), -6)).length; const d = S.routines.some(x => x.d === today() && x.id === id);
    const goal = r.goal || 3;
    return `<a class="${d ? 'done' : ''}" href="${COACH}#routine/${id}"><b>${e(r.name)}</b><span>${d ? 'Done today' : `${n} of ${goal} this week`}</span><span class="wk">${[...Array(goal)].map((_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</span></a>`; }).join('')}</div></div>`;
  // Joints
  const lastPain = S.pain.slice(-3).reverse();
  h += `<div class="ccard"><h2>Joints <a href="${COACH}#pain/post">Log a check</a></h2>${lastPain.length ? lastPain.map(p => `<div class="crow"><span class="ico" style="${p.score >= 4 ? 'color:var(--red)' : p.score ? '' : 'color:var(--grn)'}">${p.score ? p.score : sv('check')}</span><span class="sp"><b>${p.score ? `${p.score}/10 · ${e(p.areas.map(a => (PAIN_AREAS.find(x => x.id === a) || { n: a }).n).join(', ') || 'no area')}` : 'No pain'}</b><span class="s">${e(p.d)} · ${p.when === 'morning' ? 'morning check' : 'after session'}</span></span></div>`).join('') : `<a class="crow" href="${COACH}#pain/post"><span class="ico">${sv('plus')}</span><span class="sp"><b>No checks yet</b><span class="s">Log one after each session.</span></span>${sv('chev')}</a>`}
    ${['proneY', 'er', 'bu'].map(lrGap).some(g => g != null) ? `<div class="crow"><span class="ico">${sv('target')}</span><span class="sp"><b>Shoulder balance</b><span class="s">Left/right gap ${Math.max(...['proneY', 'er', 'bu'].map(lrGap).filter(g => g != null))}% ${shoulderOK().ok ? '· balanced' : '· keep overhead skills on hold'}</span></span></div>` : ''}</div>`;
  h += `<div class="ccard"><a class="crow" href="${COACH}#tab/coach"><span class="ico" style="background:#3a2614;color:var(--cw)">${sv('cam')}</span><span class="sp"><b>Camera coach</b><span class="s">Form check, rep counter and hold timer</span></span>${sv('chev')}</a><a class="crow" href="${COACH}#tab/me"><span class="ico">${sv('target')}</span><span class="sp"><b>Tests, history and settings</b><span class="s">Retest every 3 weeks</span></span>${sv('chev')}</a></div>`;
  return h + '</div>';
}

function todayBanner() {
  if (!hasCali()) return '';
  reload(); const { items: it0 } = todayItems(); if (!it0.length) return '';
  const wDone = S.routines.some(r => r.d === today() && r.id === 'wrist_warmup');
  const states = it0.map(itemState).filter(Boolean); const items = it0; const done = states.filter(x => x.kind === 'routine' ? x.done : x.did).length;
  const next = !wDone ? { kind: 'routine', r: ROUTINES.wrist_warmup } : states.find(x => !(x.kind === 'routine' ? x.done : x.did) && (x.kind === 'routine' || x.st));
  return `<a class="calitoday" href="#cali" data-a="tab" data-v="cali"><span class="mr">${ringC(items.length ? done / items.length : 0, 'var(--cw)', 40, 4)}${done}/${items.length}</span><span class="sp"><b>Cali today</b><span>${next ? 'Next: ' + e(next.kind === 'routine' ? next.r.name : next.st.name) : 'All done today'}</span></span>${sv('chev')}</a>`;
}

// FIT-OS calls window.CaliView() for its 'cali' tab and window.CaliBanner() on the Gym tab.
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
W.CaliView = vCali;
W.CaliBanner = todayBanner;
const refresh = () => { const v = curView(); if (v === 'cali' || v === 'today') { const b = document.createElement('button'); b.dataset.a = 'tab'; b.dataset.v = v; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); } };
W.addEventListener('pageshow', ev => { if (ev.persisted) refresh(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && curView() === 'cali') refresh(); });
W.addEventListener('storage', ev => { if (ev.key === KEY && curView() === 'cali') refresh(); });
// FIT-OS may have rendered before this script loaded: re-render once now.
if (document.readyState !== 'loading') setTimeout(refresh, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(refresh, 0));

