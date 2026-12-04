window.XMS_DATA = (() => {
/* =================== CONTENU =================== */
const J = (id,label,family,skills,missions,ach)=>({id,label,family,skills,missions,achievementsExamples:ach});
const JOBS = [
 J('vendeur','Vendeur / Vendeuse','vente',['Accueil et conseil client','Encaissement','Mise en rayon','Gestion des stocks','Techniques de vente','Merchandising'],['Accueillir et conseiller les clients','Mettre en valeur les produits en rayon','Encaisser les achats','Participer aux inventaires','Réaliser des ventes additionnelles'],['Dépassement des objectifs de vente de 15 %','Formation de 3 nouveaux vendeurs']),
 J('caissier','Caissier / Caissière','vente',['Encaissement','Gestion de caisse','Accueil client','Rendu de monnaie','Rigueur dans les comptes'],['Encaisser les achats des clients','Tenir et contrôler ma caisse','Renseigner les clients','Gérer les retours et échanges'],['Zéro écart de caisse sur 12 mois']),
 J('conseiller-clientele','Conseiller / Conseillère clientèle','vente',['Écoute client','Traitement des réclamations','Outils informatiques (CRM)','Expression orale','Vente de services'],['Répondre aux appels et messages des clients','Trouver des solutions aux réclamations','Proposer des offres adaptées','Suivre les dossiers clients'],['Taux de satisfaction client de 95 %']),
 J('employe-libre-service','Employé(e) de libre-service','vente',['Mise en rayon','Rotation des produits','Étiquetage','Réception des marchandises','Propreté du rayon'],['Réceptionner et ranger les marchandises','Remplir les rayons','Vérifier les dates de péremption','Renseigner les clients'],['Réorganisation d’un rayon complet']),
 J('serveur','Serveur / Serveuse','restauration',['Service en salle','Prise de commande','Conseil sur les plats','Encaissement','Travail en équipe','Hygiène'],['Accueillir et installer les clients','Prendre les commandes et servir','Dresser et débarrasser les tables','Encaisser les additions'],['Service de 80 couverts par soir']),
 J('commis-cuisine','Commis de cuisine','restauration',['Préparations de base','Règles d’hygiène (HACCP)','Découpe des légumes','Rangement des marchandises','Rapidité'],['Préparer les légumes et les ingrédients','Aider le cuisinier pendant le service','Nettoyer le poste de travail','Ranger les livraisons'],['Mise en place pour 120 couverts']),
 J('cuisinier','Cuisinier / Cuisinière','restauration',['Cuisson et assaisonnement','Hygiène (HACCP)','Création de plats','Gestion des stocks','Organisation du service'],['Préparer les plats de la carte','Contrôler la qualité des produits','Gérer les commandes fournisseurs','Encadrer les commis'],['Création d’une nouvelle carte de saison','Baisse du gaspillage de 20 %']),
 J('plongeur','Plongeur / Plongeuse','restauration',['Nettoyage de la vaisselle','Hygiène','Rangement','Rapidité','Travail en équipe'],['Laver la vaisselle et les ustensiles','Nettoyer la cuisine','Ranger la vaisselle propre','Sortir les poubelles et trier les déchets'],['Respect total des contrôles d’hygiène']),
 J('employe-restauration-rapide','Équipier / Équipière en restauration rapide','restauration',['Préparation rapide','Encaissement','Accueil client','Hygiène','Travail en équipe'],['Préparer les commandes','Encaisser les clients','Nettoyer la salle et le comptoir','Réapprovisionner les postes'],['Élu équipier du mois']),
 J('aide-domicile','Aide à domicile','aide-personne',['Entretien du logement','Aide aux repas','Courses','Écoute','Respect de l’intimité'],['Entretenir le logement des personnes aidées','Préparer les repas','Faire les courses','Tenir compagnie et rassurer'],['Suivi régulier de 8 personnes']),
 J('auxiliaire-vie','Auxiliaire de vie','aide-personne',['Aide à la toilette','Aide aux déplacements','Aide aux repas','Bienveillance','Transmission aux familles'],['Aider à la toilette et à l’habillage','Accompagner les sorties et rendez-vous','Aider à la prise des repas','Informer la famille et l’équipe'],['Accompagnement de personnes en fin de vie']),
 J('garde-enfants','Garde d’enfants','aide-personne',['Sécurité des enfants','Activités d’éveil','Aide aux devoirs','Repas et hygiène','Patience'],['Aller chercher les enfants à l’école','Préparer le goûter et le repas','Aider aux devoirs','Proposer des jeux et activités'],['Garde de 3 enfants pendant 2 ans']),
 J('agent-entretien','Agent d’entretien','proprete',['Nettoyage des locaux','Produits d’entretien','Utilisation de machines','Tri des déchets','Autonomie'],['Nettoyer les bureaux et les parties communes','Vider les poubelles et trier les déchets','Utiliser une autolaveuse','Signaler les anomalies'],['Entretien de 2 000 m² de bureaux']),
 J('macon','Maçon / Maçonne','btp',['Lecture de plans','Montage de murs','Coffrage et ferraillage','Pose de parpaings','Sécurité sur chantier'],['Monter des murs en parpaings et briques','Préparer le béton','Réaliser des fondations','Respecter les règles de sécurité'],['Construction de 6 maisons individuelles']),
 J('electricien','Électricien / Électricienne','btp',['Lecture de schémas électriques','Pose de tableaux électriques','Câblage','Normes NF C 15-100','Habilitation électrique','Dépannage'],['Installer les réseaux électriques','Poser et raccorder les tableaux','Mettre aux normes des installations','Dépanner les clients'],['Rénovation électrique de 30 logements']),
 J('plombier','Plombier / Plombière','btp',['Pose de sanitaires','Soudure','Lecture de plans','Dépannage','Chauffage'],['Installer les canalisations et sanitaires','Réparer les fuites','Poser des chauffe-eau','Conseiller les clients'],['Plus de 200 interventions de dépannage par an']),
 J('peintre','Peintre en bâtiment','btp',['Préparation des supports','Peinture intérieure et extérieure','Pose de papier peint','Enduits','Finitions soignées'],['Préparer et protéger les surfaces','Appliquer enduits et peintures','Poser des revêtements muraux','Nettoyer le chantier'],['Rénovation complète d’un immeuble de 12 logements']),
 J('manoeuvre','Manœuvre / Ouvrier polyvalent','btp',['Port de charges','Nettoyage de chantier','Aide aux ouvriers','Sécurité','Ponctualité'],['Approvisionner les postes en matériaux','Préparer le mortier','Nettoyer et ranger le chantier','Aider les ouvriers qualifiés'],['Aucun accident en 2 ans de chantier']),
 J('preparateur-commandes','Préparateur / Préparatrice de commandes','logistique',['Préparation de commandes','Lecteur code-barres','Conduite de transpalette','Emballage','Respect des délais'],['Préparer les commandes à partir des bons','Scanner et contrôler les produits','Emballer et étiqueter les colis','Ranger l’entrepôt'],['Taux d’erreur inférieur à 0,5 %']),
 J('cariste','Cariste','logistique',['CACES 1, 3 et 5','Chargement et déchargement','Gestion des stocks','Sécurité','Logiciel d’entrepôt'],['Charger et décharger les camions','Ranger les palettes en hauteur','Contrôler les livraisons','Tenir les stocks à jour'],['Zéro casse sur une année']),
 J('chauffeur-livreur','Chauffeur livreur / Chauffeuse livreuse','logistique',['Permis B ou C','Organisation des tournées','Relation client','Chargement du véhicule','Ponctualité'],['Charger le véhicule','Livrer les clients selon la tournée','Faire signer les bons de livraison','Entretenir le véhicule'],['Jusqu’à 120 livraisons par jour']),
 J('magasinier','Magasinier / Magasinière','logistique',['Réception des marchandises','Inventaires','Rangement','Outils informatiques','Conduite de chariot'],['Réceptionner et contrôler les livraisons','Ranger les produits','Préparer les sorties de stock','Réaliser les inventaires'],['Réorganisation de l’entrepôt']),
 J('secretaire','Secrétaire','administratif',['Accueil téléphonique','Prise de rendez-vous','Traitement de texte et tableur','Classement','Rédaction de courriers'],['Accueillir et orienter les visiteurs','Gérer les agendas','Rédiger les courriers','Classer les dossiers'],['Mise en place d’un classement numérique']),
 J('assistant-administratif','Assistant(e) administratif(ve)','administratif',['Gestion administrative','Saisie de données','Suivi des factures','Pack Office','Organisation'],['Saisir et suivre les factures','Préparer les dossiers','Organiser les réunions','Répondre aux mails'],['Réduction des délais de paiement de 10 jours']),
 J('comptable','Comptable','administratif',['Saisie comptable','Rapprochements bancaires','Déclarations de TVA','Bilans','Logiciels comptables'],['Saisir les opérations comptables','Faire les rapprochements bancaires','Préparer les déclarations fiscales','Participer aux bilans'],['Clôture annuelle avancée de 3 semaines']),
 J('agent-accueil','Agent d’accueil','administratif',['Accueil physique et téléphonique','Orientation du public','Gestion du courrier','Calme et diplomatie','Outils informatiques'],['Accueillir et orienter le public','Répondre au téléphone','Gérer le courrier','Remettre les badges visiteurs'],['Accueil de 150 visiteurs par jour']),
 J('aide-soignant','Aide-soignant(e)','sante',['Soins d’hygiène et de confort','Prise des constantes','Aide à la mobilité','Transmissions écrites','Bienveillance'],['Réaliser les soins d’hygiène','Surveiller l’état des patients','Aider aux repas','Transmettre les observations à l’équipe'],['Tutorat de stagiaires aides-soignants']),
 J('infirmier','Infirmier / Infirmière','sante',['Soins techniques','Administration des traitements','Surveillance clinique','Dossier patient informatisé','Éducation à la santé'],['Réaliser les soins prescrits','Préparer et donner les traitements','Surveiller l’évolution des patients','Coordonner avec les médecins'],['Mise en place d’un protocole de prévention des chutes']),
 J('ash','Agent de service hospitalier (ASH)','sante',['Bionettoyage','Hygiène hospitalière','Distribution des repas','Discrétion','Travail en équipe'],['Nettoyer les chambres et les locaux','Distribuer les repas','Gérer le linge','Respecter les protocoles d’hygiène'],['Zéro non-conformité aux audits d’hygiène']),
 J('developpeur-web','Développeur / Développeuse web','informatique',['HTML et CSS','JavaScript','React','Bases de données','Git','Accessibilité web'],['Développer des pages et applications web','Corriger les anomalies','Écrire des tests','Travailler avec les designers'],['Mise en ligne d’un site utilisé par 20 000 personnes']),
 J('technicien-support','Technicien(ne) support informatique','informatique',['Dépannage matériel et logiciel','Installation de postes','Réseaux','Assistance utilisateurs','Gestion des tickets'],['Répondre aux demandes des utilisateurs','Installer et configurer les ordinateurs','Résoudre les pannes','Rédiger des guides simples'],['Temps de résolution divisé par deux']),
];
const QUALITIES = ['Ponctuel(le)','Sérieux(se)','Motivé(e)','Souriant(e)','Organisé(e)','Autonome','Rigoureux(se)','Patient(e)','Curieux(se)','Dynamique','Adaptable','Fiable','À l’écoute','Esprit d’équipe','Polyvalent(e)','Calme','Persévérant(e)','Créatif(ve)','Discret(ète)','Bienveillant(e)','Réactif(ve)','Honnête'];
const REPHRASINGS = [
 {from:"j’ai fait",to:"j’ai réalisé"},{from:"je faisais",to:"je réalisais"},{from:"je m’occupais de",to:"chargé(e) de"},
 {from:"j’aidais",to:"j’accompagnais"},{from:"j’ai aidé",to:"j’ai accompagné"},{from:"je rangeais",to:"j’organisais"},
 {from:"je nettoyais",to:"j’assurais l’entretien de"},{from:"je vendais",to:"je conseillais et vendais"},{from:"je parlais aux clients",to:"j’accueillais et conseillais les clients"},
 {from:"des trucs",to:"des tâches"},{from:"un peu de tout",to:"des missions variées"}];
const LETTERS = {
 debutant:[
  {id:'d1',name:'Premier emploi',paragraphs:[
   "Actuellement à la recherche d’un premier emploi, je vous propose ma candidature pour le poste de {poste} au sein de {entreprise}.",
   "Au cours de {experienceCle}, j’ai appris à travailler avec rigueur et à respecter les consignes. Cette expérience m’a donné envie de m’investir dans ce métier.",
   "Je mets à votre service mes qualités : {qualites}. Je suis prêt(e) à apprendre rapidement et à m’adapter à votre organisation.",
   "Je serais heureux(se) de vous rencontrer pour vous présenter ma motivation. Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées."]},
  {id:'d2',name:'Motivation d’abord',paragraphs:[
   "Votre offre pour le poste de {poste} a retenu toute mon attention, et je souhaite vivement rejoindre {entreprise}.",
   "Grâce à {experienceCle}, j’ai découvert le monde du travail et l’importance du travail bien fait.",
   "On me décrit comme une personne aux qualités suivantes : {qualites}. Je suis disponible rapidement et motivé(e) pour progresser à vos côtés.",
   "Dans l’attente de votre réponse, je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées."]}],
 intermediaire:[
  {id:'i1',name:'Expérience utile',paragraphs:[
   "Je vous propose ma candidature pour le poste de {poste} au sein de {entreprise}.",
   "Mon expérience de {experienceCle} m’a permis d’acquérir des savoir-faire directement utiles pour ce poste et de devenir rapidement opérationnel(le).",
   "Je m’appuie sur mes qualités : {qualites}. Rejoindre votre équipe serait pour moi l’occasion de mettre ces atouts au service de vos objectifs.",
   "Je reste à votre disposition pour un entretien. Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées."]},
  {id:'i2',name:'Nouvelle étape',paragraphs:[
   "Désireux(se) de donner un nouvel élan à mon parcours, je souhaite rejoindre {entreprise} en tant que {poste}.",
   "En tant que {experienceCle}, j’ai pris l’habitude de travailler en autonomie tout en respectant les priorités de l’équipe.",
   "Mes qualités — {qualites} — sont des atouts que je serais heureux(se) de mettre à votre service.",
   "Je serais ravi(e) d’échanger avec vous lors d’un entretien. Veuillez agréer, Madame, Monsieur, mes salutations distinguées."]}],
 confirme:[
  {id:'c1',name:'Expertise',paragraphs:[
   "Fort(e) d’une solide expérience, je vous adresse ma candidature pour le poste de {poste} au sein de {entreprise}.",
   "Mon parcours, notamment en tant que {experienceCle}, m’a permis de prendre des responsabilités, d’obtenir des résultats concrets et d’accompagner des équipes.",
   "Reconnu(e) pour les qualités suivantes : {qualites}, je souhaite mettre mon expertise au service de vos projets.",
   "Je me tiens à votre disposition pour en discuter lors d’un entretien. Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées."]},
  {id:'c2',name:'Résultats',paragraphs:[
   "Le poste de {poste} au sein de {entreprise} correspond pleinement à mon parcours et à mes ambitions. C’est avec intérêt que je souhaite rejoindre votre équipe.",
   "En tant que {experienceCle}, j’ai piloté des missions variées et contribué à l’amélioration des résultats de mon équipe.",
   "Mes qualités — {qualites} — me permettront de m’intégrer rapidement et d’apporter une vraie valeur ajoutée.",
   "Je serais heureux(se) de vous exposer ma vision lors d’un entretien. Veuillez agréer, Madame, Monsieur, mes salutations distinguées."]}]};
const TEMPLATES = [
 {id:'deb-A',level:'debutant',name:'Lumière',layout:'A',c1:'#e5533d',c2:'#fde3dd',cls:'airy',maxPages:1},
 {id:'deb-B',level:'debutant',name:'Lagon',layout:'B',c1:'#0f8b8d',c2:'#d7f0ef',cls:'airy',maxPages:1},
 {id:'deb-C',level:'debutant',name:'Prune',layout:'B',c1:'#7b3fa0',c2:'#efe3f6',cls:'',maxPages:1},
 {id:'deb-D',level:'debutant',name:'Matin',layout:'C',c1:'#315b7d',c2:'#e5edf3',cls:'airy',maxPages:1},
 {id:'int-A',level:'intermediaire',name:'Équilibre',layout:'A',c1:'#1f4e79',c2:'#dde8f3',cls:'',maxPages:1},
 {id:'int-B',level:'intermediaire',name:'Forêt',layout:'B',c1:'#2d6a4f',c2:'#dcefe5',cls:'',maxPages:1},
 {id:'int-C',level:'intermediaire',name:'Ardoise',layout:'C',c1:'#37474f',c2:'#e3e7e9',cls:'',maxPages:1},
 {id:'int-D',level:'intermediaire',name:'Terracotta',layout:'A',c1:'#a34f36',c2:'#f3e5de',cls:'',maxPages:1},
 {id:'con-A',level:'confirme',name:'Classique',layout:'C',c1:'#16213a',c2:'#e4e6ec',cls:'serif dense',maxPages:2},
 {id:'con-B',level:'confirme',name:'Direction',layout:'A',c1:'#2b2d42',c2:'#e6e6ec',cls:'dense',maxPages:2},
 {id:'con-C',level:'confirme',name:'Bordeaux',layout:'C',c1:'#7a1f2b',c2:'#f2e2e4',cls:'dense',maxPages:2},
 {id:'con-D',level:'confirme',name:'Impact',layout:'B',c1:'#243b53',c2:'#e4ebf1',cls:'dense',maxPages:2},
 // Modèles premium (offres Plus et Pro)
 {id:'deb-P1',level:'debutant',name:'Signature',layout:'D',c1:'#8a5a2b',c2:'#f4ece3',cls:'airy',maxPages:1,premium:true},
 {id:'deb-P2',level:'debutant',name:'Parcours',layout:'E',c1:'#0e7c66',c2:'#dcf1ea',cls:'airy',maxPages:1,premium:true},
 {id:'deb-P3',level:'debutant',name:'Atout',layout:'F',c1:'#d9483a',c2:'#fdeae6',cls:'airy',maxPages:1,premium:true},
 {id:'int-P1',level:'intermediaire',name:'Signature',layout:'D',c1:'#1d3557',c2:'#e3e9f2',cls:'',maxPages:1,premium:true},
 {id:'int-P2',level:'intermediaire',name:'Parcours',layout:'E',c1:'#3a5ba0',c2:'#e2e8f6',cls:'',maxPages:1,premium:true},
 {id:'int-P3',level:'intermediaire',name:'Atout',layout:'F',c1:'#6d3fa0',c2:'#eee6f7',cls:'',maxPages:1,premium:true},
 {id:'con-P1',level:'confirme',name:'Signature',layout:'D',c1:'#5b2a3c',c2:'#f1e4e9',cls:'dense',maxPages:2,premium:true},
 {id:'con-P2',level:'confirme',name:'Parcours',layout:'E',c1:'#2f3e46',c2:'#e3e8ea',cls:'dense',maxPages:2,premium:true},
 {id:'con-P3',level:'confirme',name:'Atout',layout:'F',c1:'#0f1b3d',c2:'#e5e8f0',cls:'dense',maxPages:2,premium:true},
 {id:'deb-P4',level:'debutant',name:'Angle',layout:'G',c1:'#f2b705',c2:'#fdf1cc',cls:'airy',maxPages:1,premium:true},
 {id:'deb-P5',level:'debutant',name:'Mosaïque',layout:'H',c1:'#2a7f8f',c2:'#e3f1f3',cls:'airy',maxPages:1,premium:true},
 {id:'deb-P6',level:'debutant',name:'Vague',layout:'I',c1:'#2f5d73',c2:'#e2edf2',cls:'airy',maxPages:1,premium:true},
 {id:'int-P4',level:'intermediaire',name:'Angle',layout:'G',c1:'#e5533d',c2:'#fde4df',cls:'',maxPages:1,premium:true},
 {id:'int-P5',level:'intermediaire',name:'Mosaïque',layout:'H',c1:'#1f6f5c',c2:'#e2f2ec',cls:'',maxPages:1,premium:true},
 {id:'int-P6',level:'intermediaire',name:'Vague',layout:'I',c1:'#4a3f7a',c2:'#e9e6f5',cls:'',maxPages:1,premium:true},
 {id:'con-P4',level:'confirme',name:'Angle',layout:'G',c1:'#2bb3a3',c2:'#d9f3ef',cls:'dense',maxPages:2,premium:true},
 {id:'con-P5',level:'confirme',name:'Mosaïque',layout:'H',c1:'#3c4f8c',c2:'#e4e8f5',cls:'dense',maxPages:2,premium:true},
 {id:'con-P6',level:'confirme',name:'Vague',layout:'I',c1:'#7a3b2e',c2:'#f4e6e2',cls:'dense',maxPages:2,premium:true},
 {id:'deb-P7',level:'debutant',name:'Clarté',layout:'J',c1:'#d9773f',c2:'#f4d7c3',cls:'airy',maxPages:1,premium:true},
 {id:'int-P7',level:'intermediaire',name:'Clarté',layout:'J',c1:'#2f7fa8',c2:'#d4e7f2',cls:'',maxPages:1,premium:true},
 {id:'con-P7',level:'confirme',name:'Clarté',layout:'J',c1:'#c0603a',c2:'#efd2c2',cls:'dense',maxPages:2,premium:true},
 {id:'deb-P8',level:'debutant',name:'Horizon',layout:'K',c1:'#1f3a5f',c2:'#dde6f1',cls:'airy',maxPages:1,premium:true},
 {id:'deb-P9',level:'debutant',name:'Éclat',layout:'L',c1:'#0e8a8a',c2:'#d8f0ef',cls:'airy',maxPages:1,premium:true},
 {id:'deb-P10',level:'debutant',name:'Épure',layout:'M',c1:'#b0703c',c2:'#f5ebe1',cls:'airy',maxPages:1,premium:true},
 {id:'int-P8',level:'intermediaire',name:'Horizon',layout:'K',c1:'#23344d',c2:'#e1e7ef',cls:'',maxPages:1,premium:true},
 {id:'int-P9',level:'intermediaire',name:'Éclat',layout:'L',c1:'#b03a48',c2:'#f6e2e5',cls:'',maxPages:1,premium:true},
 {id:'int-P10',level:'intermediaire',name:'Épure',layout:'M',c1:'#3d5a40',c2:'#e5ede5',cls:'',maxPages:1,premium:true},
 {id:'con-P8',level:'confirme',name:'Horizon',layout:'K',c1:'#1d2b36',c2:'#e2e7eb',cls:'dense',maxPages:2,premium:true},
 {id:'con-P9',level:'confirme',name:'Éclat',layout:'L',c1:'#284b8c',c2:'#e1e8f5',cls:'dense',maxPages:2,premium:true},
 {id:'con-P10',level:'confirme',name:'Épure',layout:'M',c1:'#7a2e3b',c2:'#f2e4e7',cls:'dense',maxPages:2,premium:true}];
const LEVELS = {debutant:{name:'Débutant',desc:'Premier emploi, études, stages ou petits boulots. CV d’une page, mis en avant : vos qualités et votre formation.'},
 intermediaire:{name:'Intermédiaire',desc:'2 à 7 ans d’expérience. CV d’une page, mis en avant : vos expériences et compétences.'},
 confirme:{name:'Confirmé',desc:'8 ans d’expérience ou plus. CV d’une ou deux pages, mis en avant : vos réalisations et responsabilités.'}};return {JOBS, QUALITIES, REPHRASINGS, LETTERS, TEMPLATES, LEVELS};
})();

