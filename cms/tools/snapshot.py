"""Download only the public English tour pages into a new private directory."""
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run

root = Path(sys.argv[1])
root.mkdir(mode=0o700)
routes = json.loads(Path(__file__).with_name('filters.json').read_text())['all']
assert len(set(routes)) == 50 and all(re.fullmatch(r'/tour/(tour|trek)\d+/', r) for r in routes)

def download(path):
    name = path.strip('/').split('/')[-1] or 'home'
    run(['curl', '-fsS', '--max-time', '40', '--retry', '1',
         'https://www.induscaravan.com' + path, '-o', str(root / name)], check=True)

with ThreadPoolExecutor(3) as pool:
    list(pool.map(download, ['/', '/tour/', *routes]))
