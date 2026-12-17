/* DEBTLESS — moteur de jeu. Aucune dépendance à l'interface ni au stockage.
   Tout l'état est un objet JSON ; le hasard vient d'une graine enregistrée dans l'état.
   Invariant : variation du patrimoine net = somme des résultats du journal. */
const Moteur = (() => {
  const JOURS = 7;
  const borne = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const a5 = v => Math.round(v / 5) * 5;
  const a100 = v => Math.round(v / 100) * 100;

  const PALIERS = [
    { seuil: 200000, id: 'toit', nom: 'Le toit de Bio', effet: 'Un coin au frais pour dormir : +5 énergie chaque nuit.' },
    { seuil: 160000, id: 'cyber', nom: 'Le cybercafé', effet: 'Apprendre ne te coûte plus rien.' },
    { seuil: 120000, id: 'stand', nom: 'La rue du Marché', effet: 'Nouvelle action : tenir un stand, payé le jour même.' },
    { seuil: 60000, id: 'place', nom: 'La grande place', effet: 'Les commerçants te reconnaissent : +10 réputation.' }
  ];

  function nouveau(graine, perso) {
    return {
      v: 1, graine, r: graine >>> 0, jour: 1, phase: 'matin', perso: perso || { nom: 'Sèna', look: 0, tenue: 0 },
      cash: 22000, reserve: 0, equip: 102000,
      creances: [{ nom: 'Nova', quoi: 'dernière facture', montant: 35000, jour: 4 }],
      dettes: [
        { id: 'afi', nom: 'Tante Afi', solde: 60000, taux: 0, ech: { jour: 5, montant: 30000, paye: 0 } },
        { id: 'eclair', nom: 'Prêt Éclair', solde: 90000, taux: .02, ech: { jour: 3, montant: 25000, paye: 0 } },
        { id: 'kodjo', nom: 'M. Kodjo', solde: 80000, taux: 0, ech: { jour: 6, montant: 40000, paye: 0 } }
      ],
      nrj: 70, rep: 50, pro: 55,
      comp: { ecriture: 2, ia: 0, vente: 0, nego: 0 },
      eco: { redaction: .9, ia: 1, prix: 1 },
      drap: {}, vus: [], paliers: [], journal: [], evt: null, actions: 0, nego: null, infos: [], bilans: [], fini: false
    };
  }

  /* hasard reproductible (mulberry32) */
  function alea(s) {
    s.r = (s.r + 0x6D2B79F5) >>> 0; let t = s.r;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const totalDettes = s => s.dettes.reduce((t, d) => t + d.solde, 0);
  const totalCreances = s => s.creances.reduce((t, c) => t + c.montant, 0);
  const patrimoine = s => s.cash + s.reserve + s.equip + totalCreances(s) - totalDettes(s);
  const dette = (s, id) => s.dettes.find(d => d.id === id);

  /* écriture unique : cash = trésorerie, res = résultat (gagné ou perdu) */
  function ecrire(s, type, nom, cash, res) { s.journal.push({ j: s.jour, type, nom, cash, res }); }

  const gagner = (s, nom, m) => { m = a5(m); s.cash += m; ecrire(s, 'revenu', nom, m, m); return m; };
  const facturer = (s, nom, quoi, m, delai) => {
    m = a5(m); s.creances.push({ nom, quoi, montant: m, jour: s.jour + delai }); ecrire(s, 'facture', nom + ', ' + quoi, 0, m); return m;
  };
  function depenser(s, nom, m, urgence) {
    m = a5(m); let duCash = Math.min(s.cash, m), duRes = 0;
    if (duCash < m && urgence) { duRes = Math.min(s.reserve, m - duCash); s.reserve -= duRes; }
    s.cash -= duCash; const p = duCash + duRes; if (p) ecrire(s, 'depense', nom, -p, -p); return p;
  }
  function emprunter(s, id, recu, du, nom) {
    const d = dette(s, id); s.cash += recu; d.solde += du; ecrire(s, 'emprunt', nom, recu, recu - du);
  }
  function alourdir(s, id, m, nom) { dette(s, id).solde += m; ecrire(s, 'interet', nom, 0, -m); }
  function alleger(s, id, m, nom) { const d = dette(s, id); m = Math.min(m, d.solde); d.solde -= m; ecrire(s, 'troc', nom, 0, m); solde0(s, d); return m; }
  function solde0(s, d) {
    if (d.solde <= 0) { d.solde = 0; d.ech = null; if (!s.drap['solde_' + d.id]) { s.drap['solde_' + d.id] = s.jour; (s.drap.ordre = s.drap.ordre || []).push(d.id); } }
  }
  const pourSolder = d => d.remise ? a5(d.solde * (1 - d.remise)) : d.solde;
  function rembourser(s, id, m) {
    const d = dette(s, id); m = Math.min(m, s.cash, pourSolder(d)); if (m <= 0) return 0;
    const solde = m >= pourSolder(d), gain = solde ? d.solde - m : 0;
    s.cash -= m; d.solde -= m + gain; if (d.ech) d.ech.paye += m;
    ecrire(s, 'dette', 'Remboursé à ' + d.nom, -m, gain); solde0(s, d); return m;
  }
  const epargner = (s, m) => { m = Math.min(m, s.cash); s.cash -= m; s.reserve += m; if (m > 0) s.drap.epargne = (s.drap.epargne || 0) + 1; return m; };
  const retirer = (s, m) => { m = Math.min(m, s.reserve); s.reserve -= m; s.cash += m; return m; };
  const bouge = (s, o) => { for (const k of ['nrj', 'rep', 'pro']) if (o[k]) s[k] = borne(s[k] + o[k]); };
  const tirage = (s, p) => alea(s) < p;
  const coutVie = s => a100((s.drap.provisions ? 1900 : 2500 * s.eco.prix));

  /* ---------- actions de la journée ---------- */
  const fatigue = s => s.nrj < 30 ? .75 : 1;
  const perf = s => s.perf || 1;
  const qualite = s => perf(s) * fatigue(s) * (s.drap.ordiMalade ? .7 : 1);
  const prix = {
    article: s => a100(9500 * s.eco.redaction * qualite(s)),
    ia: s => a100(9000 * s.eco.ia * (1 + .25 * (s.comp.ia - 1)) * qualite(s)),
    pack: s => a100((15000 + 2500 * s.comp.ia + 1500 * (s.comp.vente - 1)) * qualite(s))
  };
  const chancePack = s => borne(.22 + s.rep * .004 + s.comp.vente * .1 + (s.drap.piste || 0) * .1 - (s.drap.offre || 0) * .12 + (perf(s) - 1) * .7, .08, .95);
  const chanceRelance = s => Math.min(.95, .35 + s.rep * .003 + s.comp.nego * .15);
  const coutApp = (s, c) => s.paliers.includes('cyber') ? 0 : c;

  const ACTIONS = [
    { id: 'article', lieu: 'Économie numérique', nom: 'Rédiger des articles', nrj: -25,
      det: s => `${f(prix.article(s))}, payés dans 2 jours`,
      f: s => { const m = facturer(s, 'Plateforme', 'articles', prix.article(s), 2); bouge(s, { rep: 1 }); return `Trois articles livrés. ${f(m)} arriveront dans 2 jours. Le tarif, lui, baisse un peu plus chaque matin.`; } },
    { id: 'ia', lieu: 'Économie numérique', nom: 'Corriger des textes d’IA', nrj: -20, si: s => s.comp.ia > 0,
      det: s => `${f(prix.ia(s))}, payés demain`,
      f: s => { const m = facturer(s, 'Agence', 'relecture IA', prix.ia(s), 1); s.drap.pivot = 1; bouge(s, { rep: 2 }); return `La machine écrit vite, toi tu écris juste. ${f(m)} demain, pour moitié moins de temps.`; } },
    { id: 'pack', lieu: 'Quartier des affaires', nom: 'Vendre une offre complète', nrj: -25, si: s => s.comp.vente > 0,
      det: s => `${f(prix.pack(s))}, moitié d’avance · ${pc(chancePack(s))} de chances`,
      f: s => {
        if (tirage(s, chancePack(s))) {
          const m = prix.pack(s), av = a5(m / 2); gagner(s, 'Acompte, offre complète', av); facturer(s, 'Commerce', 'solde de l’offre', m - av, 2);
          s.drap.offre = (s.drap.offre || 0) + 1; s.drap.piste = 0; bouge(s, { rep: 5 });
          return `Affaire conclue. Tu n’as pas vendu des heures, mais un problème réglé : ${f(av)} d’acompte ce soir, le reste dans 2 jours.`;
        }
        s.drap.piste = Math.min(2, (s.drap.piste || 0) + 1); bouge(s, { rep: 1 });
        return 'Pas cette fois. Mais la patronne garde ton numéro et te donne un autre contact : tes chances montent pour le prochain essai.';
      } },
    { id: 'marche', lieu: 'Grand marché', nom: 'Décharger au marché', nrj: -30,
      det: () => '5 500 F en main ce soir', si: s => !s.paliers.includes('stand'),
      f: s => { gagner(s, 'Journée au marché', a100(5500 * perf(s))); bouge(s, { pro: 2 }); return 'Des sacs, du soleil, des blagues. L’argent dans ta main, sans facture et sans attente.'; } },
    { id: 'stand', lieu: 'Rue du Marché', nom: 'Tenir un stand', nrj: -25, si: s => s.paliers.includes('stand'),
      det: s => `${f(a100(9000 * perf(s) * (.8 + s.rep / 250)))} en main ce soir`,
      f: s => { const m = gagner(s, 'Stand au marché', a100(9000 * perf(s) * (.8 + s.rep / 250))); bouge(s, { rep: 2 }); return `L’eau a libéré la rue et les clients sont revenus. ${f(m)} en une demi-journée.`; } },
    { id: 'livraison', lieu: 'Station', nom: 'Livrer des colis', nrj: -25, det: () => 'environ 6 000 F ce soir',
      f: s => { gagner(s, 'Livraisons', a100(6000 * perf(s))); bouge(s, { pro: 1 }); return 'Tous les colis sont arrivés. Dossou te paie ta part sur-le-champ.'; } },
    { id: 'nego', lieu: 'Quartier financier', nom: 'Négocier une dette', nrj: -15, si: s => s.dettes.some(d => d.solde > 0 && !d.accord),
      det: () => 'Un face-à-face pour changer les conditions', special: 'nego' },
    { id: 'apprendre', lieu: 'Pôle formation', nom: 'Apprendre', nrj: -15, si: s => s.comp.ia < 3 || s.comp.vente < 3 || s.comp.nego < 3,
      det: s => s.paliers.includes('cyber') ? 'IA, vente ou négociation · gratuit' : 'IA, vente ou négociation · 0 à 4 000 F', special: 'apprendre' },
    { id: 'relance', lieu: 'Téléphone', nom: 'Relancer un client', nrj: -10, si: s => s.creances.some(c => c.jour > s.jour && !c.piege),
      det: s => `Être payé tout de suite · ${pc(chanceRelance(s))} de chances`,
      f: s => {
        const c = s.creances.filter(c => c.jour > s.jour && !c.piege).sort((a, b) => b.montant - a.montant)[0];
        if (tirage(s, chanceRelance(s))) { encaisser(s, c); s.drap.relance = 1; return `Un message court, poli, avec le montant et le numéro Mobile Money. ${c.nom} paie ${f(c.montant)} dans l’heure.`; }
        return `${c.nom} a lu et n’a pas répondu. L’argent reste prévu pour le jour ${c.jour}.`;
      } },
    { id: 'proche', lieu: 'Quartier résidentiel', nom: 'Passer voir les tiens', nrj: -5, si: s => s.cash >= 1000,
      det: () => 'Transport : 1 000 F · un contact peut en sortir',
      f: s => { depenser(s, 'Transport', 1000); bouge(s, { pro: 12 }); if (tirage(s, .5)) { s.drap.piste = Math.min(2, (s.drap.piste || 0) + 1); return 'Entre deux plats, un oncle glisse le nom d’une commerçante qui cherche quelqu’un. Ta prochaine vente a plus de chances d’aboutir.'; } return 'Personne n’a parlé d’argent. Tu repars avec un plat emballé et le cœur moins lourd.'; } },
    { id: 'repos', lieu: 'Chez toi', nom: 'Souffler', nrj: 35, det: () => 'Récupérer pour mieux travailler', f: () => 'Téléphone en silencieux, rideau tiré. Le problème est toujours là, mais tu le regardes avec les yeux ouverts.' }
  ];
  const FORMATIONS = [
    { id: 'ia', nom: 'Intelligence artificielle', cout: 4000, det: 'Ouvre la relecture de textes d’IA, puis la paie mieux.' },
    { id: 'vente', nom: 'Vente', cout: 2000, det: 'Ouvre l’offre complète, puis augmente tes chances.' },
    { id: 'nego', nom: 'Négociation', cout: 0, det: 'Meilleur départ dans chaque face-à-face, relances plus efficaces.' }
  ];
  const actionsDispo = s => ACTIONS.filter(a => !a.si || a.si(s)).map(a => ({ ...a, detail: a.det(s), possible: s.nrj + a.nrj >= 0 }));

  function agir(s, id, arg, p) { s.perf = p || 1; const r = agir0(s, id, arg); delete s.perf; return r; }
  function agir0(s, id, arg) {
    const a = ACTIONS.find(x => x.id === id); if (!a || s.nrj + a.nrj < 0) return null;
    if (id === 'nego') { ouvrirNego(s, arg); bouge(s, { nrj: a.nrj }); s.actions++; return ''; }
    let txt;
    if (id === 'apprendre') {
      const fo = FORMATIONS.find(x => x.id === arg), c = coutApp(s, fo.cout); if (s.cash < c || s.comp[arg] >= 3) return null;
      if (c) depenser(s, 'Formation ' + fo.nom, c); s.comp[arg]++; s.drap.appris = 1;
      txt = { ia: ['Tu apprends à diriger la machine au lieu de courir contre elle.', 'Tu sais maintenant repérer ce qu’elle invente. C’est ça qu’on te paie.'], vente: ['Première leçon : on n’achète pas un texte, on achète des clients en plus.', 'Tu sais chiffrer le problème avant d’annoncer ton prix.'], nego: ['Première leçon : se taire au bon moment.', 'Tu entends maintenant ce que les gens craignent derrière ce qu’ils demandent.'] }[arg][Math.min(1, s.comp[arg] - 1)] + ` ${fo.nom} : niveau ${s.comp[arg]}.`;
      bouge(s, { nrj: a.nrj });
    } else { const n = a.nrj; txt = a.f(s); bouge(s, { nrj: n }); }
    s.actions++; return txt;
  }
  function encaisser(s, c) {
    s.creances.splice(s.creances.indexOf(c), 1); s.cash += c.montant; ecrire(s, 'encaissement', c.nom + ', ' + c.quoi, c.montant, 0);
  }

  /* ---------- négociation ---------- */
  const CREANCIERS = {
    afi: { conf: 5, tens: 3, ouvre: 'Ah, tu te souviens que j’existe.', besoin: 'C’est mon tour de tontine au jour 5. Sans ces sous, j’ai honte devant les autres. Et tu ne m’appelles même plus.',
      nommer: 'On dirait que c’est mon silence qui t’a blessée, plus que l’argent.', nommerOk: 'Voilà. Enfin quelqu’un qui comprend.', pousser: 'Tante, je fais ce que je peux !', pousserR: 'Ce n’est pas à moi qu’on crie dessus.', silenceOk: 'Bon… on peut trouver un arrangement.', silenceKo: 'Tu es toujours là ? Parle !',
      offres: [
        { t: '15 000 F avant le jour 5, le reste après la tontine', seuil: 4, fit: 1, ok: s => { dette(s, 'afi').ech = { jour: Math.max(s.jour, 5), montant: 15000, paye: 0 }; }, ct: '20 000 F au lieu de 15 000 F', cf: s => { dette(s, 'afi').ech = { jour: Math.max(s.jour, 5), montant: 20000, paye: 0 }; } },
        { t: 'Je tiens ta boutique une matinée, contre 15 000 F de dette en moins', seuil: 5, fit: 1, nrj: 1, ok: s => { alleger(s, 'afi', 15000, 'Matinée à la boutique de Tante Afi'); bouge(s, { nrj: -15, pro: 8 }); s.drap.troc = 1; }, ct: '10 000 F de moins, pas 15 000 F', cf: s => { alleger(s, 'afi', 10000, 'Matinée à la boutique de Tante Afi'); bouge(s, { nrj: -15, pro: 5 }); s.drap.troc = 1; } },
        { t: 'Efface la moitié, on est en famille', seuil: 10, fit: 0, ok: s => { alleger(s, 'afi', 30000, 'Remise de Tante Afi'); bouge(s, { pro: -15 }); }, ct: 'Pas un franc de moins, mais je t’attends jusqu’au jour 7', cf: s => { dette(s, 'afi').ech = { jour: Math.max(s.jour, 7), montant: 30000, paye: 0 }; } }
      ] },
    kodjo: { conf: 3, tens: 5, ouvre: 'Deux mois de loyer. J’écoute.', besoin: 'J’ai deux logements vides depuis mars. Personne n’appelle. Alors les retards, je ne peux plus.',
      nommer: 'On dirait que ce qui vous pèse, c’est de ne pas savoir quand l’argent rentre.', nommerOk: 'Exactement. Je veux du prévisible.', pousser: 'Vous savez bien que personne d’autre ne louera ici.', pousserR: 'Ah oui ? J’ai déjà un cadenas dans la voiture.', silenceOk: 'Hmm. Faites-moi une proposition sérieuse.', silenceKo: 'Je n’ai pas toute la journée.',
      offres: [
        { t: '20 000 F le jour 6, puis 10 000 F chaque semaine', seuil: 3, fit: 1, ok: s => { dette(s, 'kodjo').ech = { jour: Math.max(s.jour, 6), montant: 20000, paye: 0 }; }, ct: '30 000 F le jour 6, et on étale le reste', cf: s => { dette(s, 'kodjo').ech = { jour: Math.max(s.jour, 6), montant: 30000, paye: 0 }; } },
        { t: 'J’écris et je diffuse vos annonces, contre 20 000 F de loyer', seuil: 5, fit: 1, nrj: 1, ok: s => { alleger(s, 'kodjo', 20000, 'Annonces pour M. Kodjo'); bouge(s, { nrj: -15, rep: 5 }); s.drap.troc = 1; }, ct: '12 000 F pour les annonces', cf: s => { alleger(s, 'kodjo', 12000, 'Annonces pour M. Kodjo'); bouge(s, { nrj: -15, rep: 4 }); s.drap.troc = 1; } },
        { t: 'Laissez-moi un mois sans rien payer', seuil: 10, fit: 0, ok: s => { dette(s, 'kodjo').ech = null; }, ct: 'Un jour de plus, pas un mois', cf: s => { dette(s, 'kodjo').ech = { jour: Math.max(s.jour, 7), montant: 40000, paye: 0 }; } }
      ] },
    eclair: { conf: 2, tens: 5, ouvre: 'Service recouvrement, Cédric. Vous payez maintenant ?', besoin: 'Entre nous, je suis noté sur ce que je récupère cette semaine. Peu, mais tout de suite, ça m’arrange.',
      nommer: 'On dirait qu’on vous met la pression autant que vous me la mettez.', nommerOk: '… Vous êtes la première personne à le dire aujourd’hui.', pousser: 'Écrire à mes contacts, c’est du harcèlement. Je garde les captures.', pousserR: 'Attendez. Pas la peine d’en arriver là.', pousserFort: 1, silenceOk: 'Allô ? Bon. Je peux regarder ce que le système accepte.', silenceKo: 'Je vous rappelle toutes les heures, alors.',
      offres: [
        { t: '10 000 F ce soir et vous arrêtez les intérêts', seuil: 3, fit: 1, cash: 10000, ok: s => { rembourser(s, 'eclair', 10000); const d = dette(s, 'eclair'); d.taux = 0; if (d.ech) d.ech = { jour: Math.max(s.jour, 6), montant: 20000, paye: 0 }; s.drap.gel = s.jour; }, ct: 'Intérêts divisés par deux, pas arrêtés', cf: s => { rembourser(s, 'eclair', 10000); const d = dette(s, 'eclair'); d.taux = .01; if (d.ech) d.ech = { jour: Math.max(s.jour, 6), montant: 20000, paye: 0 }; } },
        { t: 'Je solde tout avant la fin de la semaine, avec 20 % de remise', seuil: 4, fit: 1, ok: s => { dette(s, 'eclair').remise = .2; }, ct: '10 % de remise, pas 20 %', cf: s => { dette(s, 'eclair').remise = .1; } },
        { t: 'Échéance unique de 10 000 F le jour 7', seuil: 6, fit: 0, ok: s => { dette(s, 'eclair').ech = { jour: Math.max(s.jour, 7), montant: 10000, paye: 0 }; }, ct: '18 000 F le jour 6', cf: s => { dette(s, 'eclair').ech = { jour: Math.max(s.jour, 6), montant: 18000, paye: 0 }; } }
      ] }
  };
  const dater = (s, t) => t.replace(/jour (\d)/g, (_, n) => 'jour ' + Math.max(s.jour, +n));
  function ouvrirNego(s, id) {
    const c = CREANCIERS[id];
    s.nego = { id, conf: c.conf + s.comp.nego * 2, tens: c.tens + (s.drap['manque_' + id] ? 1 : 0), bonus: 0, tours: 5, su: 0, faits: {}, dit: c.ouvre, contre: null, fin: null };
  }
  function jouerNego(s, coup, i) {
    const n = s.nego, c = CREANCIERS[n.id]; if (!n || n.fin) return;
    const deja = n.faits[coup] || 0; n.faits[coup] = deja + 1;
    if (coup === 'ecouter') { if (!n.su) { n.su = 1; n.conf += 2; n.tens -= 1; n.dit = s.drap.manque_afi && n.id === 'afi' ? 'Mon tour de tontine est passé sans tes sous. J’ai eu honte devant les autres. Et tu ne m’appelles même plus.' : c.besoin; } else { n.tens += 1; n.dit = 'Je te l’ai déjà dit. Alors ?'.replace('te ', n.id === 'afi' ? 'te ' : 'vous '); } }
    else if (coup === 'nommer') { if (!deja && (n.su || s.comp.nego)) { n.tens -= 3; n.conf += 1; n.dit = c.nommerOk; s.drap.nommer = 1; } else if (!deja) { n.tens -= 1; n.dit = 'Peut-être. Et donc ?'; } else { n.tens += 1; n.dit = 'Les belles phrases, ça va un moment.'; } }
    else if (coup === 'silence') { if (!deja && n.conf >= 5) { n.bonus += 2; n.dit = c.silenceOk; s.drap.silence = 1; } else { n.tens += 1; n.dit = c.silenceKo; } }
    else if (coup === 'pousser') { if (c.pousserFort && !deja) { n.bonus += 3; n.tens += 1; } else { n.bonus += 1; n.tens += 3; n.conf -= 1; } n.dit = c.pousserR; }
    else if (coup === 'proposer') {
      const o = c.offres[i], e = score(s, o);
      if (e >= o.seuil) { o.ok(s); conclure(s, dater(s, o.t), 'D’accord. On fait comme ça.'); return; }
      if (e >= o.seuil - 3) { n.contre = i; n.dit = `${dater(s, o.ct)}. C’est ma limite.`; return; }
      n.tens += 2; n.dit = 'Non. Ça, ce n’est pas possible.';
    }
    else if (coup === 'accepter') { const o = c.offres[n.contre]; o.cf(s); conclure(s, dater(s, o.ct), 'Bien. On se comprend.'); return; }
    else if (coup === 'refuser') { n.contre = null; n.tens += 1; n.dit = 'Alors trouvez mieux.'; if (n.id === 'afi') n.dit = 'Alors trouve mieux.'; }
    n.tens = borne(n.tens, 0, 10); n.conf = borne(n.conf, 0, 10); n.tours--;
    if (n.tours <= 0 || n.tens >= 10) { n.fin = { ok: 0, t: n.tens >= 10 ? 'La discussion a tourné court.' : 'Le temps est écoulé, sans accord.' }; s.drap['manque_' + n.id] = 1; }
  }
  const score = (s, o) => s.nego.conf - s.nego.tens + s.nego.bonus + (o.fit && s.nego.su ? 2 : 0);
  const chanceOffre = (s, i) => { const o = CREANCIERS[s.nego.id].offres[i], e = score(s, o); return { possible: !o.cash || s.cash >= o.cash, niveau: e >= o.seuil ? 'Devrait passer' : e >= o.seuil - 3 ? 'Contre-offre probable' : 'Refus probable', n: e >= o.seuil ? 2 : e >= o.seuil - 3 ? 1 : 0 }; };
  function conclure(s, t, dit) { const n = s.nego; dette(s, n.id).accord = t; n.dit = dit; n.fin = { ok: 1, t }; s.drap.accords = (s.drap.accords || 0) + 1; bouge(s, { rep: 3 }); }

  /* ---------- événements ---------- */
  const EVT = [
    { id: 'nova', j: 1, m: 'matin', qui: 'lawson', lieu: 'Message de Mme Lawson, agence Nova', t: 'Ton plus gros client',
      x: 'Bonjour. À partir d’aujourd’hui, nos textes sont générés par une IA. Merci pour ces trois années. Ta dernière facture de 35 000 F sera réglée au jour 4.',
      c: [
        { t: 'Demander un paiement plus rapide, avec calme', f: s => { s.creances[0].jour = 2; bouge(s, { rep: 1 }); return 'Elle est gênée et avance le virement au jour 2. Demander ne coûte rien, et tu as demandé.'; } },
        { t: 'Proposer de corriger les textes de l’IA', f: s => { s.comp.ia++; bouge(s, { nrj: -10 }); return '« Envoie-moi un essai. » Tu passes deux heures à repérer ce que la machine invente. Tu viens d’apprendre un métier qui n’existait pas. IA : niveau 1.'; } },
        { t: 'Dire ce que tu as sur le cœur', f: s => { s.creances[0].jour = 5; bouge(s, { rep: -8, nrj: 8 }); return 'Ça soulage, une minute. Le virement glisse au jour 5, et Mme Lawson connaît beaucoup de monde.'; } }
      ] },
    { id: 'appelafi', j: 1, m: 'soir', qui: 'afi', lieu: 'Chez toi, le téléphone sonne', t: 'Tante Afi',
      x: 'Mon enfant, c’est moi. Les 60 000 F, tu te souviens ? Je ne te mets pas la pression. Mais quand même.',
      c: [
        { t: 'Lui dire la vérité sur ta situation', f: s => { bouge(s, { pro: 8 }); s.drap.verite = 1; return 'Un long silence. « Pourquoi tu n’as rien dit ? » La dette ne bouge pas, mais tu ne la portes plus en cachette.'; } },
        { t: 'Promettre de payer demain', f: s => { bouge(s, { pro: -5, nrj: 5 }); return 'Elle raccroche, contente. Toi, tu sais déjà que demain ne suffira pas. Une promesse est aussi une dette.'; } },
        { t: 'Laisser sonner', f: s => { bouge(s, { pro: -8 }); return 'L’écran s’éteint. Trois appels manqués. Le silence coûte plus cher qu’il n’en a l’air.'; } }
      ] },
    { id: 'offreeclair', j: 2, m: 'soir', qui: 'cedric', lieu: 'Notification, Prêt Éclair', t: '15 000 F tout de suite ?',
      x: 'Bonne nouvelle ! Vous avez droit à 15 000 F en 2 minutes sur votre Mobile Money. Un seul clic.',
      c: [
        { t: 'Lire les conditions', f: s => { bouge(s, { nrj: -3 }); s.drap.conditions = 1; return 'Il faudrait rendre 19 000 F, plus 2 % par jour. Pour un prêt « gratuit », c’est cher. Tu fermes l’écran.'; } },
        { t: 'Accepter', sub: '+15 000 F maintenant, +19 000 F de dette', f: s => { emprunter(s, 'eclair', 15000, 19000, 'Nouveau prêt Éclair'); s.drap.reprêt = 1; return 'Le bip du Mobile Money est agréable. L’eau, elle, vient de remonter d’un cran.'; } },
        { t: 'Bloquer les notifications', f: s => { bouge(s, { nrj: 5 }); return 'Le silence revient. La dette est toujours là, mais elle a arrêté de te parler en permanence.'; } }
      ] },
    { id: 'essence', j: 3, m: 'matin', qui: 'radio', lieu: 'Radio Lagune, 6 h 30', t: 'L’essence augmente de 30 %',
      x: 'Les bateaux restent au large et les pompes ferment. Transport, gari, tomates : tout va suivre avant ce soir.',
      avant: s => { s.eco.prix = 1.35; },
      c: [
        { t: 'Faire des provisions avant la hausse', sub: '−5 000 F', cout: 5000, f: s => { depenser(s, 'Provisions', 5000); s.drap.provisions = 1; return 'Riz, huile, gari, au prix d’hier. Tes journées te coûteront 1 900 F au lieu de 3 400 F jusqu’à la fin de la semaine.'; } },
        { t: 'Prévenir les commerçantes et proposer une affiche de prix', si: s => s.comp.vente > 0 || s.rep >= 52, f: s => { gagner(s, 'Affiches de prix', 6000); bouge(s, { nrj: -12, rep: 4 }); return 'Elles changent toutes leurs prix aujourd’hui. Toi, tu écris vite et bien. 6 000 F avant midi.'; } },
        { t: 'Faire avec', f: s => { bouge(s, { nrj: -3 }); return 'Tu compteras chaque trajet. La vie coûte maintenant 3 400 F par jour.'; } }
      ] },
    { id: 'harcele', si: s => s.drap.manque_eclair_ech && !s.vus.includes('harcele'), prio: 1, m: 'matin', qui: 'bio', lieu: 'Ton ami Bio t’écrit', t: 'Ils ont écrit à tout le monde',
      x: 'Dis, j’ai reçu un message bizarre. Il dit que tu es une personne « en fuite ». Ma mère aussi. C’est quoi, ça ?',
      c: [
        { t: 'Écrire à tous tes contacts pour expliquer', f: s => { bouge(s, { pro: 8, rep: 4, nrj: -8 }); return 'Tu écris avant eux, simplement. Trois personnes répondent : « Moi aussi, ils m’ont fait ça. »'; } },
        { t: 'Garder les captures et les signaler', f: s => { s.drap.captures = 1; bouge(s, { nrj: -4 }); dette(s, 'eclair').solde > 6000 && alleger(s, 'eclair', 6000, 'Pénalité annulée'); return 'Le dossier est net, avec dates et numéros. Prêt Éclair annule la pénalité de 6 000 F sans commentaire.'; } },
        { t: 'Ne rien dire', f: s => { bouge(s, { pro: -6 }); return 'Bio n’insiste pas. Sa mère non plus. C’est ce qui fait mal.'; } }
      ] },
    { id: 'ruth', j: 5, m: 'matin', qui: 'ruth', lieu: 'Boutique de Ruth, quartier commerçant', t: 'Un contrat à 38 000 F',
      x: 'Je veux le catalogue complet : photos, textes, prix. 38 000 F à la livraison, dans 2 jours. Mais le photographe, c’est toi qui l’avances : 14 000 F.',
      c: [
        { t: 'Accepter tel quel', sub: '−14 000 F aujourd’hui, +38 000 F au jour 7', cout: 14000, f: s => { depenser(s, 'Photographe', 14000); facturer(s, 'Ruth', 'catalogue', 38000, 2); bouge(s, { nrj: -15 }); return 'Bénéfice : 24 000 F. Trésorerie d’ici au jour 7 : moins 14 000 F. Les deux sont vrais en même temps.'; } },
        { t: 'Demander la moitié d’avance', sub: 'Il faut 54 de réputation ou savoir négocier', si: s => s.rep >= 54 || s.comp.nego > 0, f: s => { gagner(s, 'Acompte de Ruth', 19000); depenser(s, 'Photographe', 14000); facturer(s, 'Ruth', 'solde du catalogue', 19000, 2); s.drap.acompte = 1; bouge(s, { nrj: -15, rep: 3 }); return '« Normal. Moi aussi, je demande un acompte. » Le photographe est payé avec l’argent de Ruth, pas avec le tien.'; } },
        { t: 'Proposer les textes seuls, sans photos', f: s => { facturer(s, 'Ruth', 'textes du catalogue', 16000, 2); bouge(s, { nrj: -12 }); return 'Moins gros, mais sans risque : 16 000 F au jour 7, rien à avancer.'; } },
        { t: 'Refuser', f: () => 'Ruth hausse les épaules. « Une autre fois, alors. » Garder son cash est aussi une décision.' }
      ] },
    { id: 'ordi', j: 6, m: 'matin', qui: 'heros', lieu: 'Chez toi, 7 h 10', t: 'L’écran reste noir',
      x: 'L’orage de cette nuit a grillé le chargeur et la carte. Le réparateur du carrefour demande 15 000 F. Sans ordinateur, tu travailles au téléphone, 30 % moins bien.',
      c: [
        { t: 'Payer la réparation', sub: '15 000 F, la réserve sert d’abord à ça', cout: 15000, urg: 1, f: s => { const r = s.reserve >= 15000; if (r) { s.reserve -= 15000; ecrire(s, 'depense', 'Réparation, payée par la réserve', -15000, -15000); s.drap.bouclier = 1; return 'La réserve fait son travail : 15 000 F sortis, zéro franc emprunté. Un problème, pas une catastrophe.'; } depenser(s, 'Réparation', 15000, 1); return 'Réparé. Ça fait mal au portefeuille, mais ton outil de travail est debout.'; } },
        { t: 'Proposer au réparateur de refaire son enseigne et ses tarifs', si: s => s.rep >= 50, f: s => { depenser(s, 'Pièces', Math.min(s.cash, 5000)); bouge(s, { nrj: -22, rep: 3 }); s.drap.troc = 1; return 'Il regarde son panneau illisible, puis toi. « Paie les pièces, on est quittes. »'; } },
        { t: 'Réparer à crédit', sub: '+18 000 F chez Prêt Éclair', f: s => { const d = dette(s, 'eclair'); d.solde += 18000; ecrire(s, 'depense', 'Réparation à crédit', 0, -18000); if (d.ech === null) d.ech = { jour: Math.max(s.jour, 7), montant: 5000, paye: 0 }; return 'L’écran s’allume. Le compteur aussi : 15 000 F de réparation, 18 000 F à rendre.'; } },
        { t: 'Travailler au téléphone', f: s => { s.drap.ordiMalade = 1; return 'Tu tapes avec les pouces. Tes revenus baissent de 30 % jusqu’à la fin de la semaine.'; } }
      ] },
    { id: 'cadenas', si: s => s.drap.manque_kodjo_ech && s.jour === 7, prio: 1, m: 'matin', qui: 'kodjo', lieu: 'Devant ta porte', t: 'Un cadenas neuf',
      x: 'Je vous avais prévenu. Vos affaires sont à l’intérieur. On ouvre quand on trouve une solution.',
      c: [
        { t: 'Donner 10 000 F maintenant, la suite par écrit', cout: 10000, f: s => { rembourser(s, 'kodjo', 10000); s.drap.toit = 1; return 'Il lit ton papier deux fois, range les billets et ouvre. « La prochaine fois, commencez par là. »'; } },
        { t: 'Demander à Bio de t’héberger', si: s => s.pro >= 45, f: s => { bouge(s, { pro: 4, nrj: 8 }); s.drap.sansToit = 1; return 'Un matelas, un ventilateur, pas de questions. Les proches sont une réserve qui n’apparaît dans aucun compte.'; } },
        { t: 'Partir marcher', f: s => { bouge(s, { nrj: -20 }); s.drap.sansToit = 1; return 'Tu marches jusqu’au bord de l’eau. Elle est haute. Mais tu sais maintenant exactement de combien.'; } }
      ] },
    { id: 'algo', j: 7, m: 'matin', qui: 'radio', lieu: 'Forum des rédacteurs, dernier jour', t: 'La plateforme change ses règles',
      x: 'Nouvel algorithme : les articles simples tombent en bas de page. Ceux qui vendaient autre chose s’en sortent.',
      avant: s => { s.eco.redaction = Math.max(.3, s.eco.redaction - .15); },
      c: [
        { t: 'Écrire à tes trois meilleurs contacts', f: s => { bouge(s, { nrj: -8, rep: 3 }); s.drap.piste = Math.min(2, (s.drap.piste || 0) + 1); return 'Tes clients ne sont plus sur une plateforme, ils sont dans ton carnet. Ta prochaine vente a plus de chances d’aboutir.'; } },
        { t: 'Baisser tes prix pour rester visible', f: s => { gagner(s, 'Commande à bas prix', 4000); bouge(s, { nrj: -15, rep: -3 }); return 'Une commande tombe, à 4 000 F. Demain, quelqu’un ou quelque chose demandera moins.'; } }
      ] },
    /* réserve d'événements tirés au sort */
    { id: 'cousin', m: '*', qui: 'cousin', lieu: 'Ton cousin Dossou, vocal de 2 min', t: 'L’école de la petite',
      x: 'Si elle n’a pas 8 000 F demain, on la renvoie. Je sais que c’est dur pour toi aussi. Mais je n’ai que toi.',
      c: [
        { t: 'Envoyer les 8 000 F', cout: 8000, f: s => { depenser(s, 'École de la petite', 8000); bouge(s, { pro: 14 }); return 'Elle t’envoie un dessin. La famille s’en souviendra, et ton cash aussi.'; } },
        { t: 'Envoyer 3 000 F et dire pourquoi pas plus', cout: 3000, f: s => { depenser(s, 'École de la petite', 3000); bouge(s, { pro: 7 }); s.drap.limite = 1; return '« 3 000, c’est déjà ça. Merci d’être franc avec moi. » Une limite claire abîme moins qu’un silence.'; } },
        { t: 'Aider à écrire à la direction de l’école', f: s => { bouge(s, { nrj: -12, pro: 8 }); return 'Ta lettre obtient deux semaines de délai. Tu avais autre chose à donner que de l’argent.'; } },
        { t: 'Dire non', f: s => { bouge(s, { pro: -8 }); return 'Il dit qu’il comprend. Vous savez tous les deux que c’est à moitié vrai.'; } }
      ] },
    { id: 'double', m: '*', qui: 'guru', lieu: 'Groupe « Liberté 48 h »', t: 'Double ton argent en 48 h',
      x: 'Tu mets 10 000, tu prends 20 000. J’ai les captures. Les places partent vite, la famille !', si: s => s.jour <= 4,
      c: [
        { t: 'Mettre 10 000 F', cout: 10000, f: s => { s.cash -= 10000; s.creances.push({ nom: 'Liberté 48 h', quoi: 'mise', montant: 10000, jour: s.jour + 2, piege: 1 }); ecrire(s, 'placement', 'Mise, Liberté 48 h', -10000, 0); return 'Un pouce bleu, une fusée, et plus rien. Rendez-vous dans 2 jours.'; } },
        { t: 'Demander d’où vient le gain', f: s => { s.drap.arnaque = 1; bouge(s, { rep: 2 }); return 'On te retire du groupe en quatre secondes. C’était la réponse.'; } },
        { t: 'Passer ton chemin', f: () => 'Un gain garanti n’existe pas. Tu poses le téléphone.' }
      ] },
    { id: 'amidoit', m: '*', qui: 'bio', lieu: 'Au maquis du coin', t: 'Bio te doit 10 000 F',
      x: 'Ah, te voilà ! Assieds-toi. Je sais, je sais, je te dois toujours quelque chose…',
      c: [
        { t: 'Demander simplement une date', f: s => { if (tirage(s, .75)) { gagner(s, 'Bio rend ce qu’il devait', 10000); return '« Tu as raison. » Il sort son téléphone : 10 000 F. Il attendait juste qu’on lui demande.'; } gagner(s, 'Bio rend une partie', 5000); return '« 5 000 tout de suite, le reste à la fin du mois. » La moitié, mais pour de vrai.'; } },
        { t: 'Échanger la dette contre un coup de main', f: s => { s.drap.piste = 2; bouge(s, { pro: 5 }); return 'Bio connaît tout le monde. Il te présente à deux patronnes : ta prochaine vente part avec de l’avance.'; } },
        { t: 'Ne pas en parler', f: s => { bouge(s, { pro: 2 }); return 'La soirée est bonne. Les 10 000 F restent au fond du verre.'; } }
      ] },
    { id: 'diaspora', m: '*', qui: 'cliente', lieu: 'Message privé, Montréal', t: 'Une cliente à l’étranger',
      x: 'On m’a donné votre nom. J’ai besoin d’un texte pour demain matin. 30 dollars, ça irait ?', si: s => s.jour <= 5,
      c: [
        { t: 'Accepter', sub: 'Environ 18 000 F, moins 8 % de frais de transfert', f: s => { const m = facturer(s, 'Montréal', 'texte urgent', 18000 * .92, 1); bouge(s, { nrj: -20, rep: 2 }); return `Livré à 2 h du matin. ${f(m)} demain, une fois les frais retirés.`; } },
        { t: 'Proposer 45 dollars, livraison garantie', si: s => s.comp.nego > 0 || s.comp.vente > 0, f: s => { const m = facturer(s, 'Montréal', 'texte urgent', 27000 * .92, 1); bouge(s, { nrj: -20, rep: 4 }); return `« Parfait. » Sans hésiter : c’était donc ton prix depuis le début. ${f(m)} demain.`; } },
        { t: 'Refuser, tu as besoin de dormir', f: s => { bouge(s, { nrj: 10 }); return 'Tu réponds poliment et tu éteins. Le sommeil aussi est un investissement.'; } }
      ] },
    { id: 'coupure', m: '*', qui: 'heros', lieu: 'Chez toi, dans le noir', t: 'Coupure de courant',
      x: 'Tout le quartier s’éteint. Il te reste 12 % de batterie et un texte à finir.',
      c: [
        { t: 'Payer une place au cyber avec groupe électrogène', sub: '−1 500 F', cout: 1500, f: s => { depenser(s, 'Cyber', 1500); bouge(s, { rep: 3 }); return 'Bruyant, climatisé, plein de gens qui travaillent. Livré à l’heure.'; } },
        { t: 'Prévenir le client et finir à l’aube', f: s => { bouge(s, { nrj: -10, rep: 1 }); return '« Merci de prévenir. » Trois mots qui valent mieux qu’une excuse demain.'; } },
        { t: 'Dormir', f: s => { bouge(s, { nrj: 12, rep: -4 }); return 'Tu dors bien. Le client, un peu moins.'; } }
      ] },
    { id: 'mariage', m: 'soir', qui: 'afi', lieu: 'Groupe WhatsApp de la famille', t: 'Le pagne du mariage',
      x: 'Le tissu de la famille est à 7 000 F. Tout le monde a confirmé. Tout le monde sauf toi.',
      c: [
        { t: 'Payer, comme tout le monde', cout: 7000, f: s => { depenser(s, 'Pagne du mariage', 7000); bouge(s, { pro: 9 }); return 'Tu seras sur la photo. Elle t’a coûté deux jours de repas.'; } },
        { t: 'Venir avec un ancien pagne et écrire le discours', f: s => { bouge(s, { pro: 6, nrj: -8 }); return 'Personne n’a regardé ton tissu. Tout le monde a pleuré au discours.'; } },
        { t: 'Ne pas répondre', f: s => { bouge(s, { pro: -7 }); return 'Vu par 34 personnes.'; } }
      ] },
    { id: 'voisine', m: '*', qui: 'voisine', lieu: 'Sur le palier', t: 'Un CV pour demain',
      x: 'Tu écris, toi, non ? Mon fils a un entretien demain. Son CV fait honte.',
      c: [
        { t: 'L’aider et annoncer ton prix : 4 000 F', f: s => { gagner(s, 'CV du voisin', 4000); bouge(s, { nrj: -10, rep: 2 }); return '« Seulement ? » Elle paie tout de suite. Tu aurais pu dire 6 000.'; } },
        { t: 'L’aider gratuitement', f: s => { bouge(s, { nrj: -10, pro: 8 }); s.drap.piste = Math.min(2, (s.drap.piste || 0) + 1); return 'Elle parle de toi à tout l’immeuble. Ta prochaine vente a plus de chances d’aboutir.'; } },
        { t: 'Dire que tu n’as pas le temps', f: s => { bouge(s, { nrj: 4, pro: -3 }); return 'C’est vrai. Elle hoche la tête et descend.'; } }
      ] },
    { id: 'telephone', m: '*', qui: 'heros', lieu: 'Au fond d’un tiroir', t: 'Ton ancien téléphone',
      x: 'Il marche encore. Au carrefour, on te le reprend 10 000 F. Il en vaut 12 000.',
      c: [
        { t: 'Le vendre', sub: '+10 000 F', f: s => { s.cash += 10000; s.equip -= 12000; ecrire(s, 'vente', 'Ancien téléphone vendu', 10000, -2000); return 'Un objet qui dormait travaille maintenant pour toi. Tu perds 2 000 F de valeur, tu gagnes 10 000 F de liberté.'; } },
        { t: 'Le garder en secours', f: s => { s.drap.secours = 1; return 'Il retourne dans le tiroir. On ne sait jamais.'; } }
      ] },
    { id: 'impaye', m: '*', qui: 'radio', lieu: 'Ta messagerie', t: '« On vous paie vendredi »', si: s => s.creances.some(c => !c.piege && c.nom !== 'Ruth' && c.jour > s.jour),
      x: 'Le comptable est en déplacement. Votre paiement aura deux jours de retard. Cordialement.',
      c: [
        { t: 'Proposer 5 % de remise contre un paiement ce soir', f: s => { const c = s.creances.filter(c => !c.piege && c.nom !== 'Ruth' && c.jour > s.jour)[0], r = a5(c.montant * .05); c.montant -= r; ecrire(s, 'remise', 'Remise à ' + c.nom, 0, -r); const m = c.montant; encaisser(s, c); return `Le comptable a retrouvé son téléphone. ${f(m)} reçus. Le temps a un prix : ${f(r)}.`; } },
        { t: 'Rappeler la date prévue, poliment et par écrit', f: s => { const c = s.creances.filter(c => !c.piege && c.nom !== 'Ruth' && c.jour > s.jour)[0]; if (tirage(s, chanceRelance(s))) return '« Vous avez raison, c’est corrigé. » La date initiale est maintenue.'; c.jour = Math.min(7, c.jour + 1); return 'Ils coupent la poire en deux : un jour de retard, pas deux.'; } },
        { t: 'Attendre', f: s => { const c = s.creances.filter(c => !c.piege && c.nom !== 'Ruth' && c.jour > s.jour)[0]; c.jour = Math.min(7, c.jour + 2); return 'Deux jours de plus. C’est toi qui finances leur trésorerie.'; } }
      ] },
    { id: 'pluie', m: '*', qui: 'cousin', lieu: 'Sous l’auvent, il pleut à verse', t: 'Dossou a un plan',
      x: 'Les livreurs ne sortent pas sous la pluie. Moi, j’ai une moto et un imperméable. Il me faut quelqu’un pour gérer les messages des clients.',
      c: [
        { t: 'Gérer les commandes ce soir', f: s => { const m = 4000 + Math.round(alea(s) * 6) * 500; gagner(s, 'Livraisons sous la pluie', m); bouge(s, { nrj: -15, pro: 4 }); return `Onze livraisons, une chute sans gravité. Ta part : ${f(m)}.`; } },
        { t: 'Lui écrire des réponses toutes prêtes', f: s => { gagner(s, 'Messages types pour Dossou', 3000); bouge(s, { nrj: -5, rep: 2 }); return 'Dix messages à copier-coller. Dix minutes de travail, 3 000 F, et il s’en servira toute l’année.'; } },
        { t: 'Rester au sec', f: s => { bouge(s, { nrj: 6 }); return 'La pluie sur la tôle. Tu dors comme une pierre.'; } }
      ] },
    { id: 'collegue', m: '*', qui: 'chef', lieu: 'Quartier des affaires', t: 'Un poste à mi-temps',
      x: 'On cherche quelqu’un pour les mails. 6 000 F la matinée, payés chaque soir. Ce n’est pas passionnant, mais c’est sûr.', si: s => s.jour >= 2 && s.jour <= 5,
      c: [
        { t: 'Prendre la matinée', f: s => { gagner(s, 'Matinée de secrétariat', 6000); bouge(s, { nrj: -20 }); return 'Six mille francs, sans surprise. La stabilité a un prix, et ce prix est ton temps.'; } },
        { t: 'Proposer d’automatiser ces mails', sub: 'Il faut IA niveau 1', si: s => s.comp.ia > 0, f: s => { const m = facturer(s, 'Secrétariat', 'mails automatisés', 20000, 2); bouge(s, { nrj: -18, rep: 5 }); s.drap.pivot = 1; return `« Vous pouvez faire ça ? » Une fois pour toutes, et ${f(m)} dans 2 jours.`; } },
        { t: 'Décliner', f: () => 'Tu gardes ta matinée pour autre chose. Reste à la remplir.' }
      ] }
  ];
  const evt = id => EVT.find(e => e.id === id);

  function tirerEvt(s, m) {
    const ok = e => !s.vus.includes(e.id) && (e.m === m || e.m === '*') && (!e.si || e.si(s));
    let e = EVT.find(e => e.prio && ok(e)) || EVT.find(e => e.j === s.jour && ok(e));
    if (!e) { const pool = EVT.filter(e => !e.j && !e.prio && ok(e)); e = pool.length ? pool[Math.floor(alea(s) * pool.length)] : null; }
    if (e) { s.vus.push(e.id); s.evt = e.id; if (e.avant) e.avant(s); } else s.evt = null;
    return e;
  }
  const choixDispo = s => { const e = evt(s.evt); return e.c.map((c, i) => ({ i, t: c.t, sub: c.sub, visible: !c.si || c.si(s), verrou: c.si && !c.si(s) && c.sub ? c.sub : null, possible: (!c.si || c.si(s)) && (!c.cout || (s.cash + (c.urg ? s.reserve : 0)) >= c.cout) })).filter(c => c.visible || c.verrou); };
  function choisir(s, i) { return evt(s.evt).c[i].f(s); }

  /* ---------- passage du temps ---------- */
  function suivant(s) {
    const p = s.phase;
    if (p === 'matin') { s.phase = 'evt1'; tirerEvt(s, 'matin'); if (!s.evt) return suivant(s); }
    else if (p === 'evt1') { s.phase = 'actions'; s.actions = 0; }
    else if (p === 'actions') { s.phase = 'evt2'; tirerEvt(s, 'soir'); if (!s.evt) return suivant(s); }
    else if (p === 'evt2') { s.phase = 'soir'; soiree(s); }
    return s;
  }
  function soiree(s) {
    const c = coutVie(s), p = depenser(s, 'Repas et transport', c, 1);
    s.faim = p < c; if (s.faim) bouge(s, { nrj: -15 });
  }
  /* versements : { afi, eclair, kodjo, reserve } */
  function finJour(s, v) {
    const avant = totalDettes(s), actives = s.dettes.filter(d => d.solde > 0);
    const petite = actives.slice().sort((a, b) => a.solde - b.solde)[0], chere = actives.slice().sort((a, b) => b.taux - a.taux)[0];
    if (v.reserve) epargner(s, v.reserve);
    for (const d of s.dettes) if (v[d.id]) rembourser(s, d.id, v[d.id]);
    const max = ['afi', 'eclair', 'kodjo'].filter(k => v[k]).sort((a, b) => v[b] - v[a])[0];
    if (max) { if (petite && max === petite.id) s.drap.neige = 1; if (chere && chere.taux > 0 && max === chere.id) s.drap.avalanche = 1; }
    const alertes = [];
    for (const d of s.dettes) if (d.ech && d.ech.jour === s.jour && d.solde > 0) {
      const reste = Math.min(d.solde, d.ech.montant - d.ech.paye);
      if (reste <= 0) { alertes.push({ ok: 1, t: `Échéance tenue : ${d.nom}.` }); bouge(s, { rep: 3 }); d.ech = null; continue; }
      if (d.id === 'eclair') {
        const pris = rembourser(s, 'eclair', Math.min(s.cash, reste));
        if (d.solde <= 0 || pris >= reste) alertes.push({ ok: 0, t: `Prêt Éclair s’est servi sur ton Mobile Money : ${f(pris)}.` });
        else { alourdir(s, 'eclair', 6000, 'Pénalité Prêt Éclair'); s.drap.manque_eclair_ech = 1; bouge(s, { rep: -6, pro: -5 }); alertes.push({ ok: 0, t: `Échéance manquée chez Prêt Éclair.${pris ? ` ${f(pris)} prélevés, et` : ''} 6 000 F de pénalité.` }); }
        if (d.solde > 0) d.ech = s.jour + 3 <= JOURS ? { jour: s.jour + 3, montant: 15000, paye: 0 } : null;
      } else if (d.id === 'afi') { bouge(s, { pro: -18 }); s.drap.manque_afi = 1; d.ech = null; alertes.push({ ok: 0, t: 'Tante Afi a manqué son tour de tontine. Elle n’appelle plus.' }); }
      else { bouge(s, { rep: -5 }); s.drap.manque_kodjo_ech = 1; d.ech = null; alertes.push({ ok: 0, t: 'M. Kodjo n’a pas reçu le loyer promis. Il passera demain.' }); }
    }
    let interets = 0;
    for (const d of s.dettes) if (d.solde > 0 && d.taux > 0) { const i = a5(d.solde * d.taux); alourdir(s, d.id, i, 'Intérêts ' + d.nom); interets += i; }
    const jl = s.journal.filter(l => l.j === s.jour);
    const bilan = { jour: s.jour, dettes: totalDettes(s), avant, interets, alertes, resultat: jl.reduce((t, l) => t + l.res, 0), treso: jl.reduce((t, l) => t + l.cash, 0), patrimoine: patrimoine(s), paliers: [] };
    for (const p of PALIERS) if (totalDettes(s) <= p.seuil && !s.paliers.includes(p.id)) { s.paliers.push(p.id); bilan.paliers.push(p.id); if (p.id === 'place') bouge(s, { rep: 10 }); }
    s.bilans.push(bilan);
    if (s.jour >= JOURS) { s.fini = true; s.phase = 'fin'; return bilan; }
    /* nuit, puis matin */
    s.jour++; s.phase = 'matin'; s.evt = null; s.infos = [];
    bouge(s, { nrj: 28 + (s.paliers.includes('toit') ? 5 : 0) });
    s.eco.redaction = Math.max(.3, +(s.eco.redaction - .06 - alea(s) * .03).toFixed(3));
    s.eco.ia = Math.min(1.5, +(s.eco.ia + .03 + alea(s) * .03).toFixed(3));
    for (const c of s.creances.filter(c => c.jour <= s.jour)) {
      if (c.piege) {
        s.creances.splice(s.creances.indexOf(c), 1);
        if (tirage(s, .12)) { s.cash += 20000; ecrire(s, 'placement', 'Liberté 48 h', 20000, 10000); s.infos.push('« Liberté 48 h » a payé : 20 000 F. C’est comme ça que ces groupes attrapent la mise suivante.'); }
        else { ecrire(s, 'perte', 'Mise perdue, Liberté 48 h', 0, -c.montant); s.drap.arnaque = 1; s.infos.push('Le groupe « Liberté 48 h » a disparu pendant la nuit, avec tes 10 000 F.'); }
      } else { encaisser(s, c); s.infos.push(`${c.nom} a payé : ${f(c.montant)}.`); }
    }
    return bilan;
  }

  const FINS = [
    { max: 80000, t: 'La rue respire', x: 'L’eau s’est retirée du marché. On te salue par ton nom, et plus seulement pour te demander de l’argent.' },
    { max: 140000, t: 'L’eau recule', x: 'Les balcons sèchent au soleil. Rien n’est fini, mais la pente a changé de sens, et c’est toi qui l’as fait changer.' },
    { max: 200000, t: 'La tête hors de l’eau', x: 'Tu respires. Ce n’est pas encore la terre ferme, mais tu sais où elle est.' },
    { max: 1e9, t: 'Marée haute', x: 'L’eau est restée haute cette semaine. Mais tu connais maintenant chaque courant, et la prochaine ne te surprendra pas.' }
  ];
  const ACQUIS = [
    { k: 'neige', t: 'Boule de neige', x: 'Attaquer la plus petite dette pour prendre de l’élan.' },
    { k: 'avalanche', t: 'Avalanche', x: 'Attaquer la dette la plus chère pour payer moins d’intérêts.' },
    { k: 'epargne', t: 'Se payer d’abord', x: 'Mettre de côté avant que l’argent ne trouve une autre idée.' },
    { k: 'bouclier', t: 'Le bouclier', x: 'Un coup dur payé par la réserve, sans nouvel emprunt.' },
    { k: 'nommer', t: 'Nommer l’émotion', x: 'Dire ce que l’autre ressent fait baisser la tension.' },
    { k: 'silence', t: 'Le silence', x: 'Laisser un blanc, et l’autre avance d’un pas.' },
    { k: 'troc', t: 'Payer autrement', x: 'Échanger un savoir-faire contre une dette.' },
    { k: 'offre', t: 'Vendre un résultat', x: 'Une offre complète vaut plus que des heures.' },
    { k: 'pivot', t: 'Travailler avec la machine', x: 'Se placer là où l’IA a besoin de quelqu’un.' },
    { k: 'acompte', t: 'L’acompte', x: 'Le projet se finance avec l’argent du client.' },
    { k: 'provisions', t: 'Anticiper les prix', x: 'Acheter avant la hausse, pas après.' },
    { k: 'limite', t: 'Poser une limite', x: 'Aider la famille sans couler avec elle.' }
  ];
  const fin = s => ({ ...FINS.find(x => totalDettes(s) <= x.max), acquis: ACQUIS.filter(a => s.drap[a.k]), interets: -s.journal.filter(l => l.type === 'interet').reduce((t, l) => t + l.res, 0), gagne: s.journal.filter(l => l.res > 0 && l.type !== 'dette').reduce((t, l) => t + l.res, 0) });

  const f = n => (n < 0 ? '−' : '') + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, ' ') + ' F';
  const pc = p => Math.round(p * 100) + ' %';
  return { JOURS, PALIERS, FORMATIONS, CREANCIERS, EVT, ACQUIS, nouveau, suivant, finJour, agir, actionsDispo, evt, choixDispo, choisir, jouerNego, chanceOffre, dater, rembourser, retirer, totalDettes, totalCreances, patrimoine, pourSolder, coutVie, coutApp, dette, fin, f, pc, actionsMax: 2 };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
