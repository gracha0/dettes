{
  const $ = id => document.getElementById(id), M = Moteur, F = M.f, CLE = 'debtless.prologue.v1';
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let S = null, U = { vue: 'titre', res: null, sous: null, bilan: null, son: true }, V = {}, dernier = '';
  const perso0 = { nom: 'Sèna', look: 0, tenue: 0 };
  let cree = { ...perso0 };

  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify({ S, U: { ...U, vue: U.vue === 'titre' ? 'jeu' : U.vue } })); } catch (e) {} };
  const lire = () => { try { const d = JSON.parse(localStorage.getItem(CLE)); return d && d.S && d.S.v === 1 ? d : null; } catch (e) { return null; } };
  const coder = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))), decoder = t => JSON.parse(decodeURIComponent(escape(atob(t.trim()))));

  /* sons courts, fabriqués sur place */
  let ac;
  function son(n) {
    if (!U.son) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime;
      const notes = { tape: [[420, 0, .05, .05]], gain: [[660, 0, .12, .07], [990, .09, .2, .07]], perte: [[220, 0, .22, .08]], eau: [[340, 0, .5, .06, 90]], palier: [[523, 0, .2, .07], [659, .13, .2, .07], [784, .26, .5, .08]] }[n];
      for (const [f, d, l, g, vers] of notes) { const o = ac.createOscillator(), a = ac.createGain(); o.type = n === 'eau' ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f, t + d); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + d + l); a.gain.setValueAtTime(g, t + d); a.gain.exponentialRampToValueAtTime(.0001, t + d + l); o.connect(a).connect(ac.destination); o.start(t + d); o.stop(t + d + l); }
    } catch (e) {}
    try { if (n !== 'tape') navigator.vibrate?.(n === 'palier' ? [20, 40, 20] : 12); } catch (e) {}
  }

  /* ---------- scène ---------- */
  let eauY = 168;
  function eau(dette, glisse) {
    $('app').classList.toggle('glisse', !!glisse);
    const b = $('scene').getBoundingClientRect(); if (!b.width) return;
    const H = 400 * b.height / b.width, v = $('ville'); v.setAttribute('viewBox', `0 0 400 ${H.toFixed(1)}`);
    eauY = Dessin.NIVEAU(dette);
    const cam = Math.min(eauY - H * (U.vue === 'titre' ? .56 : .63), 478 - H);
    $('fond').setAttribute('height', H + 40);
    $('pres').style.transform = `translateY(${-cam}px)`; $('loin').style.transform = `translateY(${U.vue === 'titre' ? -cam * .86 : -cam * .45 - 8}px)`; $('mer').style.transform = `translateY(${eauY}px)`;
    for (const f of v.querySelectorAll('.fen')) { const sec = +f.dataset.y < eauY - 4; f.setAttribute('class', 'fen' + (sec ? (+f.dataset.v < 6 ? ' on' : ' mi') : '')); }
  }
  let chiffre = null;
  function compter(n) {
    const el = $('dette'); if (!el) return; const de = chiffre ?? n; chiffre = n;
    if (de === n || matchMedia('(prefers-reduced-motion:reduce)').matches) { el.textContent = F(n); return; }
    const t0 = performance.now(), pas = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - (1 - k) ** 3; if (!$('dette') || chiffre !== n) return; $('dette').textContent = F(de + (n - de) * e); if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas);
  }
  const humeurHeros = () => S.nrj < 28 ? 'fatigue' : S.cash < 3000 ? 'souci' : U.bilan && U.bilan.dettes < U.bilan.avant - 8000 ? 'joie' : 'neutre';
  let quiAvant = '';
  function acteur(qui, humeur) {
    const cle = qui + humeur + JSON.stringify(S ? S.perso : cree); if (cle === quiAvant) return;
    const neuf = !quiAvant.startsWith(qui); quiAvant = cle;
    $('perso').innerHTML = Dessin.buste(qui, humeur, S ? S.perso : cree); if (neuf) { $('perso').classList.remove('entre'); void $('perso').offsetWidth; $('perso').classList.add('entre'); }
    $('nom').textContent = qui === 'heros' ? S.perso.nom : Dessin.NOMS[qui] || '';
  }

  const typo = h => h.replace(/>[^<]+/g, m => m.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202F').replace(/(\d) (?=[F%](?![\wéèà]))/g, '$1\u00A0').replace(/ (?=[?!:;»])/g, '\u00A0').replace(/« /g, '«\u00A0'));
  /* ---------- morceaux ---------- */
  const ECLAIR = '<svg viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M7 0 1 8h4l-1 6 7-9H7Z"/></svg>';
  const photo = s => ({ 'cash': s.cash, 'réserve': s.reserve, 'à recevoir': M.totalCreances(s), 'dette': M.totalDettes(s), 'énergie': s.nrj, 'réputation': s.rep, 'proches': s.pro });
  function ecarts(a, b) {
    const r = []; for (const k in a) { const d = b[k] - a[k]; if (!d) continue; const arg = ['cash', 'réserve', 'à recevoir', 'dette'].includes(k), bien = k === 'dette' ? d < 0 : d > 0; r.push(`<span class="${bien ? '' : 'm'}">${d > 0 ? '+' : '−'}${arg ? F(Math.abs(d)) : Math.abs(d)} ${k}</span>`); } return r.length ? `<div class="pastilles">${r.join('')}</div>` : '';
  }
  const echeances = () => S.dettes.filter(d => d.solde > 0 && d.ech).sort((a, b) => a.ech.jour - b.ech.jour);
  const reste = d => Math.max(0, Math.min(d.solde, d.ech.montant - d.ech.paye));
  const quand = j => j === S.jour ? 'ce soir' : j === S.jour + 1 ? 'demain soir' : 'jour ' + j;
  const ligne = (a, b, c = '', s = '') => `<div class="${c}"><span>${a}${s ? `<small>${s}</small>` : ''}</span><b>${b}</b></div>`;
  const signe = n => `<span class="${n > 0 ? 'plus' : n < 0 ? 'moins' : ''}">${n > 0 ? '+' : ''}${F(n)}</span>`;

  const VUES = {
    matin() {
      const e = echeances(), p = M.coutVie(S);
      acteur('heros', humeurHeros());
      return `<h2>${S.jour === 1 ? 'Lundi. Le toit est encore au sec.' : 'Jour ' + S.jour}</h2>
${S.jour === 1 ? `<p class="dit">L’eau, c’est ce que tu dois : ${F(M.totalDettes(S))}. Chaque remboursement la fait baisser, chaque mauvais crédit la fait monter. Tu as sept jours pour inverser la marée.</p>` : ''}
${S.infos.map(i => `<div class="info ${/disparu/.test(i) ? 'ko' : ''}">${esc(i)}</div>`).join('')}
<div class="march"><div><b>${Math.round(S.eco.redaction * 100)} %</b>prix des articles</div><div><b>${Math.round(S.eco.ia * 100)} %</b>prix des textes d’IA</div><div><b>${F(p)}</b>vie par jour</div></div>
${e.length ? `<div class="lignes">${e.map(d => ligne(d.nom, F(reste(d)), '', 'à payer ' + quand(d.ech.jour))).join('')}</div>` : '<p class="note">Aucune échéance cette semaine.</p>'}
<button class="cta colle" data-a="suite">Commencer la journée</button>`;
    },
    evt() {
      const e = M.evt(S.evt);
      if (U.res) { acteur(e.qui === 'heros' ? 'heros' : e.qui, e.qui === 'heros' ? humeurHeros() : 'neutre'); return `<p class="lieu">${e.lieu}</p><h2>${e.t}</h2><p class="dit" style="margin:0">${esc(U.res.t)}</p>${U.res.e}<button class="cta colle" data-a="suite">Continuer</button>`; }
      acteur(e.qui, { afi: 'souci', kodjo: 'colere', cousin: 'souci', bio: e.id === 'harcele' ? 'souci' : 'joie', guru: 'joie', heros: 'souci', cedric: 'joie' }[e.qui] || 'neutre');
      return `<p class="lieu">${e.lieu}</p><h2>${e.t}</h2><p class="dit">${e.x}</p><div class="choix">${M.choixDispo(S).map(c => `<button data-a="choix" data-i="${c.i}" ${c.possible ? '' : 'disabled'}>${c.t}${c.sub || (!c.possible) ? `<small>${c.sub || ''}${!c.possible && !c.verrou ? (c.sub ? ' · ' : '') + 'pas assez d’argent' : ''}</small>` : ''}</button>`).join('')}</div>`;
    },
    actions() {
      acteur('heros', humeurHeros());
      const fil = `<div class="fil">${[0, 1].map(i => `<i class="${i < S.actions ? 'ok' : ''}"></i>`).join('')}<span>${S.actions ? 'Dernière action du jour' : 'Deux actions aujourd’hui'}</span></div>`;
      if (U.res) return `<h2>${U.res.n}</h2><p class="dit" style="margin:0">${esc(U.res.t)}</p>${U.res.e}<button class="cta colle" data-a="suite">${S.actions >= M.actionsMax ? 'Vers le soir' : 'Action suivante'}</button>`;
      if (U.sous === 'apprendre') return `<h2>Apprendre quoi ?</h2><div class="choix">${M.FORMATIONS.map(f => { const c = M.coutApp(S, f.cout), n = S.comp[f.id]; return `<button data-a="apprendre" data-i="${f.id}" ${n >= 3 || S.cash < c ? 'disabled' : ''}>${f.nom} · niveau ${n}${n < 3 ? ' → ' + (n + 1) : ', maximum'}<small>${f.det} ${c ? F(c) : 'Gratuit'}.</small></button>`; }).join('')}</div><button class="cta sec" data-a="retour">Retour</button>`;
      if (U.sous === 'nego') return `<h2>Avec qui négocier ?</h2><div class="choix">${S.dettes.filter(d => d.solde > 0).map(d => `<button data-a="ouvrir" data-i="${d.id}" ${d.accord ? 'disabled' : ''}>${d.nom} · ${F(d.solde)}<small>${d.accord ? 'Accord trouvé : ' + d.accord : d.ech ? F(reste(d)) + ' à payer ' + quand(d.ech.jour) : 'Pas d’échéance en cours'}</small></button>`).join('')}</div><button class="cta sec" data-a="retour">Retour</button>`;
      return `<h2>Que fais-tu de ta journée ?</h2>${fil}<div class="choix">${M.actionsDispo(S).map(a => `<button class="act" data-a="agir" data-i="${a.id}" ${a.possible ? '' : 'disabled'}><span>${a.nom}<small>${a.detail}${a.possible ? '' : ' · trop de fatigue'}</small></span><span class="e ${a.nrj > 0 ? 'p' : ''}" aria-label="énergie">${a.nrj > 0 ? '+' : '−'}${Math.abs(a.nrj)}${ECLAIR}</span></button>`).join('')}</div>`;
    },
    nego() {
      const n = S.nego, c = M.CREANCIERS[n.id], qui = n.id === 'eclair' ? 'cedric' : n.id;
      acteur(qui, n.fin ? (n.fin.ok ? 'joie' : 'colere') : n.tens >= 6 ? 'colere' : n.tens >= 4 ? 'souci' : 'neutre');
      const tete = `<div class="duel"><div>Confiance<div class="barre"><i style="width:${n.conf * 10}%"></i></div></div><div class="t">Tension<div class="barre"><i style="width:${n.tens * 10}%"></i></div></div></div><div class="bulle">${esc(n.dit)}</div>`;
      if (n.fin) return `${tete}<h2>${n.fin.ok ? 'Accord trouvé' : 'Pas d’accord aujourd’hui'}</h2><p class="dit" style="margin:0">${esc(n.fin.t)}${n.fin.ok ? '.' : ' Tu pourras réessayer un autre jour, avec une autre approche.'}</p>${U.res ? U.res.e : ''}<button class="cta" data-a="finnego">Continuer</button>`;
      if (n.contre !== null) return `${tete}<div class="choix"><button data-a="coup" data-i="accepter">Accepter sa contre-offre</button><button data-a="coup" data-i="refuser">Refuser et continuer<small>La tension monte</small></button></div>`;
      if (U.sous === 'offres') return `${tete}<div class="choix">${c.offres.map((o, i) => { const k = M.chanceOffre(S, i); return `<button data-a="offre" data-i="${i}" ${k.possible ? '' : 'disabled'}>${M.dater(S, o.t)}<small class="n${k.n}">${k.possible ? k.niveau + (o.nrj ? ' · −15 énergie' : '') : 'Pas assez de cash'}</small></button>`; }).join('')}</div><button class="cta sec" data-a="retour">Continuer à parler</button>`;
      const b = (i, t, d) => `<button data-a="coup" data-i="${i}">${t}<small>${d}</small></button>`;
      return `${tete}<div class="coups">${b('ecouter', 'Écouter', n.su ? 'Tu connais déjà son besoin' : 'Découvrir ce qui compte vraiment')}${b('nommer', 'Nommer l’émotion', c.nommer)}${b('silence', 'Se taire', 'Fort si la confiance est là')}${b('pousser', 'Hausser le ton', c.pousser)}<button class="large" data-a="offres">Faire une proposition<small>Encore ${n.tours} échange${n.tours > 1 ? 's' : ''}</small></button></div>`;
    },
    soir() {
      acteur('heros', humeurHeros());
      const d = S.dettes.filter(d => d.solde > 0), min = Math.min(...d.map(x => x.solde)), maxT = Math.max(...d.map(x => x.taux));
      const jl = S.journal.filter(l => l.j === S.jour), g = jl.reduce((t, l) => t + l.res, 0), c = jl.reduce((t, l) => t + l.cash, 0);
      return `<h2>Le soir, les comptes</h2><div class="lignes">${ligne('Gagné aujourd’hui', signe(g), '', 'ce que tu as produit, moins tes dépenses')}${ligne('Passé par ton Mobile Money', signe(c), '', c < g ? 'une partie n’est pas encore payée' : c > g ? 'avec de l’argent gagné avant ou emprunté' : 'tout a été payé aujourd’hui')}</div>
${S.faim ? '<div class="info ko">Pas assez pour les repas ce soir. L’énergie baisse.</div>' : ''}
<h3>Qui payer ce soir ?</h3><div class="reste"><span>Il te reste</span><b id="reste"></b></div>
${d.map(x => `<div class="curs"><header><label for="v_${x.id}">${x.nom}</label><b id="m_${x.id}">0 F</b></header><small>${F(x.solde)}${x.taux ? ` · <em>${String(x.taux * 100).replace('.', ',')} % par jour</em>` : ' · sans intérêts'}${x.solde === min && d.length > 1 ? ' · la plus petite' : ''}${x.ech ? ` · ${F(reste(x))} ${quand(x.ech.jour)}` : ''}${x.remise ? ` · soldée à ${F(M.pourSolder(x))}` : ''}</small><input type="range" id="v_${x.id}" data-v="${x.id}" min="0" step="500"></div>`).join('')}
<div class="curs"><header><label for="v_reserve">Ta réserve</label><b id="m_reserve">0 F</b></header><small>${F(S.reserve)} de côté · personne ne peut la prélever</small><input type="range" id="v_reserve" data-v="reserve" min="0" step="500"></div>
<button class="cta colle" data-a="dormir">Dormir</button>`;
    },
    bilan() {
      const b = U.bilan, d = b.avant - b.dettes; acteur('heros', d > 0 ? 'joie' : d < 0 ? 'souci' : humeurHeros());
      return `${b.paliers.map(id => { const p = M.PALIERS.find(p => p.id === id); return `<div class="revele"><b>${p.nom} sort de l’eau</b>${p.effet}</div>`; }).join('')}<h2>${d > 0 ? `L’eau a baissé de ${F(d)}` : d < 0 ? `L’eau est montée de ${F(-d)}` : 'L’eau n’a pas bougé'}</h2>
${b.alertes.map(a => `<div class="info ${a.ok ? '' : 'ko'}">${esc(a.t)}</div>`).join('')}
<div class="lignes">${b.interets ? ligne('Intérêts de la nuit', signe(-b.interets)) : ''}${ligne('Résultat du jour', signe(b.resultat))}${ligne('Patrimoine net', signe(b.patrimoine), 'tot', 'ce que tu possèdes moins ce que tu dois')}</div>
<button class="cta colle" data-a="finbilan">${S.fini ? 'Voir ta semaine' : 'Jour ' + S.jour}</button>`;
    },
    fin() {
      const x = M.fin(S), d = M.totalDettes(S); acteur('heros', d < 200000 ? 'joie' : 'neutre');
      return `<p class="lieu">Fin du prologue</p><h2>${x.t}</h2><p class="dit">${x.x}</p>
<div class="lignes">${ligne('Dette', `${F(230000)} → ${F(d)}`)}${ligne('Patrimoine net', `${F(-71000)} → ${F(M.patrimoine(S))}`)}${ligne('Intérêts et pénalités', F(x.interets))}${ligne('Réserve', F(S.reserve))}${S.drap.sansToit ? ligne('Ton logement', 'à regagner') : ''}</div>
<h3>${x.acquis.length ? 'Ce que tu as pratiqué' : 'Rien tenté de nouveau cette fois'}</h3><div class="acquis">${x.acquis.map(a => `<div><b>${a.t}</b><span class="note">${a.x}</span></div>`).join('')}</div>
${x.acquis.length < M.ACQUIS.length ? `<p class="note" style="margin-top:12px">Il reste ${M.ACQUIS.length - x.acquis.length} stratégies à découvrir dans une autre semaine.</p>` : ''}
<button class="cta" data-a="rejouer">Jouer une autre semaine</button><button class="cta sec" data-a="memegraine">Rejouer les mêmes événements, autrement</button>`;
    },
    argent() {
      const actifs = S.cash + S.reserve + S.equip + M.totalCreances(S), dt = M.totalDettes(S), t = actifs + dt || 1;
      return `<h2>Ton argent</h2><div class="lignes">${ligne('Patrimoine net', signe(M.patrimoine(S)), 'tot')}</div><div class="patri"><i style="flex:${actifs / t}"></i><i style="flex:${dt / t}"></i></div><div class="lignes">${ligne('Ce que tu possèdes', F(actifs), 'tot')}${ligne('Mobile Money', F(S.cash))}${ligne('Réserve', F(S.reserve))}${ligne('À recevoir', F(M.totalCreances(S)))}${ligne('Matériel', F(S.equip))}${ligne('Ce que tu dois', F(dt), 'tot')}</div>
${S.reserve && !S.fini ? `<button class="cta sec" data-a="retirer">Reprendre ${F(Math.min(5000, S.reserve))} dans la réserve</button>` : ''}
<h3>Tes dettes</h3><div class="lignes">${S.dettes.map(d => ligne(d.nom, d.solde ? F(d.solde) : 'Soldée', d.solde ? '' : 'plus', d.solde ? [d.taux ? String(d.taux * 100).replace('.', ',') + ' % par jour, soit ' + F(d.solde * d.taux) : 'sans intérêts', d.ech ? F(reste(d)) + ' ' + quand(d.ech.jour) : '', d.accord ? 'accord : ' + d.accord : ''].filter(Boolean).join(' · ') : '')).join('')}</div>
<h3>À recevoir</h3><div class="lignes">${S.creances.length ? S.creances.slice().sort((a, b) => a.jour - b.jour).map(c => ligne(esc(c.nom), F(c.montant), '', esc(c.quoi) + (c.jour > M.JOURS ? ', après la semaine' : ', jour ' + c.jour))).join('') : '<p class="note">Rien en attente.</p>'}</div>
<h3>Journal</h3><div class="lignes">${S.journal.length ? S.journal.slice().reverse().slice(0, 40).map(l => ligne(esc(l.nom), signe(l.cash || l.res), '', `jour ${l.j} · ${{ revenu: 'encaissé', facture: 'facturé, pas encore payé', encaissement: 'facture payée', depense: 'dépense', dette: 'remboursement', interet: 'ajouté à la dette', troc: 'dette effacée par un accord', emprunt: 'argent emprunté', vente: 'objet vendu', placement: 'mise', perte: 'perdu', remise: 'remise accordée' }[l.type]}`)).join('') : '<p class="note">Ta première journée n’a pas commencé.</p>'}</div>`;
    },
    toi() {
      const j = (n, v, t) => `<div style="display:block"><span style="display:flex;justify-content:space-between"><span>${n}</span><b>${v}</b></span><div class="barre ${v < 30 ? 'bas' : ''}"><i style="width:${v}%"></i></div><small>${t}</small></div>`;
      return `<div style="height:170px;width:156px;margin:0 auto">${Dessin.buste('heros', humeurHeros(), S.perso)}</div><h2 style="text-align:center;margin-top:10px">${esc(S.perso.nom)}</h2>
<div class="lignes">${j('Énergie', S.nrj, 'Sous 30, ton travail est payé un quart de moins.')}${j('Réputation', S.rep, 'Plus de ventes, des relances plus efficaces.')}${j('Proches', S.pro, 'Au-dessus de 45, quelqu’un peut t’héberger.')}</div>
<h3>Compétences</h3><div class="lignes">${[['Intelligence artificielle', 'ia'], ['Vente', 'vente'], ['Négociation', 'nego']].map(([n, k]) => ligne(n, `niveau ${S.comp[k]} sur 3`)).join('')}</div>
<h3>Réglages</h3><button class="cta sec" data-a="son">Sons : ${U.son ? 'activés' : 'coupés'}</button>
<button class="cta sec" data-a="copier">Copier ma sauvegarde</button><p class="note" id="copie" style="margin:8px 0"></p>
<label for="code">Reprendre une sauvegarde</label><textarea id="code" placeholder="Colle ton code ici"></textarea><button class="cta sec" data-a="charger">Charger ce code</button>
<button class="cta sec" data-a="${U.sur ? 'rejouer' : 'sur'}" ${U.sur ? 'style="background:#7c3325"' : ''}>${U.sur ? 'Oui, effacer cette partie' : 'Recommencer du début'}</button>`;
    }
  };

  function quelle() { if (U.vue !== 'jeu') return U.vue; if (U.bilan) return 'bilan'; if (S.fini) return 'fin'; if (S.nego) return 'nego'; return { matin: 'matin', evt1: 'evt', evt2: 'evt', actions: 'actions', soir: 'soir' }[S.phase]; }

  function titre() {
    $('app').className = 'titre'; const sv = lire();
    $('app').innerHTML = `<div id="scene">${Dessin.ville(sv ? sv.S.perso : perso0)}<div class="accueil"><h1>Debtless</h1><p>Aguéla est sous l’eau, et l’eau, c’est ta dette. Fais-la redescendre.</p><div class="bas">${sv ? `<button class="cta" data-a="continuer">Reprendre, jour ${sv.S.jour}</button><button class="cta sec" data-a="creer">Nouvelle partie</button>` : '<button class="cta" data-a="creer">Commencer</button>'}</div></div></div>`;
    eau(190000, true); 
  }
  function creation() {
    $('app').className = ''; quiAvant = '';
    $('app').innerHTML = `<div id="feuille" class="plein"><h2 style="font-size:32px">Qui remonte la pente ?</h2><p class="dit">Tu écris pour vivre. Ton plus gros client vient de te remplacer par une IA.</p><label for="nom0">Ton prénom dans le jeu</label><input type="text" id="nom0" maxlength="16" autocomplete="off" value="${esc(cree.nom)}"><h3>Allure</h3><div class="looks">${[0, 1, 2].map(i => `<button data-a="look" data-i="${i}" aria-pressed="${cree.look === i}" aria-label="Allure ${i + 1}">${Dessin.buste('heros', 'neutre', { ...cree, look: i })}</button>`).join('')}</div><h3>Tissu</h3><div class="tissus">${Dessin.TENUES.map((t, i) => `<button data-a="tenue" data-i="${i}" aria-pressed="${cree.tenue === i}" aria-label="Tissu ${['vert', 'or', 'rouge'][i]}" style="background-image:radial-gradient(circle,${t[1]} 0 22%,${t[2]} 23% 46%,${t[0]} 47%)"></button>`).join('')}</div><button class="cta" data-a="lancer" style="margin-top:26px">Entrer dans Aguéla</button></div>`;
  }
  const ICO = { jeu: '<path d="M3 21V9l6-4v16M9 21V11h6v10M15 21V7l6 3v11M1 21h22"/>', argent: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M15 15h3"/>', toi: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>' };
  function rendre() {
    if (U.vue === 'titre') return titre(); if (U.vue === 'creation') return creation();
    if (!$('jauges')) {
      $('app').className = ''; quiAvant = '';
      $('app').innerHTML = `<div id="scene">${Dessin.ville(S.perso)}<div id="haut"><div><small>Tu dois encore</small><div class="gros" id="dette"></div></div><div class="j" id="jour"></div></div><div id="perso"></div><div id="nom"></div></div><div id="jauges"></div><div id="feuille" tabindex="-1"></div><nav>${[['jeu', 'Ville'], ['argent', 'Argent'], ['toi', 'Toi']].map(([k, n]) => `<button data-a="vue" data-i="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>${n}</button>`).join('')}</nav>`;
      dernier = '';
    }
    const q = quelle(), plein = U.vue !== 'jeu';
    $('scene').hidden = plein; $('scene').style.display = plein ? 'none' : ''; $('jauges').style.display = plein ? 'none' : ''; $('feuille').className = plein ? 'plein' : '';
    $('jour').innerHTML = S.fini && !U.bilan ? '<b>7 jours</b>terminés' : `<b>Jour ${U.bilan ? U.bilan.jour : S.jour} sur ${M.JOURS}</b>${{ matin: 'Matin', evt1: 'Matin', actions: 'Journée', evt2: 'Fin de journée', soir: 'Soir' }[U.bilan ? 'soir' : S.phase] || ''}`;
    const jg = (n, v) => `<div>${n}<b>${v}</b></div>`.replace('</b></div>', `</b></div>`);
    $('jauges').innerHTML = `<div>Mobile Money<b>${F(S.cash)}</b></div>` + [['Énergie', S.nrj], ['Réputation', S.rep], ['Proches', S.pro]].map(([n, v]) => `<div>${n}<div class="barre ${v < 30 ? 'bas' : ''}" role="meter" aria-label="${n}" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><i style="width:${v}%"></i></div></div>`).join('');
    for (const b of document.querySelectorAll('nav button')) b.dataset.i === U.vue ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    $('feuille').innerHTML = typo(VUES[q]()); const cle = q + S.jour + S.phase + S.actions + !!U.res + U.sous; if (cle !== dernier) $('feuille').scrollTop = 0; dernier = cle;
    if (q === 'soir') { V = {}; curseurs(); }
    if (!plein) { eau(M.totalDettes(S)); compter(M.totalDettes(S)); }
    garder();
  }
  function curseurs(actif) {
    const tot = Object.values(V).reduce((a, b) => a + b, 0), r = S.cash - tot;
    for (const el of document.querySelectorAll('input[data-v]')) {
      const k = el.dataset.v, d = M.dette(S, k), plaf = Math.min(S.cash, d ? M.pourSolder(d) : S.cash), v = V[k] || 0;
      el.max = Math.ceil(plaf / 500) * 500; el.disabled = plaf <= 0; if (el !== actif || +el.value > v + 499) el.value = Math.ceil(v / 500) * 500; el.style.setProperty('--p', (plaf ? v / plaf * 100 : 0) + '%'); $('m_' + k).textContent = d && v && v >= M.pourSolder(d) ? 'Soldée · ' + F(v) : F(v);
      el.setAttribute('aria-valuetext', F(v));
    }
    $('reste').textContent = F(r);
  }
  const prevu = () => S.dettes.reduce((t, d) => { const v = V[d.id] || 0; return t + (v >= M.pourSolder(d) ? 0 : d.solde - v); }, 0);

  document.addEventListener('input', e => {
    const k = e.target.dataset?.v; if (!k) return; const d = M.dette(S, k); let libre = S.cash; for (const x in V) if (x !== k) libre -= V[x];
    const plaf = Math.min(libre, d ? M.pourSolder(d) : libre); let v = Math.min(+e.target.value, plaf); V[k] = Math.max(0, v); curseurs(e.target); const p = prevu(); eau(p, true); chiffre = p; $('dette').textContent = F(p);
  });
  const faire = {
    creer() { cree = { ...perso0 }; U.vue = 'creation'; }, continuer() { const d = lire(); S = d.S; U = { ...U, ...d.U }; },
    look(i) { cree.nom = $('nom0').value; cree.look = +i; }, tenue(i) { cree.nom = $('nom0').value; cree.tenue = +i; },
    lancer() { cree.nom = $('nom0').value.trim() || 'Sèna'; neuve(); },
    vue(i) { U.vue = i; U.sur = false; },
    suite() { if (S.phase === 'actions') { U.res = null; if (S.actions >= M.actionsMax) M.suivant(S); } else { U.res = null; M.suivant(S); } },
    choix(i) { const a = photo(S), t = M.choisir(S, +i); U.res = { t, e: ecarts(a, photo(S)) }; bruit(a); },
    agir(i) { if (i === 'nego' || i === 'apprendre') { U.sous = i; return; } mener(i); },
    apprendre(i) { U.sous = null; mener('apprendre', i); }, ouvrir(i) { U.sous = null; U.res = null; M.agir(S, 'nego', i); }, retour() { U.sous = null; },
    offres() { U.sous = 'offres'; }, coup(i) { jouer(i); }, offre(i) { U.sous = null; jouer('proposer', +i); },
    finnego() { S.nego = null; U.res = null; U.sous = null; if (S.actions >= M.actionsMax) M.suivant(S); },
    dormir() { const b = M.finJour(S, V); U.bilan = b; V = {}; son(b.paliers.length ? 'palier' : b.dettes < b.avant ? 'eau' : 'perte'); },
    finbilan() { U.bilan = null; }, retirer() { M.retirer(S, 5000); }, son() { U.son = !U.son; }, sur() { U.sur = true; },
    copier() { const t = coder({ S, U }); const ok = () => { $('copie').textContent = 'Code copié. Garde-le dans une note ou envoie-le-toi.'; }, ko = () => { $('code').value = t; $('code').select(); $('copie').textContent = 'Copie refusée par le navigateur : sélectionne le code ci-dessous.'; }; try { navigator.clipboard.writeText(t).then(ok, ko); } catch (e) { ko(); } return 1; },
    charger() { try { const d = decoder($('code').value); if (d.S.v !== 1) throw 0; S = d.S; U = { ...U, ...d.U, vue: 'jeu' }; } catch (e) { $('copie').textContent = 'Ce code n’est pas valide. Vérifie qu’il est complet.'; return 1; } },
    rejouer() { cree = { ...S.perso }; U.vue = 'creation'; U.sur = false; }, memegraine() { neuve(S.graine, S.perso); }
  };
  function neuve(g, p) { S = M.nouveau(g ?? (Math.random() * 4294967296 >>> 0), { ...(p || cree) }); U = { vue: 'jeu', res: null, sous: null, bilan: null, son: U.son }; chiffre = null; quiAvant = ''; $('app').innerHTML = ''; }
  function bruit(a) { const b = photo(S), g = (b.cash + b['à recevoir'] - b.dette) - (a.cash + a['à recevoir'] - a.dette); son(g > 0 ? 'gain' : g < 0 ? 'perte' : 'tape'); }
  function mener(i, arg) { const a = photo(S), n = M.actionsDispo(S).find(x => x.id === i).nom, t = M.agir(S, i, arg); if (t === null) return; U.res = { n, t, e: ecarts(a, photo(S)) }; bruit(a); }
  function jouer(c, i) { const a = photo(S); M.jouerNego(S, c, i); if (S.nego.fin) { U.res = { t: '', e: ecarts(a, photo(S)) }; son(S.nego.fin.ok ? 'gain' : 'perte'); } }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (!['choix', 'agir', 'dormir', 'coup', 'offre', 'apprendre'].includes(b.dataset.a)) son('tape');
    if (faire[b.dataset.a](b.dataset.i)) return; rendre();
  });
  addEventListener('resize', () => { if (U.vue === 'titre') eau(190000, true); else if (U.vue === 'jeu' && $('jauges')) eau(S.phase === 'soir' && !U.bilan ? prevu() : M.totalDettes(S), true); });
  rendre();
  window.__jeu = { etat: () => S, ui: () => U };
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
