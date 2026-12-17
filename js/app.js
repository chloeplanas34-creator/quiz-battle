// Quiz Battle — logique de jeu (GitHub Pages + Firebase Realtime Database)
import { firebaseConfig, CONFIG_READY } from "./firebase-config.js";
import { CATEGORIES, buildQuiz, normalize } from "./questions.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getDatabase, ref, set, get, update, onValue, remove, onDisconnect, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

/* ---------- état global ---------- */
const S = {
  me: { id: null, name: "", emoji: "🦊" },
  db: null,
  serverOffset: 0,
  // partie courante
  code: null, isHost: false, questions: [], qCount: 0,
  meta: null, players: {},
  unsub: [],            // fonctions de désabonnement
  renderKey: "",        // clé anti re-render inutile
  answeredThisQ: false,
  myScore: 0, myStreak: 0,
  hostTimer: null,
  browseUnsub: null,
};

const EMOJIS = ["🦊","🐼","🐸","🐵","🦁","🐯","🐨","🐷","🐙","🦄","🐧","🦉","🐢","🐝","🦋","🐬",
  "🐳","🦖","🐲","🤖","👽","👾","🎃","😎","🤩","🥳","😺","🤠","🧙","🧛","🧟","🦸","🦹","🧚","🍕","🌮",
  "🍩","🚀","⚡","🔥","⭐","🌈","💎","🎸","⚽","🎯","🎩","👑"];

const QUESTION_TIME = { qcm:18, image:18, truefalse:15, type:22, order:26 };
function qDuration(q){ return QUESTION_TIME[q.type] || 18; }

/* ---------- helpers DOM ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
function show(screen){
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $("screen-" + screen).classList.add("active");
  window.scrollTo(0,0);
}
let toastT;
function toast(msg){
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove("show"), 2200);
}
function now(){ return Date.now() + S.serverOffset; }
function gref(path){ return ref(S.db, "games/" + S.code + (path ? "/" + path : "")); }

/* ====================================================================== */
/*  INIT                                                                   */
/* ====================================================================== */
function initProfile(){
  try {
    S.me.name = localStorage.getItem("qb_name") || "";
    S.me.emoji = localStorage.getItem("qb_emoji") || "🦊";
  } catch(e){}
  $("pseudo").value = S.me.name;
  $("me-avatar").textContent = S.me.emoji;
  // grille emoji
  const grid = $("emoji-grid");
  grid.innerHTML = "";
  EMOJIS.forEach(em => {
    const b = document.createElement("button");
    b.textContent = em;
    if (em === S.me.emoji) b.classList.add("sel");
    b.onclick = () => {
      S.me.emoji = em;
      $("me-avatar").textContent = em;
      grid.querySelectorAll("button").forEach(x => x.classList.remove("sel"));
      b.classList.add("sel");
      try { localStorage.setItem("qb_emoji", em); } catch(e){}
    };
    grid.appendChild(b);
  });
  $("pseudo").addEventListener("input", e => {
    S.me.name = e.target.value;
    try { localStorage.setItem("qb_name", S.me.name); } catch(e){}
  });
}

function initTopics(){
  const grid = $("topic-grid");
  grid.innerHTML = "";
  // Mélangé en haut
  const mix = document.createElement("button");
  mix.className = "topic mix";
  mix.innerHTML = `<span class="t-emoji">🎲</span><span class="t-name">Mélangé — tous les thèmes</span>`;
  mix.dataset.topic = "mix"; mix.dataset.name = "Mélangé"; mix.dataset.emoji = "🎲";
  grid.appendChild(mix);
  CATEGORIES.forEach(c => {
    const b = document.createElement("button");
    b.className = "topic";
    b.style.background = `linear-gradient(135deg, ${c.color}, ${c.color}cc)`;
    b.innerHTML = `<span class="t-emoji">${c.emoji}</span><span class="t-name">${esc(c.name)}</span>`;
    b.dataset.topic = c.id; b.dataset.name = c.name; b.dataset.emoji = c.emoji;
    grid.appendChild(b);
  });
  let selected = null;
  grid.querySelectorAll(".topic").forEach(b => {
    b.onclick = () => {
      grid.querySelectorAll(".topic").forEach(x => x.classList.remove("sel"));
      b.classList.add("sel");
      selected = { topic: b.dataset.topic, name: b.dataset.name, emoji: b.dataset.emoji };
      $("create-go").disabled = false;
      $("create-go").dataset.topic = selected.topic;
      $("create-go").dataset.name = selected.name;
      $("create-go").dataset.emoji = selected.emoji;
    };
  });
}

