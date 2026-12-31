const app = document.getElementById('app');
const sauver = () => localStorage.setItem('fr', JSON.stringify(etat));
const etat = JSON.parse(localStorage.getItem('fr') || '{"fait":{},"scores":[],"sombre":false}');

function appliquerMode() {
  document.body.classList.toggle('dark', etat.sombre);
  document.getElementById('mode').textContent = etat.sombre ? '☀️' : '🌙';
}
document.getElementById('mode').onclick = () => { etat.sombre = !etat.sombre; sauver(); appliquerMode(); };

const fait = (c, e) => !!etat.fait[c + '-' + e];
const chapitreFini = c => CHAPITRES[c].etapes.every((_, e) => fait(c, e));
const debloque = c => c === 0 || chapitreFini(c - 1);
const total = () => CHAPITRES.reduce((n, c) => n + c.etapes.length, 0);
const valides = () => Object.keys(etat.fait).length;

function accueil() {
  const p = Math.round(100 * valides() / total());
  app.innerHTML = '<div class="bar"><i style="width:' + p + '%"></i></div>' +
    CHAPITRES.map((c, i) => '<div class="card"><span class="ico">' + c.icone + '</span><strong>' + c.nom +
      (chapitreFini(i) ? ' ✅' : '') + '</strong><button class="round" ' + (debloque(i) ? '' : 'disabled') +
      ' onclick="location.hash=\'#/c/' + i + '\'">' + (debloque(i) ? '▶' : '🔒') + '</button></div>').join('') +
    '<div class="row"><button class="pill" onclick="location.hash=\'#/parcours\'">📈 Mon parcours</button></div>';
}

function chapitre(c) {
  const ch = CHAPITRES[c];
  app.innerHTML = '<button class="round" onclick="location.hash=\'#/\'">◀</button>' +
    ch.etapes.map((e, i) => '<div class="card"><span class="ico">' + e.icone + '</span><strong>' + e.nom +
      (fait(c, i) ? ' ✅' : '') + '</strong><button class="round" onclick="location.hash=\'#/e/' + c + '/' + i + '\'">▶</button></div>').join('');
}

let synth = window.speechSynthesis;
function lire(texte, vitesse) {
  synth.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = 'fr-FR'; u.rate = vitesse;
  synth.speak(u);
}

let rec, morceaux = [], audioUrl = null;
async function enregistrer(btn) {
  if (rec && rec.state === 'recording') { rec.stop(); return; }
  try {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    rec = new MediaRecorder(flux); morceaux = [];
    rec.ondataavailable = ev => morceaux.push(ev.data);
    rec.onstop = () => { audioUrl = URL.createObjectURL(new Blob(morceaux)); btn.classList.remove('rec'); flux.getTracks().forEach(t => t.stop()); };
    rec.start(); btn.classList.add('rec');
  } catch (err) { alert('Micro non autorisé'); }
}

function etape(c, e, k = 0) {
  const et = CHAPITRES[c].etapes[e], n = et.items.length;
  app.innerHTML = '<button class="round" onclick="location.hash=\'#/c/' + c + '\'">◀</button>' +
    '<div class="bar"><i style="width:' + Math.round(100 * (k + 1) / n) + '%"></i></div>' +
    '<div class="card big" id="txt">' + et.items[k] + '</div>' +
    '<div class="row"><button class="round" id="b1">🔊</button><button class="round" id="b2">🐢</button><button class="round" id="b3">🐇</button>' +
    '<button class="round" id="b4">🎙️</button><button class="round" id="b5">▶</button></div>' +
    '<div class="row"><button class="round" id="pr" ' + (k ? '' : 'disabled') + '>⬅</button><span>' + (k + 1) + '/' + n + '</span>' +
    '<button class="round" id="su" ' + (k < n - 1 ? '' : 'disabled') + '>➡</button></div>' +
    '<div class="row"><button class="pill" id="ok">' + (fait(c, e) ? '✅ Validé' : '✔ J’ai terminé') + '</button></div>';
  const t = et.items[k];
  b1.onclick = () => lire(t, 1); b2.onclick = () => lire(t, 0.6); b3.onclick = () => lire(t, 1.3);
  b4.onclick = () => enregistrer(b4); b5.onclick = () => { if (audioUrl) new Audio(audioUrl).play(); };
  pr.onclick = () => etape(c, e, k - 1); su.onclick = () => etape(c, e, k + 1);
  ok.onclick = () => { etat.fait[c + '-' + e] = true; etat.scores.push(Math.round(100 * valides() / total())); sauver(); location.hash = '#/c/' + c; };
}

