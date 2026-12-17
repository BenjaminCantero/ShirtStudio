#!/usr/bin/env bash
# Descarga Blender 4.5.18 LTS portable (Linux x64) desde blender.org y verifica su SHA256.
# Uso: descargar_blender.sh <carpeta_vacia_fuera_del_repo>
# Imprime la ruta del ejecutable. Sin sudo; aborta si el hash no coincide.
set -euo pipefail

version="4.5.18"
archivo="blender-${version}-linux-x64.tar.xz"
base="https://download.blender.org/release/Blender4.5"
# SHA256 fijado aquí y contrastado con ${base}/blender-${version}.sha256 (publicado por blender.org).
sha_fijado="1109ac2261edee8d1074283ddefc6f150a7590e1d6c73ac00144ce64cc81ffad"

destino="${1:?Indica una carpeta de destino nueva y vacía (fuera del repositorio)}"
mkdir -p "$destino"
[ -z "$(ls -A "$destino")" ] || { echo "La carpeta $destino no está vacía" >&2; exit 1; }

curl -fsSL "${base}/${archivo}" -o "${destino}/${archivo}"
publicado=$(curl -fsSL "${base}/blender-${version}.sha256" | awk -v f="$archivo" '$2 == f { print $1 }')
[ -n "$publicado" ] || { echo "blender.org no publica el SHA256 de $archivo" >&2; exit 1; }
[ "$publicado" = "$sha_fijado" ] || { echo "El SHA256 publicado ($publicado) difiere del fijado" >&2; exit 1; }
echo "${sha_fijado}  ${destino}/${archivo}" | sha256sum -c - >&2

tar -xJf "${destino}/${archivo}" -C "$destino"
rm "${destino}/${archivo}"
echo "${destino}/blender-${version}-linux-x64/blender"
