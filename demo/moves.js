// Exercise recipes for the 3D demos. Coordinates are metres: +x is the figure's left, +y up, +z in front of him.
// Standing at rest: shoulders at y 1.40 / x 0.21, hips at y 0.94 / x 0.11, ankles at y 0.072.
// A state: p, r = pelvis place and tilt; sp, ch, nk, hd = spine, chest, neck, head tilt; cl = shoulder shrug in degrees;
// hL/hR = fists {h place, e elbow points this way, ax index-to-little-finger direction}; fL/fR = ankles {a place, r tilt, k knee points this way}.
// Tilts are degrees [forward, turn left, lean]. {c: 1} makes a hand relative to the chest, or a foot relative to the pelvis.
// a = start, b = squeezed (the engine moves between them), or pose(k). side: 1 colours only the left arm or leg.
(() => {
const m3 = v => [-v[0], v[1], v[2]];
const both = (h, e, ax, c = 0) => ({ hL: { c, h, e, ax }, hR: { c, h: m3(h), e: m3(e), ax: m3(ax) } });
const feet = (a, r = [0, 8, 0], k = [0.15, 0, 1], c = 0) => ({ fL: { c, a, r, k }, fR: { c, a: m3(a), r: [r[0], -r[1], -r[2]], k: m3(k) } });
const sin = d => Math.sin(d * Math.PI / 180), cos = d => Math.cos(d * Math.PI / 180), mix = (a, b, k) => a + (b - a) * k;
const STAND = { p: [0, 0.935, 0], r: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], hd: [0, 0, 0], cl: 0, ...feet([0.14, 0.072, 0]) };
const S = o => Object.assign({}, STAND, o);
const NEUTRAL = [0, -1, 0], WIDE = [1, 0, 0], HANG = [0, 0, -1];
// forearm swinging from a fixed elbow in the side plane: up = angle above horizontal
const curl = (el, up, len = 0.36, x = 0) => [el[0] + x, el[1] + len * sin(up), el[2] + len * cos(up)];
const hammer = up => [0, -cos(up), sin(up)];
const step = (t, lift, len) => { t = ((t % 1) + 1) % 1; return t < 0.6 ? [mix(len, -len, t / 0.6), 0, 0] : [mix(-len, len, (t - 0.6) / 0.4), lift * Math.sin((t - 0.6) / 0.4 * Math.PI), 1]; };

const shrugLess = 'Shrugging your shoulders up to your ears.', swing = 'Swinging your body to move the weight.';
const PER_ARM = 'Reps are per arm. Start with your left, finish all reps, then switch.', PER_LEG = 'Reps are per leg. Start with your left, finish all reps, then switch.';

// ---------- shared equipment ----------
const seatRow = K => { K.box(0.3, 0.07, 0.42, 0, 0.285, 0.02, 'pad'); K.box(0.08, 0.25, 0.3, 0, 0.125, 0, 'steel'); K.box(0.07, 0.05, 1.1, 0, 0.06, 0.55, 'steel'); K.box(0.5, 0.3, 0.03, 0, 0.27, 0.86, 'dark', -15); };
const smithRails = K => { for (const x of [-0.72, 0.72]) { K.rod(0.018, 'steel', [x, 0, -0.19], [x, 2.05, -0.19]); K.box(0.06, 0.04, 0.9, x, 0.02, -0.19, 'steel'); } K.box(1.5, 0.05, 0.05, 0, 2.05, -0.19, 'steel'); };
const pullBar = K => { K.rod(0.016, 'steel', [-0.62, 2.2, 0], [0.62, 2.2, 0]); for (const x of [-0.62, 0.62]) { K.box(0.05, 2.22, 0.05, x, 1.11, -0.0, 'steel'); K.box(0.07, 0.035, 0.8, x, 0.018, 0, 'steel'); } };

// ---------- shared poses ----------
const incline = (h, extra) => ({ p: [0, 0.545, 0.08], r: [-58, 0, 0], sp: [-1, 0, 0], ch: [-3, 0, 0], nk: [8, 0, 0], hd: [6, 0, 0], cl: 0, ...feet([0.27, 0.072, 0.42], [0, 16, 0], [0.5, 1, 0.4]), ...h, ...extra });
// hips rise while the upper back stays on a pad at (y, z)
const bridge = (y, z, tilt, foot, handAt) => { const L = 0.36, p = [0, y - L * cos(tilt), z - L * sin(tilt)]; return { p, r: [tilt, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [14, 0, 0], hd: [10, 0, 0], cl: 0, ...feet(foot, [0, 10, 0], [0.25, 1, 0.4]), ...handAt(p) }; };
const seated = (y, o) => ({ p: [0, y, 0], r: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], hd: [0, 0, 0], cl: 0, ...feet([0.18, 0.072, 0.42], [0, 12, 0], [0.3, 1, 0.5]), ...o });
const lateral = (a, y = 0, z = 0.1) => ({ h: [0.215 + sin(a) * 0.575, 1.395 - cos(a) * 0.575 + y, z], e: [0.2, 0.25, -1], ax: HANG });
const hang = o => ({ p: [0, 1.125, 0], r: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], hd: [-4, 0, 0], cl: 18, ...both([0.26, 2.2, 0], [0.6, 0, 0.5], WIDE), ...o });
const hangLegs = (y, z, r) => feet([0.075, y, z], [r, 4, 0], [0.05, 0.5, 1]);
const woodchop = up => k => { // up: from the low pulley to high; otherwise high to low. The cable is on his right.
  const j = up ? 1 - k : k, s = up ? -1 : 1, turn = mix(-60, 58, k), lift = up ? mix(-48, 40, k) : mix(42, -48, k), bend = up ? 1 - k : k;
  const r = 0.51, c = [mix(-0.05, 0.05, k), mix(1.4, 1.29, bend), mix(0.02, 0.09, bend)];
  const h = [c[0] + sin(turn) * cos(lift) * r, c[1] + sin(lift) * r, c[2] + cos(turn) * cos(lift) * r], t = [cos(turn) * 0.045, -sin(turn) * 0.045];
  const pit = mix(0, 28, k), yaw = mix(-8, 34, k), y = yaw * Math.PI / 180, b = 0.12 * cos(pit) - 0.06 * sin(pit), hgt = 0.012 + 0.12 * sin(pit) + 0.06 * cos(pit);
  return { p: [mix(-0.03, 0.04, k), 0.949 - mix(0.03, 0.085, bend), 0.005], r: [mix(0, 9, bend), mix(-14, 30, k), 0], sp: [mix(-3, 8, bend), mix(-16, 14, k), 3 * s * (1 - 2 * k)], ch: [mix(-5, 9, bend), mix(-20, 16, k), 3 * s * (1 - 2 * k)],
    nk: [mix(-4, 4, bend), 0, 0], hd: [mix(-8, 8, bend), 0, 0], cl: mix(20, -4, bend),
    hL: { h: [h[0] + t[0], h[1], h[2] + t[1]], e: [0.5, -1, 0] }, hR: { h: [h[0] - t[0], h[1], h[2] - t[1]], e: [-0.5, -1, 0] },
    fL: { a: [0.27, 0.072, 0.02], r: [0, 8, 0], k: [0.25, 0, 1] }, fR: { a: [-0.27 - Math.sin(y) * b, hgt, 0.13 - Math.cos(y) * b], r: [pit, yaw, 0], k: [mix(-0.25, 0.45, k), 0, 1] } };
};
const chopGear = y => K => { const p = K.tower([-1.02, y, 0.5], 90); K.bar(0.1, 0.013); K.cable(p, K.mid); };

