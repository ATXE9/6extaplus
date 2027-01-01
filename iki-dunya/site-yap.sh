#!/usr/bin/env bash
# Oyunun tarayıcı sürümünü cikti/site içine kurar: www/ aynen, üstüne site/ ekleri.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p cikti
T=$(mktemp -d cikti/site-XXXX)
cp -r www/. "$T/"; mkdir "$T/site"; cp site/site.css site/site.js "$T/site/"
python3 - "$T/index.html" <<'P'
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def ed(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)
ed('<title>İki Dünya</title>', '<title>İki Dünya</title>\n<meta name="claude:search" content="İki Dünya, tarayıcıda oynanan bloklu 3D savaş oyunu. Köyünü koru, bombayı öbür evrene uçur, Hiçhan ve Gece Kralı ile savaş. 15 oyun modu, hikâye bölümleri ve bölüm yapma atölyesi var. Telefonda dokunarak, bilgisayarda klavye ve fareyle oynanır.">')
ed('<link rel="stylesheet" href="stil.css">', '<link rel="stylesheet" href="stil.css">\n<link rel="stylesheet" href="site/site.css">')
ed('<script type="module" src="js/ana.js"></script>', '<script type="module" src="js/ana.js"></script>\n<script type="module" src="site/site.js"></script>')
open(p, 'w', encoding='utf-8').write(s)
P
rm -rf cikti/site; mv "$T" cikti/site; chmod 755 cikti/site
echo "Hazır: cikti/site"
