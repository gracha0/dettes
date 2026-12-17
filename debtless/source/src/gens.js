/* Habitants, bêtes et véhicules dessinés et animés à la main sur canvas. Origine = les pieds, y vers le bas. */
const Gens = (() => {
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
  const PEAUX = [['#8a5233', '#63371f'], ['#6b3e27', '#482614'], ['#a56d47', '#7d4d2f'], ['#553020', '#371c11'], ['#7a482d', '#54301b']];
  /* ---- tissus ---- */
  const cache = {};
  function tissu(c, id) {
    if (cache[id]) return cache[id];
    const [g, a, b, d] = id.split('|'), n = document.createElement('canvas'), z = 24; n.width = n.height = z; const x = n.getContext('2d');
    x.fillStyle = a; x.fillRect(0, 0, z, z);
    const rond = (u, v, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(u, v, r, 0, TAU); x.fill(); };
    if (g === 'rond') { rond(12, 12, 8, d); rond(12, 12, 5, b); rond(12, 12, 2, a); for (const p of [[0, 0], [24, 0], [0, 24], [24, 24]]) rond(p[0], p[1], 3, b); }
    if (g === 'losange') { x.fillStyle = d; x.beginPath(); x.moveTo(12, 1); x.lineTo(23, 12); x.lineTo(12, 23); x.lineTo(1, 12); x.fill(); x.fillStyle = b; x.beginPath(); x.moveTo(12, 7); x.lineTo(17, 12); x.lineTo(12, 17); x.lineTo(7, 12); x.fill(); }
    if (g === 'feuille') { x.strokeStyle = b; x.lineWidth = 3; x.beginPath(); x.moveTo(2, 22); x.quadraticCurveTo(4, 4, 22, 2); x.stroke(); x.fillStyle = d; x.beginPath(); x.ellipse(16, 16, 6, 3, -.8, 0, TAU); x.fill(); rond(5, 6, 2.5, b); }
    if (g === 'raye') { x.fillStyle = b; x.fillRect(0, 0, 5, z); x.fillStyle = d; x.fillRect(12, 0, 4, z); }
    return cache[id] = c.createPattern(n, 'repeat');
  }
  const rempli = (c, v) => v.includes('|') ? tissu(c, v) : v;
  const fonce = { };
  function ombre(hex) { if (hex.includes('|')) hex = hex.split('|')[3]; if (fonce[hex]) return fonce[hex]; const n = parseInt(hex.slice(1), 16); return fonce[hex] = `rgb(${(n >> 16) * .66 | 0},${(n >> 8 & 255) * .62 | 0},${(n & 255) * .64 | 0})`; }

  const net = h => h.includes('|') ? h.split('|')[1] : h;
  function membre(c, x, y, a1, l1, a2, l2, w1, w2, f1, f2) {
    const kx = x + sin(a1) * l1, ky = y + cos(a1) * l1, ex = kx + sin(a2) * l2, ey = ky + cos(a2) * l2;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = f2; c.lineWidth = w2; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = f1; c.lineWidth = w1; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.stroke();
    return [ex, ey, kx, ky];
  }
  /* poses : angles des jambes et des bras, 0 = vers le bas, positif = vers l'avant */
  const POSES = {
    debout: t => ({ j: [.05, .02, -.07, -.1], b: [.12 + sin(t * 1.3) * .03, .28, -.1, .1], dy: sin(t * 1.6) * .6 }),
    marche: (t, v = 7) => { const p = t * v, q = p + Math.PI; const J = p => [sin(p) * .52, sin(p) * .52 - .12 - max(0, cos(p)) * .85]; const a = J(p), b = J(q); return { j: [...a, ...b], b: [-sin(p) * .5, -sin(p) * .5 + .4, sin(p) * .5, sin(p) * .5 + .4], inc: .04 }; },
    course: t => { const p = t * 8.500, q = p + Math.PI; const J = p => [sin(p) * .85 + .15, sin(p) * .85 - .3 - max(0, cos(p)) * 1.3]; return { j: [...J(p), ...J(q)], b: [-sin(p) * .9, -sin(p) * .9 + 1.5, sin(p) * .9, sin(p) * .9 + 1.5], inc: .2, saut: Math.abs(sin(p)) * 6 }; },
    parle: t => { const g = sin(t * 3.1) * .3 + sin(t * 5.3) * .15; return { j: [.05, .02, -.07, -.1], b: [.55 + g, 1.75 + g, -.05, .2], dy: sin(t * 2) * .8, bouche: max(0, sin(t * 11) + sin(t * 7.3)) * .5 }; },
    ecoute: t => ({ j: [.05, .02, -.07, -.1], b: [.35, 2.2, -.1, .1], tete: sin(t * 1.2) * .05 }),
    telephone: t => ({ j: [.05, .02, -.07, -.1], b: [.5, 2.35, -.1, .1], tete: .2, tel: 1 }),
    assis: t => ({ j: [1.45, .02, 1.3, .1], b: [.55, 1.15 + sin(t * 2) * .06, .4, 1.1], assis: 1 }),
    vend: t => ({ j: [1.45, .02, 1.3, .1], b: [1 + sin(t * 1.7) * .25, 1.7 + sin(t * 1.7) * .4, .5, 1.2], assis: 1, bouche: max(0, sin(t * 6)) * .35 }),
    coud: t => ({ j: [1.5, .15 + sin(t * 5) * .12, 1.35, .25 - sin(t * 5) * .12], b: [.85, 1.45 + sin(t * 5) * .08, .7, 1.4], assis: 1, tete: .22, inc: .12 }),
    tresse: t => ({ j: [.08, .04, -.1, -.1], b: [.9 + sin(t * 5) * .1, 1.9 + sin(t * 5) * .25, .75 - sin(t * 5) * .1, 1.8 - sin(t * 5) * .25], tete: .25, inc: .1 }),
    pile: t => { const k = (sin(t * 3) + 1) / 2; return { j: [.22, .05, -.2, -.28], b: [1.2 + k * 1.2, 1.7 + k * 1.1, 1.1 + k * 1.2, 1.6 + k * 1.1], inc: .18 - k * .14, pilon: k }; },
    balaie: t => ({ j: [.2, .1, -.15, -.2], b: [.7 + sin(t * 2.4) * .25, .9 + sin(t * 2.4) * .3, .5 + sin(t * 2.4) * .25, .9 + sin(t * 2.4) * .3], inc: .45, balai: sin(t * 2.4) }),
    danse: t => { const p = t * 3.8; return { j: [.25 + sin(p) * .2, -.15, -.25 + sin(p) * .2, -.55], b: [1.2 + sin(p) * .4, 2.3 + sin(p) * .5, -.7 + sin(p) * .3, .3 + sin(p) * .5], dy: -Math.abs(sin(p)) * 5, inc: sin(p) * .1, bouche: .3 }; },
    porte: (t, v = 7) => { const m = POSES.marche(t, v); m.b[0] = 2.75; m.b[1] = 2.95; m.inc = 0; return m; },
    portedeux: (t, v = 7) => { const m = POSES.marche(t, v); m.b = [2.7, 3, -2.6, -3.05]; m.inc = 0; return m; },
    portefixe: t => ({ j: [.05, .02, -.07, -.1], b: [2.75, 2.95, -.1, .15], dy: sin(t * 1.6) * .6 }),
    conduit: t => ({ j: [1.35, .35, 1.2, .3], b: [1.05, 1.5, .95, 1.45], assis: 1, inc: .12, dy: sin(t * 22) * .5 }),
    passager: t => ({ j: [1.3, .2, 1.15, .15], b: [.5, 1.4, .4, 1.3], assis: 1, dy: sin(t * 22 + 1) * .6 }),
    pagaie: t => { const k = sin(t * 2.4); return { j: [.16, .04, -.2, -.25], b: [1.5 + k * .45, 1.1 + k * .6, 1.0 + k * .45, .9 + k * .5], inc: .1 + k * .13, pagaie: k }; },
    mange: t => { const k = max(0, sin(t * 2.2)); return { j: [1.5, .3, 1.35, .4], b: [.8 + k * .3, 1.1 + k * 1.7, .5, 1], assis: 1, tete: .12, bouche: k * .3 }; },
    salue: t => ({ j: [.05, .02, -.07, -.1], b: [2.5 + sin(t * 10) * .12, 2.9 + sin(t * 10) * .4, -.1, .1], bouche: .35 }),
    ecrit: t => ({ j: [1.45, .02, 1.3, .1], b: [.75, 1.5 + sin(t * 9) * .07, .7, 1.55 - sin(t * 9) * .07], assis: 1, tete: .12 }),
    couche: t => ({ couche: 1, dy: sin(t * 1.3) * 1.2 }),
    tape: t => ({ j: [.05, .02, -.07, -.1], b: [1.4 + sin(t * 4) * .3, 1.9 + sin(t * 4) * .6, 1.3 - sin(t * 4) * .3, 1.8 - sin(t * 4) * .6], bouche: .3 })
  };

  function tete(c, p, o) { const ga = c.globalAlpha;
    const [s, so] = PEAUX[p.peau || 0], n = '#17100d', h = p.cheveux || 'court', femme = p.f;
    c.save(); if (h === 'tresses') { c.fillStyle = n; c.beginPath(); c.moveTo(-12, -12); c.quadraticCurveTo(-19, 12, -14, 30); c.lineTo(-4, 30); c.lineTo(-1, -6); c.fill(); c.fillStyle = '#e0b85c'; for (const x of [-13, -9, -5]) c.fillRect(x - 1, 25, 2.6, 4); }
    if (h === 'afro') { c.fillStyle = n; c.beginPath(); c.arc(-2, -10, 18.500, 0, TAU); c.fill(); }
    if (h === 'chignon') { c.fillStyle = n; c.beginPath(); c.arc(-8, -22, 7.500, 0, TAU); c.fill(); }
    /* crâne et visage de trois quarts */
    c.fillStyle = s; c.beginPath(); c.moveTo(-11, -8); c.bezierCurveTo(-12, -22, 10, -24, 11.500, -9); c.bezierCurveTo(12, -6, 12, -4.500, 12.600, -2.500); c.quadraticCurveTo(13.400, -.6, 11.600, 0); c.bezierCurveTo(12, 5, 9, 10.500, 3.500, 11); c.bezierCurveTo(-4, 11, -10, 3, -11, -8); c.fill();
    c.fillStyle = so; c.globalAlpha = ga * .5; c.beginPath(); c.moveTo(-11, -8); c.bezierCurveTo(-11, 3, -4, 11, 3.500, 11); c.bezierCurveTo(-2, 6, -5, -2, -4.500, -12); c.fill(); c.globalAlpha = ga;
    c.fillStyle = so; c.beginPath(); c.ellipse(-5, -3, 2.800, 4, 0, 0, TAU); c.fill(); if (femme) { c.fillStyle = '#e0b85c'; c.beginPath(); c.arc(-5, 2.500, 1.700, 0, TAU); c.fill(); }
    const clin = (o.t * .9 + (p.g || 0)) % 4 < .13; c.fillStyle = '#fbf5ea'; if (!clin) { c.beginPath(); c.ellipse(7.200, -5, 2.500, 2, 0, 0, TAU); c.ellipse(1.200, -5, 2.300, 2, 0, 0, TAU); c.fill(); } c.fillStyle = n; if (!clin) { c.beginPath(); c.arc(8, -5, 1.450, 0, TAU); c.arc(2, -5, 1.400, 0, TAU); c.fill(); } else { c.fillRect(5, -5, 4.500, 1); c.fillRect(-1, -5, 4.500, 1); }
    c.strokeStyle = n; c.lineWidth = 1.500; c.lineCap = 'round'; const f = o.humeur === 'souci' ? 1.6 : o.humeur === 'colere' ? -1.8 : 0; c.beginPath(); c.moveTo(-1.500, -9 + f); c.quadraticCurveTo(1.500, -10.500, 4, -9 - f); c.moveTo(6, -9 - f); c.quadraticCurveTo(8.500, -10.500, 10.500, -9 + f); c.stroke();
    c.strokeStyle = so; c.lineWidth = 1.600; c.beginPath(); c.moveTo(6.500, -3); c.quadraticCurveTo(8.500, 0, 7, 1.200); c.lineTo(4.500, 1.200); c.stroke();
    const b = o.bouche || 0; c.fillStyle = b > .12 ? '#3b120e' : femme ? '#8b342f' : '#4e261b'; c.beginPath(); c.ellipse(5.600, 5.300, 3.500, 1.200 + b * 3, 0, 0, TAU); c.fill(); if (b > .2) { c.fillStyle = '#fff'; c.fillRect(3.500, 4.400 - b * 1.4, 4.300, 1.300); }
    if (p.barbe) { c.fillStyle = p.barbe; c.beginPath(); c.moveTo(-5, 1); c.quadraticCurveTo(-3, 15, 4.500, 14); c.quadraticCurveTo(11, 12, 11.600, 3); c.quadraticCurveTo(10, 8, 5.500, 8); c.quadraticCurveTo(0, 8, -2, 1); c.fill(); }
    c.fillStyle = n;
    if (h === 'court' || h === 'tresses' || h === 'chignon' || h === 'afro') { c.beginPath(); c.moveTo(-11.500, -4); c.bezierCurveTo(-15, -25, 10, -28, 11.800, -10); c.quadraticCurveTo(6, -15, -1, -13.500); c.quadraticCurveTo(-5, -12, -6, -6); c.lineTo(-8, -2); c.fill(); }
    if (h === 'twists') { for (let i = 0; i < 7; i++) { const a = -2.9 + i * .42; c.lineWidth = 5; c.strokeStyle = n; c.beginPath(); c.moveTo(cos(a) * 9 - 1, sin(a) * 10 - 8); c.lineTo(cos(a) * 16 - 1, sin(a) * 17 - 8); c.stroke(); } }
    if (h === 'foulard') { c.fillStyle = rempli(c, p.foulard || p.haut); c.beginPath(); c.moveTo(-12, -4); c.bezierCurveTo(-18, -30, 14, -32, 12.500, -10); c.quadraticCurveTo(0, -15, -7, -5); c.fill(); c.beginPath(); c.ellipse(-12, -19, 8, 5, -.7, 0, TAU); c.ellipse(-15, -11, 7, 4, .5, 0, TAU); c.fill(); c.strokeStyle = '#0003'; c.lineWidth = 1.500; c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(0, -20, 11, -14); c.stroke(); }
    if (h === 'calotte') { c.fillStyle = '#f2ead8'; c.beginPath(); c.moveTo(-11.500, -10); c.quadraticCurveTo(-11, -25, 0, -25); c.quadraticCurveTo(11, -25, 11.500, -11); c.quadraticCurveTo(0, -15, -11.500, -10); c.fill(); c.strokeStyle = '#b9974c'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, -11.500); c.quadraticCurveTo(0, -16, 11, -12.500); c.stroke(); }
    if (h === 'casquette') { c.fillStyle = p.casquette || '#2c6a78'; c.beginPath(); c.moveTo(-12, -8); c.bezierCurveTo(-14, -26, 10, -27, 12, -11); c.lineTo(22, -9); c.quadraticCurveTo(21, -6.500, 10, -8.500); c.quadraticCurveTo(0, -12, -12, -8); c.fill(); }
    if (h === 'casque') { c.fillStyle = p.casquette || '#f0b93a'; c.beginPath(); c.moveTo(-14, -2); c.bezierCurveTo(-17, -30, 14, -30, 13.500, -9); c.lineTo(2, -10); c.lineTo(-3, 0); c.fill(); c.fillStyle = '#fff6'; c.beginPath(); c.ellipse(-3, -18, 6, 3, -.5, 0, TAU); c.fill(); }
    if (h === 'rase') { c.globalAlpha = ga * .55; c.beginPath(); c.moveTo(-11, -5); c.bezierCurveTo(-12, -23, 9, -24, 11.300, -11); c.quadraticCurveTo(0, -16, -6, -6); c.fill(); c.globalAlpha = ga; }
    if (p.lunettes) { c.strokeStyle = '#d8b25a'; c.lineWidth = 1.300; c.strokeRect(-1.500, -8, 5.500, 5.500); c.strokeRect(5.200, -8, 5.500, 5.500); }
    c.restore();
  }

  function charge(c, quoi, t) {
    const boule = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = '#fff3'; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .35, 0, TAU); c.fill(); };
    if (quoi === 'bassine' || quoi === 'mangues') { const f = quoi === 'mangues' ? ['#e9a13a', '#d9772a', '#7fa83c'] : ['#cf3f2c', '#df5234', '#b8321f']; for (let i = 0; i < 9; i++) boule(-19 + i * 4.8, -13 - (i % 3 ? 5 : 0) - (i > 2 && i < 6 ? 5 : 0), 5, f[i % 3]); c.fillStyle = '#b9c4c6'; c.beginPath(); c.moveTo(-28, -13); c.lineTo(28, -13); c.quadraticCurveTo(20, 1, 12, 1); c.lineTo(-12, 1); c.quadraticCurveTo(-20, 1, -28, -13); c.fill(); c.fillStyle = '#0002'; c.beginPath(); c.moveTo(6, -13); c.lineTo(28, -13); c.quadraticCurveTo(20, 1, 12, 1); c.lineTo(0, 1); c.fill(); c.strokeStyle = '#e6eded'; c.lineWidth = 2; c.beginPath(); c.moveTo(-28, -13); c.lineTo(28, -13); c.stroke(); }
    if (quoi === 'pains') { c.fillStyle = '#8d5c33'; c.fillRect(-30, -5, 60, 6); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#d79a52' : '#e5ae63'; c.beginPath(); c.ellipse(-24 + i * 9.500, -10, 6, 8, .25, 0, TAU); c.fill(); } }
    if (quoi === 'fagot') { for (let i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? '#7a5232' : '#5d3c22'; c.lineWidth = 5; c.beginPath(); c.moveTo(-34 + i % 3 * 3, -2 - i * 2.2); c.lineTo(32 - i % 2 * 5, -4 - i * 2); c.stroke(); } }
    if (quoi === 'seau') { c.fillStyle = '#3d86b5'; c.beginPath(); c.moveTo(-15, -26); c.lineTo(15, -26); c.lineTo(12, 1); c.lineTo(-12, 1); c.fill(); c.fillStyle = '#7fd0e6'; c.beginPath(); c.ellipse(0, -26, 15, 3 + sin(t * 6), 0, 0, TAU); c.fill(); }
    if (quoi === 'tissus') { for (let i = 0; i < 5; i++) { c.fillStyle = tissu(c, ['rond|#c9462f|#ffd98a|#7e2416', 'losange|#1f7a5a|#f0cf7c|#0f4a36', 'feuille|#e0a52f|#7c2d1a|#b5761a', 'raye|#274b8f|#f2c14a|#f5efe0', 'rond|#7a3a6a|#f5c6a0|#4d2143'][i]); c.fillRect(-22 + i % 2 * 2, -8 - i * 7, 42, 7); } }
    if (quoi.startsWith('sacs')) { for (let i = 0; i < +quoi[4]; i++) { charge(c, 'sac', t); c.translate(i % 2 ? 4 : -4, -21); } return; }
    if (quoi === 'sac') { c.fillStyle = '#d9c39a'; c.beginPath(); c.moveTo(-26, -16); c.quadraticCurveTo(0, -24, 26, -16); c.quadraticCurveTo(32, -8, 25, 0); c.quadraticCurveTo(0, 4, -25, 0); c.quadraticCurveTo(-32, -8, -26, -16); c.fill(); c.fillStyle = '#0001'; c.fillRect(-24, -6, 48, 6); c.strokeStyle = '#b5473c'; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, -18); c.lineTo(-12, 1); c.moveTo(12, -18); c.lineTo(12, 1); c.stroke(); }
  }

  /* p : x y e(chelle) dir pose t peau f haut bas cheveux charge bebe humeur */
  function dessine(c, p, t) {
    const o = (POSES[p.pose] || POSES.debout)(t + (p.g || 0), p.v); o.t = t; o.humeur = p.humeur; if (p.bouche != null) o.bouche = p.bouche;
    const [s, so] = PEAUX[p.peau || 0], e = p.e || 1; c.save(); c.translate(p.x, p.y);
    if (!p.sansombre) { c.fillStyle = 'rgba(30,14,8,.28)'; c.beginPath(); c.ellipse(4 * e, 0, (o.assis ? 34 : 25) * e, 6 * e, 0, 0, TAU); c.fill(); }
    c.scale((p.dir || 1) * e, e);
    if (o.couche) { c.translate(-70, -34 + o.dy); c.rotate(-1.42); c.translate(0, 0); o.j = [.1, .2, -.05, .05]; o.b = [.25, .5, -.1, .1]; }
    const haut = p.haut || '#d8d2c2', bas = p.bas || '#34404a', mh = rempli(c, haut), mb = rempli(c, bas), jupe = p.jupe, oh = ombre(haut), ob = ombre(bas);
    const peaubas = p.short ? s : bas, L1 = 37, L2 = 37;
    /* hauteur du bassin : le pied le plus bas touche le sol */
    const fy = (a, b) => cos(a) * L1 + cos(b) * L2; let hy;
    if (o.assis) hy = -(p.siege || 40); else if (o.couche) hy = 0; else hy = -max(fy(o.j[0], o.j[1]), fy(o.j[2], o.j[3])) - 4;
    hy += (o.dy || 0) * .4 - (o.saut || 0);
    const pied = (q, f) => { c.save(); c.translate(q[0], q[1]); c.rotate(-Math.atan2(q[0] - q[2], q[1] - q[3]) * .45); c.fillStyle = f; c.beginPath(); c.ellipse(5, 1.500, 9, 4, 0, 0, TAU); c.fill(); c.fillStyle = p.sandale || '#3a2419'; c.fillRect(-4, 3.600, 18, 2); c.restore(); };
    const jl = p.short ? p.bas : null;
    const jambe = (a, b, loin) => { const f = jupe ? (loin ? so : s) : loin ? ob : typeof mb === 'string' ? mb : ob; const q = membre(c, loin ? -2 : 2, hy, a, L1, b, L2, 14.500, jupe || p.short ? 9 : 11.500, p.short ? (loin ? ob : mb) : f, p.short ? (loin ? so : s) : f); pied(q, loin ? so : s); return q; };
    const inc = o.inc || 0, ex = sin(inc) * 48, ey = hy - cos(inc) * 48;   /* épaules */
    const manche = p.manches ? oh : so, bras = (a, b, loin) => membre(c, ex + (loin ? 3 : -2), ey + 6, a, 27, b, 25, 10, 8, loin ? (p.bretelles ? so : oh) : (p.bretelles ? s : net(haut)), p.manches ? (loin ? oh : net(haut)) : (loin ? so : s));
    const main = (q, loin) => { c.fillStyle = loin ? so : s; c.beginPath(); c.arc(q[0], q[1], 4.600, 0, TAU); c.fill(); };
    let q2 = bras(o.b[2], o.b[3], 1); main(q2, 1);
    const j2 = jambe(o.j[2], o.j[3], 1), j1 = jambe(o.j[0], o.j[1], 0);
    if (jupe) { c.fillStyle = mb; c.beginPath(); if (o.assis) { c.moveTo(-13, hy - 8); c.lineTo(12, hy - 12); c.quadraticCurveTo(j1[2] + 14, j1[3] - 12, j1[0] + 9, j1[1] - 18); c.lineTo(j1[0] - 16, j1[1] - 12); c.quadraticCurveTo(4, hy + 20, -14, hy + 10); } else { const xa = min(j1[2], j2[2]) - 9, xb = max(j1[2], j2[2]) + 9, pa = min(j1[0], j2[0]), pb = max(j1[0], j2[0]); const by = jupe === 2 ? -30 : -12; c.moveTo(-11, hy - 8); c.lineTo(11, hy - 8); c.quadraticCurveTo(xb + 4, hy + 20, max(xb, pb * .8 + 8), by); c.lineTo(min(xa, pa * .8 - 8), by); c.quadraticCurveTo(xa - 6, hy + 14, -11, hy - 8); } c.fill(); c.fillStyle = 'rgba(0,0,0,.16)'; c.fill(); c.fillStyle = mb; c.save(); c.clip(); c.translate(6, 0); c.fillRect(-30, hy - 20, 80, 100); c.restore(); }
    /* torse */
    c.save(); c.translate(0, hy); c.rotate(inc); const ct = p.gros ? 4 : 0;
    const tor = () => { c.beginPath(); c.moveTo(-11 - ct, 4); c.bezierCurveTo(-10 - ct, -16, -15, -30, -14, -43); c.quadraticCurveTo(-10, -51, 0, -51); c.quadraticCurveTo(11, -51, 13, -43); c.bezierCurveTo(p.f ? 18 : 15, -30, 10 + ct * 2, -16, 11 + ct * 1.6, 4); c.quadraticCurveTo(0, 8, -11 - ct, 4); };
    c.fillStyle = mh; tor(); c.fill(); c.save(); tor(); c.clip(); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(-18, 10); c.lineTo(-4, 10); c.quadraticCurveTo(-8, -20, -4, -54); c.lineTo(-20, -54); c.fill(); c.fillStyle = 'rgba(255,226,170,.2)'; c.fillRect(9, -50, 8, 50); c.restore();
    if (p.gilet) { c.fillStyle = p.gilet; tor(); c.fill(); c.fillStyle = '#fff8'; c.fillRect(-14, -24, 29, 4); c.strokeStyle = '#0003'; c.lineWidth = 1.500; c.beginPath(); c.moveTo(4, -48); c.lineTo(3, 5); c.stroke(); }
    if (p.boubou) { c.fillStyle = mh; c.beginPath(); c.moveTo(-13, -44); c.lineTo(13, -44); c.quadraticCurveTo(24, 0, 20, 44); c.lineTo(-21, 44); c.quadraticCurveTo(-22, 0, -13, -44); c.fill(); c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.moveTo(-13, -44); c.quadraticCurveTo(-22, 0, -21, 44); c.lineTo(-6, 44); c.quadraticCurveTo(-12, 0, -6, -44); c.fill(); c.strokeStyle = '#e0b85c'; c.lineWidth = 2.500; c.beginPath(); c.moveTo(3, -48); c.lineTo(5, -18); c.stroke(); }
    c.fillStyle = so; c.fillRect(-4.500, -58, 10, 11); if (p.collier) { c.strokeStyle = '#e0b85c'; c.lineWidth = 2; c.beginPath(); c.arc(1, -50, 7, .2, 2.7); c.stroke(); }
    if (p.bebe) { c.fillStyle = tissu(c, p.bebe); c.beginPath(); c.ellipse(-17, -22, 13, 17, .1, 0, TAU); c.fill(); c.fillRect(-12, -32, 25, 10); c.fillStyle = so; c.beginPath(); c.arc(-20, -40, 8, 0, TAU); c.fill(); c.fillStyle = '#17100d'; c.beginPath(); c.arc(-22, -42, 7.500, 1.7, 5.6); c.fill(); }
    if (p.sacados) { c.fillStyle = p.sacados; c.beginPath(); c.roundRect ? c.roundRect(-27, -44, 16, 32, 6) : c.rect(-27, -44, 16, 32); c.fill(); }
    c.restore();
    c.save(); c.translate(ex + sin(inc) * 17 + 1, ey - 15 + (o.dy || 0) * .3); c.rotate((o.tete || 0) + inc * .5); tete(c, p, o); if (p.charge) { c.rotate((p.penche || 0)); c.translate(-1, -24); charge(c, p.charge, t); } c.restore();
    /* objets tenus */
    let q1 = null; const objets = () => {
      if (o.pilon != null) { const mx = 44, y = -68 - o.pilon * 52; c.strokeStyle = '#c79a66'; c.lineWidth = 8; c.beginPath(); c.moveTo(mx, y - 56); c.lineTo(mx, y + 34); c.stroke(); c.lineWidth = 12; c.beginPath(); c.moveTo(mx, y + 18); c.lineTo(mx, y + 36); c.stroke(); c.fillStyle = '#6d4527'; c.beginPath(); c.moveTo(mx - 20, -40); c.lineTo(mx + 20, -40); c.quadraticCurveTo(mx + 18, -18, mx + 8, -14); c.lineTo(mx + 15, 2); c.lineTo(mx - 15, 2); c.lineTo(mx - 8, -14); c.quadraticCurveTo(mx - 18, -18, mx - 20, -40); c.fill(); c.fillStyle = '#0002'; c.fillRect(mx + 4, -40, 14, 42); }
    };
    objets(); q1 = bras(o.b[0], o.b[1], 0); main(q1, 0);
    if (o.tel || p.tel) { c.save(); c.translate(q1[0] + 1, q1[1] - 5); c.rotate(-.3); c.fillStyle = '#15191c'; c.fillRect(-3, -8, 7, 14); c.fillStyle = '#8fe8ff'; c.fillRect(3, -7, 1.500, 12); c.restore(); }
    if (o.balai != null) { c.strokeStyle = '#caa566'; c.lineWidth = 3; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(q1[0], q1[1]); c.lineTo(q1[0] + 18 + o.balai * 10 + i * 4, 1); c.stroke(); } }
    if (o.pagaie != null) { c.strokeStyle = '#8f6439'; c.lineWidth = 4; c.beginPath(); c.moveTo(q2[0] - 6, q2[1] - 34); c.lineTo(q1[0] + 8 - o.pagaie * 22, q1[1] + 74); c.stroke(); }
    c.restore();
  }

  /* ---- roues, bateaux, bêtes ---- */
  function moto(c, x, y, dir, t, coul, e = 1) {
    c.save(); c.translate(x, y); c.scale(dir * e, e); c.fillStyle = 'rgba(30,14,8,.3)'; c.beginPath(); c.ellipse(0, 0, 70, 7, 0, 0, TAU); c.fill(); c.translate(0, sin(t * 24) * .7);
    const roue = u => { c.strokeStyle = '#17181a'; c.lineWidth = 7; c.beginPath(); c.arc(u, -20, 17, 0, TAU); c.stroke(); c.strokeStyle = '#a9b0b2'; c.lineWidth = 1.300; c.beginPath(); for (let i = 0; i < 4; i++) { const a = t * 14 + i * .785; c.moveTo(u + cos(a) * 14, -20 + sin(a) * 14); c.lineTo(u - cos(a) * 14, -20 - sin(a) * 14); } c.stroke(); };
    roue(-44); roue(46); c.strokeStyle = '#70777a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(46, -20); c.lineTo(32, -66); c.moveTo(-44, -20); c.lineTo(-12, -24); c.lineTo(24, -46); c.stroke(); c.fillStyle = '#3a3f42'; c.fillRect(-14, -40, 30, 20); c.strokeStyle = '#c8cdce'; c.lineWidth = 5; c.beginPath(); c.moveTo(2, -20); c.lineTo(-58, -15); c.stroke();
    c.fillStyle = coul; c.beginPath(); c.moveTo(0, -58); c.quadraticCurveTo(18, -70, 34, -58); c.lineTo(28, -40); c.lineTo(-2, -44); c.fill(); c.fillStyle = '#fff5'; c.fillRect(8, -59, 18, 3); c.fillStyle = '#1d2022'; c.beginPath(); c.moveTo(-60, -58); c.quadraticCurveTo(-30, -64, 2, -56); c.lineTo(0, -48); c.lineTo(-54, -48); c.fill(); c.strokeStyle = '#2a2e30'; c.lineWidth = 4; c.beginPath(); c.moveTo(32, -66); c.lineTo(22, -78); c.stroke(); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(40, -60, 6, 0, TAU); c.fill(); c.fillStyle = coul; c.beginPath(); c.arc(46, -22, 23, 3.500, 5.600); c.lineTo(46, -30); c.fill(); c.restore();
  }
  const ZEM = { f: 0, haut: '#d8d2c2', bas: '#38434b', gilet: '#f0c02e', cheveux: 'casquette', casquette: '#8c2f22', manches: 1 };
  function zem(c, x, y, dir, t, passager, pilote, e = 1) {
    if (passager) { const p = { ...passager, pose: 'passager', x: x - 34 * dir * e, y: y - 18 * e, dir, sansombre: 1, siege: 42, e: e * .95 }; dessine(c, p, t); }
    moto(c, x, y, dir, t, '#b3301f', e); dessine(c, { ...ZEM, peau: 3, ...pilote, pose: 'conduit', x: x - 8 * dir * e, y: y - 18 * e, dir, sansombre: 1, siege: 42, e: e * .95 }, t);
  }
  function pirogue(c, x, y, dir, t, p, charge_, e = 1) {
    const b = sin(t * 1.4 + x * .01) * 2.500; c.save(); c.translate(x, y + b); c.rotate(sin(t * 1.1 + x) * .012); c.scale(dir * e, e);
    dessine(c, { ...p, pose: 'pagaie', x: -40, y: -6, dir: 1, sansombre: 1, e: .95 }, t);
    if (charge_) { c.save(); c.translate(42, -10); charge(c, charge_, t); c.translate(34, 2); c.scale(.8, .8); charge(c, charge_ === 'mangues' ? 'bassine' : 'mangues', t); c.restore(); }
    c.fillStyle = '#4d2f1d'; c.beginPath(); c.moveTo(-112, -24); c.quadraticCurveTo(0, 2, 118, -28); c.quadraticCurveTo(96, 12, 50, 14); c.lineTo(-60, 14); c.quadraticCurveTo(-98, 12, -112, -24); c.fill(); c.fillStyle = '#7c5030'; c.beginPath(); c.moveTo(-112, -24); c.quadraticCurveTo(0, 2, 118, -28); c.lineTo(110, -19); c.quadraticCurveTo(0, 10, -107, -16); c.fill(); c.fillStyle = '#e0b85c'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-70 + i * 28, 0, 2.600, 0, TAU); c.fill(); } c.restore();
  }
  function chevre(c, x, y, dir, t, marche, coul = '#e8ddc8') {
    const p = marche ? t * 9 : 0; c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = 'rgba(30,14,8,.28)'; c.beginPath(); c.ellipse(0, 0, 32, 5, 0, 0, TAU); c.fill();
    c.strokeStyle = ombre(coul); c.lineWidth = 5; c.lineCap = 'round'; for (const [u, d] of [[-16, 0], [-11, 3], [14, 3], [19, 0]]) { c.beginPath(); c.moveTo(u, -24); c.lineTo(u + sin(p + d) * 7, -1); c.stroke(); }
    c.fillStyle = coul; c.beginPath(); c.ellipse(0, -32, 27, 14, 0, 0, TAU); c.fill(); c.fillStyle = '#6b4630'; c.beginPath(); c.ellipse(-8, -35, 11, 9, 0, 0, TAU); c.fill(); const h = marche ? 0 : (sin(t * 1.5) > .3 ? 26 : 0); c.fillStyle = coul; c.beginPath(); c.moveTo(16, -40); c.lineTo(34, -56 + h); c.lineTo(38, -44 + h); c.lineTo(22, -26); c.fill(); c.beginPath(); c.ellipse(39, -54 + h, 11, 6.500, .45, 0, TAU); c.fill(); c.strokeStyle = '#4a3a30'; c.lineWidth = 3; c.beginPath(); c.moveTo(34, -58 + h); c.quadraticCurveTo(28, -70 + h, 22, -68 + h); c.stroke(); c.fillStyle = '#17100d'; c.beginPath(); c.arc(40, -56 + h, 1.500, 0, TAU); c.fill(); c.strokeStyle = coul; c.lineWidth = 4; c.beginPath(); c.moveTo(-26, -38); c.lineTo(-33, -44 + sin(t * 8) * 3); c.stroke(); c.restore();
  }
  function poule(c, x, y, dir, t, coul = '#b5532d') {
    const pic = max(0, sin(t * 4)) * 9; c.save(); c.translate(x, y); c.scale(dir, 1); c.fillStyle = 'rgba(30,14,8,.25)'; c.beginPath(); c.ellipse(0, 0, 13, 3, 0, 0, TAU); c.fill(); c.strokeStyle = '#d99a2b'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -9); c.lineTo(-2, 0); c.moveTo(4, -9); c.lineTo(5, 0); c.stroke(); c.fillStyle = coul; c.beginPath(); c.ellipse(0, -15, 12, 8.500, -.15, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-8, -17); c.lineTo(-20, -27); c.lineTo(-13, -11); c.fill(); c.beginPath(); c.moveTo(6, -18); c.lineTo(11, -27 + pic); c.lineTo(16, -25 + pic); c.lineTo(11, -12); c.fill(); c.beginPath(); c.arc(13, -27 + pic, 4.500, 0, TAU); c.fill(); c.fillStyle = '#d8342a'; c.beginPath(); c.arc(12, -32 + pic, 2.500, 0, TAU); c.fill(); c.fillStyle = '#e9b23a'; c.beginPath(); c.moveTo(17, -28 + pic); c.lineTo(22, -26 + pic); c.lineTo(17, -25 + pic); c.fill(); c.restore();
  }
  const heros = p => { const q = heros0(p); if (p.aise) Object.assign(q, { manches: 1, sacados: '#5a3420' }); return q; };
  const heros0 = p => [
    { f: 1, peau: 0, cheveux: 'tresses', haut: ['losange|#1c9a70|#f0cf7c|#0f6b4e', 'rond|#d08a2e|#fff0c9|#9c5f17', 'losange|#b5473c|#f6d79a|#842e27'][p.tenue], bas: '#2f3b4a', collier: 1, sacados: '#7a4a2a' },
    { peau: 1, cheveux: 'rase', haut: ['losange|#1c9a70|#f0cf7c|#0f6b4e', 'rond|#d08a2e|#fff0c9|#9c5f17', 'losange|#b5473c|#f6d79a|#842e27'][p.tenue], bas: '#3a3f47', sacados: '#7a4a2a' },
    { f: 1, peau: 0, cheveux: 'afro', haut: ['losange|#1c9a70|#f0cf7c|#0f6b4e', 'rond|#d08a2e|#fff0c9|#9c5f17', 'losange|#b5473c|#f6d79a|#842e27'][p.tenue], bas: '#2f3b4a', collier: 1, sacados: '#7a4a2a' }][p.look];
  const CAST = {
    afi: { f: 1, gros: 1, peau: 1, cheveux: 'foulard', foulard: 'rond|#c9922f|#fff2cf|#8d5d14', haut: 'rond|#c9922f|#fff2cf|#8d5d14', bas: 'rond|#c9922f|#fff2cf|#8d5d14', jupe: 1, collier: 1 },
    kodjo: { peau: 3, gros: 1, cheveux: 'calotte', haut: '#efe8d8', bas: '#e3dac6', boubou: 1, manches: 1, barbe: '#d9d6cf', lunettes: 1 },
    ruth: { f: 1, peau: 0, cheveux: 'chignon', haut: 'losange|#274b8f|#f2c14a|#183468', bas: 'losange|#274b8f|#f2c14a|#183468', jupe: 2, collier: 1 },
    bio: { peau: 3, cheveux: 'twists', haut: 'rond|#d8572f|#ffe3b0|#a63d1c', bas: '#4a5560' },
    cousin: { peau: 0, cheveux: 'casquette', haut: '#3d7f8c', bas: '#39424a', gilet: '#f0c02e' },
    cedric: { peau: 2, cheveux: 'court', haut: '#f0efe9', bas: '#26323c', manches: 1 },
    voisine: { f: 1, gros: 1, peau: 3, cheveux: 'foulard', foulard: 'feuille|#8a3f63|#f4cf8a|#642a46', haut: '#f1e4cf', bas: 'feuille|#8a3f63|#f4cf8a|#642a46', jupe: 1, bretelles: 1 },
    maman: { f: 1, gros: 1, peau: 0, cheveux: 'foulard', foulard: 'feuille|#1f7a5a|#f0cf7c|#0f4a36', haut: 'feuille|#1f7a5a|#f0cf7c|#0f4a36', bas: 'feuille|#1f7a5a|#f0cf7c|#0f4a36', jupe: 1, collier: 1 }, amourf: { f: 1, peau: 4, cheveux: 'tresses', haut: '#e0a0b0', bas: 'rond|#7a3a6a|#f5c6a0|#4d2143', jupe: 2, collier: 1 }, amourh: { peau: 1, cheveux: 'court', haut: '#8fb0c4', bas: '#34404a', manches: 1 }, rival: { peau: 2, cheveux: 'casquette', casquette: '#7c2d1a', haut: '#7c2d1a', bas: '#2a3440' }, jeune: { f: 1, peau: 3, cheveux: 'chignon', haut: '#f0c02e', bas: '#34404a', sacados: '#3d7f8c' }, employe: { f: 1, peau: 4, cheveux: 'foulard', foulard: 'raye|#274b8f|#f2c14a|#f5efe0', haut: '#f6f1e4', bas: '#274b8f', jupe: 2 }, bio2: { peau: 0, cheveux: 'rase', haut: '#c7d3d6', bas: '#4a3d34', lunettes: 1 },
    lawson: { f: 1, peau: 2, cheveux: 'chignon', haut: '#4a2f45', bas: '#33222f', manches: 1 }, cliente: { f: 1, peau: 0, cheveux: 'afro', haut: '#35618a', bas: '#2b3440' }, chef: { peau: 1, cheveux: 'rase', haut: '#dfe3dc', bas: '#3a4650', manches: 1, lunettes: 1 }, guru: { peau: 2, cheveux: 'court', haut: '#17191c', bas: '#17191c', manches: 1 }
  };
  return { dessine, moto, zem, pirogue, chevre, poule, charge, tissu, heros, CAST, POSES, PEAUX };
})();
