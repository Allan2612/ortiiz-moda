#!/bin/sh
# Publica main en el droplet (#30, D-022): bash scripts/deploy.sh
# Desde la compu entra por SSH como ortiiz (ver docs/arquitectura.md, Despliegue). Dentro del droplet
# (usuario ortiiz con el clon en ~/ortiiz-moda) publica ahí mismo, sin SSH.
set -eu
DESTINO="${DEPLOY_SSH:-ortiiz@ortiiz.com}"

PASOS='set -eu
cd ~/ortiiz-moda
git fetch -q origin main
git checkout -q main
antes=$(git rev-parse HEAD:Caddyfile)
git merge -q --ff-only origin/main
echo "Publicando: $(git log --oneline -1)"
docker compose -f compose.prod.yaml up -d --build --remove-orphans
# El Caddyfile se monta como archivo: git lo reemplaza y el contenedor seguiría viendo el viejo.
# Solo si cambió, se recrea Caddy (un par de segundos sin servicio).
if [ "$antes" != "$(git rev-parse HEAD:Caddyfile)" ]; then
	echo "Cambió el Caddyfile: recreando Caddy"
	docker compose -f compose.prod.yaml up -d --force-recreate caddy
fi
docker image prune -f >/dev/null
docker compose -f compose.prod.yaml ps --format "table {{.Service}}\t{{.Status}}"
free -h | sed -n "1,2p"'

if [ "$(id -un)" = ortiiz ] && [ -f "$HOME/ortiiz-moda/compose.prod.yaml" ]; then
	sh -c "$PASOS"
else
	ssh "$DESTINO" "$PASOS"
fi
