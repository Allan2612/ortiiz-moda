#!/bin/sh
# Restaura la base desde un respaldo (#31, RNF-05). Se corre en el droplet, dentro de ~/ortiiz-moda:
#   sh scripts/restaurar.sh /tmp/2026-12-14.db
# Para la app, guarda la base actual como antes-<fecha>-ortiiz.db* en el volumen, pone el respaldo y
# vuelve a arrancar. Ver docs/arquitectura.md, Respaldo.
set -eu
archivo=${1:?Uso: sh scripts/restaurar.sh <respaldo.db>}
head -c 15 "$archivo" | grep -q 'SQLite format 3' || { echo "$archivo no es una base SQLite"; exit 1; }
dc="docker compose -f compose.prod.yaml"

$dc stop app
$dc cp "$archivo" app:/data/entrante.db
# Corre como el usuario de la app (node), así la base queda suya. El -wal viejo se quita: si quedara,
# SQLite lo aplicaría sobre la base restaurada y la dañaría.
$dc run --rm --no-deps --entrypoint sh app -c '
	set -e
	cd /data
	sello=$(date +%Y%m%d-%H%M%S)
	for f in ortiiz.db ortiiz.db-wal ortiiz.db-shm; do
		if [ -f "$f" ]; then cp "$f" "antes-$sello-$f"; fi
	done
	rm -f ortiiz.db-wal ortiiz.db-shm
	cp entrante.db ortiiz.db
	rm -f entrante.db
	echo "Base anterior guardada como antes-$sello-ortiiz.db"
'
$dc start app
echo 'Restaurada. Revise el panel.'
