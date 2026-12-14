#!/bin/sh
# Publica main en el droplet (#30, D-022): bash scripts/deploy.sh
# Necesita entrar por SSH como ortiiz (ver docs/arquitectura.md, Despliegue).
set -eu
DESTINO="${DEPLOY_SSH:-ortiiz@ortiiz.com}"

ssh "$DESTINO" 'set -eu
cd ~/ortiiz-moda
git fetch -q origin main
git checkout -q main
git merge -q --ff-only origin/main
echo "Publicando: $(git log --oneline -1)"
docker compose -f compose.prod.yaml up -d --build --remove-orphans
docker image prune -f >/dev/null
docker compose -f compose.prod.yaml ps --format "table {{.Service}}\t{{.Status}}"
free -h | sed -n "1,2p"'
