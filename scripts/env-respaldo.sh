#!/bin/sh
# Agrega al .env del droplet las claves del bucket privado de respaldos (#31). Se corre ahí, una vez:
#   ssh -t ortiiz@ortiiz.com 'cd ~/ortiiz-moda && sh scripts/env-respaldo.sh'
# Las claves se escriben sin mostrarse. Después: bash scripts/deploy.sh (o reiniciar la app).
set -eu
cd "$(dirname "$0")/.."
[ -f .env ] || { echo 'Primero cree el .env con scripts/env-produccion.sh'; exit 1; }

secreto() {
	printf '%s: ' "$1" >&2
	stty -echo; read -r v; stty echo; printf '\n' >&2
	printf '%s' "$v"
}
llave=$(secreto 'Access Key ID del token de respaldos')
clave=$(secreto 'Secret Access Key del token de respaldos')
[ -n "$llave" ] && [ -n "$clave" ] || { echo 'Faltan las claves.'; exit 1; }

umask 077
grep -v '^RESPALDO_' .env >.env.nuevo || true
cat >>.env.nuevo <<CONF
RESPALDO_BUCKET=ortiiz-respaldos
RESPALDO_ACCESS_KEY_ID=$llave
RESPALDO_SECRET_ACCESS_KEY=$clave
CONF
mv .env.nuevo .env
echo 'Listo: el respaldo diario queda activo al reiniciar la app.'
