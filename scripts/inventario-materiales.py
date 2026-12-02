#!/usr/bin/env python3
"""Inventario local de la biblioteca de estudio de ICFES Master."""

import argparse
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import stat
import sys
from unicodedata import combining, normalize


PENDIENTE = "pendiente_procedencia"
CUARENTENA = "cuarentena_por_ruta"


def en_cuarentena(ruta):
    for componente in ruta.parts:
        nombre = "".join(caracter for caracter in normalize("NFKD", componente.casefold()) if not combining(caracter))
        if "filtrad" in nombre or "leak" in nombre:
            return True
    return False


def calcular_sha256(archivo, metadatos):
    if archivo.resolve(strict=True) != archivo:
        raise OSError(f"La ruta cambió durante el inventario: {archivo}")
    flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0) | getattr(os, "O_BINARY", 0)
    descriptor = os.open(archivo, flags)
    with os.fdopen(descriptor, "rb") as contenido:
        actuales = os.fstat(contenido.fileno())
        version = (metadatos.st_size, metadatos.st_mtime_ns)
        if (
            not stat.S_ISREG(actuales.st_mode)
            or not os.path.samestat(metadatos, actuales)
            or version != (actuales.st_size, actuales.st_mtime_ns)
        ):
            raise OSError(f"El archivo cambió durante el inventario: {archivo}")
        huella = hashlib.file_digest(contenido, "sha256").hexdigest()
        finales = os.fstat(contenido.fileno())
        if version != (finales.st_size, finales.st_mtime_ns):
            raise OSError(f"El contenido cambió durante el inventario: {archivo}")
        return huella


def propagar(error):
    raise error


def contar(grupos, clave, bytes_archivo):
    grupo = grupos.setdefault(clave, {"archivos": 0, "bytes": 0})
    grupo["archivos"] += 1
    grupo["bytes"] += bytes_archivo


def inventariar(raiz, con_sha256):
    archivos = []
    extensiones = {}
    estados = {
        PENDIENTE: {"archivos": 0, "bytes": 0},
        CUARENTENA: {"archivos": 0, "bytes": 0},
    }
    omitidos = {"enlaces_simbolicos": 0, "archivos_no_regulares": 0}
    huellas = Counter()

    for carpeta, directorios, nombres in os.walk(raiz, followlinks=False, onerror=propagar):
        directorio = Path(carpeta)
        visitados = []
        for nombre in sorted(directorios):
            if (directorio / nombre).is_symlink():
                omitidos["enlaces_simbolicos"] += 1
            elif nombre != ".git":
                visitados.append(nombre)
        directorios[:] = visitados

        for nombre in sorted(nombres):
            archivo = directorio / nombre
            metadatos = archivo.lstat()
            if stat.S_ISLNK(metadatos.st_mode):
                omitidos["enlaces_simbolicos"] += 1
                continue
            if not stat.S_ISREG(metadatos.st_mode):
                omitidos["archivos_no_regulares"] += 1
                continue
            ruta = archivo.relative_to(raiz)
            estado = CUARENTENA if en_cuarentena(archivo) else PENDIENTE
            extension = archivo.suffix.casefold()
            registro = {
                "ruta": ruta.as_posix(),
                "extension": extension,
                "bytes": metadatos.st_size,
                "estado": estado,
            }
            if con_sha256 and estado == PENDIENTE:
                huella = calcular_sha256(archivo, metadatos)
                registro["sha256"] = huella
                huellas[huella] += 1
            archivos.append(registro)
            contar(extensiones, extension, metadatos.st_size)
            contar(estados, estado, metadatos.st_size)

    resumen = {
        "archivos": len(archivos),
        "bytes": sum(datos["bytes"] for datos in estados.values()),
        "por_extension": extensiones,
        "por_estado": estados,
        "omitidos": omitidos,
    }
    if con_sha256:
        resumen["archivos_con_sha256"] = sum(huellas.values())
        resumen["duplicados_exactos"] = sum(cantidad - 1 for cantidad in huellas.values())
    return {"version": 1, "resumen": resumen, "archivos": archivos}


def main():
    argumentos = argparse.ArgumentParser(description="Inventaría material de estudio sin extraer ni subir su contenido.")
    argumentos.add_argument("carpeta", type=Path, help="Raíz de la biblioteca local")
    argumentos.add_argument("--solo-resumen", action="store_true", help="Omite nombres y rutas de archivos")
    argumentos.add_argument("--sha256", action="store_true", help="Calcula huellas solo fuera de cuarentena")
    argumentos.add_argument("--salida", type=Path, help="Crea un JSON nuevo en esta ruta en vez de escribir a la salida estándar")
    opciones = argumentos.parse_args()

    try:
        if opciones.carpeta.is_symlink():
            raise ValueError("La raíz debe ser un directorio real, no un enlace simbólico.")
        raiz = opciones.carpeta.resolve(strict=True)
        if not raiz.is_dir():
            raise ValueError("La carpeta indicada no es un directorio.")
        if opciones.salida and opciones.salida.resolve().is_relative_to(raiz):
            raise ValueError("Guarda el inventario fuera de la biblioteca.")
        informe = inventariar(raiz, opciones.sha256)
        if opciones.solo_resumen:
            informe.pop("archivos")
        documento = json.dumps(informe, ensure_ascii=True, indent=2) + "\n"
        if opciones.salida:
            with opciones.salida.open("x", encoding="utf-8") as destino:
                destino.write(documento)
        else:
            sys.stdout.write(documento)
    except (OSError, ValueError) as error:
        argumentos.exit(2, f"Error al inventariar: {error}\n")


if __name__ == "__main__":
    main()