async function initFirebase(){
  if (!CONFIG_READY){
    $("config-banner").style.display = "block";
    return;
  }
  try {
    const app = initializeApp(firebaseConfig);
    S.db = getDatabase(app);
    const auth = getAuth(app);
    onValue(ref(S.db, ".info/serverTimeOffset"), snap => { S.serverOffset = snap.val() || 0; });
    await signInAnonymously(auth);
    await new Promise(res => onAuthStateChanged(auth, u => { if (u){ S.me.id = u.uid; res(); } }));
  } catch(e){
    console.error(e);
    $("config-banner").style.display = "block";
    $("config-banner").innerHTML = "⚠️ Connexion à Firebase impossible. Vérifie la config dans <code>js/firebase-config.js</code> et que l'Authentification anonyme + la Realtime Database sont activées.";
  }
}

function requireProfile(){
  const name = ($("pseudo").value || "").trim();
  if (!name){ toast("Choisis d'abord un pseudo 🙂"); $("pseudo").focus(); return false; }
  if (!S.me.id){ toast("Connexion en cours… réessaie dans 2 s"); return false; }
  S.me.name = name.slice(0,16);
  try { localStorage.setItem("qb_name", S.me.name); } catch(e){}
  return true;
}

/* ====================================================================== */
/*  CRÉATION DE PARTIE                                                      */
/* ====================================================================== */
function randomCode(){
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans I,L,O,0,1
  let c = "";
  for (let i=0;i<4;i++) c += A[Math.floor(Math.random()*A.length)];
  return c;
}

async function createGame(topic, topicName, catEmoji){
  const n = parseInt($("qcount").value, 10);
  const count = Math.max(5, Math.min(30, isNaN(n) ? 30 : n));
  const questions = buildQuiz(topic, count);
  if (!questions.length){ toast("Aucune question disponible 😅"); return; }

  // code unique
  let code = randomCode(), tries = 0;
  while (tries < 6){
    const snap = await get(ref(S.db, "games/" + code + "/meta"));
    if (!snap.exists()) break;
    code = randomCode(); tries++;
  }

  const meta = {
    code, title: topicName, topicName, catEmoji,
    hostId: S.me.id, hostName: S.me.name,
    status: "lobby", current: -1, phase: "question", qStartAt: 0,
    qCount: questions.length, createdAt: serverTimestamp(),
  };
  await set(ref(S.db, "games/" + code), {
    meta, questions,
    players: { [S.me.id]: newPlayer() },
  });
  // index "parties ouvertes"
  await set(ref(S.db, "lobbies/" + code), {
    code, title: topicName, catEmoji,
    hostName: S.me.name, hostEmoji: S.me.emoji,
    count: 1, status: "lobby", createdAt: serverTimestamp(),
  });

  S.isHost = true;
  enterGame(code);
}

function newPlayer(){
  return { name: S.me.name, emoji: S.me.emoji, score: 0, streak: 0,
           answered: false, lastPts: 0, lastCorrect: null, joinedAt: serverTimestamp() };
}

/* ====================================================================== */
/*  REJOINDRE                                                              */
/* ====================================================================== */
async function joinGame(code){
  code = (code || "").toUpperCase().trim();
  if (code.length !== 4){ toast("Code invalide"); return; }
  const snap = await get(ref(S.db, "games/" + code + "/meta"));
  if (!snap.exists()){ toast("Partie introuvable 🤔"); return; }
  const meta = snap.val();
  if (meta.status !== "lobby"){ toast("Cette partie a déjà commencé ⏱️"); return; }

  await set(ref(S.db, "games/" + code + "/players/" + S.me.id), newPlayer());
  S.isHost = (meta.hostId === S.me.id);
  enterGame(code);
}

