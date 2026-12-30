// Lægger spillet på GitHub med GitHub CLI (gh). Git behøves ikke.
//   node tools/udgiv.js "Hvad er ændret"
// Kun filerne på listen her kommer med. Mappen Music bliver altid på computeren.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const REPO = 'p-runners-stories', SEND = ['index.html', 'manifest.json', 'README.md', '.gitignore', 'assets', 'css', 'js', '3d-sandkasse', 'tools'];
const root = path.join(__dirname, '..'), message = process.argv[2] || 'Opdater spillet';
const local = path.join(process.env.ProgramFiles || '', 'GitHub CLI', 'gh.exe'), exe = fs.existsSync(local) ? local : 'gh';
const gh = (args, body) => execFileSync(exe, args, { input: body && JSON.stringify(body), encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] });
const api = (url, method = 'GET', body) => JSON.parse(gh(['api', url, '-X', method, ...(body ? ['--input', '-'] : [])], body));

const list = p => fs.statSync(path.join(root, p)).isDirectory() ? fs.readdirSync(path.join(root, p)).flatMap(f => list(p + '/' + f)) : [p];
const files = SEND.filter(p => fs.existsSync(path.join(root, p))).flatMap(list);
const me = api('user'), repo = `repos/${me.login}/${REPO}`, author = { name: me.login, email: `${me.id}+${me.login}@users.noreply.github.com` }; // skjuler din e-mail
const head = api(`${repo}/git/ref/heads/main`).object.sha, base = api(`${repo}/git/commits/${head}`).tree.sha;
const online = new Map(api(`${repo}/git/trees/${base}?recursive=1`).tree.filter(t => t.type === 'blob').map(t => [t.path, t.sha]));

let sent = 0;
const tree = files.map(p => {
  const data = fs.readFileSync(path.join(root, p));
  const sha = crypto.createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex'); // samme nummer som GitHub giver filen
  if (online.get(p) !== sha) { api(`${repo}/git/blobs`, 'POST', { content: data.toString('base64'), encoding: 'base64' }); sent++; }
  return { path: p, mode: '100644', type: 'blob', sha };
});
const gone = [...online.keys()].filter(p => !files.includes(p));
if (!sent && !gone.length) { console.log('Alt er allerede lagt op.'); process.exit(); }
const next = api(`${repo}/git/trees`, 'POST', { tree }).sha;
const commit = api(`${repo}/git/commits`, 'POST', { message, tree: next, parents: [head], author, committer: author }).sha;
api(`${repo}/git/refs/heads/main`, 'PATCH', { sha: commit });
console.log(`Lagt op: ${sent} nye eller ændrede filer, ${gone.length} fjernet, ${files.length} i alt.`);
