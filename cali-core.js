/* FIT-OS Cali shared core: data, state and unlock logic.
   Used by coach.html (as a normal script) and by cali.js (inside its own scope).
   Edit Cali rules HERE only, so the coach page and the FIT-OS Cali screen always agree. */
// ===== DATA: skills, ladders, plan, routines =====
// Pass marks come from the research report (FitnessVolt, GMB, BWF wiki, Hybrid Calisthenics, BullBarFit).
// kind: 'hold' (seconds) | 'reps' | 'check' (yes/no). side: true = per side.
// det: camera detector id (see coach.js). null = manual timer/counter only.

const RISK_LABEL = { wrist: 'Wrists', lshoulder: 'Left shoulder', elbow: 'Elbows', biceps: 'Biceps tendon', neck: 'Neck' };
const CLUSTER_LABEL = { found: 'Foundations', pull: 'Pull', push: 'Push / wrists', comp: 'Compression', over: 'Overhead', core: 'Core', legs: 'Legs' };
// Straight-arm clusters get a longer minimum time at each step (tendons lag muscle 1–2 months).
const STRAIGHT_ARM = new Set(['frontlever', 'backlever', 'planche', 'handstand', 'lsit', 'flag']);

const SKILLS = [
  // ---------- Phase 0: foundations ----------
  { id: 'hollow', name: 'Hollow body', cluster: 'found', phase: 0, risks: [], view: 'side',
    intro: 'The most important position in calisthenics. Lower back pressed into the floor the whole time.',
    steps: [
      { id: 'hollow1', name: 'Tuck hollow hold', kind: 'hold', target: 30, det: null, cue: ['Low back glued to the floor', 'Chin tucked, shoulders lifted', 'Knees bent over hips'] },
      { id: 'hollow2', name: 'Hollow hold (arms by sides)', kind: 'hold', target: 30, det: null, test: 'hollowt', cue: ['Push feet away, keep low back down', 'Legs only as low as you can keep the back flat'] },
      { id: 'hollow3', name: 'Full hollow hold (arms overhead)', kind: 'hold', target: 60, det: null, cue: ['Arms by ears', 'A towel under your low back should not slide out'] },
      { id: 'hollow4', name: 'Hollow rocks', kind: 'reps', target: 20, det: null, cue: ['Rock as one solid piece', 'Never let the back arch'] },
    ] },
  { id: 'arch', name: 'Arch body', cluster: 'found', phase: 0, risks: [], view: 'side',
    intro: 'The opposite of hollow. Builds the back line for levers and handstands.',
    steps: [
      { id: 'arch1', name: 'Arch hold (superman)', kind: 'hold', target: 30, det: null, cue: ['Squeeze glutes', 'Lift chest and legs', 'Neck neutral, look at the floor'] },
    ] },
  { id: 'hang', name: 'Hangs & scapula', cluster: 'found', phase: 0, risks: [], view: 'side',
    intro: 'Shoulder control under the bar. The base for every pulling skill.',
    steps: [
      { id: 'hang1', name: 'Active hang', kind: 'hold', target: 30, det: 'hang', cue: ['Arms straight', 'Pull shoulders down away from ears'] },
      { id: 'hang2', name: 'Scapular pull-ups', kind: 'reps', target: 10, det: null, cue: ['Arms stay straight', 'Only the shoulder blades move'] },
      { id: 'hang3', name: 'Arch hang', kind: 'hold', target: 20, det: 'hang', cue: ['Active hang, then pull arms down to lift the chest', 'Arms stay straight'] },
    ] },
  { id: 'support', name: 'Support & plank', cluster: 'found', phase: 0, risks: ['wrist'], view: 'side',
    intro: 'Locked-arm pushing positions. Do these on D-handles to keep wrists straight.',
    steps: [
      { id: 'sup1', name: 'Plank (on handles or forearms)', kind: 'hold', target: 30, det: 'plank', cue: ['Glutes squeezed, ribs down', 'One straight line head to heels'] },
      { id: 'sup2', name: 'Scapular push-ups', kind: 'reps', target: 10, det: null, cue: ['Arms straight', 'Let chest sink between shoulder blades, then push the floor away'] },
      { id: 'sup3', name: 'Support hold (handles / dip bars)', kind: 'hold', target: 30, det: 'support', cue: ['Arms locked', 'Shoulders pushed down', 'Slight hollow'] },
    ] },

  // ---------- Pull ----------
  { id: 'frontlever', name: 'Front lever', cluster: 'pull', phase: 1, risks: ['elbow'], view: 'side',
    requires: ['hang3', 'hollow2'],
    intro: 'Your best first big skill. No wrist bend-back and a fairly safe shoulder position.',
    steps: [
      { id: 'fl0', name: 'Entry: strict pull-ups', kind: 'reps', target: 8, det: 'pullup', test: 'pullups', cue: ['Full hang to chin over bar'] },
      { id: 'fl1', name: 'Tuck front lever', kind: 'hold', target: 30, det: 'fl_tuck', cue: ['Elbows locked', 'Knees tight to chest', 'Hips level with shoulders', 'Shoulders down and back'] },
      { id: 'fl2', name: 'Advanced tuck front lever', kind: 'hold', target: 10, det: 'fl_adv', cue: ['Flat back', 'Thighs at 90° to torso', 'Hips level with shoulders'] },
      { id: 'fl3', name: 'One-leg front lever', kind: 'hold', target: 10, side: true, det: 'fl_level', cue: ['Torso level with the floor', 'Straight leg in line with the body'] },
      { id: 'fl4', name: 'Straddle front lever', kind: 'hold', target: 5, det: 'fl_full', cue: ['Legs wide (wider is easier)', 'Glutes squeezed', 'One straight line'] },
      { id: 'fl5', name: 'Full front lever', kind: 'hold', target: 5, det: 'fl_full', cue: ['Legs together, toes pointed', 'Straight line level with the floor'] },
    ] },
  { id: 'muscleup', name: 'Bar muscle-up', cluster: 'pull', phase: 1, risks: ['elbow', 'lshoulder'], view: 'side',
    requires: ['hang3'],
    intro: 'Probably your fastest big win. Strict, not kipping. Train in sets of 1–3, never to failure.',
    steps: [
      { id: 'mu0', name: 'Strict pull-ups', kind: 'reps', target: 5, det: 'pullup', test: 'pullups', cue: ['From straight arms'] },
      { id: 'mu1', name: 'Straight-bar dips', kind: 'reps', target: 5, det: 'dip', cue: ['Chest leaning over the bar', 'Full lockout'] },
      { id: 'mu2', name: 'Chest-to-bar pull-ups', kind: 'reps', target: 5, det: 'c2b', test: 'c2b', cue: ['Pull to lower chest, not chin', 'Elbows drive to hips'] },
      { id: 'mu3', name: 'Low-bar transitions (feet on floor)', kind: 'reps', target: 3, det: null, cue: ['Both elbows come over together', 'Lean forward over the bar'] },
      { id: 'mu4', name: 'Jumping muscle-ups / negatives', kind: 'reps', target: 3, det: null, cue: ['Jump only as much as needed', 'Lower slowly'] },
      { id: 'mu5', name: 'Strict bar muscle-up', kind: 'reps', target: 1, det: null, cue: ['From a still hang', 'Both elbows over together', 'Press to full lockout'] },
    ] },
  { id: 'oap', name: 'One-arm pull-up', cluster: 'pull', phase: 3, risks: ['elbow', 'lshoulder'], view: 'front',
    requires: ['mu2'],
    intro: 'A tendon project measured in months. Needs 10–15 strict pull-ups and +13–23 kg weighted pull-ups first. Negatives max 2–3×/week.',
    steps: [
      { id: 'oa0', name: 'Entry: 12 strict pull-ups', kind: 'reps', target: 12, det: 'pullup', test: 'pullups', cue: ['Pain-free elbows'] },
      { id: 'oa1', name: 'Assisted one-arm active hang', kind: 'hold', target: 20, side: true, det: null, cue: ['Shoulder pulled down first'] },
      { id: 'oa2', name: 'Archer pull-ups', kind: 'reps', target: 5, side: true, det: null, cue: ['Less help from the straight arm over time'] },
      { id: 'oa3', name: 'One-arm negatives (5–10 s lower)', kind: 'reps', target: 3, side: true, det: null, cue: ['Max 2–3 times a week', 'Slow the first few cm'] },
      { id: 'oa4', name: 'Band-assisted one-arm pull-ups', kind: 'reps', target: 3, side: true, det: null, cue: ['Some torso twist is fine'] },
      { id: 'oa5', name: 'One-arm pull-up', kind: 'reps', target: 1, side: true, det: null, cue: ['Right side first; cap the left at what passes the next-day check'] },
    ] },
  { id: 'backlever', name: 'Back lever', cluster: 'pull', phase: 2, risks: ['biceps', 'lshoulder'], view: 'side',
    requires: ['fl1'], shoulderGate: true,
    intro: 'Stretches the biceps with the arm behind you. Comes late for your left shoulder. Never drop into the bottom.',
    steps: [
      { id: 'bl0', name: 'Entry: strict pull-ups', kind: 'reps', target: 5, det: 'pullup', test: 'pullups', cue: [] },
      { id: 'bl1', name: 'German hang (pain-free)', kind: 'hold', target: 30, det: null, cue: ['Only to a pain-free stretch', 'Lower slowly every time'] },
      { id: 'bl2', name: 'Tuck back lever', kind: 'hold', target: 30, det: 'bl_tuck', cue: ['Arms locked', 'Hips level with shoulders'] },
      { id: 'bl3', name: 'Advanced tuck back lever', kind: 'hold', target: 10, det: 'bl_adv', cue: ['Flat back'] },
      { id: 'bl4', name: 'Straddle back lever', kind: 'hold', target: 5, det: 'bl_full', cue: ['Wider is easier', 'No bent hips'] },
      { id: 'bl5', name: 'Full back lever', kind: 'hold', target: 5, det: 'bl_full', cue: ['Neck to toes in one line'] },
    ] },

  // ---------- Push / wrists ----------
  { id: 'handstand', name: 'Handstand', cluster: 'push', phase: 1, risks: ['wrist', 'lshoulder'], view: 'side',
    requires: ['sup1', 'hollow2'],
    intro: 'Chest to the wall first. Learn the bail before balance. 5–10 min per session; never hold to fatigue.',
    steps: [
      { id: 'hs0', name: 'Plank base', kind: 'hold', target: 30, det: 'plank', cue: ['Glutes squeezed, ribs down'] },
      { id: 'hs1', name: 'Wall walk-up into chest-to-wall', kind: 'hold', target: 10, det: 'hs_wall', cue: ['Walk hands in until under hips'] },
      { id: 'hs2', name: 'Chest-to-wall handstand', kind: 'hold', target: 30, det: 'hs_wall', test: 'ctw', cue: ['Push the floor away', 'Shoulders up to ears', 'Ribs in, no arch'] },
      { id: 'hs3', name: 'Cartwheel bail, both sides', kind: 'check', target: 1, det: null, cue: ['Turn a hand and step out to the side'] },
      { id: 'hs4', name: 'Controlled kick-ups (heels tap wall)', kind: 'reps', target: 5, det: null, cue: ['Soft taps, not crashes'] },
      { id: 'hs5', name: 'First freestanding hold', kind: 'hold', target: 10, det: 'hs_free', cue: ['Steer with fingers', 'Press fingertips when falling toward your back'] },
      { id: 'hs6', name: 'Freestanding handstand', kind: 'hold', target: 30, det: 'hs_free', cue: ['70% wall drills, 30% freestanding'] },
    ] },
  { id: 'hspu', name: 'Handstand push-up', cluster: 'over', phase: 2, risks: ['lshoulder', 'neck', 'wrist'], view: 'side',
    requires: ['hs2'], shoulderGate: true,
    intro: 'Overhead pressing. Gated by the left-right shoulder tests. Only tap the head; never bounce.',
    steps: [
      { id: 'hp0', name: 'Pike push-ups', kind: 'reps', target: 10, det: 'pike', test: 'pike', cue: ['Head lands in front of hands (triangle)', 'Elbows track back'] },
      { id: 'hp1', name: 'Feet-on-box pike push-ups', kind: 'reps', target: 10, det: 'pike', cue: ['Hips stacked over shoulders'] },
      { id: 'hp2', name: 'One-leg box pike push-ups', kind: 'reps', target: 5, side: true, det: 'pike', cue: [] },
      { id: 'hp3', name: 'Wall HSPU negatives (3 s down)', kind: 'reps', target: 5, det: 'hspu', cue: ['Slow lower, tap head softly'] },
      { id: 'hp4', name: 'First strict wall HSPU', kind: 'reps', target: 1, det: 'hspu', cue: [] },
      { id: 'hp5', name: 'Strict wall HSPU', kind: 'reps', target: 3, det: 'hspu', cue: ['Cut other overhead work to match'] },
    ] },
  { id: 'lsit', name: 'L-sit & V-sit', cluster: 'comp', phase: 1, risks: ['wrist'], view: 'side',
    requires: ['sup3', 'hollow2'],
    intro: 'Compression strength. On D-handles, parallettes or dip bars — not the floor.',
    steps: [
      { id: 'ls1', name: 'Tuck L-sit on handles', kind: 'hold', target: 30, det: 'ls_tuck', test: 'tucklsit', cue: ['Elbows locked', 'Shoulders pushed down', 'Knees up to chest height'] },
      { id: 'ls2', name: 'One-leg L-sit', kind: 'hold', target: 30, side: true, det: 'ls_tuck', cue: ['Straight leg level'] },
      { id: 'ls3', name: 'Full L-sit', kind: 'hold', target: 30, det: 'ls_full', cue: ['Legs straight and level', 'Toes pointed'] },
      { id: 'ls4', name: 'Straddle L-sit', kind: 'hold', target: 30, det: 'ls_full', cue: ['Legs wide, hands between'] },
      { id: 'ls5', name: 'V-sit (high tuck → full)', kind: 'hold', target: 5, det: null, cue: ['Pike flexibility is the limit: fingertips past ankles'] },
    ] },
  { id: 'dips', name: 'Dips', cluster: 'push', phase: 1, risks: ['lshoulder'], view: 'side',
    requires: ['sup3'],
    intro: 'Cap the depth for your left shoulder (set it in Settings). Russian and Korean dips are optional.',
    steps: [
      { id: 'dp1', name: 'Support hold', kind: 'hold', target: 60, det: 'support', cue: ['Arms locked, shoulders down'] },
      { id: 'dp2', name: 'Dip negatives (10 s lower)', kind: 'reps', target: 5, det: null, cue: ['Stop before shoulders roll forward or pinch'] },
      { id: 'dp3', name: 'Bar dips', kind: 'reps', target: 8, det: 'dip', test: 'dips', cue: ['Controlled depth', 'Full lockout at top'] },
      { id: 'dp4', name: 'Ring support (rings turned out)', kind: 'hold', target: 60, det: 'support', cue: ['Thumbs turned out'] },
      { id: 'dp5', name: 'Ring dips', kind: 'reps', target: 8, det: 'dip', cue: ['Rings close to the body'] },
    ] },
  { id: 'oapush', name: 'One-arm push-up', cluster: 'push', phase: 1, risks: ['wrist'], view: 'side',
    requires: ['sup1'],
    intro: 'Hybrid Calisthenics ladder. Test in high (narrow or staggered). Do them on D-handles or fists.',
    steps: [
      { id: 'op1', name: 'Narrow push-ups', kind: 'reps', target: 20, det: 'pushup', test: 'pushups', cue: ['Hands under chest', 'Elbows close'] },
      { id: 'op2', name: 'Side-staggered push-ups', kind: 'reps', target: 20, side: true, det: 'pushup', cue: [] },
      { id: 'op3', name: 'Archer push-ups', kind: 'reps', target: 12, side: true, det: 'pushup', cue: ['Straight arm only helps a little'] },
      { id: 'op4', name: 'Sliding one-arm push-ups', kind: 'reps', target: 12, side: true, det: 'pushup', cue: [] },
      { id: 'op5', name: 'One-arm push-up (feet wide)', kind: 'reps', target: 9, side: true, det: 'pushup', cue: ['Shoulders level, no twist'] },
      { id: 'op6', name: 'Advanced one-arm push-up (heels together)', kind: 'reps', target: 9, side: true, det: 'pushup', cue: [] },
    ] },
  { id: 'planche', name: 'Planche', cluster: 'push', phase: 2, risks: ['wrist', 'biceps'], view: 'side',
    requires: ['hs2', 'op1'], wristGate: true,
    intro: 'The hardest wrist skill, so it comes last. Max 3 days a week. A tuck planche is a fine goal on its own.',
    steps: [
      { id: 'pl0', name: 'Entry: 20 strict push-ups', kind: 'reps', target: 20, det: 'pushup', test: 'pushups', cue: [] },
      { id: 'pl1', name: 'Planche lean', kind: 'hold', target: 30, det: 'pl_lean', cue: ['Arms locked', 'Shoulders past wrists', 'Hands turned out, on handles'] },
      { id: 'pl2', name: 'Frog stand', kind: 'hold', target: 20, det: 'pl_frog', cue: ['Knees on backs of upper arms'] },
      { id: 'pl3', name: 'Tuck planche', kind: 'hold', target: 30, det: 'pl_tuck', cue: ['Arms straight', 'Round upper back', 'Push the floor away'] },
      { id: 'pl4', name: 'Advanced tuck planche', kind: 'hold', target: 10, det: 'pl_adv', cue: ['Flat back', 'Shoulders further forward'] },
      { id: 'pl5', name: 'Straddle planche', kind: 'hold', target: 5, det: 'pl_full', cue: [] },
      { id: 'pl6', name: 'Full planche', kind: 'hold', target: 5, det: 'pl_full', cue: ['Legs together'] },
    ] },
  { id: 'flag', name: 'Human flag', cluster: 'pull', phase: 4, risks: ['lshoulder'], view: 'front',
    requires: ['fl2', 'hp0'],
    intro: 'Loads one shoulder hard per side. A late skill; cap the left side.',
    steps: [
      { id: 'hf1', name: 'Vertical flag', kind: 'hold', target: 20, side: true, det: null, cue: ['Top hand above head, bottom at hip', 'Both arms locked'] },
      { id: 'hf2', name: 'Tucked flag negatives (3 s)', kind: 'reps', target: 3, side: true, det: null, cue: ['Enter from vertical, do not kick'] },
      { id: 'hf3', name: 'One-knee tucked flag', kind: 'hold', target: 5, side: true, det: null, cue: [] },
      { id: 'hf4', name: 'Straddle flag', kind: 'hold', target: 5, side: true, det: null, cue: [] },
      { id: 'hf5', name: 'Full flag', kind: 'hold', target: 5, side: true, det: null, cue: [] },
    ] },

  // ---------- Core & legs ----------
  { id: 'hangcore', name: 'Hanging core', cluster: 'core', phase: 1, risks: [], view: 'side',
    requires: ['hang1'],
    intro: 'Knees to chest → leg raise → toes to bar.',
    steps: [
      { id: 'hc1', name: 'Hanging knee raises', kind: 'reps', target: 10, det: 'kneeraise', cue: ['No swinging'] },
      { id: 'hc2', name: 'Hanging leg raises', kind: 'reps', target: 8, det: 'legraise', cue: ['Legs straight to 90°'] },
      { id: 'hc3', name: 'Toes to bar', kind: 'reps', target: 8, det: null, cue: ['Strict, no kip'] },
    ] },
  { id: 'dragon', name: 'Dragon flag', cluster: 'core', phase: 3, risks: ['neck'], view: 'side',
    requires: ['hc2'],
    intro: 'Weight on the shoulders, not the neck. 3×5 clean reps or slow negatives to move up.',
    steps: [
      { id: 'df1', name: 'Tuck dragon flag negatives', kind: 'reps', target: 5, det: null, cue: ['5–8 s lowers'] },
      { id: 'df2', name: 'Advanced tuck dragon flag', kind: 'reps', target: 5, det: null, cue: [] },
      { id: 'df3', name: 'Straddle dragon flag', kind: 'reps', target: 5, det: null, cue: [] },
      { id: 'df4', name: 'Full dragon flag', kind: 'reps', target: 5, det: null, cue: ['Shoulders to toes in one line'] },
    ] },
  { id: 'legs', name: 'Pistol & shrimp', cluster: 'legs', phase: 1, risks: [], view: 'side',
    intro: 'Optional — you already train legs twice a week. 3×8 Bulgarian unlocks pistol or shrimp.',
    steps: [
      { id: 'lg1', name: 'Bulgarian split squats', kind: 'reps', target: 8, side: true, det: 'squat', cue: ['Back foot on a bench'] },
      { id: 'lg2', name: 'Pistol squat (to a box, then full)', kind: 'reps', target: 5, side: true, det: 'squat', cue: ['Hip below knee', 'Counterweight if ankles limit you'] },
      { id: 'lg3', name: 'Shrimp squat', kind: 'reps', target: 5, side: true, det: 'squat', cue: ['Level 1: knee + toes touch. Level 2: knee only'] },
      { id: 'lg4', name: 'Nordic curl (banded → full)', kind: 'reps', target: 5, det: null, cue: ['Hips straight', 'Slow lower'] },
    ] },
];

