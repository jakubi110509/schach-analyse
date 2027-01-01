// Baut dist/schach-analyse.html: alles in einer Datei, zum Hosten (z. B. GitHub Pages) oder lokalen Öffnen.
const fs = require('fs'); let h = fs.readFileSync(__dirname + '/index.html', 'utf8');
// Versionsstempel: Prüfsumme aller Dateien, damit der Browser nach einem Update nichts Altes behält
const files = [...h.matchAll(/(?:src|href)="([\w.]+\.(?:js|css))(?:\?v=\w+)?"/g)].map(m => m[1]), sum = require('crypto').createHash('sha256');
sum.update(h.replace(/\?v=\w+|<meta name="build"[^>]*>\n?/g, '')); for (const f of files) sum.update(fs.readFileSync(__dirname + '/' + f)); const v = sum.digest('hex').slice(0, 8);
h = h.replace(/<meta name="build"[^>]*>\n?/, '').replace('<meta name="viewport"', `<meta name="build" content="${v}">\n<meta name="viewport"`).replace(/((?:src|href)="[\w.]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1?v=${v}"`);
fs.writeFileSync(__dirname + '/index.html', h); h = h.replace(/\?v=\w+"/g, '"');
h = h.replace(/<script src="([\w.]+)"[^>]*><\/script>/g, (_, f) => '<script>' + fs.readFileSync(__dirname + '/' + f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
h = h.replace('<link rel="stylesheet" href="fonts.css">', () => '<style>' + fs.readFileSync(__dirname + '/fonts.css', 'utf8') + '</style>');
fs.mkdirSync(__dirname + '/dist', { recursive: true }); fs.writeFileSync(__dirname + '/dist/schach-analyse.html', h); console.log((h.length / 1e6).toFixed(2) + ' MB');
