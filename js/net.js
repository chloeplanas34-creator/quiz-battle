// Client ntfy minimal : publier un message JSON, s'abonner en temps réel (SSE).
import { NTFY_BASE } from "./config.js";

// Publie un objet JSON sur un "topic". Fire-and-forget avec 1 nouvelle tentative.
export async function publish(topic, obj){
  const body = JSON.stringify(obj);
  const url = NTFY_BASE + "/" + encodeURIComponent(topic);
  try {
    await fetch(url, { method: "POST", body });
  } catch(e){
    try { await fetch(url, { method: "POST", body }); } catch(_){}
  }
}

// S'abonne à un topic en temps réel. onMsg(obj, id) est appelé pour chaque message.
// since : durée récente à rejouer à la connexion (ex. "15s") — utile pour se resynchroniser.
// Renvoie une fonction pour se désabonner.
export function subscribe(topic, { since } = {}, onMsg){
  let url = NTFY_BASE + "/" + encodeURIComponent(topic) + "/sse";
  if (since) url += "?since=" + since;
  let es, closed = false;
  function open(){
    if (closed) return;
    es = new EventSource(url);
    es.onmessage = (ev) => {
      let d; try { d = JSON.parse(ev.data); } catch(e){ return; }
      if (d.event !== "message" || !d.message) return;
      let obj; try { obj = JSON.parse(d.message); } catch(e){ return; }
      onMsg(obj, d.id);
    };
    // EventSource se reconnecte seul ; rien à faire sur erreur.
  }
  open();
  return () => { closed = true; try { es && es.close(); } catch(e){} };
}
