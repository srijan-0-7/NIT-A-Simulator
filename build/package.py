"""Assemble the deployable game in dist/NITA-After-Hours: only what a host needs to run it.

Leaves out sources, build scripts, tests, the world pipeline, developer notes and the
development server. Run after build/build.py.  python build/package.py
"""
import shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist' / 'NITA-After-Hours'
SHIP = ['server.py', 'lockdown.py', 'lightsout.py', 'tree.py', 'launch.py', 'Play.cmd', 'Host-Friends.cmd',
        'README.md', 'START-HERE.md', 'THREE-LICENSE.txt']
SITE = ['index.html', 'three.js', 'world.json', 'map.jpg']


DEV = ('build/', 'test_', 'dev/', 'unittest', 'CONTRIBUTING', 'docs/', 'src/', 'Node.js', 'PLAYTEST', 'handover', 'HANDOVER', 'git clone', 'cd NIT-A')


def player_doc(text):
    """Drop paragraphs, list items and code blocks meant for developers."""
    out, block = [], []
    for part in text.split('\n\n'):
        keep = [l for l in part.split('\n') if not any(k in l for k in DEV)]
        if keep and not (keep[0].startswith('```') and len(keep) < 3):
            out.append('\n'.join(keep))
    out = [p for p in out if p.strip()]
    # a heading whose whole section was developer-only goes too
    out = [p for i, p in enumerate(out) if not (p.startswith('#') and '\n' not in p and (i + 1 == len(out) or out[i + 1].startswith('#') and out[i + 1].count('#', 0, 4) <= p.count('#', 0, 4)))]
    return '\n\n'.join(out) + '\n'


DEV = ('build/', 'test_', 'dev/', 'unittest', 'CONTRIBUTING', 'docs/', 'src/', 'Node.js', 'PLAYTEST', 'handover', 'HANDOVER', 'git clone', 'cd NIT-A')


def player_doc(text):
    """Drop lines meant for developers, and code blocks left empty by that."""
    text = text.replace('src/fonts/OFL-PixelifySans.txt', 'licenses/OFL-PixelifySans.txt').replace('(websockets/LICENSE)', '(licenses/websockets-LICENSE.txt)').replace(' The original handover describes the earlier solo version.', '').replace(' Earlier handover notes describe the original project.', '')
    out = []
    for part in text.split('\n\n'):
        keep = [l for l in part.split('\n') if not any(k in l for k in DEV)]
        if keep and not (keep[0].startswith('```') and len(keep) < 3):
            out.append('\n'.join(keep))
    out = [p for p in out if p.strip()]
    # a heading whose whole section was developer-only goes too
    out = [p for i, p in enumerate(out) if not (p.startswith('#') and '\n' not in p and (i + 1 == len(out) or out[i + 1].startswith('#') and out[i + 1].count('#', 0, 4) <= p.count('#', 0, 4)))]
    return '\n\n'.join(out) + '\n'


def main():
    page = (ROOT / 'site' / 'index.html').read_text(encoding='utf8')
    for marker in ('window.T=', 'nitaDbg', 'window.nitaView'):
        if marker in page:
            sys.exit(f'Refusing to package: development hook {marker!r} found in site/index.html')
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / 'site' / 'tiles').mkdir(parents=True)
    for name in SHIP:
        if name.endswith('.md'):
            (OUT / name).write_text(player_doc((ROOT / name).read_text(encoding='utf8')), encoding='utf8')
        else:
            shutil.copy2(ROOT / name, OUT / name)
    for name in SITE:
        shutil.copy2(ROOT / 'site' / name, OUT / 'site' / name)
    tiles = sorted((ROOT / 'site' / 'tiles').glob('t_*_*.txt'))
    if len(tiles) != 64:
        sys.exit(f'Expected 64 terrain tiles, found {len(tiles)}')
    for t in tiles:
        shutil.copy2(t, OUT / 'site' / 'tiles' / t.name)
    shutil.copytree(ROOT / 'websockets', OUT / 'websockets', ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
    (OUT / 'licenses').mkdir()
    shutil.copy2(ROOT / 'src' / 'fonts' / 'OFL-PixelifySans.txt', OUT / 'licenses' / 'OFL-PixelifySans.txt')
    shutil.copy2(ROOT / 'websockets' / 'LICENSE', OUT / 'licenses' / 'websockets-LICENSE.txt')
    shutil.copy2(ROOT / 'THREE-LICENSE.txt', OUT / 'licenses' / 'three.js-LICENSE.txt')
    files = [p for p in OUT.rglob('*') if p.is_file()]
    size = sum(p.stat().st_size for p in files)
    print(f'ok {len(files)} files, {size / 1e6:.1f} MB in {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