const M = window.MOVES = {
'band-pull-apart': { name: 'Band pull-apart', main: ['reardelts', 'upperback'], help: ['traps'], view: [150, 10], at: [0, 1.1, 0.1], dist: 4.2,
  pose: k => { const a = mix(8, 74, k); return S({ ch: [mix(2, -4, k), 0, 0], ...both([0.215 + sin(a) * 0.56, 1.37, 0.03 + cos(a) * 0.56], [0.6, -0.8, -0.3], [cos(a), 0, -sin(a)]) }); },
  build: K => { const b = K.rod(0.007, 'lime'); K.each(() => K.span(b, K.grip('L').add(K.gripAxis('L').multiplyScalar(-0.05)), K.grip('R').add(K.gripAxis('R').multiplyScalar(-0.05)))); },
  tips: ['Stand tall and hold the band at chest height, arms almost straight.', 'Pull your hands apart until the band nearly touches your chest, squeezing your shoulder blades.', 'Come back slowly and keep some tension in the band.'], bad: [shrugLess, 'Bending the elbows and turning it into a row.'] },
'face-pull': { name: 'Cable face pull', main: ['reardelts'], help: ['upperback', 'traps'], view: [-140, 12], at: [0, 1.1, 0.4], dist: 5,
  a: S({ p: [0, 0.93, -0.05], r: [-3, 0, 0], ...both([0.07, 1.5, 0.56], [0.8, -0.6, 0], NEUTRAL) }), b: S({ p: [0, 0.93, -0.05], r: [-4, 0, 0], ch: [-3, 0, 0], ...both([0.27, 1.62, 0.15], [1, -0.05, -0.35], NEUTRAL) }),
  build: K => K.rope(K.tower([0, 1.68, 1.3]), 0.32),
  tips: ['Set the rope at forehead height and step back so your arms are straight.', 'Pull the rope to your eyes with elbows high, and spread your hands at the end.', 'Squeeze the back of your shoulders for one second, then return slowly.'], bad: [shrugLess, 'Leaning back and using your body weight.', 'Letting your elbows drop, which makes it a row.'] },
'lat-pulldown': { name: 'Lat pulldown', main: ['lats'], help: ['biceps', 'upperback'], view: [-145, 10], at: [0, 1.1, 0.15], dist: 4.9,
  a: seated(0.6, { r: [-6, 0, 0], cl: 16, ...both([0.34, 1.63, 0.1], [1, -0.4, 0.1], WIDE) }), b: seated(0.6, { r: [-9, 0, 0], ch: [-5, 0, 0], cl: -4, ...both([0.34, 1.17, 0.12], [0.5, -1, -0.25], WIDE) }),
  build: K => { K.box(0.36, 0.07, 0.34, 0, 0.475, -0.02, 'pad'); K.box(0.07, 0.44, 0.07, 0, 0.22, 0, 'steel'); K.box(0.07, 0.05, 0.9, 0, 0.025, 0.35, 'steel'); K.box(0.07, 2.2, 0.07, 0, 1.1, 0.78, 'steel'); K.box(0.06, 0.06, 0.75, 0, 2.2, 0.43, 'steel');
    K.rod(0.05, 'pad', [-0.28, 0.735, 0.3], [0.28, 0.735, 0.3]); K.box(0.05, 0.05, 0.46, 0, 0.735, 0.55, 'steel'); K.pulley([0, 2.13, 0.12]); K.bar(0.5, 0.014); K.cable([0, 2.1, 0.12], K.mid); },
  tips: ['Set the thigh pad snug and grip the bar wider than your shoulders.', 'Pull your elbows down towards your back pockets until the bar reaches your upper chest.', 'Let the bar rise slowly until your arms are straight.'], bad: ['Leaning far back or swinging, which loads your lower back.', 'Stopping short of the upper chest.', 'Pulling mostly with your hands and arms.'] },
'glute-drive': { name: 'Glute drive', main: ['glutes'], help: ['hamstrings', 'quads'], view: [62, 10], at: [0, 0.55, 0.05], dist: 4.2,
  pose: k => bridge(0.5, -0.36, mix(-52, -90, k), [0.17, 0.112, 0.4], p => both([0.33, p[1] + 0.06, p[2] - 0.02], [0.6, -0.5, -0.8], [0, 0.3, 1])),
  build: K => { K.box(0.6, 0.16, 0.3, 0, 0.32, -0.42, 'pad'); K.box(0.4, 0.24, 0.1, 0, 0.12, -0.42, 'steel'); K.box(0.75, 0.04, 0.42, 0, 0.02, 0.46, 'dark'); for (const x of [-0.42, 0.42]) K.box(0.05, 0.05, 1.05, x, 0.025, 0.05, 'steel');
    const r = K.rod(0.055, 'pad'), arms = [-0.42, 0.42].map(() => K.rod(0.02)); K.each(() => { const c = K.V3(0, 0.02, 0.15).applyMatrix4(K.J.pelvis.matrixWorld); K.span(r, c.clone().setX(-0.27), c.clone().setX(0.27)); arms.forEach((o, i) => { const x = i ? 0.42 : -0.42; K.span(o, K.V3(x, 0.1, -0.5), K.V3(x, c.y, c.z)); }); }); const cross = K.rod(0.018); K.each(() => { const c = K.V3(0, 0.02, 0.15).applyMatrix4(K.J.pelvis.matrixWorld); K.span(cross, c.clone().setX(-0.42), c.clone().setX(0.42)); }); },
  tips: ['Place your feet so your shins are vertical at the top, toes slightly out.', 'Drive through your heels and push your hips up until your body is flat.', 'Tuck your tailbone and squeeze your glutes for one second at the top.'], bad: ['Arching your lower back to get higher.', 'Feet too far forward, which turns it into a hamstring exercise.', 'Letting your knees fall inwards.'] },
'hip-thrust': { name: 'Barbell hip thrust', main: ['glutes'], help: ['hamstrings', 'quads'], view: [62, 10], at: [0, 0.55, 0.05], dist: 4.2,
  pose: k => bridge(0.5, -0.36, mix(-52, -90, k), [0.17, 0.072, 0.4], p => both([0.31, p[1] + mix(0.13, 0.17, k), p[2] + mix(0.09, 0, k)], [0.8, -0.4, -0.6], WIDE)),
  build: K => { K.box(0.95, 0.09, 0.3, 0, 0.345, -0.44, 'pad'); for (const x of [-0.35, 0.35]) K.box(0.06, 0.3, 0.24, x, 0.15, -0.44, 'steel'); K.mat(); K.bar(0.85, 0.014, 0.21, 0.72); const r = K.rod(0.045, 'pad'); K.each(() => { const c = K.mid(); K.span(r, c.clone().setX(-0.2), c.clone().setX(0.2)); }); },
  tips: ['Rest your upper back on the bench and the padded bar on your hips.', 'Drive through your heels until your hips are level with your shoulders.', 'Keep your chin tucked and squeeze your glutes for one second at the top.'], bad: ['Arching your lower back at the top.', 'Feet too far forward or too close.', 'Dropping down fast instead of lowering with control.'] },
'cable-reverse-fly': { name: 'Cable reverse fly', main: ['reardelts'], help: ['upperback'], view: [-150, 14], at: [0, 1.05, 0.25], dist: 5,
  pose: k => { const a = mix(-12, 78, k), f = (x, y) => ({ h: [x * (0.215 + sin(a) * 0.55), y, 0.03 + cos(a) * 0.55], e: [x * 0.7, -0.5, -0.5], ax: NEUTRAL }); return S({ ch: [mix(3, -3, k), 0, 0], hL: f(1, 1.38), hR: f(-1, 1.33) }); },
  build: K => { const l = K.tower([-0.6, 1.38, 0.95], 180), r = K.tower([0.6, 1.38, 0.95], 180); K.cable(l, () => K.grip('L')); K.cable(r, () => K.grip('R')); K.handle('L'); K.handle('R'); },
  tips: ['Set both cables at shoulder height and cross them: left hand takes the right cable.', 'Open your arms out and back, leading with the back of your hands.', 'Keep your shoulders down and return slowly.'], bad: [shrugLess, 'Bending the elbows and rowing the weight.', swing] },
'seated-ohp': { name: 'Seated DB overhead press', main: ['delts'], help: ['triceps'], view: [28, 8], at: [0, 1, 0.1], dist: 4.7,
  pose: k => { const o = { r: [-7, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], cl: mix(3, 16, k), ...both([mix(0.36, 0.17, k * k), mix(1.12, 1.625, k), mix(0.06, 0.01, k)], [1, -0.6, 0.35], WIDE) }; return seated(0.57, o); },
  build: K => { K.bench(0.47, 0, 9); K.dumbbell('L'); K.dumbbell('R'); },
  tips: ['Sit with your back flat on the pad and your feet planted.', 'Start with the dumbbells at ear level, elbows slightly in front of you.', 'Press up until your arms are straight, then lower for two seconds.'], bad: ['Leaning back and turning it into a chest press.', 'Stopping halfway down.', 'Letting your ribs flare up.'] },
'rope-pushdown': { name: 'Rope triceps pushdown', main: ['triceps'], help: [], view: [122, 8], at: [0, 1.1, 0.3], dist: 4.9,
  pose: k => { const up = mix(28, -76, k), h = curl([0.235, 1.12, 0.05], up, 0.36, mix(-0.12, 0, k)); return S({ r: [7, 0, 0], ...both(h, [0.15, -0.1, -1], hammer(up)) }); },
  build: K => K.rope(K.tower([0, 1.95, 0.72]), 0.24),
  tips: ['Pin your elbows to your sides and lean slightly forward.', 'Push the rope down until your arms are straight, and split it at the bottom.', 'Take two seconds on the way back up.'], bad: ['Letting your elbows drift forward.', 'Leaning your body weight onto the rope.', 'Cutting the bottom short.'] },
'overhead-triceps': { name: 'Overhead cable triceps extension', main: ['triceps'], help: [], view: [118, 8], at: [0, 1.1, -0.1], dist: 5.2, times: [1.2, 0.5, 2.1, 0.35],
  pose: k => { const up = mix(206, 96, k); return S({ p: [0, 0.905, 0.02], r: [14, 0, 0], sp: [3, 0, 0], ch: [3, 0, 0], nk: [-4, 0, 0], hd: [-6, 0, 0], cl: mix(20, 26, k), ...both(curl([0.18, 1.7, 0.05], up, mix(0.33, 0.4, k), mix(-0.08, -0.05, k)), [0.45, 0.3, 1], hammer(up), 1),
    fL: { a: [0.12, 0.072, 0.27], r: [0, 5, 0], k: [0.1, 0, 1] }, fR: { a: [-0.13, 0.1, -0.27], r: [16, -8, 0], k: [-0.1, 0, 1] } }); },
  build: K => K.rope(K.tower([0, 0.2, -1.05], 0), 0.22),
  tips: ['Face away from a low cable, one foot in front, holding the rope behind your head.', 'Keep your elbows up beside your head and still.', 'Straighten your arms overhead, then lower slowly until you feel a stretch.'], bad: ['Letting your elbows flare out wide or drop.', 'Arching your lower back.', 'Using your shoulders to throw the weight up.'] },
'woodchop-high-low': { name: 'Cable woodchop, high to low', main: ['obliques'], help: ['abs', 'delts'], view: [20, 6], at: [-0.2, 1, 0.05], dist: 4.7, times: [1.2, 0.35, 2.2, 0.4], pose: woodchop(false), build: chopGear(1.93),
  reps: 'Reps are per side: do all reps on one side, then turn around and do the other.',
  tips: ['Set the pulley high and stand side-on, feet a bit wider than your shoulders.', 'Keep your arms long. They hold the handle; your trunk does the turning.', 'Turn from your ribs and let your back heel pivot as you chop down across your body.'], bad: ['Pulling with your arms instead of turning.', 'Rounding your lower back at the bottom.', 'Letting the weight yank you back.'] },
'woodchop-low-high': { name: 'Cable woodchop, low to high', main: ['obliques'], help: ['abs', 'delts'], view: [20, 6], at: [-0.2, 1, 0.05], dist: 4.7, times: [1.2, 0.35, 2.2, 0.4], pose: woodchop(true), build: chopGear(0.13),
  reps: 'Reps are per side: do all reps on one side, then turn around and do the other.',
  tips: ['Set the pulley at the bottom and stand side-on, knees soft.', 'Keep your arms long and drive the handle up across your body.', 'Turn from your hips and trunk, and pivot your back foot.'], bad: ['Lifting with your arms instead of turning.', 'Leaning back at the top.', 'Letting the weight drop on the way down.'] },
'lateral-raise-seated': { name: 'Seated DB lateral raise', main: ['sidedelts'], help: ['traps'], view: [22, 8], at: [0, 0.85, 0.1], dist: 4.4, times: [1, 0.3, 2, 0.35],
  pose: k => { const l = lateral(mix(12, 84, k), -0.365, mix(0.05, 0.12, k)); return seated(0.57, { r: [4, 0, 0], ...both(l.h, l.e, l.ax) }); }, build: K => { K.box(0.32, 0.07, 1.0, 0, 0.435, -0.12, 'pad'); for (const z of [-0.5, 0.25]) K.box(0.36, 0.4, 0.05, 0, 0.2, z, 'steel'); K.dumbbell('L', 0.045); K.dumbbell('R', 0.045); },
  tips: ['Sit tall with a slight lean forward and a soft bend in your elbows.', 'Raise the dumbbells out to the sides, leading with your elbows.', 'Stop at shoulder height and lower for two seconds.'], bad: [swing, shrugLess, 'Raising above shoulder height.'] },
'lateral-raise-db': { name: 'Standing DB lateral raise', main: ['sidedelts'], help: ['traps'], view: [22, 8], at: [0, 1, 0.05], dist: 4.7, times: [1, 0.3, 2, 0.35],
  pose: k => { const l = lateral(mix(10, 84, k), 0, mix(0.08, 0.14, k)); return S({ r: [5, 0, 0], ...both(l.h, l.e, l.ax) }); }, build: K => { K.dumbbell('L', 0.045); K.dumbbell('R', 0.045); },
  tips: ['Stand with a slight lean forward and a soft bend in your elbows.', 'Raise the dumbbells out to the sides, leading with your elbows.', 'Stop at shoulder height and lower for two seconds.'], bad: [swing, shrugLess, 'Raising above shoulder height.'] },
'lateral-raise-cable': { name: 'Cable lateral raise', main: ['sidedelts'], help: ['traps'], side: 1, view: [22, 8], at: [-0.1, 1, 0.1], dist: 4.9, times: [1, 0.3, 2, 0.35], reps: PER_ARM,
  pose: k => S({ hL: lateral(mix(-4, 84, k), 0, mix(0.2, 0.14, k)), hR: { h: [-0.81, 1.15, 0.3], e: [-0.3, -1, -0.3], ax: NEUTRAL } }), build: K => { const p = K.tower([-0.78, 0.13, 0.3], 90); K.cable(p, () => K.grip('L')); K.handle('L'); },
  tips: ['Stand side-on to a low pulley and hold it with your far hand.', 'Raise your arm out to the side, leading with your elbow.', 'Stop at shoulder height and lower for two seconds.'], bad: ['Leaning away to cheat the weight up.', shrugLess, 'Letting the cable pull your arm back fast.'] },
'side-plank': { name: 'Side plank', main: ['obliques'], help: ['glutemed', 'abs'], hold: 1, view: [12, 10], at: [0, 0.4, 0], dist: 4.4, times: [1.4, 3, 1.4, 0.5], reps: 'Hold for the time on one side, starting with your left, then switch.',
  pose: k => { const M0 = [0.47, 0.53], p = [0.045, mix(0.25, 0.385, k)], a = -Math.atan2(M0[0] - p[0], M0[1] - p[1]) * 180 / Math.PI;
    return { p: [p[0], p[1], 0], r: [0, 0, a], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], hd: [0, 0, 0], cl: 0, hL: { h: [0.54, 0.055, 0.33], e: [0.1, -1, -0.2], ax: NEUTRAL }, hR: { h: [p[0] + 0.07, p[1] + 0.19, 0.06], e: [0.5, 1, -0.3], ax: [1, 0, 0] },
      fL: { a: [-0.80, 0.09, 0], r: [0, 0, -78], k: [0, 0, 1] }, fR: { a: [-0.80, 0.185, 0.02], r: [0, 0, -78], k: [0, 0, 1] } }; }, build: K => { const m = K.mat(); m.rotation.y = Math.PI / 2; },
  tips: ['Put your elbow directly under your shoulder and stack your feet.', 'Lift your hips until your body is one straight line.', 'Keep your ribs down and breathe. Raise the top leg if it gets easy.'], bad: ['Letting your hips sag.', 'Rolling your chest towards the floor.', 'Holding your breath.'] },
