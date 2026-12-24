// Andere Inseln schlafen gepackt: im Browser und, wenn es geht, im Konto. So passt ein ganzes Meer in ein paar Hundert Kilobyte.
// Ein Eintrag = { at Uhrzeit, seed Startwert der Heimat, t Inselmonat, neu 1 noch nicht im Konto, d gepackte Insel }
const createLager = ({ pack, unpack, limit, klage }) => {
  const VOR = 'lebende-insel-i_', kurz = id => id.replace(',', '_'), mem = new Map(); let db = null, wer = '', laeuft = false, ruhe = 0;
  const doc = id => db.doc(`data/users/${wer}/i_${kurz(id)}`), schreib = o => [o.at, o.seed, o.t, o.neu ? 1 : 0, o.d].join('|');
  const lies = s => { const q = /^(\d+)\|(-?\d+)\|(\d+)\|([01])\|/.exec(s || ''); return q ? { at: +q[1], seed: +q[2], t: +q[3], neu: +q[4], d: s.slice(q[0].length) } : null; };
  const lokal = id => { if (mem.has(id)) return mem.get(id); let o = null; try { o = lies(localStorage.getItem(VOR + kurz(id))); } catch { } if (o) mem.set(id, o); return o; };
  const alle = () => { const a = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(VOR)) a.push(k); } } catch { } return a; };
  // Ist der Browser voll, weicht, was am längsten niemand besucht hat und schon im Konto liegt
  function halte(id, o) {
    mem.set(id, o); for (let i = 0; i < 6; i++) try { localStorage.setItem(VOR + kurz(id), schreib(o)); return true; } catch {
      const a = alle().filter(k => k !== VOR + kurz(id)).map(k => [k, lies(localStorage.getItem(k))]).filter(([, q]) => q).sort((p, q) => p[1].neu - q[1].neu || p[1].at - q[1].at); if (!a.length) return false; try { localStorage.removeItem(a[0][0]); } catch { return false; } } return false;
  }
  async function lege(id, w, seed) { const at = Date.now(), t = w.t, d = await pack(JSON.stringify(w)), alt = mem.get(id); if (alt && alt.at > at) return; halte(id, { at, seed, t, neu: 1, d }); konto(); }
  function sofort(id, w, seed) { halte(id, { at: Date.now(), seed, t: w.t, neu: 1, d: 'j' + JSON.stringify(w) }); } // wenn die Seite gleich zugeht, bleibt keine Zeit zum Packen
  // Ins Konto kommt eine Insel nach der anderen, mit Pausen
  async function konto() {
    if (!db || laeuft || Date.now() < ruhe) return; const id = [...mem].filter(([, o]) => o.neu).sort((a, b) => a[1].at - b[1].at).map(q => q[0])[0]; if (!id) return; laeuft = true; const o = mem.get(id);
    try { if (o.d[0] === 'j') o.d = await pack(o.d.slice(1)); if (o.d.length < 25e4) await limit(doc(id).set({ at: o.at, seed: o.seed, t: o.t, data: o.d }), 20000); o.neu = 0; if (mem.get(id) === o) halte(id, o); ruhe = Date.now() + 8000; }
    catch (e) { klage(e); ruhe = Date.now() + 6e4; if (/invalid|quota|revoked|not_granted|capability|transform/.test(e && e.code)) db = null; }
    laeuft = false;
  }
  // Holt eine Insel. null: Es gibt keinen Stand, sie darf neu entstehen. undefined: Es gibt einen, aber gerade kommt niemand heran
  async function hole(id, seed, at = 0) {
    let o = lokal(id), offen = false; if (o && o.seed !== seed) o = null;
    if (db && (!o || o.at < at)) try { const s = await limit(doc(id).get(), 9000), c = s.exists ? s.data() : null; if (!c && s.metadata && s.metadata.fromCache) offen = true; if (c && c.seed === seed && (!o || c.at > o.at)) o = { at: c.at, seed, t: c.t, neu: 0, d: c.data }; } catch (e) { klage(e); offen = true; }
    if (!o) return offen && at ? undefined : null; try { const w = JSON.parse(await unpack(o.d)); if (!w || w.ver !== 1 || !Array.isArray(w.v) || !w.p) return null; mem.set(id, o); return Sim.heal(w); } catch (e) { klage(e); return null; }
  }
  return { lege, sofort, hole, konto, hat: (id, seed) => { const o = lokal(id); return !!o && o.seed === seed; }, verbinde(d, id) { db = d; wer = id; for (const k of alle()) lokal(k.slice(VOR.length).replace('_', ',')); konto(); }, vergiss() { mem.clear(); alle().forEach(k => { try { localStorage.removeItem(k); } catch { } }); }, get offen() { return [...mem.values()].filter(o => o.neu).length; } };
};
if (typeof module !== 'undefined') module.exports = createLager;
