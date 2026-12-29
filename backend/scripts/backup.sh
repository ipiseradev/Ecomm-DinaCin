#!/usr/bin/env bash
# Respalda la base y las fotos. Uso: bash backend/scripts/backup.sh
#
# Variables opcionales:
#   RESPALDOS_DIR  dónde guardar (por defecto, "dinacin-respaldos" al lado del proyecto)
#   CONTENEDOR_DB  si la base corre en Docker: nombre del contenedor
#   DATABASE_URL, FOTOS_DIR  si no están, se toman de backend/.env
set -euo pipefail
umask 077 # los respaldos tienen datos de compradores: solo los lee su dueño

backend="$(cd "$(dirname "$0")/.." && pwd)"
al_lado="$(dirname "$(dirname "$backend")")"

# Lee una variable de backend/.env sin mostrarla
del_env() {
    (cd "$backend" && node -e "require('dotenv').config({ quiet: true }); process.stdout.write(process.env['$1'] || '')")
}

url="${DATABASE_URL:-$(del_env DATABASE_URL)}"
[ -n "$url" ] || { echo "Falta DATABASE_URL" >&2; exit 1; }
fotos="${FOTOS_DIR:-$(command -v node >/dev/null && del_env FOTOS_DIR || true)}"
fotos="${fotos:-$al_lado/dinacin-fotos}"
case "$fotos" in /*) ;; *) fotos="$backend/$fotos" ;; esac

destino="${RESPALDOS_DIR:-$al_lado/dinacin-respaldos}"
fecha="$(date +%Y-%m-%d-%H%M)"
mkdir -p "$destino"

# Primero la base: una foto nueva de más no molesta, una que falta sí
base="$destino/base-$fecha.dump"
if [ -n "${CONTENEDOR_DB:-}" ]; then
    docker exec "$CONTENEDOR_DB" pg_dump -Fc "$url" > "$base.parcial"
else
    pg_dump -Fc "$url" > "$base.parcial"
fi
mv "$base.parcial" "$base"
echo "Base:  $base"

if [ -d "$fotos" ]; then
    archivo="$destino/fotos-$fecha.tar.gz"
    tar -czf "$archivo.parcial" -C "$fotos" .
    mv "$archivo.parcial" "$archivo"
    echo "Fotos: $archivo"
else
    echo "Fotos: todavía no hay carpeta ($fotos)"
fi
