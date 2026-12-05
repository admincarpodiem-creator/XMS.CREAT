(() => {
/* Configuration publique et catalogues chargés avant ce fichier. */
const {supabaseUrl:SB_URL, supabasePublishableKey:SB_KEY}=window.XMS_CONFIG;
const {JOBS,QUALITIES,REPHRASINGS,LETTERS,TEMPLATES,LEVELS}=window.XMS_DATA;
/* =================== DOMAINE =================== */
const {suggestLevel,emptyResume,searchJobs,getJob,cvHtml,tplFor,measure}=XMS_CV;

/* =================== BROUILLON LOCAL =================== */
const KEY='xms.creat.draft',LKEY='xms.creat.letter';
const load=k=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&v.schemaVersion===1?v:null}catch(e){return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let R=load(KEY);
let L=load(LKEY);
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
const {buildLetter,letterHtml}=XMS_LETTER;

/* =================== PDF (impression) =================== */
function printPage(html){$('#print-area').innerHTML=html;setTimeout(()=>{window.print()},60)}

/* =================== VUES =================== */
const CAREER_DIMENSIONS={contact:{title:'Relation et commerce',families:['vente','administratif']},care:{title:'Aide et accompagnement',families:['aide-personne','sante']},hands:{title:'Activités manuelles et terrain',families:['btp','proprete']},food:{title:'Cuisine et restauration',families:['restauration']},organize:{title:'Organisation et logistique',families:['logistique','administratif']},digital:{title:'Numérique et résolution de problèmes',families:['informatique']}};
const CAREER_QUESTIONS=[
 {title:'Dans une journée de travail, qu’est-ce qui vous motive le plus ?',options:[['Échanger, conseiller et rendre service',{contact:2,care:1}],['Aider une personne concrètement',{care:2}],['Fabriquer, réparer ou travailler dehors',{hands:2}],['Préparer des plats et travailler en équipe',{food:2}],['Organiser des tâches et faire avancer les choses',{organize:2}],['Comprendre des outils et résoudre des problèmes',{digital:2}]]},
 {title:'Quel type de mission vous attire ?',options:[['Accueillir du public et répondre à ses besoins',{contact:2,care:1}],['Accompagner quelqu’un dans son quotidien',{care:2}],['Construire, installer ou entretenir',{hands:2}],['Préparer, assembler et servir',{food:2}],['Trier, suivre des stocks ou planifier',{organize:2}],['Dépanner un ordinateur ou utiliser des logiciels',{digital:2}]]},
 {title:'Quel cadre de travail vous conviendrait le mieux ?',options:[['Un magasin, une agence ou un lieu d’accueil',{contact:2}],['Auprès de personnes, dans une équipe attentive',{care:2}],['Un atelier ou un chantier, avec du mouvement',{hands:2}],['Une cuisine ou un restaurant animé',{food:2}],['Un entrepôt ou un bureau organisé',{organize:2}],['Un bureau ou un environnement informatique',{digital:2}]]},
 {title:'Quelles qualités vous ressemblent le plus ?',options:[['À l’écoute et à l’aise pour communiquer',{contact:2,care:1}],['Patient(e), attentionné(e) et bienveillant(e)',{care:2}],['Pratique, précis(e) et débrouillard(e)',{hands:2}],['Énergique, rapide et soigneux(se)',{food:2}],['Organisé(e), fiable et méthodique',{organize:2}],['Curieux(se), logique et persévérant(e)',{digital:2}]]},
 {title:'À la fin de votre journée, qu’aimeriez-vous avoir accompli ?',options:[['Avoir aidé des clients à faire le bon choix',{contact:2}],['Avoir amélioré la journée de quelqu’un',{care:2}],['Avoir réparé, installé ou réalisé quelque chose',{hands:2}],['Avoir contribué à un service réussi',{food:2}],['Avoir livré, rangé ou coordonné efficacement',{organize:2}],['Avoir résolu un problème technique',{digital:2}]]}
];
function viewCareerQuiz(){
 let answers=Array(CAREER_QUESTIONS.length).fill(null),result=false;
 const draw=()=>{
  const done=answers.filter(x=>x!==null).length;
  if(result){const scores={};Object.keys(CAREER_DIMENSIONS).forEach(k=>scores[k]=0);answers.forEach((choice,i)=>Object.entries(CAREER_QUESTIONS[i].options[choice][1]).forEach(([k,v])=>scores[k]+=v));
   const ranked=Object.keys(scores).filter(key=>scores[key]>0).sort((a,b)=>scores[b]-scores[a]).slice(0,3);
   app.innerHTML=`<section class="career-page"><div class="career-heading"><div class="eyebrow">Votre bilan métier</div><h1>Vos pistes à explorer</h1><p>Vos réponses font ressortir des préférences. Elles peuvent vous aider à choisir une première direction.</p></div><div class="career-results">${ranked.map((key,i)=>{const d=CAREER_DIMENSIONS[key],jobs=JOBS.filter(j=>d.families.includes(j.family)).slice(0,4);return `<article class="career-result-card"><span class="career-rank">Piste ${i+1}</span><h2>${esc(d.title)}</h2><p>Un univers à découvrir selon vos réponses.</p><div class="career-jobs">${jobs.map(j=>`<span>${esc(j.label)}</span>`).join('')}</div></article>`}).join('')}</div><p class="career-disclaimer">Ce bilan est un outil d’exploration, pas un test d’orientation ni une décision définitive. Pensez aussi à vos expériences, formations, contraintes et envies du moment.</p><div class="row career-actions"><button class="btn" id="careerRestart">Recommencer</button><a class="btn primary" href="${user?'#espace-cv':'#inscription'}">Créer mon CV <span aria-hidden="true">→</span></a></div></section>`;
   $('#careerRestart').onclick=()=>{answers=Array(CAREER_QUESTIONS.length).fill(null);result=false;draw()};return;
  }
  app.innerHTML=`<section class="career-page"><div class="career-heading"><div class="eyebrow">5 questions · environ 2 minutes</div><h1>Quel métier pourrait vous correspondre&nbsp;?</h1><p>Répondez spontanément. Il n’y a pas de bonne ou de mauvaise réponse : ce bilan vous propose des idées à explorer.</p></div><div class="career-progress" aria-live="polite"><span>${done} réponse${done>1?'s':''} sur ${CAREER_QUESTIONS.length}</span><div><i style="width:${done/CAREER_QUESTIONS.length*100}%"></i></div></div><div class="career-questions">${CAREER_QUESTIONS.map((q,i)=>`<fieldset class="career-question"><legend><span>${String(i+1).padStart(2,'0')}</span>${esc(q.title)}</legend><div class="career-options">${q.options.map(([label],j)=>`<label class="career-option ${answers[i]===j?'selected':''}"><input type="radio" name="career-${i}" value="${j}" ${answers[i]===j?'checked':''}><span>${esc(label)}</span></label>`).join('')}</div></fieldset>`).join('')}</div><div class="career-actions"><button class="btn primary" id="careerSubmit" ${done<CAREER_QUESTIONS.length?'disabled':''}>Voir mon bilan <span aria-hidden="true">→</span></button></div></section>`;
  app.querySelectorAll('.career-option input').forEach(input=>input.onchange=()=>{const i=+input.name.split('-')[1],choice=+input.value;answers[i]=choice;const y=window.scrollY;draw();window.scrollTo(0,y);requestAnimationFrame(()=>app.querySelector(`input[name="career-${i}"][value="${choice}"]`)?.focus())});
  $('#careerSubmit').onclick=()=>{if(done===CAREER_QUESTIONS.length){result=true;draw();window.scrollTo(0,0)}};
 };
 draw();
}
const COMPANY_SECTORS=[['all','Tous les secteurs',[]],['vente','Commerce et vente',['vente']],['restauration','Restauration et hôtellerie',['restauration']],['care','Aide et santé',['aide-personne','sante']],['btp','Bâtiment et travaux',['btp']],['proprete','Entretien et propreté',['proprete']],['logistique','Logistique et transport',['logistique']],['administratif','Administratif et gestion',['administratif']],['informatique','Informatique et numérique',['informatique']]];
function viewCompanies(){
 if(!user){afterLogin='#entreprises';location.hash='#connexion';return}
 app.innerHTML='<p class="hint">Chargement…</p>';
 XMS_OFFERS.fetchPlan(getToken).then(st=>{if(location.hash!=='#entreprises')return;if(st&&(st.offer==='plus'||st.offer==='pro'))renderCompanies({pro:st.offer==='pro'});else{app.innerHTML=companiesInvite();mountSavedCompanies({pro:false,paid:false})}});
}
function companiesInvite(){return `<section class="card" style="max-width:980px"><div class="eyebrow">Offres Plus et Pro</div><h1>Trouver les entreprises qui recrutent</h1><div class="note">${XMS_OFFERS.upgradeNote('companies')}</div><p class="hint">Indiquez votre métier et votre ville : XMS.CREAT vous montre les employeurs qui ont le plus de chances d’embaucher près de chez vous, grâce aux données de La Bonne Boîte (France Travail), et prépare votre lettre de candidature spontanée en un clic. À partir de 2,90 € pour 30 jours, sans abonnement.</p></section><div id="companySaved" style="max-width:980px"></div>`}
const SEARCH_KEY='xms-company-search';
/** Entreprises gardées : liste en haut de la page Entreprises (consultable même après la fin du pass). */
async function mountSavedCompanies({pro=false,paid=true,onChange}={}){
 const box=$('#companySaved');if(!box||!sb)return [];
 const {data,error}=await sb.from('saved_companies').select('*').order('created_at',{ascending:false});
 const list=(error?[]:data||[]).map(c=>({...c,mapQuery:[c.name,c.address].filter(Boolean).join(' ')}));
 if(!list.length){box.innerHTML=paid?'<p class="hint company-saved-empty">Cliquez sur « Garder » dans les résultats pour retrouver une entreprise ici, avec ses coordonnées.</p>':'';if(onChange)onChange(list);return list}
 box.innerHTML=`<details class="card company-saved" open><summary><h2>Mes entreprises gardées <span class="hint">(${list.length})</span></h2></summary>${paid?'':'<p class="hint">Vos entreprises gardées restent consultables. Pour en garder de nouvelles, il faut un pass Plus ou Pro.</p>'}<div class="company-list">${list.map(c=>XMS_COMPANIES.cardHtml(c,esc,{track:pro,saved:true})).join('')}</div><div id="companySavedMsg" aria-live="polite"></div></details>`;
 box.onclick=async e=>{
  const un=e.target.closest('[data-unkeep]');
  if(un){un.disabled=true;const {error:err}=await sb.from('saved_companies').delete().eq('siret',un.dataset.unkeep);if(err){un.disabled=false;$('#companySavedMsg').innerHTML='<div class="note">Impossible de retirer cette entreprise. Réessayez.</div>';return}mountSavedCompanies({pro,paid,onChange});return}
  const t=e.target.closest('[data-letter],[data-track]');if(!t)return;
  const c=list.find(x=>x.siret===(t.dataset.letter||t.dataset.track));if(!c)return;
  companyCardAction(e,c,c.job);
 };
 if(onChange)onChange(list);
 return list;
}
/** Boutons communs d'une carte : lettre, suivi (Pro). Renvoie vrai si un bouton a été traité. */
async function companyCardAction(e,c,jobTitle){
 const t=e.target.closest('[data-track]');
 if(t){t.disabled=true;const ok=sb&&await XMS_PRO.addFromCompany(sb,{company:c.name,jobTitle});if(ok){t.textContent='Ajoutée au suivi ✓'}else{t.disabled=false;const n=document.createElement('div');n.className='note';n.innerHTML=XMS_OFFERS.upgradeNote('applications');t.closest('.company-card').appendChild(n)}return true}
 if(e.target.closest('[data-letter]')){L=null;try{localStorage.removeItem(LKEY)}catch(err){}XMS_LETTER.startFor({jobTitle:jobTitle||'',company:c.name});location.hash='#espace-lettres';return true}
 return false;
}
/** Métiers proposés selon le secteur choisi (tous les métiers, rangés par secteur, pour « Tous les secteurs »). */
function jobOptions(sectorId,selected=''){
 const opt=j=>`<option value="${esc(j.id)}"${j.id===selected?' selected':''}>${esc(j.label)}</option>`;
 const sec=COMPANY_SECTORS.find(x=>x[0]===sectorId);
 const body=sec&&sec[0]!=='all'?JOBS.filter(j=>sec[2].includes(j.family)).map(opt).join(''):COMPANY_SECTORS.filter(x=>x[0]!=='all').map(([,label,fams])=>{const js=JOBS.filter(j=>fams.includes(j.family));return js.length?`<optgroup label="${esc(label)}">${js.map(opt).join('')}</optgroup>`:''}).join('');
 return `<option value="">${sec&&sec[0]!=='all'?'Tous les métiers du secteur':'Choisissez un métier'}</option>${body}<option value="__autre"${selected==='__autre'?' selected':''}>Autre métier (à saisir)</option>`;
}
function renderCompanies({pro=false}={}){
 const sectorOptions=COMPANY_SECTORS.map(([id,label])=>`<option value="${id}">${label}</option>`).join('');
 app.innerHTML=`<section class="company-page"><div class="career-heading"><div class="eyebrow">Votre recherche locale</div><h1>Trouvez des entreprises par métier et localisation</h1><p>Choisissez un secteur, précisez le métier recherché et indiquez une ville ou un code postal pour repérer des employeurs à explorer.</p></div><div id="companySaved"></div><form class="company-search card" id="companySearchForm"><div class="company-fields"><div><label for="companySector">Secteur d’activité</label><select id="companySector">${sectorOptions}</select></div><div><label for="companyJob">Métier ou profession</label><select id="companyJob">${jobOptions('all')}</select><input type="text" id="companyProfession" name="profession" aria-label="Autre métier" placeholder="Saisissez le métier recherché" maxlength="80" hidden></div><div><label for="companyLocation">Ville, département ou code postal</label><input type="text" id="companyLocation" name="location" placeholder="Ex. Lyon, 69000" autocomplete="address-level2" required></div></div><button class="btn primary" type="submit">Rechercher des entreprises <span aria-hidden="true">→</span></button><p class="company-privacy">Sources : La Bonne Boîte (France Travail) et annuaire public des entreprises (État). Seules les entreprises ayant des salariés sont affichées.</p></form><section class="company-results" id="companySearchResults" aria-live="polite" hidden></section><div class="company-guidance"><h2>Quelques conseils pour votre recherche</h2><ul><li>Essayez plusieurs intitulés proches : « vendeur », « conseiller clientèle », « employé commercial ».</li><li>Élargissez la zone à un département ou à une ville voisine si nécessaire.</li><li>Vérifiez sur le site de l’entreprise qu’elle recrute avant d’envoyer votre CV.</li></ul><p>Les résultats sont des pistes d’entreprises, pas des offres d’emploi vérifiées.</p></div></section>`;
 const form=$('#companySearchForm'),result=$('#companySearchResults');
 let last=null,cards=[],lastSource='',kept=new Set();
 mountSavedCompanies({pro,onChange:l=>{kept=new Set(l.map(c=>c.siret));result.querySelectorAll('[data-keep]').forEach(b=>{const k=kept.has(b.dataset.keep);b.disabled=k;b.textContent=k?'Gardée ✓':'Garder'})}});
 const jobSel=$('#companyJob'),jobTxt=$('#companyProfession'),secSel=$('#companySector');
 const syncJob=()=>{const autre=jobSel.value==='__autre';jobTxt.hidden=!autre;jobTxt.required=autre;if(!autre)jobTxt.value=''};
 const setSector=(id,keep)=>{const cur=keep===undefined?jobSel.value:keep;jobSel.innerHTML=jobOptions(id);if([...jobSel.options].some(o=>o.value===cur))jobSel.value=cur;syncJob()};
 secSel.onchange=()=>setSector(secSel.value);
 jobSel.onchange=()=>{syncJob();if(jobSel.value==='__autre')jobTxt.focus()};
 try{const p=JSON.parse(localStorage.getItem(SEARCH_KEY)||'null');if(p){if(p.sectorId)secSel.value=p.sectorId;const j=JOBS.find(x=>x.label===p.profession);setSector(secSel.value,j?j.id:p.profession?'__autre':'');if(!j&&p.profession){jobSel.value='__autre';syncJob();jobTxt.value=p.profession}if(p.location)$('#companyLocation').value=p.location}}catch(e){}
 const NBSP=' ';
 const show=html=>{result.hidden=false;result.innerHTML=html};
 const mapsLink=()=>{const q=[last.profession,last.sectorLabel,last.location].filter(Boolean).join(' ');return `<a class="btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}" target="_blank" rel="noopener noreferrer">Chercher sur Google${NBSP}Maps <span aria-hidden="true">↗</span></a>`};
 const ERRORS={'place-not-found':'Ville introuvable. Vérifiez l’orthographe ou indiquez un code postal.','network':'Le service de recherche ne répond pas pour le moment. Réessayez dans un instant.','empty-query':'Choisissez un secteur ou indiquez un métier.'};
 const render=r=>{
  const what=last.profession||last.sectorLabel;
  if(!cards.length)return show(`<div class="company-results-head"><h2>Aucune entreprise avec salariés trouvée ici</h2><p>Essayez une zone plus large (département) ou un autre secteur.</p></div><div class="company-result-actions">${mapsLink()}</div>`);
  show(`<div class="company-results-head"><div class="eyebrow">Résultats</div><h2>${r.total>cards.length?`${cards.length} sur ${r.total}`:cards.length} entreprise${cards.length>1?'s':''} trouvée${cards.length>1?'s':''}</h2><p>${esc(what)} · ${esc(r.placeLabel)}</p></div><div class="company-list">${cards.map(c=>XMS_COMPANIES.cardHtml(c,esc,{track:pro,keep:true,kept:kept.has(c.siret)})).join('')}</div>${r.page<r.totalPages?'<button class="btn" type="button" id="companyMore">Voir plus</button>':''}<p class="hint">${r.source==='lbb'?'Classées par chances d’embauche pour ce métier, d’après les recrutements passés (La Bonne Boîte, France Travail). Badge « Recrute souvent » : fort potentiel d’embauche.':'Les plus grandes entreprises sont affichées en premier.'} Vérifiez sur leur site comment leur adresser une candidature.</p>`);
  const more=$('#companyMore');if(more)more.onclick=()=>run(r.page+1);
 };
 const run=async page=>{
  if(page===1){cards=[];show('<p class="hint">Recherche en cours…</p>')}else{const m=$('#companyMore');if(m){m.disabled=true;m.textContent='Chargement…'}}
  try{const getToken=async()=>{if(!sb)return null;const {data}=await sb.auth.getSession();return data?.session?.access_token||null};const r=await XMS_COMPANIES.search({...last,page,source:page>1?lastSource:''},(u,o)=>fetch(u,o),{getToken});lastSource=r.source;const seen=new Set(cards.map(c=>c.siret));cards=cards.concat(r.cards.filter(c=>!seen.has(c.siret)));render(r)}
  catch(e){show(`<div class="company-results-head"><h2>${esc(ERRORS[e.kind]||ERRORS.network)}</h2></div>${e.kind==='network'?`<div class="company-result-actions">${mapsLink()}</div>`:''}`)}
  if(page===1)result.scrollIntoView({behavior:'smooth',block:'nearest'});
 };
 result.onclick=async e=>{
  const k=e.target.closest('[data-keep]');
  if(k){const c=cards.find(x=>x.siret===k.dataset.keep);if(!c)return;k.disabled=true;k.textContent='…';
   const row={siret:c.siret,name:c.name.slice(0,300),address:(c.address||'').slice(0,300)||null,activity:(c.activity||'').slice(0,200)||null,size:(c.size||'').slice(0,100)||null,hiring:!!c.hiring,job:(last.profession||last.sectorLabel||'').slice(0,200)||null,email:c.email||null,phone:c.phone||null,website:c.website||null};
   const {error}=await sb.from('saved_companies').insert(row);
   if(error&&!/duplicate|23505/.test((error.code||'')+(error.message||''))){k.disabled=false;k.textContent='Garder';const n=document.createElement('div');n.className='note';n.textContent='Impossible de garder cette entreprise pour le moment. Vérifiez que votre pass est actif.';k.closest('.company-card').appendChild(n);return}
   kept.add(c.siret);k.textContent='Gardée ✓';mountSavedCompanies({pro,onChange:l=>{kept=new Set(l.map(x=>x.siret))}});return}
  const t=e.target.closest('[data-letter],[data-track]');if(!t)return;
  const c=cards.find(x=>x.siret===(t.dataset.letter||t.dataset.track));if(!c)return;
  companyCardAction(e,c,last.profession)};
 form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;
  const sector=COMPANY_SECTORS.find(x=>x[0]===$('#companySector').value)||COMPANY_SECTORS[0];
  const picked=JOBS.find(j=>j.id===$('#companyJob').value);
  const profession=picked?picked.label:$('#companyJob').value==='__autre'?$('#companyProfession').value.trim():'',location=$('#companyLocation').value.trim();
  const job=picked||JOBS.find(j=>j.label.toLowerCase()===profession.toLowerCase());
  last={sectorId:sector[0],sectorLabel:sector[0]==='all'?'':sector[1],jobId:job?job.id:'',profession,location};
  try{localStorage.setItem(SEARCH_KEY,JSON.stringify({sectorId:sector[0],profession,location}))}catch(e){}
  run(1);
 };
}
function viewCvTab(){XMS_CV.mount({plan:()=>user?XMS_OFFERS.fetchPlan(getToken).then(st=>st&&st.offer||null):Promise.resolve(null),list:()=>listDocs('cv'),open:openResume,reset:()=>{R=null;L=null;try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}},makeLetter:()=>{L=null;try{localStorage.removeItem(LKEY)}catch(e){}XMS_LETTER.setMode('edit');location.hash='#espace-lettres'},app,getR:()=>R,setR:v=>{R=v},setL:v=>{L=v;try{v?save(LKEY,v):localStorage.removeItem(LKEY)}catch(e){}},persist,save:saveResume,print:printPage,session:()=>({sb,user})})}
function viewLetterTab(){XMS_LETTER.mount({list:()=>listDocs('letter'),open:openLetter,app,getR:()=>R,setR:v=>{R=v},getL:()=>L,setL:v=>{L=v;save(LKEY,L)},persist,save:saveLetter,print:printPage,session:()=>({sb,user})})}
function legalNotice(){
 const g=(window.XMS_CONFIG&&XMS_CONFIG.legal)||{};const v=x=>x?esc(x):'<em>à compléter</em>';
 return `<div class="card" style="max-width:760px"><h1 style="font-size:32px">Mentions légales</h1>
 <h2>Éditeur du site</h2>
 <p>Le site xms-creat.fr est édité par ${v(g.editorName)}, entrepreneur individuel (EI), sous le nom commercial XMS.CREAT.<br>
 Adresse : ${v(g.address)}<br>
 Contact : ${g.email?`<a href="mailto:${esc(g.email)}">${esc(g.email)}</a>`:v('')}<br>
 SIRET : ${g.siret?esc(g.siret):'en cours d’immatriculation'}<br>
 Directeur de la publication : ${v(g.editorName)}</p>
 <h2>Hébergement</h2>
 <p>Site hébergé par Netlify, Inc., 512 2nd Street, Suite 200, San Francisco, CA 94107, États-Unis — <a href="https://www.netlify.com" rel="noopener">netlify.com</a>.<br>
 Comptes et documents enregistrés hébergés dans l’Union européenne par Supabase, Inc. — <a href="https://supabase.com" rel="noopener">supabase.com</a>.</p>
 <h2>Propriété intellectuelle</h2>
 <p>Les textes, modèles et éléments graphiques du site sont la propriété de l’éditeur, sauf mention contraire. Les CV et lettres que vous créez restent les vôtres : vous pouvez les utiliser librement.</p>
 <h2>Données personnelles</h2>
 <p>Le traitement de vos données est décrit dans la <a href="#confidentialite">politique de confidentialité</a>. Pour exercer vos droits (accès, rectification, suppression), utilisez « Mon compte » ou écrivez à l’adresse de contact ci-dessus. Vous pouvez aussi saisir la CNIL (<a href="https://www.cnil.fr" rel="noopener">cnil.fr</a>).</p></div>`;
}
function viewLegal(which){
 app.innerHTML=which==='confidentialite'?`<div class="card" style="max-width:760px"><h1 style="font-size:32px">Confidentialité</h1>
 <p>Les brouillons restent dans le navigateur de cet appareil tant que vous ne choisissez pas de les enregistrer dans votre espace.</p>
 <h2>Connexion et données enregistrées</h2>
 <p>Pour utiliser XMS.CREAT, connectez-vous par e-mail et mot de passe ou avec Google. L’adresse e-mail et, avec Google, les informations de profil de base nécessaires à la connexion sont traitées par Supabase Auth. Les CV et lettres ne sont transmis à Supabase que lorsque vous choisissez de les enregistrer ; il en va de même pour les candidatures que vous suivez, les entreprises que vous gardez et les analyses d’offre (offre Pro), enregistrées pour que vous les retrouviez. Les données de compte sont hébergées dans l’Union européenne.</p>
 <p>Si vous choisissez la sauvegarde Google Drive, XMS.CREAT crée et lit uniquement ses fichiers avec votre autorisation. L’aide IA est facultative : elle transmet le seul texte choisi à Netlify AI Gateway et OpenAI après votre accord ; pour l’analyse d’offre, il s’agit du texte de votre CV et de l’annonce collée. N’y envoyez pas de données sensibles ; les appels peuvent consommer les crédits du site.</p>
 <p>Les règles de sécurité de la base limitent chaque compte à ses propres données (CV, lettres, candidatures, entreprises gardées, analyses). Depuis « Mon compte », vous pouvez exporter vos données ou supprimer votre compte et les données associées. Vous pouvez révoquer l’accès Drive depuis votre compte Google.</p>
 <p>La recherche d’entreprises interroge La Bonne Boîte de France Travail (par l’intermédiaire du serveur de XMS.CREAT), l’annuaire public des entreprises de l’État (recherche-entreprises.api.gouv.fr) et, pour une ville, l’API Géo (geo.api.gouv.fr). Seuls le secteur, le métier et le lieu saisis leur sont transmis. XMS.CREAT n’enregistre pas vos recherches sur son serveur ; la dernière recherche est seulement mémorisée dans le navigateur de cet appareil, et une entreprise n’est enregistrée dans votre espace que si vous cliquez sur « Garder ».</p><p>Lors de l’achat d’un pass, le paiement est traité par SumUp : XMS.CREAT ne reçoit jamais vos données bancaires et conserve seulement la commande (offre, montant, date, statut) pour la comptabilité, y compris après la suppression du compte. Si vous avez l’offre Pro et une date de relance dans votre suivi, XMS.CREAT vous envoie ce matin-là un e-mail de rappel depuis sa messagerie (Infomaniak, en Suisse). Si vous avez acheté un pass, un e-mail vous prévient 3 jours avant sa fin. Ces deux e-mails peuvent être arrêtés dans « Mon compte » ou par le lien présent dans chaque message. Aucun traceur publicitaire, aucun cookie de mesure d’audience. Pour améliorer le site, nous comptons les pages vues de façon anonyme (page consultée, date et site d’où vous arrivez), sans cookie, sans adresse IP et sans lien avec votre compte ; ces chiffres ne servent qu’à XMS.CREAT et ne sont transmis à personne.</p>
 <p>Vous pouvez tout effacer à tout moment :</p><button class="btn" id="wipe">Effacer mes données sur cet appareil</button><div id="wiped" aria-live="polite"></div></div>`
 :legalNotice();
 if($('#wipe'))$('#wipe').onclick=()=>{try{[KEY,LKEY,SEARCH_KEY].forEach(k=>localStorage.removeItem(k))}catch(e){}R=null;L=null;$('#wiped').innerHTML='<div class="okmsg">Vos données ont été effacées.</div>'};
}
/* =================== COMPTES (Supabase) =================== */
const sb=(SB_URL&&SB_KEY&&window.supabase)?window.supabase.createClient(SB_URL,SB_KEY):null;
let user=null,afterLogin=null,flash='',recoveringPassword=false,renderGen=0;
async function saveResume(){
 if(!sb||!user||!R)return false;
 const row={title:R.title||(R.targetJob.title?'CV '+R.targetJob.title:'Mon CV'),level:R.level,template_id:tplFor(R).id,content:R};
 const q=R.remoteId?sb.from('resumes').update(row).eq('id',R.remoteId).select().single():sb.from('resumes').insert(row).select().single();
 const {data,error}=await q;if(error||!data)return false;
 R.remoteId=data.id;R.title=data.title;persist();return true;
}
async function saveLetter(){
 if(!sb||!user||!L)return false;
 const row={title:L.title||((L.kind==='stage'?'Lettre de stage ':'Lettre ')+(L.target.jobTitle||'')+(L.target.company?' — '+L.target.company:'')),job_title:L.target.jobTitle,company:L.target.company,resume_id:L.fromCv?(R?.remoteId||null):null,content:L};
 const q=L.remoteId?sb.from('cover_letters').update(row).eq('id',L.remoteId).select().single():sb.from('cover_letters').insert(row).select().single();
 const {data,error}=await q;if(error||!data)return false;
 L.remoteId=data.id;L.title=data.title;save(LKEY,L);return true;
}
function viewLogin(){
 if(!sb){app.innerHTML='<div class="card"><p>Les comptes ne sont pas encore activés.</p></div>';return}
 if(user){location.hash=afterLogin||'#espace';return}
 let mode=location.hash==='#inscription'?'signup':'signin';
 const draw=()=>{app.innerHTML=`<section class="auth-shell"><div class="auth-aside"><a class="auth-back" href="#accueil">← Retour à l’accueil</a><div class="auth-aside-copy"><div class="eyebrow"><span class="eyebrow-dot"></span> XMS.CREAT</div><p class="auth-aside-title">Votre parcours mérite une belle présentation.</p><p>Créez votre espace pour préparer vos CV et lettres de motivation, puis retrouvez-les au même endroit.</p><div class="auth-points"><span>✓ Des étapes claires pour créer votre CV</span><span>✓ Vos documents enregistrés dans votre espace</span><span>✓ Un export PDF prêt à partager</span></div></div><div class="auth-aside-foot">Un outil simple pour avancer avec confiance.</div></div><div class="auth-panel"><div class="auth-form-card">
 <h1 style="font-size:30px">${mode==='signup'?'Créer mon compte':'Me connecter'}</h1>
 <p class="hint">${mode==='signup'?'Votre espace est gratuit. Enregistrez-y vos CV et lettres pour les retrouver.':'Retrouvez vos CV et vos lettres.'}</p>
 <form id="auth" novalidate>
 ${mode==='signup'?'<label for="fn">Prénom</label><input id="fn" type="text" autocomplete="given-name">':''}
 <label for="em">E-mail</label><input id="em" type="email" autocomplete="email" required>
 <label for="pw">Mot de passe <span class="hint">(8 caractères minimum)</span></label><input id="pw" type="password" autocomplete="${mode==='signup'?'new-password':'current-password'}" minlength="8" required>
 <label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" id="consent" style="width:20px;height:20px;margin-top:3px"> <span>J’ai lu la <a href="#confidentialite">politique de confidentialité</a> et j’accepte l’enregistrement des CV et lettres que je choisis de conserver.</span></label>
 <div id="authMsg" aria-live="polite"></div>
 <div class="row" style="margin-top:16px"><button class="btn primary" type="submit">${mode==='signup'?'Créer mon compte':'Me connecter'}</button>
 <button class="btn" type="button" id="google">Continuer avec Google</button></div>
 <button class="btn ghost" style="margin-top:8px" type="button" id="magic">Recevoir un lien de connexion par e-mail</button></form>
 <div id="authActions" class="row" style="margin-top:6px">${mode==='signin'?'<button class="btn ghost" type="button" id="forgot">Mot de passe oublié ?</button>':''}</div>
 <p class="auth-switch">${mode==='signup'?'Déjà un compte ? <button class="btn ghost" id="sw">Me connecter</button>':'Pas encore de compte ? <button class="btn ghost" id="sw">Créer un compte</button>'}</p></div></div></section>`;
  const msg=(t,ok)=>{$('#authMsg').innerHTML=`<div class="${ok?'okmsg':'note'}">${esc(t)}</div>`};
  $('#sw').onclick=()=>{mode=mode==='signup'?'signin':'signup';draw()};
  // Keep the callback URL free of fragments: Supabase uses the URL fragment
  // to return OAuth/email tokens. Store the intended app route separately.
  const redirect=location.origin+location.pathname;
  const rememberReturn=()=>{try{sessionStorage.setItem('xms-auth-return',afterLogin||'#espace')}catch(e){}};
  const setBusy=(button,busy,label)=>{button.disabled=busy;button.textContent=busy?'Connexion…':label};
  $('#google').onclick=async()=>{
   if(!$('#consent').checked)return msg('Cochez la case de confidentialité pour continuer avec Google.');
   const button=$('#google'),label=button.textContent;setBusy(button,true,label);rememberReturn();
   try{const {data,error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect}});
    if(error)msg('Google : '+error.message);else if(!data?.url)msg('Google n’a pas renvoyé de lien de connexion. Réessayez.');
   }catch(error){msg('Google : '+(error?.message||'connexion impossible. Vérifiez votre connexion internet.'))}
   finally{setBusy(button,false,label)}
  };
  $('#magic').onclick=async()=>{const em=$('#em').value.trim();if(!em)return msg('Indiquez votre e-mail.');
   if(mode==='signup'&&!$('#consent').checked)return msg('Cochez la case de confidentialité pour créer votre compte.');
   const button=$('#magic'),label=button.textContent;setBusy(button,true,label);rememberReturn();
   try{const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:redirect,shouldCreateUser:mode==='signup'}});
    error?msg('E-mail : '+error.message):msg('Lien envoyé ! Ouvrez votre boîte mail.',true)
   }catch(error){msg('E-mail : '+(error?.message||'envoi impossible. Vérifiez votre connexion.'))}
   finally{setBusy(button,false,label)}
  };
  if($('#forgot'))$('#forgot').onclick=async()=>{const em=$('#em').value.trim();if(!em)return msg('Indiquez d’abord votre e-mail.');const button=$('#forgot'),label=button.textContent;setBusy(button,true,label);
   try{const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:redirect});error?msg('Envoi impossible : '+error.message):msg('Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être envoyé.',true)}catch(error){msg(error.message||'Envoi impossible pour le moment. Réessayez dans quelques minutes.')}finally{setBusy(button,false,label)}};
  $('#auth').onsubmit=async e=>{e.preventDefault();const em=$('#em').value.trim(),pw=$('#pw').value;
   if(!em||pw.length<8)return msg('Indiquez votre e-mail et un mot de passe de 8 caractères minimum.');
   const button=$('#auth button[type=submit]'),label=button.textContent;setBusy(button,true,label);rememberReturn();
   try{if(mode==='signup'){
     if(!$('#consent').checked)return msg('Cochez la case de confidentialité pour créer votre compte.');
     const {data,error}=await sb.auth.signUp({email:em,password:pw,options:{data:{first_name:$('#fn').value.trim()},emailRedirectTo:redirect}});
     if(error)return msg(error.message.includes('registered')?'Un compte existe déjà avec cet e-mail. Connectez-vous.':'Création impossible : '+error.message);
     if(!data.session){msg('Compte créé. Confirmez votre adresse avec le lien reçu par e-mail. Vérifiez aussi vos courriers indésirables.',true);
      const again=document.createElement('button');again.className='btn ghost';again.type='button';again.textContent='Renvoyer le lien de confirmation';$('#authActions').append(again);again.onclick=async()=>{again.disabled=true;const {error}=await sb.auth.resend({type:'signup',email:em,options:{emailRedirectTo:redirect}});msg(error?'Nouvel envoi impossible : '+error.message:'Si l’adresse est en attente de confirmation, un nouveau lien vient d’être envoyé.',!error);again.disabled=false};return}
    }else{
     const {error}=await sb.auth.signInWithPassword({email:em,password:pw});
     if(error)return msg('Connexion impossible : '+error.message);
    }
   }catch(error){msg('Authentification impossible : '+(error?.message||'erreur réseau. Réessayez.'))}
   finally{setBusy(button,false,label)}
  };
 };draw();
}
function viewPasswordRecovery(){
 if(!user){app.innerHTML='<div class="card"><p class="note">Le lien de réinitialisation est invalide ou expiré. Demandez-en un nouveau depuis la page de connexion.</p><a class="btn" href="#connexion">Retour à la connexion</a></div>';return}
 app.innerHTML=`<div class="card" style="max-width:520px;margin:0 auto"><h1 style="font-size:30px">Choisir un nouveau mot de passe</h1><form id="newPassword"><label for="newPw">Nouveau mot de passe <span class="hint">(8 caractères minimum)</span></label><input id="newPw" type="password" minlength="8" autocomplete="new-password" required><div id="recoverMsg" aria-live="polite"></div><button class="btn primary" type="submit">Enregistrer</button></form></div>`;
 $('#newPassword').onsubmit=async e=>{e.preventDefault();const password=$('#newPw').value;if(password.length<8){$('#recoverMsg').innerHTML='<div class="note">Utilisez au moins 8 caractères.</div>';return}const button=e.submitter;button.disabled=true;
  const {error}=await sb.auth.updateUser({password});if(error){$('#recoverMsg').innerHTML=`<div class="note">${esc(error.message)}</div>`;button.disabled=false;return}
  recoveringPassword=false;$('#recoverMsg').innerHTML='<div class="okmsg">Mot de passe mis à jour.</div>';setTimeout(()=>{location.hash='#espace'},700)};
}
async function openResume(id){const {data,error}=await sb.from('resumes').select('*').eq('id',id).single();if(error||!data)return false;R={...data.content,remoteId:data.id,title:data.title,templateId:data.template_id};persist();if(L&&L.fromCv){L=null;try{localStorage.removeItem(LKEY)}catch(e){}}return true}
async function openLetter(id){const {data,error}=await sb.from('cover_letters').select('*').eq('id',id).single();if(error||!data)return false;L={...data.content,remoteId:data.id,title:data.title,fromCv:false};if(data.resume_id){const r=await sb.from('resumes').select('*').eq('id',data.resume_id).single();if(!r.error&&r.data){R={...r.data.content,remoteId:r.data.id,title:r.data.title,templateId:r.data.template_id};persist();L.fromCv=true}}save(LKEY,L);return true}
async function listDocs(kind){const table=kind==='cv'?'resumes':'cover_letters';const {data,error}=await sb.from(table).select(kind==='cv'?'id,title,level,template_id,updated_at,content':'id,title,updated_at,content').order('updated_at',{ascending:false});if(error)return {error,rows:[],thumbs:{}};const rows=data||[],thumbs={};
 for(const r of rows){try{if(kind==='cv'){const c={...r.content,templateId:r.template_id||r.content?.templateId};thumbs[r.id]=XMS_CV.cvHtml(c,XMS_CV.tplFor(c))}else thumbs[r.id]=XMS_LETTER.letterHtml(r.content,null)}catch(e){}}return {rows,thumbs}}
