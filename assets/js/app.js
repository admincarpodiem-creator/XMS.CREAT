(() => {
/* Configuration publique et catalogues chargés avant ce fichier. */
const {supabaseUrl:SB_URL, supabasePublishableKey:SB_KEY}=window.XMS_CONFIG;
const {JOBS,QUALITIES,REPHRASINGS,LETTERS,TEMPLATES,LEVELS}=window.XMS_DATA;
/* =================== DOMAINE =================== */
const suggestLevel=(hasWorked,years)=>!hasWorked||years<2?'debutant':years<8?'intermediaire':'confirme';
const SECTION_ORDER={debutant:['summary','skills','qualities','education','experiences','languages','licence','interests'],
 intermediaire:['experiences','skills','education','summary','qualities','languages','licence','interests'],
 confirme:['summary','achievements','experiences','skills','education','qualities','languages','licence','interests']};
const STEPS={debutant:['identity','target','summary','skills','education','experiences','languages','licence','interests'],
 intermediaire:['identity','target','experiences','skills','education','summary','languages','licence','interests'],
 confirme:['identity','target','summary','achievements','experiences','skills','education','languages','licence','interests']};
const STEP_TITLES={identity:'Vos coordonnées',target:'Le métier visé',summary:'Votre présentation',achievements:'Vos réalisations clés',experiences:'Vos expériences',skills:'Compétences et qualités',education:'Votre formation',languages:'Langues',licence:'Permis et mobilité',interests:'Centres d\'intérêt'};
const emptyResume=level=>({schemaVersion:1,level,templateId:'',identity:{firstName:'',lastName:'',email:'',phone:'',city:'',photoDataUrl:'',showPhoto:false},
 targetJob:{jobId:'',title:''},summary:'',experiences:[],achievements:[],education:[],skills:[],qualities:[],languages:[],drivingLicence:[],mobility:'',interests:[]});
const norm=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const searchJobs=q=>{const n=norm(q);if(!n)return[];const w=n.split(' ');return JOBS.filter(j=>{const l=norm(j.label+' '+j.family);return w.every(x=>l.includes(x))}).slice(0,8)};
const getJob=id=>JOBS.find(j=>j.id===id);

/* =================== BROUILLON LOCAL =================== */
const KEY='xms.creat.draft',LKEY='xms.creat.letter';
const load=k=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&v.schemaVersion===1?v:null}catch(e){return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let R=load(KEY);
let L=load(LKEY);
let stepIdx=0;
const persist=()=>save(KEY,R);

/* =================== OUTILS =================== */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const app=$('#app');
const getP=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
const setP=(o,p,v)=>{const k=p.split('.');const last=k.pop();const t=k.reduce((a,x)=>a[x],o);t[last]=v};
const fmtDate=d=>d?d.split('-').reverse().join('/'):'';
const lines=s=>(s||'').split('\n').map(x=>x.trim()).filter(Boolean);

/* =================== RENDU CV =================== */
function sectionHtml(key,r){
 const h=t=>`<h4>${t}</h4>`;
 switch(key){
  case 'summary':return r.summary.trim()?`<section>${h(r.level==='debutant'?'Profil':'Présentation')}<p style="margin:0">${esc(r.summary)}</p></section>`:'';
  case 'achievements':{const a=r.achievements.filter(x=>x.trim());return a.length?`<section>${h('Réalisations clés')}<ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`:''}
  case 'experiences':{const x=r.experiences.filter(e=>e.title||e.employer);if(!x.length)return'';
   return `<section>${h(r.level==='debutant'?'Expériences (stages, jobs, bénévolat)':'Expérience professionnelle')}${x.map(e=>`<div class="xp"><div class="t">${esc(e.title)}${e.employer?' — '+esc(e.employer):''}</div><div class="m">${[e.city,[fmtDate(e.start),e.end?fmtDate(e.end):(e.start?'aujourd\'hui':'')].filter(Boolean).join(' – ')].filter(Boolean).map(esc).join(' · ')}</div>${e.missions.length?`<ul>${e.missions.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:''}</div>`).join('')}</section>`}
  case 'education':{const x=r.education.filter(e=>e.title);return x.length?`<section>${h('Formation')}${x.map(e=>`<div class="xp"><div class="t">${esc(e.title)}</div><div class="m">${[e.school,e.year].filter(Boolean).map(esc).join(' · ')}</div></div>`).join('')}</section>`:''}
  case 'skills':return r.skills.length?`<section>${h('Compétences')}<ul>${r.skills.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></section>`:'';
  case 'qualities':return r.qualities.length?`<section>${h('Qualités')}<div class="tags">${r.qualities.map(s=>`<span>${esc(s)}</span>`).join('')}</div></section>`:'';
  case 'languages':{const x=r.languages.filter(l=>l.name);return x.length?`<section>${h('Langues')}<ul>${x.map(l=>`<li>${esc(l.name)}${l.level?' : '+esc(l.level):''}</li>`).join('')}</ul></section>`:''}
  case 'licence':return (r.drivingLicence.length||r.mobility)?`<section>${h('Permis et mobilité')}${r.drivingLicence.length?`<div>Permis ${r.drivingLicence.map(esc).join(', ')}</div>`:''}${r.mobility?`<div>${esc(r.mobility)}</div>`:''}</section>`:'';
  case 'interests':return r.interests.length?`<section>${h('Centres d\'intérêt')}<div>${r.interests.map(esc).join(' · ')}</div></section>`:'';
 }return'';
}
function cvHtml(r,t){
 const id=r.identity,name=esc((id.firstName+' '+id.lastName).trim()||'Prénom Nom'),job=esc(r.targetJob.title);
 const contact=[id.phone,id.email,id.city].filter(Boolean).map(esc);
 const photo=id.showPhoto&&id.photoDataUrl?`<img class="photo" src="${id.photoDataUrl}" alt="">`:'';
 const order=SECTION_ORDER[r.level];
 const SIDE=['skills','qualities','languages','licence','interests'];
 const style=`--c1:${t.c1};--c2:${t.c2}`;
 const fixed=t.maxPages===1?' fixed':'';
 if(t.layout==='A'){
  const side=order.filter(k=>SIDE.includes(k)).map(k=>sectionHtml(k,r)).join('');
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>sectionHtml(k,r)).join('');
  return `<div class="page${fixed}"><div class="cv L-A ${t.cls}" style="${style}"><div class="side">${photo?photo+'<div style="height:5mm"></div>':''}<p class="name" style="font-size:18pt">${name}</p>${job?`<p class="job">${job}</p>`:''}<div class="contact" style="margin:6mm 0">${contact.map(c=>`<div>${c}</div>`).join('')}</div>${side}</div><div class="mainc">${main}</div></div></div>`;
 }
 if(t.layout==='B'){
  const side=order.filter(k=>SIDE.includes(k)).map(k=>sectionHtml(k,r)).join('');
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>sectionHtml(k,r)).join('');
  return `<div class="page${fixed}"><div class="cv L-B ${t.cls}" style="${style}"><div class="band"><div><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}<div class="contact">${contact.join(' · ')}</div></div>${photo}</div><div class="body"><div>${main}</div><div>${side}</div></div></div></div>`;
 }
 return `<div class="page${fixed}"><div class="cv L-C ${t.cls}" style="${style}"><div class="head"><div><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}<div class="contact">${contact.join(' · ')}</div></div>${photo}</div>${order.map(k=>sectionHtml(k,r)).join('')}</div></div>`;
}
function measure(html){
 const box=document.createElement('div');box.style.cssText='position:absolute;left:-9999px;top:0';box.innerHTML=html.replace(' fixed','');
 document.body.appendChild(box);const p=box.firstElementChild;const mm=p.offsetWidth/210;
 const cv=p.firstElementChild;const h=Math.max(cv.scrollHeight,p.scrollHeight);box.remove();
 return Math.max(1,Math.ceil(h/(297*mm)-0.01));
}
const tplFor=r=>TEMPLATES.find(t=>t.id===r.templateId&&t.level===r.level)||TEMPLATES.find(t=>t.level===r.level);

/* =================== LETTRE =================== */
function joinQualities(q){q=q.slice(0,3).map(x=>x.charAt(0).toLowerCase()+x.slice(1));return q.length<2?q.join(''):q.slice(0,-1).join(', ')+' et '+q[q.length-1]}
function keyExperience(r){
 const xp=r.experiences.find(e=>e.title);const ed=r.education.find(e=>e.title);
 const xpPhrase=e=>(r.level==='debutant'?'mon expérience de ':'')+e.title.toLowerCase()+(e.employer?' chez '+e.employer:'');
 if(r.level==='debutant'){if(ed)return 'ma formation « '+ed.title+' »'+(ed.school?' ('+ed.school+')':'');if(xp)return xpPhrase(xp);return''}
 if(xp)return xpPhrase(xp);return'';
}
function buildLetter(r,target,templateId){
 const tpls=LETTERS[r.level];const t=tpls.find(x=>x.id===templateId)||tpls[0];
 const xp=keyExperience(r);
 const vals={poste:target.jobTitle.trim()||r.targetJob.title||'…',entreprise:target.company.trim()||'votre entreprise',experienceCle:xp,
  qualites:joinQualities(r.qualities)||'sérieux, motivation et envie d\'apprendre',prenom:r.identity.firstName,nom:r.identity.lastName};
 const paragraphs=t.paragraphs.filter(p=>!(p.includes('{experienceCle}')&&!xp)).map(p=>p.replace(/\{(\w+)\}/g,(m,k)=>vals[k]??''));
 return {schemaVersion:1,level:r.level,target:{...target},templateId:t.id,paragraphs};
}
function letterHtml(l,r){
 const id=r.identity;const today=new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
 return `<div class="page fixed"><div class="letter"><div class="from"><strong>${esc(id.firstName+' '+id.lastName)}</strong><br>${[id.city,id.phone,id.email].filter(Boolean).map(esc).join('<br>')}</div>
 <div class="to">${l.target.company?`<strong>${esc(l.target.company)}</strong><br>`:''}À l'attention du service recrutement</div>
 <div class="date">${id.city?'À '+esc(id.city)+', l':'L'}e ${today}</div>
 <div class="obj">Objet : candidature au poste de ${esc(l.target.jobTitle||r.targetJob.title||'…')}</div>
 <p>Madame, Monsieur,</p>${l.paragraphs.filter(p=>p.trim()).map(p=>`<p>${esc(p)}</p>`).join('')}
 <div class="sign">${esc(id.firstName+' '+id.lastName)}</div></div></div>`;
}

/* =================== PDF (impression) =================== */
function printPage(html){$('#print-area').innerHTML=html;setTimeout(()=>{window.print()},60)}

/* =================== VUES =================== */
function viewHome(){
 const next=user?'#niveau':'#inscription';
 app.innerHTML=`<section class="landing-hero" aria-labelledby="hero-title">
  <div class="landing-copy"><div class="eyebrow"><span class="eyebrow-dot"></span> Votre prochaine étape commence ici</div>
   <h1 id="hero-title">Un CV qui vous ressemble.<br><span>Un avenir qui avance.</span></h1>
   <p class="landing-lead">Créez un CV clair et une lettre de motivation soignée, avec un guide simple à chaque étape. Gardez vos documents dans votre espace et retrouvez-les quand vous en avez besoin.</p>
   <div class="landing-actions"><a class="btn primary landing-primary" href="${next}" id="homeCreate">${user?'Créer mon CV':'Créer mon compte gratuitement'} <span aria-hidden="true">→</span></a>${user?'<a class="btn landing-secondary" href="#tableau">Mon espace</a>':'<a class="btn landing-secondary" href="#connexion">J’ai déjà un compte</a>'}</div>
   <div class="landing-assurance"><span><i>✓</i> Simple, pas à pas</span><span><i>✓</i> Export PDF prêt à envoyer</span></div>
   <a class="landing-company-link" href="#entreprises">Vous avez déjà un métier en tête ? Trouvez des entreprises près de chez vous <span aria-hidden="true">→</span></a>
  </div>
  <div class="landing-art" aria-label="Aperçu d’un CV professionnel">
   <div class="art-glow"></div><div class="resume-preview"><div class="resume-head"><div class="resume-avatar">SM</div><div><b>Sophie Martin</b><span>Chargée de communication</span></div><div class="resume-mark">X.</div></div>
    <div class="resume-contact"><span>Paris, France</span><span>sophie.martin@email.fr</span><span>06 12 34 56 78</span></div>
    <div class="resume-columns"><div class="resume-main"><div class="resume-section"><b>PROFIL</b><p>Professionnelle de la communication, créative et organisée, avec une expérience en stratégie éditoriale et gestion de projets.</p></div><div class="resume-section"><b>EXPÉRIENCE</b><strong>Chargée de communication</strong><small>Atelier & Co. · 2022 – aujourd’hui</small><div class="resume-lines"><i></i><i></i><i></i></div></div><div class="resume-section"><b>FORMATION</b><strong>Master Communication</strong><small>Université de Lyon · 2021</small></div></div>
     <aside class="resume-side"><div class="resume-section"><b>COMPÉTENCES</b><span class="resume-tag">Gestion de projet</span><span class="resume-tag">Rédaction</span><span class="resume-tag">Réseaux sociaux</span></div><div class="resume-section"><b>LANGUES</b><small>Français · courant</small><small>Anglais · professionnel</small></div></aside></div>
   </div><div class="art-note"><span class="art-note-icon">✦</span><span><b>Votre parcours, mis en valeur</b><small>Un document prêt à partager</small></span></div>
  </div>
 </section>
 <section class="value-strip" aria-label="Les avantages de XMS.CREAT"><div><span class="value-icon">01</span><p><b>Guidé à chaque étape</b><small>Avancez à votre rythme, sans rien oublier.</small></p></div><div><span class="value-icon">02</span><p><b>Adapté à votre parcours</b><small>Un format pour débuter comme pour évoluer.</small></p></div><div><span class="value-icon">03</span><p><b>Vos documents réunis</b><small>CV et lettres accessibles depuis votre espace.</small></p></div></section>
 <section class="landing-section" id="fonctionnalites"><div class="section-heading"><div class="eyebrow">Un parcours simple</div><h2>Avancez étape par étape</h2><p>Choisissez une direction, trouvez des employeurs, puis préparez vos candidatures.</p></div>
  <div class="feature-grid"><article class="feature-card"><span class="feature-symbol">◎</span><h3>1. Trouvez votre direction</h3><p>Faites le bilan métier pour repérer les missions et les environnements qui vous correspondent.</p><a class="feature-link" href="#bilan">Faire mon bilan <span aria-hidden="true">→</span></a></article><article class="feature-card"><span class="feature-symbol">⌕</span><h3>2. Repérez des entreprises</h3><p>Recherchez des entreprises par métier, secteur d’activité et localisation.</p><a class="feature-link" href="#entreprises">Trouver des entreprises <span aria-hidden="true">→</span></a></article><article class="feature-card"><span class="feature-symbol">✎</span><h3>3. Préparez votre candidature</h3><p>Créez un CV guidé, choisissez un modèle et rédigez une lettre de motivation adaptée au poste.</p><a class="feature-link" href="#niveau">Créer mon CV <span aria-hidden="true">→</span></a><a class="feature-link" href="#lettre">Créer une lettre de motivation <span aria-hidden="true">→</span></a></article></div>
 </section>
 <section class="steps-section" id="comment-ca-marche"><div class="steps-copy"><div class="eyebrow">Votre parcours</div><h2>De votre projet à une candidature prête</h2><p>Vous pouvez suivre les étapes dans l’ordre ou commencer directement par l’outil dont vous avez besoin.</p><a class="btn primary" href="${next}" id="stepsCreate">${user?'Créer mon CV':'Créer mon compte'} <span aria-hidden="true">→</span></a></div><ol class="steps-list"><li><span>1</span><div><b>Faites le point sur votre projet</b><p>Le bilan vous aide à explorer des pistes de métiers.</p></div></li><li><span>2</span><div><b>Trouvez des employeurs près de vous</b><p>Filtrez votre recherche par métier, secteur et ville.</p></div></li><li><span>3</span><div><b>Créez votre CV</b><p>Renseignez votre parcours avec un accompagnement pas à pas.</p></div></li><li><span>4</span><div><b>Adaptez votre lettre et téléchargez</b><p>Préparez vos documents PDF et retrouvez-les dans votre espace.</p></div></li></ol></section>
 <section class="landing-cta"><div><div class="eyebrow">Prêt à commencer ?</div><h2>Faites le premier pas vers votre prochain projet.</h2></div><a class="btn landing-cta-button" href="${next}" id="bottomCreate">${user?'Créer mon CV':'Créer mon compte'} <span aria-hidden="true">→</span></a></section>`;
 if(!user){['homeCreate','stepsCreate','bottomCreate'].forEach(id=>{$('#'+id).onclick=()=>{afterLogin='#niveau'}})}
}
const CV_EXAMPLES=[
 {id:'debutant-vente',level:'debutant',title:'Premier poste en vente',role:'Vendeuse polyvalente',templateId:'deb-A',resume:{firstName:'Emma',lastName:'Martin',city:'Lyon',summary:'Souriante et attentive, je souhaite mettre mon sens du contact et mon énergie au service d’une équipe de vente.',experiences:[{title:'Stage en vente',employer:'La Petite Épicerie',city:'Lyon',start:'2025-03',end:'2025-06',missions:['Accueil et conseil des clients','Mise en rayon et présentation des produits']}],education:[{title:'Baccalauréat professionnel Commerce',school:'Lycée Louise Michel',year:'2025'}],skills:['Accueil client','Mise en rayon','Encaissement'],qualities:['Souriant(e)','Ponctuel(le)','Esprit d’équipe'],languages:[{name:'Français',level:'Courant'}]}},
 {id:'debutant-cuisine',level:'debutant',title:'Débuter en cuisine',role:'Commis de cuisine',templateId:'deb-D',resume:{firstName:'Sami',lastName:'Benali',city:'Nantes',summary:'Motivé et volontaire, je souhaite développer mes compétences en cuisine et contribuer à un service organisé.',experiences:[{title:'Aide en cuisine',employer:'Restaurant Le Marché',city:'Nantes',start:'2025-07',end:'2025-08',missions:['Préparation des ingrédients et mise en place','Application des règles d’hygiène','Aide au dressage pendant le service']}],education:[{title:'CAP Cuisine',school:'CFA de Nantes',year:'2026'}],skills:['Préparation des aliments','Hygiène alimentaire','Travail en équipe'],qualities:['Motivé(e)','Rigoureux(se)','Réactif(ve)'],languages:[{name:'Français',level:'Courant'}]}},
 {id:'intermediaire-admin',level:'intermediaire',title:'Expérience en administratif',role:'Assistante administrative',templateId:'int-A',resume:{firstName:'Léa',lastName:'Bernard',city:'Bordeaux',summary:'Assistante administrative organisée, j’assure le suivi des dossiers et facilite le quotidien d’une équipe.',experiences:[{title:'Assistante administrative',employer:'Cabinet Horizon',city:'Bordeaux',start:'2022-09',end:'',missions:['Suivi et mise à jour des dossiers clients','Gestion des agendas et organisation des réunions','Préparation des factures et classement numérique']},{title:'Agent d’accueil',employer:'Maison des Services',city:'Bordeaux',start:'2020-06',end:'2022-08',missions:['Accueil physique et téléphonique','Orientation des visiteurs et suivi des demandes']}],education:[{title:'BTS Support à l’action managériale',school:'Lycée Victor Hugo',year:'2020'}],skills:['Organisation','Pack Office','Gestion administrative'],qualities:['Autonome','Rigoureux(se)','À l’écoute'],languages:[{name:'Français',level:'Courant'},{name:'Anglais',level:'Intermédiaire'}]}},
 {id:'intermediaire-support',level:'intermediaire',title:'Parcours en informatique',role:'Technicien support informatique',templateId:'int-B',resume:{firstName:'Noah',lastName:'Petit',city:'Lille',summary:'Technicien support orienté utilisateur, j’accompagne les équipes dans la résolution de leurs incidents informatiques.',experiences:[{title:'Technicien support',employer:'Nord Services',city:'Lille',start:'2021-11',end:'',missions:['Assistance de premier niveau auprès de 80 collaborateurs','Installation et préparation des postes de travail','Rédaction de guides pour les demandes courantes']},{title:'Technicien de proximité',employer:'Atelier Numérique',city:'Roubaix',start:'2019-04',end:'2021-10',missions:['Diagnostic des pannes matérielles et logicielles','Suivi des tickets et remontée des incidents récurrents']}],education:[{title:'BTS Services informatiques aux organisations',school:'Lycée Gaston Berger',year:'2019'}],skills:['Support utilisateurs','Windows','Gestion des tickets'],qualities:['Pédagogue','Patient(e)','Méthodique'],languages:[{name:'Français',level:'Courant'},{name:'Anglais',level:'Professionnel'}]}},
 {id:'confirme-management',level:'confirme',title:'Parcours confirmé en management',role:'Responsable de magasin',templateId:'con-B',resume:{firstName:'Maya',lastName:'Lefèvre',city:'Toulouse',summary:'Manager de terrain avec 12 ans d’expérience, spécialisée dans l’animation d’équipe et la qualité de l’expérience client.',achievements:['Encadrement d’une équipe de 14 personnes','Amélioration de la disponibilité des produits sur les périodes de forte activité'],experiences:[{title:'Responsable de magasin',employer:'Maison & Vie',city:'Toulouse',start:'2019-02',end:'',missions:['Pilotage de l’activité et suivi des indicateurs du magasin','Recrutement, formation et accompagnement de l’équipe','Mise en œuvre des opérations commerciales']},{title:'Adjointe de magasin',employer:'Maison & Vie',city:'Toulouse',start:'2014-06',end:'2019-01',missions:['Organisation des plannings et coordination des rayons','Suivi des stocks et inventaires','Remplacement de la responsable en son absence']}],education:[{title:'BTS Management commercial opérationnel',school:'Lycée Ozenne',year:'2013'}],skills:['Management','Gestion commerciale','Pilotage d’activité'],qualities:['Leadership','Organisé(e)','Décideur(se)'],languages:[{name:'Français',level:'Courant'},{name:'Espagnol',level:'Intermédiaire'}]}},
 {id:'confirme-developpement',level:'confirme',title:'Parcours confirmé dans le numérique',role:'Développeur web senior',templateId:'con-C',resume:{firstName:'Lucas',lastName:'Garnier',city:'Rennes',summary:'Développeur web avec 10 ans d’expérience, j’accompagne la conception de produits accessibles, fiables et faciles à faire évoluer.',achievements:['Refonte d’une plateforme utilisée par plusieurs milliers de clients','Accompagnement technique de développeurs juniors'],experiences:[{title:'Développeur web senior',employer:'Studio Pixel',city:'Rennes',start:'2020-05',end:'',missions:['Conception et évolution d’applications web','Contribution aux choix techniques et revues de code','Coordination avec les équipes produit et design']},{title:'Développeur full stack',employer:'Kern Digital',city:'Rennes',start:'2016-01',end:'2020-04',missions:['Développement de fonctionnalités front-end et API','Amélioration des performances et de la qualité du code','Participation au déploiement continu']}],education:[{title:'Licence professionnelle Développement web',school:'Université de Rennes',year:'2015'}],skills:['JavaScript','Accessibilité web','Architecture front-end'],qualities:['Curieux(se)','Pédagogue','Esprit d’équipe'],languages:[{name:'Français',level:'Courant'},{name:'Anglais',level:'Professionnel'}]}}
];
function resumeForExample(example){const r=emptyResume(example.level),v=example.resume;r.identity={...r.identity,firstName:v.firstName,lastName:v.lastName,city:v.city};r.targetJob={jobId:'',title:example.role};r.summary=v.summary;r.experiences=v.experiences;r.education=v.education;r.skills=v.skills;r.qualities=v.qualities;r.languages=v.languages;r.achievements=v.achievements||[];r.templateId=example.templateId;return r}
function beginExample(id){const example=CV_EXAMPLES.find(x=>x.id===id);if(!example)return;if(!user){try{sessionStorage.setItem('xms-pending-example-template',example.templateId)}catch(e){}afterLogin='#niveau';location.hash='#inscription';return}R=emptyResume(example.level);R.templateId=example.templateId;persist();L=null;try{localStorage.removeItem(LKEY)}catch(e){}stepIdx=0;location.hash='#assistant'}
function viewExamples(){
 let selected='all';
 const draw=()=>{const examples=selected==='all'?CV_EXAMPLES:CV_EXAMPLES.filter(x=>x.level===selected);
  app.innerHTML=`<section class="examples-page"><div class="examples-heading"><div><div class="eyebrow">Choisissez votre point de départ</div><h1>Des exemples de CV pour vous inspirer</h1><p>Découvrez des parcours et des mises en page adaptés à chaque niveau d’expérience.</p></div><a class="btn primary" href="${user?'#niveau':'#inscription'}">${user?'Créer mon CV':'Créer mon compte'} <span aria-hidden="true">→</span></a></div>
   <div class="example-filters" role="group" aria-label="Filtrer les exemples">${[['all','Tous les exemples'],['debutant','Débutant'],['intermediaire','Intermédiaire'],['confirme','Confirmé']].map(([key,label])=>`<button type="button" class="chip ${selected===key?'on':''}" data-example-filter="${key}" aria-pressed="${selected===key}">${label}</button>`).join('')}</div>
   <div class="example-grid">${examples.map(ex=>{const template=TEMPLATES.find(t=>t.id===ex.templateId);return `<article class="cv-example"><div class="example-frame" aria-label="Aperçu du CV exemple : ${esc(ex.title)}"><div class="example-scale">${cvHtml(resumeForExample(ex),template)}</div></div><div class="example-info"><div class="example-info-top"><span class="example-level">${esc(LEVELS[ex.level].name)}</span><span class="example-style">${esc(template.name)}</span></div><h2>${esc(ex.title)}</h2><p>${esc(ex.role)}</p><button class="btn example-use" type="button" data-use-example="${ex.id}">Choisir ce modèle <span aria-hidden="true">→</span></button></div></article>`}).join('')}</div>
   <p class="example-disclaimer">Les profils et employeurs présentés sont fictifs. « Choisir ce modèle » ouvre un CV vierge avec cette mise en page.</p>
  </section>`;
  app.querySelectorAll('[data-example-filter]').forEach(button=>button.onclick=()=>{selected=button.dataset.exampleFilter;draw()});
  app.querySelectorAll('[data-use-example]').forEach(button=>button.onclick=()=>beginExample(button.dataset.useExample));
  requestAnimationFrame(()=>app.querySelectorAll('.example-frame').forEach(frame=>{const page=frame.querySelector('.page');if(page)page.style.transform=`scale(${frame.clientWidth/page.offsetWidth})`}));
 };
 draw();
}
const CAREER_DIMENSIONS={contact:{title:'Relation et commerce',families:['vente','administratif']},care:{title:'Aide et accompagnement',families:['aide-personne','sante']},hands:{title:'Activités manuelles et terrain',families:['btp','proprete']},food:{title:'Cuisine et restauration',families:['restauration']},organize:{title:'Organisation et logistique',families:['logistique','administratif']},digital:{title:'Numérique et résolution de problèmes',families:['informatique']}};
const CAREER_QUESTIONS=[
 {title:'Dans une journée de travail, qu’est-ce qui vous motive le plus ?',options:[['Échanger, conseiller et rendre service',{contact:2,care:1}],['Aider une personne concrètement',{care:2}],['Fabriquer, réparer ou travailler dehors',{hands:2}],['Préparer des plats et travailler en équipe',{food:2}],['Organiser des tâches et faire avancer les choses',{organize:2}],['Comprendre des outils et résoudre des problèmes',{digital:2}]]},
 {title:'Quel type de mission vous attire ?',options:[['Accueillir du public et répondre à ses besoins',{contact:2,care:1}],['Accompagner quelqu’un dans son quotidien',{care:2}],['Construire, installer ou entretenir',{hands:2}],['Préparer, assembler et servir',{food:2}],['Trier, suivre des stocks ou planifier',{organize:2}],['Dépanner un ordinateur ou utiliser des logiciels',{digital:2}]]},
 {title:'Quel cadre de travail vous conviendrait le mieux ?',options:[['Un magasin, une agence ou un lieu d’accueil',{contact:2}],['Auprès de personnes, dans une équipe attentive',{care:2}],['Un atelier ou un chantier, avec du mouvement',{hands:2}],['Une cuisine ou un restaurant animé',{food:2}],['Un entrepôt ou un bureau organisé',{organize:2}],['Un bureau ou un environnement informatique',{digital:2}]]},
 {title:'Quelles qualités vous ressemblent le plus ?',options:[['À l’écoute et à l’aise pour communiquer',{contact:2,care:1}],['Patient(e), attentionné(e) et bienveillant(e)',{care:2}],['Pratique, précis(e) et débrouillard(e)',{hands:2}],['Énergique, rapide et soigneux(se)',{food:2}],['Organisé(e), fiable et méthodique',{organize:2}],['Curieux(se), logique et persévérant(e)',{digital:2}]]},
 {title:'À la fin de votre journée, qu’aimeriez-vous avoir accompli ?',options:[['Avoir aidé des clients à faire le bon choix',{contact:2}],['Avoir amélioré la journée de quelqu’un',{care:2}],['Avoir réparé, installé ou réalisé quelque chose',{hands:2}],['Avoir contribué à un service réussi',{food:2}],['Avoir livré, rangé ou coordonné efficacement',{organize:2}],['Avoir résolu un problème technique',{digital:2}]]}
];
function viewCareerQuiz(){
 let answers=Array(CAREER_QUESTIONS.length).fill(null),result=false;
 const draw=()=>{
  const done=answers.filter(x=>x!==null).length;
  if(result){const scores={};Object.keys(CAREER_DIMENSIONS).forEach(k=>scores[k]=0);answers.forEach((choice,i)=>Object.entries(CAREER_QUESTIONS[i].options[choice][1]).forEach(([k,v])=>scores[k]+=v));
   const ranked=Object.keys(scores).filter(key=>scores[key]>0).sort((a,b)=>scores[b]-scores[a]).slice(0,3);
   app.innerHTML=`<section class="career-page"><div class="career-heading"><div class="eyebrow">Votre bilan métier</div><h1>Vos pistes à explorer</h1><p>Vos réponses font ressortir des préférences. Elles peuvent vous aider à choisir une première direction.</p></div><div class="career-results">${ranked.map((key,i)=>{const d=CAREER_DIMENSIONS[key],jobs=JOBS.filter(j=>d.families.includes(j.family)).slice(0,4);return `<article class="career-result-card"><span class="career-rank">Piste ${i+1}</span><h2>${esc(d.title)}</h2><p>Un univers à découvrir selon vos réponses.</p><div class="career-jobs">${jobs.map(j=>`<span>${esc(j.label)}</span>`).join('')}</div></article>`}).join('')}</div><p class="career-disclaimer">Ce bilan est un outil d’exploration, pas un test d’orientation ni une décision définitive. Pensez aussi à vos expériences, formations, contraintes et envies du moment.</p><div class="row career-actions"><button class="btn" id="careerRestart">Recommencer</button><a class="btn primary" href="${user?'#niveau':'#inscription'}">Créer mon CV <span aria-hidden="true">→</span></a></div></section>`;
   $('#careerRestart').onclick=()=>{answers=Array(CAREER_QUESTIONS.length).fill(null);result=false;draw()};return;
  }
  app.innerHTML=`<section class="career-page"><div class="career-heading"><div class="eyebrow">5 questions · environ 2 minutes</div><h1>Quel métier pourrait vous correspondre&nbsp;?</h1><p>Répondez spontanément. Il n’y a pas de bonne ou de mauvaise réponse : ce bilan vous propose des idées à explorer.</p></div><div class="career-progress" aria-live="polite"><span>${done} réponse${done>1?'s':''} sur ${CAREER_QUESTIONS.length}</span><div><i style="width:${done/CAREER_QUESTIONS.length*100}%"></i></div></div><div class="career-questions">${CAREER_QUESTIONS.map((q,i)=>`<fieldset class="career-question"><legend><span>${String(i+1).padStart(2,'0')}</span>${esc(q.title)}</legend><div class="career-options">${q.options.map(([label],j)=>`<label class="career-option ${answers[i]===j?'selected':''}"><input type="radio" name="career-${i}" value="${j}" ${answers[i]===j?'checked':''}><span>${esc(label)}</span></label>`).join('')}</div></fieldset>`).join('')}</div><div class="career-actions"><button class="btn primary" id="careerSubmit" ${done<CAREER_QUESTIONS.length?'disabled':''}>Voir mon bilan <span aria-hidden="true">→</span></button></div></section>`;
  app.querySelectorAll('.career-option input').forEach(input=>input.onchange=()=>{const i=+input.name.split('-')[1],choice=+input.value;answers[i]=choice;const y=window.scrollY;draw();window.scrollTo(0,y);requestAnimationFrame(()=>app.querySelector(`input[name="career-${i}"][value="${choice}"]`)?.focus())});
  $('#careerSubmit').onclick=()=>{if(done===CAREER_QUESTIONS.length){result=true;draw();window.scrollTo(0,0)}};
 };
 draw();
}
const COMPANY_SECTORS=[['all','Tous les secteurs',[]],['vente','Commerce et vente',['vente']],['restauration','Restauration et hôtellerie',['restauration']],['care','Aide et santé',['aide-personne','sante']],['btp','Bâtiment et travaux',['btp']],['proprete','Entretien et propreté',['proprete']],['logistique','Logistique et transport',['logistique']],['administratif','Administratif et gestion',['administratif']],['informatique','Informatique et numérique',['informatique']]];
function viewCompanies(){
 const sectorOptions=COMPANY_SECTORS.map(([id,label])=>`<option value="${id}">${label}</option>`).join('');
 app.innerHTML=`<section class="company-page"><div class="career-heading"><div class="eyebrow">Votre recherche locale</div><h1>Trouvez des entreprises par métier et localisation</h1><p>Choisissez un secteur, précisez le métier recherché et indiquez une ville ou un code postal pour repérer des employeurs à explorer.</p></div><form class="company-search card" id="companySearchForm"><div class="company-fields"><div><label for="companySector">Secteur d’activité</label><select id="companySector">${sectorOptions}</select></div><div><label for="companyProfession">Métier ou profession</label><input id="companyProfession" name="profession" list="companyJobSuggestions" placeholder="Ex. vendeuse, mécanicien…" required><datalist id="companyJobSuggestions">${JOBS.map(j=>`<option value="${esc(j.label)}">`).join('')}</datalist></div><div><label for="companyLocation">Ville, département ou code postal</label><input id="companyLocation" name="location" placeholder="Ex. Lyon, 69000" autocomplete="address-level2" required></div></div><button class="btn primary" type="submit">Rechercher des entreprises <span aria-hidden="true">→</span></button><p class="company-privacy">La recherche s’ouvre sur Google Maps ou Google. Les termes que vous saisissez leur sont transmis uniquement si vous cliquez sur l’un des résultats proposés.</p></form><section class="company-results" id="companySearchResults" aria-live="polite" hidden></section><div class="company-guidance"><h2>Quelques conseils pour votre recherche</h2><ul><li>Essayez plusieurs intitulés proches : « vendeur », « conseiller clientèle », « employé commercial ».</li><li>Élargissez la zone à un département ou à une ville voisine si nécessaire.</li><li>Vérifiez sur le site de l’entreprise qu’elle recrute avant d’envoyer votre CV.</li></ul><p>Les résultats sont des pistes d’entreprises, pas des offres d’emploi vérifiées.</p></div></section>`;
 const form=$('#companySearchForm');
 form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;
  const sector=COMPANY_SECTORS.find(x=>x[0]===$('#companySector').value)||COMPANY_SECTORS[0];
  const profession=$('#companyProfession').value.trim(),location=$('#companyLocation').value.trim();
  const query=[profession,sector[0]==='all'?'entreprise':sector[1],location].filter(Boolean).join(' ');
  const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query);
  const web='https://www.google.com/search?q='+encodeURIComponent(`${query} entreprises`);
  const result=$('#companySearchResults');result.hidden=false;result.innerHTML=`<div class="company-results-head"><div><div class="eyebrow">Recherche prête</div><h2>Entreprises correspondant à vos critères</h2><p>Requête : <strong>${esc(query)}</strong></p></div></div><div class="company-result-actions"><a class="btn primary" href="${maps}" target="_blank" rel="noopener noreferrer">Voir sur Google Maps <span aria-hidden="true">↗</span></a><a class="btn" href="${web}" target="_blank" rel="noopener noreferrer">Chercher sur le Web <span aria-hidden="true">↗</span></a></div><p class="hint">Google affiche les établissements disponibles pour cette recherche et cette zone. Vérifiez leurs coordonnées et leurs recrutements directement auprès d’eux.</p>`;
  result.scrollIntoView({behavior:'smooth',block:'nearest'});
 };
}
function viewLevel(){
 const cur=R?.level;
 app.innerHTML=`<h1>Quel est votre niveau ?</h1><p class="lead">Choisissez directement, ou répondez à deux questions et on vous conseille.</p>
 <div class="grid3" role="group" aria-label="Niveaux">${Object.entries(LEVELS).map(([k,v])=>`<button class="choice" data-level="${k}" aria-pressed="${cur===k}"><strong>${v.name}</strong>${v.desc}</button>`).join('')}</div>
 <div class="card" style="margin-top:22px"><h2>Je ne sais pas</h2>
 <label>Avez-vous déjà travaillé (emploi, stage long, alternance) ?</label>
 <div class="row"><button class="chip" data-worked="1">Oui</button><button class="chip" data-worked="0">Non, jamais</button></div>
 <div id="years" hidden><label for="yrs">Combien d'années d'expérience au total ?</label><input id="yrs" type="number" min="0" max="50" inputmode="numeric" style="max-width:160px"></div>
 <div id="sugg" aria-live="polite"></div></div>`;
 app.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>chooseLevel(b.dataset.level));
 let worked=null;
 const show=()=>{const y=+($('#yrs').value||0);if(worked===null)return;const lv=suggestLevel(worked,y);
  $('#sugg').innerHTML=`<div class="okmsg">Nous vous conseillons le niveau <strong>${LEVELS[lv].name}</strong>. <button class="btn primary" id="takeS" style="margin-left:8px">Continuer en ${LEVELS[lv].name}</button></div>`;$('#takeS').onclick=()=>chooseLevel(lv)};
 app.querySelectorAll('[data-worked]').forEach(b=>b.onclick=()=>{worked=b.dataset.worked==='1';app.querySelectorAll('[data-worked]').forEach(x=>x.classList.toggle('on',x===b));$('#years').hidden=!worked;show()});
 $('#yrs').oninput=show;
}
function chooseLevel(lv){
 if(!R)R=emptyResume(lv);else R.level=lv;
 let requested='';try{requested=sessionStorage.getItem('xms-pending-example-template')||'';sessionStorage.removeItem('xms-pending-example-template')}catch(e){}
 R.templateId=TEMPLATES.some(t=>t.id===requested&&t.level===lv)?requested:TEMPLATES.find(t=>t.level===lv).id;persist();stepIdx=0;location.hash='#assistant';
}
function field(path,label,type='text',extra=''){const v=getP(R,path)??'';return `<label for="f-${path}">${label}</label><input id="f-${path}" type="${type}" data-bind="${path}" value="${esc(v)}" ${extra}>`}
function aiAssistMarkup(target){return `<div class="ai-box"><label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" style="width:20px;height:20px;margin-top:3px"> <span>J’autorise l’envoi de ce texte uniquement à l’assistant IA pour le reformuler.</span></label><p class="hint">Le texte choisi est transmis à Netlify AI Gateway et OpenAI. Il peut contenir des informations personnelles : retirez celles que vous ne souhaitez pas partager. L’usage est facultatif et peut consommer les crédits du site.</p><div class="row"><button class="btn" type="button" data-ai="${target}">Améliorer avec l’IA</button><span class="hint" aria-live="polite"></span></div></div>`}
function stepBody(s){
 const job=getJob(R.targetJob.jobId);
 switch(s){
 case 'identity':return `<div class="two">${field('identity.firstName','Prénom','text','autocomplete="given-name"')}${field('identity.lastName','Nom','text','autocomplete="family-name"')}${field('identity.email','E-mail','email','autocomplete="email"')}${field('identity.phone','Téléphone','tel','autocomplete="tel"')}</div>${field('identity.city','Ville','text','autocomplete="address-level2"')}
  <label class="row" style="font-weight:500"><input type="checkbox" id="showPhoto" ${R.identity.showPhoto?'checked':''} style="width:20px;height:20px"> Ajouter une photo <span class="hint">(facultatif)</span></label>
  <div id="photoBox" ${R.identity.showPhoto?'':'hidden'}><input type="file" id="photo" accept="image/*" aria-label="Choisir une photo"> ${R.identity.photoDataUrl?'<span class="hint">Photo ajoutée.</span>':''}</div>`;
 case 'target':return `<label for="jobq">Quel métier cherchez-vous ? <span class="hint">Tapez quelques lettres</span></label><input id="jobq" type="text" value="${esc(R.targetJob.title)}" autocomplete="off">
  <div class="chips" id="jobres"></div>${job?`<div class="okmsg">Métier choisi : <strong>${esc(job.label)}</strong>. Nous vous proposerons des compétences et des missions adaptées.</div>`:'<p class="hint">Vous ne trouvez pas ? Écrivez simplement le nom du poste, c\'est très bien aussi.</p>'}`;
 case 'summary':return `<label for="sum">En 2 ou 3 phrases, qui êtes-vous et que cherchez-vous ?</label><textarea id="sum" data-bind="summary" placeholder="${R.level==='debutant'?'Ex. : Jeune diplômé(e) motivé(e), je recherche un premier emploi de vendeur pour mettre à profit mon sens du contact.':'Ex. : Professionnel(le) avec 5 ans d\'expérience en logistique, je souhaite évoluer vers un poste de chef d\'équipe.'}">${esc(R.summary)}</textarea>${aiAssistMarkup('summary')}`;
 case 'achievements':return `<p class="hint">Vos réussites concrètes, avec des chiffres si possible. Une par ligne.</p><textarea id="ach" data-lines="achievements">${esc(R.achievements.join('\n'))}</textarea>${job?`<p class="hint">Idées pour ${esc(job.label)} :</p><div class="chips">${job.achievementsExamples.map(a=>`<button class="chip" data-addach="${esc(a)}">+ ${esc(a)}</button>`).join('')}</div>`:''}`;
 case 'experiences':return `${R.level==='debutant'?'<p class="hint">Stages, jobs d\'été, bénévolat, babysitting… tout compte.</p>':''}
  ${R.experiences.map((e,i)=>{const sug=REPHRASINGS.filter(rp=>e.missions.join(' ').toLowerCase().includes(rp.from));return `<div class="item"><div class="two">${field(`experiences.${i}.title`,'Poste')}${field(`experiences.${i}.employer`,'Employeur')}${field(`experiences.${i}.city`,'Ville')}<div></div>${field(`experiences.${i}.start`,'Début','month')}${field(`experiences.${i}.end`,'Fin <span class="hint">(vide si en cours)</span>','month')}</div>
  <label for="m${i}">Missions <span class="hint">une par ligne</span></label><textarea id="m${i}" data-lines="experiences.${i}.missions">${esc(e.missions.join('\n'))}</textarea>${aiAssistMarkup(`mission:${i}`)}
  ${sug.length?`<div class="note" role="status">Astuce : remplacez « ${esc(sug[0].from)} » par « ${esc(sug[0].to)} ». <button class="btn ghost" data-reph="${i}|${sug[0].from}|${sug[0].to}">Remplacer</button></div>`:''}
  ${job?`<div class="chips">${job.missions.filter(m=>!e.missions.includes(m)).map(m=>`<button class="chip" data-addm="${i}" data-v="${esc(m)}">+ ${esc(m)}</button>`).join('')}</div>`:''}
  <button class="btn ghost" data-delxp="${i}">Supprimer cette expérience</button></div>`}).join('')}
  <button class="btn" id="addxp">+ Ajouter une expérience</button>`;
 case 'education':return `${R.education.map((e,i)=>`<div class="item"><div class="two">${field(`education.${i}.title`,'Diplôme ou formation')}${field(`education.${i}.school`,'Établissement')}${field(`education.${i}.year`,'Année','text','inputmode="numeric"')}</div><button class="btn ghost" data-deled="${i}">Supprimer</button></div>`).join('')}<button class="btn" id="added">+ Ajouter une formation</button>`;
 case 'skills':{const pool=[...new Set([...(job?job.skills:[]),...R.skills])];
  return `<h3>Ce que vous savez faire</h3>${job?'':'<p class="hint">Choisissez un métier à l\'étape précédente pour avoir des suggestions.</p>'}
  <div class="chips">${pool.map(s=>`<label class="chip ${R.skills.includes(s)?'on':''}"><input type="checkbox" data-skill="${esc(s)}" ${R.skills.includes(s)?'checked':''}>${esc(s)}</label>`).join('')}</div>
  <div class="row" style="margin-top:10px"><input type="text" id="newskill" placeholder="Ajouter une compétence" style="max-width:320px" aria-label="Ajouter une compétence"><button class="btn" id="addskill">Ajouter</button></div>
  <h3 style="margin-top:22px">Vos qualités <span class="hint">(3 à 5 conseillées)</span></h3>
  <div class="chips">${QUALITIES.map(s=>`<label class="chip ${R.qualities.includes(s)?'on':''}"><input type="checkbox" data-qual="${esc(s)}" ${R.qualities.includes(s)?'checked':''}>${esc(s)}</label>`).join('')}</div>`}
 case 'languages':return `${R.languages.map((l,i)=>`<div class="two item">${field(`languages.${i}.name`,'Langue')}<div><label for="lv${i}">Niveau</label><select id="lv${i}" data-bind="languages.${i}.level">${['','Notions','Je me débrouille','Courant','Langue maternelle'].map(o=>`<option ${l.level===o?'selected':''}>${o}</option>`).join('')}</select></div><button class="btn ghost" data-dellang="${i}">Supprimer</button></div>`).join('')}<button class="btn" id="addlang">+ Ajouter une langue</button>`;
 case 'licence':return `<label>Permis</label><div class="chips">${['B','A','C','CE','D','BE'].map(p=>`<label class="chip ${R.drivingLicence.includes(p)?'on':''}"><input type="checkbox" data-lic="${p}" ${R.drivingLicence.includes(p)?'checked':''}>Permis ${p}</label>`).join('')}</div>${field('mobility','Mobilité <span class="hint">(ex. : véhiculé(e), prêt(e) à déménager)</span>')}`;
 case 'interests':return `<label for="int">Vos loisirs <span class="hint">séparés par des virgules</span></label><input id="int" type="text" data-csv="interests" value="${esc(R.interests.join(', '))}" placeholder="Football en club, cuisine, bénévolat aux Restos du cœur">`;
 }
}
function viewWizard(){
 if(!R){location.hash='#niveau';return}
 const steps=STEPS[R.level];stepIdx=Math.min(stepIdx,steps.length-1);const s=steps[stepIdx];
 const t=tplFor(R);
 app.innerHTML=`<div class="studio"><div>
  <div class="row" style="justify-content:space-between"><span>Niveau <strong>${LEVELS[R.level].name}</strong> · <a href="#niveau">changer</a></span><span aria-live="polite">Étape ${stepIdx+1} sur ${steps.length}</span></div>
  <div class="progress" aria-hidden="true"><i style="width:${(stepIdx+1)/steps.length*100}%"></i></div>
  <h1 style="font-size:30px">${STEP_TITLES[s]}</h1>
  <form id="stepForm" class="card" novalidate>${stepBody(s)}</form>
  <div class="row" style="margin-top:16px">${stepIdx>0?'<button class="btn" id="prev">← Retour</button>':''}
  <button class="btn ghost" id="skip">Passer</button><button class="btn primary" id="next">${stepIdx===steps.length-1?'Choisir mon modèle →':'Suivant →'}</button></div>
 </div><div class="previewwrap"><p class="hint" style="margin:0 0 6px">Aperçu en direct — modèle « ${esc(t.name)} »</p><div class="pv"><div class="pvin" id="pv"></div></div></div></div>`;
 bindWizard(s);refreshPreview();
}
function refreshPreview(){const pv=$('#pv');if(!pv)return;const t=tplFor(R);pv.innerHTML=cvHtml(R,t);scalePreview()}
function scalePreview(){const pv=$('#pv');if(!pv)return;const p=pv.firstElementChild;if(!p)return;const w=pv.parentElement.clientWidth-24;const sc=Math.min(1,w/p.offsetWidth);pv.style.transform=`scale(${sc})`;pv.style.height=p.offsetHeight*sc+'px';pv.style.width=p.offsetWidth+'px';pv.parentElement.style.height=p.offsetHeight*sc+24+'px'}
let pvTimer;
const changed=(rerender)=>{persist();clearTimeout(pvTimer);pvTimer=setTimeout(refreshPreview,150);if(rerender)viewWizard()};
function bindWizard(s){
 const f=$('#stepForm');f.onsubmit=e=>e.preventDefault();
 f.addEventListener('input',e=>{const el=e.target;
  if(el.dataset.bind){setP(R,el.dataset.bind,el.value);changed()}
  else if(el.dataset.lines){setP(R,el.dataset.lines,lines(el.value));changed()}
  else if(el.dataset.csv){R[el.dataset.csv]=el.value.split(',').map(x=>x.trim()).filter(Boolean);changed()}});
 f.addEventListener('change',e=>{const el=e.target;
  const tog=(arr,v)=>{const i=arr.indexOf(v);el.checked?(i<0&&arr.push(v)):(i>=0&&arr.splice(i,1));el.closest('.chip')?.classList.toggle('on',el.checked);changed()};
  if(el.dataset.skill)tog(R.skills,el.dataset.skill);
  if(el.dataset.qual)tog(R.qualities,el.dataset.qual);
  if(el.dataset.lic)tog(R.drivingLicence,el.dataset.lic);
  if(el.dataset.bind&&el.tagName==='SELECT'){setP(R,el.dataset.bind,el.value);changed()}
  if(el.dataset.lines)changed(true);});
 f.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();const d=b.dataset;
  if(d.ai){const box=b.closest('.ai-box'),consent=box?.querySelector('input[type=checkbox]'),status=box?.querySelector('[aria-live]');if(!consent?.checked){if(status)status.textContent='Cochez l’autorisation avant l’envoi.';return}
   const mission=d.ai.startsWith('mission:')?Number(d.ai.split(':')[1]):null;const field=mission===null?$('#sum'):document.querySelector(`#m${mission}`);const text=field?.value.trim();if(!text){status.textContent='Ajoutez d’abord un texte à reformuler.';return}
   if(text.length>2000){status.textContent='Limitez ce texte à 2 000 caractères.';return}
   if(!sb||!user){status.textContent='Connectez-vous pour utiliser cet outil.';return}
   const label=b.textContent;b.disabled=true;b.textContent='Reformulation…';status.textContent='';
   try{const {data,error}=await sb.auth.getSession();if(error||!data.session?.access_token)throw new Error('Session expirée. Reconnectez-vous.');
    const response=await fetch('/api/assist',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${data.session.access_token}`},body:JSON.stringify({mode:mission===null?'summary':'mission',text})});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||'Assistant temporairement indisponible.');
    if(mission===null){R.summary=result.text;field.value=result.text}else{R.experiences[mission].missions=result.text.split('\n').map(x=>x.trim()).filter(Boolean);field.value=R.experiences[mission].missions.join('\n')}
    persist();refreshPreview();consent.checked=false;status.textContent='Proposition ajoutée : relisez-la et modifiez-la si besoin.';
   }catch(error){status.textContent=error.message||'La reformulation a échoué.'}finally{b.disabled=false;b.textContent=label}return}
  if(d.addm){R.experiences[+d.addm].missions.push(d.v);changed(true)}
  if(d.addach){if(!R.achievements.includes(d.addach))R.achievements.push(d.addach);changed(true)}
  if(d.reph){const [i,from,to]=d.reph.split('|');R.experiences[+i].missions=R.experiences[+i].missions.map(m=>m.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),to));changed(true)}
  if(d.delxp){R.experiences.splice(+d.delxp,1);changed(true)}
  if(d.deled){R.education.splice(+d.deled,1);changed(true)}
  if(d.dellang){R.languages.splice(+d.dellang,1);changed(true)}
  if(d.job){const j=getJob(d.job);R.targetJob={jobId:j.id,title:j.label};changed(true)}
  if(b.id==='addxp'){R.experiences.push({title:'',employer:'',city:'',start:'',end:'',missions:[]});changed(true)}
  if(b.id==='added'){R.education.push({title:'',school:'',year:''});changed(true)}
  if(b.id==='addlang'){R.languages.push({name:'',level:''});changed(true)}
  if(b.id==='addskill'){const v=$('#newskill').value.trim();if(v&&!R.skills.includes(v))R.skills.push(v);changed(true)}});
 if(s==='identity'){
  $('#showPhoto').onchange=e=>{R.identity.showPhoto=e.target.checked;if(!e.target.checked)R.identity.photoDataUrl='';$('#photoBox').hidden=!e.target.checked;changed()};
  $('#photo').onchange=e=>{const file=e.target.files[0];if(!file)return;const rd=new FileReader();rd.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');const sc=Math.min(1,400/img.width);c.width=img.width*sc;c.height=img.height*sc;c.getContext('2d').drawImage(img,0,0,c.width,c.height);R.identity.photoDataUrl=c.toDataURL('image/jpeg',.85);changed(true)};img.src=rd.result};rd.readAsDataURL(file)};
 }
 if(s==='target'){const q=$('#jobq');const res=$('#jobres');
  const draw=()=>{res.innerHTML=searchJobs(q.value).map(j=>`<button class="chip" data-job="${j.id}">${esc(j.label)}</button>`).join('')};
  q.oninput=()=>{R.targetJob={jobId:'',title:q.value};persist();clearTimeout(pvTimer);pvTimer=setTimeout(refreshPreview,150);draw()};draw()}
 const steps=STEPS[R.level];
 const go=d=>{stepIdx+=d;if(stepIdx>=steps.length){stepIdx=steps.length-1;location.hash='#modele';return}viewWizard();window.scrollTo(0,0);$('#stepForm input,#stepForm textarea')?.focus({preventScroll:true})};
 $('#next').onclick=()=>go(1);$('#skip').onclick=()=>go(1);if($('#prev'))$('#prev').onclick=()=>go(-1);
}
function viewTemplate(){
 if(!R){location.hash='#niveau';return}
 const list=TEMPLATES.filter(t=>t.level===R.level);const t=tplFor(R);
 const html=cvHtml(R,t);const pages=measure(html);const tooLong=pages>t.maxPages;
 app.innerHTML=`<div class="studio"><div><h1 style="font-size:34px">Choisissez votre modèle</h1>
 <p class="lead">4 modèles pensés pour le niveau ${LEVELS[R.level].name}. ${t.maxPages===1?'Votre CV tient sur une page.':'Votre CV peut faire une ou deux pages.'}</p>
 <div class="tplpick" role="group" aria-label="Modèles">${list.map(x=>`<button class="choice" data-tpl="${x.id}" aria-pressed="${x.id===t.id}"><span class="sw" style="background:linear-gradient(90deg,${x.c1} ${x.layout==='A'?'32%':'100%'},${x.c2} 0)"></span>${esc(x.name)}</button>`).join('')}</div>
 ${tooLong?`<div class="note" role="alert"><strong>Votre CV dépasse ${t.maxPages===1?'une page':'deux pages'}.</strong> Raccourcissez votre présentation, gardez 3 à 4 missions par expérience ou retirez les expériences les plus anciennes. <a href="#assistant">Modifier mon CV</a></div>`:`<div class="okmsg">Tout tient sur ${pages} page${pages>1?'s':''}.</div>`}
 <div class="row" style="margin-top:14px"><button class="btn primary" id="dl">Télécharger le PDF</button><a class="btn" href="#assistant">Modifier mon CV</a><a class="btn" href="#lettre">Faire ma lettre →</a></div>
 ${sb?`<div class="row" style="margin-top:10px"><button class="btn" id="saveCv">${user?'Enregistrer dans mon espace':'Créer un compte pour retrouver mon CV'}</button><span id="saveMsg" aria-live="polite"></span></div>`:''}
 <p class="hint">Dans la fenêtre qui s'ouvre, choisissez « Enregistrer au format PDF » comme imprimante. Sur téléphone : Partager → Imprimer → pincer l'aperçu pour obtenir le PDF.</p>
 </div><div class="previewwrap"><div class="pv"><div class="pvin" id="pv"></div></div></div></div>`;
 $('#pv').innerHTML=html.replace(' fixed','');scalePreview();
 app.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{R.templateId=b.dataset.tpl;persist();viewTemplate()});
 $('#dl').onclick=()=>printPage(html);
 if($('#saveCv'))$('#saveCv').onclick=async()=>{if(!user){afterLogin='#modele';location.hash='#connexion';return}
  const m=$('#saveMsg');m.textContent='Enregistrement…';const ok=await saveResume();m.innerHTML=ok?'<span class="okmsg" style="display:inline-block;margin:0">CV enregistré dans votre espace.</span>':'<span class="note" style="display:inline-block;margin:0">Échec de l\'enregistrement. Votre CV reste sur cet appareil, réessayez.</span>'};
}
function viewLetter(){
 if(!R){location.hash='#niveau';return}
 const tpls=LETTERS[R.level];
 if(!L||L.level!==R.level)L=buildLetter(R,{jobTitle:R.targetJob.title,company:'',adText:''},tpls[0].id);
 const legacyAutoParagraph="Votre recherche d'un(e) ce poste correspond pleinement à mon parcours et à mes ambitions, et c'est avec intérêt que je souhaite rejoindre votre entreprise.";
 const legacyIndex=L.paragraphs?.indexOf(legacyAutoParagraph);
 if(legacyIndex>=0)L.paragraphs[legacyIndex]=`Le poste de ${L.target.jobTitle.trim()||R.targetJob.title||'…'} au sein de ${L.target.company.trim()||'votre entreprise'} correspond pleinement à mon parcours et à mes ambitions. C'est avec intérêt que je souhaite rejoindre votre équipe.`;
 app.innerHTML=`<div class="studio"><div><h1 style="font-size:34px">Votre lettre de motivation</h1>
 <form class="card" id="lf" novalidate>
 <div class="two"><div><label for="lj">Poste visé</label><input id="lj" type="text" value="${esc(L.target.jobTitle)}"></div><div><label for="lc">Entreprise <span class="hint">(facultatif)</span></label><input id="lc" type="text" value="${esc(L.target.company)}"></div></div>
 <label for="la">Texte de l'annonce <span class="hint">(facultatif, pour vous aider à adapter)</span></label><textarea id="la" style="min-height:70px">${esc(L.target.adText||'')}</textarea>
 <label>Modèle de lettre</label><div class="chips">${tpls.map(t=>`<button class="chip ${t.id===L.templateId?'on':''}" data-lt="${t.id}" aria-pressed="${t.id===L.templateId}">${esc(t.name)}</button>`).join('')}</div>
 <button class="btn" id="regen" style="margin-top:12px">Remplir avec mon CV</button>
 <h3 style="margin-top:20px">Vos paragraphes <span class="hint">modifiez librement</span></h3>
 ${L.paragraphs.map((p,i)=>`<label class="sr" for="p${i}">Paragraphe ${i+1}</label><textarea id="p${i}" data-p="${i}" style="margin-bottom:10px">${esc(p)}</textarea>`).join('')}
 </form>
 <div class="row" style="margin-top:14px"><button class="btn primary" id="ldl">Télécharger la lettre en PDF</button><a class="btn" href="#modele">← Mon CV</a>${sb?`<button class="btn" id="saveL">${user?'Enregistrer dans mon espace':'Créer un compte pour la retrouver'}</button>`:''}</div><div id="saveLMsg" aria-live="polite"></div>
 <p class="hint">Choisissez « Enregistrer au format PDF » dans la fenêtre d'impression.</p></div>
 <div class="previewwrap"><div class="pv"><div class="pvin" id="pv"></div></div></div></div>`;
 const pv=()=>{$('#pv').innerHTML=letterHtml(L,R);scalePreview();save(LKEY,L)};pv();
 const target=()=>({jobTitle:$('#lj').value,company:$('#lc').value,adText:$('#la').value});
 const f=$('#lf');f.onsubmit=e=>e.preventDefault();
 f.addEventListener('input',e=>{if(e.target.dataset.p!==undefined)L.paragraphs[+e.target.dataset.p]=e.target.value;else L.target=target();pv()});
 f.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();
  if(b.dataset.lt){L=buildLetter(R,target(),b.dataset.lt);viewLetter()}
  if(b.id==='regen'){L=buildLetter(R,target(),L.templateId);viewLetter()}});
 $('#ldl').onclick=()=>printPage(letterHtml(L,R));
 if($('#saveL'))$('#saveL').onclick=async()=>{if(!user){afterLogin='#lettre';location.hash='#connexion';return}
  const m=$('#saveLMsg');m.textContent='Enregistrement…';const ok=await saveLetter();m.innerHTML=ok?'<div class="okmsg">Lettre enregistrée dans votre espace.</div>':'<div class="note">Échec de l\'enregistrement. Réessayez.</div>'};
}
function viewLegal(which){
 app.innerHTML=which==='confidentialite'?`<div class="card" style="max-width:760px"><h1 style="font-size:32px">Confidentialité</h1>
 <p>Les brouillons restent dans le navigateur de cet appareil tant que vous ne choisissez pas de les enregistrer dans votre espace.</p>
 <h2>Connexion et données enregistrées</h2>
 <p>Pour utiliser XMS.CREAT, connectez-vous par e-mail et mot de passe ou avec Google. L'adresse e-mail et, avec Google, les informations de profil de base nécessaires à la connexion sont traitées par Supabase Auth. Les CV et lettres ne sont transmis à Supabase que lorsque vous choisissez de les enregistrer. Les données de compte sont hébergées dans l'Union européenne.</p>
 <p>Si vous choisissez la sauvegarde Google Drive, XMS.CREAT crée et lit uniquement ses fichiers avec votre autorisation. L’aide IA est facultative : elle transmet le seul texte choisi à Netlify AI Gateway et OpenAI après votre accord. N’y envoyez pas de données sensibles; les appels peuvent consommer les crédits du site.</p>
 <p>Les règles de sécurité de la base limitent chaque compte à ses propres CV et lettres. Depuis « Mon compte », vous pouvez exporter vos données ou supprimer votre compte et les données associées. Vous pouvez révoquer l’accès Drive depuis votre compte Google.</p>
 <p>Les recherches d'entreprises sont ouvertes sur Google Maps ou Google uniquement lorsque vous cliquez sur un lien de résultat. Les termes recherchés (métier, secteur et localisation) sont alors transmis à Google. XMS.CREAT ne les enregistre pas.</p><p>Aucun traceur publicitaire, aucun cookie de mesure d'audience.</p>
 <p>Vous pouvez tout effacer à tout moment :</p><button class="btn" id="wipe">Effacer mes données sur cet appareil</button><div id="wiped" aria-live="polite"></div></div>`
 :`<div class="card" style="max-width:760px"><h1 style="font-size:32px">Mentions légales</h1><p>Éditeur du site : à compléter (nom, adresse, contact).</p><p>Hébergeur : à compléter.</p></div>`;
 if($('#wipe'))$('#wipe').onclick=()=>{try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}R=null;L=null;$('#wiped').innerHTML='<div class="okmsg">Vos données ont été effacées.</div>'};
}
/* =================== COMPTES (Supabase) =================== */
const sb=(SB_URL&&SB_KEY&&window.supabase)?window.supabase.createClient(SB_URL,SB_KEY):null;
let user=null,afterLogin=null,flash='',recoveringPassword=false;
const isAccountView=h=>['connexion','tableau','compte','recuperation'].includes(h);
async function saveResume(){
 if(!sb||!user||!R)return false;
 const row={title:R.title||(R.targetJob.title?'CV '+R.targetJob.title:'Mon CV'),level:R.level,template_id:tplFor(R).id,content:R};
 const q=R.remoteId?sb.from('resumes').update(row).eq('id',R.remoteId).select().single():sb.from('resumes').insert(row).select().single();
 const {data,error}=await q;if(error||!data)return false;
 R.remoteId=data.id;R.title=data.title;persist();return true;
}
async function saveLetter(){
 if(!sb||!user||!L)return false;
 const row={title:'Lettre '+(L.target.jobTitle||'')+(L.target.company?' — '+L.target.company:''),job_title:L.target.jobTitle,company:L.target.company,resume_id:R?.remoteId||null,content:L};
 const q=L.remoteId?sb.from('cover_letters').update(row).eq('id',L.remoteId).select().single():sb.from('cover_letters').insert(row).select().single();
 const {data,error}=await q;if(error||!data)return false;
 L.remoteId=data.id;save(LKEY,L);return true;
}
function viewLogin(){
 if(!sb){app.innerHTML='<div class="card"><p>Les comptes ne sont pas encore activés.</p></div>';return}
 if(user){location.hash=afterLogin||'#tableau';return}
 let mode=location.hash==='#inscription'?'signup':'signin';
 const draw=()=>{app.innerHTML=`<section class="auth-shell"><div class="auth-aside"><a class="auth-back" href="#accueil">← Retour à l’accueil</a><div class="auth-aside-copy"><div class="eyebrow"><span class="eyebrow-dot"></span> XMS.CREAT</div><h1>Votre parcours mérite une belle présentation.</h1><p>Créez votre espace pour préparer vos CV et lettres de motivation, puis retrouvez-les au même endroit.</p><div class="auth-points"><span>✓ Des étapes claires pour créer votre CV</span><span>✓ Vos documents enregistrés dans votre espace</span><span>✓ Un export PDF prêt à partager</span></div></div><div class="auth-aside-foot">Un outil simple pour avancer avec confiance.</div></div><div class="auth-panel"><div class="auth-form-card">
 <h1 style="font-size:30px">${mode==='signup'?'Créer mon compte':'Me connecter'}</h1>
 <p class="hint">${mode==='signup'?'Votre espace est gratuit. Enregistrez-y vos CV et lettres pour les retrouver.':'Retrouvez vos CV et vos lettres.'}</p>
 <form id="auth" novalidate>
 ${mode==='signup'?'<label for="fn">Prénom</label><input id="fn" type="text" autocomplete="given-name">':''}
 <label for="em">E-mail</label><input id="em" type="email" autocomplete="email" required>
 <label for="pw">Mot de passe <span class="hint">(8 caractères minimum)</span></label><input id="pw" type="password" autocomplete="${mode==='signup'?'new-password':'current-password'}" minlength="8" required>
 <label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" id="consent" style="width:20px;height:20px;margin-top:3px"> <span>J\'ai lu la <a href="#confidentialite">politique de confidentialité</a> et j\'accepte l\'enregistrement des CV et lettres que je choisis de conserver.</span></label>
 <div id="authMsg" aria-live="polite"></div>
 <div class="row" style="margin-top:16px"><button class="btn primary" type="submit">${mode==='signup'?'Créer mon compte':'Me connecter'}</button>
 <button class="btn" type="button" id="google">Continuer avec Google</button></div>
 <button class="btn ghost" style="margin-top:8px" type="button" id="magic">Recevoir un lien de connexion par e-mail</button></form>
 <div id="authActions" class="row" style="margin-top:6px">${mode==='signin'?'<button class="btn ghost" type="button" id="forgot">Mot de passe oublié ?</button>':''}</div>
 <p class="auth-switch">${mode==='signup'?'Déjà un compte ? <button class="btn ghost" id="sw">Me connecter</button>':'Pas encore de compte ? <button class="btn ghost" id="sw">Créer un compte</button>'}</p></div></div></section>`;
  const msg=(t,ok)=>{$('#authMsg').innerHTML=`<div class="${ok?'okmsg':'note'}">${esc(t)}</div>`};
  $('#sw').onclick=()=>{mode=mode==='signup'?'signin':'signup';draw()};
  // Keep the callback URL free of fragments: Supabase uses the URL fragment
  // to return OAuth/email tokens. Store the intended app route separately.
  const redirect=location.origin+location.pathname;
  const rememberReturn=()=>{try{sessionStorage.setItem('xms-auth-return',afterLogin||'#tableau')}catch(e){}};
  const setBusy=(button,busy,label)=>{button.disabled=busy;button.textContent=busy?'Connexion…':label};
  $('#google').onclick=async()=>{
   if(!$('#consent').checked)return msg('Cochez la case de confidentialité pour continuer avec Google.');
   const button=$('#google'),label=button.textContent;setBusy(button,true,label);rememberReturn();
   try{const {data,error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect}});
    if(error)msg('Google : '+error.message);else if(!data?.url)msg('Google n’a pas renvoyé de lien de connexion. Réessayez.');
   }catch(error){msg('Google : '+(error?.message||'connexion impossible. Vérifiez votre connexion internet.'))}
   finally{setBusy(button,false,label)}
  };
  $('#magic').onclick=async()=>{const em=$('#em').value.trim();if(!em)return msg('Indiquez votre e-mail.');
   if(mode==='signup'&&!$('#consent').checked)return msg('Cochez la case de confidentialité pour créer votre compte.');
   const button=$('#magic'),label=button.textContent;setBusy(button,true,label);rememberReturn();
   try{const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:redirect,shouldCreateUser:mode==='signup'}});
    error?msg('E-mail : '+error.message):msg('Lien envoyé ! Ouvrez votre boîte mail.',true)
   }catch(error){msg('E-mail : '+(error?.message||'envoi impossible. Vérifiez votre connexion.'))}
   finally{setBusy(button,false,label)}
  };
  if($('#forgot'))$('#forgot').onclick=async()=>{const em=$('#em').value.trim();if(!em)return msg('Indiquez d’abord votre e-mail.');const button=$('#forgot'),label=button.textContent;setBusy(button,true,label);
   try{const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:redirect});error?msg('Envoi impossible : '+error.message):msg('Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être envoyé.',true)}catch(error){msg(error.message||'Envoi impossible. Vérifiez la configuration e-mail du site.')}finally{setBusy(button,false,label)}};
  $('#auth').onsubmit=async e=>{e.preventDefault();const em=$('#em').value.trim(),pw=$('#pw').value;
   if(!em||pw.length<8)return msg('Indiquez votre e-mail et un mot de passe de 8 caractères minimum.');
   const button=$('#auth button[type=submit]'),label=button.textContent;setBusy(button,true,label);rememberReturn();
   try{if(mode==='signup'){
     if(!$('#consent').checked)return msg('Cochez la case de confidentialité pour créer votre compte.');
     const {data,error}=await sb.auth.signUp({email:em,password:pw,options:{data:{first_name:$('#fn').value.trim()},emailRedirectTo:redirect}});
     if(error)return msg(error.message.includes('registered')?'Un compte existe déjà avec cet e-mail. Connectez-vous.':'Création impossible : '+error.message);
     if(!data.session){msg('Compte créé. Confirmez votre adresse avec le lien reçu par e-mail. Vérifiez aussi vos courriers indésirables. Si rien n’arrive, l’envoi e-mail doit être configuré dans Supabase.',true);
      const again=document.createElement('button');again.className='btn ghost';again.type='button';again.textContent='Renvoyer le lien de confirmation';$('#authActions').append(again);again.onclick=async()=>{again.disabled=true;const {error}=await sb.auth.resend({type:'signup',email:em,options:{emailRedirectTo:redirect}});msg(error?'Nouvel envoi impossible : '+error.message:'Si l’adresse est en attente de confirmation, un nouveau lien vient d’être envoyé.',!error);again.disabled=false};return}
    }else{
     const {error}=await sb.auth.signInWithPassword({email:em,password:pw});
     if(error)return msg('Connexion impossible : '+error.message);
    }
   }catch(error){msg('Authentification impossible : '+(error?.message||'erreur réseau. Réessayez.'))}
   finally{setBusy(button,false,label)}
  };
 };draw();
}
function viewPasswordRecovery(){
 if(!user){app.innerHTML='<div class="card"><p class="note">Le lien de réinitialisation est invalide ou expiré. Demandez-en un nouveau depuis la page de connexion.</p><a class="btn" href="#connexion">Retour à la connexion</a></div>';return}
 app.innerHTML=`<div class="card" style="max-width:520px;margin:0 auto"><h1 style="font-size:30px">Choisir un nouveau mot de passe</h1><form id="newPassword"><label for="newPw">Nouveau mot de passe <span class="hint">(8 caractères minimum)</span></label><input id="newPw" type="password" minlength="8" autocomplete="new-password" required><div id="recoverMsg" aria-live="polite"></div><button class="btn primary" type="submit">Enregistrer</button></form></div>`;
 $('#newPassword').onsubmit=async e=>{e.preventDefault();const password=$('#newPw').value;if(password.length<8){$('#recoverMsg').innerHTML='<div class="note">Utilisez au moins 8 caractères.</div>';return}const button=e.submitter;button.disabled=true;
  const {error}=await sb.auth.updateUser({password});if(error){$('#recoverMsg').innerHTML=`<div class="note">${esc(error.message)}</div>`;button.disabled=false;return}
  recoveringPassword=false;$('#recoverMsg').innerHTML='<div class="okmsg">Mot de passe mis à jour.</div>';setTimeout(()=>{location.hash='#tableau'},700)};
}
async function viewDashboard(){
 if(!sb||!user){afterLogin='#tableau';location.hash='#connexion';return}
 app.innerHTML='<p>Chargement…</p>';
 const [a,b]=await Promise.all([sb.from('resumes').select('id,title,level,template_id,updated_at').order('updated_at',{ascending:false}),sb.from('cover_letters').select('id,title,updated_at').order('updated_at',{ascending:false})]);
 if(a.error||b.error){app.innerHTML='<div class="note">Impossible de charger votre espace. Vérifiez votre connexion puis rechargez la page.</div>';return}
 const resumes=a.data||[],letters=b.data||[];
 const d=s=>new Date(s).toLocaleDateString('fr-FR');
 const list=(rows,kind)=>rows.map(r=>`<article class="item dashboard-document" data-id="${esc(r.id)}" data-kind="${kind}">
  <div class="document-copy"><span class="document-type">${kind==='cv'?esc(LEVELS[r.level]?.name||'CV')+' · CV':'Lettre de motivation'}</span><strong data-title>${esc(r.title)}</strong><span class="document-date">Modifié le ${d(r.updated_at)}</span></div>
  <div class="doc-actions"><button class="btn" data-act="open">Ouvrir</button><button class="btn ghost" data-act="dup">Dupliquer</button><button class="btn ghost" data-act="ren">Renommer</button><button class="btn ghost" data-act="del">Supprimer</button></div></article>`).join('');
 const name=user.user_metadata?.first_name||user.user_metadata?.full_name||user.user_metadata?.name;
 const allDates=[...resumes,...letters].map(x=>x.updated_at).filter(Boolean).sort().reverse();
 app.innerHTML=`<div class="dashboard">
  <section class="dashboard-welcome"><div><div class="eyebrow">Mon espace</div><h1>${name?'Bonjour '+esc(name):'Bienvenue dans votre espace'}</h1><p>Retrouvez vos candidatures et continuez là où vous en étiez.</p></div><div class="dashboard-actions"><a class="btn dashboard-examples" href="#exemples">Voir des exemples</a><a class="btn" href="#lettre">Créer une lettre</a><a class="btn primary" href="#niveau" id="newcv">+ Nouveau CV</a></div></section>
  <section class="dashboard-metrics" aria-label="Résumé de votre espace"><article><span class="metric-icon">CV</span><div><b>${resumes.length}</b><span>${resumes.length===1?'CV enregistré':'CV enregistrés'}</span></div></article><article><span class="metric-icon letter-icon">LM</span><div><b>${letters.length}</b><span>${letters.length===1?'lettre enregistrée':'lettres enregistrées'}</span></div></article><article><span class="metric-icon recent-icon">↻</span><div><b>${allDates.length?d(allDates[0]):'—'}</b><span>Dernière activité</span></div></article></section>
  ${!resumes.length&&!letters.length?`<section class="dashboard-empty"><div class="empty-mark">✦</div><div><h2>Votre espace est prêt</h2><p>Créez votre premier CV ou parcourez les exemples pour choisir un style qui vous plaît.</p><div class="row"><a class="btn primary" href="#niveau" id="first">Créer mon premier CV</a><a class="btn" href="#exemples">Explorer les exemples</a></div></div></section>`:''}
  <section class="dashboard-shortcuts"><a class="dashboard-shortcut" href="#exemples"><span class="shortcut-symbol">✦</span><span><b>Besoin d’inspiration ?</b><small>Parcourez des exemples concrets et trouvez une mise en page.</small></span><i aria-hidden="true">→</i></a><a class="dashboard-shortcut" href="#entreprises"><span class="shortcut-symbol">⌕</span><span><b>Repérer des employeurs</b><small>Recherchez des entreprises par secteur, métier et ville.</small></span><i aria-hidden="true">→</i></a><a class="dashboard-shortcut" href="#compte"><span class="shortcut-symbol shortcut-account">↗</span><span><b>Vos données, à portée de main</b><small>Exportez vos documents ou gérez les sauvegardes de votre compte.</small></span><i aria-hidden="true">→</i></a></section>
  <div class="dashboard-documents"><section class="dashboard-section"><header><div><h2>Mes CV</h2><p>Vos profils et candidatures enregistrés</p></div><span class="section-count">${resumes.length}</span></header>${list(resumes,'cv')||'<p class="dashboard-no-docs">Aucun CV pour le moment.</p>'}</section>
   <section class="dashboard-section"><header><div><h2>Mes lettres</h2><p>Vos lettres de motivation enregistrées</p></div><span class="section-count">${letters.length}</span></header>${list(letters,'lettre')||'<p class="dashboard-no-docs">Aucune lettre pour le moment.</p>'}</section></div>
  <p class="dashboard-footnote"><a href="#compte">Mon compte et mes réglages</a> · Les brouillons sont conservés sur cet appareil jusqu’à leur enregistrement.</p>
 </div>`;
 const startNew=()=>{R=null;L=null;try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}};
 if($('#first'))$('#first').onclick=startNew;$('#newcv').onclick=startNew;
 app.onclick=async e=>{const btn=e.target.closest('button[data-act]');if(!btn)return;const it=btn.closest('[data-id]');const id=it.dataset.id,kind=it.dataset.kind;const table=kind==='cv'?'resumes':'cover_letters';const act=btn.dataset.act;
  if(act==='open'){const {data,error}=await sb.from(table).select('*').eq('id',id).single();if(error)return;
   if(kind==='cv'){R={...data.content,remoteId:data.id,title:data.title,templateId:data.template_id};persist();L=null;location.hash='#modele'}
   else{L={...data.content,remoteId:data.id};save(LKEY,L);if(data.resume_id){const r=await sb.from('resumes').select('*').eq('id',data.resume_id).single();if(!r.error){R={...r.data.content,remoteId:r.data.id,title:r.data.title,templateId:r.data.template_id};persist()}}location.hash='#lettre'}}
  if(act==='dup'){const {data,error}=await sb.from(table).select('*').eq('id',id).single();if(error)return;const {id:_,user_id,created_at,updated_at,...rest}=data;rest.title=data.title+' (copie)';await sb.from(table).insert(rest);viewDashboard()}
  if(act==='ren'){const t=it.querySelector('[data-title]');it.querySelector('.row').innerHTML=`<label class="sr" for="rn">Nouveau nom</label><input id="rn" type="text" value="${esc(t.textContent)}" style="max-width:240px"><button class="btn primary" data-act="renok">Valider</button><button class="btn ghost" data-act="cancel">Annuler</button>`;$('#rn').focus()}
  if(act==='renok'){const v=$('#rn').value.trim();if(v)await sb.from(table).update({title:v}).eq('id',id);viewDashboard()}
  if(act==='cancel')viewDashboard();
  if(act==='del'){it.querySelector('.row').innerHTML=`<span>Supprimer définitivement ?</span><button class="btn primary" data-act="delok">Oui, supprimer</button><button class="btn ghost" data-act="cancel">Annuler</button>`}
  if(act==='delok'){await sb.from(table).delete().eq('id',id);if(kind==='cv'&&R?.remoteId===id){delete R.remoteId;persist()}if(kind==='lettre'&&L?.remoteId===id){delete L.remoteId;save(LKEY,L)}viewDashboard()}};
}
let driveAccessToken=null;
async function getDriveAccessToken(){
 if(!window.google?.accounts?.oauth2)throw new Error('Google Drive n’est pas encore chargé. Rechargez la page.');
 const clientId=window.XMS_CONFIG.googleDriveClientId;if(!clientId)throw new Error('L’identifiant Google Drive n’est pas configuré.');
 return await new Promise((resolve,reject)=>{const client=google.accounts.oauth2.initTokenClient({client_id:clientId,scope:'https://www.googleapis.com/auth/drive.file',callback:response=>{if(response.error||!response.access_token){reject(new Error(response.error_description||'Autorisation Google refusée.'));return}driveAccessToken=response.access_token;resolve(driveAccessToken)}});client.requestAccessToken({prompt:''})});
}
async function accountBackup(){
 const [a,b]=await Promise.all([sb.from('resumes').select('*'),sb.from('cover_letters').select('*')]);if(a.error||b.error)throw new Error('Impossible de lire vos CV et lettres.');
 return {schemaVersion:1,exportedAt:new Date().toISOString(),email:user.email,resumes:a.data||[],coverLetters:b.data||[]};
}
async function saveBackupToDrive(){
 const token=await getDriveAccessToken(),backup=await accountBackup(),date=new Date().toISOString().replace(/[:.]/g,'-');
 const boundary='xms_creat_'+crypto.randomUUID().replace(/-/g,'');const metadata={name:`XMS.CREAT-sauvegarde-${date}.json`,mimeType:'application/json'};
 const body=`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(backup)}\r\n--${boundary}--`;
 const response=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':`multipart/related; boundary=${boundary}`},body});
 if(!response.ok){const detail=await response.json().catch(()=>({}));throw new Error(detail.error?.message||'Google Drive n’a pas enregistré la sauvegarde.');}return await response.json();
}
async function restoreBackupFromDrive(){
 const token=await getDriveAccessToken(),query=encodeURIComponent("name contains 'XMS.CREAT-sauvegarde-' and trashed=false");
 const found=await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=createdTime%20desc&pageSize=1&fields=files(id,name,createdTime)`,{headers:{Authorization:`Bearer ${token}`}});
 const listing=await found.json().catch(()=>({}));if(!found.ok)throw new Error(listing.error?.message||'Impossible de chercher une sauvegarde dans Drive.');
 const file=listing.files?.[0];if(!file)throw new Error('Aucune sauvegarde XMS.CREAT trouvée dans le Drive autorisé.');
 const downloaded=await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`,{headers:{Authorization:`Bearer ${token}`}});if(!downloaded.ok)throw new Error('Impossible de télécharger cette sauvegarde.');
 const backup=await downloaded.json();if(backup.schemaVersion!==1||!Array.isArray(backup.resumes)||!Array.isArray(backup.coverLetters))throw new Error('Ce fichier ne ressemble pas à une sauvegarde XMS.CREAT.');
 const ids=new Map();let importedResumes=0,importedLetters=0;
 for(const old of backup.resumes){if(!old||!['debutant','intermediaire','confirme'].includes(old.level)||!old.content)continue;
  const {data,error}=await sb.from('resumes').insert({title:String(old.title||'CV restauré').slice(0,120),level:old.level,template_id:String(old.template_id||''),content:old.content}).select('id').single();
  if(error)throw new Error('Import interrompu sur un CV; les éléments déjà copiés restent dans votre espace.');ids.set(old.id,data.id);importedResumes++;
 }
 for(const old of backup.coverLetters){if(!old?.content)continue;
  const {error}=await sb.from('cover_letters').insert({title:String(old.title||'Lettre restaurée').slice(0,120),job_title:old.job_title||null,company:old.company||null,resume_id:ids.get(old.resume_id)||null,content:old.content});
  if(error)throw new Error('Import interrompu sur une lettre; les éléments déjà copiés restent dans votre espace.');importedLetters++;
 }
 return {name:file.name,importedResumes,importedLetters};
}
function viewAccount(){
 if(!sb||!user){afterLogin='#compte';location.hash='#connexion';return}
 app.onclick=null;
 app.innerHTML=`<div class="card" style="max-width:640px"><h1 style="font-size:32px">Mon compte</h1><p>Connecté(e) avec <strong>${esc(user.email)}</strong>.</p>
 <div class="row"><button class="btn" id="out">Me déconnecter</button><a class="btn ghost" href="#tableau">← Mon espace</a></div>
 <h2 style="margin-top:24px">Mes données</h2><p>Téléchargez ou sauvegardez une copie de tous vos CV et lettres. La restauration ajoute des copies à votre espace.</p><div class="row"><button class="btn" id="exp">Exporter mes données</button><button class="btn" id="driveSave">Sauvegarder sur Google Drive</button><button class="btn" id="driveRestore">Restaurer la dernière sauvegarde Drive</button></div>
 <label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" id="driveConsent" style="width:20px;height:20px;margin-top:3px"><span>J’autorise XMS.CREAT à créer et lire ses propres fichiers de sauvegarde sur mon Google Drive. Je peux retirer cet accès dans mon compte Google.</span></label><div id="driveMsg" aria-live="polite"></div>
 <h2 style="margin-top:24px">Supprimer mon compte</h2><p>Tous vos CV et lettres seront supprimés définitivement.</p>
 <label for="conf">Pour confirmer, tapez <strong>SUPPRIMER</strong></label><input id="conf" type="text" autocomplete="off" style="max-width:240px">
 <div class="row" style="margin-top:10px"><button class="btn" id="delacc" disabled>Supprimer mon compte</button></div><div id="accMsg" aria-live="polite"></div></div>`;
 $('#out').onclick=async()=>{if(driveAccessToken&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(driveAccessToken,()=>{});driveAccessToken=null;await sb.auth.signOut();R=null;L=null;try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}location.hash='#accueil'};
 $('#exp').onclick=async()=>{const [a,b]=await Promise.all([sb.from('resumes').select('*'),sb.from('cover_letters').select('*')]);
  const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),email:user.email,resumes:a.data||[],coverLetters:b.data||[]},null,2)],{type:'application/json'});
  const u=URL.createObjectURL(blob);const link=document.createElement('a');link.href=u;link.download='xms-creat-mes-donnees.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 const driveAction=async(action)=>{const msg=$('#driveMsg');if(!$('#driveConsent').checked){msg.innerHTML='<div class="note">Cochez l’autorisation Drive avant de continuer.</div>';return}
  msg.textContent='Connexion à Google Drive…';try{const result=await action();msg.innerHTML=`<div class="okmsg">${esc(result.message)}</div>`}catch(error){msg.innerHTML=`<div class="note">${esc(error.message||'Opération Drive impossible.')}</div>`}};
 $('#driveSave').onclick=()=>driveAction(async()=>{const file=await saveBackupToDrive();return {message:`Sauvegarde créée sur Drive : ${file.name}.`}});
 $('#driveRestore').onclick=()=>driveAction(async()=>{if(!confirm('La dernière sauvegarde sera ajoutée à vos documents actuels sous forme de copies. Continuer ?'))throw new Error('Restauration annulée.');const result=await restoreBackupFromDrive();return {message:`${result.name} : ${result.importedResumes} CV et ${result.importedLetters} lettres ajoutés.`}});
 $('#conf').oninput=e=>{$('#delacc').disabled=e.target.value.trim()!=='SUPPRIMER'};
 $('#delacc').onclick=async()=>{const {error}=await sb.rpc('delete_my_account');if(error){$('#accMsg').innerHTML='<div class="note">Suppression impossible. Réessayez.</div>';return}
  R=null;L=null;try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}flash='Votre compte et toutes vos données ont été supprimés.';location.hash='#accueil';await sb.auth.signOut()};
}
function renderNav(){const n=$('#navSpace'),s=$('#navSignUp');if(n){n.hidden=!sb;n.textContent=user?'Mon espace':'Se connecter';n.setAttribute('href',user?'#tableau':'#connexion')}if(s)s.hidden=!sb||!!user}
if(sb){
 sb.auth.onAuthStateChange((ev,session)=>{const was=user;user=session?.user||null;if(ev==='PASSWORD_RECOVERY'){recoveringPassword=true;location.hash='#recuperation'}renderNav();
  if(!was&&user){setTimeout(()=>{const h=(location.hash||'').slice(1);if(ev==='SIGNED_IN'||h==='connexion'||!h){let next=afterLogin;try{next=next||sessionStorage.getItem('xms-auth-return')}catch(e){}try{sessionStorage.removeItem('xms-auth-return')}catch(e){}location.hash=next||'#tableau';afterLogin=null;route()}},0)}
  if(was&&!user&&isAccountView((location.hash||'').slice(1)))route()});
}
renderNav();

