// Pakker en mp3 ind i js/, så musikken også virker ved dobbeltklik på index.html. Sidste ord er main eller mission:
//   node tools/pak-musik.js "Music/P-Runners - Main theme.mp3" main
//   node tools/pak-musik.js "Music/P-Runners - Mission theme.mp3" mission
const fs = require('fs'), path = require('path');
const [, , file, name] = process.argv, FILES = { main: 'main-theme.js', mission: 'theme.js' };
if (!FILES[name]) throw Error('Skriv main eller mission til sidst');
const out = path.join(__dirname, '..', 'js', FILES[name]);
fs.writeFileSync(out, `// Lavet af tools/pak-musik.js. Ret ikke i filen i hånden.\nG.audio.theme('${fs.readFileSync(file).toString('base64')}', '${name}');\n`);
console.log('Skrev', out);
