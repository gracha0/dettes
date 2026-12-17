/* DEBTLESS — l'économie d'Aguéla. Tirée au sort à chaque vie, elle évolue seule, jour après jour.
   Aucune dépendance à l'écran ni au stockage. Le hasard part d'une graine gardée dans l'état. */
const Eco = (() => {
  const borne = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  function alea(s) { s.r = (s.r + 0x6D2B79F5) >>> 0; let t = s.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const entre = (s, a, b) => a + alea(s) * (b - a), pile = (s, p) => alea(s) < p, un = (s, l) => l[Math.floor(alea(s) * l.length)];
  const normale = s => (alea(s) + alea(s) + alea(s) + alea(s) - 2) * 1.22;
  const SECT = { ecrit: 'Rédaction', crea: 'Design', admin: 'Administration', tech: 'Technologie', ia: 'Services IA', commerce: 'Commerce', resto: 'Restauration', transport: 'Transport', immo: 'Immobilier' };
  /* sensibilité de chaque secteur : conjoncture, adoption de l'IA, carburant */
  const SENS = { ecrit: [.35, -.62, 0], crea: [.4, -.38, 0], admin: [.3, -.5, 0], tech: [.35, .25, 0], ia: [.3, 1.5, 0], commerce: [.8, .05, -.25], resto: [.55, 0, -.2], transport: [.5, .05, -.5], immo: [.7, 0, -.05] };
  const REGIMES = { essor: { c: .8, d: [35, 80], v: { stable: .7, ralenti: .3 }, n: 'La ville tourne à plein régime' }, stable: { c: .1, d: [30, 90], v: { essor: .4, ralenti: .6 }, n: 'L’activité est calme' }, ralenti: { c: -.4, d: [20, 50], v: { recession: .45, stable: .55 }, n: 'Les clients hésitent à dépenser' }, recession: { c: -1, d: [30, 75], v: { reprise: 1 }, n: 'Récession : tout le monde serre la ceinture' }, reprise: { c: .35, d: [25, 55], v: { essor: .55, stable: .45 }, n: 'Les affaires reprennent' } };
  /* chocs : e = effets multiplicatifs par secteur, prix = inflation ajoutée, car = carburant */
  const CHOCS = {
    ia_vague: { t: 'Une nouvelle IA bouscule les bureaux', r: 'On parle d’une IA qui écrirait mieux que tout le monde…', e: { ecrit: .72, admin: .75, crea: .88, ia: 1.35 }, d: [40, 90], ia: .12, si: e => e.ia < .85 },
    marche_num: { t: 'Les commandes en ligne explosent', r: 'Des clients étrangers chercheraient des gens d’ici.', e: { ecrit: 1.2, crea: 1.35, tech: 1.3, ia: 1.2, transport: 1.15 }, d: [30, 70] },
    carburant: { t: 'L’essence flambe', r: 'Les vendeurs d’essence font des réserves.', e: { transport: .82, commerce: .93 }, d: [20, 55], car: .45, prix: .03 },
    essence_bas: { t: 'L’essence redescend', r: 'Des bateaux seraient en route avec du carburant.', e: { transport: 1.15 }, d: [20, 40], car: -.3, prix: -.01, si: e => e.car > 1.15 },
    algo: { t: 'Les plateformes changent leurs règles', r: 'Les vues baissent sans explication chez plusieurs pages.', e: { ecrit: .78, crea: .84, commerce: .94 }, d: [20, 45] },
    reglement: { t: 'Nouvelle taxe sur les petits commerces', r: 'La mairie compterait les étals depuis lundi.', e: { commerce: .88, resto: .9 }, d: [40, 80], taxe: .04 },
    coupures: { t: 'Coupures de courant tous les jours', r: 'La centrale ferait du bruit, dit-on.', e: { tech: .82, ia: .85, resto: .9 }, d: [12, 30], coup: 1 },
    techno: { t: 'Le paiement mobile devient gratuit', r: 'Un opérateur préparerait une annonce.', e: { commerce: 1.18, tech: 1.15, transport: 1.08 }, d: [35, 70] },
    recolte: { t: 'Bonne récolte : les prix baissent', r: 'Les camions arrivent pleins du nord.', e: { resto: 1.14 }, d: [25, 45], prix: -.035 },
    port: { t: 'Le port est bloqué, les importations manquent', r: 'Trois bateaux attendent au large sans décharger.', e: { commerce: .8, tech: .9 }, d: [15, 40], prix: .05 },
    fete: { t: 'Saison des fêtes', r: 'Les couturiers refusent déjà des commandes.', e: { commerce: 1.4, resto: 1.35, transport: 1.2 }, d: [12, 22] },
    chantier: { t: 'Un grand chantier démarre en ville', r: 'On mesure des terrains derrière la gare.', e: { immo: 1.35, resto: 1.15, transport: 1.12 }, d: [50, 110] },
    investisseurs: { t: 'Des investisseurs ouvrent des bureaux', r: 'Des gens en costume visitent la Tour Horizon.', e: { tech: 1.25, admin: 1.2, immo: 1.15, ia: 1.15 }, d: [40, 80] },
    greve: { t: 'Grève des transporteurs', r: 'Les chauffeurs se réunissent ce soir.', e: { transport: .55, commerce: .88 }, d: [5, 14] }
  };
  const impact = c => Object.entries(CHOCS[c].e).sort((a, b) => Math.abs(b[1] - 1) - Math.abs(a[1] - 1)).slice(0, 2).map(([k, v]) => `${SECT[k]} ${v > 1 ? '↑' : '↓'}`).join(', ');

  function nouvelle(s) {
    const e = { jour: 0, regime: un(s, ['stable', 'ralenti', 'reprise', 'stable']), fin: 0, c: 0, ia: entre(s, .1, .28), iaV: entre(s, .004, .013), car: entre(s, .95, 1.1), prix: 1, infl: entre(s, .02, .07), taux: entre(s, .009, .016), coup: 0, taxe: 0, sect: {}, chocs: [], rumeurs: [], fonds: 1000, terrain: 1 };
    e.fin = Math.round(entre(s, 20, 60)); e.c = REGIMES[e.regime].c;
    /* chaque vie a ses secteurs porteurs, que le joueur ne connaît pas */
    for (const k in SECT) e.sect[k] = { d: entre(s, .8, 1.12), v: 0, fond: entre(s, .82, 1.2), conc: entre(s, .8, 1.15), h: [] };
    e.prochain = Math.round(entre(s, 6, 13)); return e;
  }
  function lancerRumeur(s, j) {
    const e = s.eco, l = Object.keys(CHOCS).filter(k => (!CHOCS[k].si || CHOCS[k].si(e)) && !e.chocs.some(c => c.id === k) && !e.rumeurs.some(r => r.id === k)); const id = un(s, l);
    e.rumeurs.push({ id, jour: j + Math.round(entre(s, 3, 7)), vraie: pile(s, .72) }); return id;
  }
  /* une journée d'économie. Rend les nouvelles du jour. */
  function avancer(s, j) {
    const e = s.eco, n = []; e.jour = j;
    if (j >= e.fin) { const v = REGIMES[e.regime].v; let q = alea(s), k = null; for (const x in v) { k = x; if ((q -= v[x]) <= 0) break; } e.regime = k; e.fin = j + Math.round(entre(s, ...REGIMES[k].d)); n.push({ t: REGIMES[k].n, g: 1 }); }
    e.c += (REGIMES[e.regime].c - e.c) * .06 + normale(s) * .012;
    e.ia = borne(e.ia + e.iaV * e.ia * (1 - e.ia) * 3 * entre(s, .4, 1.6), 0, 1);
    e.car = Math.max(.6, e.car + (1.02 - e.car) * .008 + normale(s) * .008);
    e.infl += (.045 - e.infl) * .01 + (e.car - 1) * .0012 + normale(s) * .0012; e.infl = borne(e.infl, -.05, .25); e.prix *= 1 + e.infl / 360 * 2.2;
    e.taux += ((.007 + Math.max(0, e.infl) * .09) - e.taux) * .02;
    if (j >= e.prochain) { const id = lancerRumeur(s, j); n.push({ t: CHOCS[id].r, rum: 1 }); e.prochain = j + Math.round(entre(s, 7, 19)); }
    for (const r of e.rumeurs.filter(r => r.jour <= j)) { e.rumeurs.splice(e.rumeurs.indexOf(r), 1); if (!r.vraie) continue; const C = CHOCS[r.id], f = entre(s, .6, 1.35); e.chocs.push({ id: r.id, f, fin: j + Math.round(entre(s, ...C.d)), deb: j }); if (C.car) e.car *= 1 + C.car * f; if (C.prix) e.prix *= 1 + C.prix * f; if (C.ia) e.ia = borne(e.ia + C.ia * f, 0, 1); n.push({ t: C.t, g: 1, i: impact(r.id), id: r.id }); }
    e.chocs = e.chocs.filter(c => c.fin > j); e.coup = e.chocs.some(c => CHOCS[c.id].coup) ? 1 : 0; e.taxe = e.chocs.reduce((t, c) => t + (CHOCS[c.id].taxe || 0) * c.f, 0);
    for (const k in e.sect) {
      const q = e.sect[k], S = SENS[k]; let but = q.fond * (1 + e.c * S[0] * .42) * (1 + (e.ia - .2) * S[1] * .8) * (1 + (e.car - 1) * S[2]);
      for (const c of e.chocs) { const m = CHOCS[c.id].e[k]; if (m) but *= 1 + (m - 1) * c.f; }
      q.v = q.v * .86 + (but - q.d) * .022 + normale(s) * .008; q.d = borne(q.d + q.v, .22, 2.4);
      q.conc = borne(q.conc + (q.d - q.conc) * .006 + normale(s) * .006, .5, 2);   /* un secteur qui gagne attire du monde */
      if (j % 2 === 0) { q.h.push(+q.d.toFixed(2)); if (q.h.length > 30) q.h.shift(); } if (pile(s, .003)) q.fond = borne(q.fond * entre(s, .75, 1.35), .5, 1.6);
    }
    e.fonds *= 1 + .0004 + e.c * .0011 + normale(s) * .011; e.terrain *= 1 + .00035 + (e.sect.immo.d - 1) * .0012 + normale(s) * .002;
    return n;
  }
  const achat = e => borne(1 + e.c * .22 - Math.max(0, e.infl - .05) * 1.2, .55, 1.4);
  const tendance = q => q.h.length < 4 ? 0 : q.d - q.h[Math.max(0, q.h.length - 5)];
  return { SECT, CHOCS, REGIMES, nouvelle, avancer, achat, tendance, alea, entre, pile, un, normale, borne };
})();
if (typeof module !== 'undefined') module.exports = Eco;