// Flat lookup
const STEP = {}; const STEP_SKILL = {};
SKILLS.forEach(s => s.steps.forEach((st, i) => { STEP[st.id] = st; STEP_SKILL[st.id] = s; st.idx = i; }));

// Weekly plan around his PPL split (inferred plan from report).
const WEEK_PLAN = {
  1: { gym: 'Chest', items: ['handstand', 'lsit', 'support'], note: 'Push-type skill work on a push day.' },
  2: { gym: 'Back', items: ['frontlever', 'hang', 'hollow', 'muscleup'], note: 'Front lever: no wrist bend-back. Cut a gym pulldown set when you add muscle-up work.' },
  3: { gym: 'Legs', items: ['wrist_strength', 'hangcore', 'mobility'], note: 'Low-fatigue upper body day. Add a few jumps or skips for bone.' },
  4: { gym: 'Chest', items: ['handstand', 'lsit', 'dips', 'oapush'], note: 'Second push exposure.' },
  5: { gym: 'Back', items: ['frontlever', 'muscleup', 'oap'], note: 'Second pull exposure.' },
  6: { gym: 'Legs', items: ['wrist_strength', 'shoulder_care', 'legs'], note: 'Prehab day. Run the shoulder left-right tests every few weeks.' },
  0: { gym: 'Rest', items: [], note: 'Full rest. Recovery is when tendons adapt.' },
};