async function viewWorkspace(){
 if(!sb||!user){afterLogin='#espace';location.hash='#connexion';return}
 const gen=renderGen;
 app.innerHTML='<div class="wrap"><p>Chargement…</p></div>';
 const getToken=async()=>{const {data}=await sb.auth.getSession();return data?.session?.access_token||''};
 const [a,b,c,plan]=await Promise.all([sb.from('resumes').select('id,title,level,template_id,updated_at,content').order('updated_at',{ascending:false}),sb.from('cover_letters').select('id,title,updated_at,content').order('updated_at',{ascending:false}),Promise.resolve(sb.from('applications').select('id,company,job_title,status,follow_up_on,applied_on,created_at').order('created_at',{ascending:false})).catch(()=>({error:true})),XMS_OFFERS.fetchPlan(getToken).catch(()=>null)]);
 if(gen!==renderGen)return; // l’utilisateur est parti ailleurs pendant le chargement
 if(a.error||b.error){app.innerHTML='<div class="wrap"><div class="note">Impossible de charger votre espace. Vérifiez votre connexion puis rechargez la page.</div></div>';return}
 const resumes=a.data||[],letters=b.data||[],thumbs={};
 for(const r of resumes){try{const c={...r.content,templateId:r.template_id||r.content?.templateId};thumbs[r.id]=XMS_CV.cvHtml(c,XMS_CV.tplFor(c))}catch(e){}}
 for(const l of letters){try{thumbs[l.id]=XMS_LETTER.letterHtml(l.content,null)}catch(e){}}
 const name=user.user_metadata?.first_name||user.user_metadata?.full_name||user.user_metadata?.name||'';
 let interviewStarted=false;try{interviewStarted=localStorage.getItem('xms.iv.started')==='1'}catch(e){}
 const t=new Date(),today=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
 app.innerHTML=XMS_VIEWS.workspace({name,resumes,letters,thumbs,applications:c&&!c.error?(c.data||[]):null,plan,interviewStarted,today});
 app.querySelectorAll('details.ws-more').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)app.querySelectorAll('details.ws-more[open]').forEach(o=>{if(o!==d)o.open=false})}));
 scaleThumbs();
 app.onclick=async e=>{if(!e.target.closest('details.ws-more')||e.target.closest('.ws-menu'))app.querySelectorAll('details.ws-more[open]').forEach(o=>{o.open=false});const btn=e.target.closest('button[data-act]');if(!btn)return;const act=btn.dataset.act;
  if(act==='new-cv'){XMS_CV.setMode('level');R=null;L=null;try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}location.hash='#espace-cv';return}
  if(act==='new-letter'){XMS_LETTER.setMode('edit');L=XMS_LETTER.blankLetter('intermediaire');save(LKEY,L);location.hash='#espace-lettres';return}
  const it=btn.closest('[data-id]');if(!it)return;const id=it.dataset.id,kind=it.dataset.kind;const table=kind==='cv'?'resumes':'cover_letters';const actions=it.querySelector('.doc-actions');
  const fail=t=>{actions.insertAdjacentHTML('afterend',`<p class="note" role="alert">${t}</p>`)};
  if(act==='open'){const ok=kind==='cv'?await openResume(id):await openLetter(id);if(!ok)return fail('Ouverture impossible. Réessayez.');if(kind==='cv'){XMS_CV.setMode('template');location.hash='#espace-cv'}else{XMS_LETTER.setMode('edit');location.hash='#espace-lettres'}}
  if(act==='dup'){const {data,error}=await sb.from(table).select('*').eq('id',id).single();if(error)return fail('Duplication impossible. Réessayez.');const {id:_,user_id,created_at,updated_at,...rest}=data;rest.title=data.title+' (copie)';const ins=await sb.from(table).insert(rest);if(ins.error)return fail('Duplication impossible. Réessayez.');viewWorkspace()}
  if(act==='ren'){const t=it.querySelector('[data-title]');const rid='rn-'+id.replace(/[^\w-]/g,'');actions.innerHTML=`<label class="sr" for="${rid}">Nouveau nom</label><input id="${rid}" type="text" value="${esc(t.textContent)}"><button class="btn primary" data-act="renok">Valider</button><button class="btn ghost" data-act="cancel">Annuler</button>`;it.querySelector('input').focus()}
  if(act==='renok'){const v=it.querySelector('input').value.trim().slice(0,120);if(v){const up=await sb.from(table).update({title:v}).eq('id',id);if(up.error)return fail('Renommage impossible. Réessayez.');if(kind==='cv'&&R?.remoteId===id){R.title=v;persist()}if(kind==='letter'&&L?.remoteId===id){L.title=v;save(LKEY,L)}}viewWorkspace()}
  if(act==='cancel')viewWorkspace();
  if(act==='del'){actions.innerHTML=`<span>Supprimer définitivement ?</span><button class="btn primary" data-act="delok">Oui, supprimer</button><button class="btn ghost" data-act="cancel">Annuler</button>`}
  if(act==='delok'){const del=await sb.from(table).delete().eq('id',id);if(del.error)return fail('Suppression impossible. Réessayez.');if(kind==='cv'&&R?.remoteId===id){delete R.remoteId;persist()}if(kind==='letter'&&L?.remoteId===id){delete L.remoteId;save(LKEY,L)}viewWorkspace()}};
}
function scaleThumbs(){requestAnimationFrame(()=>app.querySelectorAll('.ws-thumb').forEach(f=>{const p=f.querySelector('.page');if(p)p.style.transform=`scale(${f.clientWidth/p.offsetWidth})`}))}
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
  if(error)throw new Error('Import interrompu sur un CV ; les éléments déjà copiés restent dans votre espace.');ids.set(old.id,data.id);importedResumes++;
 }
 for(const old of backup.coverLetters){if(!old?.content)continue;
  const {error}=await sb.from('cover_letters').insert({title:String(old.title||'Lettre restaurée').slice(0,120),job_title:old.job_title||null,company:old.company||null,resume_id:ids.get(old.resume_id)||null,content:old.content});
  if(error)throw new Error('Import interrompu sur une lettre ; les éléments déjà copiés restent dans votre espace.');importedLetters++;
 }
 return {name:file.name,importedResumes,importedLetters};
}
function viewAccount(){
 if(!sb||!user){afterLogin='#compte';location.hash='#connexion';return}
 app.onclick=null;
 app.innerHTML=`<div class="card" style="max-width:640px"><h1 style="font-size:32px">Mon compte</h1><p>Connecté(e) avec <strong>${esc(user.email)}</strong>.</p>
 <div class="row"><button class="btn" id="out">Me déconnecter</button><a class="btn ghost" href="#espace">← Espace de travail</a></div>
 <div class="plan-box" id="planBox">${XMS_OFFERS.planBoxHtml(null)}</div>
 <h2 style="margin-top:24px">E-mails de XMS.CREAT</h2><label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" id="followupMails" checked style="width:20px;height:20px;margin-top:3px"><span>Recevoir un e-mail le matin où une relance est prévue dans mon suivi des candidatures (offre Pro).</span></label><label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" id="passMails" checked style="width:20px;height:20px;margin-top:3px"><span>Être prévenu par e-mail 3 jours avant la fin de mon pass Plus ou Pro.</span></label><div id="followMsg" class="hint" aria-live="polite"></div>
 <h2 style="margin-top:24px">Mes données</h2><p>« Exporter mes données » télécharge tous vos CV, lettres, candidatures, entreprises gardées et analyses. La sauvegarde Google Drive concerne vos CV et lettres ; la restauration ajoute des copies à votre espace.</p><div class="row"><button class="btn" id="exp">Exporter mes données</button><button class="btn" id="driveSave">Sauvegarder sur Google Drive</button><button class="btn" id="driveRestore">Restaurer la dernière sauvegarde Drive</button></div>
 <label class="row" style="font-weight:500;align-items:flex-start"><input type="checkbox" id="driveConsent" style="width:20px;height:20px;margin-top:3px"><span>J’autorise XMS.CREAT à créer et lire ses propres fichiers de sauvegarde sur mon Google Drive. Je peux retirer cet accès dans mon compte Google.</span></label><div id="driveMsg" aria-live="polite"></div>
 <h2 style="margin-top:24px">Supprimer mon compte</h2><p>Tous vos CV, lettres, candidatures, entreprises gardées et analyses d’offre seront supprimés définitivement. Un pass en cours est perdu ; les traces de paiement sont conservées pour la comptabilité, sans lien avec vos documents.</p>
 <label for="conf">Pour confirmer, tapez <strong>SUPPRIMER</strong></label><input id="conf" type="text" autocomplete="off" style="max-width:240px">
 <div class="row" style="margin-top:10px"><button class="btn" id="delacc" disabled>Supprimer mon compte</button></div><div id="accMsg" aria-live="polite"></div></div>`;
 $('#out').onclick=async()=>{if(driveAccessToken&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(driveAccessToken,()=>{});driveAccessToken=null;await sb.auth.signOut();R=null;L=null;try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}location.hash='#accueil'};
 XMS_OFFERS.fetchPlan(getToken).then(st=>{const b=$('#planBox');if(b)b.innerHTML=XMS_OFFERS.planBoxHtml(st)});
 sb.from('profiles').select('followup_emails,pass_emails').eq('id',user.id).then(({data})=>{const r=data&&data[0];if(!r)return;if(r.followup_emails===false&&$('#followupMails'))$('#followupMails').checked=false;if(r.pass_emails===false&&$('#passMails'))$('#passMails').checked=false});
 [['#followupMails','followup_emails','Rappels de relance'],['#passMails','pass_emails','Message de fin de pass']].forEach(([id,col,label])=>{$(id).onchange=async e=>{const on=e.target.checked,m=$('#followMsg');const {error}=await sb.from('profiles').update({[col]:on}).eq('id',user.id);if(error){e.target.checked=!on;m.textContent='Enregistrement impossible. Réessayez.';return}m.textContent=`${label} : ${on?'activé':'désactivé'}.`}});
 $('#exp').onclick=async()=>{const [a,b,c,d,e]=await Promise.all(['resumes','cover_letters','applications','saved_companies','offer_analyses'].map(t=>sb.from(t).select('*')));
  const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),email:user.email,resumes:a.data||[],coverLetters:b.data||[],applications:c.data||[],savedCompanies:d.data||[],offerAnalyses:e.data||[]},null,2)],{type:'application/json'});
  const u=URL.createObjectURL(blob);const link=document.createElement('a');link.href=u;link.download='xms-creat-mes-donnees.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 const driveAction=async(action)=>{const msg=$('#driveMsg');if(!$('#driveConsent').checked){msg.innerHTML='<div class="note">Cochez l’autorisation Drive avant de continuer.</div>';return}
  msg.textContent='Connexion à Google Drive…';try{const result=await action();msg.innerHTML=`<div class="okmsg">${esc(result.message)}</div>`}catch(error){msg.innerHTML=`<div class="note">${esc(error.message||'Opération Drive impossible.')}</div>`}};
 $('#driveSave').onclick=()=>driveAction(async()=>{const file=await saveBackupToDrive();return {message:`Sauvegarde créée sur Drive : ${file.name}.`}});
 $('#driveRestore').onclick=()=>driveAction(async()=>{if(!confirm('La dernière sauvegarde sera ajoutée à vos documents actuels sous forme de copies. Continuer ?'))throw new Error('Restauration annulée.');const result=await restoreBackupFromDrive();return {message:`${result.name} : ${result.importedResumes} CV et ${result.importedLetters} lettres ajoutés.`}});
 $('#conf').oninput=e=>{$('#delacc').disabled=e.target.value.trim()!=='SUPPRIMER'};
 $('#delacc').onclick=async()=>{const {error}=await sb.rpc('delete_my_account');if(error){$('#accMsg').innerHTML='<div class="note">Suppression impossible. Réessayez.</div>';return}
  R=null;L=null;try{localStorage.removeItem(KEY);localStorage.removeItem(LKEY)}catch(e){}flash='Votre compte et toutes vos données ont été supprimés.';location.hash='#accueil';await sb.auth.signOut()};
}
function renderNav(){const t=$('#top');if(t)t.innerHTML=XMS_LAYOUT.header({loggedIn:!!user,isAdmin:user?.app_metadata?.role==='admin',current:(location.hash||'#accueil').slice(1)});const n=t&&t.querySelector('nav.main'),c=n&&n.querySelector('[aria-current=page]');if(n&&c&&n.scrollWidth>n.clientWidth)n.scrollLeft=c.offsetLeft-(n.clientWidth-c.offsetWidth)/2}
let started=false;
function start(){if(started)return;started=true;route()}
if(sb){
 sb.auth.onAuthStateChange((ev,session)=>{const was=user;user=session?.user||null;if(ev==='PASSWORD_RECOVERY'){recoveringPassword=true;location.hash='#recuperation'}renderNav();
  if(!started){setTimeout(()=>{if(started)return;if(user){const h=(location.hash||'').slice(1);if(!h||h==='connexion'||ev==='SIGNED_IN'){let next=null;try{next=sessionStorage.getItem('xms-auth-return');sessionStorage.removeItem('xms-auth-return')}catch(e){}if(next&&location.hash!==next){started=true;location.hash=next;return}}}start()},0);return}
  if(!was&&user){setTimeout(()=>{const h=(location.hash||'').slice(1);if(ev==='SIGNED_IN'||h==='connexion'||!h){let next=afterLogin;try{next=next||sessionStorage.getItem('xms-auth-return')}catch(e){}try{sessionStorage.removeItem('xms-auth-return')}catch(e){}const dest=next||'#espace';afterLogin=null;if(location.hash!==dest)location.hash=dest;else route()}else route()},0)}
  if(was&&!user)route()});
}
renderNav();

