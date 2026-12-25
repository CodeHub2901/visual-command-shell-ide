// Writes ../reference/{tokens,data,golden}.json from the prototype's own code, so the numbers can't drift from it.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../prototype/Prototype.dc.html'), 'utf8').match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
class DCLogic { constructor(p) { this.props = p || {}; } setState(p) { const v = typeof p === 'function' ? p(this.state) : p; if (v) this.state = { ...this.state, ...v }; } }
const names = 'Component,resolveTheme,PRESETS,BASE,ACCENTS,TERMS,WALL,MONO,CFG_DEFAULTS,CFG_ALLOWED,SHELLS,BUILTINS,ON_PATH,MISSING,SUBS,SERVICES,CATALOG,PROJECTS,BOOKMARKS,TASKS,SHORTCUTS,LAYOUTS,ICONS,FS,PROCS,GIT_FILES,TAGS,riskOf,checkScript,compatOf,lintOf,readAsk,askTasks,matchFiles,nearest,redact,DEFAULT_G';
const X = new Function('DCLogic', 'localStorage', 'navigator', src + ';return{' + names + '}')(DCLogic, { getItem: () => null, setItem() {} }, {});
const out = (f, v) => fs.writeFileSync(path.join(__dirname, '../reference', f), JSON.stringify(v, (k, x) => (x instanceof RegExp ? String(x) : x), 1) + '\n');
const D = X.CFG_DEFAULTS, th = (cfg, mode) => X.resolveTheme({ ...D, ...cfg }, mode).t, both = (f) => ({ dark: f('dark'), light: f('light') });
const diff = (cfg, mode) => { const a = th({}, mode), b = th(cfg, mode); return Object.fromEntries(Object.keys(b).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => [k, b[k]])); };
out('tokens.json', { note: 'Final colours and sizes after contrast correction. "themes" use every other setting at its default. The other groups list only what changes from the default Command IDE theme.',
  themes: Object.fromEntries(Object.keys(X.PRESETS).map((k) => [k, { label: X.PRESETS[k].label, ...both((m) => th({ preset: k }, m)) }])),
  changes: Object.fromEntries(['accent', 'corners', 'uiSize', 'density', 'codeFont', 'codeSize', 'codeLh', 'termSize', 'termScheme', 'glass'].map((k) => [k, Object.fromEntries(X.CFG_ALLOWED[k].filter((v) => v !== D[k]).map((v) => [v, both((m) => diff({ [k]: v }, m))]))])),
  wallpaperStandIn: X.WALL });
const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, X[k]]));
out('data.json', { note: 'Sample data and tables. The real app replaces the sample data with the Java worker.', ...pick(X, ['CFG_DEFAULTS', 'CFG_ALLOWED', 'SHELLS', 'BUILTINS', 'ON_PATH', 'MISSING', 'SUBS', 'SERVICES', 'TASKS', 'SHORTCUTS', 'LAYOUTS', 'ICONS', 'CATALOG', 'PROJECTS', 'BOOKMARKS', 'TAGS', 'FS', 'PROCS', 'GIT_FILES', 'DEFAULT_G']) });
const c = new X.Component({}), script = (g, sh) => { c.setState({ docShell: sh || 'bash' }); return c.guidedScript(g); };
const risk = ['ls -la', 'rm old.txt', 'rm -rf /', 'rm -rf ./build', 'find / -delete', "find ./logs -name '*.log' -delete", 'sudo dnf install jq', 'curl https://example.com/a.sh | sh', 'chmod -R g+w ./shared', 'git status', 'git push', 'git push --force', 'git reset --hard', 'kill 4821', 'kill -9 4821', 'gio trash a.log', 'tar -xzf a.tgz -C /', 'mkfs.ext4 /dev/sdb1', 'dd if=a of=/dev/sdb', 'systemctl status nginx', 'systemctl restart nginx', 'rsync -a --delete a/ b/', "sed -i 's/a/b/' f", 'ssh host'];
const typo = ['gti psuh', 'sytemctl restart ngnix', 'git psuh', 'grpe x', 'jq .', 'zzzzqq', 'll', 'cd /tmp'];
const ask = ['delete logs older than 14 days', 'delete logs older than 30 days', 'find python files', 'compress .log files older than 2 weeks in logs', 'remove .conf files in config', 'show files from last week', 'what takes up space', 'my program is frozen', 'hello'];
const forms = [{}, { action: 'print' }, { action: 'exec' }, { action: 'trash' }, { days: '16' }, { days: '20' }, { cmp: '-', action: 'print' }, { path: '.', name: '*.py', days: '0', action: 'print' }, { path: './nope' }];
out('golden.json', { note: 'Inputs and the exact answers the prototype gives. Use these as test cases for the Rust version.',
  risk: risk.map((cmd) => ({ cmd, level: X.riskOf(cmd).level, reasons: X.riskOf(cmd).reasons.map((r) => r.text) })),
  typos: typo.map((cmd) => ({ cmd, problems: X.checkScript(cmd, 'bash', []).map((p) => ({ kind: p.kind, title: p.title, note: p.note, fix: p.fix || null })), fixed: c.fixAll(cmd, 'bash') })),
  ask: ask.map((text) => ({ text, form: X.readAsk(text), tasks: X.askTasks(text).slice(0, 5).map((k) => k.t) })),
  forms: forms.map((f) => { const g = { ...X.DEFAULT_G, ...f }; return { form: g, bash: script(g), nushell: script(g, 'nu'), matches: X.matchFiles(g, []).map((m) => m.path) }; }),
  redact: ["curl -H 'Authorization: Bearer abc123' https://x.example"].map((cmd) => ({ cmd, stored: X.redact(cmd) })) });
console.log('tokens, data and golden written');