// ===== Guided routines (structured) =====
// n: name (≤4 words) · cue: ≤6 words · secs (timed) | reps (number or '15–20') · sets: number of sets
// kit: 'none' | 'band' | '1–2 kg' | 'handles' | 'bar' | 'roll' | 'bench' (or an array = "either")
// hold: seconds held on rep 5 · side: per side · per: extra unit text · effort: '6–8/10' · careful: yellow chip
// pic: pictogram id (see PICS) · routine: short (≤10 chars), mins, goal (times/week), days (0=Sun), when (short, also used by FIT-OS)
const ROUTINES = {
  wrist_warmup: { name: 'Wrist warm-up', short: 'Warm-up', when: 'Every session', mins: 5, goal: 5, days: [1, 2, 3, 4, 5, 6], items: [
    { n: 'Wrist circles', cue: 'Big, slow, both ways', secs: 30, kit: 'none', pic: 'circle' },
    { n: 'Fist pumps', cue: 'Spread wide, squeeze hard', reps: 20, kit: 'none', pic: 'fist' },
    { n: 'Finger pulses', cue: 'On all fours, lift palms', reps: 10, hold: 15, kit: 'none', pic: 'quad' },
    { n: 'Palm rocks forward', cue: 'Fingers forward, rock over', reps: 10, hold: 15, kit: 'none', pic: 'rock' },
    { n: 'Palm rocks back', cue: 'Fingers back. Stretch, never pain', reps: 10, hold: 15, kit: 'none', pic: 'rock' },
    { n: 'Side rocks', cue: 'Rock side to side', reps: 10, kit: 'none', pic: 'rock' },
    { n: 'Back-of-hand rocks', cue: 'Very gentle, little weight', reps: 10, kit: 'none', pic: 'rock' },
    { n: 'Plank circles', cue: 'Circle shoulders over hands', reps: 10, kit: 'none', pic: 'plank' },
  ] },
  wrist_strength: { name: 'Wrist strength', short: 'Wrists', when: 'Wed · Sat', mins: 12, goal: 2, days: [3, 6], items: [
    { n: 'Wrist curls', cue: 'Palm up, curl slowly', sets: 3, reps: '15–20', kit: ['band', '1–2 kg'], pic: 'curl' },
    { n: 'Reverse wrist curls', cue: 'Palm down, slow lower', sets: 3, reps: '15–20', kit: ['band', '1–2 kg'], pic: 'curl' },
    { n: 'Side wrist bends', cue: 'Band on handle, tilt sideways', sets: 3, reps: '12–15', kit: ['band', 'handles'], pic: 'curl' },
    { n: 'Finger extensions', cue: 'Band round fingers, spread wide', sets: 3, reps: '15–20', kit: 'band', pic: 'fist' },
    { n: 'Iso press back', cue: 'Push hard, hand stays still', secs: 40, effort: '6–8/10', kit: 'none', pic: 'iso' },
    { n: 'Iso press forward', cue: 'Same effort, other way', secs: 40, effort: '6–8/10', kit: 'none', pic: 'iso' },
    { n: 'Iso press sideways', cue: 'Press sideways, stay still', secs: 40, effort: '6–8/10', kit: 'none', pic: 'iso' },
    { n: 'Elevated plank', cue: 'Lower the surface over weeks', secs: 25, kit: 'bench', pic: 'plank' },
  ] },
  shoulder_care: { name: 'Shoulder care', short: 'Shoulder', when: 'Tue · Sat', mins: 12, goal: 2, days: [2, 6], items: [
    { n: 'External rotations', cue: 'Elbow pinned, rotate out', sets: 3, reps: 12, side: true, kit: 'band', pic: 'band' },
    { n: 'Face pulls', cue: 'Pull to eyes, thumbs back', sets: 3, reps: 15, kit: 'band', pic: 'band' },
    { n: 'Y-T-W raises', cue: 'Face down, thumbs up', sets: 2, reps: 8, per: 'each letter', kit: 'none', pic: 'prone' },
    { n: 'Scapular push-ups', cue: 'Arms straight, blades only', sets: 2, reps: 10, kit: 'none', pic: 'plank' },
    { n: 'Scapular pull-ups', cue: 'Arms straight, blades only', sets: 2, reps: 10, kit: 'bar', pic: 'hang' },
    { n: 'Band dislocates', cue: 'Wide grip, straight arms', sets: 2, reps: 10, kit: 'band', pic: 'band' },
  ] },
  mobility: { name: 'Mobility', short: 'Mobility', when: 'Mon · Wed · Fri', mins: 10, goal: 3, days: [1, 3, 5], items: [
    { n: 'Pike stretch', cue: 'Goal: fingertips past ankles', secs: 60, kit: 'none', pic: 'pike' },
    { n: 'Pancake stretch', cue: 'Legs wide, chest forward', secs: 60, kit: 'none', pic: 'pike' },
    { n: 'T-spine extension', cue: 'Arch back over the roller', secs: 60, kit: 'roll', pic: 'arch' },
    { n: 'Band dislocates', cue: 'Wide grip, slow', reps: 10, kit: 'band', pic: 'band' },
    { n: 'Bridge', cue: 'Push hips and chest up', secs: 30, careful: true, kit: 'none', pic: 'arch' },
    { n: 'Deep squat hold', cue: 'Heels down, chest up', secs: 60, kit: 'none', pic: 'squat' },
  ] },
};

