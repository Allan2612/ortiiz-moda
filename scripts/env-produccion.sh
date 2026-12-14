#!/bin/sh
# Crea el .env de producción en el droplet (#30). Se corre ahí, una vez:
#   ssh -t ortiiz@ortiiz.com 'cd ~/ortiiz-moda && sh scripts/env-produccion.sh'
# Las claves se escriben en la terminal sin mostrarse y quedan solo en el droplet (permiso 600).
set -eu
cd "$(dirname "$0")/.."

if [ -f .env ]; then
	printf 'Ya existe .env. ¿Reemplazarlo? (escriba si): '
	read -r r
	[ "$r" = si ] || { echo 'No se cambió nada.'; exit 0; }
fi

secreto() { # pregunta sin mostrar lo que se escribe
	printf '%s: ' "$1" >&2
	stty -echo; read -r v; stty echo; printf '\n' >&2
	printf '%s' "$v"
}

contrasena=$(secreto 'Contraseña del panel (10 caracteres o más)')
[ ${#contrasena} -ge 10 ] || { echo 'Muy corta: mínimo 10 caracteres.'; exit 1; }
printf 'Endpoint de R2 (https://<cuenta>.r2.cloudflarestorage.com): '
read -r endpoint
case "$endpoint" in https://*.r2.cloudflarestorage.com) ;; *) echo 'Endpoint no válido.'; exit 1 ;; esac
llave=$(secreto 'Access Key ID de R2')
clave=$(secreto 'Secret Access Key de R2')
[ -n "$llave" ] && [ -n "$clave" ] || { echo 'Faltan las claves de R2.'; exit 1; }

# La dirección del panel se inventa aquí: nadie tiene que escogerla ni adivinarla
panel="/panel-$(LC_ALL=C tr -dc 'a-z0-9' </dev/urandom | head -c 12)"

umask 077
cat >.env <<CONF
ORIGIN=https://ortiiz.com
ADMIN_PATH=$panel
ADMIN_PASSWORD=$contrasena
S3_ENDPOINT=$endpoint
S3_REGION=auto
S3_BUCKET=ortiiz-img
S3_ACCESS_KEY_ID=$llave
S3_SECRET_ACCESS_KEY=$clave
PUBLIC_IMG_URL=https://img.ortiiz.com
CONF
echo ".env listo. El panel queda en https://ortiiz.com$panel (guárdelo junto a la contraseña)."
