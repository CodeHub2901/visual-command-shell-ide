"""Prototype checks and captures. Usage: python3 run.py test | capture [screen ...]
Needs Node and Chrome or Chromium. Set CHROME to its command if it isn't found."""
import functools, http.server, json, os, re, shlex, shutil, signal, subprocess, sys, tempfile, threading, urllib.parse
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); PROTO = os.path.join(ROOT, 'prototype')
KEY = 'command-ide-prototype-settings-v1'

def chrome():
    if os.environ.get('CHROME'): return shlex.split(os.environ['CHROME'])
    for c in ('google-chrome', 'chromium', 'chromium-browser'):
        if shutil.which(c): return [c]
    return ['flatpak', 'run', '--filesystem=' + tempfile.gettempdir(), 'com.google.Chrome']

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def page(base, tmp, file, frag, shot=None):
    prof = tempfile.mkdtemp(dir=tmp); png = os.path.join(prof, 'shot.png')
    cmd = chrome() + ['--headless=new', '--no-first-run', '--disable-gpu', '--user-data-dir=' + prof, '--window-size=1440,900', '--virtual-time-budget=9000', '--screenshot=' + png, '--dump-dom', base + file + '#' + urllib.parse.quote(frag)]
    html = ''
    for attempt in range(2):  # Chrome sometimes hangs at start; stop everything it opened and try once more
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, start_new_session=True)
        try: html = proc.communicate(timeout=30)[0]; break
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGKILL); proc.communicate()
            subprocess.run(['pkill', '-KILL', '-f', 'user-data-dir=' + prof])
    if shot and os.path.exists(png): shutil.copyfile(png, shot)
    m = re.search(r'id="out"[^>]*>(.*?)</script>', html, re.S)
    return json.loads(m.group(1)) if m else None

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'test'
    if not os.path.exists(os.path.join(PROTO, 'support.js')): sys.exit('prototype/support.js is missing. See README.md, "Open the prototype".')
    tmp = tempfile.mkdtemp(prefix='gpui-prototype-')
    try:
        for f in os.listdir(PROTO):
            if not f.startswith('.'): shutil.copy(os.path.join(PROTO, f), tmp)
        src = open(os.path.join(PROTO, 'Prototype.dc.html')).read()
        for name, js in (('clicks', 'clicks.js'), ('capture', 'capture.js')):
            shutil.copy(os.path.join(HERE, js), tmp)
            pre = "<script>try{const c=JSON.parse(decodeURIComponent(location.hash.slice(1))).cfg;if(c)localStorage.setItem('%s',JSON.stringify(c))}catch(e){}const later=setTimeout;window.setTimeout=(f,d,...a)=>d===2400?0:later(f,d,...a)</script><style>html{overflow:hidden}*{transition:none!important}</style>" % KEY if name == 'capture' else ''
            open(os.path.join(tmp, name + '.html'), 'w').write(src.replace('<script src="./support.js">', pre + '<script src="./support.js">', 1).replace('</body>', '<script src="%s"></script></body>' % js))
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=tmp)); threading.Thread(target=srv.serve_forever, daemon=True).start()
        base = 'http://127.0.0.1:%d/' % srv.server_port; bad = 0
        with ThreadPoolExecutor(int(os.environ.get('JOBS', 0)) or min(8, max(2, (os.cpu_count() or 4) // 2))) as ex:
            if mode == 'test':
                logic = ex.submit(subprocess.run, ['node', os.path.join(HERE, 'logic.test.cjs')], capture_output=True, text=True, timeout=120)
                for part, r in zip('abcde', ex.map(lambda p: page(base, tmp, 'clicks.html', p), 'abcde')):
                    fails = ['no result'] if not r else [x for x in r['log'] if x.startswith(('BAD', 'NO BUTTON'))] + r['errs']
                    bad += len(fails); print('clicks', part, 'pass' if not fails else fails)
                res = logic.result(); print(res.stdout.strip()); bad += res.returncode or ('failures 0' not in res.stdout)
            else:
                screens = json.load(open(os.path.join(HERE, 'screens.json'))); names = sys.argv[2:] or list(screens)
                def one(n):
                    r = page(base, tmp, 'capture.html', json.dumps(screens[n]), os.path.join(ROOT, 'screenshots', n + '.png'))
                    if not r: return n + ': no result'
                    open(os.path.join(ROOT, 'reference/layout', n + '.jsonl'), 'w').write('\n'.join(r['rows']) + '\n')
                    return n + ': ' + '; '.join(r['log']) if r['log'] else None
                for r in ex.map(one, names):
                    if r: bad += 1; print('PROBLEM', r)
                print(len(names), 'screens captured')
        srv.shutdown(); sys.exit(1 if bad else 0)
    finally: shutil.rmtree(tmp, ignore_errors=True)
main()