/* ---------- navigateur de parties ouvertes ---------- */
function startBrowse(){
  stopBrowse();
  const list = $("games-list");
  list.innerHTML = `<div class="empty-note"><div class="spin"></div>Recherche des parties…</div>`;
  S.browseUnsub = onValue(ref(S.db, "lobbies"), snap => {
    const data = snap.val() || {};
    const items = Object.values(data)
      .filter(g => g && g.status === "lobby")
      .sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
    if (!items.length){
      list.innerHTML = `<div class="empty-note">Aucune partie ouverte pour l'instant.<br>Crée la tienne et invite tes amis ! 🎉</div>`;
      return;
    }
    list.innerHTML = "";
    items.forEach(g => {
      const el = document.createElement("div");
      el.className = "game-item";
      el.innerHTML =
        `<span class="gi-emoji">${esc(g.catEmoji||"🎯")}</span>
         <div class="gi-main">
           <div class="gi-title">${esc(g.title||"Partie")}</div>
           <div class="gi-sub">par ${esc(g.hostEmoji||"")} ${esc(g.hostName||"?")} · ${g.count||1} joueur·s</div>
         </div>
         <span class="gi-code">${esc(g.code)}</span>`;
      el.onclick = () => joinGame(g.code);
      list.appendChild(el);
    });
  });
}
function stopBrowse(){ if (S.browseUnsub){ S.browseUnsub(); S.browseUnsub = null; } }

/* ====================================================================== */
/*  ENTRER DANS UNE PARTIE : écoute meta + players                         */
/* ====================================================================== */
async function enterGame(code){
  detachGame();
  S.code = code;
  S.answeredThisQ = false; S.renderKey = "";
  S.myScore = 0; S.myStreak = 0;

  // charge les questions une fois
  const qSnap = await get(gref("questions"));
  S.questions = qSnap.val() || [];
  S.qCount = S.questions.length;

  // on se retire proprement si on ferme l'onglet (sauf l'hôte : sa partie le suit)
  try { onDisconnect(gref("players/" + S.me.id + "/connected")).set(false); } catch(e){}

  S.unsub.push(onValue(gref("meta"), snap => onMeta(snap.val())));
  S.unsub.push(onValue(gref("players"), snap => onPlayers(snap.val() || {})));
}

function detachGame(){
  S.unsub.forEach(u => { try{ u(); }catch(e){} });
  S.unsub = [];
  if (S.hostTimer){ clearTimeout(S.hostTimer); S.hostTimer = null; }
  stopTimerAnim();
}

function onMeta(meta){
  if (!meta){ // partie supprimée
    if (S.code){ toast("La partie a été fermée"); leaveToHome(false); }
    return;
  }
  S.meta = meta;
  const key = meta.status + "|" + meta.current + "|" + meta.phase;

  if (meta.status === "lobby"){
    if (S.renderKey !== key){ S.renderKey = key; renderLobby(); }
  } else if (meta.status === "playing"){
    if (S.renderKey !== key){
      S.renderKey = key;
      if (meta.phase === "question") renderQuestion();
      else if (meta.phase === "reveal") renderReveal();
    }
    // Hôte : (ré)arme la fin de temps
    if (S.isHost && meta.phase === "question") armHostTimer();
  } else if (meta.status === "ended"){
    if (S.renderKey !== key){ S.renderKey = key; renderEnd(); }
  }
}

function onPlayers(players){
  S.players = players;
  const me = players[S.me.id];
  if (me){ S.myScore = me.score || 0; S.myStreak = me.streak || 0; }

  if (!S.meta) return;
  if (S.meta.status === "lobby"){
    renderLobbyPlayers();
    // l'hôte tient à jour le compteur de la liste publique
    if (S.isHost){
      update(ref(S.db, "lobbies/" + S.code), { count: Object.keys(players).length }).catch(()=>{});
    }
  } else if (S.meta.status === "playing" && S.meta.phase === "question"){
    updateAnsweredCount();
    // l'hôte avance dès que tout le monde a répondu
    if (S.isHost && allAnswered()) toReveal();
  } else if (S.meta.status === "playing" && S.meta.phase === "reveal"){
    renderLeaderboard($("lb-list"));
  } else if (S.meta.status === "ended"){
    renderEnd();
  }
}

