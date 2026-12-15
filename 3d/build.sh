#!/bin/sh
# Builds the live home page: ../app.js (Three.js bundled, tree-shaken) and ../index.html.
# Needs: npm i three@0.187.0 esbuild  (in any folder; set NM to its node_modules)
set -e
cd "$(dirname "$0")"
NM=${NM:-/tmp/three/node_modules}
$NM/.bin/esbuild src/main.js --bundle --minify --format=esm --target=es2020 --alias:three=$NM/three/build/three.module.js --alias:three-addons=$NM/three/examples/jsm --outfile=../app.js --log-level=warning
python3 - <<'PY'
import json
s=open('src/page.html').read()
p=json.load(open('src/projects.json'))
s=s.replace('__PROJ__',json.dumps(p,ensure_ascii=False).replace('</','<\\/')).replace('__IMG__','')
s=s.replace('href="../">','href="classic/">').replace('href="../"','href="classic/"').replace('href="../','href="')
open('../index.html','w').write(s)
PY
