const M = require('../src/moteur.js');
let R = 1; const rnd = () => (R = (R * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const START = M.patrimoine(M.nouveau(1));
function check(s, ou) {
  const somme = s.journal.reduce((t, l) => t + l.res, 0);
  if (Math.abs(M.patrimoine(s) - START - somme) > .01) throw Error(`patrimoine faux ${ou} j${s.jour} ${M.patrimoine(s) - START} vs ${somme} ` + JSON.stringify(s.journal.slice(-4)));
  if (s.cash < 0 || s.reserve < 0 || s.dettes.some(d => d.solde < 0)) throw Error('negatif ' + ou);
  if ([s.nrj, s.rep, s.pro].some(v => v < 0 || v > 100 || isNaN(v))) throw Error('jauge ' + ou);
}
function partie(g, bot) {
  let s = M.nouveau(g); const vus = {};
  while (!s.fini) {
    s = JSON.parse(JSON.stringify(s));
    if (s.phase === 'matin') M.suivant(s);
    else if (s.phase === 'evt1' || s.phase === 'evt2') {
      const ch = M.choixDispo(s).filter(c => c.possible); if (!ch.length) throw Error('bloqué ' + s.evt);
      const c = bot.evt(s, ch); const t = M.choisir(s, c.i); if (typeof t !== 'string' || /undefined|NaN/.test(t)) throw Error('texte ' + s.evt + c.i + t); check(s, s.evt + c.i); M.suivant(s);
    } else if (s.phase === 'actions') {
      while (s.actions < 2) {
        const ac = M.actionsDispo(s).filter(a => a.possible); const a = bot.act(s, ac); let arg;
        if (a[0] === 'nego') {
          M.agir(s, 'nego', a[1]); let k = 0;
          while (!s.nego.fin && k++ < 20) { const m = bot.nego(s); M.jouerNego(s, ...m); check(s, 'nego'); } s.nego = null;
        } else { const r = M.agir(s, a[0], a[1], .7 + rnd() * .6); if (r === null) { M.agir(s, 'repos'); } else if (/undefined|NaN/.test(r)) throw Error(r); }
        check(s, a[0]);
      }
      M.suivant(s); check(s, 'soiree');
    } else if (s.phase === 'soir') { M.finJour(s, bot.soir(s)); check(s, 'nuit'); }
  }
  return s;
}
const alea = {
  evt: (s, c) => pick(c),
  act: (s, a) => { const x = pick(a); if (x.id === 'nego') return ['nego', pick(s.dettes.filter(d => d.solde > 0 && !d.accord)).id]; if (x.id === 'apprendre') return ['apprendre', pick(['ia', 'vente', 'nego'])]; return [x.id]; },
  nego: s => { const n = s.nego; if (n.contre !== null) return [pick(['accepter', 'refuser'])]; const c = pick(['ecouter', 'nommer', 'silence', 'pousser', 'proposer']); if (c === 'proposer') { const i = pick([0, 1, 2].filter(i => M.chanceOffre(s, i).possible)); return [c, i]; } return [c]; },
  soir: s => { let r = s.cash; const v = {}; for (const d of s.dettes) { const m = Math.floor(rnd() * Math.min(r, M.pourSolder(d)) / 500) * 500; v[d.id] = m; r -= m; } v.reserve = Math.floor(rnd() * r / 500) * 500; return v; }
};
const bon = {
  ...alea,
  evt: (s, c) => { const p = { nova: 1, appelafi: 0, offreeclair: 0, essence: 0, ruth: 1, ordi: 0, cousin: 1, double: 1, amidoit: 0, diaspora: 1, mariage: 1, voisine: 0, telephone: 0, pluie: 1, collegue: 1, harcele: 1, cadenas: 0, algo: 0, impaye: 0, coupure: 1 }[s.evt]; return c.find(x => x.i === p) || c[0]; },
  act: (s, a) => {
    const h = id => a.find(x => x.id === id);
    if (s.nrj < 30) return ['repos'];
    if (s.jour === 1 && !s.comp.vente) return ['apprendre', 'vente'];
    const d = ['eclair', 'kodjo', 'afi'].find(k => { const d = M.dette(s, k); return d.solde > 0 && !d.accord && d.ech && d.ech.jour - s.jour <= 3; });
    if (d && h('nego') && s.actions === 0) return ['nego', d];
    if (h('pack')) return ['pack']; if (h('ia')) return ['ia']; return h('article') ? ['article'] : ['repos'];
  },
  nego: s => { const n = s.nego; if (n.contre !== null) return ['accepter']; if (!n.su) return ['ecouter']; if (!n.faits.nommer) return ['nommer']; const o = n.id === 'eclair' ? (s.cash >= 10000 ? 0 : 1) : 1; return ['proposer', o]; },
  soir: s => { let r = Math.max(0, s.cash - 3500); const v = {}; const al = (k, m) => { m = Math.max(0, Math.min(m, r, k === 'reserve' ? 1e9 : M.pourSolder(M.dette(s, k)))); v[k] = (v[k] || 0) + m; r -= m; };
    for (const d of s.dettes.filter(d => d.ech && d.ech.jour <= s.jour + 1)) al(d.id, d.ech.montant - d.ech.paye); if (s.reserve < 12000) al('reserve', 4000); for (const d of s.dettes.slice().sort((a, b) => b.taux - a.taux || a.solde - b.solde)) al(d.id, r); return v; }
};
const passif = { ...alea, evt: (s, c) => c[c.length - 1], act: () => ['repos'], soir: () => ({}) };
for (const [n, b, k] of [['hasard', alea, 20000], ['réfléchi', bon, 5000], ['passif', passif, 500]]) {
  const r = []; const ids = new Set(); let toit = 0;
  for (let g = 1; g <= k; g++) { const s = partie(g * 7919, b); r.push(s); s.vus.forEach(v => ids.add(v)); toit += s.drap.sansToit ? 1 : 0; }
  const d = r.map(s => M.totalDettes(s)).sort((a, b) => a - b), q = p => d[Math.floor(p * (d.length - 1))];
  const fins = {}; r.forEach(s => { const t = M.fin(s).t; fins[t] = (fins[t] || 0) + 1; });
  console.log(n, 'dette finale min/10/50/90/max', q(0), q(.1), q(.5), q(.9), q(1), '| patrimoine médian', r.map(M.patrimoine).sort((a, b) => a - b)[k >> 1], '| sans toit', (toit / k * 100).toFixed(1) + '%', JSON.stringify(fins), 'evts', ids.size + '/' + M.EVT.length, 'acquis moy', (r.reduce((t, s) => t + M.fin(s).acquis.length, 0) / k).toFixed(1));
}
const a = JSON.stringify(partie(42, bon)), b = JSON.stringify(partie(42, bon)); console.log('même graine, même partie :', a === b);