const PAIN_AREAS = [
  { id: 'wback', n: 'Wrist · back', s: 'Back', risk: 'wrist', fix: 'wrist_strength', tip: 'Handles or fists, hands turned out, shorter handstands.' },
  { id: 'wpinky', n: 'Wrist · pinky side', s: 'Pinky side', risk: 'wrist', fix: 'wrist_strength', tip: 'Less twisting and grip work. Physio if it lasts.' },
  { id: 'wthumb', n: 'Wrist · thumb side', s: 'Thumb side', risk: 'wrist', tip: 'Hurt after a fall? Stop and get it checked.' },
  { id: 'elbow', n: 'Elbow', s: 'Outside', risk: 'elbow', fix: 'wrist_strength', tip: 'Halve negatives for 2 weeks. Use neutral grips.' },
  { id: 'lshoulder', n: 'Left shoulder', s: 'Left', risk: 'lshoulder', fix: 'shoulder_care', tip: 'Shallower dips, no arm-behind skills, add external rotations.' },
  { id: 'biceps', n: 'Biceps / front of elbow', s: 'Front (biceps)', risk: 'biceps', tip: 'Pause back lever and planche. Never drop into the bottom.' },
  { id: 'neck', n: 'Neck', s: 'Neck', risk: 'neck', tip: 'HSPU: tap the head only. Dragon flag: weight on shoulders.' },
];

