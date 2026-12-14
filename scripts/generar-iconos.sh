#!/bin/sh
# Genera los PNG de la PWA a partir de public/icono.svg (usa sips, incluido en macOS).
# El ícono "maskable" lleva el dibujo al 80% para que Android no lo recorte.
set -e
cd "$(dirname "$0")/.."
TMP=$(mktemp -d)
sips -s format png -z 180 180 public/icono.svg --out public/apple-touch-icon.png >/dev/null
sips -s format png -z 192 192 public/icono.svg --out public/icono-192.png >/dev/null
sips -s format png -z 512 512 public/icono.svg --out public/icono-512.png >/dev/null
python3 - "$TMP" <<'PY'
import sys,re
s=open('public/icono.svg').read()
i=s.index('<rect'); j=s.index('\n',i)
fondo=s[i:j]; resto=s[j:s.rindex('</svg>')]
open(sys.argv[1]+'/m.svg','w').write(s[:i]+fondo+'\n<g transform="translate(51.2 51.2) scale(0.8)">'+resto+'</g></svg>')
PY
sips -s format png -z 512 512 "$TMP/m.svg" --out public/icono-maskable-512.png >/dev/null
rm -rf "$TMP"
echo "Íconos generados en public/"