'leg-curl': { name: 'Seated leg curl', main: ['hamstrings'], help: ['calves'], view: [78, -3], at: [0, 0.75, 0.25], dist: 4.4,
  pose: k => { const f = mix(8, 98, k); return seated(0.75, { r: [-12, 0, 0], ...both([0.27, 0.74, 0.06], [0.4, 0.2, -1], [0, -0.3, -1]), ...feet([0.12, 0.735 - 0.447 * sin(f), 0.425 + 0.447 * cos(f)], [f - 90, 4, 0], [0, 1, 0.6]) }); },
  build: K => { K.box(0.42, 0.08, 0.46, 0, 0.615, 0.1, 'pad'); const b = K.box(0.4, 0.62, 0.08, 0, 0.95, -0.24, 'pad', -12); K.box(0.12, 0.56, 0.3, 0, 0.29, 0.02, 'steel'); K.box(0.5, 0.04, 0.9, 0, 0.02, 0.05, 'steel'); K.rod(0.04, 'pad', [-0.23, 0.86, 0.3], [0.23, 0.86, 0.3]); for (const x of [-0.27, 0.27]) K.rod(0.012, 'steel', [x, 0.62, 0.06], [x, 0.8, 0.06]);
    const r = K.rod(0.045, 'pad'), l = K.rod(0.02); K.each(() => { const a = K.J.footL.getWorldPosition(K.V3()), n = K.J.shinL.getWorldPosition(K.V3()), d = n.clone().sub(a).normalize(), o = K.V3(0, d.z, -d.y).multiplyScalar(0.09), c = a.clone().addScaledVector(d, 0.05).add(o); K.span(r, c.clone().setX(-0.22), c.clone().setX(0.25)); K.span(l, c.clone().setX(0.27), K.V3(0.27, 0.735, 0.425)); }); },
  tips: ['Line your knees up with the machine hinge and set the thigh pad snug.', 'Curl your heels down and under you as far as you can.', 'Take two seconds on the way back up.'], bad: ['Lifting your hips off the seat.', 'Letting the weight snap your legs straight.', 'Pushing through a thigh cramp. Stop the set instead.'] },
'glute-kickback': { name: 'Cable glute kickback', main: ['glutes'], help: ['hamstrings', 'lowback'], side: 1, view: [132, 8], at: [0, 0.98, 0.15], dist: 4.7, times: [1, 0.9, 1.7, 0.35], reps: PER_LEG,
  pose: k => { const a = mix(-14, 34, k), len = mix(0.825, 0.862, k); return S({ p: [-0.05, 0.929, 0], r: [mix(17, 24, k), 0, 2], sp: [mix(6, 1, k), 0, -1], ch: [mix(3, 0, k), 0, -1], nk: [-6, 0, 0], hd: [-9, 0, 0], ...both([0.19, 1.14, 0.68], [0.7, -1, -0.2], WIDE),
    fR: { a: [-0.1, 0.072, -0.01], r: [0, -4, 0], k: [-0.1, 0, 1] }, fL: { a: [0.08, 0.925 - cos(a) * len, -sin(a) * len], r: [mix(-8, 34, k), 4, 0], k: [0.05, sin(a) * 0.5, 1] } }); },
  build: K => { const p = K.tower([0, 0.13, 0.9]), s = K.strap('L'); K.cable(p, () => s(K.vec(p))); K.rod(0.014, 'steel', [-0.28, 1.14, 0.68], [0.28, 1.14, 0.68]); for (const x of [-0.17, 0.17]) K.box(0.025, 0.025, 0.42, x, 1.14, 0.89, 'steel'); },
  tips: ['Ankle strap on, pulley at the bottom, and hold the machine for balance.', 'Lean slightly forward with a flat back and brace your stomach.', 'Drive your heel back and a little up, and squeeze your glute for one second.'], bad: ['Swinging the leg.', 'Arching your lower back to get higher.', 'Turning your hip out to the side.'] },
