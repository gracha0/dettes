/* Décors et personnages, tout en SVG : aucune image à télécharger. */
const Dessin = (() => {
  const PEAU = { a: ['#8d5638', '#6f3f28', '#b0724a'], b: ['#6d402a', '#52301f', '#8e5738'], c: ['#a96f49', '#8a5536', '#cb9062'], d: ['#573222', '#412417', '#774833'] };
  const TENUES = [['#1c9a70', '#f0cf7c', '#0f6b4e'], ['#d08a2e', '#fff0c9', '#9c5f17'], ['#b5473c', '#f6d79a', '#842e27']];
  let uid = 0;
  const motif = (id, t, g) => {
    const [a, b, c] = t;
    return g === 1 ? `<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="${a}"/><path d="M13 3 23 13 13 23 3 13Z" fill="${c}"/><circle cx="13" cy="13" r="3.6" fill="${b}"/><path d="M0 0l4 4M26 0l-4 4M0 26l4-4M26 26l-4-4" stroke="${b}" stroke-width="1.6"/></pattern>`
      : `<pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="${a}"/><circle cx="15" cy="15" r="10" fill="${c}"/><circle cx="15" cy="15" r="6.4" fill="${b}"/><circle cx="15" cy="15" r="3" fill="${a}"/><g fill="${b}"><circle cx="0" cy="0" r="2.6"/><circle cx="30" cy="0" r="2.6"/><circle cx="0" cy="30" r="2.6"/><circle cx="30" cy="30" r="2.6"/></g></pattern>`;
  };
  const CAST = {
    afi: { p: 'b', t: ['#c9922f', '#fff2cf', '#8d5d14'], g: 0, col: 'boubou', tete: 'foulard', boucles: 1, rides: 1 },
    kodjo: { p: 'd', t: ['#e9e2d2', '#b89a5a', '#cfc5ae'], g: 2, col: 'chemise', tete: 'calotte', barbe: '#d9d6cf', lunettes: 1, rides: 1 },
    cedric: { p: 'c', t: ['#2b3a44', '#e8c14e', '#1e2a32'], g: 2, col: 'chemise', tete: 'court', casque: 1 },
    ruth: { p: 'a', t: ['#274b8f', '#f2c14a', '#183468'], g: 1, col: 'robe', tete: 'chignon', boucles: 1 },
    lawson: { p: 'c', t: ['#4a2f45', '#e6c9b0', '#331f30'], g: 2, col: 'veste', tete: 'carre', boucles: 1 },
    bio: { p: 'd', t: ['#d8572f', '#ffe3b0', '#a63d1c'], g: 1, col: 'col rond', tete: 'twists' },
    cousin: { p: 'a', t: ['#3d7f8c', '#f1e7cf', '#28606b'], g: 2, col: 'col rond', tete: 'casquette' },
    cliente: { p: 'a', t: ['#35618a', '#f0dcc0', '#244663'], g: 2, col: 'veste', tete: 'afro', boucles: 1 },
    chef: { p: 'b', t: ['#dfe3dc', '#8aa096', '#b9c2ba'], g: 2, col: 'chemise', tete: 'degrade', lunettes: 1 },
    voisine: { p: 'd', t: ['#8a3f63', '#f4cf8a', '#642a46'], g: 0, col: 'boubou', tete: 'foulard', boucles: 1, rides: 1 },
    maman: { p: 'a', t: ['#1f7a5a', '#f0cf7c', '#0f4a36'], g: 0, col: 'boubou', tete: 'foulard', boucles: 1, rides: 1 },
    amourf: { p: 'a', t: ['#e0a0b0', '#fff2e4', '#a85f78'], g: 2, col: 'robe', tete: 'tresses', boucles: 1 },
    amourh: { p: 'b', t: ['#8fb0c4', '#f0efe9', '#5f8296'], g: 2, col: 'chemise', tete: 'court' },
    rival: { p: 'c', t: ['#7c2d1a', '#f2c14a', '#4f1a0e'], g: 2, col: 'col rond', tete: 'casquette' },
    jeune: { p: 'd', t: ['#f0c02e', '#fff', '#b88a14'], g: 2, col: 'col rond', tete: 'chignon', boucles: 1 },
    employe: { p: 'a', t: ['#f6f1e4', '#274b8f', '#cfc5ae'], g: 2, col: 'robe', tete: 'foulard', boucles: 1 },
    bio2: { p: 'a', t: ['#c7d3d6', '#4a5a60', '#9aabb0'], g: 2, col: 'chemise', tete: 'degrade', lunettes: 1 },
    mentor2: { p: 'c', t: ['#3d4a52', '#e6c9b0', '#262f35'], g: 2, col: 'veste', tete: 'court' },
    guru: { p: 'c', t: ['#17191c', '#e5b93c', '#0c0d0f'], g: 2, col: 'veste', tete: 'court', noires: 1 }
  };
  const NOMS = { afi: 'Tante Afi', kodjo: 'M. Kodjo', cedric: 'Cédric, Prêt Éclair', ruth: 'Ruth', lawson: 'Mme Lawson', cliente: '', chef: '', voisine: '', bio: 'Bio', cousin: 'Dossou', guru: 'Coach Liberté', radio: '' };

  function buste(qui, humeur = 'neutre', perso) {
    if (qui === 'radio') return radio();
    const k = 'b' + (++uid), o = qui === 'heros' ? { p: perso.look === 1 ? 'b' : 'a', t: TENUES[perso.tenue], g: perso.tenue === 1 ? 0 : 1, col: perso.look === 1 ? 'col rond' : 'robe', tete: perso.look === 1 ? 'degrade' : perso.look === 2 ? 'afro' : 'tresses', boucles: perso.look !== 1 } : CAST[qui];
    const [s, o2, l] = PEAU[o.p], noir = '#17110f', cheveux = '#1d1512';
    const tissu = o.g === 2 ? o.t[0] : `url(#${k}m)`;
    const ar = {
      tresses: `<path d="M62 78C56 36 84 18 112 18s56 18 50 62c10 40 12 84 6 128l-16 6-8-104H80l-8 106-18-6c-6-48-4-92 8-132Z" fill="${cheveux}"/><g stroke="#3a2a22" stroke-width="2.4" fill="none">${[58, 66, 74].map((x, i) => `<path d="M${x + 4} 92Q${x - 4} 150 ${x} ${206 - i * 3}"/>`).join('')}${[150, 158, 166].map((x, i) => `<path d="M${x} 92Q${x + 6} 150 ${x + 2} ${200 + i * 3}"/>`).join('')}</g><g fill="#e0b85c">${[[58, 186], [67, 176], [75, 190], [153, 180], [161, 192], [168, 176]].map(([x, y]) => `<rect x="${x - 3}" y="${y}" width="6.4" height="9" rx="2.4"/>`).join('')}</g>`,
      afro: `<path d="M112 4c42 0 66 28 64 64-1 34-22 56-64 56S49 102 48 68C46 32 70 4 112 4Z" fill="${cheveux}"/><path d="M60 44C68 20 92 10 116 11" stroke="#44322a" stroke-width="6" fill="none" stroke-linecap="round"/>`,
      carre: `<path d="M60 130C48 60 74 22 112 22s64 38 52 108c-6 8-18 8-24 2L84 130c-6 8-18 8-24 0Z" fill="${cheveux}"/>`,
      chignon: `<circle cx="112" cy="16" r="20" fill="${cheveux}"/><path d="M97 10q15-12 30 0" stroke="#44322a" stroke-width="3" fill="none"/>`
    }[o.tete] || '';
    const av = {
      tresses: `<path d="M66 84C62 46 84 28 112 28s50 18 46 56c-8-22-22-34-46-34S74 62 66 84Z" fill="${cheveux}"/><path d="M112 29v20M98 31l-6 22M126 31l6 22M86 38l-10 24M138 38l10 24" stroke="#44322a" stroke-width="2"/>`,
      afro: `<path d="M66 84c0-30 18-42 46-42s46 12 46 42c-8-16-22-26-46-26S74 68 66 84Z" fill="${cheveux}"/>`,
      carre: `<path d="M64 96C58 50 84 30 114 30c32 0 50 24 46 66-4-24-12-38-26-44-20 18-46 22-70 44Z" fill="${cheveux}"/>`,
      chignon: `<path d="M66 82c0-36 18-50 46-50s46 14 46 50c-8-18-24-28-46-28S74 64 66 82Z" fill="${cheveux}"/>`,
      court: `<path d="M66 80c-2-34 18-48 46-48s48 14 46 48c-4-14-10-20-16-24H82c-6 4-12 10-16 24Z" fill="${cheveux}"/>`,
      degrade: `<path d="M68 72c0-30 18-46 44-46s44 16 44 46c-4-10-8-14-12-16-20-6-44-6-64 0-4 2-8 6-12 16Z" fill="${cheveux}"/><path d="M67 92q-1-14 3-24M157 92q1-14-3-24" stroke="${cheveux}" stroke-width="4" opacity=".45" fill="none"/>`,
      twists: `<path d="M66 78c0-32 18-46 46-46s46 14 46 46c-6-12-10-16-18-20H84c-8 4-12 8-18 20Z" fill="${cheveux}"/>${[70, 82, 94, 106, 118, 130, 142, 153].map((x, i) => `<rect x="${x - 5}" y="${20 + Math.abs(i - 3.5) * 5}" width="10" height="30" rx="5" fill="${cheveux}" stroke="#33251f" stroke-width="1.6" transform="rotate(${(i - 3.5) * 8} ${x} 46)"/>`).join('')}`,
      foulard: `<path d="M60 84C52 40 80 16 114 18c34 0 58 26 50 66-14-20-32-26-52-26S72 66 60 84Z" fill="${tissu}"/><path d="M140 34c14-26 40-28 44-14 3 12-12 24-32 30Z" fill="${tissu}"/><path d="M148 44c22-4 38 6 34 18-4 10-20 4-36-8Z" fill="${tissu}"/><path d="M62 78c14-18 32-26 50-26s38 8 52 28" stroke="#0004" stroke-width="5" fill="none"/>`,
      calotte: `<path d="M70 66c-2-28 18-40 42-40s44 12 42 40c-24-9-60-9-84 0Z" fill="#23302c"/><path d="M70 66c24-9 60-9 84 0l-1-9c-24-8-58-8-82 0Z" fill="#c9a253"/>`,
      casquette: `<path d="M66 68c-2-32 20-44 46-44s48 12 46 44c-28-8-64-8-92 0Z" fill="#2c6a78"/><path d="M62 70c30-14 72-16 112-2 8 4 6 10-2 10-38-8-74-8-108 0-6 0-8-5-2-8Z" fill="#1e4e59"/><circle cx="112" cy="25" r="3.4" fill="#f1e7cf"/>`
    }[o.tete] || '';
    const H = {
      neutre: { s: [0, 0], b: 'M98 135q14 6 28 0', o: 1 }, souci: { s: [-5, 3], b: 'M99 138q13-7 26 0', o: 1 }, joie: { s: [2, 0], b: 'large', o: .86 },
      fatigue: { s: [-3, 2], b: 'M100 137q12-2 24 0', o: .5 }, colere: { s: [7, -5], b: 'M98 138q14-8 28-1', o: .85 }
    }[humeur] || {};
    const oeil = x => { const h = 7.4 * H.o; return `<path d="M${x - 11} 96q11-${h * 1.5} 22 0-11 ${h * 1.1}-22 0Z" fill="#f7f0e4"/><circle cx="${x + .5}" cy="${95.5}" r="${Math.min(5.2, h * .8)}" fill="${noir}"/><circle cx="${x - 1.2}" cy="93.6" r="1.5" fill="#fff"/><path d="M${x - 12} 96q12-${h * 1.7} 24 0" stroke="${noir}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`; };
    const sourcil = (x, d) => `<path d="M${x - 12} ${82 + (d > 0 ? H.s[1] : H.s[0]) * .6 + 1}q12-7 24 ${0}" stroke="${o.barbe && 0 ? '#ddd' : noir}" stroke-width="4" fill="none" stroke-linecap="round" transform="rotate(${d * H.s[0] * 1.6} ${x} 82)"/>`;
    const bouche = H.b === 'large' ? `<path d="M96 131q16 4 32 0-3 15-16 15T96 131Z" fill="#4a1c18"/><path d="M98.500 132q13.500 3 27 0l-1.500 5q-12 2-24 0Z" fill="#fbf5ea"/>` : `<path d="M98 134q7-6 14-2 7-4 14 2-6 9-14 9t-14-9Z" fill="${o.boucles ? '#8a3a34' : o2}"/><path d="${H.b}" stroke="#3b1712" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    const col = {
      boubou: `<path d="M88 168q24 22 48 0l8 8q-32 34-64 0Z" fill="${o.t[1]}" opacity=".85"/><path d="M112 188v40" stroke="${o.t[1]}" stroke-width="7" opacity=".85"/>`,
      robe: `<path d="M86 166q26 34 52 0l10 4q-36 50-72 0Z" fill="${o.t[2]}"/><g fill="#e0b85c">${[92, 101, 112, 123, 132].map((x, i) => `<circle cx="${x}" cy="${177 + [0, 8, 11, 8, 0][i]}" r="4.4"/>`).join('')}</g>`,
      chemise: `<path d="M90 160 112 186 134 160l14 10-22 30-14-14-14 14-22-30Z" fill="#fff" opacity=".9"/><path d="M112 188v52" stroke="#0003" stroke-width="2"/>`,
      veste: `<path d="M92 164l20 40 20-40 10 6-30 70-30-70Z" fill="${o.noires ? '#f4f1ea' : '#eadccb'}"/><path d="M82 168l30 72M142 168l-30 72" stroke="#0005" stroke-width="3"/>${o.noires ? '<path d="M94 172q18 34 36 0" stroke="#e5b93c" stroke-width="4" fill="none"/>' : ''}`,
      'col rond': `<path d="M86 166q26 24 52 0l7 5q-33 34-66 0Z" fill="${o.t[2]}"/>`
    }[o.col];
    return `<svg viewBox="0 0 220 240" class="buste" aria-hidden="true"><defs>${o.g === 2 ? '' : motif(k + 'm', o.t, o.g)}<clipPath id="${k}f"><path d="M68 78c0-34 20-46 44-46s44 12 44 46c0 22-4 42-13 55-9 14-19 22-31 22s-22-8-31-22c-9-13-13-33-13-55Z"/></clipPath><clipPath id="${k}c"><path d="M8 240c2-42 22-58 58-66 12-3 22-5 24-14h44c2 9 12 11 24 14 36 8 54 24 56 66Z"/></clipPath></defs>
${ar}<path d="M92 136h40v30q-20 22-40 0Z" fill="${o2}"/>
<path d="M8 240c2-42 22-58 58-66 10-2 18-4 22-8q24 24 48 0c4 4 12 6 22 8 36 8 54 24 56 66Z" fill="${tissu}"/>${col}
<g clip-path="url(#${k}c)"><path d="M146 160c50 10 74 40 74 80h-50c4-30-4-56-24-80Z" fill="#000" opacity=".22"/><path d="M8 240c2-42 22-58 58-66" stroke="#ffe2a0" stroke-width="5" fill="none" opacity=".5"/></g>
<ellipse cx="67" cy="98" rx="8" ry="13" fill="${o2}"/><ellipse cx="157" cy="98" rx="8" ry="13" fill="${o2}"/>${o.boucles ? '<circle cx="65" cy="116" r="5" fill="#e0b85c"/><circle cx="159" cy="116" r="5" fill="#c79b41"/>' : ''}
<path d="M68 78c0-34 20-46 44-46s44 12 44 46c0 22-4 42-13 55-9 14-19 22-31 22s-22-8-31-22c-9-13-13-33-13-55Z" fill="${s}"/>
<g clip-path="url(#${k}f)"><path d="M128 28c18 30 20 92-12 130h50V28Z" fill="${o2}" opacity=".55"/><path d="M70 66c-2 24 2 46 12 62" stroke="${l}" stroke-width="7" opacity=".7" fill="none" stroke-linecap="round"/><ellipse cx="88" cy="113" rx="10" ry="6" fill="${l}" opacity=".45"/>${o.barbe ? `<path d="M66 106c6 14 18 20 30 19 8-5 24-5 32 0 12 1 24-5 30-19 2 32-16 58-46 58s-48-26-46-58Z" fill="${o.barbe}"/><path d="M128 125c12 1 24-5 30-19 2 32-16 58-46 58 14-8 18-24 16-39Z" fill="#0002"/>` : ''}</g>
<path d="M107 98c-2 10-6 14-7 18 2 5 8 5 12 5s10 0 12-5c-1-4-4-7-5-12" fill="${o2}" opacity=".6"/><path d="M101 117q4 5 11 4 7 1 11-4" stroke="#2c1710" stroke-width="1.8" opacity=".6" fill="none" stroke-linecap="round"/>
${o.noires ? '<path d="M74 88h32q4 0 3 6-2 14-17 14T74 92ZM118 88h32v4q-1 16-16 16t-17-14q-1-6 1-6Z" fill="#0d0e10"/><path d="M80 92l8 10M124 92l8 10" stroke="#fff5" stroke-width="3"/>' : '<g class="yeux">' + oeil(92) + oeil(133) + '</g>'}${sourcil(92, 1)}${sourcil(133, -1)}<g class="bouche">${bouche}</g>
${humeur === 'fatigue' || o.rides ? `<path d="M83 105q9 4 17 1M125 106q8 3 17-1" stroke="${o2}" stroke-width="2" fill="none"/>` : ''}
${av}${o.lunettes ? '<g fill="none" stroke="#d8b25a" stroke-width="2.6"><rect x="76" y="86" width="32" height="22" rx="9"/><rect x="117" y="86" width="32" height="22" rx="9"/><path d="M108 95q4.500-4 9 0"/></g>' : ''}
${o.casque ? '<path d="M62 92c-4-46 20-66 50-66s54 20 50 66" stroke="#3d4a52" stroke-width="7" fill="none"/><rect x="54" y="86" width="17" height="28" rx="8" fill="#e8c14e"/><rect x="153" y="86" width="17" height="28" rx="8" fill="#b8932e"/><path d="M63 112q2 30 34 31" stroke="#3d4a52" stroke-width="4" fill="none"/><circle cx="98" cy="143" r="5" fill="#e8c14e"/>' : ''}</svg>`;
  }
  const radio = () => `<svg viewBox="0 0 220 240" class="buste" aria-hidden="true"><path d="M156 84 190 8" stroke="#d8d2c2" stroke-width="4"/><circle cx="190" cy="8" r="5" fill="#e0b85c"/><path d="M50 84q60-50 120 0" stroke="#59443a" stroke-width="10" fill="none"/><rect x="18" y="80" width="186" height="130" rx="18" fill="#b5473c"/><path d="M186 80q18 0 18 18v94q0 18-18 18h-26V80Z" fill="#000" opacity=".2"/><rect x="18" y="80" width="186" height="130" rx="18" fill="none" stroke="#ffd9a0" stroke-opacity=".35" stroke-width="3"/><circle cx="74" cy="148" r="42" fill="#2a1a17"/><circle cx="74" cy="148" r="34" fill="#4a322b"/>${[10, 18, 26].map(r => `<circle cx="74" cy="148" r="${r}" fill="none" stroke="#2a1a17" stroke-width="3"/>`).join('')}<rect x="126" y="102" width="64" height="28" rx="5" fill="#f6e3b4"/><path d="M132 120h52M138 112v8M150 108v12M162 112v8M174 108v12" stroke="#6b4a2a" stroke-width="2"/><path d="M156 104v24" stroke="#b5473c" stroke-width="3"/><circle cx="142" cy="164" r="14" fill="#e0b85c"/><path d="M142 164l7-9" stroke="#59443a" stroke-width="3"/><circle cx="178" cy="164" r="10" fill="#f6e3b4"/><rect x="38" y="210" width="26" height="10" rx="4" fill="#2a1a17"/><rect x="158" y="210" width="26" height="10" rx="4" fill="#2a1a17"/></svg>`;

  return { buste, NOMS, TENUES };
})();