function route(){
 const h=(location.hash||'#accueil').slice(1);
 if(!user&&!['accueil','connexion','inscription','recuperation','confidentialite','mentions','fonctionnalites','comment-ca-marche','exemples','bilan','entreprises'].includes(h)){
  afterLogin='#'+h;
  if(h!=='connexion'){location.hash='#connexion';return}
 }
 if(h!=='tableau')app.onclick=null;
 app.classList.toggle('app-interior',!['accueil','fonctionnalites','comment-ca-marche','connexion','inscription','bilan','entreprises'].includes(h));
 const fl=flash;flash='';
 document.querySelectorAll('nav.main a').forEach(a=>{if(a.getAttribute('href')==='#'+h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 ({accueil:viewHome,niveau:viewLevel,assistant:viewWizard,modele:viewTemplate,lettre:viewLetter,bilan:viewCareerQuiz,entreprises:viewCompanies,confidentialite:()=>viewLegal('confidentialite'),mentions:()=>viewLegal('mentions'),connexion:viewLogin,inscription:viewLogin,recuperation:viewPasswordRecovery,tableau:viewDashboard,compte:viewAccount,exemples:viewExamples,fonctionnalites:viewHome,'comment-ca-marche':viewHome}[h]||viewHome)();
 if(fl)app.insertAdjacentHTML('afterbegin',`<div class="okmsg" role="status">${esc(fl)}</div>`);
 if(h==='fonctionnalites'||h==='comment-ca-marche')requestAnimationFrame(()=>document.getElementById(h)?.scrollIntoView({behavior:'smooth',block:'start'}));else window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
window.addEventListener('resize',scalePreview);
if(document.fonts)document.fonts.ready.then(scalePreview);
route();
window.__xms={suggestLevel,searchJobs,buildLetter,cvHtml,measure,emptyResume,TEMPLATES,get R(){return R},set R(v){R=v}};
})();