'ez-curl': { name: 'EZ-bar curl', main: ['biceps'], help: ['forearms'], view: [40, 8], at: [0, 1, 0.1], dist: 4.6,
  pose: k => { const up = mix(-78, 52, k), h = curl([0.235, 1.12, 0.03], up, 0.36, -0.05); return S({ ...both(h, [0.1, -0.2, -1], [-1, 0, 0]) }); }, build: K => K.bar(0.55, 0.013, 0.13),
  tips: ['Stand tall with your elbows pinned to your sides.', 'Curl the bar up without moving your upper arms.', 'Lower for two seconds until your arms are straight.'], bad: [swing, 'Letting your elbows drift forward.', 'Pushing through forearm pain. Use the hammer curl instead.'] },
'hammer-curl': { name: 'DB hammer curl', main: ['biceps', 'forearms'], help: [], view: [40, 8], at: [0, 1, 0.1], dist: 4.6,
  pose: k => { const up = mix(-80, 55, k); return S({ ...both(curl([0.245, 1.12, 0.03], up), [0.1, -0.2, -1], hammer(up)) }); }, build: K => { K.dumbbell('L'); K.dumbbell('R'); },
  tips: ['Hold the dumbbells with your palms facing each other.', 'Keep your elbows at your sides and curl up.', 'Lower for two seconds until your arms are straight.'], bad: [swing, 'Turning your wrists on the way up.', 'Continuing if you feel sharp pain on the inside of your forearm.'] },
'cable-crunch': { name: 'Cable crunch', main: ['abs'], help: ['obliques'], view: [58, 8], at: [0, 0.8, 0.25], dist: 4.6,
  pose: k => ({ p: [0, 0.475, mix(-0.02, -0.06, k)], r: [mix(12, 26, k), 0, 0], sp: [mix(2, 34, k), 0, 0], ch: [mix(2, 34, k), 0, 0], nk: [mix(4, 14, k), 0, 0], hd: [mix(4, 10, k), 0, 0], cl: 12, ...both([0.11, 1.62, 0.17], [0.35, -0.5, 1], [0, -0.7, -0.7], 1), ...feet([0.13, 0.085, -0.42], [82, 0, 0], [0, -0.4, 1]) }),
  build: K => { K.mat(); K.rope(K.tower([0, 1.95, 0.72]), 0.2); },
  tips: ['Kneel under a high pulley and hold the rope beside your head.', 'Curl your ribs towards your hips by rounding your back.', 'Keep your hips still and come up slowly.'], bad: ['Sitting back with your hips instead of crunching.', 'Pulling with your arms.', 'Using so much weight that you cannot round your back.'] },
'calf-raise': { name: 'Single-leg DB calf raise', main: ['calves'], help: [], side: 1, view: [150, 6], at: [0, 0.9, 0.05], dist: 4.5, times: [1, 1, 1.8, 0.5], reps: PER_LEG,
  pose: k => { const t = mix(-16, 36, k), y = 0.055 + 0.12 * sin(t) + 0.062 * cos(t), z = 0.13 - 0.12 * cos(t) + 0.062 * sin(t); return S({ p: [-0.055, y + 0.866, 0.045], hL: { h: [0.27, y + 0.79, 0.05], e: [0.2, 0, -1], ax: HANG }, hR: { h: [-0.36, 1.2, 0.42], e: [-0.4, -1, -0.2], ax: [-1, 0, 0] },
    fL: { a: [0.07, y, z], r: [t, 4, 0], k: [0.05, 0, 1] }, fR: { a: [-0.13, y + 0.32, -0.3], r: [58, 0, 0], k: [-0.05, 0, 1] } }); },
  build: K => { K.box(0.4, 0.045, 0.24, 0.07, 0.0225, 0.2, 'dark'); K.dumbbell('L'); K.rod(0.014, 'steel', [-0.62, 1.2, 0.42], [0.2, 1.2, 0.42]); for (const x of [-0.62, 0.2]) K.box(0.05, 1.5, 0.05, x, 0.75, 0.46, 'steel'); },
  tips: ['Ball of your foot on a plate, dumbbell in the same-side hand, other hand on the rack.', 'Lower your heel for a full stretch.', 'Push up as high as you can and squeeze for one second.'], bad: ['Bouncing out of the bottom.', 'Bending your knee to help.', 'Cutting the stretch short.'] },
'pallof': { name: 'Pallof press', main: ['obliques', 'abs'], help: [], view: [-35, 10], at: [0.15, 1, 0.1], dist: 4.8, times: [1.1, 1.8, 1.3, 0.4], reps: 'Reps are per side. Do all reps facing one way, then turn around.',
  pose: k => { const z = mix(0.21, 0.57, k), h = x => [x, 1.24, z]; return S({ p: [0, 0.89, -0.01], r: [4, 0, 0], ...feet([0.2, 0.072, 0], [0, 10, 0], [0.25, 0, 1]), hL: { h: h(0.028), e: [0.8, -0.7, -0.2], ax: NEUTRAL }, hR: { h: h(-0.028), e: [-0.8, -0.7, -0.2], ax: NEUTRAL } }); },
  build: K => { K.handle('L'); K.handle('R'); K.cable(K.tower([1.05, 1.24, 0.25], -90), K.mid); },
  tips: ['Stand side-on with the cable at chest height and hold it at your chest.', 'Press straight out and hold for two seconds.', 'Do not let the cable twist you. That is the whole exercise.'], bad: ['Turning towards the machine.', 'Leaning away from the weight.', 'Rushing the hold.'] },
'dead-hang': { name: 'Dead hang', main: ['forearms'], help: ['lats'], hold: 1, view: [28, 2], at: [0, 1.2, 0], dist: 5.2, times: [2, 1, 2, 1],
  a: hang({ ...hangLegs(0.27, -0.05, 34) }), b: hang({ p: [0, 1.14, 0.012], cl: 13, ...hangLegs(0.285, -0.02, 34) }), build: pullBar,
  tips: ['Take a full grip a bit wider than your shoulders.', 'Hang with straight arms and your shoulders slightly engaged.', 'Breathe slowly and keep your body still.'], bad: ['Letting your shoulders sink all the way up to your ears.', 'Swinging.', 'Holding your breath.'] },
'hanging-knee-raise': { name: 'Hanging knee raise', main: ['abs'], help: ['hipflexors', 'forearms'], view: [55, 2], at: [0, 1.2, 0.05], dist: 5.2,
  a: hang({ ...hangLegs(0.27, -0.03, 30) }), b: hang({ p: [0, 1.13, -0.03], r: [-24, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], ...hangLegs(0.86, 0.36, 8) }), build: pullBar,
  tips: ['Hang still with your shoulders slightly engaged.', 'Lift your knees above hip height and curl your hips up at the end.', 'Lower slowly without swinging.'], bad: ['Swinging to get the knees up.', 'Only lifting your legs without curling your hips.', 'Dropping your legs fast.'] },
'hanging-leg-raise': { name: 'Hanging leg raise', main: ['abs'], help: ['hipflexors', 'forearms'], view: [55, 2], at: [0, 1.2, 0.1], dist: 5.3,
  pose: k => { const f = mix(2, 88, k), y = mix(1.125, 1.135, k), z = -0.04 * k; return hang({ p: [0, y, z], r: [-20 * k, 0, 0], sp: [8 * k, 0, 0], ch: [6 * k, 0, 0], ...feet([0.07, y - 0.86 * cos(f), z + 0.86 * sin(f)], [mix(30, -62, k), 4, 0], [0.05, sin(f), cos(f)]) }); }, build: pullBar,
  tips: ['Hang still with your legs almost straight.', 'Raise your legs to 90 degrees, curling your hips up at the end.', 'Lower slowly without swinging.'], bad: ['Using momentum.', 'Arching your lower back at the bottom.', 'Dropping your legs fast.'] },
