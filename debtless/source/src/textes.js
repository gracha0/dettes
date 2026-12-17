/* Les situations, en dialogues courts. m : tel (messages), appel, pers (la personne vient), radio, soi. */
const BREF = {
  nova: { m: 'tel', x: ['Bonjour. Nos textes sont maintenant écrits par une IA.', 'Ta dernière facture : 35 000 F, jour 4. Merci pour tout.'], c: ['Payez-moi plus tôt, s’il vous plaît', 'Je peux corriger votre IA', 'Trois ans, et c’est tout ?!'] },
  appelafi: { m: 'appel', x: ['Mon enfant… Les 60 000 F, tu te souviens ?'], c: ['Tata, je suis dans l’eau', 'Je paie demain, promis', 'Ne pas décrocher'] },
  offreeclair: { m: 'tel', x: ['15 000 F disponibles TOUT DE SUITE !', 'Un clic et c’est sur ton Mobile Money.'], c: ['Lire les petites lignes', 'Accepter', 'Bloquer'] },
  essence: { m: 'radio', x: ['L’essence prend 30 % ! Transport, gari, tomates : tout va suivre.'], c: ['Faire des provisions', 'Vendre des affiches de prix', 'Faire avec'] },
  harcele: { m: 'pers', x: ['Dis… Ma mère a reçu un message. Il dit que tu es « en fuite ». C’est quoi, ça ?'], c: ['Prévenir tout le monde moi-même', 'Garder les preuves et signaler', 'Baisser les yeux'] },
  ruth: { m: 'pers', x: ['Je veux un catalogue. 38 000 F dans 2 jours. Mais le photographe, 14 000 F, c’est toi qui l’avances.'], c: ['D’accord, j’avance', 'La moitié d’abord', 'Les textes seulement', 'Non merci'] },
  ordi: { m: 'soi', x: ['L’orage a grillé mon ordinateur. 15 000 F de réparation…'], c: ['Payer la réparation', 'Refaire son enseigne en échange', 'Réparer à crédit', 'Travailler au téléphone'] },
  cadenas: { m: 'pers', x: ['Je vous avais prévenu. J’ai mis un cadenas. On ouvre quand on a une solution.'], c: ['10 000 F tout de suite, le reste par écrit', 'Dormir chez Bio', 'Partir marcher'] },
  algo: { m: 'tel', x: ['La plateforme change ses règles !', 'Les articles simples disparaissent.'], c: ['Écrire à mes vrais clients', 'Baisser mes prix'] },
  cousin: { m: 'pers', x: ['La petite… l’école la renvoie demain. Il manque 8 000 F. Je n’ai que toi.'], c: ['Tiens, prends tout', '3 000 F, pas plus', 'J’écris à la directrice', 'Je ne peux pas'] },
  double: { m: 'tel', x: ['DOUBLE ton argent en 48 h !!', 'Tu mets 10 000, tu prends 20 000. Places limitées.'], c: ['Mettre 10 000 F', 'D’où vient le gain ?', 'Supprimer'] },
  amidoit: { m: 'pers', x: ['Ah, te voilà ! Je sais, je sais… je te dois toujours 10 000 F.'], c: ['Tu me paies quand ?', 'Présente-moi plutôt des clients', 'Laisse, on boit un coup'] },
  diaspora: { m: 'tel', x: ['Bonjour de Montréal ! On m’a parlé de vous.', 'Un texte pour demain, 30 dollars ?'], c: ['D’accord', '45 dollars, et c’est parfait', 'Pas ce soir'] },
  coupure: { m: 'soi', x: ['Plus de courant ! 12 % de batterie, et un texte à rendre…'], c: ['Aller au cyber', 'Prévenir le client', 'Dormir'] },
  mariage: { m: 'tel', x: ['Le pagne du mariage est à 7 000 F.', 'Tout le monde a confirmé. Sauf toi.'], c: ['Je paie', 'J’écris plutôt le discours', 'Ne pas répondre'] },
  voisine: { m: 'pers', x: ['Tu écris bien, toi, non ? Mon fils a un entretien demain. Son CV fait honte.'], c: ['Je le fais pour 4 000 F', 'Cadeau, voisine', 'Pas le temps'] },
  telephone: { m: 'soi', x: ['Tiens, mon vieux téléphone. Il marche encore !'], c: ['Le vendre', 'Le garder'] },
  impaye: { m: 'tel', x: ['Le comptable est en voyage.', 'Votre paiement aura 2 jours de retard.'], c: ['−5 % si vous payez ce soir', 'La date était écrite', 'Attendre'] },
  pluie: { m: 'pers', x: ['Il va pleuvoir et les livreurs rentrent. Nous deux, on fait fortune ! Tu viens ?'], c: ['On y va !', 'Je t’écris tes messages', 'Je reste au sec'] },
  collegue: { m: 'pers', x: ['Il me faut quelqu’un pour les mails. 6 000 F la matinée, payés chaque soir.'], c: ['Je prends', 'Je vous automatise tout ça', 'Non merci'] }
};