const getToken=async()=>{if(!sb)return null;try{const {data}=await sb.auth.getSession();return data?.session?.access_token||null}catch(e){return null}};
const isPro=async()=>{if(!sb)return false;const {data}=await sb.rpc('has_pro');return data===true};
const hasPaidPass=async()=>{if(!sb)return false;const {data}=await sb.rpc('has_paid_pass');return data===true};
function viewOffers(){app.innerHTML=XMS_OFFERS.offersPage(!!user)}
function viewCgv(){app.innerHTML=XMS_OFFERS.cgvPage()}
function viewPayment(offer){if(!sb||!user){afterLogin='#paiement-'+offer;location.hash='#connexion';return}
 app.innerHTML=XMS_OFFERS.paymentPageHtml(offer);XMS_OFFERS.mountPayment(app,offer,{getToken})}
function viewAnalysis(){if(!sb||!user){afterLogin='#espace-analyse';location.hash='#connexion';return}
 app.innerHTML=XMS_LAYOUT.subTabs('espace-analyse')+'<div id="sub"></div>';XMS_PRO.mountAnalysis($('#sub'),{listResumes:()=>listDocs('cv'),getToken,sb,isPro})}
function viewApplications(){if(!sb||!user){afterLogin='#candidatures';location.hash='#connexion';return}
 app.innerHTML='<p class="hint">Chargement…</p>';XMS_PRO.mountApplications(app,{sb,isPro,startLetter:(company,jobTitle)=>{L=null;try{localStorage.removeItem(LKEY)}catch(e){}XMS_LETTER.startFor({jobTitle:jobTitle||'',company});location.hash='#espace-lettres'}}).catch(()=>{app.innerHTML='<section class="card" style="max-width:980px"><h1>Suivi de mes candidatures</h1><div class="note">Impossible de charger vos candidatures. Réessayez.</div></section>'})}