'glute-bridge': { name: 'Glute bridge', main: ['glutes'], help: ['hamstrings'], view: [62, 6], at: [0, 0.3, 0], dist: 3.8, times: [1, 2, 1.4, 0.35],
  pose: k => { const t = mix(-90, -118, k), z = -0.42, y = 0.13, p = [0, y - 0.42 * cos(t), z - 0.42 * sin(t)]; return { p, r: [t, 0, 0], sp: [mix(0, 8, k), 0, 0], ch: [mix(0, 12, k), 0, 0], nk: [mix(0, 9, k), 0, 0], hd: [mix(0, 4, k), 0, 0], cl: 0, ...both([0.36, 0.05, 0.03], [0.6, -0.3, -0.4], WIDE), ...feet([0.13, 0.072, 0.38], [0, 6, 0], [0.12, 1, 0.3]) }; }, build: K => K.mat(),
  tips: ['Lie on your back with your heels close to your glutes.', 'Push through your heels and lift until your body is straight from knees to shoulders.', 'Squeeze your glutes for two seconds at the top.'], bad: ['Arching your lower back to get higher.', 'Pushing through your toes.', 'Letting your knees fall apart.'] },
'treadmill': { name: 'Incline treadmill walk', main: ['calves', 'glutes'], help: ['hamstrings', 'quads'], cycle: 1.15, view: [62, 8], at: [0, 1.05, 0.1], dist: 5,
  pose: t => { const slope = 0.14, f = (o, x) => { const [z, up, sw] = step(t + o, 0.11, 0.27), u = ((t + o) % 1 + 1) % 1, heel = u > 0.42 && u < 0.72 ? 34 * Math.sin((u - 0.42) / 0.3 * Math.PI) : u > 0.85 || u < 0.08 ? -14 * (u > 0.85 ? (u - 0.85) / 0.15 : 1 - u / 0.08) : 0;
      return { a: [x, 0.2 + 0.072 + z * slope + up + Math.max(0, heel) * 0.0022, z], r: [heel - 8, 0, 0], k: [0, 0.1, 1] }; }, w = Math.cos(t * 2 * Math.PI), bob = 0.012 * Math.cos(t * 4 * Math.PI + 0.6);
    const arm = (x, s) => ({ h: [x * 0.27, 1.27 + Math.abs(s) * 0.05 + (s > 0 ? 0.05 : 0), 0.13 + s * 0.24], e: [x * 0.3, -0.3, -1], ax: [0, -0.8, -0.6] });
    return S({ p: [0, 1.105 + bob, 0.02], r: [6, -5 * w, 0], ch: [0, 9 * w, 0], hL: arm(1, -w), hR: arm(-1, w), fL: f(0, 0.09), fR: f(0.5, -0.09) }); },
  build: K => { K.box(0.62, 0.09, 1.5, 0, 0.155, 0, 'dark', -8); K.box(0.46, 0.01, 1.48, 0, 0.203, 0, 'mat', -8); for (const x of [-0.36, 0.36]) { K.box(0.05, 1.1, 0.05, x, 0.72, 0.68, 'steel'); K.box(0.04, 0.04, 0.55, x, 1.12, 0.45, 'steel'); } K.box(0.76, 0.28, 0.05, 0, 1.36, 0.72, 'dark', -25); },
  reps: 'Walk for the time or distance in your plan.', tips: ['Walk tall with a slight lean from your ankles.', 'Push off through the ball of your foot and swing your arms.', 'Pick a pace where you breathe hard but could still speak.'], bad: ['Holding on to the rails, which takes away much of the work.', 'Bending forward at the waist.', 'Taking very long steps.'] },
'smith-incline-press': { name: 'Smith incline bench press', main: ['chest'], help: ['frontdelts', 'triceps'], view: [48, 14], at: [0, 0.8, 0], dist: 4.6,
  pose: k => incline(both([0.33, mix(0.95, 1.31, k), -0.19], [1, -0.75, 0.2], WIDE)), build: K => { K.bench(0.44, 0.1, 60, 0.85); smithRails(K); K.bar(0.8, 0.015, 0.2, 0.62); },
  tips: ['Set the bench to about 30 degrees and pull your shoulder blades back.', 'Lower the bar for two seconds until it touches your upper chest.', 'Press up until your arms are straight.'], bad: ['Stopping before the bar touches your chest.', 'Flaring your elbows straight out to the sides.', 'Lifting your hips off the bench.'] },
'incline-db-press': { name: 'Incline DB press', main: ['chest'], help: ['frontdelts', 'triceps'], view: [48, 14], at: [0, 0.75, 0], dist: 4.4,
  pose: k => incline(both([mix(0.37, 0.15, k), mix(0.95, 1.32, k), mix(-0.13, -0.2, k)], [1, -0.75, 0.2], WIDE)), build: K => { K.bench(0.44, 0.1, 60, 0.85); K.dumbbell('L', 0.06); K.dumbbell('R', 0.06); },
  tips: ['Set the bench to about 30 degrees and pull your shoulder blades back.', 'Lower the dumbbells for two seconds beside your upper chest.', 'Press up and slightly in until your arms are straight.'], bad: ['Bouncing at the bottom.', 'Flaring your elbows straight out to the sides.', 'Arching your lower back off the bench.'] },
'hip-abduction': { name: 'Cable hip abduction', main: ['glutemed'], help: ['glutes'], side: 1, view: [18, 6], at: [-0.1, 0.95, 0.05], dist: 4.8, times: [1, 0.6, 1.8, 0.35], reps: PER_LEG,
  pose: k => { const a = mix(-4, 32, k); return S({ p: [-0.09, 0.94, 0], r: [2, 0, 0], sp: [0, 0, 1], hL: { h: [0.2, 1.05, 0.08], e: [1, 0.1, -0.5], ax: [0, 0, 1] }, hR: { h: [-0.83, 1.18, 0.22], e: [-0.2, -1, -0.2], ax: NEUTRAL }, fR: { a: [-0.16, 0.072, 0], r: [0, -4, 0], k: [-0.1, 0, 1] }, fL: { a: [0.02 + 0.86 * sin(a), 0.945 - 0.86 * cos(a), 0.1], r: [-4, 2, a], k: [0, 0, 1] } }); },
  build: K => { const p = K.tower([-0.8, 0.13, 0.22], 90), s = K.strap('L'); K.cable(p, () => s(K.vec(p))); },
  tips: ['Stand side-on to a low pulley with the strap on your outside ankle.', 'Hold the frame and keep your toes pointing forward.', 'Sweep your leg out to the side and lower it slowly.'], bad: ['Leaning your body away to lift higher.', 'Turning your toes out.', 'Swinging the leg.'] },
'russian-twist': { name: 'Russian twist', main: ['obliques'], help: ['abs', 'hipflexors'], cycle: 3.8, view: [34, 16], at: [0, 0.42, 0.05], dist: 3.7, reps: 'Alternate sides. Each side counts as one rep, so 24 total is 12 per side.',
  pose: t => { // w: 1 = his left, -1 = his right, with a short stop at each side; the plate travels in an arc over the thighs
    const u = (t + 0.33) % 1, go = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, w = u < 0.5 ? 1 - 2 * go((u - 0.08) / 0.42) : -1 + 2 * go((u - 0.58) / 0.42);
    const up = cos(90 * w), y = 72 * w, at = [0.33 * sin(90 * w), 0.27 + 0.33 * Math.pow(up, 0.6), mix(-0.2, 0.17, up)], turn = (x, h, z) => [x * cos(y) + z * sin(y), h, z * cos(y) - x * sin(y)];
    const fist = m => { const d = turn(0.122 * m, 0, 0); return { h: [at[0] + d[0], at[1], at[2] + d[2]], e: turn(0.6 * m, -0.8, -0.3), ax: [0, -1, 0] }; };
    return { p: [0, 0.115, -0.05], r: [-42, 0, 0], sp: [5, 18 * w, 0], ch: [6, 32 * w, 0], nk: [9, -6 * w, 0], hd: [9, -6 * w, 0], cl: 0, cf: 8, hL: fist(1), hR: fist(-1), ...feet([0.07, 0.33, 0.62], [-28, 0, 0], [0.05, 1, 0.2]) }; },
  build: K => { K.mat(); const T = window.THREE, g = new T.Group(); for (const [r, h, m] of [[0.115, 0.028, 'dark'], [0.04, 0.036, 'steel']]) { const d = new T.Mesh(new T.CylinderGeometry(r, r, h, 40), K.mats[m]); d.rotation.x = Math.PI / 2; d.castShadow = true; g.add(d); } K.add(g);
    K.each(() => { const x = K.grip('L').sub(K.grip('R')).normalize(), z = x.clone().cross(K.V3(0, 1, 0)).normalize(); g.position.copy(K.mid()); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, z.clone().cross(x), z)); }); },
  tips: ['Lean back until your stomach works, with your chest up and feet off the floor.', 'Turn your shoulders, not only your arms.', 'Bring the weight beside each hip, stop for a moment, then switch.'], bad: ['Rounding your lower back.', 'Only waving the plate from side to side.', 'Rushing.'] },