const RED_FLAGS = [
  'Pain at rest or at night',
  'A "pop" or tearing in a fall',
  'Swelling or a lump',
  'Numb or tingling hand',
  "Can't take weight on it",
  'Lost range of motion',
  'No better after 2 weeks',
  'Left shoulder catches or slips',
];

// Me › Tests. g = group header, pair rows render L | R side by side.
const TESTS = [
  { id: 'pullups', n: 'Pull-ups', u: 'reps', g: 'Max reps' },
  { id: 'c2b', n: 'Chest-to-bar', u: 'reps', g: 'Max reps' },
  { id: 'dips', n: 'Bar dips', u: 'reps', g: 'Max reps' },
  { id: 'pushups', n: 'Push-ups', k: 'handles', u: 'reps', g: 'Max reps' },
  { id: 'pike', n: 'Pike push-ups', u: 'reps', g: 'Max reps' },
  { id: 'hollowt', n: 'Hollow hold', u: 's', g: 'Holds' },
  { id: 'tucklsit', n: 'Tuck L-sit', k: 'handles', u: 's', g: 'Holds' },
  { id: 'ctw', n: 'Wall handstand', u: 's', g: 'Holds' },
  { id: 'proneY_L', n: 'Prone Y', k: '1 kg · 1 min', u: 'reps', pair: 'proneY', side: 'L', g: 'Shoulder L / R' },
  { id: 'proneY_R', n: 'Prone Y', k: '1 kg · 1 min', u: 'reps', pair: 'proneY', side: 'R', g: 'Shoulder L / R' },
  { id: 'er_L', n: 'External rotation', k: '~3.6 kg', u: 'reps', pair: 'er', side: 'L', g: 'Shoulder L / R' },
  { id: 'er_R', n: 'External rotation', k: '~3.6 kg', u: 'reps', pair: 'er', side: 'R', g: 'Shoulder L / R' },
  { id: 'bu_L', n: 'Bottoms-up hold', k: 'overhead', u: 's', pair: 'bu', side: 'L', g: 'Shoulder L / R' },
  { id: 'bu_R', n: 'Bottoms-up hold', k: 'overhead', u: 's', pair: 'bu', side: 'R', g: 'Shoulder L / R' },
];

// ===== Text trims. Paste after the STEP lookup in data.js (or fold the values into SKILLS directly). =====
const INTRO_TRIM = {
  hollow: 'Low back glued down. The base of everything.',
  arch: 'The opposite of hollow. Back line for levers and handstands.',
  hang: 'Shoulder control under the bar. Base for all pulling.',
  support: 'Locked-arm pushing. D-handles keep wrists straight.',
  frontlever: 'Best first big skill. Easy on wrists and shoulders.',
  muscleup: 'Fastest big win. Strict, sets of 1–3, never to failure.',
  oap: 'A months-long tendon project. Negatives max 2–3× a week.',
  backlever: 'Stretches the biceps. Late for your left shoulder. Never drop in.',
  handstand: 'Chest to wall first. Learn the bail. 5–10 min, never to fatigue.',
  hspu: 'Overhead pressing. Needs balanced shoulders. Tap the head, never bounce.',
  lsit: 'Compression strength. On handles or dip bars, not the floor.',
  dips: 'Cap the depth for your left shoulder.',
  oapush: 'Narrow → archer → one arm. On handles or fists.',
  planche: 'Hardest on wrists, so it comes last. Max 3 days a week.',
  flag: 'Heavy on one shoulder. A late skill; cap the left side.',
  hangcore: 'Knees → legs → toes to bar.',
  dragon: 'Weight on shoulders, not neck. 3×5 clean to move up.',
  legs: 'Optional. 3×8 Bulgarian unlocks pistol and shrimp.',
};
const NAME_TRIM = {
  hollow2: 'Hollow hold, arms down', hollow3: 'Hollow hold, arms up', arch1: 'Arch hold',
  sup1: 'Plank', sup3: 'Support hold', fl0: 'Strict pull-ups', mu3: 'Low-bar transitions', mu4: 'Jumping muscle-ups',
  oa0: 'Strict pull-ups', oa1: 'Assisted 1-arm hang', oa3: 'One-arm negatives', oa4: 'Banded one-arm pull-ups',
  bl0: 'Strict pull-ups', bl1: 'German hang', bl3: 'Adv. tuck back lever', fl2: 'Adv. tuck front lever',
  hs1: 'Wall walk-up', hs3: 'Cartwheel bail', hs4: 'Kick-ups to wall', hs5: 'First free hold', hs6: 'Free handstand',
  hp1: 'Box pike push-ups', hp2: 'One-leg box pike', hp3: 'Wall HSPU negatives', hp4: 'First wall HSPU',
  ls1: 'Tuck L-sit', ls5: 'V-sit', dp2: 'Dip negatives', dp4: 'Ring support', pl0: 'Strict push-ups', pl4: 'Adv. tuck planche',
  op5: 'One-arm push-up', op6: 'Adv. one-arm push-up', hf2: 'Tuck flag negatives', df1: 'Tuck dragon negatives',
  df2: 'Adv. tuck dragon flag', lg1: 'Bulgarian split squat', lg2: 'Pistol squat', lg4: 'Nordic curl',
};
// Detail that was in brackets moves to a small chip under the name (st.note).
const NOTE_TRIM = {
  sup1: 'handles or forearms', sup3: 'handles or dip bars', oa3: '5–10 s down', hp3: '3 s down', dp2: '10 s down',
  dp4: 'rings turned out', hf2: '3 s down', lg2: 'box → full', lg4: 'banded → full', ls5: 'high tuck → full', ls1: 'on handles',
  op6: 'heels together', op5: 'feet wide',
};
// Max 3 cues, max ~5 words each.
const CUE_TRIM = {
  hollow1: ['Low back glued down', 'Chin tucked', 'Knees over hips'],
  hollow2: ['Low back stays down', 'Lower legs only if flat'],
  hollow3: ['Arms by ears', 'Towel under back stays put'],
  hollow4: ['Rock as one piece', 'Back never arches'],
  arch1: ['Squeeze glutes', 'Chest and legs up', 'Look at the floor'],
  hang1: ['Arms straight', 'Shoulders away from ears'],
  hang2: ['Arms straight', 'Only blades move'],
  hang3: ['Arms straight', 'Pull bar to hips, chest up'],
  sup1: ['Glutes tight, ribs down', 'Head to heels straight'],
  sup2: ['Arms straight', 'Sink, then push floor away'],
  sup3: ['Arms locked', 'Shoulders down', 'Slight hollow'],
  fl1: ['Elbows locked', 'Knees to chest', 'Hips at shoulder height'],
  fl2: ['Flat back', 'Thighs at 90°', 'Hips at shoulder height'],
  fl3: ['Torso level', 'Straight leg in line'],
  fl4: ['Wider = easier', 'Glutes tight', 'One straight line'],
  fl5: ['Legs together', 'Level with the floor'],
  mu1: ['Chest over the bar', 'Full lockout'],
  mu2: ['Bar to lower chest', 'Elbows drive to hips'],
  mu3: ['Elbows over together', 'Lean over the bar'],
  mu4: ['Small jump only', 'Lower slowly'],
  mu5: ['From a still hang', 'Elbows over together', 'Press to lockout'],
  oa2: ['Less help each week'],
  oa3: ['Max 2–3× a week', 'Slow the first few cm'],
  oa5: ['Right side first', 'Left: only pain-free'],
  bl1: ['Pain-free stretch only', 'Lower slowly'],
  bl2: ['Arms locked', 'Hips at shoulder height'],
  bl4: ['Wider = easier', 'No bent hips'],
  hs1: ['Walk hands in under hips'],
  hs2: ['Push the floor away', 'Shoulders to ears', 'Ribs in, no arch'],
  hs3: ['Turn a hand, step out'],
  hs5: ['Steer with fingers', 'Falling back? Press fingertips'],
  hs6: ['70% wall, 30% free'],
  hp0: ['Head ahead of hands', 'Elbows track back'],
  hp1: ['Hips over shoulders'],
  hp3: ['Slow down, soft tap'],
  hp5: ['Cut other overhead work'],
  ls1: ['Elbows locked', 'Shoulders down', 'Knees chest-high'],
  ls2: ['Straight leg level'],
  ls3: ['Legs straight, level', 'Toes pointed'],
  ls4: ['Legs wide, hands between'],
  ls5: ['Needs fingertips past ankles'],
  dp1: ['Arms locked', 'Shoulders down'],
  dp2: ['Stop before shoulders roll'],
  dp3: ['Controlled depth', 'Lock out at top'],
  op3: ['Straight arm barely helps'],
  pl1: ['Arms locked', 'Shoulders past wrists', 'Hands out, on handles'],
  pl2: ['Knees on backs of arms'],
  pl3: ['Arms straight', 'Round upper back', 'Push floor away'],
  pl4: ['Flat back', 'Shoulders further forward'],
  hf1: ['Hands at head and hip', 'Both arms locked'],
  hf2: ['Start vertical, no kick'],
  df1: ['5–8 s lowers'],
  df4: ['Shoulders to toes, one line'],
  lg1: ['Back foot on a bench'],
  lg2: ['Hip below knee', 'Counterweight if ankles limit'],
  lg3: ['L1: knee + toes touch', 'L2: knee only'],
  lg4: ['Hips straight', 'Slow lower'],
};
SKILLS.forEach(s => { if (INTRO_TRIM[s.id]) s.intro = INTRO_TRIM[s.id]; });
Object.entries(NAME_TRIM).forEach(([id, n]) => { if (STEP[id]) STEP[id].name = n; });
Object.entries(NOTE_TRIM).forEach(([id, n]) => { if (STEP[id]) STEP[id].note = n; });
Object.entries(CUE_TRIM).forEach(([id, c]) => { if (STEP[id]) STEP[id].cue = c; });