/* ====================================================================== */
/*  SALON D'ATTENTE                                                         */
/* ====================================================================== */
function renderLobby(){
  show("lobby");
  $("lobby-code").textContent = S.code;
  $("lobby-title").textContent = (S.meta.catEmoji||"🎯") + " " + (S.meta.title||"Partie");
  $("lobby-host-ctrls").style.display = S.isHost ? "block" : "none";
  $("lobby-wait").style.display = S.isHost ? "none" : "block";
  renderLobbyPlayers();
}
function renderLobbyPlayers(){
  const wrap = $("lobby-players");
  const entries = Object.entries(S.players);
  $("lobby-count").textContent = entries.length;
  wrap.innerHTML = "";
  entries.forEach(([id,p]) => {
    const el = document.createElement("div");
    el.className = "player-chip" + (id === S.meta.hostId ? " host" : "");
    el.innerHTML = `<div class="pc-emoji">${esc(p.emoji||"🙂")}</div>
                    <div class="pc-name">${esc(p.name||"?")}${id===S.me.id?" (toi)":""}</div>`;
    wrap.appendChild(el);
  });
}

async function startGame(){
  if (!S.isHost) return;
  const resets = {};
  Object.keys(S.players).forEach(id => {
    resets["players/" + id + "/answered"] = false;
    resets["players/" + id + "/lastPts"] = 0;
    resets["players/" + id + "/lastCorrect"] = null;
  });
  await update(gref(), Object.assign({
    "meta/status": "playing",
    "meta/current": 0,
    "meta/phase": "question",
    "meta/qStartAt": serverTimestamp(),
  }, resets));
  remove(ref(S.db, "lobbies/" + S.code)).catch(()=>{}); // retire de la liste publique
}

/* ====================================================================== */
/*  JEU : affichage d'une question                                         */
/* ====================================================================== */
function renderQuestion(){
  show("game");
  S.answeredThisQ = false;
  const i = S.meta.current;
  const q = S.questions[i];
  if (!q) return;
  $("q-now").textContent = i + 1;
  $("q-total").textContent = S.qCount;
  const catName = (CATEGORIES.find(c => c.id === q.cat) || {}).name || "Quiz";
  $("q-cat").textContent = catName;
  $("q-type-pill").textContent = typeLabel(q.type);
  $("q-text").textContent = q.q;
  const vis = $("q-visual");
  if (q.type === "image" && q.visual){ vis.style.display = "block"; vis.textContent = q.visual; }
  else vis.style.display = "none";

  $("game-status").innerHTML = "";
  buildAnswerUI(q);
  startTimerAnim(q);
}
function typeLabel(t){
  return { qcm:"QCM", image:"Image à deviner", truefalse:"Vrai ou Faux", type:"Réponse à taper", order:"Dans l'ordre" }[t] || "Quiz";
}

/* ---- timer ---- */
let timerRAF = null;
function startTimerAnim(q){
  stopTimerAnim();
  const bar = $("timer-bar");
  const dur = qDuration(q) * 1000;
  const start = S.meta.qStartAt || now();
  const tick = () => {
    const elapsed = now() - start;
    const frac = Math.max(0, 1 - elapsed / dur);
    bar.style.width = (frac * 100) + "%";
    bar.classList.toggle("low", frac < 0.3);
    if (frac <= 0){ stopTimerAnim(); if (!S.answeredThisQ) lockNoAnswer(q); return; }
    timerRAF = requestAnimationFrame(tick);
  };
  tick();
}
function stopTimerAnim(){ if (timerRAF){ cancelAnimationFrame(timerRAF); timerRAF = null; } }