'split-squat': { name: 'Bulgarian split squat', main: ['quads', 'glutes'], help: ['hamstrings'], side: 1, view: [48, 8], at: [0, 0.9, -0.1], dist: 4.8, times: [1.2, 0.35, 2, 0.3], reps: PER_LEG,
  pose: k => { const y = mix(0.55, 0.88, k), z = mix(-0.16, -0.05, k); return S({ p: [0.02, y, z], r: [mix(20, 9, k), 0, 0], sp: [2, 0, 0], ch: [-2, 0, 0], nk: [-4, 0, 0], hd: [-6, 0, 0], hL: { h: [0.3, y - 0.11, z + mix(0.2, 0.12, k)], e: [0.2, 0, -1], ax: HANG }, hR: { h: [-0.5, 1.12, 0.22], e: [-0.5, -1, -0.3], ax: NEUTRAL },
    fL: { a: [0.12, 0.072, 0.17], r: [0, 6, 0], k: [0.15, 0.1, 1] }, fR: { a: [-0.1, 0.5, -0.68], r: [mix(98, 80, k), 0, 0], k: [-0.05, -1, 0.7] } }); },
  build: K => { K.box(0.9, 0.08, 0.28, 0, 0.4, -0.74, 'pad'); for (const x of [-0.35, 0.35]) K.box(0.05, 0.36, 0.24, x, 0.18, -0.74, 'steel'); K.dumbbell('L'); K.box(0.05, 2, 0.05, -0.53, 1, 0.22, 'steel'); K.box(0.3, 0.035, 0.4, -0.53, 0.018, 0.22, 'steel'); },
  tips: ['Back foot on the bench, and hold a post for balance.', 'Lower straight down until your front thigh is about level.', 'Push up through your whole front foot.'], bad: ['Front foot too close, so your heel lifts.', 'Pushing off with your back leg.', 'Letting your front knee fall inwards.'] },
'hollow-hold': { name: 'Hollow hold', main: ['abs'], help: ['hipflexors'], hold: 1, view: [62, 26], at: [0, 0.35, 0], dist: 4.6, times: [1.6, 3, 1.6, 0.4],
  pose: k => ({ p: [0, 0.115, 0.05], r: [-94, 0, 0], sp: [mix(4, 16, k), 0, 0], ch: [mix(2, 22, k), 0, 0], nk: [mix(0, 12, k), 0, 0], hd: [mix(0, 8, k), 0, 0], cl: 20, ...both([0.13, 1.99, 0.1], [0.8, 0, 0.6], [0, 0, 1], 1), ...feet([0.06, mix(0.12, 0.33, k), mix(0.92, 0.89, k)], [mix(-55, -40, k), 0, 0], [0, 1, 0.1]) }), build: K => K.mat(),
  tips: ['Press your lower back flat into the floor.', 'Lift your shoulders and legs just off the floor, arms by your ears.', 'Hold and breathe in small breaths. Bend your knees if your back lifts.'], bad: ['Letting your lower back arch off the floor.', 'Pulling your chin to your chest.', 'Holding your breath.'] },
'cable-fly': { name: 'Cable fly', main: ['chest'], help: ['frontdelts'], view: [25, 12], at: [0, 1.05, 0.1], dist: 5.2,
  pose: k => { const a = mix(82, -6, k), r = mix(0.54, 0.56, k); return S({ p: [0, 0.915, 0.02], r: [8, 0, 0], ...both([0.215 + sin(a) * r, 1.28, 0.09 + cos(a) * r], [0.7, -0.45, -0.7], NEUTRAL), fL: { a: [0.12, 0.072, 0.2], r: [0, 4, 0], k: [0.1, 0, 1] }, fR: { a: [-0.13, 0.085, -0.22], r: [12, -10, 0], k: [-0.1, 0, 1] } }); },
  build: K => { const l = K.tower([1.05, 1.4, -0.28], -90), r = K.tower([-1.05, 1.4, -0.28], 90); K.cable(l, () => K.grip('L')); K.cable(r, () => K.grip('R')); K.handle('L'); K.handle('R'); },
  tips: ['Set the cables at shoulder height and take one step forward.', 'Keep a small bend in your elbows and hug your hands together.', 'Squeeze your chest for one second, then open slowly.'], bad: ['Bending your elbows and turning it into a press.', 'Letting the cables pull your shoulders back hard.', 'Leaning into it with your body.'] },
'back-extension': { name: '45-degree back extension', main: ['glutes'], help: ['hamstrings', 'lowback'], view: [118, 12], at: [0, 0.8, 0.1], dist: 4.6, times: [1.2, 0.8, 1.9, 0.35],
  pose: k => { const t = mix(112, 46, k); return { p: [0, 0.83, 0.06], r: [t, 0, 0], sp: [mix(10, 2, k), 0, 0], ch: [mix(12, 5, k), 0, 0], nk: [0, 0, 0], hd: [-4, 0, 0], cl: 0, hL: { c: 1, h: [-0.1, 1.335, 0.215], e: [0.5, -1, 0.25], ax: [-0.4, -0.9, 0] }, hR: { c: 1, h: [0.1, 1.25, 0.215], e: [-0.5, -1, 0.25], ax: [0.4, -0.9, 0] }, ...feet([0.13, 0.225, -0.55], [45, 18, 0], [0.2, -0.6, 1]) }; },
  build: K => { K.box(0.44, 0.34, 0.1, 0, 0.655, 0.075, 'pad', 45); K.box(0.07, 0.07, 1.0, 0, 0.32, -0.2, 'steel', -45); K.box(0.5, 0.03, 0.3, 0, 0.165, -0.5, 'dark', 45); K.rod(0.04, 'pad', [-0.24, 0.36, -0.53], [0.24, 0.36, -0.53]); K.box(0.07, 0.62, 0.07, 0, 0.31, 0.1, 'steel'); K.box(0.6, 0.04, 0.07, 0, 0.02, 0.1, 'steel'); K.box(0.6, 0.04, 0.07, 0, 0.02, -0.55, 'steel'); K.box(0.07, 0.04, 0.7, 0, 0.02, -0.22, 'steel'); },
  tips: ['Set the pad just below your hip bones, toes slightly out.', 'Keep your upper back slightly rounded and squeeze your glutes to come up.', 'Stop when your body is a straight line.'], bad: ['Arching your lower back at the top.', 'Setting the pad too high, so you cannot bend at the hips.', 'Swinging up fast.'] },
'seated-row': { name: 'Seated cable row', main: ['upperback', 'lats'], help: ['biceps', 'reardelts'], view: [118, 14], at: [0, 0.75, 0.35], dist: 4.7,
  a: { p: [0, 0.42, 0], r: [16, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], nk: [-8, 0, 0], hd: [-10, 0, 0], cl: 0, ...both([0.05, 0.8, 0.79], [0.4, -1, 0], NEUTRAL), ...feet([0.13, 0.31, 0.74], [-20, 6, 0], [0.15, 1, 0.1]) },
  b: { p: [0, 0.42, 0], r: [-4, 0, 0], sp: [0, 0, 0], ch: [-5, 0, 0], nk: [2, 0, 0], hd: [2, 0, 0], cl: -3, ...both([0.07, 0.63, 0.27], [0.3, -0.35, -1], NEUTRAL), ...feet([0.13, 0.31, 0.74], [-20, 6, 0], [0.15, 1, 0.1]) },
  build: K => { seatRow(K); K.handle('L'); K.handle('R'); const p = K.tower([0, 0.62, 1.25]), l = K.rod(0.01, 'dark'), r = K.rod(0.01, 'dark'), c = K.rod(0.004, 'cable'); K.each(() => { const kn = K.mid().add(K.V3(0, 0, 0.12)); K.span(l, K.grip('L'), kn); K.span(r, K.grip('R'), kn); K.span(c, kn, K.vec(p)); }); },
  tips: ['Sit tall with your chest up and knees slightly bent.', 'Pull the handle to your belly, driving your elbows back.', 'Squeeze your shoulder blades for one second, then reach forward slowly.'], bad: ['Rocking your body back and forth.', 'Rounding your back when you reach.', shrugLess] },
'single-arm-row': { name: 'Single-arm cable row', main: ['lats'], help: ['upperback', 'biceps'], side: 1, view: [140, 14], at: [0, 0.75, 0.35], dist: 4.7, reps: PER_ARM,
  a: { p: [0, 0.42, 0], r: [10, -4, 0], sp: [4, -6, 0], ch: [4, -10, 0], nk: [-6, 6, 0], hd: [-6, 8, 0], cl: 0, hL: { h: [0.1, 0.83, 0.74], e: [0.4, -1, 0], ax: NEUTRAL }, hR: { h: [-0.17, 0.625, 0.3], e: [-1, -0.1, -0.7], ax: WIDE }, ...feet([0.13, 0.31, 0.74], [-20, 6, 0], [0.15, 1, 0.1]) },
  b: { p: [0, 0.42, 0], r: [-2, 3, 0], sp: [0, 5, 0], ch: [-3, 9, 0], nk: [2, -6, 0], hd: [2, -8, 0], cl: -2, hL: { h: [0.21, 0.61, 0.17], e: [0.15, -0.35, -1], ax: NEUTRAL }, hR: { h: [-0.17, 0.625, 0.3], e: [-1, -0.1, -0.7], ax: WIDE }, ...feet([0.13, 0.31, 0.74], [-20, 6, 0], [0.15, 1, 0.1]) },
  build: K => { seatRow(K); K.handle('L'); K.cable(K.tower([0, 0.62, 1.25]), () => K.grip('L')); },
  tips: ['Sit tall and reach forward to feel the stretch along your side.', 'Pull your elbow back towards your hip, not up.', 'Squeeze for one second, then return slowly.'], bad: ['Twisting your whole body to move the weight.', 'Curling with your arm instead of driving the elbow.', shrugLess] },