// Today notes: one short line each.
Object.assign(WEEK_PLAN[1], { note: 'Push skills on push day.' });
Object.assign(WEEK_PLAN[2], { note: 'Pull day. Drop a pulldown set for muscle-ups.' });
[[2, 'shoulder_care'], [1, 'mobility'], [5, 'mobility']].forEach(([d, id]) => { if (!WEEK_PLAN[d].items.includes(id)) WEEK_PLAN[d].items.push(id); });
Object.assign(WEEK_PLAN[3], { note: 'Easy upper body. Add a few jumps.' });
Object.assign(WEEK_PLAN[4], { note: 'Second push day.' });
Object.assign(WEEK_PLAN[5], { note: 'Second pull day.' });
Object.assign(WEEK_PLAN[6], { note: 'Prehab day. Shoulder tests every 3 weeks.' });
Object.assign(WEEK_PLAN[0], { note: 'Rest. Tendons adapt today.' });


// ===== UI helpers: icons, rings, XP & ranks =====
const ICONS = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  skills: '<path d="M7 3v18M17 3v18M7 7.5h10M7 12h10M7 16.5h10"/>',
  coach: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  prehab: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5.2-3l-2.4-4.2a1.5 1.5 0 0 1 2.6-1.5L8 15"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6"/>',
  play: '<path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  flip: '<path d="M20 11a8 8 0 0 0-14.3-4.7L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.7L20 16M20 20v-4h-4"/>',
  rec: '<circle cx="12" cy="12" r="6" fill="currentColor"/>',
  arm: '<path d="M4 15c2-1 3-4 5-6s4-3 6-2 2 3 1 5l-3 2c2 0 4 0 5 2s0 4-3 4H8c-2 0-4-2-4-5z"/>',
  angle: '<path d="M4 20h16M4 20L15 5M9.5 20a6 6 0 0 0-1.7-4.6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  flame: '<path d="M12 3c.8 3 5 5 5 10a5 5 0 0 1-10 0c0-2 .8-3.3 2-4.3 0 2 1 3.3 2 3.3 0-3.5-.6-6 1-9z"/>',
  warn: '<path d="M12 3.5L22 20H2z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  down: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  up: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// A gymnastic ring as a progress dial. pct 0..1