/* ---- construction des réponses selon le type ---- */
function buildAnswerUI(q){
  const zone = $("answer-zone");
  zone.innerHTML = "";
  const shapes = ["🔺","🔷","⭐","⬛"];

  if (q.type === "qcm" || q.type === "image"){
    const box = document.createElement("div");
    box.className = "answers cols2";
    q.choices.forEach((ch, idx) => {
      const b = document.createElement("button");
      b.className = "ans c" + idx;
      b.innerHTML = `<span class="shape">${shapes[idx]}</span><span>${esc(ch)}</span>`;
      b.onclick = () => submitAnswer(q, idx, b);
      box.appendChild(b);
    });
    zone.appendChild(box);

  } else if (q.type === "truefalse"){
    const box = document.createElement("div");
    box.className = "answers cols2";
    [["Vrai", true, "tf-true"], ["Faux", false, "tf-false"]].forEach(([lbl,val,cls]) => {
      const b = document.createElement("button");
      b.className = "ans " + cls;
      b.innerHTML = `<span class="shape">${val?"✅":"❌"}</span><span>${lbl}</span>`;
      b.onclick = () => submitAnswer(q, val, b);
      box.appendChild(b);
    });
    zone.appendChild(box);

  } else if (q.type === "type"){
    const wrap = document.createElement("div");
    wrap.className = "type-wrap";
    wrap.innerHTML = `<input type="text" id="type-input" placeholder="Ta réponse…" autocomplete="off">
                      <button class="btn pink" id="type-go" style="width:auto;padding:14px 20px">Valider</button>`;
    zone.appendChild(wrap);
    const go = () => { const v = $("type-input").value.trim(); if (v) submitAnswer(q, v, null); };
    $("type-go").onclick = go;
    $("type-input").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    setTimeout(()=>{ try{$("type-input").focus();}catch(e){} }, 100);

  } else if (q.type === "order"){
    buildOrderUI(q, zone);
  }
}

function buildOrderUI(q, zone){
  const seq = [];               // indices choisis (dans q.items)
  const pool = q.items.map((_,i)=>i);
  const help = document.createElement("div");
  help.className = "order-help";
  help.textContent = "Touche les éléments dans le bon ordre.";
  zone.appendChild(help);

  const seqLabel = document.createElement("div");
  seqLabel.className = "order-seq-label"; seqLabel.textContent = "Ton classement :";
  const seqBox = document.createElement("div"); seqBox.className = "order-seq";
  const poolLabel = document.createElement("div");
  poolLabel.className = "order-seq-label"; poolLabel.textContent = "À placer :";
  const poolBox = document.createElement("div"); poolBox.className = "order-pool";
  const validate = document.createElement("button");
  validate.className = "btn pink"; validate.textContent = "Valider l'ordre"; validate.disabled = true;

  function redraw(){
    seqBox.innerHTML = ""; poolBox.innerHTML = "";
    seq.forEach((it, pos) => {
      const el = document.createElement("div");
      el.className = "order-item";
      el.innerHTML = `<span class="num">${pos+1}</span><span>${esc(q.items[it])}</span><span style="margin-left:auto;color:#aaa">✕</span>`;
      el.onclick = () => { seq.splice(pos,1); pool.push(it); refresh(); };
      seqBox.appendChild(el);
    });
    pool.forEach(it => {
      const el = document.createElement("div");
      el.className = "order-item pooled";
      el.innerHTML = `<span class="num">+</span><span>${esc(q.items[it])}</span>`;
      el.onclick = () => { pool.splice(pool.indexOf(it),1); seq.push(it); refresh(); };
      poolBox.appendChild(el);
    });
    validate.disabled = seq.length !== q.items.length;
  }
  function refresh(){ redraw(); }
  validate.onclick = () => submitAnswer(q, seq.map(it => q.items[it]), null);

  zone.appendChild(seqLabel); zone.appendChild(seqBox);
  zone.appendChild(poolLabel); zone.appendChild(poolBox);
  zone.appendChild(validate);
  redraw();
}