function parcours() {
  const p = Math.round(100 * valides() / total());
  app.innerHTML = '<button class="round" onclick="location.hash=\'#/\'">◀</button><h2 style="text-align:center">' + p + '%</h2>' +
    '<canvas id="cv" width="600" height="200"></canvas>' +
    CHAPITRES.map((ch, i) => '<div class="card"><span class="ico">' + ch.icone + '</span><strong>' + ch.nom + '</strong><span>' +
      ch.etapes.filter((_, j) => fait(i, j)).length + '/' + ch.etapes.length + '</span></div>').join('');
  const g = document.getElementById('cv').getContext('2d'), s = etat.scores;
  g.strokeStyle = '#1877f2'; g.lineWidth = 3; g.beginPath();
  s.forEach((v, i) => { const x = s.length > 1 ? 20 + i * 560 / (s.length - 1) : 300, y = 180 - v * 1.6; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.stroke();
}

function route() {
  const h = location.hash.split('/');
  if (h[1] === 'c') chapitre(+h[2]);
  else if (h[1] === 'e') etape(+h[2], +h[3]);
  else if (h[1] === 'parcours') parcours();
  else accueil();
}
window.onhashchange = route;
appliquerMode(); route();

// Notes au survol des boutons
const NOTES = { b1:'Écouter (vitesse normale)', b2:'Écouter (vitesse lente)',
  b3:'Écouter (vitesse rapide)', b4:'Enregistrer / arrêter', b5:'Réécouter ma voix',
  pr:'Précédent', su:'Suivant', ok:'Valider l’étape', mode:'Mode clair / sombre' };
const SIGNES = { '◀':'Retour', '▶':'Ouvrir', '🔒':'Terminez le chapitre précédent' };

function ajouterNotes() {
  document.querySelectorAll('button').forEach(b => {
    const note = NOTES[b.id] || SIGNES[b.textContent];
    if (note) { b.title = note; b.setAttribute('aria-label', note); }
  });
}
new MutationObserver(ajouterNotes).observe(app, { childList: true });
ajouterNotes();

// Guide d'utilisation
const guide = document.createElement('div');
guide.className = 'card';
guide.style.cssText = 'display:block;max-width:616px;margin:12px auto';
guide.innerHTML = '<b>Comment ça marche ?</b>' +
  '<p>1. Choisissez un chapitre, puis une étape.</p>' +
  '<p>2. Écoutez : 🔊 normal, 🐢 lent, 🐇 rapide.</p>' +
  '<p>3. 🎙️ Enregistrez-vous (touchez encore pour arrêter), puis ▶ réécoutez.</p>' +
  '<p>4. Touchez « J’ai terminé ». Toutes les étapes validées ouvrent le chapitre suivant.</p>';
app.before(guide);
guide.hidden = !!localStorage.getItem('guideVu');
localStorage.setItem('guideVu', '1');

const aide = document.createElement('button');
aide.className = 'round';
aide.textContent = '❓';
aide.title = 'Guide';
aide.onclick = () => { guide.hidden = !guide.hidden; };
document.getElementById('mode').before(aide);


// Correction audio
let phrase, delai, lecteur = new Audio();

function lire(texte, vitesse) {
  clearTimeout(delai);
  lecteur.pause();
  synth.cancel();
  delai = setTimeout(() => {
    phrase = new SpeechSynthesisUtterance(texte);
    phrase.lang = 'fr-FR';
    phrase.rate = vitesse;
    synth.resume();
    synth.speak(phrase);
  }, 150);
}

document.addEventListener('click', ev => {
  if (ev.target.id === 'b4') { lecteur.pause(); synth.cancel(); }
  if (ev.target.id === 'b5' && audioUrl) {
    ev.stopPropagation();
    synth.cancel();
    lecteur.src = audioUrl;
    lecteur.play().catch(e => alert('Lecture impossible : ' + e.name));
  }
}, true);

