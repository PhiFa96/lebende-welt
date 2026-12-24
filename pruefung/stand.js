// Prüfstand: startet die Seite in einem Browser ohne Fenster und führt eine Prüfung aus dem Ordner seite/ aus.
// node pruefung/stand.js NAME PORT [ARGUMENTE]     Bilder und Töne landen in pruefung/ausgabe
// three und verovio kommen aus node_modules oder aus den Dateien in THREE_JS und VEROVIO_JS, sonst aus dem Netz wie auf der Seite selbst.
const { chromium } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path');
const D = path.join(__dirname, '..'), O = path.join(__dirname, 'ausgabe') + '/'; fs.mkdirSync(O, { recursive: true });
const TY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };
const [name, port, ...args] = process.argv.slice(2), da = (umgebung, paket) => [process.env[umgebung], path.join(D, 'node_modules', paket)].find(f => f && fs.existsSync(f));
const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url === '/' ? 'index.html' : q.url.split('?')[0])); if (!f.startsWith(D) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*' }); r.end(fs.readFileSync(f)); }).listen(+port);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), drei = da('THREE_JS', 'three/build/three.min.js'), vero = da('VEROVIO_JS', 'verovio/dist/verovio-toolkit-wasm.js');
  const mk = async (o, c = {}) => {
    const x = await b.newContext(o), p = await x.newPage(); p.fehler = [];
    p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|WebGL/i.test(m.text())) { p.fehler.push(m.text()); console.log(m.type(), m.text().slice(0, 400)); } }); p.on('pageerror', e => { if (!p.fehler.includes(e.message)) console.log('PAGEERR', e.stack.slice(0, 700)); p.fehler.push(e.message); });
    if (drei) await x.route('**/three.min.js', r => r.fulfill({ path: drei, contentType: 'text/javascript' }));
    if (c.ohneNoten) await x.route('**/verovio-toolkit-wasm.js', r => r.abort()); else if (vero) await x.route('**/verovio-toolkit-wasm.js', r => r.fulfill({ path: vero, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
    await x.route('**/css2?**', async r => { try { await r.continue(); } catch { r.abort(); } }); return p;
  };
  let schlecht = 0; try { await require(path.join(__dirname, 'seite', name + '.js'))({ b, mk, O, port: +port, args }); } catch (e) { schlecht = 1; console.log('ABBRUCH', e.stack.slice(0, 900)); } await b.close(); srv.close(); process.exitCode = schlecht;
})();
