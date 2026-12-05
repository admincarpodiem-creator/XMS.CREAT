/* Onglet CV de l'espace de travail : rendu des modèles et éditeur pas à pas. */
(() => {
const {JOBS,QUALITIES,REPHRASINGS,TEMPLATES,LEVELS}=window.XMS_DATA;
/* ---------- Domaine ---------- */
const suggestLevel=(hasWorked,years)=>!hasWorked||years<2?'debutant':years<8?'intermediaire':'confirme';
const SECTION_ORDER={debutant:['summary','skills','qualities','education','experiences','languages','licence','interests'],
 intermediaire:['experiences','skills','education','summary','qualities','languages','licence','interests'],
 confirme:['summary','achievements','experiences','skills','education','qualities','languages','licence','interests']};
const STEPS={debutant:['identity','target','summary','skills','education','experiences','languages','licence','interests'],
 intermediaire:['identity','target','experiences','skills','education','summary','languages','licence','interests'],
 confirme:['identity','target','summary','achievements','experiences','skills','education','languages','licence','interests']};
const STEP_TITLES={identity:'Vos coordonnées',target:'Le métier visé',summary:'Votre présentation',achievements:'Vos réalisations clés',experiences:'Vos expériences',skills:'Compétences et qualités',education:'Votre formation',languages:'Langues',licence:'Permis et mobilité',interests:'Centres d’intérêt'};
const emptyResume=level=>({schemaVersion:1,level,templateId:'',identity:{firstName:'',lastName:'',email:'',phone:'',city:'',photoDataUrl:'',showPhoto:false},
 targetJob:{jobId:'',title:''},summary:'',experiences:[],achievements:[],education:[],skills:[],qualities:[],languages:[],drivingLicence:[],mobility:'',interests:[]});
const norm=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const searchJobs=q=>{const n=norm(q);if(!n)return[];const w=n.split(' ');return JOBS.filter(j=>{const l=norm(j.label+' '+j.family);return w.every(x=>l.includes(x))}).slice(0,8)};
const getJob=id=>JOBS.find(j=>j.id===id);

/* ---------- Outils ---------- */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getP=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
const setP=(o,p,v)=>{const k=p.split('.');const last=k.pop();const t=k.reduce((a,x)=>a[x],o);t[last]=v};
const fmtDate=d=>d?d.split('-').reverse().join('/'):'';
const lines=s=>(s||'').split('\n').map(x=>x.trim()).filter(Boolean);


/* ---------- Personnalisation (offre Pro) : couleur, police, ordre et rubriques masquées ---------- */
const FONTS={moderne:{label:'Moderne',css:"Inter,Arial,sans-serif"},classique:{label:'Classique',css:"'Source Serif 4',Georgia,serif"},douce:{label:'Douce',css:"Nunito,Arial,sans-serif"}};
const PALETTE=['#0f1b3d','#1f4e79','#3a5ba0','#0e7c66','#2d6a4f','#6d3fa0','#7a1f2b','#a34f36','#d9483a','#37474f'];
const SKILL_LEVELS=['Sans niveau','Notions','Bases','Bon niveau','Très bon niveau','Expert'];
/** Niveau 1 à 5 d'une compétence, ou 0. */
const skillLevel=(r,sk)=>{const n=(r.skillLevels||{})[sk];return Number.isInteger(n)&&n>=1&&n<=5?n:0};
const SECTION_LABELS={summary:'Présentation',achievements:'Réalisations clés',experiences:'Expériences',skills:'Compétences',education:'Formation',qualities:'Qualités',languages:'Langues',licence:'Permis et mobilité',interests:'Centres d’intérêt'};
const isHex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
/** Teinte claire assortie : la couleur mélangée à 86 % de blanc. */
const tint=hex=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.14+255*.86).toString(16).padStart(2,'0')).join('');
/** Ordre des rubriques : réglage du client (rubriques connues seulement), complété par l'ordre du modèle, sans les rubriques masquées. */
function orderFor(r,{withHidden=false}={}){
 const base=SECTION_ORDER[r.level]||SECTION_ORDER.intermediaire,cu=r.custom||{};
 const mine=Array.isArray(cu.order)?cu.order.filter((k,i,a)=>base.includes(k)&&a.indexOf(k)===i):[];
 const all=[...mine,...base.filter(k=>!mine.includes(k))];
 const hidden=Array.isArray(cu.hidden)?cu.hidden:[];
 return withHidden?all:all.filter(k=>!hidden.includes(k));
}
/** Modèle avec la couleur et la police choisies. */
function themed(t,r){
 const cu=r.custom||{};const out={...t};
 if(isHex(cu.c1)){out.c1=cu.c1;out.c2=tint(cu.c1)}
 out.font=FONTS[cu.font]?FONTS[cu.font].css:'';
 return out;
}

