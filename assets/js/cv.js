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
 app.innerHTML=head()+`<div class="ex-head"><div><h1 class="cv-h">Mes CV</h1><p class="hint">Reprenez un CV enregistré, partez d’un exemple ou créez-en un nouveau.</p></div><div class="row"><button class="btn ghost" type="button" data-mode="examples">Voir des exemples</button><button class="btn primary" type="button" data-act="new-cv">Nouveau CV</button></div></div>
 ${R?`<div class="card resume-card"><div><strong>${esc(R.title||(R.targetJob?.title?'CV '+R.targetJob.title:'CV en cours'))}</strong><p class="hint">${R.remoteId?'Dernier CV ouvert':'Brouillon non enregistré'} sur cet appareil.</p></div><button class="btn primary" type="button" data-act="resume">Reprendre</button></div>`:''}
 <h2 class="ws-title">Enregistrés dans votre espace</h2><div class="ws-grid" id="homeList"><p class="hint">Chargement…</p></div>`;
 ctx.list().then(res=>{if(gen!==homeGen||mode!=='home')return;const box=app.querySelector('#homeList');if(!box)return;
  if(res.error){box.innerHTML='<p class="note">Impossible de charger vos CV. Vérifiez votre connexion.</p>';return}
  box.innerHTML=res.rows.length?XMS_VIEWS.docCards(res.rows,'cv',res.thumbs):'<p class="hint">Aucun CV enregistré pour l’instant.</p>';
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
  <div class="row cv-meta"><span aria-live="polite">Étape ${stepIdx+1} sur ${steps.length} · Niveau ${LEVELS[R.level].name} <button class="btn link" type="button" data-mode="level">changer</button></span><button class="btn link" type="button" data-mode="examples">Voir des exemples de CV</button></div>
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
  if(el.dataset.skill)tog(R.skills,el.dataset.skill);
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
function viewTemplate(){
 if(!R){show('level');return}
 const list=TEMPLATES.filter(t=>t.level===R.level);const t=tplFor(R);
 const html=cvHtml(R,t);const pages=measure(html);const tooLong=pages>t.maxPages;
 app.innerHTML=head()+`<div class="studio"><div><h1 class="cv-h">Choisissez votre modèle</h1>
 <p class="lead">4 modèles pensés pour le niveau ${LEVELS[R.level].name}. ${t.maxPages===1?'Votre CV tient sur une page.':'Votre CV peut faire une ou deux pages.'}</p>
 <div class="tplpick" role="group" aria-label="Modèles">${list.map(x=>`<button class="choice" data-tpl="${x.id}" aria-pressed="${x.id===t.id}"><span class="sw" style="background:linear-gradient(90deg,${x.c1} ${x.layout==='A'?'32%':'100%'},${x.c2} 0)"></span>${esc(x.name)}</button>`).join('')}</div>
 ${tooLong?`<div class="note" role="alert"><strong>Votre CV dépasse ${t.maxPages===1?'une page':'deux pages'}.</strong> Raccourcissez votre présentation, gardez 3 à 4 missions par expérience ou retirez les expériences les plus anciennes. <button class="btn link" type="button" data-mode="wizard">Modifier mon CV</button></div>`:`<div class="okmsg">Tout tient sur ${pages} page${pages>1?'s':''}.</div>`}
 <div class="row" style="margin-top:14px"><button class="btn primary" id="dl">Télécharger en PDF</button><button class="btn ghost" id="saveCv">Enregistrer</button><button class="btn ghost" type="button" data-mode="wizard">Modifier mon CV</button><button class="btn ghost" type="button" data-act="make-letter">Faire ma lettre</button></div>
 <p id="saveMsg" aria-live="polite"></p>
 <p class="hint">Dans la fenêtre qui s’ouvre, choisissez « Enregistrer au format PDF » comme imprimante. Sur téléphone : Partager → Imprimer → pincer l’aperçu pour obtenir le PDF.</p>
 </div><div class="previewwrap"><div class="pv"><div class="pvin" id="pv"></div></div></div></div>`;
 $('#pv').innerHTML=html.replace(' fixed','');scalePreview();
 app.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{R.templateId=b.dataset.tpl;persist();viewTemplate()});
 $('#dl').onclick=()=>ctx.print(html);
 $('#saveCv').onclick=async()=>{
  const m=$('#saveMsg');m.textContent='Enregistrement…';const ok=await ctx.save();m.innerHTML=ok?'<span class="okmsg" style="display:inline-block;margin:0">CV enregistré dans votre espace de travail.</span>':'<span class="note" style="display:inline-block;margin:0">Échec de l’enregistrement. Votre CV reste sur cet appareil, réessayez.</span>'};
}

function mount(c){
 ctx=c;app=c.app;mode=pending||'home';pending=null;
 render0();window.scrollTo(0,0);
}
const setMode=m=>{pending=m;stepIdx=0};
window.XMS_CV=Object.freeze({cvHtml,sectionHtml,tplFor,measure,mount,setMode,scalePreview,emptyResume,suggestLevel,searchJobs,getJob,STEPS,SECTION_ORDER});
})();