/* ====================================================================== */
/*  SOUMETTRE UNE RÉPONSE + SCORING                                        */
/* ====================================================================== */
function isCorrect(q, pick){
  if (q.type === "qcm" || q.type === "image") return pick === q.answer;
  if (q.type === "truefalse") return pick === q.answer;
  if (q.type === "type") return q.accept.includes(normalize(pick));
  if (q.type === "order") return Array.isArray(pick) && pick.join("|") === q.correct.join("|");
  return false;
}

async function submitAnswer(q, pick, btnEl){
  if (S.answeredThisQ) return;
  S.answeredThisQ = true;
  stopTimerAnim();

  const correct = isCorrect(q, pick);
  const dur = qDuration(q) * 1000;
  const elapsed = Math.max(0, now() - (S.meta.qStartAt || now()));
  const frac = Math.max(0, 1 - elapsed / dur);

  let pts = 0, speed = 0, streakBonus = 0, newStreak = 0;
  if (correct){
    speed = Math.round(10 * frac);          // + jusqu'à 10 selon la vitesse
    newStreak = (S.myStreak || 0) + 1;
    streakBonus = Math.min(newStreak - 1, 5) * 2;  // + jusqu'à 10 pour une série
    pts = 10 + speed + streakBonus;
  } else {
    newStreak = 0;
  }

  // verrouille l'UI
  lockAnswerUI(q, pick, correct, btnEl);
  showMyPending(correct, pts, speed, streakBonus, newStreak);

  // écrit mon résultat
  const i = S.meta.current;
  await Promise.all([
    set(gref("answers/" + i + "/" + S.me.id), { pick: serialize(pick), correct, pts, at: serverTimestamp() }),
    update(gref("players/" + S.me.id), {
      score: (S.myScore || 0) + pts,
      streak: newStreak, answered: true, lastPts: pts, lastCorrect: correct,
    }),
  ]).catch(e => console.error(e));
}
function serialize(pick){ return Array.isArray(pick) ? pick.join(" > ") : String(pick); }

function lockAnswerUI(q, pick, correct){
  const zone = $("answer-zone");
  zone.querySelectorAll("button, .order-item").forEach(el => { el.onclick = null; el.style.pointerEvents = "none"; });
  // surligne bonne/mauvaise pour QCM/image/VF
  if (q.type === "qcm" || q.type === "image"){
    const btns = zone.querySelectorAll(".ans");
    btns.forEach((b, idx) => {
      if (idx === q.answer) b.classList.add("correct");
      else b.classList.add("dim");
      if (idx === pick && !correct) b.classList.add("wrong");
    });
  } else if (q.type === "truefalse"){
    const btns = zone.querySelectorAll(".ans");
    const correctIdx = q.answer ? 0 : 1; // Vrai=0, Faux=1
    btns.forEach((b, idx) => {
      if (idx === correctIdx) b.classList.add("correct");
      else b.classList.add("dim");
    });
    if ((pick === true && !q.answer) || (pick === false && q.answer)){
      btns[pick ? 0 : 1].classList.add("wrong");
    }
  }
}

function showMyPending(correct, pts, speed, streakBonus, newStreak){
  const tags = [];
  if (correct){
    if (speed >= 7) tags.push("⚡ Rapide +" + speed);
    else if (speed > 0) tags.push("⏱️ Vitesse +" + speed);
    if (streakBonus > 0) tags.push("🔥 Série x" + newStreak + " +" + streakBonus);
  }
  $("game-status").innerHTML =
    `<div class="my-result">
       <div class="pts ${correct?"":"zero"}">${correct?"+"+pts:"+0"}</div>
       <div class="lbl">${correct?"Bonne réponse !":"Raté…"} ${tags.map(t=>`<span class="bonus-tag">${esc(t)}</span>`).join("")}</div>
     </div>
     <div class="answered-count" id="answered-count"></div>
     <div class="status-sub center" style="color:#e9ddff;margin-top:6px">En attente des autres joueurs…</div>`;
  updateAnsweredCount();
}

