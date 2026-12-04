/* Entraînement à l'entretien : 3 vidéos de recruteurs. Niveau 1 ouvert à tous, niveaux 2 et 3 réservés au pass Pro. */
(() => {
  const STORAGE = 'https://nuovivnmfngkghbwhoqr.supabase.co/storage/v1/object/public/entretiens-public/';
  const VIDEOS = Object.freeze([
    { level: 1, name: 'Claire Martin', role: 'Chargée de recrutement', tone: 'Bienveillante', minutes: 7, questions: 6, seconds: 60, free: true,
      file: 'niveau-1.mp4', blurb: 'Les questions classiques, posées avec douceur : idéal pour prendre confiance.' },
    { level: 2, name: 'Philippe Durand', role: 'Responsable de service', tone: 'Formel', minutes: 8, questions: 7, seconds: 60, free: false,
      file: 'niveau-2.mp4', blurb: 'Un entretien sérieux, comme en entreprise : défaut, salaire, projet à 5 ans.' },
    { level: 3, name: 'Nathalie Lefèvre', role: 'Directrice des opérations', tone: 'Exigeante', minutes: 6, questions: 7, seconds: 45, free: false,
      file: 'niveau-3.mp4', blurb: 'Questions pièges et peu de temps pour répondre : pour être prêt à tout.' }
  ]);
  const poster = v => `${STORAGE}niveau-${v.level}.jpg`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function cardHtml(v, { pro, loggedIn }) {
    const open = v.free || pro;
    const meta = `${v.questions} questions · ${v.seconds} s pour répondre · ${v.minutes} min environ`;
    const lock = loggedIn
      ? `<p class="iv-lock">Réservé à l’offre Pro. <a href="#offres">Voir les offres</a></p>`
      : `<p class="iv-lock">Réservé à l’offre Pro. <a href="#connexion">Se connecter</a> ou <a href="#offres">voir les offres</a></p>`;
    const media = open
      ? `<video class="iv-video" controls preload="none" playsinline poster="${poster(v)}"${v.free ? ` src="${STORAGE}${v.file}"` : ''} data-level="${v.level}"></video>`
      : `<div class="iv-locked"><img src="${poster(v)}" alt="" loading="lazy"><span>Pro</span></div>`;
    return `<article class="card iv-card" data-level="${v.level}">${media}
<div class="iv-body"><div class="eyebrow">Niveau ${v.level} · ${esc(v.tone)}${v.free ? '' : ' · Offre Pro'}</div>
<h2>${esc(v.name)}</h2><p class="hint">${esc(v.role)} · ${meta}</p><p>${esc(v.blurb)}</p>${open ? '' : lock}<p class="iv-msg" aria-live="polite"></p></div></article>`;
  }

  function pageHtml({ pro, loggedIn }) {
    return `<section class="iv-page"><div class="eyebrow">Candidature et entretien</div><h1>S’entraîner à l’entretien d’embauche</h1>
<p class="iv-lead">Un recruteur vous pose ses questions, puis un compte à rebours vous laisse le temps de répondre à voix haute, comme en vrai. Un bip marque le début et la fin de votre temps de réponse.</p>
<ul class="iv-tips"><li>Installez-vous au calme et répondez à voix haute.</li><li>Enregistrez-vous avec votre téléphone, puis réécoutez-vous.</li><li>Besoin de plus de temps ? Mettez la vidéo en pause.</li></ul>
<div class="iv-grid">${VIDEOS.map(v => cardHtml(v, { pro, loggedIn })).join('')}</div>
<p class="hint iv-note">Les recruteurs sont des personnages fictifs : visages et voix créés par intelligence artificielle. Pour préparer vos réponses, lisez aussi notre guide <a href="/guides/preparer-un-entretien/">Préparer un entretien d’embauche</a>.</p></section>`;
  }

  /** Les vidéos Pro sont lues par un lien signé, valable 2 heures, que Supabase ne donne qu'avec un pass Pro en cours. */
  async function attachPro(app, sb) {
    for (const el of app.querySelectorAll('video.iv-video:not([src])')) {
      const v = VIDEOS.find(x => String(x.level) === el.dataset.level);
      const msg = el.closest('.iv-card').querySelector('.iv-msg');
      const { data, error } = await sb.storage.from('entretiens').createSignedUrl(v.file, 7200);
      if (error || !data || !data.signedUrl) { msg.textContent = 'Vidéo indisponible pour le moment. Vérifiez que votre pass Pro est actif, puis rechargez la page.'; continue; }
      el.src = data.signedUrl;
    }
  }

  async function mount(app, { sb, isPro, loggedIn }) {
    const pro = loggedIn && isPro ? await isPro().catch(() => false) : false;
    app.innerHTML = pageHtml({ pro, loggedIn });
    app.querySelectorAll('video.iv-video').forEach(v => v.addEventListener('play', () => { try { localStorage.setItem('xms.iv.started', '1'); } catch (e) { /* stockage indisponible */ } }, { once: true }));
    if (pro && sb) await attachPro(app, sb);
  }

  window.XMS_INTERVIEW = Object.freeze({ VIDEOS, pageHtml, mount });
})();