let _rid = 0;
function ringSVG(pct, size = 132, stroke = 12, color = 'var(--wood)') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct))), id = 'wg' + (++_rid), h = size / 2;
  const wood = color === 'var(--wood)';
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${wood ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a80"/><stop offset=".45" stop-color="#ff3b2f"/><stop offset="1" stop-color="#b8231a"/></linearGradient></defs>` : ''}
    <circle cx="${h}" cy="${h}" r="${r}" stroke="#1b1e22" stroke-width="${stroke}" fill="none"/>
    <circle class="ringfill" cx="${h}" cy="${h}" r="${r}" stroke="${wood ? `url(#${id})` : color}" stroke-width="${stroke}" fill="none" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${off}" style="--c:${c}" transform="rotate(-90 ${h} ${h})"/>
    ${wood && pct > 0 ? `<circle class="ringfill" cx="${h}" cy="${h}" r="${r - stroke * 0.22}" stroke="#ffffff2e" stroke-width="${Math.max(1, stroke * 0.14)}" fill="none" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * (r - stroke * 0.22)}" stroke-dashoffset="${2 * Math.PI * (r - stroke * 0.22) * (1 - Math.min(1, pct))}" style="--c:${2 * Math.PI * (r - stroke * 0.22)}" transform="rotate(-90 ${h} ${h})"/>` : ''}</svg>`;
}
// 44px row badge: a mini wood ring with an icon inside, or a plain icon disc
function badge(icon, pct) {
  return pct == null ? `<span class="badge plain"><span class="bi">${ic(icon)}</span></span>` : `<span class="badge">${ringSVG(pct, 44, 5)}<span class="bi">${ic(icon)}</span></span>`;
}
const stepPct = st => st ? Math.min(1, (st.side ? Math.min(best(st.id, 'L'), best(st.id, 'R')) : best(st.id)) / st.target) : 0;
// Ladder of ring nodes for a skill (done / current / ahead)
function nodesHTML(skill) {
  const p = S.prog[skill.id];
  return `<span class="nodes">${skill.steps.map((st, i) => {
    const s = p ? (p.done || i < p.cur ? 'd' : i === p.cur ? 'c' : '') : '';
    return `<i class="${s}" title="${st.name}"></i>`; }).join('')}</span>`;
}

// ---------- XP, rank, streak (derived from data, nothing extra stored) ----------
const RANKS = [[0, 'Rookie'], [300, 'Bar Starter'], [1000, 'Iron Grip'], [2500, 'Lever Hunter'], [5000, 'Bar Titan'], [10000, 'Gravity Defier']];
function xp() {
  let x = 0;
  S.sessions.forEach(s => s.items.forEach(it => it.sets.forEach(set => { x += 10; const st = STEP[it.step]; if (st && +set.val >= st.target) x += 5; })));
  x += Object.keys(S.passed).length * 100;
  x += S.routines.length * 20;
  x += S.pain.length * 5; // honesty pays
  return x;
}
function rank(x = xp()) {
  let i = 0; RANKS.forEach((r, k) => { if (x >= r[0]) i = k; });
  const cur = RANKS[i], next = RANKS[i + 1];
  return { name: cur[1], level: i + 1, x, next: next ? next[0] : null, nextName: next ? next[1] : null, pct: next ? (x - cur[0]) / (next[0] - cur[0]) : 1 };
}
function streak() {
  const days = new Set([...S.sessions.filter(s => s.items.length).map(s => s.d), ...S.routines.map(r => r.d)]);
  let n = 0, d = today(); if (!days.has(d)) d = addDays(d, -1);
  for (let k = 0; k < 400; k++) {
    if (days.has(d)) n++;
    else if (new Date(d + 'T12:00').getDay() !== 0) break; // Sundays are rest days: they don't break a streak
    d = addDays(d, -1);
  }
  return n;
}
function celebrate(title, sub, label = 'Unlocked', xpGain = 100) {
  beep(880, 0.1); setTimeout(() => beep(1175, 0.1), 120); setTimeout(() => beep(1568, 0.25), 240);
  try { navigator.vibrate && navigator.vibrate([30, 40, 60]); } catch (e) {}
  const puffs = [...Array(12)].map((_, i) => { const a = i / 12 * 2 * Math.PI, d = 90 + (i % 3) * 18; return `<i class="puff" style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px;animation-delay:${(i % 4) * 0.03}s"></i>`; }).join('');
  modal(`<div class="celebrate"><div class="burst">${ringSVG(1, 150, 14)}<span>${ic('unlock')}</span>${puffs}</div>
    <div class="lab">${label}</div><h2 style="font-size:36px">${title}</h2><div class="xp">+${xpGain} XP</div><p class="muted">${sub}</p><button class="go wide" onclick="closeModal()">Let's go</button></div>`);
  say(label + '. ' + title, true);
}