function lockNoAnswer(q){
  if (S.answeredThisQ) return;
  S.answeredThisQ = true;
  lockAnswerUI(q, null, false);
  update(gref("players/" + S.me.id), { streak: 0, answered: true, lastPts: 0, lastCorrect: false }).catch(()=>{});
  $("game-status").innerHTML =
    `<div class="my-result"><div class="pts zero">+0</div><div class="lbl">Temps écoulé ⏰</div></div>
     <div class="answered-count" id="answered-count"></div>`;
  updateAnsweredCount();
}

function updateAnsweredCount(){
  const el = $("answered-count"); if (!el) return;
  const total = Object.keys(S.players).length;
  const done = Object.values(S.players).filter(p => p.answered).length;
  el.textContent = `${done}/${total} ont répondu`;
}
function allAnswered(){
  const ids = Object.keys(S.players);
  return ids.length > 0 && ids.every(id => S.players[id].answered);
}

/* ---- hôte : contrôle du temps ---- */
function armHostTimer(){
  if (S.hostTimer) clearTimeout(S.hostTimer);
  const q = S.questions[S.meta.current];
  if (!q) return;
  const dur = qDuration(q) * 1000;
  const start = S.meta.qStartAt || now();
  const remaining = Math.max(0, start + dur - now()) + 800; // petite marge
  S.hostTimer = setTimeout(() => { toReveal(); }, remaining);
}
async function toReveal(){
  if (!S.isHost) return;
  if (!S.meta || S.meta.status !== "playing" || S.meta.phase !== "question") return;
  if (S.hostTimer){ clearTimeout(S.hostTimer); S.hostTimer = null; }
  await update(gref(), { "meta/phase": "reveal" }).catch(()=>{});
}

/* ====================================================================== */
/*  RÉVÉLATION + CLASSEMENT                                                 */
/* ====================================================================== */
function renderReveal(){
  show("reveal");
  stopTimerAnim();
  const i = S.meta.current;
  const q = S.questions[i];
  const me = S.players[S.me.id] || {};
  const correct = me.lastCorrect === true;
  const pts = me.lastPts || 0;

  $("reveal-mine").innerHTML =
    `<div class="pts ${correct?"":"zero"}">${correct?"+"+pts:"+0"}</div>
     <div class="lbl">${correct?"✅ Bonne réponse !":"❌ "+correctText(q)}</div>`;

  const last = (i + 1 >= S.qCount);
  $("lb-title").textContent = last ? "Classement final approche…" : "Classement";
  renderLeaderboard($("lb-list"));

  $("reveal-host").style.display = S.isHost ? "block" : "none";
  $("reveal-wait").style.display = S.isHost ? "none" : "block";
  $("next-q").textContent = last ? "🏆 Voir les résultats" : "Question suivante →";
}

