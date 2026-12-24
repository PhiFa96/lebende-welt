// Die Insel: reine Simulation ohne Darstellung. Ein Schritt = ein Monat.
// Alles Zufällige läuft über w.r, damit eine gespeicherte Welt exakt weiterlebt.
const Sim = ((Song, VO) => {
  // ---------- Zufall ----------
  const rnd = w => { w.r = (w.r + 0x6D2B79F5) | 0; let t = Math.imul(w.r ^ w.r >>> 15, 1 | w.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = (w, a) => a[Math.floor(rnd(w) * a.length)];
  const ch = (w, p) => rnd(w) < p;
  const int = (w, a, b) => a + Math.floor(rnd(w) * (b - a + 1));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- Gelände ----------
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
  const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .3 + noise(x * 4.3, y * 4.3, s + 2) * .15;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // Ferne Inseln: eine Landschaft je Volk. w.a ist die Nummer des Volks, das dort wohnt (ab 2, Texte in voelker.js), p.a das Volk einer Person. Ohne a ist alles wie zu Hause
  let P = null; const FORM = new Map(), volk = a => a > 1 && VO ? VO[a] : null; // P: das Volk der Insel, an der gerade gerechnet wird
  const use = w => { P = volk(w.a); if (w.a > 1) { if (FORM.get(w.seed) !== w.a) FORM.set(w.seed, w.a); } else if (FORM.size) FORM.delete(w.seed); return w; };
  const mitte = seed => { const a = hash(1, 2, seed) * 6.283; return [Math.cos(a), Math.sin(a), a]; };
  const LAND = {
    // Kesselleute: ein Vulkan, oben offen
    2(s, x, z) { const [c, e] = mitte(s), r = Math.hypot(x - c * 7, z - e * 6), d = Math.hypot(x / 1.12, z) / 37 + (fbm(x * .055 + 9, z * .055 + 9, s) - .5) * .62, land = 1 - smooth(.6, 1.07, d); return land * (2 + fbm(x * .09, z * .09, s + 7) * 2) - 1.65 + land * (Math.exp(-(((r - 6.8) / 3.1) ** 2)) * (8 + 3.4 * fbm(x * .24, z * .24, s + 20)) + smooth(5.2, 2.2, r) * 1.3); },
    // Fröstlinge: steile Küste, spitze Zacken
    3(s, x, z) { const d = Math.hypot(x / 1.2, z) / 36.5 + (fbm(x * .055 + 9, z * .055 + 9, s) - .5) * .8, land = 1 - smooth(.66, .97, d); let h = 0; for (let i = 0; i < 4; i++) { const a = hash(i, 3, s) * 6.283, b = 5 + hash(i, 4, s) * 13, q = Math.hypot(x - Math.cos(a) * b, z - Math.sin(a) * b * .9); h = Math.max(h, (7.5 + 6.5 * hash(i, 5, s)) * Math.max(0, 1 - q / (5 + 3 * hash(i, 6, s))) ** 1.2); } return land * (2.35 + fbm(x * .07, z * .07, s + 7) * 1.7) - 1.7 + land * h; },
    // Nebler: flach, zerrissen, mit Tümpeln
    4(s, x, z) { const [c, e] = mitte(s), d = Math.hypot(x / 1.28, z * 1.03) / 37 + (fbm(x * .075 + 9, z * .075 + 9, s) - .5) * 1.05, land = 1 - smooth(.56, 1.05, d), moor = smooth(.6, .74, fbm(x * .12, z * .12, s + 31)); return land * (2.2 + fbm(x * .06, z * .06, s + 7) * 2.2) - 1.75 - land * moor * 2.3 + land * Math.exp(-((x - c * 14) ** 2 + (z - e * 11) ** 2) / 90) * 5; },
    // Dreizehner: ein Dreieck mit drei gleichen, dreikantigen Bergen
    5(s, x, z) { const a0 = mitte(s)[2]; let d = -99, h = 0; for (let i = 0; i < 3; i++) d = Math.max(d, x * Math.cos(a0 + i * 2.0944) + z * Math.sin(a0 + i * 2.0944)); const land = 1 - smooth(.8, 1.04, d / 23.5 + (fbm(x * .09 + 9, z * .09 + 9, s) - .5) * .16); for (let i = 0; i < 3; i++) { const a = a0 + i * 2.0944 + 3.1416, u = x - Math.cos(a) * 11, v = z - Math.sin(a) * 11; let q = -99; for (let j = 0; j < 3; j++) q = Math.max(q, u * Math.cos(a0 + j * 2.0944 + 3.1416) + v * Math.sin(a0 + j * 2.0944 + 3.1416)); h = Math.max(h, 8.5 * Math.max(0, 1 - q / 3.7)); } return land * (2.3 + fbm(x * .07, z * .07, s + 7) * 1.6) - 1.7 + land * h; },
    // Unentschiedene: zwei Hälften, die sich nicht einigen konnten, dazwischen Sand
    6(s, x, z) { const [c, e] = mitte(s), u = x * c + z * e * .92, v = z * c - x * e, k = q => Math.exp(-5 * q), d = -Math.log(k(Math.hypot(u - 19, v) / 20) + k(Math.hypot(u + 19, v) / 20) + k(Math.hypot(Math.max(0, Math.abs(u) - 15), v) / 9)) / 5 + (fbm(x * .07 + 9, z * .07 + 9, s) - .5) * .42, land = 1 - smooth(.66, 1.02, d); return land * (2 + fbm(x * .06, z * .06, s + 7) * 1.4 + (Math.sin((u * .9 + v * .4) * .4 + fbm(x * .05, z * .05, s) * 5) * .5 + .5) * 1.1) - 1.6 + land * (Math.exp(-((u - 21) ** 2 + v * v) / 80) + Math.exp(-((u + 21) ** 2 + v * v) / 80)) * 4.2; },
    // Gerechte: links wie rechts
    7(s, x, z) { x = Math.abs(x); const e = mitte(s)[1], d = Math.hypot(x / 1.17, z) / 36.5 + (fbm(x * .055 + 9, z * .055 + 9, s) - .5) * .66, land = 1 - smooth(.6, 1.05, d); return land * (2.1 + fbm(x * .08, z * .08, s + 7) * 2) - 1.7 + land * Math.exp(-((x - 12) ** 2 + (z - e * 9) ** 2) / 62) * (7.5 + 4 * fbm(x * .2, z * .2, s + 20)); }
  };
  // Höhe über dem Meer; unter 0 ist Wasser
  function height(seed, x, z) {
    const f = FORM.size && FORM.get(seed); if (f) return LAND[f](seed, x, z);
    const ang = hash(1, 2, seed) * 6.283, mx = Math.cos(ang) * 13, mz = Math.sin(ang) * 11;
    const d = Math.hypot(x / 1.18, z) / 36 + (fbm(x * .05 + 9, z * .05 + 9, seed) - .5) * .75;
    const land = 1 - smooth(.55, 1.08, d);
    const m = Math.exp(-((x - mx) ** 2 + (z - mz) ** 2) / 105);
    return land * (2.1 + fbm(x * .08, z * .08, seed + 7) * 2.2) - 1.7 + land * m * (8 + 6 * fbm(x * .2, z * .2, seed + 20));
  }
  const slope = (s, x, z) => Math.hypot(height(s, x + 1, z) - height(s, x - 1, z), height(s, x, z + 1) - height(s, x, z - 1)) / 2;

  // ---------- Wörter ----------
  const NM = 'Enno Tjark Oke Falk Hinnerk Jasper Knut Lorenz Malte Ole Piet Ruben Sönke Veit Wenzel Arvid Bosse Caspar Emil Fiete Gustav Ilja Joris Klaas Mattis Rasmus Tamme Wido Anton Benno Edgar Henrik Jonte Leif Oskar Till Hauke Korbinian'.split(' ');
  const NF = 'Alma Beeke Cosima Dörte Elske Frauke Gesa Hedda Inken Jorid Kaija Lioba Merle Nele Ottilie Philine Runa Silja Thea Undine Wiebke Ylva Mathilde Antje Bente Svea Tilda Ronja Martha Greta Hilke Ida Jette Lotte Mina Rosa Swantje Franka'.split(' ');
  const FAM = 'Butterblum Krähwinkel Nebelkamp Distelfink Muschelbrod Eulenschlag Hagebutt Sauerampf Treibholz Pechstein Wackernagel Zinnober Morgenrot Knurrhahn Löffelholz Silberling Quast Schabernack Ohnesorg Dünkel Mondkalb Regenpfeif Kieselack Brombeer Windhose Tangemann Federkiel Grünspan Pustekuch Wellenbrink Kratzfuß Haferstroh Nimmersatt Strandhaber Kuckuck Lichterloh Querfeld Immergrün Salzmann Topfgucker'.split(' ');
  const FAR = [['Balthasar', 'm'], ['Zenobia', 'f'], ['Amadou', 'm'], ['Isolde', 'f'], ['Orlando', 'm'], ['Yasmin', 'f'], ['Cornelius', 'm'], ['Theodora', 'f'], ['Lázaro', 'm'], ['Mirabel', 'f'], ['Nikodemus', 'm'], ['Saskia', 'f']];
  const FARF = 'Vandermeer Okonjo Sternheim Montalban Zapatero Fernweh Karamell Wunderlich Nachtigall Papadakis'.split(' ');
  const TR = { mutig: 'mutig', feige: 'feige', neidisch: 'neidisch', guetig: 'gütig', stur: 'stur', schwatzhaft: 'schwatzhaft', gierig: 'gierig', vertraeumt: 'verträumt', jaehzornig: 'jähzornig', fromm: 'fromm', schlau: 'schlau', faul: 'faul', eitel: 'eitel', treu: 'treu', misstrauisch: 'misstrauisch', lustig: 'lustig' };
  const TK = Object.keys(TR);
  const JOB = [['Fischer', 'Fischerin'], ['Fischer', 'Fischerin'], ['Bauer', 'Bäuerin'], ['Bauer', 'Bäuerin'], ['Hirte', 'Hirtin'], ['Bäcker', 'Bäckerin'], ['Totengräber', 'Totengräberin'], ['Schmied', 'Schmiedin'], ['Laternenanzünder', 'Laternenanzünderin'], ['Kräuterkenner', 'Kräuterkennerin'], ['Imker', 'Imkerin'], ['Netzflicker', 'Netzflickerin'], ['Käsemacher', 'Käsemacherin'], ['Zimmermann', 'Zimmerfrau'], ['Wetterdeuter', 'Wetterdeuterin'], ['Geschichtenerzähler', 'Geschichtenerzählerin']];
  const WHY = ['wegen einer Ziege', 'wegen des letzten Stücks Käse', 'weil einer zu laut gekaut hatte', 'wegen eines geliehenen Eimers', 'wegen der Frage, wem der Schatten vom Apfelbaum gehört', 'wegen eines Gedichts, das sich nicht reimte', 'weil jemand „Mahlzeit“ gesagt hatte, und zwar in einem gewissen Ton', 'wegen eines Zauns, der über Nacht gewandert war', 'wegen einer Suppe', 'weil keiner den anderen zuerst grüßen wollte', 'wegen eines Huhns mit zwei Besitzern', 'wegen einer sehr alten Leiter'];
  const ISLE = ['Vielleicht', 'Kummersand', 'Morgenfern', 'Leisewind', 'Krummholm', 'Dennoch', 'Beinahe', 'Immerhin'];
  const VN = { erst: ['Erstmalhier', 'Trockenfuß', 'Endlich'], streit: ['Trotzdorf', 'Ohneeuch', 'Weitweg', 'Jetzterstrecht', 'Selberschuld', 'Besserhier'], eng: ['Ellenfrei', 'Neuanfang', 'Hintermberg', 'Windschief', 'Obendrauf', 'Platzda'], traum: ['Traumfurt', 'Schlafwandel', 'Augenzu', 'Morgenmut'] };

  // Das zweite Volk: wohnt im Berg, ist nachts wach. k = 0 Strandleute, k = 1 Schummerlinge
  const VOLK = ['Strandleute', 'Schummerlinge'], k01 = p => p.k ? 1 : 0;
  const NM1 = 'Dochtmar Mondemar Nachtwin Schattbert Umbert Mohnfried Flackrich Glimmbert Rußwald Grubhard Tiefgar Kauzbert Eulrich Murmolf Kerzmut Schlummrich Dustmar Moosbert Silbrich Tropfhelm Quarzwin Wispert Leisolf Stillfried Zwielhelm Gähnhard Schnarchibald Traumgott Ruhprecht Dunkwart Schattwig Leuchtmar'.split(' ');
  const NF1 = 'Dochtrud Mondgard Nachtalie Schattrun Umbrine Mohnika Flackhild Glimmgard Rußlind Grubhild Tiefgunde Eulalia Murmeline Kerzhild Schlummtraut Dämmrun Moosgard Silberike Tropfgunde Quarzlind Wispertraut Leiselotte Stillgard Nebelgard Fledermine Traumgunde Ruhtraut Dunkelinde Leuchtlinde Sternhild Nachthild Schattine'.split(' ');
  const FAM1 = 'Kerzenstumpf Augenring Lampenfieber Nachtisch Siebenschläfer Kellerassel Tropfstein Fledermaus Glühwurm Mondloch Rußfuß Funzel Tiefgang Zwielicht Halbschatten Nachtfalter Flüsterstein Dunkelziffer Maulwurf Sternschnuppe Schlafmütze Moosbart Gähner Wachsfleck Nachhall Dochtschere Halbmond Eulengang Nachtmütze Kienspan Steinschlaf Kauz'.split(' ');
  const FAMS = [FAM, FAM1];
  const JOB1 = [['Kerzenzieher', 'Kerzenzieherin'], ['Kerzenzieher', 'Kerzenzieherin'], ['Pilzzüchter', 'Pilzzüchterin'], ['Pilzzüchter', 'Pilzzüchterin'], ['Fledermaushirte', 'Fledermaushirtin'], ['Mitternachtsbäcker', 'Mitternachtsbäckerin'], ['Nachtwächter', 'Nachtwächterin'], ['Sternzähler', 'Sternzählerin'], ['Lampenputzer', 'Lampenputzerin'], ['Mondschreiber', 'Mondschreiberin'], ['Eulenlehrer', 'Eulenlehrerin'], ['Schattenschneider', 'Schattenschneiderin'], ['Tropfsteinpfleger', 'Tropfsteinpflegerin'], ['Glöckner', 'Glöcknerin'], ['Traumdeuter', 'Traumdeuterin'], ['Flüsterer', 'Flüsterin']];
  const VN1 = { erst: ['Zappenduster', 'Stockfinster', 'Halbdunkel'], streit: ['Machleise', 'Ruhebitte', 'Nichtsodicht', 'Türzu'], eng: ['Nochnacht', 'Dunkelmunkel', 'Eulenstunde', 'Kerzenaus', 'Untendrunter'], traum: ['Mondwärts', 'Psst', 'Schlummerfels'] };

  const THINGS = [
    { g: 'm', n: 'Regenschirm' }, { g: 'f', n: 'Spieluhr' }, { g: 'n', n: 'Fernrohr' }, { g: 'f', n: 'Gummiente' },
    { g: 'm', n: 'Handspiegel' }, { g: 'n', n: 'Klavier' }, { g: 'm', n: 'linke Stiefel', adjn: 1 }, { g: 'f', n: 'Schneekugel' }];

  // Artikel + optionales Adjektiv. k: n(om) a(kk) d(at); def: bestimmt
  const ART = { d: { m: { n: 'der', a: 'den', d: 'dem' }, f: { n: 'die', a: 'die', d: 'der' }, n: { n: 'das', a: 'das', d: 'dem' } }, i: { m: { n: 'ein', a: 'einen', d: 'einem' }, f: { n: 'eine', a: 'eine', d: 'einer' }, n: { n: 'ein', a: 'ein', d: 'einem' } } };
  function nounForm(o, k, def) { // "linke Stiefel" beugt sein eigenes Adjektiv mit
    if (!o.adjn) return o.n;
    const [a, ...r] = o.n.split(' '), st = a.slice(0, -1);
    return st + adjEnd(o.g, k, def) + ' ' + r.join(' ');
  }
  function adjEnd(g, k, def) {
    if (k === 'd') return 'en';
    if (g === 'm') return k === 'a' ? 'en' : def ? 'e' : 'er';
    return g === 'f' ? 'e' : def ? 'e' : 'es';
  }
  const obj = (o, k, def = true) => ART[def ? 'd' : 'i'][o.g][k] + ' ' + (o.adj ? o.adj + adjEnd(o.g, k, def) + ' ' : '') + nounForm(o, k, def);
  const vom = o => (o.g === 'f' ? 'von der ' : 'vom ') + obj(o, 'd').replace(/^\S+ /, '');
  const it = (o, k) => ({ m: { n: 'er', a: 'ihn', d: 'ihm' }, f: { n: 'sie', a: 'sie', d: 'ihr' }, n: { n: 'es', a: 'es', d: 'ihm' } })[o.g][k];
  const Up = s => s[0].toUpperCase() + s.slice(1);
  const pr = p => p.s === 'm' ? { er: 'er', ihn: 'ihn', ihm: 'ihm', sein: 'sein', seine: 'seine', seinen: 'seinen', seinem: 'seinem', der: 'der', dem: 'dem' } : { er: 'sie', ihn: 'sie', ihm: 'ihr', sein: 'ihr', seine: 'ihre', seinen: 'ihren', seinem: 'ihrem', der: 'die', dem: 'der' };
  const num = n => n >= 1000 ? 'tausend mal tausend' : n >= 900 ? 'tausend' : ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][n] || String(n);
  const why2 = y => (y.startsWith('weil') ? ', ' : ' ') + y; // Komma nur vor „weil“
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];

  // Satz aus voelker.js mit eingesetzten Namen, Zahlen und Fürwörtern
  const satz = (x, o = {}) => { const p = o.p, f = p ? pr(p) : o.f || {}; return x.replace(/\{(\w+)\}/g, (_, q) => q === 'p' ? (o.voll ? full(p) : L(p)) : q === 'n' ? num(o.n) : q === 'N' ? Up(num(o.n)) : q === 'Er' ? Up(f.er) : q === 'koenig' ? (p.s === 'm' ? 'König' : 'Königin') : f[q] ?? o[q] ?? ''); };
  const full = p => p.n + ' ' + p.f;
  const L = p => `{{${p.id}|${full(p)}}}`;   // anklickbarer Name
  const Lk = p => `{{${p.id}|${p.n}}}`;
  const quote = s => '„' + s.replace(/„([^“]*)“/g, '‚$1‘') + '“'; // Zitat im Zitat bekommt einfache Anführungszeichen
  const plain = s => s.replace(/\{\{\d+\|([^}]*)\}\}/g, '$1');

  // ---------- Legenden: jede Stufe ist ein Stück weiter weg von der Wahrheit ----------
  // h: Held, k: zweite Person, n: Zahl, o: Gegenstand, d: Dorfname, y: Grund
  const LADDER = {
    sturm: [
      s => `Im Sturm hielt ${s.h.n} ${num(s.n)} Leute an der Hand fest, bis es vorbei war.`,
      s => `${s.h.n} band ${num(s.n)} Leute mit einem Seil zusammen und schrie den Sturm an.`,
      s => `${s.h.n} schrie so laut, dass der Sturm sich entschuldigte. ${Up(num(s.n))} Leute haben es gehört.`,
      s => `Der Sturm war ein Riese. ${s.h.n} kitzelte ihn ${num(s.n)} Tage lang, bis er ins Meer fiel.`,
      s => `${s.h.n} hat den Wind geheiratet. Die beiden streiten bis heute, und jedes Mal fliegen ${num(s.n)} Dächer.`,
      s => `Der Wind ist der Atem von ${s.h.n}. Wenn ${pr(s.h).er} aufhört, hören wir alle auf.`],
    objekt: [
      s => `${s.h.n} fand ${obj(s.o, 'a', false)} am Strand und wusste nicht, wozu so etwas gut ist.`,
      s => `${Up(obj(s.o, 'n'))} lag ${num(s.n)} Tage am Strand und hat auf ${s.h.n} gewartet.`,
      s => `${s.h.n} hörte ${num(s.n)} Nächte lang ein Rufen. Es war ${obj(s.o, 'n')}.`,
      s => `${s.h.n} tauchte ${num(s.n)} Tage ohne Luft und holte ${obj(s.o, 'a')} vom Grund des Meeres.`,
      s => `${Up(obj(s.o, 'n'))} fiel vom Mond. Nur ${s.h.n} durfte ${it(s.o, 'a')} berühren. ${Up(num(s.n))} andere wurden zu Möwen.`,
      s => `Am Anfang gab es nur ${obj(s.o, 'a')}. Dann kam ${s.h.n}. Dann erst die Insel.`],
    fremder: [
      s => `${s.h.n} wurde an den Strand gespült und fragte als Erstes nach Suppe.`,
      s => `${s.h.n} kam allein übers Meer, ${num(s.n)} Tage auf einem Brett.`,
      s => `${s.h.n} ritt auf einem Wal herbei. Der Wal war ${num(s.n)} Ellen lang und sehr höflich.`,
      s => `${s.h.n} war früher ein Hering und brauchte ${num(s.n)} Jahre, um Beine zu bekommen.`,
      s => `${s.h.n} kam aus dem Land unter dem Meer, um uns zu prüfen. Nur ${num(s.n)} haben bestanden.`,
      s => `Vor ${s.h.n} gab es hier keine Menschen, nur Ziegen. ${Up(pr(s.h).er)} hat ${num(s.n)} davon überredet.`],
    tod: [
      s => `${s.h.n} ging hinaus und kam nicht wieder.`,
      s => `${s.h.n} ist nicht gestorben. ${Up(pr(s.h).er)} hatte nur genug von uns.`,
      s => `${s.h.n} lebt jetzt auf dem Berg und zählt unsere Fehler. Bisher sind es ${num(s.n)}.`,
      s => `${s.h.n} sitzt unter der Insel und hält sie fest, mit ${num(s.n)} Armen.`,
      s => `Wenn es donnert, schnarcht ${s.h.n}. ${Up(num(s.n))} Leute sind davon schon klug geworden.`,
      s => `${s.h.n} kommt wieder. Dann gibt es ${num(s.n)} Tage Kuchen und danach eine Abrechnung.`],
    liebe: [
      s => `${s.h.n} und ${s.k.n} heirateten, obwohl beide Familien dagegen waren.`,
      s => `${s.h.n} und ${s.k.n} trafen sich ${num(s.n)} Nächte lang heimlich am Bootshaus.`,
      s => `${s.h.n} schwamm ${num(s.n)} Mal um die Insel, nur um ${s.k.n} zu beeindrucken. ${s.k.n} schlief.`,
      s => `${s.h.n} und ${s.k.n} hielten sich so lange an den Händen, dass ${num(s.n)} Vögel auf ihnen nisteten.`,
      s => `${s.h.n} und ${s.k.n} wurden zu den zwei Felsen vor der Küste. Sie haben ${num(s.n)} Kiesel.`,
      s => `Ebbe und Flut sind ${s.h.n} und ${s.k.n}. Sie können sich noch immer nicht entscheiden.`],
    streit: [
      s => `${s.h.n} und ${s.k.n} zerstritten sich${why2(s.y)}.`,
      s => `${s.h.n} und ${s.k.n} schwiegen sich ${num(s.n)} Jahre lang an${why2(s.y)}.`,
      s => `${s.h.n} warf einen Stein nach ${s.k.n}. Er fliegt noch, seit ${num(s.n)} Jahren.`,
      s => `${s.h.n} und ${s.k.n} kämpften ${num(s.n)} Tage. Das Tal ist der Abdruck davon.`,
      s => `Der Berg stand früher woanders. ${s.h.n} hat ihn ${s.k.n} vor die Tür gestellt.`,
      s => `Tag und Nacht gibt es nur, weil ${s.h.n} und ${s.k.n} nicht gleichzeitig wach sein wollen.`],
    gruendung: [
      s => `${s.h.n} zog mit ${num(s.n)} Leuten los und gründete ${s.d}.`,
      s => `${s.h.n} fand den Platz für ${s.d} nur, weil ${pr(s.h).ihm} dort der Schuh kaputtging.`,
      s => `${s.h.n} baute ${s.d} in ${num(s.n)} Nächten, ganz allein und mit nur einem Schuh.`,
      s => `${s.h.n} befahl den Steinen, ein Dorf zu sein. ${Up(num(s.n))} haben gehorcht.`,
      s => `${s.h.n} hat ${s.d} aus dem Meer gezogen wie einen Rettich.`,
      s => `${s.d} war immer da. ${s.h.n} hat es nur aufgeweckt.`],
    finsternis: [
      s => `Als es mittags dunkel wurde, zündete ${s.h.n} eine Laterne an.`,
      s => `Als die Sonne ausging, trug ${s.h.n} eine Laterne durchs Dorf und beruhigte ${num(s.n)} Leute.`,
      s => `${s.h.n} stieg auf den Berg und zündete die Sonne wieder an. ${Up(pr(s.h).er)} brauchte ${num(s.n)} Streichhölzer.`,
      s => `Der Mond hatte die Sonne verschluckt. ${s.h.n} hat ihm ${num(s.n)} Mal auf den Rücken geklopft.`,
      s => `${s.h.n} trug die Sonne ${num(s.n)} Tage lang in der Hosentasche. Die Hose gibt es noch.`,
      s => `Die Sonne gehört ${s.h.n}. Wir haben sie nur geliehen.`],
    ernte: [
      s => `${s.h.n} erntete einen Kürbis, so schwer wie ${num(s.n)} Ziegen.`,
      s => `Im Kürbis von ${s.h.n} haben ${num(s.n)} Leute überwintert.`,
      s => `${s.h.n} sprach jeden Abend mit dem Kürbis. Nach ${num(s.n)} Abenden antwortete er.`,
      s => `Der Kürbis war König, ${num(s.n)} Jahre lang. ${s.h.n} durfte ihn beraten.`,
      s => `Unter der Insel liegt ein Kürbis. ${s.h.n} hat ihn gepflanzt, und wir wohnen auf ihm.`,
      s => `Die Welt ist ein Kürbis. ${s.h.n} hat die Kerne gezählt, es sind ${num(s.n)}.`],
    traum: [
      s => `${s.h.n} hatte einen Traum und stand danach sehr früh auf.`,
      s => `${s.h.n} träumte ${num(s.n)} Nächte lang dasselbe und hörte schließlich darauf.`,
      s => `Im Traum sprach eine Stimme zu ${s.h.n}. Sie hatte ${num(s.n)} Wünsche.`,
      s => `${s.h.n} schlief ${num(s.n)} Jahre und wusste danach alles.`,
      s => `${s.h.n} schläft noch immer. Wir sind das, was ${pr(s.h).er} träumt.`,
      s => `Bitte leise sein. Wenn ${s.h.n} aufwacht, ist es vorbei.`],
    // Wer das Lied geschickt hat (a), wird mit jeder Generation größer
    flasche: [
      s => `${s.h.n} fand am Strand eine Flasche. Darin war ein Lied von ${s.a}.`,
      s => `${s.a} wohnt auf der anderen Seite des Meeres und hat ${num(s.n)} Flaschen geschickt. ${s.h.n} fand nur die eine.`,
      s => `${s.a} saß selbst in der Flasche. ${s.h.n} klopfte ${num(s.n)} Mal dagegen, dann sang es.`,
      s => `${s.a} singt am Grund des Meeres. Die Blasen sind die Noten. ${s.h.n} konnte ${num(s.n)} davon lesen.`,
      s => `Das Meer ist nur die Tinte von ${s.a}. ${s.h.n} hat ${num(s.n)} Seiten davon getrocknet.`,
      s => `Am Anfang summte ${s.a}. Davon wachte ${s.h.n} auf. Dann erst wurde es hell.`],
    // Dieselbe Nacht, von beiden Seiten erzählt: erst die Strandleute, dann die Schummerlinge
    tor: [
      s => `${s.h.n} sah als ${s.h.s === 'm' ? 'Erster' : 'Erste'} die Tür im Berg aufgehen. ${Up(num(s.n))} Laternen kamen heraus.`,
      s => `${s.h.n} stand ${num(s.n)} Nächte vor dem Berg und sagte „Hallo“. Dann ging die Tür auf.`,
      s => `${s.h.n} klopfte ${num(s.n)} Mal an den Berg. Beim letzten Mal war jemand zu Hause.`,
      s => `Der Berg hat ${num(s.n)} Kinder bekommen. ${s.h.n} hat die Tür aufgehalten.`,
      s => `Die Schummerlinge sind die Schatten, die wir abends verlieren. ${s.h.n} hat ${num(s.n)} davon wiedererkannt.`,
      s => `Es gibt gar keine Schummerlinge. ${s.h.n} hat sie nur geträumt, und sie waren zu höflich, um wieder zu gehen.`],
    laut: [
      s => `${s.h.n} machte die Tür auf und bat um Ruhe.`,
      s => `Wir hielten uns ${num(s.n)} Jahre lang die Ohren zu. Dann machte ${s.h.n} die Tür auf.`,
      s => `Der Lärm fiel durch die Decke und zerschlug ${num(s.n)} Krüge. ${s.h.n} ging hinauf, um sich zu beschweren.`,
      s => `Draußen stand ein Ungeheuer mit ${num(s.n)} Mündern. ${s.h.n} hat es „Strandleute“ genannt.`,
      s => `Früher war alles Berg. Dann machte ${s.h.n} eine Tür hinein, und der Himmel kam herein.`,
      s => `Die Strandleute sind nur ein Geräusch. ${s.h.n} wartet, bis es aufhört.`],
    daemmer: [
      s => `${s.h.n} und ${s.k.n} trafen sich immer in der Dämmerung, weil sonst einer von beiden schlief.`,
      s => `${s.h.n} und ${s.k.n} hatten ${num(s.n)} Jahre lang eine halbe Stunde am Tag. Sie sagten, das reiche.`,
      s => `${s.h.n} hielt die Sonne fest, damit ${s.k.n} noch ${num(s.n)} Minuten bleiben konnte.`,
      s => `Der Abend dauert so lange, weil ${s.h.n} und ${s.k.n} sich nicht verabschieden können. Sie haben es ${num(s.n)} Mal versucht.`,
      s => `${s.h.n} wurde der Tag und ${s.k.n} die Nacht. Wenn sie sich küssen, wird der Himmel rot, und alle schauen weg.`,
      s => `Vor ${s.h.n} und ${s.k.n} gab es keine Dämmerung. Sie wurde eigens für die beiden eingebaut.`],
    weckruf: [
      s => `${s.h.n} hielt im Weckrufkrieg ${num(s.n)} Nächte Wache und schlief nur im Stehen.`,
      s => `${s.h.n} brachte ${num(s.n)} Hähne zum Schweigen, allein durch gutes Zureden.`,
      s => `${s.h.n} weckte das feindliche Heer ${num(s.n)} Mal, immer kurz vor dem Ende des Traums.`,
      s => `${s.h.n} ritt auf einem Hahn in die Schlacht. Der Hahn war ${num(s.n)} Ellen hoch.`,
      s => `Der erste Hahn schlüpfte aus der Mütze von ${s.h.n}. Seitdem gab es ${num(s.n)} Kriege.`,
      s => `Wenn der Hahn schweigt, wacht ${s.h.n} auf. Dann beginnt der letzte Morgen.`],
    besuch: [ // h ist, wer aus dem Himmel an Land ging
      s => `${s.h.n} kam in einem Boot, stellte ${num(s.n)} Fragen und ging wieder.`,
      s => `${s.h.n} stellte ${num(s.n)} Fragen und kannte auf keine die Antwort. Dann war der Strand leer.`,
      s => `${s.h.n} kam übers Wasser, zu Fuß und ohne nass zu werden. Von den ${num(s.n)} Fragen hat eine bis heute niemand verstanden.`,
      s => `${s.h.n} wird nie älter. Alle paar Menschenleben steht ${s.h.n} am Strand und fragt, ob wir noch da sind.`,
      s => `Im Himmel wohnt ${s.h.n} und schaut uns zu. Bei Nebel ist ${s.h.n} kurz weg, etwas zu essen holen.`,
      s => `Wir sind eine Geschichte, die ${s.h.n} sich erzählt. Nach der letzten Frage wird das Buch zugeklappt. Es fehlen noch ${num(s.n)}.`],
    seefahrt: [ // i ist die Insel, die gefunden wurde
      s => `${s.h.n} fuhr mit einem kleinen Boot übers Meer und fand ${s.i}.`,
      s => `${s.h.n} ruderte ${num(s.n)} Tage, ohne zu essen, und kam in ${s.i} dicker an als vorher.`,
      s => `${s.h.n} überredete einen Wal zu der Fahrt nach ${s.i}. Der Wal spricht seit ${num(s.n)} Jahren von nichts anderem.`,
      s => `${s.h.n} zog ${s.i} an ${num(s.n)} Seilen näher heran. Deshalb ist das Meer dazwischen so faltig.`,
      s => `${s.h.n} ging zu Fuß nach ${s.i}. Das Meer machte Platz und hat sich seitdem ${num(s.n)} Mal beschwert.`,
      s => `${s.h.n} hat das Meer erfunden, um irgendwo hinfahren zu können. ${s.i} war der erste Fehler.`]
  };
  const CUSTOM = {
    seefahrt: ['Wer verreist, nimmt einen Stein mit und bringt zwei zurück, damit die Insel nicht leichter wird.', 'Boote besteigt man rückwärts. Dann geht das Heimkommen von selbst.', 'Jeden Abend winkt jemand am Strand, auch wenn kein Schiff da ist.'],
    sturm: ['Bei Wind grüßt man die Wolken mit Namen.', 'Wer niest, muss sich beim Meer entschuldigen.', 'Jedes Dach bekommt zum Geburtstag einen neuen Nagel.'],
    objekt: [s => `Einmal im Jahr wird ${obj(s.o, 'n')} gewaschen und um Verzeihung gebeten.`, s => `Vor wichtigen Entscheidungen fragt man ${obj(s.o, 'a')}. Schweigen gilt als Ja.`, s => `Neugeborene werden ${obj(s.o, 'd')} vorgestellt.`],
    fremder: ['Am Strand steht immer ein Teller Suppe, falls jemand kommt.', 'Fremde werden erst umarmt und dann verhört.', 'Einmal im Jahr tun alle so, als wären sie gerade erst angekommen.'],
    tod: ['Beim Abendessen bleibt ein Stuhl frei. Wer sich daraufsetzt, wäscht ab.', 'Man verabschiedet sich nie, sondern sagt „bis gleich“.', 'Bei Beerdigungen wird erst geweint und dann gewürfelt.'],
    liebe: ['Verliebte dürfen einen Tag lang nichts gefragt werden.', 'Vor der Hochzeit muss man gemeinsam ein Boot versenken.', 'Wer Liebeskummer hat, bekommt eine Ziege geliehen.'],
    streit: ['Streit wird nur im Stehen und mit Hut geführt.', 'Einmal im Jahr darf jeder einem Nachbarn die Meinung singen.', 'Wer „ich habe es ja gesagt“ sagt, muss den Brunnen putzen.'],
    gruendung: ['Am Gründungstag laufen alle mit nur einem Schuh.', 'Wer ein Haus baut, legt einen Rettich unter die Schwelle.', 'Dem ältesten Stein wird jeden Morgen das Wetter erklärt.'],
    finsternis: ['Mittags brennt in jedem Fenster eine Laterne, zur Sicherheit.', 'Man dankt der Sonne schriftlich.', 'Niemand zeigt mit dem Finger auf den Mond.'],
    ernte: ['Der größte Kürbis sitzt beim Fest am Kopfende.', 'Gemüse wird vor dem Kochen gelobt.', 'Kürbiskerne gelten als Geld, aber nur dienstags.'],
    traum: ['Träume werden beim Frühstück verlesen und abgestimmt.', 'Schlafende dürfen nicht geweckt werden, auch nicht bei Feuer.', 'Wer schlecht träumt, darf im Haus eines anderen weiterschlafen.'],
    flasche: ['Wer einen Korken findet, schweigt zwei Takte lang.', s => `Einmal im Jahr wirft man eine leere Flasche ins Meer, damit ${s.a} antworten kann.`, 'Leere Flaschen hält man erst ans Ohr. Meistens kommt nichts.', 'Wer falsch singt, entschuldigt sich in Richtung Meer.', 'Noten liest man im Stehen und mit nassen Füßen.'],
    tor: ['Abends klopft man dreimal an den Berg, aus Höflichkeit.', 'Jede Tür bekommt einen Namen und wird gegrüßt.', 'Wer nachts ein Licht sieht, sagt „Guten Morgen“.'],
    laut: ['Beim Essen wird geflüstert. Wer kaut, entschuldigt sich.', 'Vor dem Lachen zieht man die Schuhe aus.', 'Einmal im Jahr darf jeder etwas in einen Krug rufen. Der Krug wird vergraben.'],
    daemmer: ['In der Dämmerung wird nichts Wichtiges entschieden.', 'Abends bleibt ein Fensterladen halb offen, für alle Fälle.', 'Zur blauen Stunde wird nicht gestritten, sondern erst danach.'],
    weckruf: ['Hähne tragen nachts eine Mütze.', 'Wer jemanden weckt, schuldet ihm ein Frühstück.', 'Am Tag des Weckrufs steht niemand auf.'],
    besuch: ['Fragen beantwortet man mit Blick nach oben.', 'Am Strand liegt immer ein trockenes Paar Socken bereit.', s => `Vor dem Einschlafen wünscht man ${s.h.n} eine gute Nacht. Eine Antwort wird nicht erwartet.`, 'Bei klarem Himmel zieht man sich ordentlich an.']
  };
  const CULT = {
    seefahrt: 'Die Hinausgefahrenen', sturm: 'Die Windhörigen', fremder: 'Die Suppenbrüder und Suppenschwestern', tod: 'Die Wartenden', liebe: 'Die Unzertrennlichen', streit: 'Die Rechthaber', gruendung: 'Die Einschuhigen', finsternis: 'Die Laternenträger', ernte: 'Der Orden vom Großen Kürbis', traum: 'Die Leisen', flasche: 'Die Flaschenleser', tor: 'Die Anklopfer', laut: 'Die Ohrenzuhalter', daemmer: 'Die Zwielichtigen', weckruf: 'Der Orden vom Stillen Hahn', besuch: 'Die Beobachteten'
  };
  const SCHISM = ['ob man die Laterne links oder rechts trägt', 'ob beim Beten der Mund zu sein muss', 'ob die Legende im Herbst oder im Spätherbst spielt', 'wer den Schlüssel zum Vorratsschrank hat', 'ob man an Feiertagen Socken tragen darf', 'wie viele Strophen das Lied hat'];

  const DEATH_OLD = [p => `schlief beim Kartenspiel ein und gewann trotzdem`, p => `starb, wie ${pr(p).er} gelebt hatte: mitten im Satz`, p => `legte sich hin und sagte, das sei es jetzt gewesen. Es stimmte`, p => `starb friedlich, was bei ${pr(p).ihm} niemand erwartet hatte`, p => `wollte noch den Winter abwarten. Der Winter wartete nicht`, p => `hinterließ eine Kiste, auf der „nicht öffnen“ steht. Sie ist leer`];
  const DEATH_MID = [p => `aß Pilze, von denen alle abgeraten hatten`, p => `unterschätzte eine Welle`, p => `wollte nur kurz prüfen, ob das Eis hält`, p => `verlor eine Meinungsverschiedenheit mit einem Bullen`, p => `fiel vom Dach, das ${pr(p).er} gerade für sicher erklärt hatte`, p => `bekam ein Fieber und behielt es`, p => `fuhr bei Nebel hinaus. Das Boot kam allein zurück`];
  const SMALL = [
    p => `${L(p)} erfand das Rad. Es gab schon eins.`,
    p => `${L(p)} behauptet, einen Wal gesehen zu haben. Der Wal bestreitet es.`,
    p => `${L(p)} hat drei Tage nicht gesprochen. Das Dorf genießt es.`,
    p => `${L(p)} pflanzte einen Baum verkehrt herum. Er wächst.`,
    p => `${L(p)} hat einer Ziege das Zählen beigebracht. Sie kommt bis vier und ist sehr stolz.`,
    p => `${L(p)} backte ein Brot, das man als Anker benutzt.`,
    p => `${L(p)} suchte ${pr(p).seine} Brille. ${Up(pr(p).er)} besitzt keine.`,
    p => `${L(p)} schrieb ein Lied über Heringe. Es hat vierzig Strophen.`,
    p => `${L(p)} hat ${pr(p).seinen} Schatten verloren und am Abend wiedergefunden.`,
    p => `${L(p)} trägt seit Wochen einen Topf auf dem Kopf und verweigert die Auskunft.`,
    p => `${L(p)} fand im Netz einen Brief. Er war an jemand anderen, wurde aber trotzdem vorgelesen.`,
    p => `${L(p)} wettete mit dem Echo und verlor.`];

  const DEATH1_OLD = [p => `löschte die Kerze und vergaß, sie wieder anzuzünden`, p => `legte sich morgens schlafen und blieb dabei`, p => `wurde immer leiser, bis man ${pr(p).ihn} nicht mehr hörte`, p => `sagte, jetzt sei es dunkel genug`, p => `starb, wie ${pr(p).er} gelebt hatte: im Flüsterton`, p => `hinterließ eine Kiste, auf der „nicht öffnen“ steht. Sie summt`];
  const DEATH1_MID = [p => `folgte einem Glühwürmchen über die Klippe`, p => `ging mittags ohne Hut aus dem Haus`, p => `wollte dem Echo die Hand geben`, p => `verlief sich im Berg, den ${pr(p).er} auswendig kannte`, p => `aß einen Pilz, der noch nicht fertig geleuchtet hatte`, p => `bekam ein Fieber und behielt es`, p => `erschrak vor einem Hahn. Es war kein großer Hahn`];
  const SMALL1 = [
    p => `${L(p)} hat eine Kerze so lange angesehen, bis sie sich bedankte.`,
    p => `${L(p)} hat sich einen Sonnenaufgang angesehen. Zu grell, zu wenig Handlung.`,
    p => `${L(p)} zählt jede Nacht die Sterne. Zwei fehlen. Es gibt Verdächtige.`,
    p => `${L(p)} zog im Dunkeln den falschen Mantel an und lebt seitdem das Leben von jemand anderem. Es läuft gut.`,
    p => `${L(p)} besitzt eine Fledermaus, die nur rückwärts fliegt. Sie weiß immer, woher sie kommt.`,
    p => `${L(p)} schrieb dem Mond einen Brief. Er antwortet immer nur zur Hälfte.`,
    p => `${L(p)} sprach versehentlich in normaler Lautstärke. Man redet noch heute darüber, natürlich leise.`,
    p => `${L(p)} wachte mittags auf und hat niemandem erzählt, was ${pr(p).er} gesehen hat.`,
    p => `${L(p)} sammelt Wachstropfen. In dreihundert Jahren soll es ein Stuhl werden.`,
    p => `${L(p)} hat einen Schatten übrig und sucht den Besitzer.`,
    p => `${L(p)} wollte im Dunkeln ein Brot backen. Es wurde ein Hut. Er schmeckt.`,
    p => `${L(p)} flüstert seit Wochen mit einem Stein. Er hat schon zweimal genickt.`];

  // Wenn sich die Völker begegnen. a von den Strandleuten, b von den Schummerlingen, A und B ihre Dörfer
  const GOOD = [
    (a, b, A, B) => `${L(a)} und ${L(b)} spielen Schach. ${a.n} zieht morgens, ${b.n} abends. Es steht unentschieden, beide sind müde.`,
    (a, b, A, B) => `In ${A.n} waren über Nacht alle Zäune repariert. Niemand war es. ${L(b)} hat Farbe am Ärmel.`,
    (a, b, A, B) => `${L(a)} brachte zur Begrüßung einen Hering nach ${B.n}. Dort hielt man ihn für Kunst. Er hängt jetzt unter Glas.`,
    (a, b, A, B) => `${L(b)} erklärte ${L(a)} die Sterne. ${a.n} erklärte dafür die Sonne. Das ging schneller.`,
    (a, b, A, B) => `${L(a)} baute den Häusern in ${B.n} Fensterläden gegen die Sonne. Zum Dank bekam ${pr(a).er} eine Kerze. Sie brennt jetzt auch am Tag, aus Höflichkeit.`,
    (a, b, A, B) => `${L(a)} vermietet tagsüber ${pr(a).sein} Bett an ${L(b)}. Beide beschweren sich über Krümel.`,
    (a, b, A, B) => `${L(b)} geht nachts durch ${A.n} und flüstert: „Alles in Ordnung.“ Seitdem schläft man dort besser. Nur ${L(a)} antwortet jedes Mal.`,
    (a, b, A, B) => `${L(b)} nähte ${L(a)} eine Schlafmütze mit Gucklöchern. Jetzt sieht ${pr(a).er} nachts wenigstens, was ${pr(a).er} verpasst.`,
    (a, b, A, B) => `${L(a)} und ${L(b)} führen gemeinsam ein Tagebuch. Auf jeder zweiten Seite steht: „Nacht. Nichts gesehen. Wunderbar.“`,
    (a, b, A, B) => `Der Ofen in ${A.n} geht nicht mehr aus. Im Morgengrauen übergibt ${L(b)} den Teig an ${L(a)}, beide ohne ein Wort. Es ist das beste Brot der Insel.`,
    (a, b, A, B) => `${L(a)} lud ${L(b)} zum Mittagessen ein. ${b.n} kam, schlief in der Suppe ein und lobte sie danach sehr.`,
    (a, b, A, B) => `Kinder aus ${A.n} und ${B.n} spielen Verstecken. Die einen suchen tagsüber, die anderen nachts. Das Spiel läuft seit drei Wochen.`,
    (a, b, A, B, c) => c && `${L(c)} aus ${A.n} wollte nicht schlafen. ${L(b)} brachte ${pr(c).ihn} nach Hause. Jetzt hat ${pr(c).er} eine kleine Laterne und will erst recht nicht schlafen.`];
  const BAD = [
    (a, b, A, B) => `${L(a)} hämmerte mittags an ${pr(a).seinem} Dach. ${L(b)} hämmerte um Mitternacht zurück, ohne Dach.`,
    (a, b, A, B) => `In ${A.n} fehlen alle Hähne. In ${B.n} schläft man neuerdings sehr gut.`,
    (a, b, A, B) => `${L(b)} reichte in ${A.n} Beschwerde gegen die Sonne ein. ${L(a)} lachte. Das war ein Fehler.`,
    (a, b, A, B) => `${A.n} und ${B.n} streiten, wem der Schatten des Berges gehört. Er wandert, und zwar mit Absicht.`,
    (a, b, A, B) => `${L(a)} öffnete in ${B.n} ein Fenster, um frische Luft hereinzulassen. Dort gilt das als Einbruch.`,
    (a, b, A, B) => `Jemand aus ${B.n} löschte nachts alle Laternen in ${A.n}, um Licht zu sparen. Drei Leute fanden ihr Haus nicht wieder und wohnen jetzt woanders.`,
    (a, b, A, B) => `${L(a)} wünschte ${L(b)} einen guten Morgen. ${b.n} wollte gerade schlafen gehen und nahm es persönlich.`,
    (a, b, A, B) => `${L(b)} stopfte nachts alle Schafsglocken in ${A.n} aus, mit Wolle von denselben Schafen. ${L(a)} nennt das Diebstahl im Kreis.`,
    (a, b, A, B) => `${L(a)} lernte mittags ein Blasinstrument. ${L(b)} lernte daraufhin nachts, wie man eines vergräbt.`,
    (a, b, A, B) => `In ${B.n} hält man das Lachen der Strandleute für eine Krankheit und schickte vorsorglich Tee. Er kam nicht gut an.`,
    (a, b, A, B) => `${L(b)} hat aufgeschrieben, wie laut ${L(a)} schnarcht, und das Ergebnis ans Tor von ${A.n} gehängt.`,
    (a, b, A, B) => `Der Hahn von ${L(a)} wurde über Nacht umerzogen. Er sagt jetzt „Verzeihung“.`];

  // Was sich nicht so schnell vergisst. mk: nur, wenn es den Dämmerungsmarkt gibt
  const SCANDAL = [
    (a, b, A, B, mk) => mk && `Auf dem Dämmerungsmarkt verkaufte ${L(b)} eine Kerze als Hering. ${L(a)} bemerkte es erst nach dem Essen. Beide Völker sind empört, aus verschiedenen Gründen.`,
    (a, b, A, B) => `In ${A.n} feierte ${L(a)} Geburtstag, drei Mittage lang, mit Trommeln. In ${B.n} hat seitdem niemand geschlafen und niemand verziehen.`,
    (a, b, A, B) => `Die Schummerlinge räumten nachts aus lauter Freundlichkeit ${A.n} auf. Alles liegt jetzt dort, wo es hingehört. Niemand findet etwas. ${L(a)} spricht von Sabotage.`,
    (a, b, A, B) => `${L(a)} hielt in ${B.n} eine Fledermaus für einen Putzlappen. Die Fledermaus hat es gut überstanden, die Freundschaft nicht.`,
    (a, b, A, B) => `${L(b)} hat in ${A.n} die Sonnenuhr abgebaut, weil sie nachts nicht funktioniert. ${L(a)} hat es erst mittags bemerkt, wusste aber nicht, dass es Mittag war.`];
  const WONDER = [
    (a, b, A, B) => `Im Nebel verirrten sich drei Kinder aus ${A.n} am Berg. ${L(b)} brachte alle vier zurück.`,
    (a, b, A, B) => `Nachts brannte es in ${A.n}. Die Schummerlinge löschten das Feuer, bevor jemand aufwachte, und entschuldigten sich am Morgen für den Lärm.`,
    (a, b, A, B) => `${L(a)} fand heraus, dass der Husten in ${B.n} vom Kerzenrauch kommt, und baute dort den ersten Schornstein. Man hält ihn für ein Fernrohr und ist begeistert.`,
    (a, b, A, B) => `${L(b)} hatte noch nie das Meer gesehen. ${L(a)} blieb die ganze Nacht wach und zeigte es ${pr(b).ihm}. Beide fanden es sehr groß und ein wenig unnötig.`];

  // ---------- Hilfen ----------
  const ageM = (w, p) => w.t - p.b;
  const age = (w, p) => Math.floor(((p.d ?? w.t) - p.b) / 12);
  const year = t => Math.floor(t / 12) + 1;
  const living = w => Object.values(w.p);
  const inV = (w, v) => living(w).filter(p => p.v === v.id);
  const vill = (w, id) => w.v.find(v => v.id === id);
  const any = (w, id) => w.p[id] || w.dead.find(d => d.id === id);
  const adult = (w, p) => ageM(w, p) >= 216;
  const has = (p, t) => p.tr.includes(t);
  const fkey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  const feuds = w => Object.entries(w.f).filter(([, f]) => f.l >= 3).map(([k, f]) => ({ k, a: k.split('|')[0], b: k.split('|')[1], ...f }));

  function log(w, i, x, k, ps = [], v = null) {
    const e = { t: w.t, i, x, k, p: ps.map(p => p.id), v: v ? v.id : null, id: w.nid++ };
    w.log.push(e);
    if (w.log.length > 620) { // Alltag vergisst man zuerst, Großes bleibt
      const cut = w.log.length - 300; let drop = 140;
      w.log = w.log.filter((e, j) => !(j < cut && drop > 0 && e.i === 1 && drop--));
      if (w.log.length > 560) { drop = 90; w.log = w.log.filter((e, j) => !(j < 260 && drop > 0 && e.i === 2 && drop--)); }
      if (w.log.length > 610) w.log.splice(1, 60);
    }
    return e;
  }
  const mem = (w, p, x, g = 1) => { p.m.push({ y: year(w.t), x: plain(x), g }); if (p.m.length > 7) { let j = 0; p.m.forEach((m, i) => { if (m.g < p.m[j].g) j = i; }); p.m.splice(j, 1); } };
  function rel(p, q, d) {
    const add = (a, b) => { a.r[b.id] = clamp((a.r[b.id] || 0) + d, -100, 100); const k = Object.keys(a.r); if (k.length > 10) { let j = k[0]; for (const i of k) if (Math.abs(a.r[i]) < Math.abs(a.r[j])) j = i; delete a.r[j]; } };
    add(p, q); add(q, p);
  }

  function person(w, o) {
    const s = o.s || (ch(w, .5) ? 'm' : 'f'), home = vill(w, o.v), k = o.k ?? (home ? k01(home) : 0), a = o.a ?? w.a, T = volk(a);
    const used = new Set(living(w).map(full)), nk = o.z && ch(w, .5) ? 1 - k : k, names = T ? (s === 'm' ? T.nm : T.nf) : nk ? (s === 'm' ? NM1 : NF1) : s === 'm' ? NM : NF;
    let n = o.n, f = o.f || pick(w, T ? T.fam : FAMS[k]);
    for (let i = 0; !n || (i < 12 && used.has(n + ' ' + f)); i++) { if (o.n) break; n = pick(w, names); }
    const tr = o.tr || (() => { const a = pick(w, TK); let b; do b = pick(w, TK); while (b === a || (a + b).match(/mutigfeige|feigemutig|guetiggierig|gieriguetig/)); return [a, b]; })();
    const u = rnd(w);
    const p = { id: w.nid++, n, f, s, b: o.b ?? w.t, v: o.v, tr, mo: o.mo || 0, fa: o.fa || 0, pa: 0, o: u < .9 ? 0 : u < .95 ? 1 : 2, r: {}, m: [], j: -1, ep: '' };
    if (o.x) p.x = o.x; if (k) p.k = 1; if (T) p.a = a; if (o.z) p.z = 1; // z: Dämmerkind, Eltern aus beiden Völkern
    if (adult(w, p)) p.j = int(w, 0, JOB.length - 1);
    w.p[p.id] = p;
    return p;
  }
  const job = p => p.j < 0 ? '' : (p.a > 1 ? volk(p.a).job : p.k ? JOB1 : JOB)[p.j][p.s === 'm' ? 0 : 1];

  const slotCache = new Map();
  // Bauplätze eines Dorfes: Spirale um die Mitte, nur auf trockenem, flachem Boden
  const mine = (w, v, x, z, gap = 1.6) => { const d = Math.hypot(v.x - x, v.z - z); return w.sites.every(s => s.k || (s.x === v.x && s.z === v.z) || Math.hypot(s.x - x, s.z - z) > d + gap); };
  function slots(w, v) {
    const hill = w.sites.filter(s => s.k), key = w.seed + ':' + v.id + ':' + v.x + ':' + hill.length; if (slotCache.has(key)) return slotCache.get(key);
    if (v.k) { const s = hill.find(s => s.x === v.x && s.z === v.z), o = (s ? s.sl : []).map(([x, z], i) => ({ x, z, a: Math.atan2(z - v.z, x - v.x) + (hash(i, v.id, w.seed) - .5) * .5 })); slotCache.set(key, o); return o; }
    let out = []; const sp = w.a === 7, sx = sp && v.x < 0 ? -1 : 1; // bei den Gerechten steht jedes Haus auch gegenüber
    for (let i = 0; i < 190 && out.length < 34; i++) {
      const a = i * 2.39996 + (sp ? Math.abs(v.x) : v.id), r = 2.7 + 1.25 * Math.sqrt(i), x = v.x + sx * Math.cos(a) * r, z = v.z + Math.sin(a) * r;
      if (height(w.seed, x, z) > .45 && slope(w.seed, x, z) < .75 && mine(w, v, x, z) && out.every(q => Math.hypot(q.x - x, q.z - z) > 2.35)) out.push({ x, z, a: a + (hash(i, v.id, w.seed) - .5) * .7 });
    }
    // Was am Berg vergeben ist, fällt weg. Häuser, die dort schon standen, wurden bei der Vergabe verschont
    if (hill.length) out = out.filter(q => hill.every(s => s.sl.every(([x, z]) => Math.hypot(q.x - x, q.z - z) > 2.5)));
    slotCache.set(key, out); return out;
  }

  // ---------- Der Berg ----------
  const peak = seed => { const f = FORM.size && FORM.get(seed); if (f) { const [c, e, a] = mitte(seed); return f === 2 ? { x: c * 7, z: e * 6 } : f === 4 ? { x: c * 14, z: e * 11 } : f === 5 ? { x: -Math.cos(a) * 11, z: -Math.sin(a) * 11 } : f === 6 ? { x: c * 21, z: e * 21 } : f === 7 ? { x: 12, z: e * 9 } : { x: Math.cos(hash(0, 3, seed) * 6.283) * (5 + hash(0, 4, seed) * 13), z: Math.sin(hash(0, 3, seed) * 6.283) * (5 + hash(0, 4, seed) * 13) * .9 }; } const a = hash(1, 2, seed) * 6.283; return { x: Math.cos(a) * 13, z: Math.sin(a) * 11 }; };
  const gates = new Map();
  // Die Tür im Berg: an einer steilen Stelle, mit etwas Platz davor. Hängt nur vom Startwert ab, ist also immer schon da
  function gate(w) {
    if (gates.has(w.seed)) return gates.get(w.seed);
    const s = w.seed, m = peak(s), H = (x, z) => height(s, x, z), towns = w.sites.filter(q => !q.k); let best = null;
    for (let a = 0; a < 60; a++) for (let r = 2; r < 15; r += .5) {
      const c = Math.cos(a * .10472), d = Math.sin(a * .10472), x = m.x + c * r, z = m.z + d * r, h = H(x, z); if (h < 2.6 || h > 8.5) continue;
      const near = Math.min(...towns.map(q => Math.hypot(q.x - x, q.z - z))), front = H(x + c * 2, z + d * 2), far = H(x + c * 6, z + d * 6); if (near < 7 || far < .9) continue;
      const q = Math.min(H(x - c * 1.6, z - d * 1.6) - front, 4.2) * 1.3 - Math.abs(front - far) * .35 + Math.min(near, 13) * .1 + d * .5;
      if (!best || q > best.q) best = { x, z, h, a: Math.atan2(d, c), q };
    }
    best = best || { x: m.x, z: m.z + 6, h: H(m.x, m.z + 6), a: Math.PI / 2 }; gates.set(s, best); return best;
  }
  // Plätze für die Schummerlinge: am Hang, wo sonst niemand bauen wollte. Vorhandene Häuser bleiben stehen
  function caves(w) {
    if (w.sites.some(s => s.k)) return;
    const s = w.seed, g = gate(w), towns = w.sites.slice(), used = w.v.flatMap(v => slots(w, v).slice(0, v.h + 3)), c = [], out = [];
    const spots = (x0, z0) => { const o = []; for (let i = 0; i < 150 && o.length < 28; i++) { const a = i * 2.39996 + x0, r = 2.3 + 1.05 * Math.sqrt(i), x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (height(s, x, z) > .9 && slope(s, x, z) < .95 && Math.hypot(x - g.x, z - g.z) > 3.4 && o.every(q => Math.hypot(q[0] - x, q[1] - z) > 2.05) && used.every(q => Math.hypot(q.x - x, q.z - z) > 2.7) && out.every(t => t.sl.every(q => Math.hypot(q[0] - x, q[1] - z) > 2.6))) o.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100]); } return o; };
    for (let i = 0; i < 2600; i++) {
      const x = (hash(i, 5, s) - .5) * 84, z = (hash(i, 6, s) - .5) * 72, h = height(s, x, z); if (h < 1.1 || h > 7.5) continue;
      const d = Math.min(...towns.map(q => Math.hypot(q.x - x, q.z - z))), l = slope(s, x, z); if (l > .62 || d < 10.5) continue;
      c.push({ x, z, q: Math.min(d, 17) * .12 - l * 3 + Math.min(h, 5) * .25 - Math.abs(Math.hypot(x - g.x, z - g.z) - 8) * .28 });
    }
    c.sort((a, b) => b.q - a.q);
    for (const need of [16, 11, 7]) for (const k of c) if (out.length < 3 && out.every(q => Math.hypot(q.x - k.x, q.z - k.z) > 12)) { const sl = spots(k.x, k.z); if (sl.length >= (out.length ? Math.max(need, 11) : need)) out.push({ x: k.x, z: k.z, k: 1, sl }); }
    if (!out.length) { const f = towns.filter(q => !w.v.some(v => v.x === q.x && v.z === q.z))[0]; if (f) out.push({ x: f.x + .01, z: f.z, k: 1, sl: spots(f.x, f.z) }); }
    w.sites.push(...out);
  }

  function findSites(w) {
    const c = [], V = w.a === 2 && peak(w.seed);
    for (let i = 0; i < 2600; i++) {
      const x = (hash(i, 1, w.seed) - .5) * 84, z = (hash(i, 2, w.seed) - .5) * 72, h = height(w.seed, x, z);
      if (h < .7 || h > 3.6 || V && Math.hypot(x - V.x, z - V.z) < 12) continue; const sl = slope(w.seed, x, z); if (sl > .4) continue;
      let dry = 0; for (let a = 0; a < 8; a++) if (height(w.seed, x + Math.cos(a * .785) * 5, z + Math.sin(a * .785) * 5) > .4) dry++;
      if (dry < 6) continue;
      let sea = 0; for (let a = 0; a < 8; a++) if (height(w.seed, x + Math.cos(a * .785) * 10, z + Math.sin(a * .785) * 10) < 0) sea++;
      c.push({ x, z, q: dry + sea * .5 - sl * 6 });
    }
    c.sort((a, b) => b.q - a.q); const s = [];
    if (w.a === 7) { for (const k of c) { if (Math.abs(k.x) < 9.5 || !s.every(q => Math.hypot(q.x - k.x, q.z - k.z) > 17 && Math.hypot(q.x + k.x, q.z - k.z) > 17)) continue; s.push({ x: k.x, z: k.z }, { x: -k.x, z: k.z }); if (s.length > 5) break; } return s; }
    for (const k of c) if (s.every(q => Math.hypot(q.x - k.x, q.z - k.z) > 17)) { s.push({ x: k.x, z: k.z }); if (s.length === 7) break; }
    return s;
  }
  // Nächster Strandpunkt zu einem Ort
  function beach(w, x, z) {
    let best = null;
    for (let a = 0; a < 40; a++) { const c = Math.cos(a * .157), s = Math.sin(a * .157); for (let r = 1; r < 45; r += .7) if (height(w.seed, x + c * r, z + s * r) < .12) { if (!best || r < best.r) best = { x: x + c * (r - .8), z: z + s * (r - .8), r, a: a * .157 }; break; } }
    return best || { x, z, r: 0, a: 0 };
  }

  function addVillage(w, kind, founder, k = 0) {
    const free = w.sites.filter(s => k01(s) === k && !w.v.some(v => v.x === s.x && v.z === s.z)); if (!free.length) return null;
    const used = w.v.map(v => v.n).concat(w.gone.map(g => g.n));
    const names = (P ? P.vn : k ? VN1 : VN)[kind].filter(n => !used.includes(n));
    const from = founder && founder.v && vill(w, founder.v);
    if (from) free.sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z));
    const s = free[kind === 'streit' ? free.length - 1 : 0];
    const v = { id: w.nid++, n: names.length ? pick(w, names) : w.a === 7 ? (founder ? founder.f + founder.f.toLowerCase() : 'Neuen') : (k ? 'Unter-' : 'Neu-') + (founder ? founder.f : 'Anfang') + 'ingen', x: s.x, z: s.z, y: year(w.t), c: 0, h: 0, q: 1, lead: 0, goat: null, king: 0, cu: [], cult: 0, dmg: 0 };
    if (k) v.k = 1;
    const c0 = P ? 11 + (w.a - 2) * 5 : 0, cols = (P ? [c0, c0 + 1, c0 + 2, c0 + 3, c0 + 4] : k ? [7, 8, 9, 10] : [0, 1, 2, 3, 4, 5, 6]).filter(c => !w.v.some(q => q.c === c)); v.c = cols.length ? cols[0] : P ? int(w, c0, c0 + 4) : k ? int(w, 7, 10) : int(w, 0, 6);
    w.v.push(v); return v;
  }

  // ---------- Lieder ----------
  // Jedes Dorf hat ein Lied, das sich mit seiner Geschichte ändert, aber nie so schnell, dass man es nicht wiedererkennt.
  // Eigener Zufall aus Startwert, Dorf und Zeit: Die Musik verändert den Lauf der Welt nicht
  const tune = (w, v) => Math.floor(hash(v.id, w.t + 7, w.seed) * 2 ** 31), deep = w => Math.floor(hash(5, 5, w.seed) * 3);
  function weitersingen(w, v, mu, kind, e, gap) {
    if (w.t - (mu.t ?? -999) < gap) return null; const q = Song.change(mu, kind, tune(w, v), year(w.t), e); if (!q) return null;
    mu.t = w.t; if (kind === 'tod') mu.d = w.t; if (kind === 'hochzeit' || kind === 'zwei') mu.w = w.t; return q;
  }
  function sing(w, v, kind, o = {}, gap = 8) {
    if (!v || !v.mu) return null; const p = o.p, e = { n: p && p.n, s: p && p.s, ...o };
    if (v.old) weitersingen(w, v, v.old, kind, e, gap); // Was das Dorf vor der Flasche sang, summen die Alten weiter
    const q = weitersingen(w, v, v.mu, kind, e, gap); if (!q) return null; ablage(w, v, kind);
    log(w, 1, `Das Lied von ${v.n}: ${q.c}`, 'lied', p && w.p[p.id] ? [p] : [], v); return q;
  }

  // Jede Fassung eines Flaschenlieds wird aufgehoben, auch wenn das Dorf sie längst vergessen hat. fl = { id, n Titel, a Absender, y, t0, v, vn, k, by, o Original, h Fassungen }
  const FLASCHEN = 8, FASSUNGEN = 16, weicht = w => (w.fl || []).length < FLASCHEN ? null : w.fl.find(f => !singt(w, f.id).length) || false; // weicht: welche vergessene Flasche einer neuen Platz macht. false: keine
  const flasche = (w, id) => (w.fl || []).find(f => f.id === id), singt = (w, id) => w.v.filter(v => v.mu && v.mu.fl === id);
  function ablage(w, v, kind) {
    const f = v.mu.fl && flasche(w, v.mu.fl); if (!f) return; const { r, i, g } = v.mu; f.h.push(JSON.parse(JSON.stringify({ vn: v.n, k: v.mu.k, r, i, ...(g ? { g } : {}), w: kind, ...Song.cur(v.mu) })));
    if (f.h.length > FASSUNGEN) { const c = {}; f.h.forEach((q, n) => { if (n && n < f.h.length - 1) (c[q.w] ??= []).push(n); }); const m = Object.values(c).sort((a, b) => b.length - a.length)[0]; f.h.splice(m[m.length >> 1], 1); } // was am häufigsten vorkam, wird zuerst vergessen
  }
  // Ein gutes Lied bleibt nicht zu Hause: Nachbarn schnappen es auf, und wer fortzieht, nimmt es mit. von = { n, mu }
  function uebernimm(w, von, v, kind, p) {
    if (!v || !v.mu || v.mu.fl) return false; const alt = v.mu; v.mu = Song.abschauen(von.mu, alt, kind, tune(w, v), year(w.t), { o: von.n, n: p && p.n, s: p && p.s }); v.mu.t = w.t; v.old = alt; ablage(w, v, kind);
    const f = flasche(w, v.mu.fl), l = w.leg.find(l => l.fl === v.mu.fl); if (l && (l.v === von.id || !vill(w, l.v))) l.v = v.id; const t = `Das Lied von ${v.n}: ${Song.cur(v.mu).c}`, e = log(w, kind === 'wieder' ? 3 : 2, t, 'lied', p ? [p] : [], v); if (!l && p && f) legend(w, 'flasche', v, { h: H(p), n: int(w, 2, 5), a: f.a }, e.x, 1.8).fl = f.id; return true;
  }
  function wandern(w) { // einmal im Monat, nur wenn überhaupt je eine Flasche kam
    for (const f of w.fl) {
      const S = singt(w, f.id), frei = w.v.filter(v => v.mu && !v.mu.fl && inV(w, v).length > 7);
      if (S.length) { f.t = w.t; if (S.length < 3 && frei.length > 1 && w.t - f.t0 > 180 && ch(w, .0022)) { const v = pick(w, S); uebernimm(w, { n: v.n, mu: v.mu }, frei.sort((a, b) => near(a, v) - near(b, v))[0], 'ohrwurm'); } }
      else if (frei.length && w.t - (f.t || f.t0) > 200 && ch(w, .02)) { const v = frei.find(v => k01(v) === f.k) || pick(w, frei), h = f.h[0], p = pick(w, inV(w, v).filter(p => adult(w, p))); if (p) uebernimm(w, { n: f.vn, mu: { k: h.k, r: h.r, i: h.i, fl: f.id, ...(f.tx ? { txt: f.tx } : {}), h: [h] } }, v, 'wieder', p); }
    }
  }

  // ---------- Geburt einer Welt ----------
  function create(seed, name, a) {
    const w = { ver: 1, seed: seed >>> 0, r: seed | 0, t: 0, name: name || '', nid: 1, p: {}, dead: [], v: [], gone: [], f: {}, leg: [], cul: [], log: [], th: [], mon: [], cd: {}, bless: 0, born: 0, died: 0, next: 0, tor: a ? 1e9 : 12 * 38 + 11, vk: null, ...(a ? { a } : {}) }; use(w);
    // Falls ein Startwert eine unbewohnbare Insel ergibt, nehmen wir den nächsten
    for (w.sites = findSites(w); w.sites.length < 4; w.sites = findSites(w)) { w.seed = (w.seed + 1) >>> 0; use(w); }
    if (!w.name) w.name = pick(w, P ? P.insel : ISLE);
    const v = addVillage(w, 'erst');
    v.mu = Song.first(w.a || 0, tune(w, v), 1);
    const wreck = beach(w, v.x, v.z); w.wreck = { x: wreck.x, z: wreck.z, a: wreck.a };
    const fams = (P ? P.fam : FAM).slice().sort(() => rnd(w) - .5).slice(0, P ? 9 : 11);
    for (const f of fams) for (let i = 0; i < 4; i++) person(w, { f, v: v.id, b: -int(w, i < 3 ? 216 : 60, i < 3 ? 430 : 210) });
    if (P) {
      log(w, 3, satz(P.erst, { n: living(w).length, i: w.name, d: v.n }), 'gruendung', [], v); const ad = living(w).filter(p => adult(w, p)), h = pick(w, ad);
      w.sg = { a: w.a, h: H(h), n: int(w, 3, 9) }; legend(w, 'sage', v, { h: H(h), n: w.sg.n }, satz(P.wahr, { p: h, d: v.n, n: w.sg.n }), 2.2); return w; // jede Insel hat von Anfang an ihre eigene Sage
    }
    log(w, 3, `Das Schiff „Zuversicht“ lief auf Grund. ${living(w).length} Menschen standen am Strand der Insel ${w.name} und sahen zu, wie es sank. Sie nannten den Ort ${v.n}.`, 'gruendung', [], v);
    return w;
  }

  // ---------- Legenden ----------
  const stufe = (l, d) => l.ty === 'sage' ? satz(volk(l.a).sage[d], { h: l.s.h.n, n: l.s.n, f: pr(l.s.h) }) : LADDER[l.ty][d](l.s); // l.a: von welchem Volk die Sage stammt
  function legend(w, type, v, slot, truth, pow = 1, a = w.a) {
    const l = { id: w.nid++, v: v.id, t: w.t, ty: type, truth: plain(truth), s: slot, dg: 0, pow, imp: pow, ver: [], cu: '' }; if (type === 'sage') l.a = a;
    l.ver.push({ y: year(w.t), x: stufe(l, 0), c: 'So hat man es sich zuerst erzählt.', by: '' });
    w.leg.push(l);
    if (w.leg.length > 16) { let j = -1; w.leg.forEach((q, i) => { if (q !== l && !(q.fl && singt(w, q.fl).length) && !w.cul.some(c => c.l === q.id && w.v.some(x => x.cult === c.id)) && (j < 0 || q.imp * 2 + q.dg * .3 < w.leg[j].imp * 2 + w.leg[j].dg * .3)) j = i; }); if (j >= 0) w.leg.splice(j, 1); }
    return l;
  }
  const H = p => ({ n: p.n, s: p.s });
  function vername(w, n) { // ein Name, der einmal zu oft weitergesagt wurde
    const v = [...n].map((c, i) => 'aeiouäöü'.includes(c.toLowerCase()) ? i : -1).filter(i => i >= 0), u = rnd(w);
    if (u < .5 && v.length) { const i = pick(w, v), c = n[i], q = pick(w, [...'aeiou'].filter(x => x !== c.toLowerCase())); return n.slice(0, i) + (c === c.toLowerCase() ? q : q.toUpperCase()) + n.slice(i + 1); }
    if (u < .7 && n.length > 4) return n.slice(0, -1); return n.length < 9 ? n + pick(w, /[aeiou]$/.test(n) ? ['n', 'rius', 'ltraud'] : ['us', 'el', 'chen', 'a']) : n.slice(0, 5);
  }
  function retell(w, l) {
    const v = vill(w, l.v); if (!v) return;
    const folk = inV(w, v), ad = folk.filter(p => adult(w, p)); if (!ad.length) return;
    // Solange Augenzeugen leben, bleibt die Geschichte halbwegs wahr
    const witness = folk.some(p => p.b < l.t - 72);
    const max = witness ? 1 : 5, old = l.ver[l.ver.length - 1].x;
    let note = '';
    for (let k = 0; k < 6; k++) {
      const u = rnd(w);
      if (u < .5 && l.dg < max) { l.dg++; note = pick(w, ['Die Geschichte ist gewachsen.', 'Beim Erzählen dazugekommen.', 'So klingt es besser, fand das Dorf.', 'Niemand hat widersprochen.']); }
      else if (u < .72 && l.s.n < 900) { const a = l.s.n; l.s.n = witness ? a + int(w, 1, 3) : Math.min(1000, a * int(w, 2, 9)); note = `Aus ${num(a)} wurden ${num(l.s.n)}.`; }
      else if (u < .86 && !witness && l.ty === 'besuch') { const a = l.s.h.n; l.s.h.n = vername(w, a); note = `Aus ${a} wurde ${l.s.h.n}. Jemand hat undeutlich gesprochen.`; }
      else if (u < .86 && !witness) {
        const c = ad.filter(p => p.n !== l.s.h.n && (!l.s.k || p.n !== l.s.k.n)); if (!c.length) continue;
        const a = l.s.h.n, ld = c.find(p => p.id === v.lead) || pick(w, c); l.s.h = H(ld); note = `Früher ging es um ${a}. Jetzt um ${ld.n}, ${ld.id === v.lead ? 'weil ' + pr(ld).er + ' gerade regiert' : 'weil ' + pr(ld).er + ' am lautesten erzählt'}.`;
      }
      else if (l.s.o && !l.s.o.adj && !l.s.o.adjn && !witness) { l.s.o.adj = pick(w, ['golden', 'heilig', 'sprechend', 'unsichtbar', 'weinend']); note = `${Up(obj({ ...l.s.o, adj: '' }, 'n'))} ist jetzt ${l.s.o.adj}.`; }
      else continue;
      const x = stufe(l, l.dg); if (x !== old) break;
    }
    const x = stufe(l, l.dg); if (x === old) return;
    const by = ad.find(p => has(p, 'schwatzhaft')) || pick(w, ad);
    l.ver.push({ y: year(w.t), x, c: note, by: full(by) }); if (l.ver.length > 14) l.ver.splice(1, 1);
    l.pow += .25;
    if (l.dg >= 2) log(w, 1, `In ${v.n} erzählt man sich jetzt: ${quote(x)}`, 'legende', [by], v);
    if (!l.cu && l.dg >= 2 && ch(w, .6)) {
      const c = pick(w, l.ty === 'sage' ? volk(l.a).brauch : CUSTOM[l.ty]); l.cu = typeof c === 'function' ? c(l.s) : l.ty === 'sage' ? satz(c, { h: l.s.h.n, n: l.s.n, f: pr(l.s.h) }) : c;
      if (v.cu.some(q => q.x === l.cu)) return;
      v.cu.push({ x: l.cu, l: l.id, y: year(w.t) }); if (v.cu.length > 5) v.cu.shift();
      log(w, 2, `Neuer Brauch in ${v.n}: ${l.cu}`, 'brauch', [], v);
    }
  }
  const cultOf = (w, v) => v.cult && w.cul.find(c => c.id === v.cult);
  function religion(w) {
    for (const l of w.leg) {
      const v = vill(w, l.v); if (!v || l.dg < 4 || w.t - l.t < 540 || w.cul.some(c => c.l === l.id)) continue;
      // Was das Schicksal schickt, wiegt schwerer als Dorfklatsch und kann einen älteren Glauben ablösen
      const old = cultOf(w, v); if (old && l.imp < (old.imp || 1) + .3) continue;
      if (!ch(w, .0007 * l.imp ** 3 * (old ? .6 : 1))) continue;
      const ad = inV(w, v).filter(p => adult(w, p)); if (ad.length < 6) continue;
      const f = ad.find(p => has(p, 'fromm')) || pick(w, ad);
      let n = l.ty === 'objekt' ? `Die Kinder ${vom(l.s.o)}` : l.ty === 'sage' ? volk(l.a).kult : CULT[l.ty]; if (w.cul.some(c => c.n === n)) n = n.replace(/^(Die|Der) /, (m, a) => a === 'Der' ? 'Der Neue ' : 'Die Neuen ');
      if (w.cul.some(c => c.n === n)) continue;
      const c = { id: w.nid++, n, l: l.id, y: year(w.t), v: v.id, by: full(f), say: l.ver[l.ver.length - 1].x, imp: l.imp };
      w.cul.push(c); if (w.cul.length > 10) { const j = w.cul.findIndex(q => q !== c && !w.v.some(x => x.cult === q.id)); if (j >= 0) w.cul.splice(j, 1); } v.cult = c.id; f.ep = f.s === 'm' ? 'der Verkünder' : 'die Verkünderin';
      mem(w, f, `Ich habe es allen gesagt. Seitdem hören sie zu, das macht mir ein wenig Angst.`, 5);
      log(w, 3, `${L(f)} stieg auf einen Tisch und erklärte die alte Geschichte zur heiligen Wahrheit: ${quote(c.say)} So begann der Glaube: ${n}.${old ? ` Vorher galt: ${old.n}. Darüber spricht man nicht mehr.` : ''}`, 'glaube', [f], v); sing(w, v, 'glaube');
      return;
    }
    for (const v of w.v) {
      const c = cultOf(w, v); if (!c) continue;
      if (ch(w, .0025)) { const o = pick(w, w.v); if (o !== v && !o.cult && inV(w, o).length > 8) { o.cult = c.id; log(w, 2, `Auch ${o.n} glaubt jetzt: ${c.n}. Es gab Kuchen, das hat geholfen.`, 'glaube', [], o); sing(w, o, 'glaube'); } }
      const same = w.v.filter(q => q.cult === c.id);
      if (same.length > 1 && v.id !== c.v && ch(w, .0022) && w.cul.length < 9) {
        const base = c.n.replace(/^(Die|Der) (Einzig )?(Wahren?|Neuen?) /, '$1 '), n = base.replace(/^(Die|Der) /, (m, a) => a === 'Der' ? 'Der Wahre ' : 'Die Wahren ');
        if (!w.cul.some(q => q.n === n)) { const s = { ...c, id: w.nid++, n, y: year(w.t), v: v.id }; w.cul.push(s); v.cult = s.id; log(w, 3, `Glaubensspaltung! ${v.n} trennte sich in der Frage, ${pick(w, SCHISM)}. Sie heißen jetzt: ${n}.`, 'glaube', [], v); sing(w, v, 'spaltung'); }
      }
      const foe = w.v.find(q => q.cult && q.cult !== v.cult);
      if (foe && ch(w, .0016)) {
        const dead = int(w, 0, 2), a = inV(w, v).concat(inV(w, foe)).filter(p => adult(w, p)), fallen = [];
        for (let i = 0; i < dead && a.length > 12; i++) { const p = a.splice(int(w, 0, a.length - 1), 1)[0]; fallen.push(p); }
        log(w, 3, `${v.n} und ${foe.n} zogen wegen des richtigen Glaubens in die Rübenschlacht. ${fallen.length ? `Es blieben liegen: ${list([...fallen.map(L), 'sehr viele Rüben'])}.` : 'Niemand starb, aber die Suppe schmeckte noch wochenlang nach Sieg.'}`, 'krieg', fallen, v);
        fallen.forEach(p => die(w, p, 'fiel in der Rübenschlacht', true));
      }
    }
  }

  // ---------- Leben und Tod ----------
  function die(w, p, cause, quiet) {
    if (!w.p[p.id]) return;
    delete w.p[p.id]; w.died++;
    const v = vill(w, p.v), a = age(w, p);
    w.dead.push({ id: p.id, n: p.n, f: p.f, s: p.s, b: p.b, d: w.t, v: p.v, vn: v ? v.n : '', c: cause, tr: p.tr, ep: p.ep, j: p.j, mo: p.mo, fa: p.fa, m: p.m.slice(-3) });
    if (w.dead.length > 260) w.dead.splice(0, 40);
    const q = w.p[p.pa];
    if (q) { q.pa = 0; mem(w, q, `${p.n} ist gestorben. Ich decke manchmal noch für zwei.`, 6); }
    for (const c of living(w)) { if ((c.mo === p.id || c.fa === p.id) && c !== q) mem(w, c, `${p.s === 'm' ? 'Mein Vater' : 'Meine Mutter'} ${p.n} ist gestorben.`, 4); if (c.r[p.id] !== undefined) { if (c.r[p.id] > 60 && c !== q) mem(w, c, `${p.n} fehlt mir.`, 3); else if (c.r[p.id] < -50) mem(w, c, `${p.n} ist tot. Ich hätte gern das letzte Wort gehabt.`, 3); delete c.r[p.id]; } }
    const lead = v && v.lead === p.id;
    if (v && a > 28 && (lead || p.ep) && w.t - (v.mu && v.mu.d || -999) > 132) sing(w, v, 'tod', { p });
    if (quiet) return;
    if (a < 14) log(w, 1, `${L(p)} wurde nur ${a < 1 ? 'wenige Monate' : a === 1 ? 'ein Jahr' : a + ' Jahre'} alt. In ${v.n} ${P ? P.still : `blieb es drei Tage still${v.k ? 'er' : ''}`}.`, 'tod', [p], v);
    else log(w, lead || p.ep ? 2 : 1, `${L(p)}${p.ep ? ', ' + p.ep + ',' : ''} ${cause}. (${a} Jahre)`, 'tod', [p], v);
    if (v && a >= 18 && a < 60 && ch(w, .05)) legend(w, 'tod', v, { h: H(p), n: int(w, 2, 6) }, `${full(p)} ${cause}. ${Up(pr(p).er)} wurde ${a} Jahre alt.`, .8);
  }
  const kin = (w, a, b) => a.id === b.mo || a.id === b.fa || b.id === a.mo || b.id === a.fa || (a.mo && a.mo === b.mo) || (a.fa && a.fa === b.fa) || [a.mo, a.fa].some(g => { const q = g && any(w, g); return q && ((q.mo && (q.mo === b.id || q.mo === b.mo)) || (q.fa && (q.fa === b.id || q.fa === b.fa))); });
  const likes = (a, b) => a.o === 2 || (a.o === 0 ? a.s !== b.s : a.s === b.s);

  function marry(w, a, b, how) {
    a.pa = b.id; b.pa = a.id; rel(a, b, 80);
    mem(w, a, `${b.n} und ich gehören jetzt zusammen.`, 5); mem(w, b, `${a.n} und ich gehören jetzt zusammen.`, 5);
    const va = vill(w, a.v), vb = vill(w, b.v), fe = w.f[fkey(a.f, b.f)], two = k01(a) !== k01(b);
    if (a.v !== b.v) {
      const mv = ch(w, .5) ? [a, b] : [b, a]; mv[0].v = mv[1].v; if (va.lead === mv[0].id) va.lead = 0; if (vb.lead === mv[0].id) vb.lead = 0;
      const to = vill(w, mv[0].v), from = to === va ? vb : va; if (to.mu && w.t - (to.mu.w ?? -999) > (two && !(to.mu.g && to.mu.g.k !== to.mu.k) ? 60 : 300)) sing(w, to, k01(to) !== k01(from) ? 'zwei' : 'hochzeit', { p: mv[0], o: from.n, from: from.mu });
    }
    const v = vill(w, a.v);
    if (two) { // Eine Hochzeit zwischen Tag und Nacht
      const first = !w.vk.n++, war = w.vk.war, [d, n] = k01(a) ? [b, a] : [a, b]; mood(w, first ? 14 : 3);
      const t = `${L(d)} und ${L(n)} haben geheiratet${war ? ', mitten im Krieg' : ''}. ${first ? `Das gab es noch nie: eine Hochzeit zwischen Strandleuten und Schummerlingen. ` : ''}Die beiden sehen sich morgens und abends je eine halbe Stunde. Sie sagen, das sei das Geheimnis.`;
      log(w, first || war ? 3 : 2, t, 'liebe', [d, n], v); if (first || war || w.t - (w.rom || -999) > 220) { w.rom = w.t; legend(w, 'daemmer', v, { h: H(d), k: H(n), n: int(w, 3, 9) }, t, 1.6); }
      return;
    }
    if (ch(w, .16) && !(fe && fe.l >= 3)) { const live = new Set(living(w).map(q => q.f)), fr = (volk(a.a) ? volk(a.a).fam : FAMS[k01(a)]).filter(f => !live.has(f)); if (fr.length) { const o = [L(a), L(b)], f = pick(w, fr); a.f = b.f = f; log(w, 1, `${o[0]} und ${o[1]} heirateten und heißen jetzt beide ${f}. Über den alten Namen wollten sie nicht streiten.`, 'liebe', [a, b], v); return; } }
    if (a.f !== b.f && fe && fe.l >= 3) {
      const heal = ch(w, .5);
      const t = `${L(a)} und ${L(b)} heirateten, obwohl ihre Familien seit Jahr ${fe.y} kein Wort wechseln. ${heal ? 'Beim Essen mussten sich alle das Salz reichen. Danach war der Streit vorbei.' : 'Die Hochzeit fand in zwei Räumen statt.'}`;
      if (heal) delete w.f[fkey(a.f, b.f)]; else fe.l += 1;
      const big = w.t - (w.rom || -999) > 220; log(w, big ? 3 : 2, t, 'liebe', [a, b], v); if (big) { w.rom = w.t; legend(w, 'liebe', v, { h: H(a), k: H(b), n: int(w, 3, 9) }, t, 1.4); }
    } else log(w, how ? 2 : 1, how || `${L(a)} und ${L(b)} haben sich gefunden. ${pick(w, ['Beide behaupten, es sei Zufall gewesen.', ...(P ? P.ehe : v.k ? ['Es wurde im Flüsterton gejubelt.', 'Die Fledermäuse wurden Zeugen.', 'Beide haben genickt. Das gilt hier als Rede.'] : ['Er war lange vorbereitet, der Zufall.', 'Die Ziegen wurden Zeugen.', 'Es regnete, aber nur auf die Gäste.']), 'Das Dorf hatte es längst gewusst.'])}`, 'liebe', [a, b], v);
  }

  function quarrel(w, a, b, v) {
    const why = pick(w, P ? P.why : WHY), k = fkey(a.f, b.f), first = !w.f[k], f = w.f[k] || (w.f[k] = { l: 0, y: year(w.t), why, last: 0 });
    f.l++; f.last = w.t; rel(a, b, -45); mem(w, a, `Streit mit ${full(b)}${why2(why)}. Ich war im Recht.`, 2); mem(w, b, `Streit mit ${full(a)}${why2(why)}. Ich war im Recht.`, 2);
    if (first) f.why = why;
    if (f.l === 3) { f.y = year(w.t); const t = `Die Familien ${a.f} und ${b.f} sprechen nicht mehr miteinander${why2(f.why)}.`; log(w, 2, t + ` Zuletzt gerieten ${L(a)} und ${L(b)} aneinander.`, 'streit', [a, b], v); legend(w, 'streit', v, { h: H(a), k: H(b), n: int(w, 2, 5), y: f.why }, t, 1); }
    else if (f.l > 4 && ch(w, .4)) {
      const arm = pick(w, ['gefrorenen Heringen', 'Suppenkellen', 'sehr alten Broten', 'Rudern', 'verbundenen Augen']), dead = ch(w, .35);
      const [x, y] = ch(w, .5) ? [a, b] : [b, a];
      log(w, 2, `${L(a)} und ${L(b)} duellierten sich im Morgengrauen mit ${arm}. ${dead ? `${Lk(x)} gewann. ${Lk(y)} nicht.` : 'Beide verfehlten sich und gingen beleidigt nach Hause.'}`, 'streit', [a, b], v);
      if (dead) { die(w, y, `starb im Duell mit ${arm}`, true); x.ep = x.s === 'm' ? 'der Unversöhnliche' : 'die Unversöhnliche'; f.l = 3; }
    } else if (ch(w, .3)) log(w, 1, `${L(a)} und ${L(b)} stritten sich${why2(why)}.`, 'streit', [a, b], v);
  }

  function found(w, p, kind, why) {
    const from = vill(w, p.v), v = addVillage(w, kind, p, k01(from)); if (!v) return null;
    const folk = inV(w, from), mates = new Set([p]);
    const add = q => { if (q && w.p[q.id] && q.v === from.id && mates.size < 17) { mates.add(q); const s = w.p[q.pa]; if (s && s.v === from.id) mates.add(s); for (const c of folk) if ((c.mo === q.id || c.fa === q.id) && age(w, c) < 16) mates.add(c); } };
    add(p); folk.filter(q => q.f === p.f && adult(w, q)).slice(0, 4).forEach(add);
    folk.filter(q => adult(w, q) && age(w, q) < 45).sort((a, b) => (b.r[p.id] || 0) - (a.r[p.id] || 0)).slice(0, 7).forEach(q => { if (mates.size < 12) add(q); });
    for (const q of mates) { if (from.lead === q.id) from.lead = 0; q.v = v.id; if (q !== p) { rel(p, q, 15); mem(w, q, `Mit ${p.n} fortgegangen und ${v.n} gegründet. Meine Füße erinnern sich.`, 5); } }
    v.lead = p.id; p.ep = p.s === 'm' ? 'der Gründer' : 'die Gründerin'; mem(w, p, `Ich habe ${v.n} gegründet.`, 7);
    const t = `${L(p)} verließ ${from.n} mit ${mates.size - 1} Leuten${why ? ', ' + why + ',' : ''} und gründete ${v.n}.`;
    log(w, 3, t, 'gruendung', [p], v);
    legend(w, 'gruendung', v, { h: H(p), n: mates.size - 1, d: v.n }, t, 1.2);
    if (from.mu) { const e = { n: p.n, s: p.s, o: from.n, d: v.n }; v.mu = Song.inherit(from.mu, kind, tune(w, v), year(w.t), e); v.mu.t = w.t; if (from.old) { v.old = Song.inherit(from.old, kind, tune(w, v), year(w.t), e); v.old.t = w.t; } ablage(w, v, kind); }
    return v;
  }

  function lead(w, v, folk) {
    if (v.goat && w.t > v.goat.t) { log(w, 2, P ? `${P.tier.n} ${v.goat.n}, Oberhaupt von ${v.n}, trat zurück. ${P.tier.ab}` : v.k ? `Eule ${v.goat.n}, Oberhaupt von ${v.n}, trat zurück. Sie drehte den Kopf einmal ganz herum und flog davon.` : `Ziege ${v.goat.n}, Oberhaupt von ${v.n}, trat zurück. Man fand sie auf dem Berg, zufrieden.`, 'macht', [], v); v.goat = null; }
    if (v.goat || (v.lead && w.p[v.lead] && w.p[v.lead].v === v.id)) return;
    v.lead = 0; const c = folk.filter(p => age(w, p) >= 25); if (c.length < 2 || !ch(w, .5)) return;
    if (c.length > 8 && ch(w, .06)) { v.goat = { n: pick(w, P ? P.tier.na : ['Berta', 'Adelheid', 'Kunigunde', 'Friedrich']), t: w.t + int(w, 30, 110) }; log(w, 3, `Bei der Wahl in ${v.n} konnte man sich nicht einigen. Gewählt wurde ${P ? P.tier.n : v.k ? 'Eule' : 'Ziege'} ${v.goat.n}. ${P ? P.tier.wahl : v.k ? 'Sie hat als Einzige alles gesehen.' : 'Bisher keine Klagen.'}`, 'macht', [], v); v.king = 0; sing(w, v, 'tier', { n: v.goat.n }); return; }
    const sc = p => Object.values(p.r).reduce((a, b) => a + b, 0) / 40 + (has(p, 'mutig') ? 2 : 0) + (has(p, 'schlau') ? 2 : 0) + (has(p, 'eitel') ? 1.5 : 0) + (has(p, 'faul') ? -2 : 0) + (p.ep ? 2 : 0) + age(w, p) / 25;
    const p = c.map(p => [sc(p) + rnd(w) * 3, p]).sort((a, b) => b[0] - a[0])[0][1]; v.lead = p.id;
    if (!v.king && (has(p, 'eitel') || has(p, 'gierig')) && c.length > 9 && ch(w, .5)) { v.king = 1; log(w, 3, P ? satz(P.koenig, { p, d: v.n }) : `${L(p)} setzte sich einen Suppentopf auf und erklärte sich in ${v.n} ${p.s === 'm' ? 'zum König' : 'zur Königin'}. Es war gerade ${v.k ? 'Mittag, deshalb schliefen alle' : 'Mittagspause, deshalb widersprach niemand'}.`, 'macht', [p], v); sing(w, v, 'koenig', { p }); }
    else if (v.king && ch(w, .3)) { v.king = 0; log(w, 3, P ? satz(P.topf, { p, d: v.n }) : `${v.n} schaffte die Krone ab, weil sie als Topf gebraucht wurde. ${L(p)} führt das Dorf nun ohne Hut.`, 'macht', [p], v); sing(w, v, 'topf'); }
    else log(w, 2, `${L(p)} führt jetzt ${v.n}${v.king ? (p.s === 'm' ? ' als König' : ' als Königin') : ''}. ${pick(w, P ? P.wahl : v.k ? ['Gewählt wurde durch Nicken. Man musste sehr genau hinsehen.', 'Die Antrittsrede war ein Räuspern. Es galt als etwas lang.', 'Alle anderen hatten sich schlafend gestellt.', 'Versprochen wurde längere Nacht.'] : ['Die Wahl dauerte neun Minuten.', 'Alle anderen hatten plötzlich zu tun.', 'Die erste Amtshandlung war ein Nickerchen.', 'Versprochen wurde besseres Wetter.', 'Die Gegenstimmen werden noch gesucht.'])}`, 'macht', [p], v);
    mem(w, p, `Ich führe jetzt ${v.n}.`, 5);
  }

  // Lieder verändern sich auch ohne Anlass: Man versingt sich, Kinder singen schneller, Töne gehen verloren
  function murmur(w, v, ad) {
    if (!v.mu || w.t - (v.mu.t ?? -999) < (v.mu.fl ? 26 : 40)) return;
    const p = pick(w, ad), fe = feuds(w).find(f => ad.some(q => q.f === f.a) && ad.some(q => q.f === f.b)), u = rnd(w);
    if (Song.gaps(Song.cur(v.mu)) && w.t - (v.mu.d || 0) > 300 && u < .6) sing(w, v, 'luecke');
    else if (fe && u < .4) sing(w, v, 'zank', { a: fe.a, b: fe.b });
    else sing(w, v, has(p, 'eitel') ? pick(w, ['verziert', 'hoch']) : pick(w, ['versungen', 'versungen', 'kinder', 'kinder', 'verloren', 'verziert', 'hoch']), { p });
  }

  // ---------- Zwei Völker ----------
  const mood = (w, d) => { if (w.vk) w.vk.m = clamp(Math.round((w.vk.m + d) * 10) / 10, -100, 100); };
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const shuffle = (w, a) => a.map(x => [rnd(w), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  function household(w, v, f, n) { // Paar mit Kindern, dazu manchmal jemand Altes
    const o = [], a = person(w, { f, v: v.id, s: 'm', b: w.t - int(w, 250, 460) }), b = person(w, { f, v: v.id, s: 'f', b: a.b + int(w, -30, 40) }); a.o = b.o = 0; a.pa = b.id; b.pa = a.id; rel(a, b, 80); o.push(a, b);
    for (let i = 2; i < n; i++) { const old = Math.floor((w.t - b.b) / 12) - 19; if (old < 1) break; const c = person(w, { f, v: v.id, b: w.t - int(w, 6, old * 12), mo: b.id, fa: a.id }); rel(c, a, 70); rel(c, b, 70); o.push(c); }
    return o;
  }
  function arrive(w) {
    caves(w); const v = addVillage(w, 'erst', null, 1); if (!v) { w.tor = w.t + 12; return; }
    const fams = shuffle(w, FAM1).slice(0, 8), folk = [], y = year(w.t) - 1; w.vk = { t: w.t, y: year(w.t), m: int(w, -8, 8), war: null, mk: null, n: 0, fest: -999, pax: -999 };
    for (const [i, n] of [5, 4, 4, 3, 5].entries()) folk.push(...household(w, v, fams[i], n));
    while (folk.length < 26) folk.push(person(w, { f: fams[5 + folk.length % 3], v: v.id, b: w.t - (folk.length > 23 ? int(w, 740, 850) : int(w, 216, 400)) }));
    v.h = 4; v.mu = Song.first(1, tune(w, v), year(w.t), 'erst', { r: deep(w) }); v.mu.t = w.t;
    const ad = folk.filter(p => adult(w, p)), h = ad.find(p => has(p, 'mutig') || has(p, 'schlau')) || ad[0]; v.lead = h.id; h.ep = h.s === 'm' ? 'der Türöffner' : 'die Türöffnerin';
    folk.forEach(p => mem(w, p, p === h ? 'Ich habe die Tür aufgemacht. Draußen war sehr viel draußen.' : 'Die Tür ging auf. Draußen war sehr viel draußen.', 7));
    log(w, 3, `In der längsten Nacht des Jahres ging die Tür im Berg auf, die keine Klinke hat. Heraus kamen ${num(folk.length)} Leute mit Laternen und zusammengefalteten Häusern. Sie nennen sich Schummerlinge und sagten, sie hätten schon seit ${num(y)} Jahren um Ruhe gebeten, immer nachts, immer leise.`, 'tor', [h], v);
    const A = w.v.filter(q => !q.k).sort((a, b) => near(a, v) - near(b, v))[0], ea = A && inV(w, A).filter(p => adult(w, p)), e = ea && ea.length && (ea.find(p => has(p, 'schwatzhaft')) || pick(w, ea));
    if (e) {
      log(w, 3, `Die Schummerlinge klappten in einer Nacht ihr Dorf auf: ${v.n}. ${L(e)} aus ${A.n} hielt sie zuerst für Einbrecher. Sie hielten die Leute vom Strand zuerst für Wetter. Man hat sich auf „Strandleute“ geeinigt.`, 'volk', [e], v);
      legend(w, 'tor', A, { h: H(e), n: folk.length }, `${full(e)} aus ${A.n} sah in der längsten Nacht die Tür im Berg aufgehen. Heraus kamen ${folk.length} Schummerlinge.`, 2.1); mem(w, e, 'Der Berg hat eine Tür. Ich habe es allen gesagt, bevor sie es selbst gesehen haben.', 7); sing(w, A, 'tor', { p: e });
    }
    legend(w, 'laut', v, { h: H(h), n: y }, `${full(h)} öffnete die Tür im Berg und bat die Strandleute um Ruhe.`, 2.1);
  }
  function peace(w, x, ps = [], m = -5) { // Kriege enden aus Müdigkeit, durch einen Traum oder weil es mittags dunkel wird
    const q = w.vk, v = vill(w, q.war.a), n = Math.max(1, Math.round((w.t - q.war.t) / 12)); q.war = null; q.pax = w.t; q.m = m; const e = log(w, 3, x(n), 'frieden', ps, v);
    for (const o of w.v) if (o.mu && (Song.cur(o.mu).f || '').includes('M')) sing(w, o, 'frieden', {}, 0);
    const s = pick(w, w.v.filter(o => inV(w, o).length > 5)), ad = s ? inV(w, s).filter(p => adult(w, p)) : [], h = ad.find(p => has(p, 'mutig')) || (ad.length && pick(w, ad)); if (h) legend(w, 'weckruf', s, { h: H(h), n: clamp(n, 3, 9) }, `${plain(e.x)} ${full(h)} hatte die ganze Zeit Wache.`, 1.6);
    return e;
  }
  function peoples(w, hill) {
    const q = w.vk; if (!q) { if (w.t >= w.tor) arrive(w); return; }
    if (q.help && w.t >= q.help.t) { const v = vill(w, q.help.v); if (v) { v.h += q.help.n; mood(w, 8); log(w, 2, `In der Nacht nach dem Sturm hämmerte es in ${v.n}, sehr leise. Morgens waren die Dächer wieder drauf. Auf jedem lag ein Kerzenstumpf.`, 'volk', [], v); } delete q.help; }
    const A = w.v.filter(v => !v.k), B = w.v.filter(v => v.k);
    if (hill < 8 && ch(w, .08)) {
      let v = B[0]; if (!v) { v = addVillage(w, 'erst', null, 1); if (v) { v.mu = Song.first(1, tune(w, v), year(w.t), 'erst', { r: deep(w) }); v.h = 2; } }
      if (v) { const fs = shuffle(w, FAM1), n = [...household(w, v, fs[0], 5), ...household(w, v, fs[1], 4), ...household(w, v, fs[2], 4)].length; log(w, 3, `Im Berg ging die Tür noch einmal auf. Heraus kamen ${num(n)} Leute, die beim ersten Mal den Schlüssel gesucht hatten. Sie wohnen jetzt in ${v.n}.`, 'tor', [], v); }
    }
    if (!A.length || !B.length) { q.mk = null; return; }
    if (q.war ? !ch(w, .14) : !ch(w, .16)) { if (!q.war) q.m = Math.round(q.m * 9950) / 10000; return; } // in den meisten Monaten passiert nichts
    const pairs = A.flatMap(a => B.map(b => [a, b])).sort((x, y) => near(...x) - near(...y)), [va, vb] = pairs[Math.floor(rnd(w) ** 2 * pairs.length)];
    const fa = inV(w, va), ga = fa.filter(p => adult(w, p) && !p.k), gb = inV(w, vb).filter(p => adult(w, p) && p.k); if (!ga.length || !gb.length) return;
    if (q.mk && (!vill(w, q.mk.a) || !vill(w, q.mk.b))) { q.mk = null; log(w, 1, 'Der Dämmerungsmarkt hat geschlossen. Ein Stand war zu lange allein.', 'volk'); }
    const a = pick(w, ga), b = pick(w, gb);
    if (q.war) {
      const len = w.t - q.war.t;
      if (len > 40 && ch(w, .085 + len / 1300)) return void peace(w, n => `Nach ${num(n)} Jahren schlossen Strandleute und Schummerlinge Frieden. Unterschrieben wurde in der Dämmerung, weil beide Seiten gähnten.`);
      if (!ch(w, .46)) return;
      const u = int(w, 0, 5);
      if (u === 0) log(w, 2, `Die Strandleute zogen mittags vor ${vb.n}. Dort schliefen alle. Man wartete eine Weile und ging dann nach Hause, um nicht unhöflich zu sein.`, 'krieg', [], vb);
      else if (u === 1) log(w, 2, `Um Mitternacht überfielen die Schummerlinge ${va.n} und vertauschten sämtliche Schuhe. Die Verluste sind unübersichtlich.`, 'krieg', [], va);
      else if (u === 2) log(w, 2, `${L(b)} hängte nachts in ${va.n} alle Fenster zu. Das Dorf verschlief drei Tage und wachte sehr erholt und sehr wütend auf.`, 'krieg', [b], va);
      else if (u === 3) log(w, 2, `${L(a)} erfand eine Waffe, die kräht. Sie traf vor allem die eigenen Leute.`, 'krieg', [a], va);
      else {
        const pool = shuffle(w, ga.length > 9 ? ga : []).slice(0, 2).concat(shuffle(w, gb.length > 9 ? gb : []).slice(0, 2)), fallen = shuffle(w, pool).slice(0, int(w, 0, 3)); q.war.n += fallen.length;
        log(w, 3, `In der Dämmerung begegneten sich beide Heere aus Versehen. ${fallen.length ? `Es blieben liegen: ${list([...fallen.map(L), 'eine Laterne, die noch brannte'])}.` : 'Nach drei Minuten mussten die einen ins Bett und die anderen zur Arbeit.'}`, 'krieg', fallen, va); fallen.forEach(p => die(w, p, 'fiel im Weckrufkrieg', true));
      }
      return;
    }
    q.m = Math.round(q.m * 9950) / 10000;
    if (ch(w, .34)) {
      const tone = p => p.tr.reduce((s, t) => s + (['guetig', 'lustig', 'treu', 'mutig', 'schlau'].includes(t) ? 1 : ['jaehzornig', 'neidisch', 'misstrauisch', 'gierig', 'stur'].includes(t) ? -1 : 0), 0), good = ch(w, clamp(.52 + (tone(a) + tone(b)) * .12 + q.m / 900, .06, .94));
      const c = fa.filter(p => !p.k && age(w, p) > 3 && age(w, p) < 12)[0], set = good ? GOOD : BAD; const lately = q.i || (q.i = []); let i = int(w, 0, set.length - 1); while (lately.includes(good ? i : -1 - i)) i = (i + 1) % set.length; const x = set[i](a, b, va, vb, c) || set[0](a, b, va, vb); lately.push(good ? i : -1 - i); if (lately.length > 8) lately.shift();
      mood(w, (good ? 1 : -1) * int(w, 6, 13)); rel(a, b, good ? 35 : -45); mem(w, a, good ? `${b.n} aus ${vb.n} getroffen. Sie sind gar nicht so, sie sind nur müde.` : `Ärger mit ${b.n} aus ${vb.n}. Die Schummerlinge sagen, ich sei zu laut. ICH.`, 2); mem(w, b, good ? `${a.n} aus ${va.n} getroffen. Strandleute sind lauter als nötig, aber warm.` : `Ärger mit ${a.n} aus ${va.n}. Es war mittags. Mittags!`, 2);
      log(w, ch(w, .4) ? 2 : 1, x, good ? 'volk' : 'streit', [a, b], good ? vb : va);
    }
    if (w.t - q.t > 30 && ch(w, .04)) { // selten, aber gründlich: je besser die Laune, desto größer der Skandal
      const bad = ch(w, clamp(.5 + q.m / 160, .12, .88)), set = bad ? SCANDAL : WONDER, i = int(w, 0, set.length - 1), x = set[i](a, b, va, vb, q.mk) || set[1](a, b, va, vb);
      mood(w, bad ? -int(w, 28, 52) : int(w, 24, 42)); rel(a, b, bad ? -60 : 60); log(w, 3, x, bad ? 'streit' : 'volk', [a, b], va); mem(w, a, bad ? `Die Sache mit ${b.n} aus ${vb.n}. Ich rege mich nicht auf. Ich rege mich nur nie wieder ab.` : `${b.n} aus ${vb.n} hat etwas gut bei mir.`, 5); mem(w, b, bad ? `Die Sache mit ${a.n} aus ${va.n}. Wir haben sehr leise geschrien.` : `${a.n} aus ${va.n}. Ein guter Mensch, trotz der Uhrzeit.`, 5);
    }
    if (!q.mk && q.m > 24 && ch(w, .4)) {
      const [x, y] = pairs[0]; let at = null;
      for (const t of [.5, .44, .56, .38, .62, .3, .7]) for (const o of [0, 2, -2, 4, -4, 6, -6]) { const d = near(x, y) || 1, px = x.x + (y.x - x.x) * t - (y.z - x.z) / d * o, pz = x.z + (y.z - x.z) * t + (y.x - x.x) / d * o; if (!at && height(w.seed, px, pz) > .8 && slope(w.seed, px, pz) < .5 && w.v.every(v => slots(w, v).slice(0, v.h + 4).every(s => Math.hypot(s.x - px, s.z - pz) > 3.4))) at = { x: px, z: pz }; }
      if (at) { q.mk = { ...at, a: x.id, b: y.id, y: year(w.t) }; mood(w, 5); log(w, 3, `In der Dämmerung trafen sich Leute aus ${x.n} und ${y.n} auf halbem Weg und breiteten ihre Sachen aus: Heringe gegen Kerzen. Beide Seiten glauben, sie hätten die andere hereingelegt. Seitdem ist dort jeden Abend Dämmerungsmarkt.`, 'volk', [], y); sing(w, x, 'markt', { from: y.mu, o: y.n }); sing(w, y, 'markt', { from: x.mu, o: x.n }); }
    }
    if (q.m > 46 && w.t - q.fest > 200 && ch(w, .2)) {
      q.fest = w.t; for (let i = 0; i < 6; i++) rel(pick(w, ga), pick(w, gb), 45); mood(w, 4);
      log(w, 3, `Strandleute und Schummerlinge feierten zusammen in ${vb.n}. Die einen kamen zu früh, die anderen gingen zu spät, und dazwischen lag ungefähr eine Stunde, von der alle noch reden.`, 'volk', [], vb); sing(w, va, 'fest', { from: vb.mu, o: vb.n }); sing(w, vb, 'fest', { from: va.mu, o: va.n });
    }
    if (q.m < -36 && w.t - q.t > 60 && w.t - q.pax > 150 && ch(w, .3)) {
      q.war = { t: w.t, a: va.id, b: vb.id, n: 0 }; const mk = q.mk; q.mk = null;
      log(w, 3, `Krieg! ${L(a)} stellte in ${vb.n} einen Hahn auf. Das gilt dort als Kriegserklärung. Die Strandleute greifen seitdem mittags an, die Schummerlinge um Mitternacht. Man hat sich bisher nicht getroffen.${mk ? ' Der Dämmerungsmarkt bleibt geschlossen.' : ''}`, 'krieg', [a], vb); mem(w, a, 'Es war nur ein Hahn.', 7);
      sing(w, va, 'krieg', {}, 0); sing(w, vb, 'krieg', {}, 0);
    }
  }
  // Wie die beiden Völker gerade zueinander stehen, in einem Satz
  function standing(w) {
    const q = w.vk; if (!q) return null; const m = q.m;
    if (q.war) return { t: `Weckrufkrieg seit Jahr ${year(q.war.t)}`, x: `Die einen greifen mittags an, die anderen um Mitternacht. ${q.war.n ? `Gefallen: ${q.war.n}.` : 'Verluste: vor allem Schlaf.'}`, m };
    return { m, t: m > 45 ? 'Sehr befreundet' : m > 15 ? 'Befreundet' : m > -10 ? 'Man kennt sich' : m > -32 ? 'Man meidet sich' : 'Kurz vor dem ersten Hahn', x: m > 45 ? 'Man lässt füreinander ein Licht an. Oder aus.' : m > 15 ? 'Man leiht sich Eimer und bringt sie sogar zurück.' : m > -10 ? 'Man weiß voneinander. Mehr wollte bisher niemand wissen.' : m > -32 ? 'Man geht sich aus dem Weg. Das ist leicht, einer schläft immer.' : 'Man grüßt sich nur noch mit geschlossenen Fensterläden.' };
  }

  // ---------- Ein Monat ----------
  function tick(w) {
    use(w); w.t++; const mo = w.t % 12, winter = mo === 11 || mo < 2;
    const all = living(w), hill = all.filter(p => p.k).length, pop = all.length - hill, rooms = [Math.max(0, 1 - pop / (P ? 122 : 235)), Math.max(0, 1 - hill / 125)];
    for (const p of all) {
      if (!w.p[p.id]) continue;
      const am = w.t - p.b, a = am / 12, v = vill(w, p.v), T = p.a ? volk(p.a) : null;
      if (am === 168) p.j = int(w, 0, JOB.length - 1);
      let hz = a < 2 ? .0013 : a < 14 ? .00016 : a < 50 ? .0005 : .0011 * Math.exp((a - 55) / 8.5);
      if (v.q < .7 && winter) hz = hz * 2 + .0015;
      if (ch(w, hz)) { if (T) { die(w, p, satz(pick(w, a > 58 ? T.alt : T.mid), { p })); continue; } die(w, p, pick(w, a > 58 ? (p.k ? DEATH1_OLD : DEATH_OLD) : p.k ? DEATH1_MID : DEATH_MID)(p)); continue; }
      if (a < 14 && !w.p[p.mo] && !w.p[p.fa] && !p.ad && ch(w, .3)) { // Waisen bleiben nicht allein
        const c = all.filter(q => w.p[q.id] && q.v === p.v && q.pa && age(w, q) > 22); if (c.length) { const q = pick(w, c); p.ad = q.id; rel(p, q, 60); mem(w, p, `${q.n} hat mich aufgenommen.`, 6); mem(w, q, `${p.n} wohnt jetzt bei uns. Es ist lauter geworden und besser.`, 5); log(w, 1, `${L(q)} nahm das Waisenkind ${L(p)} auf.`, 'leben', [q, p], v); }
      }
      if (p.s === 'f' && p.pa && a >= 19 && a < 42) {
        const q = w.p[p.pa];
        if (q && q.s === 'm' && ch(w, .03 * rooms[k01(v)] * (v.q > 1.2 ? 1.4 : v.q < .7 ? .4 : 1))) {
          const two = k01(p) !== k01(q), c = person(w, { v: p.v, f: ch(w, .5) ? p.f : q.f, mo: p.id, fa: q.id, z: two || p.z || q.z ? (two || ch(w, .5) ? 1 : 0) : 0, ...(p.a || q.a ? { a: (p.a === q.a || w.nid & 1 ? p.a : q.a) || 0 } : {}) }); w.born++;
          if (ch(w, .5)) c.tr[0] = pick(w, ch(w, .5) ? p.tr : q.tr); if (c.tr[0] === c.tr[1]) c.tr[1] = pick(w, TK.filter(t => t !== c.tr[0]));
          rel(c, p, 70); rel(c, q, 70); mem(w, p, `${c.n} kam zur Welt.`, 4); mem(w, q, `${c.n} kam zur Welt.`, 4);
          if (two) { log(w, 1, `${L(c)} kam zur Welt, Kind von ${L(p)} und ${L(q)}. Halb Tag, halb Nacht, vollständig laut.`, 'geburt', [c, p, q], v); }
          else if (ch(w, .25)) log(w, 1, `${L(c)} kam zur Welt, Kind von ${L(p)} und ${L(q)}. ${pick(w, P ? P.geb : v.k ? ['Es schreit leise. Die Eltern sind sehr stolz.', 'Es kam im Dunkeln und war einverstanden.', 'Sehr kleine Füße, sehr große Augen.'] : ['Erste Worte stehen noch aus.', 'Sehr kleine Füße, sehr große Meinung.', 'Es schrie den Mond an, der Mond gab nach.', 'Alle sagen, es sehe aus wie die Ziege. Alle lügen.'])}`, 'geburt', [c, p, q], v);
        }
      }
      if (!p.pa && a >= 18 && a < 55 && ch(w, .022)) {
        const mix = w.vk && !w.vk.war && ch(w, clamp(.004 + w.vk.m / 7000, 0, .014)), far = ch(w, .16), c = all.filter(q => w.p[q.id] && q !== p && !q.pa && (mix ? k01(p) !== k01(q) : k01(p) === k01(q) && (far || q.v === p.v)) && Math.abs(q.b - p.b) < 170 && adult(w, q) && age(w, q) < 60 && likes(p, q) && likes(q, p) && !kin(w, p, q) && (p.r[q.id] || 0) > -40);
        if (c.length) { const q = pick(w, c); rel(p, q, 25 + 10 * p.tr.filter(t => q.tr.includes(t)).length); if (p.r[q.id] > 34 || ch(w, .5)) marry(w, p, q); }
      }
      if (p.pa && ch(w, .00035)) { const q = w.p[p.pa]; if (q) { p.pa = q.pa = 0; rel(p, q, -130); const y = pick(w, P ? P.why : WHY); mem(w, p, `${q.n} und ich sind getrennte Leute.`, 5); mem(w, q, `${p.n} und ich sind getrennte Leute.`, 5); log(w, 1, `${L(p)} und ${L(q)} haben sich getrennt${why2(y)}.`, 'liebe', [p, q], v); } }
    }
    const by = new Map(w.v.map(v => [v.id, []])); for (const p of living(w)) by.get(p.v)?.push(p);
    for (const v of w.v.slice()) {
      const folk = by.get(v.id).filter(p => p.v === v.id && w.p[p.id]), ad = folk.filter(p => adult(w, p));
      if (!folk.length) {
        const rest = m => m && { k: m.k, r: m.r, i: m.i, g: m.g, h: m.h.slice(-1), ...(m.fl ? { fl: m.fl } : {}) }, mu = rest(v.mu); w.gone.push({ n: v.n, x: v.x, z: v.z, y: year(w.t), k: k01(v), mu, ...(v.old ? { old: rest(v.old) } : {}) }); if (v.mv && mu && !(mu.fl && uebernimm(w, { n: v.n, id: v.id, mu: { ...mu, ...(v.mu.txt ? { txt: v.mu.txt } : {}) } }, vill(w, v.mv), 'geerbt'))) sing(w, vill(w, v.mv), 'leer', { o: v.n, from: mu });
        const old = w.gone.filter(g => g.mu); if (old.length > 6) { delete old[0].mu; delete old[0].old; }
        w.v = w.v.filter(q => q !== v); w.cul.forEach(c => { if (c.v === v.id) c.v = 0; }); log(w, 3, `In ${v.n} wohnt niemand mehr. ${P ? P.leer : v.k ? 'Eine Kerze hat man brennen lassen, für den Weg.' : 'Die Türen stehen offen, höflich wie immer.'}`, 'tod'); continue; }
      if (folk.length < 4 && w.v.some(q => q !== v && k01(q) === k01(v)) && ch(w, .05)) { const o = w.v.filter(q => q !== v && k01(q) === k01(v)).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))[0]; folk.forEach(p => { p.v = o.id; by.get(o.id).push(p); mem(w, p, `Wir haben ${v.n} verlassen. Ich habe das Licht ausgemacht.`, 6); }); v.lead = 0; v.mv = o.id; continue; }
      if (mo === 8) {
        v.q = .6 + rnd(w) * .9 + (w.bless > w.t ? .5 : 0) - Math.max(0, pop - 190) / 300; v.mix = Math.round(folk.filter(p => k01(p) !== k01(v)).length / folk.length * 10) / 10;
        if (v.q < .68 && w.t - (w.bad || -99) > 80) { w.bad = w.t; log(w, 2, `Die Ernte in ${v.n} ${pick(w, P ? P.karg : ['passte in eine Mütze', 'bestand aus einer Möhre und guten Vorsätzen', 'wurde gezählt statt gewogen'])}. Der Winter wird lang.`, 'not', [], v); sing(w, v, 'not', {}, 60); }
      }
      const want = Math.min(slots(w, v).length, Math.max(2, Math.ceil(folk.length / 3)));
      if (v.h < want && ch(w, w.t < 60 || (v.k && year(w.t) - v.y < 4) ? .9 : .25)) v.h++; else if (v.h > want + 2 && ch(w, .03)) v.h--;
      lead(w, v, ad);
      if (ad.length > 4 && ch(w, .012 + ad.length * .0008)) { const hot = ad.filter(p => has(p, 'jaehzornig') || has(p, 'stur') || has(p, 'neidisch')), a = pick(w, hot.length ? hot : ad), c = ad.filter(q => q !== a && q.f !== a.f && q.id !== a.pa); if (c.length) quarrel(w, a, pick(w, c), v); }
      if (ad.length > 2 && ch(w, .12)) { const a = pick(w, ad), b = pick(w, ad); if (a !== b) { rel(a, b, 22); if (ch(w, .15)) mem(w, a, `Mit ${b.n} am Feuer gesessen, bis es hell wurde.`, 2); } }
      if (ad.length && ch(w, .018)) { const p = pick(w, ad); log(w, 1, p.a ? satz(pick(w, volk(p.a).small), { p }) : pick(w, p.k ? SMALL1 : SMALL)(p), 'alltag', [p], v); }
      if (ad.length > 3 && ch(w, .0045)) murmur(w, v, ad);
      if (ad.length && v.mu && Song.cur(v.mu).m > v.mu.h[0].m && w.t - (v.mu.d ?? -999) > 84 && !(w.vk && w.vk.war) && ch(w, .016)) sing(w, v, 'licht', { p: pick(w, ad) }, 30); // Trauer vergeht: zurück zur Grundstimmung des Dorfs
      if (ch(w, folk.length > (P ? 33 : 46) ? .02 : folk.length > (P ? 22 : 30) && feuds(w).length ? .003 : 0)) {
        const fe = feuds(w).filter(f => ad.some(p => p.f === f.a) && ad.some(p => p.f === f.b))[0];
        const c = ad.filter(p => age(w, p) < 50 && (!fe || p.f === fe.a || p.f === fe.b)), p = c.find(p => has(p, 'mutig') || has(p, 'stur')) || (c.length && pick(w, c));
        if (p) found(w, p, fe ? 'streit' : 'eng', fe ? `weil ${pr(p).er} den Namen ${p.f === fe.a ? fe.b : fe.a} nicht mehr hören konnte` : 'weil man in der Schänke schon übereinander saß');
      }
    }
    for (const [k, f] of Object.entries(w.f)) {
      const [a, b] = k.split('|');
      if (!all.some(p => w.p[p.id] && p.f === a) || !all.some(p => w.p[p.id] && p.f === b)) { if (f.l >= 3) log(w, 2, `Der Streit zwischen ${a} und ${b} ist vorbei. Eine Seite ist ausgestorben und gilt als Verlierer.`, 'streit'); delete w.f[k]; }
      else if (f.l < 3 && w.t - f.last > 60) delete w.f[k];
      else if (f.l >= 3 && ch(w, .0045)) { log(w, 2, `Die Familien ${a} und ${b} haben sich versöhnt. ${pick(w, ['Niemand konnte sich an den Grund erinnern.', 'Es brauchte neun Kuchen und einen Vermittler aus Holz.', 'Beide Seiten feiern sich als Sieger.'])}`, 'streit'); delete w.f[k]; }
    }
    for (const l of w.leg.slice()) { if (!vill(w, l.v)) { if (!w.cul.some(c => c.l === l.id)) w.leg = w.leg.filter(q => q !== l); } else if (ch(w, l.dg >= 5 ? .0022 : .0105)) retell(w, l); }
    religion(w);
    peoples(w, hill); if (w.fl) wandern(w);
    if (pop < 14 && ch(w, .1)) {
      let v = w.v.find(v => !v.k); if (!v) { v = addVillage(w, 'erst'); v.mu = Song.first(w.a || 0, tune(w, v), year(w.t)); } const f = [pick(w, P ? P.fam : FAM), pick(w, FARF), pick(w, FARF)];
      for (let i = 0; i < 16; i++) person(w, { f: f[i % 3], v: v.id, k: 0, b: w.t - int(w, 220, 400) });
      log(w, 3, `Ein Schiff, das sich verfahren hatte, legte in ${v.n} an. Sechzehn Leute stiegen aus, um nach dem Weg zu fragen, und blieben.`, 'fremder', [], v);
    }
  }

  // ---------- Schicksal ----------
  const POWERS = { sturm: 6, strandgut: 6, fremder: 6, traum: 6, ernte: 12, finsternis: 12, flasche: 12 };
  const ready = (w, k) => (w.cd[k] || 0) <= w.t;
  const cool = (w, k) => { const d = POWERS[k]; return clamp(1 - ((w.cd[k] || 0) - w.t) / d, 0, 1); };
  const target = (w, id) => vill(w, id) || pick(w, w.v.filter(v => inV(w, v).length > 3).concat(w.v[0]));

  function fate(w, k, o = {}) {
    if (!ready(w, k) || !w.v.length) return null; use(w);
    const v = target(w, k === 'traum' ? (w.p[o.p] || {}).v : o.v), folk = inV(w, v), ad = folk.filter(p => adult(w, p)); if (!ad.length) return null;
    let e, at = { x: v.x, z: v.z };
    if (k === 'sturm') {
      const lost = Math.min(Math.max(1, v.h - 2), int(w, 1, 5)); v.h -= lost;
      const hero = ad.find(p => has(p, 'mutig')) || pick(w, ad), saved = int(w, 2, 6), fallen = [];
      for (let i = 0, n = int(w, 0, 3); i < n; i++) { const c = ad.filter(p => p !== hero && !fallen.includes(p)); if (c.length > 6) fallen.push(pick(w, c)); }
      const t = `Ein Sturm kam über ${v.n} und nahm ${lost === 1 ? 'ein Haus' : num(lost) + ' Häuser'} mit. ${L(hero)} hielt ${num(saved)} Leute fest, bis es vorbei war.${fallen.length ? ` ${v.k ? 'Der Wind' : 'Das Meer'} behielt ${list(fallen.map(L))}.` : ' Alle überlebten, nur ein Hut wird vermisst.'}`;
      e = log(w, 3, t, 'sturm', [hero, ...fallen], v); hero.ep = hero.s === 'm' ? 'der Standhafte' : 'die Standhafte';
      folk.slice(0, 60).forEach(p => mem(w, p, p === hero ? `Der Sturm. Ich habe nicht losgelassen.` : `Der große Sturm. ${hero.n} hat uns gehalten.`, 5));
      fallen.forEach(p => die(w, p, 'blieb im großen Sturm', true)); legend(w, 'sturm', v, { h: H(hero), n: saved }, t, 1.8); sing(w, v, 'sturm', { p: hero, t: v.k ? undefined : fallen.length ? 0 : 1 }, 3);
      if (w.vk && !w.vk.war && w.vk.m > 12 && !v.k) w.vk.help = { v: v.id, n: lost, t: w.t + 1 };
    } else if (k === 'strandgut') {
      const th = { g: o.o.g, n: String(o.o.n).replace(/[{}|<>]/g, '').slice(0, 28) }; if (o.o.adjn) th.adjn = 1;
      const p = pick(w, ad), b = beach(w, v.x, v.z); at = b;
      const did = has(p, 'gierig') ? `versteckte ${it(th, 'a')} sofort unter dem Bett, wo alle nachsahen` : has(p, 'fromm') ? `kniete vorsichtshalber nieder` : has(p, 'schlau') ? `untersuchte ${it(th, 'a')} drei Tage lang und weiß jetzt weniger als vorher` : has(p, 'feige') ? `warf einen Stein danach und lief weg` : has(p, 'lustig') ? `setzte ${it(th, 'a')} an den Esstisch und stellte ${it(th, 'a')} als Vetter vor` : `trug ${it(th, 'a')} ins Dorf, und seitdem wird diskutiert`;
      const t = `${L(p)} fand am Strand ${v.k ? 'unter' : 'von'} ${v.n} ${obj(th, 'a', false)}. Niemand weiß, wozu so etwas gut ist. ${Up(pr(p).er)} ${did}.`;
      e = log(w, 3, t, 'strandgut', [p], v); w.th.push({ ...th, v: v.id, x: b.x, z: b.z, y: year(w.t) }); if (w.th.length > 12) w.th.shift();
      p.ep = p.s === 'm' ? 'der Finder' : 'die Finderin'; mem(w, p, `Ich habe ${obj(th, 'a')} gefunden. Oder umgekehrt.`, 7); ad.filter(q => q !== p).slice(0, 25).forEach(q => mem(w, q, `${p.n} hat etwas am Strand gefunden. Ich sage: Das bringt Unglück.`, 2));
      legend(w, 'objekt', v, { h: H(p), n: int(w, 2, 5), o: { ...th } }, t, 2.4); sing(w, v, 'strandgut', { p }, 3);
    } else if (k === 'flasche') {
      // o.f = { n Titel, a Absender, o Original, v Dorffassung, t eigener Text, r Grundton }, fertig aus flasche.js
      const f = o.f, F = w.fl || []; if (!f || !f.v || !v.mu) return null; const alt = weicht(w); if (alt === false) return null; if (alt) F.splice(F.indexOf(alt), 1);
      const p = ad.find(p => has(p, 'lustig') || has(p, 'vertraeumt')) || pick(w, ad), b = beach(w, v.x, v.z), sauber = (x, n, e) => String(x || '').replace(/[{}|<>]/g, '').trim().slice(0, n) || e; at = b;
      const id = w.nid++, titel = sauber(f.n, 42, 'Ohne Titel'), von = sauber(f.a, 32, 'Niemand'), h = H(p);
      const did = has(p, 'faul') ? 'sang nur die langen Töne' : has(p, 'eitel') ? 'verbeugte sich vorher und nachher' : has(p, 'schlau') ? 'behauptete, das stehe da so' : has(p, 'feige') ? 'sang es erst der Tür vor und dann den Leuten' : has(p, 'lustig') ? 'sang es, bis alle mitsangen, damit es aufhört' : 'sang es am Abend vor, und niemand ging nach Hause';
      const t = `${L(p)} fand am Strand ${v.k ? 'unter' : 'von'} ${v.n} eine Flasche. Kein Wein darin, nur Noten: „${titel}“, von ${von}. ${Up(pr(p).er)} ${did}.`;
      e = log(w, 3, t, 'flasche', [p], v); w.th.push({ g: 'f', n: 'Flasche', fl: id, v: v.id, x: b.x, z: b.z, y: year(w.t) }); if (w.th.length > 12) w.th.shift();
      p.ep = p.s === 'm' ? 'der Flaschenleser' : 'die Flaschenleserin'; mem(w, p, 'Eine Flasche. Kein Wein, nur Punkte auf Linien. Ich habe die Punkte gesungen.', 7); ad.filter(q => q !== p).slice(0, 25).forEach(q => mem(w, q, `${p.n} hat ein Lied aus dem Meer geholt. Ich kann es schon, und ich werde es nicht mehr los.`, 3));
      legend(w, 'flasche', v, { h, n: int(w, 2, 5), a: von }, t, 2.2).fl = id;
      if (!v.mu.fl) v.old = v.mu; v.mu = Song.flasche(w.a || k01(v), f.v, tune(w, v), year(w.t), { r: v.k || w.a ? v.old.r : f.r, i: v.old.i, fl: id, n: p.n, s: p.s, t: f.t }); v.mu.t = w.t;
      F.push({ id, n: titel, a: von, y: year(w.t), t0: w.t, v: v.id, vn: v.n, k: v.mu.k, by: p.n, o: f.o, ...(f.t ? { tx: f.t } : {}), h: [] }); w.fl = F; ablage(w, v, 'flasche'); log(w, 1, `Das Lied von ${v.n}: ${Song.cur(v.mu).c}`, 'lied', [p], v);
    } else if (k === 'fremder') {
      const [n, s] = pick(w, FAR), b = beach(w, v.x, v.z); at = b;
      const past = pick(w, ['behauptet, aus einer Stadt zu kommen, in der es nur Treppen gibt', 'war Zirkusdirektor und vermisst vor allem den Bären', 'spricht im Schlaf mit einer gewissen Dorothea', 'zahlt mit Knöpfen und erwartet Wechselgeld', 'sagt, das Festland sei „vorübergehend geschlossen“', 'war einmal berühmt, möchte aber nicht sagen, wofür']).replace('Zirkusdirektor', s === 'm' ? 'Zirkusdirektor' : 'Zirkusdirektorin');
      const p = person(w, { n, s, f: pick(w, FARF), v: v.id, k: 0, ...(P ? { a: 0 } : {}), b: w.t - int(w, 240, 470), x: past }); p.ep = s === 'm' ? 'der Fremde' : 'die Fremde';
      mem(w, p, 'Kaltes Wasser, dann Sand, dann Suppe.', 8);
      const t = `${v.k ? 'Unterhalb von' : 'Bei'} ${v.n} wurde jemand an Land gespült: ${L(p)}, ${age(w, p)} Jahre alt, sehr nass. ${Up(pr(p).er)} ${past}.`;
      e = log(w, 3, t, 'fremder', [p], v); legend(w, 'fremder', v, { h: H(p), n: int(w, 2, 7) }, t, 1.7); sing(w, v, 'fremder', { p }, 3);
    } else if (k === 'ernte') {
      w.bless = w.t + 12; const p = ad.find(p => p.j === 2 || p.j === 3) || pick(w, ad), n = int(w, 2, 4); w.v.forEach(q => q.q = Math.max(q.q, 1.35));
      const t = `Es regnete genau dann, wenn alle schliefen. In ${v.n} erntete ${L(p)} einen Kürbis, so schwer wie ${num(n)} Ziegen. Man hat nachgewogen, die Ziegen sind verstimmt.`;
      e = log(w, 3, t, 'ernte', [p], v); mem(w, p, 'Der Kürbis. Ich habe ihm einen Namen gegeben, aber ich verrate ihn nicht.', 6); legend(w, 'ernte', v, { h: H(p), n }, t, 1.5); sing(w, v, 'ernte', { p }, 3); if (w.vk && !w.vk.war) mood(w, 5);
    } else if (k === 'finsternis') {
      const p = ad.find(p => has(p, 'mutig') || has(p, 'schlau')) || pick(w, ad), n = int(w, 3, 9), sc = ad.find(q => has(q, 'feige') && q !== p);
      const t = v.k ? `Mitten am Tag ging die Sonne aus. In ${v.n} kamen alle vor die Tür, trugen Tische hinaus und feierten. ${L(p)} hielt eine Rede. Sie bestand aus dem Wort „Endlich“. Nach einer Weile kam das Licht wieder, und man ging enttäuscht ins Bett.` : `Mitten am Tag ging die Sonne aus. In ${v.n} zündete ${L(p)} als Einzige${p.s === 'm' ? 'r' : ''} eine Laterne an.${sc ? ` ${L(sc)} vergrub vorsorglich ${pr(sc).seine} Ersparnisse und findet sie seitdem nicht.` : ''} Nach einer Weile kam das Licht wieder und tat, als wäre nichts gewesen.`;
      e = log(w, 3, t, 'finsternis', sc && !v.k ? [p, sc] : [p], v); shuffle(w, living(w)).slice(0, 120).forEach(q => mem(w, q, q.k ? 'Die Sonne ging aus. Es war der schönste Mittag meines Lebens.' : 'Die Sonne ging aus. Ich habe Versprechen gemacht, die ich nicht halten werde.', 4)); p.ep = p.s === 'm' ? 'der Lichtbringer' : 'die Lichtbringerin';
      legend(w, 'finsternis', v, { h: H(p), n }, t, 2); sing(w, v, 'dunkel', { p }, 3);
      if (w.vk && w.vk.war) peace(w, () => 'Als die Sonne ausging, waren zum ersten Mal beide Heere gleichzeitig wach. Man sah sich an, stellte sich vor und fand, dass der Krieg damit erledigt sei.', [], 12);
      else if (w.vk && w.vk.m > 10) { mood(w, 14); log(w, 2, 'Als es mittags dunkel wurde, kamen die Schummerlinge mit Laternen und brachten alle Strandleute nach Hause. Zwei wohnen seitdem in einem falschen, aber besseren Haus.', 'volk', [], v); }
      else if (w.vk && w.vk.m < -10) { mood(w, -10); log(w, 2, 'Die Strandleute glauben, die Schummerlinge hätten die Sonne ausgemacht. Die Schummerlinge bestreiten das, klingen dabei aber geschmeichelt.', 'streit', [], v); }
    } else if (k === 'traum') {
      const p = w.p[o.p]; if (!p || !adult(w, p)) return null; let t;
      mem(w, p, 'Ein Traum, der sich anfühlte wie ein Befehl.', 7);
      if (o.d === 'fort') {
        const nv = inV(w, v).length > 7 && found(w, p, 'traum', 'weil ein Traum es verlangt hatte');
        if (nv) { e = w.log[w.log.length - 1]; at = { x: nv.x, z: nv.z }; w.cd[k] = w.t + POWERS[k]; return { e, at }; }
        t = `${L(p)} träumte, ${pr(p).er} müsse fortgehen. ${Up(pr(p).er)} ging einmal um die Insel, fand keinen freien Platz und kam zum Abendessen zurück.`;
      } else if (o.d === 'friede' && w.vk && w.vk.war) {
        p.ep = p.s === 'm' ? 'der Friedensstifter' : 'die Friedensstifterin'; e = peace(w, () => `${L(p)} träumte vom Frieden, stellte sich in der Dämmerung zwischen die Heere und schlug vor, erst einmal auszuschlafen. Der Krieg ist vorbei.`, [p], 8); w.cd[k] = w.t + POWERS[k]; return { e, at };
      } else if (o.d === 'friede') {
        const f = feuds(w).find(f => f.a === p.f || f.b === p.f) || feuds(w)[0];
        if (f) { delete w.f[f.k]; t = `${L(p)} träumte vom Frieden und lud die Familien ${f.a} und ${f.b} zum Essen. Seit Jahr ${f.y} hatte man geschwiegen${why2(f.why)}. Jetzt redet man wieder, leider alle gleichzeitig.`; p.ep = p.s === 'm' ? 'der Friedensstifter' : 'die Friedensstifterin'; }
        else t = `${L(p)} träumte vom Frieden, aber es stritt gerade niemand. ${Up(pr(p).er)} war etwas enttäuscht.`;
      } else if (o.d === 'bauen') {
        const s = slots(w, v), q = s[s.length - 1] || at, kind = w.mon.length % 3; w.mon.push({ v: v.id, x: q.x, z: q.z, y: year(w.t), by: full(p), k: kind }); if (w.mon.length > 9) w.mon.shift(); at = q;
        t = `${L(p)} träumte von ${['einem Turm', 'einem steinernen Tor', 'einem riesigen Stuhl'][kind]} und baute ${['ihn', 'es', 'ihn'][kind]}. ${['Er ist hoch, etwas schief und hat keine Tür.', 'Es führt von einer Wiese auf dieselbe Wiese.', 'Niemand ist groß genug, darauf zu sitzen. Noch nicht.'][kind]}`; p.ep = p.s === 'm' ? 'der Baumeister' : 'die Baumeisterin';
      } else {
        const c = living(w).filter(q => q !== p && !q.pa && adult(w, q) && Math.abs(q.b - p.b) < 200 && likes(p, q) && likes(q, p) && !kin(w, p, q));
        if (!p.pa && c.length) { const q = c.find(q => w.f[fkey(p.f, q.f)]?.l >= 3) || (ch(w, .4) && c.find(q => k01(q) !== k01(p))) || pick(w, c); marry(w, p, q, `${L(p)} träumte von ${L(q)}, ging am Morgen hin und sagte es. ${Lk(q)} hatte dasselbe geträumt. Das Dorf findet das verdächtig.`); e = w.log[w.log.length - 1]; const l = legend(w, 'traum', vill(w, p.v), { h: H(p), n: int(w, 2, 5) }, e.x, 1.3); w.cd[k] = w.t + POWERS[k]; return { e, at }; }
        t = p.pa && w.p[p.pa] ? `${L(p)} träumte von der großen Liebe, wachte neben ${Lk(w.p[p.pa])} auf und war erleichtert.` : `${L(p)} träumte von der großen Liebe. Sie ist noch nicht auf dieser Insel.`;
      }
      e = log(w, 3, t, 'traum', [p], v); legend(w, 'traum', v, { h: H(p), n: int(w, 2, 5) }, t, 1.5);
    }
    w.cd[k] = w.t + POWERS[k];
    return { e, at };
  }

  // ---------- Auskunft ----------
  // Landgang: Wer oben zusieht, geht an Land und redet mit p. Zusehen ändert nichts, reden schon. o: n Name, f erste Frage
  function besuch(w, p, o = {}) {
    use(w);
    const v = vill(w, p.v), y = year(w.t), g = w.gast || (w.gast = { n: 'Niemand', y, k: {}, d: {} }), rein = s => plain(String(s || '')).replace(/[{}|<>„“"]/g, '').replace(/\s+/g, ' ').trim(); if (o.n) g.n = rein(o.n).slice(0, 18) || 'Niemand'; if (!v || !w.p[p.id]) return g;
    const da = g.k[p.id], f = rein(o.f).slice(0, 90), d = g.d[v.id] || (g.d[v.id] = []), vor = d[d.length - 1], erst = vor !== w.t; if (da && da.t === w.t) return g; g.k[p.id] = { t: w.t, y, n: (da ? da.n : 0) + 1, f: f || (da ? da.f : '') }; const ks = Object.keys(g.k); if (ks.length > 70) for (const i of ks) if (!w.p[i]) delete g.k[i];
    mem(w, p, da ? pick(w, [`${g.n} war wieder da und keinen Tag älter. Ich habe so getan, als wäre das normal.`, `${g.n} stand wieder vor mir. ${y - da.y > 4 ? 'Ich habe Falten bekommen, der Besuch nicht.' : 'Diesmal hatte ich bessere Antworten.'}`]) : f ? pick(w, [`${g.n} kam vom Meer und fragte: „${f}“ Ich habe geantwortet, so gut es ging.`, `Jemand namens ${g.n} wollte wissen: „${f}“ Seitdem denke ich darüber nach.`]) : `${g.n} kam vom Meer, hörte mir zu und ging wieder. Das macht hier sonst niemand.`, 5);
    if (erst) {
      d.push(w.t); if (d.length > 12) d.shift(); let l = w.leg.find(l => l.ty === 'besuch' && l.v === v.id);
      log(w, 2, vor === undefined ? pick(w, [`${g.n} kam in ${v.n} an Land, redete mit ${L(p)} und ging wieder. Man hat vergessen zu fragen, woher.`, `Ein Boot lag am Strand von ${v.n}. ${g.n} stieg aus und stellte ${L(p)} Fragen. Das Boot hatte keine Ruder und keine Eile.`]) : `Nach ${y - year(vor) > 1 ? num(y - year(vor)) + ' Jahren' : 'kurzer Zeit'} war ${g.n} wieder in ${v.n}, keinen Tag älter. ${L(p)} fand das unhöflich.`, 'besuch', [p], v);
      if (!l) legend(w, 'besuch', v, { h: { n: g.n, s: 'm' }, n: 2 }, `${g.n} ging im Jahr ${y} in ${v.n} an Land und redete mit ${full(p)}${f ? `. Die erste Frage war: „${f}“` : '.'}`, 1.7); else { l.pow += .5; l.imp = Math.min(3, l.imp + .2); if (l.s.n < 900) l.s.n += 2; }
    }
    return g;
  }

  function thought(w, p) {
    const a = age(w, p), v = vill(w, p.v), s = w.p[p.pa], worst = Object.entries(p.r).filter(([i]) => w.p[i]).sort((x, y) => x[1] - y[1])[0], o = [];
    if (a < 3) return 'Ba.';
    use(w); const T = volk(p.a); if (T) o.push(...(a < 14 ? T.kind : T.denk), ...(a > 60 ? T.greis : [])); else if (p.k && a < 14) o.push('Im Dunkeln habe ich keine Angst. Nur im Hellen.', 'Ich habe einen Stein gefunden. Er war schon wach.', 'Warum ist oben kein Deckel drauf?', 'Ich kann schon ganz leise schreien.');
    else if (p.k) o.push('Schon wieder hell.', 'Wer hat da geatmet?', 'Die Sonne ist auch nur eine Lampe ohne Manieren.', 'Psst.', 'Im Berg war das Wetter besser. Es gab keins.', 'Noch fünf Minuten. Oder Jahre.');
    else if (a < 14) o.push('Wenn ich groß bin, werde ich ein Wal.', 'Warum ist das Meer so nass?', 'Ich habe einen Stein gefunden. Er heißt Jürgen.', 'Ich war das nicht.');
    else o.push('Hering. Schon wieder Hering.', 'Morgen fange ich wirklich an.', 'Irgendwo hinter dem Wasser muss doch etwas sein.', 'Hat gerade jemand meinen Namen gesagt?');
    if (s) o.push(`${s.n} schnarcht. Ich würde es vermissen.`, `Ob ${s.n} den Kuchen bemerkt hat?`);
    if (a > 13 && !s) o.push('Allein ist man wenigstens in guter Gesellschaft.');
    if (worst && worst[1] < -30) o.push(`${w.p[worst[0]].n} grüßt schon wieder so komisch.`, `Ich habe ${w.p[worst[0]].n} verziehen. Fast. Nein.`);
    if (p.z) o.push('Morgens bin ich müde, abends auch. Dazwischen habe ich zwei Sprachen.', 'Ich darf bei beiden am Tisch sitzen. Es gibt zweimal Suppe.');
    if (w.vk && !p.k && a > 13) o.push(w.vk.war ? 'Heute Nacht schlafe ich mit einem Schuh. Den bekommen sie nicht.' : w.vk.m > 15 ? 'Heute Nacht hat jemand meinen Zaun gestrichen. Schon wieder.' : 'Die Schummerlinge haben heute Nacht wieder geflüstert. Laut.');
    if (p.k && a > 13) o.push(w.vk && w.vk.war ? 'Ich habe geträumt, es kräht.' : 'Die Strandleute lachen am Tag. Man hört es bis in den Traum.'); if (v && k01(v) !== k01(p)) o.push(p.k ? 'Hier schlafen nachts alle. Es ist himmlisch.' : 'Tagsüber ist es hier sehr ruhig. Ich rede viel mit der Tür.');
    if (a > 60) o.push(...(p.k ? ['Früher war die Nacht länger.', 'Ich kannte dieses Dorf, als es noch ein Stein war.'] : []), 'Früher war der Wind höflicher.', 'Ich kannte dieses Dorf, als es noch ein Zelt war.');
    if (has(p, 'gierig')) o.push('Meins.'); if (has(p, 'fromm')) o.push('Jemand schaut zu. Hallo, Jemand.'); if (has(p, 'misstrauisch')) o.push('Diese Möwe war gestern auch schon da.');
    if (has(p, 'vertraeumt')) o.push('Die Wolke dort sieht aus wie eine andere Wolke.'); if (has(p, 'faul')) o.push('Sitzen ist auch eine Arbeit.'); if (has(p, 'eitel')) o.push('Der Teich hatte heute Glück.');
    if (v && v.goat) o.push(P ? 'Unser Oberhaupt hat mich lange angesehen. Ich habe alles zugegeben.' : v.k ? 'Die Eule hat mich angesehen. Ich habe alles zugegeben.' : 'Die Ziege regiert besser als erwartet.'); if (v && v.q < .7) o.push('Ich habe von Brot geträumt. Es hat gewunken.');
    if (v && v.mu && v.mu.fl && a > 8) o.push('Dieses Lied geht mir nicht mehr aus dem Kopf. Vorher war es in einer Flasche.', p.k ? 'Die Flasche war leer. Jetzt sind wir voll davon.' : 'Ich habe auch eine Flasche ins Meer geworfen. Zurück kam Kohl.');
    if (w.gast && a > 5) { const l = w.leg.find(l => l.ty === 'besuch' && l.v === p.v); if (w.gast.k[p.id]) o.push(`Ob ${w.gast.n} wiederkommt? Ich hätte jetzt eine bessere Antwort.`); if (l) o.push('Schaut da oben gerade jemand zu? Ich habe die Haare nicht gemacht.'); }
    if (w.t - (w.cd.finsternis || -99) + 12 < 24) o.push('Ich zähle jetzt jeden Abend die Sonne nach.');
    return o[Math.floor(Math.random() * o.length)];
  }
  // Das regierende Tier mit Artikel. fall: n die Ziege, d der Ziege, a die Ziege; dem Schneehasen, nicht dem Schneehase
  const tier = (w, v, fall = 'n') => { const q = volk(w.a), n = q ? q.tier.n : v.k ? 'Eule' : 'Ziege'; return (q ? q.tier.g : 'f') === 'f' ? (fall === 'd' ? 'der ' : 'die ') + n : { n: 'der ', d: 'dem ', a: 'den ' }[fall] + n + (fall !== 'n' && n.endsWith('e') ? 'n' : ''); };
  const ruler = (w, v) => v.goat ? { goat: v.goat.n, t: volk(w.a) ? volk(w.a).tier.n : v.k ? 'Eule' : 'Ziege' } : w.p[v.lead] ? { p: w.p[v.lead], t: v.king ? (w.p[v.lead].s === 'm' ? 'König' : 'Königin') : 'Oberhaupt' } : null;

  // Eine fertige Welt mit Vorgeschichte: Generationen vor der Ankunft des Spielers
  function begin(seed, name) { const w = create(seed, name); for (let i = 0; i < 12 * 38 + 5; i++) tick(w); w.next = 0; return w; }

  // Ältere gespeicherte Inseln nachrüsten: Lieder für die Dörfer und ein Termin für die Tür im Berg
  function heal(w, ahead = 0) {
    if (w.tor === undefined) { w.vk = null; w.tor = w.t + ahead + 3; while (w.tor % 12 !== 11) w.tor++; }
    const vs = w.v.slice().sort((a, b) => a.y - b.y || a.id - b.id);
    vs.forEach((v, i) => {
      if (v.mu) return; const from = vs.slice(0, i).filter(q => k01(q) === k01(v)).sort((a, b) => near(a, v) - near(b, v))[0], l = w.leg.find(l => l.v === v.id && l.ty === 'gruendung'), h = l && l.s.h;
      const kind = VN.streit.includes(v.n) ? 'streit' : VN.traum.includes(v.n) && h ? 'traum' : 'eng'; v.mu = from ? Song.inherit(from.mu, kind, tune(w, v), v.y, { n: h && h.n, s: h && h.s, o: from.n }) : Song.first(k01(v), tune(w, v), v.y, 'alt', { r: deep(w) });
    });
    return w;
  }

  const lib = { rnd, pick, ch, int, clamp, log, mem, rel, person, legend, stufe, H, L, Lk, Up, list, tune, uebernimm, marry, die, inherit: Song.inherit, addVillage, cols: 5 };
  return { tier, lib, use, volk, satz, FORM, noise: fbm, VOLK, k01, quote, gate, peak, heal, standing, flasche, singt, weicht, FLASCHEN, sing, mine, create, begin, tick, besuch, fate, ready, cool, POWERS, THINGS, TR, height, slope, slots, beach, age, year, full, job, plain, living, inV, vill, any, adult, feuds, thought, ruler, cultOf, obj, pr, num, hash, fleck: noise, LADDER };
})(typeof module !== 'undefined' ? require('./song.js') : Song, typeof module !== 'undefined' ? require('./voelker.js') : typeof Voelker !== 'undefined' ? Voelker : null);
if (typeof module !== 'undefined') module.exports = Sim;
