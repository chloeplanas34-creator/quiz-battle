// Quiz Battle — logique de jeu (GitHub Pages + ntfy.sh, sans compte)
// L'HÔTE fait autorité : il tient le score, valide les réponses, diffuse l'état.
// Les JOUEURS envoient leurs réponses et affichent ce que l'hôte diffuse.
import { INDEX_TOPIC, gameTopic, NTFY_BASE } from "./config.js";
import { publish, subscribe } from "./net.js";
import { CATEGORIES, buildQuiz, normalize } from "./questions.js";

/* ====================== état ====================== */
const S = {
  me: { pid: null, name: "", emoji: "🦊" },
  isHost: false,
  code: null, topic: null,
  unsub: null, idxUnsub: null, idxTimer: null, hb: null,
  seen: new Set(),            // ids ntfy déjà traités (anti-doublon)
  // vue courante (hôte ET joueur)
  phase: "idle",             // idle|lobby|question|reveal|end
  curI: -1, curQ: null, total: 0, qCount: 0,
  answeredThisQ: false, myPick: null, qStartLocal: 0,
  answeredPids: new Set(),
  board: [], lobbyData: null,
  // hôte seulement
  host: { questions: [], roster: {}, answers: {}, revealTimer: null },
  // navigateur de parties
  openGames: {},
};

const EMOJIS = ["🦊","🐼","🐸","🐵","🦁","🐯","🐨","🐷","🐙","🦄","🐧","🦉","🐢","🐝","🦋","🐬",
  "🐳","🦖","🐲","🤖","👽","👾","🎃","😎","🤩","🥳","😺","🤠","🧙","🧛","🧟","🦸","🦹","🧚","🍕","🌮",
  "🍩","🚀","⚡","🔥","⭐","🌈","💎","🎸","⚽","🎯","🎩","👑"];

const QUESTION_TIME = { qcm:18, image:18, truefalse:15, type:22, order:26 };
const qDur = (q) => QUESTION_TIME[q.type] || 18;

/* ====================== helpers ====================== */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
function beaconPublish(topic, obj){
  try { fetch(NTFY_BASE + "/" + encodeURIComponent(topic), { method:"POST", body:JSON.stringify(obj), keepalive:true }); }
  catch(e){}
}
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
function seenOnce(id){
  if (!id) return false;
  if (S.seen.has(id)) return true;
  S.seen.add(id);
  if (S.seen.size > 500){ S.seen = new Set([...S.seen].slice(-250)); }
  return false;
}