'thruster': { name: 'DB thruster', main: ['quads', 'delts'], help: ['glutes', 'triceps'], view: [38, 8], at: [0, 1.05, 0.05], dist: 5.1, times: [1.5, 0.25, 1.7, 0.2],
  pose: k => { const q = Math.min(1, k / 0.6), o = Math.max(0, (k - 0.5) / 0.5), y = mix(0.5, 0.935, q), z = mix(-0.2, 0, q), t = mix(26, 0, q), sh = [y + 0.452 * cos(t), z + 0.452 * sin(t)];
    return S({ p: [0, y, z], r: [t, 0, 0], sp: [mix(2, 0, q), 0, 0], ch: [mix(-3, 0, q), 0, 0], nk: [-t * 0.3, 0, 0], hd: [-t * 0.3, 0, 0], cl: mix(4, 16, o), ...both([mix(0.22, 0.2, o), mix(sh[0] + 0.07, 2.0, o), mix(sh[1] + 0.15, 0.02, o)], [mix(0.4, 1, o), -1, mix(0.7, 0.4, o)], [0.25, 0, 1]), ...feet([0.2, 0.072, 0], [0, 16, 0], [0.42, 0.1, 1]) }); }, build: K => { K.dumbbell('L'); K.dumbbell('R'); },
  tips: ['Hold the dumbbells on your shoulders and squat to full depth.', 'Drive up hard and use that speed to press overhead.', 'Finish with straight arms, then lower straight into the next squat.'], bad: ['Pressing before your legs have finished.', 'Letting your heels lift in the squat.', 'Leaning back at the top.'] },
'db-rdl': { name: 'DB Romanian deadlift', main: ['hamstrings', 'glutes'], help: ['lowback'], view: [116, 8], at: [0, 0.95, 0.05], dist: 4.7, times: [1.3, 0.5, 2.8, 0.3],
  pose: k => { const t = mix(66, 0, k), p = [0, mix(0.9, 0.935, k), mix(-0.19, 0, k)]; return S({ p, r: [t, 0, 0], ch: [mix(-3, 0, k), 0, 0], nk: [-t * 0.1, 0, 0], hd: [-t * 0.12, 0, 0], ...both([0.22, mix(0.51, 0.815, k), mix(0.17, 0.13, k)], [0.7, 0, -0.7], WIDE), ...feet([0.13, 0.072, 0], [0, 6, 0], [0.1, 0, 1]) }); }, build: K => { K.dumbbell('L', 0.06); K.dumbbell('R', 0.06); },
  tips: ['Soft knees, then push your hips back like closing a door behind you.', 'Slide the dumbbells down your thighs to just below your knees with a flat back.', 'Squeeze your glutes to stand up.'], bad: ['Rounding your back.', 'Squatting down instead of pushing your hips back.', 'Letting the dumbbells drift away from your legs.'] },
'burpee': { name: 'Burpee', main: ['quads', 'chest'], help: ['delts', 'triceps', 'abs'], cycle: 4.2, view: [58, 10], at: [0, 0.9, -0.1], dist: 5.4,
  pose: (t, K) => { const F = (y, z, r, x = 0.13) => feet([x, y, z], [r, 6, 0], [0.15, 0.1, 1]), H = (h, e = [0.8, 0, -0.6], ax = WIDE) => both(h, e, ax), st = S({ ...H([0.27, 0.8, 0.08], [0.2, 0, -1], HANG) });
    const down = { ...st, p: [0, 0.42, -0.16], r: [54, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], hd: [-10, 0, 0], ...H([0.23, 0.05, 0.42]), ...F(0.115, 0, 26, 0.17) };
    const plank = { ...st, p: [0, 0.385, -0.02], r: [73, 0, 0], hd: [-10, 0, 0], ...H([0.23, 0.05, 0.42]), ...F(0.135, -0.86, 66, 0.11) };
    const low = { ...plank, p: [0, 0.15, 0], r: [88, 0, 0], hd: [-14, 0, 0], ...F(0.12, -0.86, 70, 0.11) }, dip = { ...st, p: [0, 0.76, -0.1], r: [28, 0, 0], ...H([0.28, 0.72, -0.12], [0.2, 0, -1], HANG) };
    const air = { ...st, p: [0, 1.16, 0], cl: 16, ...H([0.24, 2.18, 0.05], [1, 0, 0.6], [0.2, 0, 1]), ...F(0.31, -0.02, 42) };
    const seq = [[0, st], [0.15, down], [0.28, plank], [0.4, low], [0.44, low], [0.55, plank], [0.67, down], [0.77, dip], [0.87, air], [0.95, dip], [1, st]]; let i = 0; while (i < seq.length - 2 && t >= seq[i + 1][0]) i++;
    const [t0, a] = seq[i], [t1, b] = seq[i + 1], u = (t - t0) / (t1 - t0), e = u * u * (3 - 2 * u), s = K.lerp(a, b, e);
    if ((a === down && b === plank) || (a === plank && b === down)) for (const f of ['fL', 'fR']) s[f].a[1] += 0.07 * Math.sin(u * Math.PI); return s; }, build: K => { K.mat(); },
  tips: ['Hands down under your shoulders, then jump or step your feet back.', 'Lower your chest to the floor and push back up.', 'Jump your feet to your hands, stand and jump with arms overhead.'], bad: ['Letting your hips sag in the plank.', 'Starting too fast and stopping halfway.', 'Landing with stiff legs.'] },
'pull-through': { name: 'Cable pull-through', main: ['glutes'], help: ['hamstrings', 'lowback'], view: [62, 8], at: [0, 0.95, -0.2], dist: 5, times: [1.1, 0.8, 1.9, 0.35],
  pose: k => { const t = mix(62, 0, k); return S({ p: [0, mix(0.88, 0.93, k), mix(-0.2, 0.02, k)], r: [t, 0, 0], nk: [-t * 0.1, 0, 0], hd: [-t * 0.12, 0, 0], ...both([0.05, mix(0.6, 0.83, k), mix(-0.12, 0.17, k)], [0.8, 0, -0.4], [0.3, 0, -1]), ...feet([0.28, 0.072, 0], [0, 14, 0], [0.25, 0, 1]) }); }, build: K => K.rope(K.tower([0, 0.2, -1.05], 0), 0.2),
  tips: ['Stand facing away from a low pulley with the rope between your legs.', 'Push your hips back and let your hands travel between your thighs.', 'Drive your hips forward and squeeze your glutes at the top.'], bad: ['Squatting instead of pushing your hips back.', 'Pulling with your arms.', 'Leaning back at the top.'] },
'side-bend': { name: 'Cable side bend', main: ['obliques'], help: [], view: [10, 6], at: [0.15, 1, 0], dist: 4.8, reps: 'Reps are per side. Finish one side, then turn around.',
  pose: k => { const l = mix(-15, 5, k); return S({ sp: [0, 0, l], ch: [0, 0, l], nk: [0, 0, l * 0.4], hL: { c: 1, h: [mix(0.41, 0.28, k), mix(0.86, 0.83, k), 0.03], e: [0.2, 0, -1], ax: HANG }, hR: { c: 1, h: [-0.12, 1.66, -0.02], e: [-1, 0.1, 0], ax: [0, -1, 0] } }); }, build: K => { K.handle('L'); K.cable(K.tower([0.95, 0.13, 0.03], -90), () => K.grip('L')); },
  tips: ['Stand side-on to a low pulley and hold it with the near hand.', 'Bend sideways towards the machine, then pull yourself upright.', 'Move only at your waist.'], bad: ['Leaning forward or backward.', 'Pulling with your arm.', 'Pushing your hips out to the side.'] },
'farmer-carry': { name: 'Farmer carry', main: ['forearms', 'traps'], help: ['abs', 'obliques'], cycle: 1.1, view: [32, 6], at: [0, 1, 0], dist: 4.8, reps: 'Walk for the distance or time in your plan.',
  pose: t => { const f = (o, x) => { const [z, up] = step(t + o, 0.1, 0.22), u = ((t + o) % 1 + 1) % 1, heel = u > 0.42 && u < 0.72 ? 30 * Math.sin((u - 0.42) / 0.3 * Math.PI) : 0; return { a: [x, 0.072 + up + heel * 0.0022, z], r: [heel, 0, 0], k: [0, 0.1, 1] }; }, w = Math.cos(t * 2 * Math.PI), b = 0.01 * Math.cos(t * 4 * Math.PI + 0.6);
    return S({ p: [0, 0.915 + b, 0], r: [1, -4 * w, 0], ch: [0, 4 * w, 0], ...both([0.3, 0.8 + b, 0.03], [0.2, 0, -1], HANG), fL: f(0, 0.1), fR: f(0.5, -0.1) }); }, build: K => { K.dumbbell('L', 0.065); K.dumbbell('R', 0.065); },
  tips: ['Stand tall with your shoulders back and a tight grip.', 'Take short, quick steps.', 'Keep your stomach braced and the weights still.'], bad: ['Leaning to one side.', shrugLess, 'Taking long, bouncing steps.'] }
};

