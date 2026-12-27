// Le lecteur de l'app, en version web : trois rythmes, même son, même gestion du tempo
// (voir tibwa-expo/src/boucle.ts, moteur.ts et components/Piste.tsx).
(() => {
  const TAUX = 48000;
  const FENETRE = 1.6; // secondes de rythme visibles au-dessus de la ligne, au plus
  const ECART = 170; // pixels par seconde au moins, pour que les frappes serrées ne se touchent pas
  const TEMPO = { min: 0.7, max: 1.1, pas: 0.05 };
  // Instants issus de tibwa-expo/src/data/frappes.json, en échantillons à 48 kHz.
  const RYTHMES = {
    'bidjin-1': { nom: 'Bidjin bèlè', mains: 'DGDGD', longueur: 104272, debuts: [0, 13152, 19440, 32832, 39552, 52224, 65232, 71664, 85248, 91488] },
    'bele-cho': { nom: 'Bèlè cho', mains: 'DGDGD', longueur: 48072, debuts: [0, 11328, 17328, 29664, 35472] },
    'gran-bele-2': { nom: 'Gran bèlè', mains: 'DGDDGDDG', longueur: 154223, debuts: [0, 6432, 12576, 19392, 25680, 32544, 38832, 44208, 51600, 58224, 64224, 70752, 77136, 83904, 89616, 96192, 103200, 109200, 115776, 121872, 128640, 135456, 141168, 148224] },
  };

  const $ = (s) => document.querySelector(s);
  const piste = $('.piste'), defile = $('.defile'), lecture = $('.lecture'), message = $('.message');
  const eclats = [$('.eclat.g'), $('.eclat.d')];
  const puces = [...document.querySelectorAll('.puce')];
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');

  let id = 'bidjin-1', vitesse = 1, joue = false;
  let ctx = null, voix = null, demande = 0, image = 0, attenteTempo = 0;
  let affiche = id, tour = 1;
  const sons = {};

  const colonne = (r, i) => (r.mains[i % r.mains.length] === 'D' ? 1 : 0);

  function dessiner(nouveau) {
    affiche = nouveau;
    const r = RYTHMES[affiche];
    const ligne = piste.clientHeight - $('.passe').clientHeight;
    tour = Math.max(ligne / FENETRE, ECART) * (r.longueur / TAUX);
    const tours = Math.ceil(piste.clientHeight / tour) + 1;
    const batons = [];
    for (let t = 0; t <= tours; t++) {
      r.debuts.forEach((debut, i) => {
        const b = document.createElement('span');
        b.className = 'baton ' + (colonne(r, i) ? 'd' : 'g');
        b.style.top = ligne - (t - 1 + debut / r.longueur) * tour + 'px';
        batons.push(b);
      });
    }
    defile.replaceChildren(...batons);
  }

  function animer() {
    image = requestAnimationFrame(animer);
    if (!voix) return;
    const entendu = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
    const v = entendu < voix.entree && voix.precedente ? voix.precedente : voix;
    if (v.id !== affiche) dessiner(v.id);
    const duree = v.longueur / TAUX;
    const avance = (entendu - v.depart) / duree;
    const position = avance < 0 ? 0 : avance - Math.floor(avance);
    if (!reduit.matches) defile.style.transform = `translateY(${position * tour}px)`;
    const depuis = [Infinity, Infinity];
    if (avance >= 0) {
      v.debuts.forEach((d, i) => {
        const c = colonne(RYTHMES[v.id], i);
        const ecart = position - d / v.longueur;
        depuis[c] = Math.min(depuis[c], (ecart < 0 ? ecart + 1 : ecart) * duree);
      });
    }
    eclats.forEach((e, c) => {
      const force = Math.max(0, 1 - depuis[c] / 0.22);
      e.style.opacity = force;
      e.style.transform = reduit.matches ? '' : `scale(${1 + 0.18 * force})`;
    });
  }

  /** Écarte les frappes sans étirer le son. */
  function changerTempo(source, v) {
    if (v === 1) return source;
    const ENTREE = 48, FONDU = 288, TRAINE = 576;
    const longueur = Math.round(source.longueur / v);
    const debuts = source.debuts.map((d) => Math.round(d / v));
    const canaux = source.canaux.map((entree) => {
      const sortie = new Float32Array(longueur);
      source.debuts.forEach((de, i) => {
        const dernier = i === debuts.length - 1;
        const taille = (dernier ? source.longueur + source.debuts[0] : source.debuts[i + 1]) - de;
        const place = (dernier ? longueur + debuts[0] : debuts[i + 1]) - debuts[i];
        const lire = (n) => entree[(de + n) % source.longueur];
        for (let n = 0; n < place; n++) {
          let x;
          if (n < taille) {
            x = lire(n);
            if (place < taille && n > place - FONDU) x *= (place - n) / FONDU;
          } else {
            const apres = n - taille;
            x = lire(Math.max(0, taille - 1 - apres)) * Math.exp(-apres / TRAINE);
          }
          if (n < ENTREE) x *= n / ENTREE;
          sortie[(debuts[i] + n) % longueur] = x;
        }
      });
      return sortie;
    });
    return { canaux, longueur, debuts };
  }

  function charger(cle) {
    sons[cle] ??= fetch(`assets/audio/${cle}.flac`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((b) => ctx.decodeAudioData(b))
      .then((b) => ({
        canaux: Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c)),
        longueur: b.length,
        debuts: RYTHMES[cle].debuts,
      }))
      .catch((e) => { delete sons[cle]; throw e; });
    return sons[cle];
  }

  function prochaineFrappe(v, apres) {
    const duree = v.longueur / TAUX;
    for (let t = Math.max(0, Math.floor((apres - v.depart) / duree)); ; t++) {
      for (let i = 0; i < v.debuts.length; i++) {
        const instant = v.depart + t * duree + v.debuts[i] / TAUX;
        if (instant >= apres) return { instant, i };
      }
    }
  }

  async function jouer() {
    const numero = ++demande, cle = id, v = vitesse;
    joue = true;
    message.textContent = '';
    afficher();
    lecture.setAttribute('aria-busy', 'true');
    try {
      if (!ctx) {
        // Sur iPhone, joue même si le bouton silencieux est activé.
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
        ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: TAUX });
      }
      ctx.resume();
      const b = changerTempo(await charger(cle), v);
      if (numero !== demande) return;
      const tampon = ctx.createBuffer(b.canaux.length, b.longueur, TAUX);
      b.canaux.forEach((c, i) => tampon.copyToChannel(c, i));
      const source = ctx.createBufferSource();
      source.buffer = tampon;
      source.loop = true;
      const volume = ctx.createGain();
      source.connect(volume).connect(ctx.destination);
      let instant = ctx.currentTime + 0.08, decalage = 0, precedente = null;
      if (voix) {
        // Le relais se fait sur une frappe, au même endroit du motif si seul le tempo change.
        const f = prochaineFrappe(voix, Math.max(instant, voix.entree));
        instant = f.instant;
        if (voix.id === cle) decalage = b.debuts[f.i] / TAUX;
        voix.source.stop(instant);
        // Si la voix en cours n'a pas encore pris le relais, on entend toujours celle d'avant.
        precedente = (ctx.currentTime < voix.entree && voix.precedente) || voix;
        voix.precedente = null;
      }
      source.start(instant, decalage);
      voix = { id: cle, source, volume, longueur: b.longueur, debuts: b.debuts, depart: instant - decalage, entree: instant, precedente };
      if (!image) animer();
    } catch (e) {
      if (numero !== demande) return;
      arreter();
      message.textContent = 'Le son n’a pas pu se charger. Vérifiez votre connexion, puis réessayez.';
    } finally {
      if (numero === demande) lecture.removeAttribute('aria-busy');
    }
  }

  function arreter() {
    demande++;
    clearTimeout(attenteTempo);
    joue = false;
    if (voix) {
      const t = ctx.currentTime;
      for (const v of [voix, voix.precedente]) {
        if (!v) continue;
        v.volume.gain.setTargetAtTime(0, t, 0.006);
        v.source.stop(t + 0.05);
      }
      voix = null;
    }
    cancelAnimationFrame(image);
    image = 0;
    defile.style.transform = '';
    eclats.forEach((e) => (e.style.opacity = 0));
    lecture.removeAttribute('aria-busy');
    if (affiche !== id) dessiner(id);
    afficher();
  }

  function afficher() {
    const { nom } = RYTHMES[id];
    $('.nom').textContent = nom;
    $('.tempo b').textContent = `${Math.round(vitesse * 100)} %`;
    lecture.toggleAttribute('data-joue', joue);
    lecture.setAttribute('aria-label', joue ? 'Pause' : `Écouter ${nom}`);
    $('.moins').disabled = vitesse <= TEMPO.min;
    $('.plus').disabled = vitesse >= TEMPO.max;
    puces.forEach((p) => p.setAttribute('aria-pressed', p.dataset.id === id));
  }

  function tempo(valeur) {
    const v = Math.round(valeur * 100) / 100;
    if (v === vitesse || v < TEMPO.min || v > TEMPO.max) return;
    vitesse = v;
    afficher();
    clearTimeout(attenteTempo);
    if (joue) attenteTempo = setTimeout(jouer, 200);
  }

  lecture.addEventListener('click', () => (joue ? arreter() : jouer()));
  $('.moins').addEventListener('click', () => tempo(vitesse - TEMPO.pas));
  $('.plus').addEventListener('click', () => tempo(vitesse + TEMPO.pas));
  $('.tempo').addEventListener('click', () => tempo(1));
  puces.forEach((p) => p.addEventListener('click', () => {
    p.parentElement.scrollTo({ left: p.offsetLeft - 48, behavior: reduit.matches ? 'auto' : 'smooth' });
    if (p.dataset.id === id) return;
    id = p.dataset.id;
    afficher();
    if (joue) jouer(); else dessiner(id);
  }));
  dessiner(id);
  new ResizeObserver(() => dessiner(affiche)).observe(piste);
  afficher();
})();