/* ====================== profil ====================== */
function initProfile(){
  try {
    S.me.name = localStorage.getItem("qb_name") || "";
    S.me.emoji = localStorage.getItem("qb_emoji") || "🦊";
  } catch(e){}
  S.me.pid = uid();
  $("pseudo").value = S.me.name;
  $("me-avatar").textContent = S.me.emoji;
  const grid = $("emoji-grid"); grid.innerHTML = "";
  EMOJIS.forEach(em => {
    const b = document.createElement("button");
    b.textContent = em;
    if (em === S.me.emoji) b.classList.add("sel");
    b.onclick = () => {
      S.me.emoji = em; $("me-avatar").textContent = em;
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
  const grid = $("topic-grid"); grid.innerHTML = "";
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
  grid.querySelectorAll(".topic").forEach(b => {
    b.onclick = () => {
      grid.querySelectorAll(".topic").forEach(x => x.classList.remove("sel"));
      b.classList.add("sel");
      const go = $("create-go");
      go.disabled = false;
      go.dataset.topic = b.dataset.topic; go.dataset.name = b.dataset.name; go.dataset.emoji = b.dataset.emoji;
    };
  });
}

function requireProfile(){
  const name = ($("pseudo").value || "").trim();
  if (!name){ toast("Choisis d'abord un pseudo 🙂"); $("pseudo").focus(); return false; }
  S.me.name = name.slice(0,16);
  try { localStorage.setItem("qb_name", S.me.name); } catch(e){}
  return true;
}

/* ====================== création de partie (HÔTE) ====================== */
function randomCode(){
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let c = ""; for (let i=0;i<4;i++) c += A[Math.floor(Math.random()*A.length)];
  return c;
}
function sanitizeQ(q){
  const o = { type:q.type, q:q.q, cat:q.cat };
  if (q.type === "qcm" || q.type === "image") o.choices = q.choices;
  if (q.type === "image") o.visual = q.visual;
  if (q.type === "order") o.items = q.items;
  return o;
}

function createGame(topic, topicName, catEmoji){
  const n = parseInt($("qcount").value, 10);
  const count = Math.max(5, Math.min(30, isNaN(n) ? 30 : n));
  const questions = buildQuiz(topic, count);
  if (!questions.length){ toast("Aucune question 😅"); return; }

  teardown();
  S.isHost = true;
  S.code = randomCode();
  S.topic = gameTopic(S.code);
  S.host.questions = questions;
  S.qCount = questions.length;
  S.host.roster = { [S.me.pid]: { name:S.me.name, emoji:S.me.emoji, score:0, streak:0 } };
  S.lobbyData = { title:topicName, catEmoji, hostPid:S.me.pid, hostName:S.me.name, hostEmoji:S.me.emoji };

  S.unsub = subscribe(S.topic, { since:"5s" }, onHostMsg);
  startHeartbeat();
  broadcastLobby();
  renderLobby();
}

function startHeartbeat(){
  stopHeartbeat();
  const beat = () => publish(INDEX_TOPIC, {
    t:"open", code:S.code, title:S.lobbyData.title, catEmoji:S.lobbyData.catEmoji,
    hostName:S.me.name, hostEmoji:S.me.emoji, count:Object.keys(S.host.roster).length,
  });
  beat();
  S.hb = setInterval(beat, 7000);
}
function stopHeartbeat(){ if (S.hb){ clearInterval(S.hb); S.hb = null; } }

function broadcastLobby(){
  const players = Object.entries(S.host.roster).map(([pid,p]) => ({ pid, name:p.name, emoji:p.emoji }));
  const msg = { t:"lobby", from:"host", pid:S.me.pid,
    title:S.lobbyData.title, catEmoji:S.lobbyData.catEmoji, hostPid:S.me.pid, players };
  publish(S.topic, msg);
  applyLobby(msg);
}

/* ---- messages reçus par l'HÔTE ---- */
function onHostMsg(obj, id){
  if (obj.from === "host") return;        // ignore ses propres diffusions
  if (seenOnce(id)) return;
  if (obj.t === "join" || obj.t === "sync"){
    if (obj.pid && obj.pid !== S.me.pid && !S.host.roster[obj.pid]){
      S.host.roster[obj.pid] = { name:(obj.name||"Joueur").slice(0,16), emoji:obj.emoji||"🙂", score:0, streak:0 };
    }
    if (S.phase === "lobby") broadcastLobby();
    else resendState();                   // resynchronise un joueur en cours de partie
  } else if (obj.t === "leave"){
    delete S.host.roster[obj.pid];
    if (S.phase === "lobby") broadcastLobby();
  } else if (obj.t === "answer"){
    if (obj.i !== S.curI) return;
    if (!S.host.answers[S.curI]) S.host.answers[S.curI] = {};
    if (!S.host.answers[S.curI][obj.pid]){
      S.host.answers[S.curI][obj.pid] = { pick:obj.pick, dt:obj.dt||0 };
      S.answeredPids.add(obj.pid);
      updateAnsweredCount();
      checkEarlyReveal();
    }
  }
}
function resendState(){
  if (S.phase === "question") rebroadcastQuestion();
  else if (S.phase === "reveal") rebroadcastReveal();
  else if (S.phase === "end") publish(S.topic, S._lastEnd);
}

/* ====================== rejoindre (JOUEUR) ====================== */
function joinGame(code){
  code = (code || "").toUpperCase().trim();
  if (code.length !== 4){ toast("Code invalide"); return; }
  teardown();
  S.isHost = false;
  S.code = code;
  S.topic = gameTopic(code);
  S.phase = "lobby";
  renderConnecting();
  S.unsub = subscribe(S.topic, { since:"20s" }, onPlayerMsg);
  const announce = () => publish(S.topic, { t:"join", pid:S.me.pid, name:S.me.name, emoji:S.me.emoji });
  announce();
  // renvoie l'annonce quelques fois au cas où l'hôte n'était pas prêt
  let tries = 0;
  const t = setInterval(() => {
    if (S.phase !== "lobby" || S.lobbyData || tries++ >= 4){ clearInterval(t); return; }
    announce();
  }, 1500);
}

/* ---- messages reçus par un JOUEUR ---- */
function onPlayerMsg(obj, id){
  if (obj.t === "answer"){        // comptage "X ont répondu"
    if (obj.i === S.curI && !S.answeredPids.has(obj.pid)){
      S.answeredPids.add(obj.pid); updateAnsweredCount();
    }
    return;
  }
  if (obj.from !== "host") return;   // ignore join/leave des autres joueurs
  if (seenOnce(id)) return;
  switch(obj.t){
    case "lobby":    applyLobby(obj); break;
    case "question": applyQuestion(obj); break;
    case "reveal":   applyReveal(obj); break;
    case "end":      applyEnd(obj); break;
    case "closed":   toast("L'hôte a fermé la partie"); goHome(); break;
  }
}

/* ====================== navigateur de parties ouvertes ====================== */
function startBrowse(){
  stopBrowse();
  S.openGames = {};
  $("games-list").innerHTML = `<div class="empty-note"><div class="spin"></div>Recherche des parties…</div>`;
  S.idxUnsub = subscribe(INDEX_TOPIC, { since:"20s" }, (obj) => {
    if (obj.t !== "open" || !obj.code) return;
    S.openGames[obj.code] = { ...obj, last: Date.now() };
    renderGames();
  });
  S.idxTimer = setInterval(() => {
    const cut = Date.now() - 16000;
    let changed = false;
    for (const c of Object.keys(S.openGames)){ if (S.openGames[c].last < cut){ delete S.openGames[c]; changed = true; } }
    if (changed) renderGames();
  }, 3000);
}
function stopBrowse(){
  if (S.idxUnsub){ S.idxUnsub(); S.idxUnsub = null; }
  if (S.idxTimer){ clearInterval(S.idxTimer); S.idxTimer = null; }
}
function renderGames(){
  const list = $("games-list");
  const items = Object.values(S.openGames).sort((a,b) => b.last - a.last);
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
    el.onclick = () => { stopBrowse(); joinGame(g.code); };
    list.appendChild(el);
  });
}

/* ====================== SALON ====================== */
function renderConnecting(){
  show("lobby");
  $("lobby-code").textContent = S.code;
  $("lobby-title").textContent = "Connexion…";
  $("lobby-players").innerHTML = `<div class="status-sub" style="color:var(--muted)"><div class="spin" style="border-top-color:var(--accent)"></div>Connexion à la partie…</div>`;
  $("lobby-host-ctrls").style.display = "none";
  $("lobby-wait").style.display = "block";
}
function applyLobby(d){
  S.phase = "lobby";
  S.lobbyData = d;
  renderLobby();
}
function renderLobby(){
  show("lobby");
  S.phase = "lobby";
  const d = S.lobbyData || {};
  $("lobby-code").textContent = S.code;
  $("lobby-title").textContent = (d.catEmoji||"🎯") + " " + (d.title||"Partie");
  $("lobby-host-ctrls").style.display = S.isHost ? "block" : "none";
  $("lobby-wait").style.display = S.isHost ? "none" : "block";
  const wrap = $("lobby-players");
  const players = S.isHost
    ? Object.entries(S.host.roster).map(([pid,p]) => ({ pid, name:p.name, emoji:p.emoji }))
    : (d.players || []);
  $("lobby-count").textContent = players.length;
  wrap.innerHTML = "";
  players.forEach(p => {
    const el = document.createElement("div");
    el.className = "player-chip" + (p.pid === (d.hostPid) ? " host" : "");
    el.innerHTML = `<div class="pc-emoji">${esc(p.emoji||"🙂")}</div>
                    <div class="pc-name">${esc(p.name||"?")}${p.pid===S.me.pid?" (toi)":""}</div>`;
    wrap.appendChild(el);
  });
}

function startGame(){
  if (!S.isHost) return;
  stopHeartbeat();                 // retire de la liste publique
  hostStartQuestion(0);
}

/* ====================== JEU : HÔTE pilote ====================== */
function hostStartQuestion(i){
  if (S.host.revealTimer){ clearTimeout(S.host.revealTimer); S.host.revealTimer = null; }
  S.curI = i;
  S.host.answers[i] = {};
  const full = S.host.questions[i];
  const dur = qDur(full);
  const msg = { t:"question", from:"host", pid:S.me.pid,
    i, total:S.qCount, count:Object.keys(S.host.roster).length, q:sanitizeQ(full), dur };
  S._lastQ = msg;
  publish(S.topic, msg);
  applyQuestion(msg);
  S.host.revealTimer = setTimeout(hostReveal, dur*1000 + 1000);
}
function rebroadcastQuestion(){ if (S._lastQ) publish(S.topic, S._lastQ); }

function checkEarlyReveal(){
  if (!S.isHost || S.phase !== "question") return;
  const ids = Object.keys(S.host.roster);
  const ans = S.host.answers[S.curI] || {};
  if (ids.length > 0 && ids.every(pid => pid in ans)) hostReveal();
}

function hostReveal(){
  if (!S.isHost || S.phase !== "question") return;
  if (S.host.revealTimer){ clearTimeout(S.host.revealTimer); S.host.revealTimer = null; }
  const i = S.curI;
  const full = S.host.questions[i];
  const durMs = qDur(full) * 1000;
  const ans = S.host.answers[i] || {};
  // scoring autoritatif
  for (const pid of Object.keys(S.host.roster)){
    const p = S.host.roster[pid];
    const a = ans[pid];
    let pts = 0, correct = false;
    if (a && isCorrect(full, a.pick)){
      correct = true;
      const speed = Math.round(10 * Math.max(0, 1 - (a.dt||0)/durMs));
      p.streak = (p.streak||0) + 1;
      const sb = Math.min(p.streak - 1, 5) * 2;
      pts = 10 + speed + sb;
      p.score = (p.score||0) + pts;
    } else {
      p.streak = 0;
    }
    p.lastPts = pts; p.lastCorrect = correct;
  }
  const board = boardFromRoster();
  const last = (i + 1 >= S.qCount);
  const msg = { t:"reveal", from:"host", pid:S.me.pid, i, correctText:correctText(full), board, last };
  S._lastReveal = msg;
  publish(S.topic, msg);
  applyReveal(msg);
}
function rebroadcastReveal(){ if (S._lastReveal) publish(S.topic, S._lastReveal); }

function boardFromRoster(){
  return Object.entries(S.host.roster)
    .map(([pid,p]) => ({ pid, name:p.name, emoji:p.emoji, score:p.score||0, lastPts:p.lastPts||0, lastCorrect:!!p.lastCorrect }))
    .sort((a,b) => b.score - a.score || a.name.localeCompare(b.name));
}

function hostNext(){
  if (!S.isHost) return;
  if (S.curI + 1 >= S.qCount){
    const msg = { t:"end", from:"host", pid:S.me.pid, board:boardFromRoster() };
    S._lastEnd = msg;
    publish(S.topic, msg);
    applyEnd(msg);
  } else {
    hostStartQuestion(S.curI + 1);
  }
}

/* ---- validation (HÔTE uniquement) ---- */
function isCorrect(q, pick){
  if (pick === null || pick === undefined) return false;
  if (q.type === "qcm" || q.type === "image") return pick === q.answer;
  if (q.type === "truefalse") return pick === q.answer;
  if (q.type === "type") return q.accept.includes(normalize(pick));
  if (q.type === "order") return Array.isArray(pick) && pick.join("|") === q.correct.join("|");
  return false;
}
function correctText(q){
  if (q.type === "qcm" || q.type === "image") return "✅ " + q.choices[q.answer];
  if (q.type === "truefalse") return "✅ " + (q.answer ? "Vrai" : "Faux");
  if (q.type === "type") return "✅ " + cap(q.accept[0]);
  if (q.type === "order") return "✅ " + q.correct.join(" ▸ ");
  return "";
}
const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/* ====================== AFFICHAGE question (hôte + joueur) ====================== */
function applyQuestion(d){
  if (S.phase === "question" && S.curI === d.i) return; // doublon → ne pas réinitialiser
  S.phase = "question"; S.curI = d.i; S.curQ = d.q; S.total = d.count || S.total; S.qCount = d.total || S.qCount;
  S.answeredThisQ = false; S.myPick = null; S.answeredPids = new Set();
  S.qStartLocal = Date.now();
  show("game");
  const q = d.q;
  $("q-now").textContent = d.i + 1;
  $("q-total").textContent = d.total;
  const catName = (CATEGORIES.find(c => c.id === q.cat) || {}).name || "Quiz";
  $("q-cat").textContent = catName;
  $("q-type-pill").textContent = typeLabel(q.type);
  $("q-text").textContent = q.q;
  const vis = $("q-visual");
  if (q.type === "image" && q.visual){ vis.style.display = "block"; vis.textContent = q.visual; }
  else vis.style.display = "none";
  $("game-status").innerHTML = "";
  buildAnswerUI(q);
  startTimer(d.dur || qDur(q));
}
function typeLabel(t){
  return { qcm:"QCM", image:"Image à deviner", truefalse:"Vrai ou Faux", type:"Réponse à taper", order:"Dans l'ordre" }[t] || "Quiz";
}

/* ---- minuteur ---- */
let timerRAF = null;
function startTimer(durSec){
  stopTimer();
  const bar = $("timer-bar");
  const dur = durSec * 1000;
  const start = Date.now();
  const tick = () => {
    const frac = Math.max(0, 1 - (Date.now() - start) / dur);
    bar.style.width = (frac * 100) + "%";
    bar.classList.toggle("low", frac < 0.3);
    if (frac <= 0){ stopTimer(); if (!S.answeredThisQ) timeOut(); return; }
    timerRAF = requestAnimationFrame(tick);
  };
  tick();
}
function stopTimer(){ if (timerRAF){ cancelAnimationFrame(timerRAF); timerRAF = null; } }

/* ---- UI des réponses ---- */
function buildAnswerUI(q){
  const zone = $("answer-zone"); zone.innerHTML = "";
  const shapes = ["🔺","🔷","⭐","⬛"];
  if (q.type === "qcm" || q.type === "image"){
    const box = document.createElement("div"); box.className = "answers cols2";
    q.choices.forEach((ch, idx) => {
      const b = document.createElement("button");
      b.className = "ans c" + idx;
      b.innerHTML = `<span class="shape">${shapes[idx]}</span><span>${esc(ch)}</span>`;
      b.onclick = () => doAnswer(idx, b);
      box.appendChild(b);
    });
    zone.appendChild(box);
  } else if (q.type === "truefalse"){
    const box = document.createElement("div"); box.className = "answers cols2";
    [["Vrai", true, "tf-true","✅"], ["Faux", false, "tf-false","❌"]].forEach(([lbl,val,cls,ic]) => {
      const b = document.createElement("button");
      b.className = "ans " + cls;
      b.innerHTML = `<span class="shape">${ic}</span><span>${lbl}</span>`;
      b.onclick = () => doAnswer(val, b);
      box.appendChild(b);
    });
    zone.appendChild(box);
  } else if (q.type === "type"){
    const wrap = document.createElement("div"); wrap.className = "type-wrap";
    wrap.innerHTML = `<input type="text" id="type-input" placeholder="Ta réponse…" autocomplete="off">
                      <button class="btn pink" id="type-go" style="width:auto;padding:14px 20px">Valider</button>`;
    zone.appendChild(wrap);
    const go = () => { const v = $("type-input").value.trim(); if (v) doAnswer(v, null); };
    $("type-go").onclick = go;
    $("type-input").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    setTimeout(()=>{ try{$("type-input").focus();}catch(e){} }, 120);
  } else if (q.type === "order"){
    buildOrderUI(q, zone);
  }
}
function buildOrderUI(q, zone){
  const seq = [], pool = q.items.map((_,i)=>i);
  const help = document.createElement("div"); help.className="order-help";
  help.textContent = "Touche les éléments dans le bon ordre."; zone.appendChild(help);
  const seqLabel = document.createElement("div"); seqLabel.className="order-seq-label"; seqLabel.textContent="Ton classement :";
  const seqBox = document.createElement("div"); seqBox.className="order-seq";
  const poolLabel = document.createElement("div"); poolLabel.className="order-seq-label"; poolLabel.textContent="À placer :";
  const poolBox = document.createElement("div"); poolBox.className="order-pool";
  const validate = document.createElement("button"); validate.className="btn pink"; validate.textContent="Valider l'ordre"; validate.disabled=true;
  function redraw(){
    seqBox.innerHTML=""; poolBox.innerHTML="";
    seq.forEach((it,pos)=>{
      const el=document.createElement("div"); el.className="order-item";
      el.innerHTML=`<span class="num">${pos+1}</span><span>${esc(q.items[it])}</span><span style="margin-left:auto;color:#aaa">✕</span>`;
      el.onclick=()=>{ seq.splice(pos,1); pool.push(it); redraw(); };
      seqBox.appendChild(el);
    });
    pool.forEach(it=>{
      const el=document.createElement("div"); el.className="order-item pooled";
      el.innerHTML=`<span class="num">+</span><span>${esc(q.items[it])}</span>`;
      el.onclick=()=>{ pool.splice(pool.indexOf(it),1); seq.push(it); redraw(); };
      poolBox.appendChild(el);
    });
    validate.disabled = seq.length !== q.items.length;
  }
  validate.onclick=()=>doAnswer(seq.map(it=>q.items[it]), null);
  zone.appendChild(seqLabel); zone.appendChild(seqBox);
  zone.appendChild(poolLabel); zone.appendChild(poolBox); zone.appendChild(validate);
  redraw();
}

/* ---- soumettre ---- */
function doAnswer(pick, btn){
  if (S.answeredThisQ) return;
  S.answeredThisQ = true; S.myPick = pick;
  stopTimer();
  const dt = Date.now() - S.qStartLocal;
  lockAnswerUI(pick);
  S.answeredPids.add(S.me.pid);
  $("game-status").innerHTML =
    `<div class="status-msg" style="color:#fff">✅ Réponse envoyée !
       <div class="status-sub">On attend les autres…</div></div>
     <div class="answered-count" id="answered-count"></div>`;
  updateAnsweredCount();
  // Tout le monde diffuse sa réponse (pour le compteur « X ont répondu »).
  publish(S.topic, { t:"answer", pid:S.me.pid, i:S.curI, pick, dt });
  if (S.isHost){
    if (!S.host.answers[S.curI]) S.host.answers[S.curI] = {};
    S.host.answers[S.curI][S.me.pid] = { pick, dt };
    checkEarlyReveal();
  }
}
function timeOut(){
  if (S.answeredThisQ) return;
  S.answeredThisQ = true; S.myPick = null;
  lockAnswerUI(null);
  $("game-status").innerHTML =
    `<div class="status-msg" style="color:#ffd0d0">⏰ Temps écoulé</div>
     <div class="answered-count" id="answered-count"></div>`;
  S.answeredPids.add(S.me.pid); updateAnsweredCount();
  publish(S.topic, { t:"answer", pid:S.me.pid, i:S.curI, pick:null, dt:999999 });
  if (S.isHost){
    if (!S.host.answers[S.curI]) S.host.answers[S.curI] = {};
    S.host.answers[S.curI][S.me.pid] = { pick:null, dt:999999 };
    checkEarlyReveal();
  }
}
function lockAnswerUI(pick){
  const zone = $("answer-zone");
  zone.querySelectorAll("button, .order-item").forEach(el => { el.onclick = null; el.style.pointerEvents = "none"; });
  const btns = zone.querySelectorAll(".ans");
  if (btns.length){
    let selIdx = -1;
    if (typeof pick === "number") selIdx = pick;
    else if (pick === true) selIdx = 0;
    else if (pick === false) selIdx = 1;
    btns.forEach((b, idx) => { if (idx !== selIdx) b.classList.add("dim"); });
  }
}
function updateAnsweredCount(){
  const el = $("answered-count"); if (!el) return;
  const total = Math.max(S.total || 0, S.answeredPids.size);
  el.textContent = `${S.answeredPids.size}/${total} ont répondu`;
}

/* ====================== RÉVÉLATION ====================== */
function applyReveal(d){
  S.phase = "reveal"; S.curI = d.i; S.board = d.board || [];
  stopTimer();
  show("reveal");
  const me = S.board.find(p => p.pid === S.me.pid);
  const correct = me && me.lastCorrect;
  const pts = me ? me.lastPts : 0;
  $("reveal-mine").innerHTML =
    `<div class="pts ${correct?"":"zero"}">${correct?"+"+pts:"+0"}</div>
     <div class="lbl">${correct?"Bravo ! Bonne réponse":"Raté — "+esc(d.correctText||"")}</div>`;
  $("lb-title").textContent = d.last ? "Dernier classement avant le podium" : "Classement";
  renderBoard($("lb-list"), S.board);
  $("reveal-host").style.display = S.isHost ? "block" : "none";
  $("reveal-wait").style.display = S.isHost ? "none" : "block";
  $("next-q").textContent = d.last ? "🏆 Voir les résultats" : "Question suivante →";
}
function renderBoard(container, board){
  container.innerHTML = "";
  board.slice().sort((a,b)=>b.score-a.score).forEach((p, idx) => {
    const el = document.createElement("div");
    el.className = "lb-row" + (p.pid === S.me.pid ? " me" : "") + (idx === 0 ? " gold" : "");
    const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : (idx+1);
    const delta = p.lastPts ? `<span style="color:#16a34a;font-size:13px;margin-left:6px">+${p.lastPts}</span>` : "";
    el.innerHTML =
      `<span class="rank">${medal}</span>
       <span class="lb-emoji">${esc(p.emoji||"🙂")}</span>
       <span class="lb-name">${esc(p.name||"?")}${p.pid===S.me.pid?" (toi)":""}</span>
       <span class="lb-score">${p.score||0}${delta}</span>`;
    container.appendChild(el);
  });
}

/* ====================== FIN / PODIUM ====================== */
function applyEnd(d){
  S.phase = "end"; S.board = d.board || [];
  show("end");
  const rows = S.board.slice().sort((a,b)=>b.score-a.score);
  const pod = $("podium"); pod.innerHTML = "";
  [1,0,2].forEach(rank => {
    const p = rows[rank]; if (!p) return;
    const el = document.createElement("div"); el.className = "pod p" + (rank+1);
    el.innerHTML =
      `<div class="pod-emoji">${esc(p.emoji||"🙂")}</div>
       <div class="pod-name">${esc(p.name||"?")}</div>
       <div class="pod-score">${p.score||0} pts</div>
       <div class="bar">${rank===0?"🥇":rank===1?"🥈":"🥉"}</div>`;
    pod.appendChild(el);
  });
  renderBoard($("final-list"), S.board);
  $("end-replay").style.display = S.isHost ? "inline-flex" : "none";
}

/* ====================== quitter / nettoyage ====================== */
function teardown(){
  if (S.unsub){ S.unsub(); S.unsub = null; }
  stopHeartbeat();
  if (S.host.revealTimer){ clearTimeout(S.host.revealTimer); S.host.revealTimer = null; }
  stopTimer();
}
function leaveGame(){
  if (!S.isHost && S.topic && S.me.pid){ publish(S.topic, { t:"leave", pid:S.me.pid }); }
  if (S.isHost && S.topic){ publish(S.topic, { t:"closed", from:"host", pid:S.me.pid }); }
  goHome();
}
function goHome(){
  teardown();
  S.isHost = false; S.code = null; S.topic = null; S.phase = "idle";
  S.curI = -1; S.curQ = null; S.board = []; S.lobbyData = null;
  S.host = { questions: [], roster: {}, answers: {}, revealTimer: null };
  S.answeredPids = new Set();
  show("home");
}

/* ====================== câblage ====================== */
function wire(){
  $("btn-create").onclick = () => { if (requireProfile()){ initTopics(); show("create"); } };
  $("btn-join").onclick   = () => { if (requireProfile()){ show("browse"); startBrowse(); } };
  $("create-back").onclick = () => show("home");
  $("create-go").onclick = (e) => { const b = e.currentTarget; createGame(b.dataset.topic, b.dataset.name, b.dataset.emoji); };
  $("browse-back").onclick = () => { stopBrowse(); show("home"); };
  $("join-code-go").onclick = () => joinGame($("join-code").value);
  $("join-code").addEventListener("keydown", e => { if (e.key === "Enter") joinGame($("join-code").value); });
  $("copy-code").onclick = async () => {
    try { await navigator.clipboard.writeText(S.code); toast("Code copié ! 📋"); }
    catch(e){ toast("Code : " + S.code); }
  };
  $("start-game").onclick = startGame;
  $("lobby-leave").onclick = leaveGame;
  $("next-q").onclick = hostNext;
  $("end-home").onclick = leaveGame;
  $("end-replay").onclick = () => { leaveGame(); setTimeout(()=>{ if (requireProfile()){ initTopics(); show("create"); } }, 60); };
  window.addEventListener("pagehide", () => {
    // best-effort à la fermeture (fetch keepalive survit au déchargement)
    try {
      if (S.isHost && S.topic) beaconPublish(S.topic, { t:"closed", from:"host", pid:S.me.pid });
      else if (S.topic) beaconPublish(S.topic, { t:"leave", pid:S.me.pid });
    } catch(e){}
  });
}

/* ====================== démarrage ====================== */
(function main(){
  initProfile();
  wire();
  $("global-foot").textContent = "Quiz Battle · sans compte · amuse-toi bien 🎉";
})();