/* ---------- Rendu des modèles (inchangé) ---------- */
function sectionHtml(key,r){
 const h=t=>`<h4>${t}</h4>`;
 switch(key){
  case 'summary':return r.summary.trim()?`<section>${h(r.level==='debutant'?'Profil':'Présentation')}<p style="margin:0">${esc(r.summary)}</p></section>`:'';
  case 'achievements':{const a=r.achievements.filter(x=>x.trim());return a.length?`<section>${h('Réalisations clés')}<ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`:''}
  case 'experiences':{const x=r.experiences.filter(e=>e.title||e.employer);if(!x.length)return'';
   return `<section>${h(r.level==='debutant'?'Expériences (stages, jobs, bénévolat)':'Expérience professionnelle')}${x.map(e=>`<div class="xp"><div class="t">${esc(e.title)}${e.employer?' — '+esc(e.employer):''}</div><div class="m">${[e.city,[fmtDate(e.start),e.end?fmtDate(e.end):(e.start?'aujourd’hui':'')].filter(Boolean).join(' – ')].filter(Boolean).map(esc).join(' · ')}</div>${e.missions.length?`<ul>${e.missions.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:''}</div>`).join('')}</section>`}
  case 'education':{const x=r.education.filter(e=>e.title);return x.length?`<section>${h('Formation')}${x.map(e=>`<div class="xp"><div class="t">${esc(e.title)}</div><div class="m">${[e.school,e.year].filter(Boolean).map(esc).join(' · ')}</div></div>`).join('')}</section>`:''}
  case 'skills':return r.skills.length?`<section>${h('Compétences')}<ul>${r.skills.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></section>`:'';
  case 'qualities':return r.qualities.length?`<section>${h('Qualités')}<div class="tags">${r.qualities.map(s=>`<span>${esc(s)}</span>`).join('')}</div></section>`:'';
  case 'languages':{const x=r.languages.filter(l=>l.name);return x.length?`<section>${h('Langues')}<ul>${x.map(l=>`<li>${esc(l.name)}${l.level?' : '+esc(l.level):''}</li>`).join('')}</ul></section>`:''}
  case 'licence':return (r.drivingLicence.length||r.mobility)?`<section>${h('Permis et mobilité')}${r.drivingLicence.length?`<div>Permis ${r.drivingLicence.map(esc).join(', ')}</div>`:''}${r.mobility?`<div>${esc(r.mobility)}</div>`:''}</section>`:'';
  case 'interests':return r.interests.length?`<section>${h('Centres d’intérêt')}<div>${r.interests.map(esc).join(' · ')}</div></section>`:'';
 }return'';
}
function cvHtml(r,t){
 t=themed(t,r);
 const id=r.identity,name=esc((id.firstName+' '+id.lastName).trim()||'Prénom Nom'),job=esc(r.targetJob.title);
 const contact=[id.phone,id.email,id.city].filter(Boolean).map(esc);
 const photo=id.showPhoto&&id.photoDataUrl?`<img class="photo" src="${id.photoDataUrl}" alt="">`:'';
 const order=orderFor(r);
 const SIDE=['skills','qualities','languages','licence','interests'];
 const style=`--c1:${t.c1};--c2:${t.c2}${t.c3?';--c3:'+t.c3:''}${t.fd?';--fd:'+t.fd:''}${t.font?';font-family:'+t.font:''}`;
 const fixed=t.maxPages===1?' fixed':'';
 if(PREMIUM_LAYOUTS.has(t.layout))return premiumHtml(r,t,{name,job,contact,photo,style,fixed});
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
/* ---------- Modèles premium (Signature, Parcours, Atout, Angle, Mosaïque, Vague, Clarté, Horizon, Éclat, Épure) ---------- */
const period=e=>[fmtDate(e.start),e.end?fmtDate(e.end):(e.start?'aujourd’hui':'')].filter(Boolean).join(' – ');
const LANG_DOTS=[[/natif|maternel|bilingue|\bc2\b/,5],[/courant|avance|\bc1\b/,4],[/intermediaire|professionnel|\bb2\b|\bb1\b/,3],[/scolaire|notions|debutant|base|\ba2\b|\ba1\b/,2]];
const langDots=lv=>{const n=norm(lv);for(const [re,d] of LANG_DOTS)if(re.test(n))return d;return 0};
const initials=id=>((id.firstName||'').trim()[0]||'')+((id.lastName||'').trim()[0]||'');
/** Sections des modèles premium : expériences et formation mises en forme selon la variante, le reste comme les modèles classiques. */
function premiumSection(key,r,variant){
 const h=t=>`<h4>${t}</h4>`;
 const item=(when,title,sub,missions)=>variant==='cols'
  ?`<div class="xp p-row"><div class="p-when">${esc(when)}</div><div><div class="t">${esc(title)}</div>${sub?`<div class="m">${esc(sub)}</div>`:''}${missions}</div></div>`
  :`<div class="xp p-item">${when?`<span class="p-when">${esc(when)}</span>`:''}<div class="t">${esc(title)}</div>${sub?`<div class="m">${esc(sub)}</div>`:''}${missions}</div>`;
 if(key==='experiences'&&variant==='inline'){const x=r.experiences.filter(e=>e.title||e.employer);if(!x.length)return'';
  return `<section class="p-xp">${h(r.level==='debutant'?'Expériences':'Expériences professionnelles')}${x.map(e=>`<div class="xp"><div class="p-line"><strong>${esc(e.title||e.employer)}</strong>${[e.title?e.employer:'',e.city].filter(Boolean).map(v=>', '+esc(v)).join('')}${period(e)?` — ${esc(period(e))}`:''}</div>${(e.missions||[]).filter(Boolean).length?`<ul>${e.missions.filter(Boolean).map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:''}</div>`).join('')}</section>`}
 if(key==='experiences'&&variant!=='plain'){const x=r.experiences.filter(e=>e.title||e.employer);if(!x.length)return'';
  return `<section class="p-xp">${h(r.level==='debutant'?'Expériences':'Expérience professionnelle')}${x.map(e=>item(period(e),e.title||e.employer,[e.title?e.employer:'',e.city].filter(Boolean).join(' · '),(e.missions||[]).filter(Boolean).length?`<ul>${e.missions.filter(Boolean).map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:'')).join('')}</section>`}
 if(key==='education'&&variant!=='plain'){const x=r.education.filter(e=>e.title);if(!x.length)return'';
  return `<section class="p-xp">${h('Formation')}${x.map(e=>item(e.year||'',e.title,e.school||'','')).join('')}</section>`}
 if(key==='languages'){const x=r.languages.filter(l=>l.name);if(!x.length)return'';
  return `<section>${h('Langues')}<div class="p-langs">${x.map(l=>{const d=langDots(l.level);return `<div><span>${esc(l.name)}</span>${d?(variant==='bars'?`<span class="p-bar" aria-label="${esc(l.level)}"><b style="width:${d*20}%"></b></span>`:`<span class="p-dots${variant==='squares'?' sq':''}" aria-label="${esc(l.level)}">${'<i class="on"></i>'.repeat(d)}${'<i></i>'.repeat(5-d)}</span>`):`<span class="m">${esc(l.level||'')}</span>`}</div>`}).join('')}</div></section>`}
 if(key==='skills'&&r.skills.length&&(variant==='bars'||variant==='stars')&&r.skills.some(x=>skillLevel(r,x)))return `<section>${h('Compétences')}<div class="p-levels">${r.skills.map(x=>{const n=skillLevel(r,x);return `<div><span>${esc(x)}</span>${n?(variant==='stars'?`<span class="p-stars" aria-label="${SKILL_LEVELS[n]}">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`:`<span class="p-bar" aria-label="${SKILL_LEVELS[n]}"><b style="width:${n*20}%"></b></span>`):''}</div>`}).join('')}</div></section>`;
 if(key==='skills'&&r.skills.length)return `<section>${h('Compétences')}<div class="tags p-skills">${r.skills.map(x=>`<span>${esc(x)}</span>`).join('')}</div></section>`;
 if(key==='achievements'&&variant==='wins'){const a=r.achievements.filter(x=>x.trim());return a.length?`<section>${h('Réalisations clés')}<div class="p-wins">${a.map(x=>`<div><b aria-hidden="true">✓</b><span>${esc(x)}</span></div>`).join('')}</div></section>`:''}
 return sectionHtml(key,r);
}
/* Icônes des modèles premium (traits simples, couleur du texte). */
const SVG=d=>`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS={
 phone:SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
 mail:SVG('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'),
 pin:SVG('<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
 summary:SVG('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
 achievements:SVG('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
 experiences:SVG('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'),
 education:SVG('<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>'),
 skills:SVG('<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z"/>'),
 qualities:SVG('<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
 languages:SVG('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
 licence:SVG('<path d="M5 16h14M6 16l1.5-5h9L18 16"/><circle cx="8" cy="18" r="1.5"/><circle cx="16" cy="18" r="1.5"/>'),
 interests:SVG('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>')
};
const withIcon=(k,html)=>html.replace('<h4>',`<h4><i class="p-ico">${ICONS[k]||''}</i>`);
const contactRows=id=>[['phone',id.phone],['mail',id.email],['pin',id.city]].filter(x=>x[1]).map(([k,v])=>`<div class="p-ct"><i class="p-ico">${ICONS[k]}</i><span>${esc(v)}</span></div>`).join('');
const PREMIUM_LAYOUTS=new Set('D E F G H I J K L M N O P Q R S U V W X Y AA AB AC AD AE AF AG'.split(' '));
function premiumHtml(r,t,{name,job,contact,photo,style,fixed}){
 const order=orderFor(r);
 const SIDE=['skills','qualities','languages','licence','interests'];
 if(t.layout==='D'){
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>premiumSection(k,r,'cols')).join('');
  const side=order.filter(k=>SIDE.includes(k)).map(k=>premiumSection(k,r,'plain')).join('');
  return `<div class="page${fixed}"><div class="cv L-D ${t.cls}" style="${style}"><header class="p-head"><div><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}</div>${photo}</header><div class="p-contact">${contact.map(c=>`<span>${c}</span>`).join('')}</div><div class="p-body"><div class="p-main">${main}</div><aside class="p-side">${side}</aside></div></div></div>`;
 }
 if(t.layout==='E'){
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>premiumSection(k,r,'line')).join('');
  const side=order.filter(k=>SIDE.includes(k)).map(k=>premiumSection(k,r,'plain')).join('');
  const ini=esc(initials(r.identity).toUpperCase())||'·';
  return `<div class="page${fixed}"><div class="cv L-E ${t.cls}" style="${style}"><header class="p-head">${photo||`<div class="p-mono">${ini}</div>`}<div class="p-id"><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}</div><div class="p-contact">${contact.map(c=>`<div>${c}</div>`).join('')}</div></header><div class="p-body"><div class="p-main">${main}</div><aside class="p-side">${side}</aside></div></div></div>`;
 }
 const ini=esc(initials(r.identity).toUpperCase())||'·';
 const avatar=photo?`<div class="p-av">${photo}</div>`:`<div class="p-av p-av-ini">${ini}</div>`;
 const nameParts=()=>{const f=esc((r.identity.firstName||'').trim()),l=esc((r.identity.lastName||'').trim());return f||l?{f:f||'Prénom',l:l||'Nom'}:{f:'Prénom',l:'Nom'}};
 const sideOf=v=>order.filter(k=>SIDE.includes(k)).map(k=>premiumSection(k,r,typeof v==='function'?v(k):v)).join('');
 const mainOf=v=>order.filter(k=>!SIDE.includes(k)).map(k=>premiumSection(k,r,v)).join('');
 const head=()=>`${job?`<p class="job">${job}</p>`:''}`;
 if(t.layout==='N'){ // Manifeste : nom géant façon couverture de magazine, rubriques numérotées
  const n=nameParts();let i=0;
  const main=mainOf('cols').replace(/<h4>/g,()=>`<h4><b class="p-num">${String(++i).padStart(2,'0')}</b>`);
  return `<div class="page${fixed}"><div class="cv L-N ${t.cls}" style="${style}"><header class="p-head"><p class="name"><span class="p-first">${n.f}</span><span class="p-last">${n.l}</span></p><div class="p-meta">${head()}<div class="p-contact">${contact.map(c=>`<span>${c}</span>`).join('')}</div></div>${photo?`<div class="p-av">${photo}</div>`:''}</header><div class="p-body"><div class="p-main">${main}</div><aside class="p-side">${sideOf(k=>k==='languages'?'squares':'plain')}</aside></div></div></div>`;
 }
 if(t.layout==='O'){ // Ligne de vie : une colonne vertébrale traverse la page, chaque étape est un jalon
  const main=mainOf('cols');
  return `<div class="page${fixed}"><div class="cv L-O ${t.cls}" style="${style}"><header class="p-head">${avatar}<div class="p-id"><p class="name">${name}</p>${head()}<div class="p-contact">${contactRows(r.identity)}</div></div></header><div class="p-spine">${main}</div><footer class="p-foot">${sideOf(k=>k==='skills'?'bars':k==='languages'?'bars':'plain')}</footer></div></div>`;
 }
 if(t.layout==='P'){ // Relief : en-tête en feuilles de papier superposées, encadrés doux
  return `<div class="page${fixed}"><div class="cv L-P ${t.cls}" style="${style}"><div class="p-layers" aria-hidden="true"><i></i><i></i><i></i></div><header class="p-head">${avatar}<div class="p-card"><p class="name">${name}</p>${head()}<div class="p-contact">${contactRows(r.identity)}</div></div></header><div class="p-body"><aside class="p-side">${sideOf(k=>k==='skills'?'stars':k==='languages'?'squares':'plain')}</aside><div class="p-main">${mainOf('line')}</div></div></div></div>`;
 }
 const wrap=(L,inner)=>`<div class="page${fixed}"><div class="cv L-${L} ${t.cls}" style="${style}">${inner}</div></div>`;
 const ct=()=>contactRows(r.identity);
 const idBlock=(extra='')=>`<p class="name">${name}</p>${head()}${extra}`;
 const cols=(m,s,first='main')=>first==='main'?`<div class="p-body"><div class="p-main">${m}</div><aside class="p-side">${s}</aside></div>`:`<div class="p-body"><aside class="p-side">${s}</aside><div class="p-main">${m}</div></div>`;
 const lv=k=>k==='skills'?'bars':k==='languages'?'squares':'plain';
 const all=v=>order.map(k=>premiumSection(k,r,SIDE.includes(k)?(typeof v==='function'?v(k):'plain'):(typeof v==='function'?v(k):v))).join('');
 const L=t.layout;
 if(L==='R') // Cadran : grand anneau qui déborde de la page
  return wrap(L,`<header class="p-head"><div class="p-id">${idBlock(`<div class="p-contact">${ct()}</div>`)}</div><div class="p-ring">${photo||`<span>${ini}</span>`}</div></header>${cols(mainOf('line'),sideOf(lv))}`);
 if(L==='S') // Grille suisse : titres dans une colonne, filets noirs, carré de couleur
  return wrap(L,`<header class="p-head"><i class="p-sq" aria-hidden="true"></i><p class="name">${name}</p><div class="p-sub">${head()}<div class="p-contact">${contact.map(c=>`<span>${c}</span>`).join('')}</div></div></header><div class="p-grid">${all(k=>SIDE.includes(k)?lv(k):'line')}</div>`);
 if(L==='U') // Carnet : en-tête quadrillé, titres surlignés
  return wrap(L,`<header class="p-head">${avatar}<div>${idBlock(`<div class="p-contact">${ct()}</div>`)}</div></header>${cols(mainOf('line'),sideOf(k=>k==='skills'?'stars':lv(k)),'side')}`);
 if(L==='V') // Monogramme : initiales géantes en filigrane
  return wrap(L,`<div class="p-mono" aria-hidden="true">${ini}</div><header class="p-head">${idBlock(`<div class="p-contact">${ct()}</div>`)}</header>${cols(mainOf('cols'),sideOf(lv))}`);
 if(L==='W'){ // Duo : moitié haute en couleur avec la présentation
  const sum=r.summary.trim()?`<p class="p-sum">${esc(r.summary)}</p>`:'';
  const m=order.filter(k=>!SIDE.includes(k)&&k!=='summary').map(k=>premiumSection(k,r,'line')).join('');
  return wrap(L,`<header class="p-head"><div class="p-top">${avatar}<div>${idBlock()}</div></div>${sum}<div class="p-contact">${ct()}</div></header>${cols(m,sideOf(lv))}`);
 }
 if(L==='X') // Cartouche : double cadre, en-tête centré, ornements
  return wrap(L,`<div class="p-frame"><header class="p-head">${photo?`<div class="p-av">${photo}</div>`:''}<p class="name">${name}</p>${head()}<div class="p-contact">${contact.map(c=>`<span>${c}</span>`).join('')}</div></header>${mainOf('cols')}<div class="p-tri">${sideOf(lv)}</div></div>`);
 if(L==='Y'){ // Pastilles : encadrés arrondis numérotés
  let i=0;const num=h=>h.replace('<h4>',()=>`<h4><b class="p-pill">${++i}</b>`);
  const m=order.filter(k=>!SIDE.includes(k)).map(k=>num(premiumSection(k,r,'line'))).join('');
  const sd=order.filter(k=>SIDE.includes(k)).map(k=>num(premiumSection(k,r,k==='skills'?'stars':lv(k)))).join('');
  return wrap(L,`<header class="p-head">${avatar}<div>${idBlock(`<div class="p-contact">${ct()}</div>`)}</div></header>${cols(m,sd)}`);
 }
 if(L==='AA') // Étiquettes : titres verticaux dans la marge
  return wrap(L,`<header class="p-head"><div>${idBlock()}</div><div class="p-contact">${ct()}</div></header><div class="p-flow">${all(k=>SIDE.includes(k)?lv(k):'cols')}</div>`);
 if(L==='AB') // Nuit : page sombre, accent lumineux
  return wrap(L,`<header class="p-head">${avatar}<div>${idBlock(`<div class="p-contact">${ct()}</div>`)}</div></header>${cols(mainOf('line'),sideOf(lv))}`);
 if(L==='AC') // Billet : en-tête façon billet détachable
  return wrap(L,`<header class="p-ticket"><div class="p-id">${photo?`<div class="p-av">${photo}</div>`:''}<div>${idBlock()}</div></div><div class="p-stub">${ct()}</div></header>${cols(mainOf('line'),sideOf(lv))}`);
 if(L==='AD'){ // Bento : tuiles de tailles variées
  const tiles=order.map(k=>{const h=premiumSection(k,r,SIDE.includes(k)?lv(k):'line');return h?`<div class="p-tile k-${k}">${h}</div>`:''}).join('');
  return wrap(L,`<div class="p-bento"><header class="p-tile p-head">${avatar}<div>${idBlock(`<div class="p-contact">${ct()}</div>`)}</div></header>${tiles}</div>`);
 }
 if(L==='AE') // Grandes dates : années en grand, beaucoup d'air
  return wrap(L,`<header class="p-head"><p class="name">${name}</p><div class="p-sub">${head()}<div class="p-contact">${ct()}</div></div></header>${mainOf('cols')}<div class="p-tri">${sideOf(lv)}</div>`);
 if(L==='AF') // Arc : grande arche en haut, photo au centre
  return wrap(L,`<div class="p-arc" aria-hidden="true"></div><header class="p-head">${avatar}${idBlock(`<div class="p-contact">${ct()}</div>`)}</header>${cols(mainOf('line'),sideOf(lv),'side')}`);
 if(L==='AG') // Marginalia : notes dans la marge, lettrine
  return wrap(L,`<header class="p-head"><p class="name">${name}</p>${head()}<div class="p-contact">${contact.map(c=>`<span>${c}</span>`).join('')}</div></header>${mainOf('cols')}<div class="p-tri">${sideOf(lv)}</div>`);
 if(t.layout==='Q'){ // Ruban : le nom court à la verticale sur un ruban de couleur
  const n=nameParts();
  return `<div class="page${fixed}"><div class="cv L-Q ${t.cls}" style="${style}"><div class="p-ribbon"><p class="name" aria-label="${name}"><span>${n.f}</span> <b>${n.l}</b></p></div><div class="p-main"><header class="p-head">${photo?`<div class="p-av">${photo}</div>`:''}<div>${head()}<div class="p-contact">${contactRows(r.identity)}</div></div></header>${mainOf('line')}</div><aside class="p-side">${sideOf(k=>k==='skills'?'bars':k==='languages'?'squares':'plain')}</aside></div></div>`;
 }
 if(t.layout==='G'){ // Angle : colonne foncée, angles de couleur, barres de niveau
  const side=order.filter(k=>SIDE.includes(k)).map(k=>withIcon(k,premiumSection(k,r,'bars'))).join('');
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>withIcon(k,premiumSection(k,r,'line'))).join('');
  return `<div class="page${fixed}"><div class="cv L-G ${t.cls}" style="${style}"><i class="p-corner p-c1" aria-hidden="true"></i><i class="p-corner p-c2" aria-hidden="true"></i><aside class="p-side">${avatar}<section><h4><i class="p-ico">${ICONS.phone}</i>Contact</h4>${contactRows(r.identity)}</section>${side}</aside><div class="p-main"><header class="p-head"><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}</header>${main}</div></div></div>`;
 }
 if(t.layout==='H'){ // Mosaïque : formes douces en fond, une colonne, coordonnées en ligne
  const body=order.map(k=>premiumSection(k,r,k==='skills'?'stars':'line')).join('');
  const ct=[['E-mail',r.identity.email],['Téléphone',r.identity.phone],['Ville',r.identity.city]].filter(x=>x[1]).map(([l,v])=>`<div><small>${l}</small><span>${esc(v)}</span></div>`).join('');
  return `<div class="page${fixed}"><div class="cv L-H ${t.cls}" style="${style}"><div class="p-shapes" aria-hidden="true">${'<i></i>'.repeat(18)}</div><header class="p-head"><div class="p-id"><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}</div>${photo?`<div class="p-ph">${photo}</div>`:''}</header>${ct?`<div class="p-contact">${ct}</div>`:''}<div class="p-main">${body}</div></div></div>`;
 }
 if(t.layout==='I'){ // Vague : grand panneau de couleur, colonne claire à séparateurs arrondis
  const side=order.filter(k=>SIDE.includes(k)).map(k=>premiumSection(k,r,k==='languages'?'squares':'bars')).join('');
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>premiumSection(k,r,'cols')).join('');
  return `<div class="page${fixed}"><div class="cv L-I ${t.cls}" style="${style}"><div class="p-main"><header class="p-head">${avatar}<div><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}<div class="p-contact">${contactRows(r.identity)}</div></div></header>${main}</div><aside class="p-side">${side}</aside></div></div>`;
 }
 if(t.layout==='J'){ // Clarté : bande de couleur avec coordonnées et photo, présentation encadrée, deux colonnes
  const SIDEJ=['skills','qualities','education','languages','licence','interests'];
  const sum=r.summary.trim()?`<section class="p-about"><h4>À propos de moi</h4><p>${esc(r.summary)}</p></section>`:'';
  const main=order.filter(k=>!SIDEJ.includes(k)&&k!=='summary').map(k=>k==='experiences'?premiumSection(k,r,'inline'):premiumSection(k,r,'plain')).join('');
  const side=order.filter(k=>SIDEJ.includes(k)).map(k=>premiumSection(k,r,k==='skills'||k==='languages'?'bars':'plain')).join('');
  return `<div class="page${fixed}"><div class="cv L-J ${t.cls}" style="${style}"><header class="p-top"><div class="p-id"><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}${sum}</div><div class="p-band"><div class="p-contact">${contactRows(r.identity)}</div>${photo?`<div class="p-ph">${photo}</div>`:`<div class="p-ph p-ph-ini">${ini}</div>`}</div></header><div class="p-body"><div class="p-main">${main}</div><aside class="p-side">${side}</aside></div></div></div>`;
 }
 if(t.layout==='K'){ // Horizon : colonne foncée pleine hauteur, photo ronde cerclée, icônes
  const side=order.filter(k=>SIDE.includes(k)).map(k=>withIcon(k,premiumSection(k,r,'plain'))).join('');
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>withIcon(k,premiumSection(k,r,'line'))).join('');
  return `<div class="page${fixed}"><div class="cv L-K ${t.cls}" style="${style}"><aside class="p-side">${avatar}<section><h4>Contact</h4>${contactRows(r.identity)}</section>${side}</aside><div class="p-main"><header class="p-head"><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}</header>${main}</div></div></div>`;
 }
 if(t.layout==='L'){ // Éclat : en-tête en biais, photo en médaillon, deux colonnes
  const side=order.filter(k=>SIDE.includes(k)).map(k=>withIcon(k,premiumSection(k,r,'plain'))).join('');
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>withIcon(k,premiumSection(k,r,'cols'))).join('');
  return `<div class="page${fixed}"><div class="cv L-L ${t.cls}" style="${style}"><header class="p-head"><div class="p-id"><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}</div>${avatar}</header><div class="p-body"><aside class="p-side"><section><h4><i class="p-ico">${ICONS.pin}</i>Contact</h4>${contactRows(r.identity)}</section>${side}</aside><div class="p-main">${main}</div></div></div></div>`;
 }
 if(t.layout==='M'){ // Épure : en-tête centré, lettres espacées, filets fins
  const side=order.filter(k=>SIDE.includes(k)).map(k=>premiumSection(k,r,'plain')).join('');
  const main=order.filter(k=>!SIDE.includes(k)).map(k=>premiumSection(k,r,'cols')).join('');
  const ct=[r.identity.phone,r.identity.email,r.identity.city].filter(Boolean).map(esc).join('<b aria-hidden="true"></b>');
  return `<div class="page${fixed}"><div class="cv L-M ${t.cls}" style="${style}"><header class="p-head">${photo?`<div class="p-av">${photo}</div>`:''}<p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}${ct?`<div class="p-contact">${ct}</div>`:''}</header><div class="p-body"><aside class="p-side">${side}</aside><div class="p-main">${main}</div></div></div></div>`;
 }
 // F : Atout
 const pitch=r.summary.trim()?`<div class="p-pitch"><span aria-hidden="true">“</span><p>${esc(r.summary)}</p></div>`:'';
 const main=order.filter(k=>!SIDE.includes(k)&&k!=='summary').map(k=>premiumSection(k,r,'wins')).join('');
 const side=order.filter(k=>SIDE.includes(k)).map(k=>premiumSection(k,r,'plain')).join('');
 const ico=['☎','✉','⌂'],raw=[r.identity.phone,r.identity.email,r.identity.city];
 const contacts=raw.map((c,i)=>c?`<div><b aria-hidden="true">${ico[i]}</b>${esc(c)}</div>`:'').join('');
 return `<div class="page${fixed}"><div class="cv L-F ${t.cls}" style="${style}"><header class="p-head"><div><p class="name">${name}</p>${job?`<p class="job">${job}</p>`:''}</div>${photo}</header>${pitch}<div class="p-body"><aside class="p-side"><section><h4>Contact</h4><div class="p-contact">${contacts}</div></section>${side}</aside><div class="p-main">${main}</div></div></div></div>`;
}
function measure(html){
 const box=document.createElement('div');box.style.cssText='position:absolute;left:-9999px;top:0';box.innerHTML=html.replace(' fixed','');
 document.body.appendChild(box);const p=box.firstElementChild;const mm=p.offsetWidth/210;
 const cv=p.firstElementChild;const h=Math.max(cv.scrollHeight,p.scrollHeight);box.remove();
 return Math.max(1,Math.ceil(h/(297*mm)-0.01));
}
/** Modèle classique (ni premium ni exclusif) : Essentiel n'a que ceux de son niveau, Plus et Pro les 12. */
const classic=t=>!t.premium&&!t.pro;
const tplFor=r=>TEMPLATES.find(t=>t.id===r.templateId&&(t.level===r.level||classic(t)))||TEMPLATES.find(t=>t.level===r.level);

/* ---------- Éditeur ---------- */
let ctx=null,app=null,R=null,stepIdx=0,mode='home',pending=null,homeGen=0;
const same=(a,b)=>String(a).replace(/[\u0027’]/g,'’').replace(/[\u00a0\u202f]/g,' ')===String(b).replace(/[\u0027’]/g,'’').replace(/[\u00a0\u202f]/g,' ');
const has=(arr,x)=>(arr||[]).some(y=>same(y,x));
const $=s=>document.querySelector(s);
const persist=()=>{ctx.setR(R);ctx.persist()};
const head=()=>XMS_LAYOUT.subTabs('espace-cv');
function show(m){mode=m;render0()}
function modeClick(ev){const b=ev.target.closest('[data-mode]');if(b){ev.preventDefault();if(b.dataset.mode==='wizard')stepIdx=0;show(b.dataset.mode);return}
 const a=ev.target.closest('button[data-act]');if(!a)return;const act=a.dataset.act;
 if(act==='resume'){stepIdx=0;show('wizard')}
 if(act==='new-cv'){ctx.reset();show('level')}
 if(act==='make-letter')ctx.makeLetter();
 if(act==='open'){const id=a.closest('[data-id]')?.dataset.id;if(id)ctx.open(id).then(ok=>{if(ok)show('template')})}}
function viewHome(){
 const gen=++homeGen;
 app.innerHTML=head()+`<div class="ex-head ws-hero list-hero"><div><p class="ws-eyebrow">Espace de travail</p><h1 class="cv-h">Mes CV</h1><p>Reprenez un CV enregistré, partez d’un exemple ou créez-en un nouveau.</p></div><div class="row"><button class="btn ghost" type="button" data-mode="examples">Voir des exemples</button><button class="btn primary" type="button" data-act="new-cv">Nouveau CV</button></div></div>
 ${R?`<div class="card resume-card ws-resume"><div><span class="ws-resume-tag">Reprendre là où vous en étiez</span><strong>${esc(R.title||(R.targetJob?.title?'CV '+R.targetJob.title:'CV en cours'))}</strong><p class="hint">${R.remoteId?'Dernier CV ouvert':'Brouillon non enregistré'} sur cet appareil.</p></div><div class="row"><button class="btn ghost" type="button" data-mode="template">Choisir le modèle</button><button class="btn primary" type="button" data-act="resume">Reprendre</button></div></div>`:''}
 <div class="tpl-teaser"><div><strong>Nouveau : 18 modèles exclusifs</strong> <span class="badge-pro">Pro</span><p class="hint">Manifeste, Ruban, Cadran, Billet, Nuit, Arc et d’autres, en plus des 10 modèles premium <span class="badge-plus">Plus</span> et de la personnalisation des couleurs, polices et rubriques.</p></div><button class="btn" type="button" ${R?'data-mode="template"':'data-act="new-cv"'}>Voir les modèles</button></div>
 <div class="ws-section-head"><h2 class="ws-title">Enregistrés dans votre espace</h2><span id="homeCount" hidden></span></div><div class="ws-grid ws-docs" id="homeList"><p class="hint">Chargement…</p></div>`;
 ctx.list().then(res=>{if(gen!==homeGen||mode!=='home')return;const box=app.querySelector('#homeList');if(!box)return;
  if(res.error){box.innerHTML='<p class="note">Impossible de charger vos CV. Vérifiez votre connexion.</p>';return}
  box.innerHTML=res.rows.length?XMS_VIEWS.docCards(res.rows,'cv',res.thumbs)+XMS_VIEWS.newTile('new-cv','Nouveau CV'):XMS_VIEWS.emptyDocs('cv');const cnt=app.querySelector('#homeCount');if(cnt&&res.rows.length){cnt.textContent=res.rows.length;cnt.hidden=false}
  requestAnimationFrame(()=>box.querySelectorAll('.ws-thumb').forEach(f=>{const p=f.querySelector('.page');if(p)p.style.transform=`scale(${f.clientWidth/p.offsetWidth})`}))});
}
function render0(){
 R=ctx.getR();app.onclick=modeClick;
 if(R){const t=x=>typeof x==='string'?x.replace(/(\p{L})\u0027(\p{L})/gu,'$1’$2'):x;R.skills=(R.skills||[]).map(t);R.qualities=(R.qualities||[]).map(t)}
 if(!R&&!['examples','home','level'].includes(mode))mode='home';
 if(mode==='home')return viewHome();
 if(mode==='examples'&&window.XMS_EXAMPLES){app.innerHTML=head()+XMS_EXAMPLES.galleryPage('cv',R?.level);XMS_EXAMPLES.bind(app,'cv',ctx,()=>{app.onclick=modeClick;show(ctx.getR()?'wizard':'home')});return}
 if(mode==='template')return viewTemplate();
 if(mode==='wizard')return viewWizard();
 return viewLevel();
}
function viewLevel(){
 const cur=R?.level;
 app.innerHTML=head()+`<h1 class="cv-h">Quel est votre niveau ?</h1><p class="lead">Choisissez directement, ou répondez à deux questions et on vous conseille.</p>
 <p><button class="btn link" type="button" data-mode="examples">Ou partir d’un exemple de CV</button></p>
 <div class="grid3" role="group" aria-label="Niveaux">${Object.entries(LEVELS).map(([k,v])=>`<button class="choice" data-level="${k}" aria-pressed="${cur===k}"><strong>${v.name}</strong>${v.desc}</button>`).join('')}</div>
 <div class="card" style="margin-top:22px"><h2>Je ne sais pas</h2>
 <label>Avez-vous déjà travaillé (emploi, stage long, alternance) ?</label>
 <div class="row"><button class="chip" data-worked="1">Oui</button><button class="chip" data-worked="0">Non, jamais</button></div>
 <div id="years" hidden><label for="yrs">Combien d’années d’expérience au total ?</label><input id="yrs" type="number" min="0" max="50" inputmode="numeric" style="max-width:160px"></div>
 <div id="sugg" aria-live="polite"></div></div>`;
 app.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>chooseLevel(b.dataset.level));
 let worked=null;
 const show=()=>{const y=+($('#yrs').value||0);if(worked===null)return;const lv=suggestLevel(worked,y);
  $('#sugg').innerHTML=`<div class="okmsg">Nous vous conseillons le niveau <strong>${LEVELS[lv].name}</strong>. <button class="btn primary" id="takeS" style="margin-left:8px">Continuer en ${LEVELS[lv].name}</button></div>`;$('#takeS').onclick=()=>chooseLevel(lv)};
 app.querySelectorAll('[data-worked]').forEach(b=>b.onclick=()=>{worked=b.dataset.worked==='1';app.querySelectorAll('[data-worked]').forEach(x=>x.classList.toggle('on',x===b));$('#years').hidden=!worked;show()});
 $('#yrs').oninput=show;
}
function chooseLevel(lv){
 const keep=R&&R.level===lv&&TEMPLATES.some(t=>t.id===R.templateId&&t.level===lv);
 if(!R){R=emptyResume(lv);ctx.setR(R)}else R.level=lv;
 let requested='';try{requested=sessionStorage.getItem('xms-pending-example-template')||'';sessionStorage.removeItem('xms-pending-example-template')}catch(e){}
 if(!keep)R.templateId=TEMPLATES.some(t=>t.id===requested&&t.level===lv)?requested:TEMPLATES.find(t=>t.level===lv).id;persist();stepIdx=0;show('wizard');
}
function field(path,label,type='text',extra=''){const v=getP(R,path)??'';return `<label for="f-${path}">${label}</label><input id="f-${path}" type="${type}" data-bind="${path}" value="${esc(v)}" ${extra}>`}
function aiAssistMarkup(target){return `<div class="ai-box"><label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" style="width:20px;height:20px;margin-top:3px"> <span>J’autorise l’envoi de ce texte uniquement à l’assistant IA pour le reformuler.</span></label><p class="hint">Le texte choisi est transmis à Netlify AI Gateway et OpenAI. Il peut contenir des informations personnelles : retirez celles que vous ne souhaitez pas partager. L’usage est facultatif et peut consommer les crédits du site.</p><div class="row"><button class="btn" type="button" data-ai="${target}">Améliorer avec l’IA</button><span class="hint" aria-live="polite"></span></div></div>`}
function stepBody(s){
 const job=getJob(R.targetJob.jobId);
 switch(s){
 case 'identity':return `<div class="two">${field('identity.firstName','Prénom','text','autocomplete="given-name"')}${field('identity.lastName','Nom','text','autocomplete="family-name"')}${field('identity.email','E-mail','email','autocomplete="email"')}${field('identity.phone','Téléphone','tel','autocomplete="tel"')}</div>${field('identity.city','Ville','text','autocomplete="address-level2"')}
  <label class="row" style="font-weight:500"><input type="checkbox" id="showPhoto" ${R.identity.showPhoto?'checked':''} style="width:20px;height:20px"> Ajouter une photo <span class="hint">(facultatif)</span></label>
  <div id="photoBox" ${R.identity.showPhoto?'':'hidden'}><input type="file" id="photo" accept="image/*" aria-label="Choisir une photo"> ${R.identity.photoDataUrl?'<span class="hint">Photo ajoutée.</span>':''}</div>`;
 case 'target':return `<label for="jobq">Quel métier cherchez-vous ? <span class="hint">Tapez quelques lettres</span></label><input id="jobq" type="text" value="${esc(R.targetJob.title)}" autocomplete="off">
  <div class="chips" id="jobres"></div>${job?`<div class="okmsg">Métier choisi : <strong>${esc(job.label)}</strong>. Nous vous proposerons des compétences et des missions adaptées.</div>`:'<p class="hint">Vous ne trouvez pas ? Écrivez simplement le nom du poste, c’est très bien aussi.</p>'}`;
 case 'summary':return `<label for="sum">En 2 ou 3 phrases, qui êtes-vous et que cherchez-vous ?</label><textarea id="sum" data-bind="summary" placeholder="${R.level==='debutant'?'Ex. : Jeune diplômé(e) motivé(e), je recherche un premier emploi de vendeur pour mettre à profit mon sens du contact.':'Ex. : Professionnel(le) avec 5 ans d’expérience en logistique, je souhaite évoluer vers un poste de chef d’équipe.'}">${esc(R.summary)}</textarea>${aiAssistMarkup('summary')}`;
 case 'achievements':return `<p class="hint">Vos réussites concrètes, avec des chiffres si possible. Une par ligne.</p><textarea id="ach" data-lines="achievements">${esc(R.achievements.join('\n'))}</textarea>${job?`<p class="hint">Idées pour ${esc(job.label)} :</p><div class="chips">${job.achievementsExamples.filter(a=>!has(R.achievements,a)).map(a=>`<button class="chip" data-addach="${esc(a)}">+ ${esc(a)}</button>`).join('')}</div>`:''}`;
 case 'experiences':return `${R.level==='debutant'?'<p class="hint">Stages, jobs d’été, bénévolat, babysitting… tout compte.</p>':''}
  ${R.experiences.map((e,i)=>{const ap=x=>x.replace(/’/g,"\u0027");const sug=REPHRASINGS.filter(rp=>ap(e.missions.join(' ').toLowerCase()).includes(ap(rp.from)));return `<div class="item"><div class="two">${field(`experiences.${i}.title`,'Poste')}${field(`experiences.${i}.employer`,'Employeur')}${field(`experiences.${i}.city`,'Ville')}<div></div>${field(`experiences.${i}.start`,'Début','month')}${field(`experiences.${i}.end`,'Fin <span class="hint">(vide si en cours)</span>','month')}</div>
  <label for="m${i}">Missions <span class="hint">une par ligne</span></label><textarea id="m${i}" data-lines="experiences.${i}.missions">${esc(e.missions.join('\n'))}</textarea>${aiAssistMarkup(`mission:${i}`)}
  ${sug.length?`<div class="note" role="status">Astuce : remplacez « ${esc(sug[0].from)} » par « ${esc(sug[0].to)} ». <button class="btn ghost" data-reph="${i}|${sug[0].from}|${sug[0].to}">Remplacer</button></div>`:''}
  ${job?`<div class="chips">${job.missions.filter(m=>!has(e.missions,m)).map(m=>`<button class="chip" data-addm="${i}" data-v="${esc(m)}">+ ${esc(m)}</button>`).join('')}</div>`:''}
  <button class="btn ghost" data-delxp="${i}">Supprimer cette expérience</button></div>`}).join('')}
  <button class="btn" id="addxp">+ Ajouter une expérience</button>`;
 case 'education':return `${R.education.map((e,i)=>`<div class="item"><div class="two">${field(`education.${i}.title`,'Diplôme ou formation')}${field(`education.${i}.school`,'Établissement')}${field(`education.${i}.year`,'Année','text','inputmode="numeric"')}</div><button class="btn ghost" data-deled="${i}">Supprimer</button></div>`).join('')}<button class="btn" id="added">+ Ajouter une formation</button>`;
 case 'skills':{const pool=[...new Set([...(job?job.skills:[]),...R.skills])];
  return `<h3>Ce que vous savez faire</h3>${job?'':'<p class="hint">Choisissez un métier à l’étape précédente pour avoir des suggestions.</p>'}
  <div class="chips">${pool.map(s=>`<label class="chip ${R.skills.includes(s)?'on':''}"><input type="checkbox" data-skill="${esc(s)}" ${R.skills.includes(s)?'checked':''}>${esc(s)}</label>`).join('')}</div>
  <div class="row" style="margin-top:10px"><input type="text" id="newskill" placeholder="Ajouter une compétence" style="max-width:320px" aria-label="Ajouter une compétence"><button class="btn" id="addskill">Ajouter</button></div>
  ${R.skills.length?`<details class="skill-levels"${Object.keys(R.skillLevels||{}).length?' open':''}><summary>Indiquer un niveau pour chaque compétence <span class="hint">(facultatif, affiché en barres dans certains modèles premium)</span></summary><div class="skill-levels-list">${R.skills.map(sk=>`<label><span>${esc(sk)}</span><select data-level="${esc(sk)}" aria-label="Niveau en ${esc(sk)}">${SKILL_LEVELS.map((l,i)=>`<option value="${i}"${(R.skillLevels||{})[sk]===i?' selected':''}>${l}</option>`).join('')}</select></label>`).join('')}</div></details>`:''}
  <h3 style="margin-top:22px">Vos qualités <span class="hint">(3 à 5 conseillées)</span></h3>
  <div class="chips">${QUALITIES.map(s=>`<label class="chip ${R.qualities.includes(s)?'on':''}"><input type="checkbox" data-qual="${esc(s)}" ${R.qualities.includes(s)?'checked':''}>${esc(s)}</label>`).join('')}</div>`}
 case 'languages':return `${R.languages.map((l,i)=>`<div class="two item">${field(`languages.${i}.name`,'Langue')}<div><label for="lv${i}">Niveau</label><select id="lv${i}" data-bind="languages.${i}.level">${['','Notions','Je me débrouille','Courant','Langue maternelle'].map(o=>`<option ${l.level===o?'selected':''}>${o}</option>`).join('')}</select></div><button class="btn ghost" data-dellang="${i}">Supprimer</button></div>`).join('')}<button class="btn" id="addlang">+ Ajouter une langue</button>`;
 case 'licence':return `<label>Permis</label><div class="chips">${['B','A','C','CE','D','BE'].map(p=>`<label class="chip ${R.drivingLicence.includes(p)?'on':''}"><input type="checkbox" data-lic="${p}" ${R.drivingLicence.includes(p)?'checked':''}>Permis ${p}</label>`).join('')}</div>${field('mobility','Mobilité <span class="hint">(ex. : véhiculé(e), prêt(e) à déménager)</span>')}`;
 case 'interests':return `<label for="int">Vos loisirs <span class="hint">séparés par des virgules</span></label><input id="int" type="text" data-csv="interests" value="${esc(R.interests.join(', '))}" placeholder="Football en club, cuisine, bénévolat aux Restos du cœur">`;
 }
}
function viewWizard(){
 if(!R){show('level');return}
 const steps=STEPS[R.level];stepIdx=Math.min(stepIdx,steps.length-1);const s=steps[stepIdx];
 const t=tplFor(R);
 app.innerHTML=head()+`<div class="studio"><div>
  <div class="row cv-meta"><span aria-live="polite">Étape ${stepIdx+1} sur ${steps.length} · Niveau ${LEVELS[R.level].name} <button class="btn link" type="button" data-mode="level">changer</button></span><span><button class="btn link" type="button" data-mode="template">Choisir le modèle</button> · <button class="btn link" type="button" data-mode="examples">Voir des exemples de CV</button></span></div>
  <div class="progress" aria-hidden="true"><i style="width:${(stepIdx+1)/steps.length*100}%"></i></div>
  <h1 class="cv-h">${STEP_TITLES[s]}</h1>
  <form id="stepForm" class="card" novalidate>${stepBody(s)}</form>
  <div class="row" style="margin-top:16px">${stepIdx>0?'<button class="btn" id="prev">← Retour</button>':''}
  <button class="btn ghost" id="skip">Passer</button><button class="btn primary" id="next">${stepIdx===steps.length-1?'Choisir mon modèle':'Continuer'}</button></div>
 </div><div class="previewwrap"><p class="hint cv-cap">Aperçu en direct · modèle « ${esc(t.name)} »</p><div class="pv"><div class="pvin" id="pv"></div></div></div></div>`;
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
  if(el.dataset.skill){tog(R.skills,el.dataset.skill);if(!el.checked&&R.skillLevels)delete R.skillLevels[el.dataset.skill];changed(true)}
  if(el.dataset.level!==undefined){const n=Number(el.value);R.skillLevels={...(R.skillLevels||{})};if(n>=1&&n<=5)R.skillLevels[el.dataset.level]=n;else delete R.skillLevels[el.dataset.level];changed()}
  if(el.dataset.qual)tog(R.qualities,el.dataset.qual);
  if(el.dataset.lic)tog(R.drivingLicence,el.dataset.lic);
  if(el.dataset.bind&&el.tagName==='SELECT'){setP(R,el.dataset.bind,el.value);changed()}
  if(el.dataset.lines)changed(true);});
 f.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();const d=b.dataset;
  if(d.ai){const box=b.closest('.ai-box'),consent=box?.querySelector('input[type=checkbox]'),status=box?.querySelector('[aria-live]');if(!consent?.checked){if(status)status.textContent='Cochez l’autorisation avant l’envoi.';return}
   const mission=d.ai.startsWith('mission:')?Number(d.ai.split(':')[1]):null;const field=mission===null?$('#sum'):document.querySelector(`#m${mission}`);const text=field?.value.trim();if(!text){status.textContent='Ajoutez d’abord un texte à reformuler.';return}
   if(text.length>2000){status.textContent='Limitez ce texte à 2 000 caractères.';return}
   const {sb,user}=ctx.session();if(!sb||!user){status.textContent='Connectez-vous pour utiliser cet outil.';return}
   const label=b.textContent;b.disabled=true;b.textContent='Reformulation…';status.textContent='';
   try{const {data,error}=await sb.auth.getSession();if(error||!data.session?.access_token)throw new Error('Session expirée. Reconnectez-vous.');
    const response=await fetch('/api/assist',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${data.session.access_token}`},body:JSON.stringify({mode:mission===null?'summary':'mission',text})});const result=await response.json().catch(()=>({}));if(!response.ok){const e=new Error(result.error||'Assistant temporairement indisponible.');if(window.XMS_OFFERS)e.html=XMS_OFFERS.assistError(result);throw e}
    if(mission===null){R.summary=result.text;field.value=result.text}else{R.experiences[mission].missions=result.text.split('\n').map(x=>x.trim()).filter(Boolean);field.value=R.experiences[mission].missions.join('\n')}
    persist();refreshPreview();consent.checked=false;status.textContent='Proposition ajoutée : relisez-la et modifiez-la si besoin.';
   }catch(error){if(error.html)status.innerHTML=error.html;else status.textContent=error.message||'La reformulation a échoué.'}finally{b.disabled=false;b.textContent=label}return}
  if(d.addm){const ms=R.experiences[+d.addm].missions;if(!has(ms,d.v))ms.push(d.v);changed(true)}
  if(d.addach){if(!has(R.achievements,d.addach))R.achievements.push(d.addach);changed(true)}
  if(d.reph){const [i,from,to]=d.reph.split('|');R.experiences[+i].missions=R.experiences[+i].missions.map(m=>m.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[\u0027’]/g,"[\u0027’]"),'i'),to));changed(true)}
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
 const go=d=>{stepIdx+=d;if(stepIdx>=steps.length){stepIdx=steps.length-1;show('template');return}viewWizard();window.scrollTo(0,0);$('#stepForm input,#stepForm textarea')?.focus({preventScroll:true})};
 $('#next').onclick=()=>go(1);$('#skip').onclick=()=>go(1);if($('#prev'))$('#prev').onclick=()=>go(-1);
}
/* Offre du compte (null, 'plus' ou 'pro'), lue une fois par visite de l'écran Modèle. */
let PLAN,planAsked=false;
const paid=()=>PLAN==='plus'||PLAN==='pro';
/** Le pass permet-il ce modèle ? Classique de son niveau : toujours ; classique d'un autre niveau ou premium : Plus ou Pro ; exclusif Pro : Pro. */
const otherLevel=x=>!!R&&x.level!==R.level;
const allowed=x=>x.pro?PLAN==='pro':(x.premium||otherLevel(x))?paid():true;
const needs=x=>x.pro?'pro':(x.premium||otherLevel(x))?'plus':'';
const swatch=x=>{const c1=x.c1,c2=x.c2;const g=x.layout==='A'?`linear-gradient(90deg,${c1} 32%,${c2} 0)`:x.layout==='D'?`linear-gradient(180deg,#fff 55%,${c1} 0 62%,#fff 0)`:x.layout==='E'?`radial-gradient(circle at 30% 50%,${c1} 28%,${c2} 30%)`:x.layout==='F'?`linear-gradient(180deg,${c1} 45%,${c2} 0)`:x.layout==='G'?`linear-gradient(135deg,${c1} 22%,#24272c 0 34%,#fff 0)`:x.layout==='H'?`radial-gradient(circle at 80% 30%,${c2} 25%,transparent 26%),radial-gradient(circle at 70% 80%,${c1}55 22%,#fff 23%)`:x.layout==='I'?`linear-gradient(90deg,${c1} 64%,#fff 0)`:x.layout==='K'?`linear-gradient(90deg,${c1} 30%,#fff 0)`:x.layout==='L'?`linear-gradient(160deg,${c1} 45%,${c2} 46%)`:x.layout==='M'?`linear-gradient(180deg,#fff 40%,${c1} 0 44%,#fff 0)`:x.layout==='J'?`linear-gradient(90deg,#fff 62%,${c2} 0),linear-gradient(180deg,#eee 30%,#fff 0)`:c1;return `<span class="sw" style="background:${g}"></span>`};
function customHtml(){
 if(PLAN!=='pro')return `<section class="cust"><h2>Personnaliser <span class="badge-pro">Pro</span></h2><p class="hint">Avec l’offre Pro, choisissez la couleur, la police et l’ordre des rubriques de n’importe quel modèle.</p><a class="btn" href="#offres">Voir l’offre Pro</a></section>`;
 const cu=R.custom||{},cur=isHex(cu.c1)?cu.c1.toLowerCase():'';
 const hidden=Array.isArray(cu.hidden)?cu.hidden:[];
 const keys=orderFor(R,{withHidden:true});
 return `<section class="cust"><h2>Personnaliser <span class="badge-pro">Pro</span></h2>
 <div class="cust-row"><span class="cust-l">Couleur</span><div class="cust-sw" role="group" aria-label="Couleur">${PALETTE.map(c=>`<button type="button" class="dot" data-color="${c}" style="background:${c}" aria-label="Couleur ${c}" aria-pressed="${cur===c}"></button>`).join('')}<label class="dot-free" title="Autre couleur"><input type="color" id="cuColor" value="${cur||'#1f4e79'}" aria-label="Autre couleur"><span>Autre</span></label></div></div>
 <div class="cust-row"><span class="cust-l">Police</span><div class="cust-fonts" role="group" aria-label="Police">${Object.entries(FONTS).map(([k,f])=>`<button type="button" class="choice cust-f-${k}" data-font="${k}" aria-pressed="${(cu.font||'')===k}">${f.label}</button>`).join('')}</div></div>
 <div class="cust-row cust-top"><span class="cust-l">Rubriques</span><ol class="cust-sec">${keys.map((k,i)=>`<li${hidden.includes(k)?' class="off"':''}><label><input type="checkbox" data-show="${k}"${hidden.includes(k)?'':' checked'}> ${SECTION_LABELS[k]}</label><span><button type="button" class="btn link" data-up="${k}" aria-label="Monter ${SECTION_LABELS[k]}"${i===0?' disabled':''}>↑</button><button type="button" class="btn link" data-down="${k}" aria-label="Descendre ${SECTION_LABELS[k]}"${i===keys.length-1?' disabled':''}>↓</button></span></li>`).join('')}</ol></div>
 <p class="hint">Dans les modèles à deux colonnes, l’ordre s’applique à l’intérieur de chaque colonne.</p>
 ${R.custom?'<button type="button" class="btn link" data-reset>Revenir au modèle d’origine</button>':''}</section>`;
}
function bindCustom(){
 const set=fn=>{R.custom={...(R.custom||{})};fn(R.custom);persist();viewTemplate()};
 app.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>set(c=>{c.c1=b.dataset.color}));
 const ci=$('#cuColor');if(ci)ci.onchange=()=>{if(isHex(ci.value))set(c=>{c.c1=ci.value.toLowerCase()})};
 app.querySelectorAll('[data-font]').forEach(b=>b.onclick=()=>set(c=>{c.font=b.dataset.font}));
 app.querySelectorAll('[data-show]').forEach(b=>b.onchange=()=>set(c=>{const h=new Set(c.hidden||[]);b.checked?h.delete(b.dataset.show):h.add(b.dataset.show);c.hidden=[...h]}));
 const move=(k,d)=>set(c=>{const o=orderFor(R,{withHidden:true}),i=o.indexOf(k),j=i+d;if(i<0||j<0||j>=o.length)return;[o[i],o[j]]=[o[j],o[i]];c.order=o});
 app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>move(b.dataset.up,-1));
 app.querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>move(b.dataset.down,1));
 const rs=app.querySelector('[data-reset]');if(rs)rs.onclick=()=>{delete R.custom;persist();viewTemplate()};
}
function viewTemplate(){
 if(!R){show('level');return}
 if(!planAsked){planAsked=true;Promise.resolve(ctx.plan?ctx.plan():null).then(p=>{PLAN=p||null}).catch(()=>{PLAN=null}).then(()=>{if(mode==='template')viewTemplate()})}
 const list=TEMPLATES.filter(t=>t.level===R.level);const others=TEMPLATES.filter(t=>t.level!==R.level&&classic(t));const t=tplFor(R);
 // Un modèle premium choisi pendant un pass reste utilisable ensuite pour ce CV.
 if(needs(t)&&allowed(t)&&R.unlockedTpl!==t.id){R.unlockedTpl=t.id;persist()}
 const locked=!!needs(t)&&!allowed(t)&&R.unlockedTpl!==t.id;
 const html=cvHtml(R,t);const pages=measure(html);const tooLong=pages>t.maxPages;
 const btn=x=>`<button class="choice" data-tpl="${x.id}" aria-pressed="${x.id===t.id}">${swatch(x)}${esc(x.name)}${needs(x)&&!allowed(x)?(x.pro?' <span class="badge-pro">Pro</span>':' <span class="badge-plus">Plus</span>'):''}</button>`;
 app.innerHTML=head()+`<div class="studio"><div><h1 class="cv-h">Choisissez votre modèle</h1>
 <p class="lead">Des modèles pensés pour le niveau ${LEVELS[R.level].name}. ${t.maxPages===1?'Votre CV tient sur une page.':'Votre CV peut faire une ou deux pages.'}</p>
 <h2 class="tpl-group">Modèles classiques</h2><div class="tplpick" role="group" aria-label="Modèles classiques">${list.filter(classic).map(btn).join('')}</div>
 <h2 class="tpl-group">Autres modèles classiques${paid()?'':' <span class="badge-plus">Plus</span>'}</h2><div class="tplpick" role="group" aria-label="Modèles classiques des autres niveaux">${others.map(btn).join('')}</div>
 ${list.some(x=>x.premium)?`<h2 class="tpl-group">Modèles premium <span class="badge-plus">Plus</span></h2><div class="tplpick" role="group" aria-label="Modèles premium">${list.filter(x=>x.premium).map(btn).join('')}</div>`:''}
 ${list.some(x=>x.pro)?`<h2 class="tpl-group">Modèles exclusifs <span class="badge-pro">Pro</span></h2><div class="tplpick" role="group" aria-label="Modèles exclusifs Pro">${list.filter(x=>x.pro).map(btn).join('')}</div>`:''}
 ${tooLong?`<div class="note" role="alert"><strong>Votre CV dépasse ${t.maxPages===1?'une page':'deux pages'}.</strong> Raccourcissez votre présentation, gardez 3 à 4 missions par expérience ou retirez les expériences les plus anciennes. <button class="btn link" type="button" data-mode="wizard">Modifier mon CV</button></div>`:`<div class="okmsg">Tout tient sur ${pages} page${pages>1?'s':''}.</div>`}
 ${locked?`<div class="note">Le modèle ${esc(t.name)} est inclus ${t.pro?'dans l’offre Pro':'dans les offres Plus et Pro'}. Vous pouvez le regarder avec votre CV ; pour le télécharger, il faut ${t.pro?'le pass Pro':'un pass'}.</div>`:''}
 <div class="row" style="margin-top:14px">${locked?`<a class="btn primary" href="#offres">Disponible avec ${t.pro?'Pro':'Plus'} · Voir les offres</a>`:'<button class="btn primary" id="dl">Télécharger en PDF</button>'}<button class="btn ghost" id="saveCv">Enregistrer</button><button class="btn ghost" type="button" data-mode="wizard">Modifier mon CV</button><button class="btn ghost" type="button" data-act="make-letter">Faire ma lettre</button></div>
 <p id="saveMsg" aria-live="polite"></p>
 <p class="hint">Dans la fenêtre qui s’ouvre, choisissez « Enregistrer au format PDF » comme imprimante. Sur téléphone : Partager → Imprimer → pincer l’aperçu pour obtenir le PDF.</p>
 ${PLAN===undefined?'':customHtml()}
 </div><div class="previewwrap"><div class="pv"><div class="pvin" id="pv"></div></div></div></div>`;
 $('#pv').innerHTML=html.replace(' fixed','');scalePreview();
 app.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{R.templateId=b.dataset.tpl;persist();viewTemplate()});
 const dl=$('#dl');if(dl)dl.onclick=()=>ctx.print(html);
 if(PLAN==='pro')bindCustom();
 $('#saveCv').onclick=async()=>{
  const m=$('#saveMsg');m.textContent='Enregistrement…';const ok=await ctx.save();m.innerHTML=ok?'<span class="okmsg" style="display:inline-block;margin:0">CV enregistré dans votre espace de travail.</span>':'<span class="note" style="display:inline-block;margin:0">Échec de l’enregistrement. Votre CV reste sur cet appareil, réessayez.</span>'};
}

function mount(c){
 planAsked=false;PLAN=undefined;
 ctx=c;app=c.app;mode=pending||'home';pending=null;
 render0();window.scrollTo(0,0);
}
const setMode=m=>{pending=m;stepIdx=0};
window.XMS_CV=Object.freeze({cvHtml,skillLevel,SKILL_LEVELS,orderFor,themed,tint,FONTS,PALETTE,SECTION_LABELS,sectionHtml,tplFor,measure,mount,setMode,scalePreview,emptyResume,suggestLevel,searchJobs,getJob,STEPS,SECTION_ORDER});
})();
