#!/bin/sh
# Pone (o cambia) en el .env del droplet las claves de un token de R2 sin mostrarlas, y reinicia la app.
#   ssh -t ortiiz@ortiiz.com 'cd ~/ortiiz-moda && sh scripts/env-claves.sh fotos'      # token de ortiiz-img
#   ssh -t ortiiz@ortiiz.com 'cd ~/ortiiz-moda && sh scripts/env-claves.sh respaldos'  # token de ortiiz-respaldos (#31)
set -eu
cd "$(dirname "$0")/.."
[ -f .env ] || { echo 'Primero cree el .env con scripts/env-produccion.sh'; exit 1; }
case "${1:-}" in
	fotos) prefijo=S3 ;;
	respaldos) prefijo=RESPALDO ;;
	*) echo 'Uso: sh scripts/env-claves.sh fotos|respaldos'; exit 1 ;;
esac

secreto() {
	printf '%s: ' "$1" >&2
	stty -echo; read -r v; stty echo; printf '\n' >&2
	printf '%s' "$v"
}
# R2 da la Access Key ID con 32 caracteres hexadecimales y la Secret con 64
llave=$(secreto "Access Key ID del token de $1")
printf '%s' "$llave" | grep -Eqx '[0-9a-f]{32}' || { echo 'La Access Key ID de R2 tiene 32 letras y números (0-9, a-f). No se cambió nada.'; exit 1; }
clave=$(secreto "Secret Access Key del token de $1")
printf '%s' "$clave" | grep -Eqx '[0-9a-f]{64}' || { echo 'La Secret Access Key de R2 tiene 64 letras y números (0-9, a-f). No se cambió nada.'; exit 1; }

umask 077
grep -v -e "^${prefijo}_ACCESS_KEY_ID=" -e "^${prefijo}_SECRET_ACCESS_KEY=" -e '^RESPALDO_BUCKET=' .env >.env.nuevo || true
if [ "$prefijo" = RESPALDO ] || grep -q '^RESPALDO_BUCKET=' .env; then echo 'RESPALDO_BUCKET=ortiiz-respaldos' >>.env.nuevo; fi
printf '%s_ACCESS_KEY_ID=%s\n%s_SECRET_ACCESS_KEY=%s\n' "$prefijo" "$llave" "$prefijo" "$clave" >>.env.nuevo
mv .env.nuevo .env
docker compose -f compose.prod.yaml up -d --force-recreate app
echo "Listo: claves de $1 guardadas y la app reiniciada."
