// Baut dist/schach-analyse.html: alles in einer Datei, zum Hosten (z. B. GitHub Pages) oder lokalen Öffnen.
const fs = require('fs'); let h = fs.readFileSync(__dirname + '/index.html', 'utf8');
h = h.replace(/<script src="([\w.]+)"[^>]*><\/script>/g, (_, f) => '<script>' + fs.readFileSync(__dirname + '/' + f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
h = h.replace('<link rel="stylesheet" href="fonts.css">', () => '<style>' + fs.readFileSync(__dirname + '/fonts.css', 'utf8') + '</style>');
fs.mkdirSync(__dirname + '/dist', { recursive: true }); fs.writeFileSync(__dirname + '/dist/schach-analyse.html', h); console.log((h.length / 1e6).toFixed(2) + ' MB');