const VIEWS={admin:()=>{XMS_ADMIN.mount(app,{getToken:async()=>{const {data}=await sb.auth.getSession();return data?.session?.access_token||''}})},accueil:()=>{app.innerHTML=XMS_VIEWS.publicPage()},espace:viewWorkspace,'espace-cv':viewCvTab,'espace-lettres':viewLetterTab,bilan:viewCareerQuiz,entreprises:viewCompanies,compte:viewAccount,offres:viewOffers,cgv:viewCgv,'paiement-plus':()=>viewPayment('plus'),'paiement-pro':()=>viewPayment('pro'),'espace-analyse':viewAnalysis,candidatures:viewApplications,entretien:()=>{app.innerHTML='<p class="hint">Chargement…</p>';XMS_INTERVIEW.mount(app,{sb,hasPaidPass,loggedIn:!!user}).catch(()=>{app.innerHTML=XMS_INTERVIEW.pageHtml({paid:false})})},
 confidentialite:()=>viewLegal('confidentialite'),mentions:()=>viewLegal('mentions'),connexion:viewLogin,inscription:viewLogin,recuperation:viewPasswordRecovery};
function route(){
 renderGen++;
 let raw=location.hash||'';
 if(/access_token=|type=recovery/.test(raw))return;
 if(/error_description=/.test(raw)){flash='Ce lien est invalide ou expiré. Connectez-vous ou demandez un nouveau lien.';history.replaceState(null,'',location.pathname+'#connexion');raw='#connexion'} // jetons Supabase dans l'adresse : laissés au client d'authentification
 const r=XMS_ROUTES.resolve(raw,!!user);
 if(r.after){afterLogin=r.after;try{sessionStorage.setItem('xms-auth-return',r.after)}catch(e){}}
 if(r.redirect&&r.redirect!==raw){location.hash=r.redirect;return}
 app.onclick=null;
 app.classList.toggle('app-interior',r.view!=='accueil');
 const fl=flash;flash='';
 renderNav();
 VIEWS[r.view]();
 if(fl)app.insertAdjacentHTML('afterbegin',`<div class="okmsg" role="status">${esc(fl)}</div>`);
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>{started=true;route()});
window.addEventListener('resize',XMS_CV.scalePreview);
if(document.fonts)document.fonts.ready.then(XMS_CV.scalePreview);
if(sb)setTimeout(start,3000);else start(); // avec Supabase : on attend de savoir si une session existe
window.__xms={suggestLevel,searchJobs,buildLetter,cvHtml,measure,emptyResume,TEMPLATES,get R(){return R},set R(v){R=v}};
})();