// ---------- which demo an exercise in the log gets. The first rule that fits wins. ----------
const RULES = [
  [/pull-?\s?aparts?/, 'band-pull-apart'], [/face\s?-?pulls?/, 'face-pull'], [/(lat|cable) pull-?\s?downs?|^pull-?\s?downs?/, 'lat-pulldown'],
  [/glute drive/, 'glute-drive'], [/hip thrusts?/, 'hip-thrust'], [/pull-?\s?throughs?/, 'pull-through'],
  [/cable (reverse|rear delt) fl(y|ies|yes)|cable rear delt/, 'cable-reverse-fly'],
  [/^(seated )?(db|dumbbell) (overhead|shoulder) press$/, 'seated-ohp'], [/triceps? push-?\s?downs?|rope push-?\s?downs?/, 'rope-pushdown'], [/^(overhead (cable |rope )+|(cable |rope )+overhead )(triceps? )?extensions?$/, 'overhead-triceps'],
  [/cable side bends?/, 'side-bend'], [/cable lateral raises?/, 'lateral-raise-cable'], [/seated (db |dumbbell )?lateral raises?/, 'lateral-raise-seated'], [/^(standing )?(db |dumbbell )?lateral raises?$/, 'lateral-raise-db'],
  [/side planks?/, 'side-plank'], [/seated leg curls?|^leg curls?/, 'leg-curl'], [/cable (glute )?kick-?\s?backs?|^glute kick-?\s?backs?/, 'glute-kickback'],
  [/ez(-| )?(bar )?curls?/, 'ez-curl'], [/hammer curls?/, 'hammer-curl'], [/cable crunch(es)?/, 'cable-crunch'], [/single-?\s?leg (db |dumbbell )?(standing )?calf raises?/, 'calf-raise'],
  [/pallof/, 'pallof'], [/dead hangs?/, 'dead-hang'], [/hanging knee raises?/, 'hanging-knee-raise'], [/hanging leg raises?/, 'hanging-leg-raise'], [/^(db |dumbbell |banded )?glute bridges?$/, 'glute-bridge'],
  [/treadmill.*walk|incline walk/, 'treadmill'], [/smith incline/, 'smith-incline-press'], [/incline (db|dumbbell) (bench )?press/, 'incline-db-press'], [/cable (hip )?abductions?/, 'hip-abduction'], [/russian twists?/, 'russian-twist'],
  [/bulgarian/, 'split-squat'], [/hollow (body )?holds?/, 'hollow-hold'], [/^(standing )?cable (chest )?fl(y|ies|yes)$/, 'cable-fly'], [/back extensions?/, 'back-extension'],
  [/(single|one|1)-?\s?arm (seated )?cable rows?/, 'single-arm-row'], [/^(seated )?cable rows?$|seated rows?/, 'seated-row'], [/^(db|dumbbell) thrusters?$/, 'thruster'], [/(db|dumbbell) (romanian deadlift|rdl)s?/, 'db-rdl'], [/^burpees?$/, 'burpee'], [/farmer'?s? (carry|carries|walks?)/, 'farmer-carry']
];
window.demoFor = (name, note = '') => {
  const n = String(name || '').toLowerCase().replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/wood-?\s?chop/.test(n)) return /low\s*(-|to)+\s*(to\s*)?high/i.test(n + ' ' + note) ? 'woodchop-low-high' : 'woodchop-high-low';
  const r = RULES.find(([re]) => re.test(n)); return r ? r[1] : null;
};

// ---------- muscle outlines: metres on the resting body, left side only, mirrored to the right ----------
const DELT = [[0.175, 1.455], [0.24, 1.49], [0.31, 1.46], [0.35, 1.36], [0.33, 1.285], [0.292, 1.292], [0.25, 1.345], [0.205, 1.385]], SIDE = [[0.182, 1.475], [0.25, 1.495], [0.33, 1.43], [0.345, 1.345], [0.312, 1.305], [0.283, 1.345], [0.25, 1.395], [0.2, 1.43]];
const ARM = [[0.302, 1.344], [0.355, 1.312], [0.388, 1.245], [0.355, 1.2], [0.287, 1.244], [0.258, 1.302]], FORE = [[0.385, 1.235], [0.425, 1.228], [0.465, 1.185], [0.492, 1.128], [0.455, 1.1], [0.4, 1.12], [0.358, 1.18]];
window.MUSCLES = {
  abs: { front: [[[0.008, 1.252], [0.04, 1.256], [0.069, 1.243], [0.07, 1.212], [0.04, 1.207], [0.008, 1.207]], [[0.008, 1.197], [0.04, 1.197], [0.07, 1.2], [0.07, 1.158], [0.04, 1.152], [0.008, 1.152]], [[0.008, 1.142], [0.04, 1.142], [0.069, 1.146], [0.068, 1.1], [0.04, 1.093], [0.008, 1.093]], [[0.008, 1.083], [0.04, 1.083], [0.067, 1.088], [0.062, 1.03], [0.04, 0.99], [0.008, 0.982]]] },
  obliques: { front: [[[0.088, 1.225], [0.125, 1.262], [0.2, 1.255], [0.2, 1.1], [0.2, 0.975], [0.115, 0.98], [0.078, 1.03], [0.08, 1.13]]], back: [[[0.115, 0.99], [0.2, 0.975], [0.2, 1.1], [0.2, 1.255], [0.142, 1.205], [0.1, 1.09]]] },
  chest: { front: [[[0.012, 1.4], [0.09, 1.425], [0.165, 1.41], [0.21, 1.36], [0.185, 1.3], [0.13, 1.262], [0.06, 1.26], [0.012, 1.285]]] },
  delts: { limb: 1, front: [DELT], back: [DELT] }, frontdelts: { limb: 1, front: [DELT] }, sidedelts: { limb: 1, front: [SIDE], back: [SIDE] },
  reardelts: { limb: 1, back: [[[0.165, 1.44], [0.24, 1.468], [0.3, 1.43], [0.33, 1.35], [0.305, 1.295], [0.25, 1.345], [0.19, 1.385]]] },
  traps: { back: [[[0.008, 1.535], [0.05, 1.51], [0.15, 1.472], [0.175, 1.445], [0.08, 1.42], [0.008, 1.41]]], front: [[[0.052, 1.515], [0.15, 1.475], [0.16, 1.455], [0.1, 1.452], [0.06, 1.475]]] },
  upperback: { back: [[[0.008, 1.425], [0.1, 1.42], [0.155, 1.38], [0.135, 1.31], [0.075, 1.25], [0.008, 1.2]]] },
  lats: { limb: 1, back: [[[0.215, 1.33], [0.215, 1.24], [0.16, 1.15], [0.07, 1.07], [0.018, 1.06], [0.025, 1.16], [0.085, 1.24], [0.15, 1.3]]] },
  biceps: { limb: 1, front: [ARM] }, triceps: { limb: 1, back: [ARM] }, forearms: { limb: 1, front: [FORE], back: [FORE] },
  lowback: { back: [[[0.009, 0.995], [0.009, 1.2], [0.036, 1.205], [0.055, 1.1], [0.058, 1.005]]] },
  glutes: { limb: 1, back: [[[0.01, 0.965], [0.05, 0.995], [0.11, 0.985], [0.165, 0.945], [0.188, 0.88], [0.165, 0.842], [0.09, 0.832], [0.028, 0.852], [0.01, 0.9]]] },
  glutemed: { limb: 1, back: [[[0.075, 0.985], [0.14, 0.995], [0.215, 0.97], [0.225, 0.885], [0.18, 0.87], [0.13, 0.92]]], front: [[[0.142, 0.99], [0.215, 0.97], [0.225, 0.885], [0.182, 0.87], [0.155, 0.93]]] },
  hipflexors: { limb: 1, front: [[[0.04, 0.93], [0.09, 0.965], [0.14, 0.95], [0.14, 0.88], [0.09, 0.845], [0.05, 0.87]]] },
  quads: { limb: 1, front: [[[0.06, 0.855], [0.12, 0.9], [0.182, 0.865], [0.205, 0.72], [0.192, 0.585], [0.155, 0.545], [0.112, 0.56], [0.068, 0.66], [0.04, 0.78]]] },
  hamstrings: { limb: 1, back: [[[0.045, 0.79], [0.1, 0.81], [0.17, 0.795], [0.182, 0.68], [0.178, 0.56], [0.172, 0.505], [0.148, 0.55], [0.122, 0.545], [0.1, 0.505], [0.078, 0.58], [0.048, 0.7]]] },
  calves: { limb: 1, back: [[[0.13, 0.465], [0.17, 0.48], [0.215, 0.455], [0.245, 0.38], [0.235, 0.3], [0.195, 0.265], [0.155, 0.275], [0.122, 0.34], [0.115, 0.41]]] }
};
window.MUSCLE_NAMES = { abs: 'Abs', obliques: 'Obliques (sides)', chest: 'Chest', delts: 'Shoulders', frontdelts: 'Front shoulders', sidedelts: 'Side shoulders', reardelts: 'Rear shoulders', traps: 'Traps', upperback: 'Upper back', lats: 'Lats (back)', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms and grip', lowback: 'Lower back', glutes: 'Glutes', glutemed: 'Outer glutes', hipflexors: 'Hip flexors', quads: 'Quads', hamstrings: 'Hamstrings', calves: 'Calves' };
})();