// ===== STATE: storage, progress logic, the three unlock locks =====
const KEY = 'fitos_cali_v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const today = (d = new Date()) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 86400000);
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return today(x); };
const fmtSec = s => s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${(Math.round(s * 10) / 10).toFixed(s < 10 ? 1 : 0)}s`;
const fmtVal = (st, v) => st.kind === 'hold' ? `${v}s` : st.kind === 'check' ? (v ? '✓' : '—') : `${v}`;

function blankState() {
  return { v: 1, start: today(), skipRebuild: false, prog: {}, results: {}, passed: {}, sessions: [], pain: [], flags: { active: false, items: [], d: null },
    tests: {}, routines: [], T: {}, settings: { voice: true, beep: true, model: 'lite', cam: 'environment', tuning: false, restSec: 180 } };
}
let S = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return Object.assign(blankState(), s); } catch (e) {} return blankState(); })();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save — storage full?'); } }
function T() { return Object.assign({}, DEFAULT_T, S.T); }

// ---------- Phase 0 ----------
let REBUILD_DAYS = 21;
// Day 1 is the first day a Cali set was actually logged (not the day the app was first opened). S.start is left as saved.
function trainStart() { const d = S.sessions.filter(x => (x.items || []).some(i => (i.sets || []).length)).map(x => x.d).sort()[0]; return d && d < today() ? d : today(); }
function rebuildDaysLeft() { REBUILD_DAYS = S.rebuildDays || 21; return S.skipRebuild ? 0 : Math.max(0, REBUILD_DAYS - daysBetween(trainStart(), today())); }

// ---------- Results ----------
function addResult(stepId, val, side, src, t) {
  (S.results[stepId] = S.results[stepId] || []).push({ d: today(), val, side: side || null, src, t: t || Date.now() });
  save();
}
function best(stepId, side) {
  const r = (S.results[stepId] || []).filter(x => !side || x.side === side || x.side == null);
  return r.length ? Math.max(...r.map(x => +x.val)) : 0;
}
function passHit(st) {
  if (st.kind === 'check') return best(st.id) >= 1;
  if (st.side) return best(st.id, 'L') >= st.target && best(st.id, 'R') >= st.target;
  return best(st.id) >= st.target;
}

// ---------- Pain ----------
function recentPain(risks, days) {
  const from = addDays(today(), -days);
  return S.pain.filter(p => p.d >= from && p.score >= 4 && p.areas.some(a => { const A = PAIN_AREAS.find(x => x.id === a); return A && risks.includes(A.risk); }));
}
function painOK(skill) {
  if (S.flags.active && S.flags.risks && skill.risks.some(r => S.flags.risks.includes(r))) return false;
  return recentPain(skill.risks, 7).length === 0;
}
function wristCalm(days = 14) {
  const from = addDays(today(), -days);
  return !S.pain.some(p => p.d >= from && p.score >= 3 && p.areas.some(a => a.startsWith('w')));
}

// ---------- Shoulder tests ----------
function lastTest(id) { const a = S.tests[id] || []; return a.length ? a[a.length - 1] : null; }
function lrGap(pair) {
  const L = lastTest(pair + '_L'), R = lastTest(pair + '_R');
  if (!L || !R) return null; const hi = Math.max(L.val, R.val); if (!hi) return null;
  return Math.round(100 * Math.abs(L.val - R.val) / hi);
}
function shoulderOK() {
  const gaps = ['proneY', 'er', 'bu'].map(lrGap);
  if (gaps.some(g => g == null)) return { ok: false, why: 'Log the left/right shoulder tests (Me → Tests)' };
  const bad = gaps.filter(g => g > 10);
  return bad.length ? { ok: false, why: `Left/right gap over 10% (${Math.max(...gaps)}%)` } : { ok: true };
}

// ---------- Skill availability ----------
function skillGate(skill) {
  const why = [];
  if (skill.phase >= 1 && rebuildDaysLeft() > 0) why.push(`Rebuild phase: ${rebuildDaysLeft()} days left`);
  (skill.requires || []).forEach(id => { if (!S.passed[id]) why.push(`Pass "${STEP[id].name}" first`); });
  if (skill.shoulderGate) { const s = shoulderOK(); if (!s.ok) why.push(s.why); }
  if (skill.wristGate && !wristCalm()) why.push('Wrists must be pain-free for 14 days');
  if (S.flags.active && S.flags.risks && skill.risks.some(r => S.flags.risks.includes(r))) why.push('Locked by a red flag — see a physio');
  return why;
}
function startSkill(id) { S.prog[id] = { cur: 0, since: today(), started: today() }; save(); }
function curStep(skill) { const p = S.prog[skill.id]; return p && !p.done ? skill.steps[p.cur] : null; }
function minDays(skill) { return STRAIGHT_ARM.has(skill.id) ? 28 : 21; }
function inPlacement(skill) { const p = S.prog[skill.id]; return p && daysBetween(p.started, today()) < 7; }

// The three locks for moving past the current step
function passedBefore(st, d) { const r = (S.results[st.id] || []).filter(x => x.d < d); const b = side => { const q = r.filter(x => !side || x.side === side || x.side == null); return q.length ? Math.max(...q.map(x => +x.val)) : 0; };
  return st.kind === 'check' ? b() >= 1 : st.side ? b('L') >= st.target && b('R') >= st.target : b() >= st.target; }
function locks(skill) {
  const p = S.prog[skill.id]; const st = curStep(skill);
  if (!st) return null;
  const days = daysBetween(p.since, today());
  const place = inPlacement(skill);
  return {
    pass: passHit(st),
    time: place || days >= minDays(skill), daysLeft: place ? 0 : Math.max(0, minDays(skill) - days), placement: place,
    pain: painOK(skill) && passedBefore(st, today()),
    last: p.cur >= skill.steps.length - 1,
  };
}
function advance(skill) {
  const p = S.prog[skill.id]; const st = curStep(skill);
  S.passed[st.id] = today();
  if (p.cur < skill.steps.length - 1) { p.cur++; p.since = today(); } else { p.done = today(); }
  save();
}

// What to show on Today: planned items, with locked skills replaced by the step that unlocks them
const FOUND = ['hollow', 'arch', 'hang', 'support'];
function todayPlan() {
  const dow = new Date().getDay(); const plan = WEEK_PLAN[dow]; const left = rebuildDaysLeft();
  let ids = plan.items.slice();
  const foundOpen = FOUND.filter(id => { const p = S.prog[id]; return !p || (!p.done && !SKILLS.find(s => s.id === id).steps.some(st => S.passed[st.id])); });
  if (dow !== 0) { if (left > 0) ids = [...FOUND, ...ids.filter(i => ROUTINES[i])]; else ids = [...foundOpen, ...ids]; }
  const out = [], seen = new Set();
  const push = (o, key) => { if (!seen.has(key)) { seen.add(key); out.push(o); } };
  ids.forEach(id => {
    if (ROUTINES[id]) return push({ kind: 'routine', id, r: ROUTINES[id] }, id);
    const sk = SKILLS.find(s => s.id === id); if (!sk) return;
    const p = S.prog[id];
    if (p && p.done) return;
    const gate = skillGate(sk);
    if (p || !gate.length) return push({ kind: 'skill', sk, st: curStep(sk), gate: p ? [] : gate }, id);
    // locked: offer the started prerequisite that unlocks it
    const reqs = (sk.requires || []).filter(r => !S.passed[r]).map(r => STEP_SKILL[r]).filter(rs => S.prog[rs.id] && !S.prog[rs.id].done);
    if (reqs.length) reqs.forEach(rs => push({ kind: 'skill', sk: rs, st: curStep(rs), gate: [], unlocks: sk.name }, rs.id));
    else push({ kind: 'skill', sk, st: null, gate }, id);
  });
  return { plan, items: out };
}
const fmtDay = d => new Date(d + 'T12:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
const REST = st => !st || st.kind === 'check' ? 0 : STEP_SKILL[st.id].cluster === 'found' ? 60 : st.kind === 'hold' ? 120 : 150;
function lastPainBefore(d) { return S.pain.filter(p => p.d < d && p.score > 0).slice(-1)[0] || null; }

// ---------- Sessions ----------
function todaySession() {
  let s = S.sessions.find(x => x.d === today());
  if (!s) { s = { d: today(), items: [] }; S.sessions.push(s); }
  return s;
}
function logSet(stepId, val, side, extra = {}) {
  const s = todaySession(); let it = s.items.find(i => i.step === stepId);
  if (!it) { it = { step: stepId, sets: [] }; s.items.push(it); }
  const t = Date.now();
  it.sets.push(Object.assign({ val, side: side || null, t }, extra));
  addResult(stepId, val, side, extra.src || 'manual', t);
}
function deleteSet(stepId, t) {
  const s = S.sessions.find(x => x.d === today()); const it = s && s.items.find(i => i.step === stepId);
  if (it) { it.sets = it.sets.filter(x => x.t !== t); if (!it.sets.length) s.items = s.items.filter(i => i !== it); }
  if (S.results[stepId]) S.results[stepId] = S.results[stepId].filter(x => x.t !== t);
  save();
}
// Skills paused by recent pain (score >= 4 in the last 7 days)
function pausedSkills() {
  const out = []; SKILLS.forEach(sk => { if (!S.prog[sk.id] || S.prog[sk.id].done) return; const hits = recentPain(sk.risks, 7);
    if (hits.length) { const last = hits.map(h => h.d).sort().pop(); out.push({ sk, until: addDays(last, 7) }); } });
  return out;
}
function placeAt(skill, idx) { // test-in: mark earlier rings as passed and start at idx
  const p = S.prog[skill.id]; skill.steps.slice(0, idx).forEach(st => { if (!S.passed[st.id]) S.passed[st.id] = today(); });
  p.cur = idx; p.since = today(); save();
}

// ---------- Weekly load warnings ----------
function weekStart(d) { const x = new Date(d + 'T12:00'); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return today(x); }
function weekLoad(ws) {
  const we = addDays(ws, 7); let straightDays = new Set(), pullReps = 0;
  S.sessions.filter(s => s.d >= ws && s.d < we).forEach(s => s.items.forEach(it => {
    const sk = STEP_SKILL[it.step]; if (!sk) return;
    if (STRAIGHT_ARM.has(sk.id) && STEP[it.step].kind === 'hold') straightDays.add(s.d);
    if (sk.cluster === 'pull' && STEP[it.step].kind === 'reps') it.sets.forEach(x => pullReps += +x.val || 0);
  }));
  return { straightDays: straightDays.size, pullReps };
}
function warnings() {
  const w = []; const ws = weekStart(today());
  const cur = weekLoad(ws), prev = weekLoad(addDays(ws, -7));
  if (cur.straightDays > 3) w.push(`Straight-arm holds on ${cur.straightDays} days this week. Keep it to 3 max.`);
  if (prev.pullReps > 20 && cur.pullReps > prev.pullReps * 1.15) w.push(`Pulling reps up ${Math.round(100 * (cur.pullReps / prev.pullReps - 1))}% on last week. Keep jumps under 10–15% (count gym pulls too).`);
  const lastT = Object.values(S.tests).flat().map(x => x.d).sort().pop();
  if (lastT && daysBetween(lastT, today()) >= 21) w.push('Retest due — it has been 3 weeks (Me → Tests).');
  return w;
}
function needsMorningCheck() {
  const last = S.sessions.filter(s => s.d < today() && s.items.length).map(s => s.d).sort().pop();
  if (!last || daysBetween(last, today()) > 2) return false;
  return !S.pain.some(p => p.d === today() && p.when === 'morning');
}

