"""Syntax-check every inline <script> in site/index.html with `node --check`.

    python build/check.py

Run it after every build. Exits non-zero if any script fails to parse.
"""
import os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(ROOT, 'site', 'index.html'), encoding='utf8').read()
scripts = re.findall(r'<script>(.*?)</script>', s, re.S)
bad = 0
with tempfile.TemporaryDirectory() as d:
    for i, code in enumerate(scripts):
        f = os.path.join(d, f'script{i}.js')
        open(f, 'w', encoding='utf8').write(code)
        r = subprocess.run(['node', '--check', f], capture_output=True, text=True)
        if r.returncode:
            bad += 1
            print(f'script {i}: FAILED\n{r.stderr}')
print(f'{len(scripts)} inline scripts checked, {bad} failed')
sys.exit(1 if bad else 0)