function correctText(q){
  if (q.type === "qcm" || q.type === "image") return "Réponse : " + q.choices[q.answer];
  if (q.type === "truefalse") return "Réponse : " + (q.answer ? "Vrai" : "Faux");
  if (q.type === "type") return "Réponse : " + capitalize(q.accept[0]);
  if (q.type === "order") return "Ordre : " + q.correct.join(" > ");
  return "";
}
function capitalize(s){ return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

function sortedPlayers(){
  return Object.entries(S.players)
    .map(([id,p]) => ({ id, ...p }))
    .sort((a,b) => (b.score||0) - (a.score||0) || (a.name||"").localeCompare(b.name||""));
}
function renderLeaderboard(container){
  const rows = sortedPlayers();
  container.innerHTML = "";
  rows.forEach((p, idx) => {
    const el = document.createElement("div");
    el.className = "lb-row" + (p.id === S.me.id ? " me" : "") + (idx === 0 ? " gold" : "");
    const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : (idx+1);
    const delta = p.lastPts ? `<span style="color:#16a34a;font-size:13px;margin-left:6px">+${p.lastPts}</span>` : "";
    el.innerHTML =
      `<span class="rank">${medal}</span>
       <span class="lb-emoji">${esc(p.emoji||"🙂")}</span>
       <span class="lb-name">${esc(p.name||"?")}${p.id===S.me.id?" (toi)":""}</span>
       <span class="lb-score">${p.score||0}${delta}</span>`;
    container.appendChild(el);
  });
}

async function nextQuestion(){
  if (!S.isHost) return;
  const i = S.meta.current;
  if (i + 1 >= S.qCount){
    await update(gref(), { "meta/status": "ended" }).catch(()=>{});
    return;
  }
  const resets = {};
  Object.keys(S.players).forEach(id => {
    resets["players/" + id + "/answered"] = false;
    resets["players/" + id + "/lastPts"] = 0;
    resets["players/" + id + "/lastCorrect"] = null;
  });
  await update(gref(), Object.assign({
    "meta/current": i + 1,
    "meta/phase": "question",
    "meta/qStartAt": serverTimestamp(),
  }, resets)).catch(e=>console.error(e));
}

/* ====================================================================== */
/*  FIN / PODIUM                                                            */
/* ====================================================================== */
function renderEnd(){
  show("end");
  const rows = sortedPlayers();
  // podium (2-1-3)
  const pod = $("podium"); pod.innerHTML = "";
  const order = [1,0,2];
  order.forEach(rank => {
    const p = rows[rank]; if (!p) return;
    const el = document.createElement("div");
    el.className = "pod p" + (rank+1);
    el.innerHTML =
      `<div class="pod-emoji">${esc(p.emoji||"🙂")}</div>
       <div class="pod-name">${esc(p.name||"?")}</div>
       <div class="pod-score">${p.score||0} pts</div>
       <div class="bar">${rank===0?"🥇":rank===1?"🥈":"🥉"}</div>`;
    pod.appendChild(el);
  });
  renderLeaderboard($("final-list"));
  $("end-replay").style.display = S.isHost ? "inline-flex" : "none";
}

/* ====================================================================== */
/*  QUITTER / NETTOYAGE                                                     */
/* ====================================================================== */
async function leaveGame(){
  const code = S.code, isHost = S.isHost;
  detachGame();
  try {
    if (isHost && S.meta && S.meta.status === "lobby"){
      await remove(ref(S.db, "games/" + code));
      await remove(ref(S.db, "lobbies/" + code));
    } else if (code && S.me.id){
      await remove(ref(S.db, "games/" + code + "/players/" + S.me.id));
    }
  } catch(e){}
  leaveToHome(false);
}
function leaveToHome(){
  detachGame();
  S.code = null; S.meta = null; S.players = {}; S.isHost = false; S.renderKey = "";
  show("home");
}

/* ====================================================================== */
/*  CÂBLAGE DES BOUTONS                                                     */
/* ====================================================================== */
function wire(){
  $("btn-create").onclick = () => { if (requireProfile()){ initTopics(); show("create"); } };
  $("btn-join").onclick   = () => { if (requireProfile()){ show("browse"); startBrowse(); } };

  $("create-back").onclick = () => show("home");
  $("create-go").onclick = (e) => {
    const b = e.currentTarget;
    createGame(b.dataset.topic, b.dataset.name, b.dataset.emoji);
  };

  $("browse-back").onclick = () => { stopBrowse(); show("home"); };
  $("join-code-go").onclick = () => joinGame($("join-code").value);
  $("join-code").addEventListener("keydown", e => { if (e.key === "Enter") joinGame($("join-code").value); });

  $("copy-code").onclick = async () => {
    try { await navigator.clipboard.writeText(S.code); toast("Code copié ! 📋"); }
    catch(e){ toast("Code : " + S.code); }
  };
  $("start-game").onclick = startGame;
  $("lobby-leave").onclick = leaveGame;

  $("next-q").onclick = nextQuestion;

  $("end-home").onclick = leaveGame;
  $("end-replay").onclick = () => { leaveGame(); setTimeout(()=>{ initTopics(); show("create"); }, 50); };

  window.addEventListener("beforeunload", () => {
    if (S.code && S.me.id && !(S.isHost)) {
      try { remove(ref(S.db, "games/" + S.code + "/players/" + S.me.id)); } catch(e){}
    }
  });
}

/* ---------- démarrage ---------- */
(async function main(){
  initProfile();
  wire();
  $("global-foot").textContent = "Quiz Battle · amuse-toi bien 🎉";
  await initFirebase();
})();
