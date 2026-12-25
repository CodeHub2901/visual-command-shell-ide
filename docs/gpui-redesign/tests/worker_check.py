"""Asks the real Java worker about the commands in golden.json and writes reference/worker.json.
Run `pnpm build:worker` first. Nothing is executed; the worker gets a throwaway data folder."""
import glob, json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '../../..')); REF = os.path.join(HERE, '../reference')
jars = sorted(glob.glob(os.path.join(REPO, 'apps/worker/target/worker-*-all.jar')))
if not jars: sys.exit('No worker jar. Run: pnpm build:worker')
bundled = os.path.join(REPO, 'apps/worker/target/runtime/bin/java'); java = os.environ.get('CMD_IDE_JAVA') or (bundled if os.path.exists(bundled) else 'java')
with tempfile.TemporaryDirectory() as data:
    p = subprocess.Popen([java, '-jar', jars[-1]], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env={**os.environ, 'CMD_IDE_DATA_DIR': data, 'CMD_IDE_LOG_LEVEL': os.environ.get('CMD_IDE_LOG_LEVEL', 'WARNING')})
    n = 0
    def call(method, params):
        global n
        n += 1; body = json.dumps({'jsonrpc': '2.0', 'id': str(n), 'method': method, 'params': params}).encode()
        p.stdin.write(b'Content-Length: %d\r\n\r\n' % len(body) + body); p.stdin.flush()
        while True:
            size = None
            while (line := p.stdout.readline().strip()):
                if line.lower().startswith(b'content-length:'): size = int(line.split(b':')[1])
            if size is None: raise SystemExit('The worker stopped')
            m = json.loads(p.stdout.read(size))
            if m.get('id') == str(n): return m.get('result') or {'error': m.get('error')}
    out = []
    try:
        for g in json.load(open(os.path.join(REF, 'golden.json')))['risk']:
            parsed = call('v1.shell.parse', {'source': g['cmd']}); program = parsed.get('program')
            r = call('v1.risk.assess', {'program': program}) if program else parsed
            out.append({'cmd': g['cmd'], 'design': g['level'].lower(), 'worker': r.get('level'), 'confirmation': r.get('confirmation'), 'rules': [e['ruleId'] for e in r.get('evidence', [])], 'error': r.get('error')})
    finally:
        p.stdin.close(); p.terminate(); p.wait(10)
json.dump({'note': 'Risk from the real worker next to the design. Where they differ, the stricter one must be shown until the worker is updated.', 'risk': out}, open(os.path.join(REF, 'worker.json'), 'w'), indent=1)
for r in out: print('same' if r['design'] == r['worker'] else 'DIFF', r['cmd'], '|', r['design'], '|', r['worker'], '|', r['rules'], r['error'] or '')
