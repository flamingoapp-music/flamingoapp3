# Flujo de actualización y publicación

## Dependencias comprobadas

Los productores están en la carpeta hermana __DB_FILES/_FLAMINGO - MASTER. El frontend consume sus resultados estáticos. Se inspeccionó código en modo lectura. La auditoría no ejecutó extractores, exportadores ni escrituras en SQLite.

1. EXTRACT_ALL_MASTER.py orquesta SP_EXTRACT_MASTER.py, AM_EXTRACT_MASTER.py, YT_EXTRACT_MASTER.py y BB_EXTRACT_MASTER.py, seguidos por LOAD_RAW_TO_MASTER.py. La lista sigue después de errores según STOP_ON_ERROR=False. Un resumen exitoso debe comprobar cada etapa.
2. LOAD_RAW_TO_MASTER.py lee archivos SQLite en RAW por plataforma y semana y utiliza MASTER_CLEAN.db y CHARTS_HISTORY.db. Vincula identidades canónicas y valida que ChartHistory no tenga SongID ausentes de Songs.
3. JSON_UPDATE_MASTER.py lee las tablas del master, ChartHistory y los snapshots RAW recientes. Carga mapeos de SongID, canciones, metadatos, enlaces, artistas y relaciones. LocalSongMatcher y la preparación de aliases intervienen al convertir filas RAW. Exporta charts, catálogos por servicio y catálogos globales a DATABASES/ALL_JSON. La opción CLEAR_OUTPUT_FOLDER puede borrar JSON previos antes de escribir. El programa valida insumos antes de limpiar y el bloque de limpieza no crea respaldos.
4. SCORE_MASTER.py combina ChartHistory, los catálogos JSON globales y las relaciones de artistas. Agrupa por ventana temporal y pondera posición, fuerza actual, momentum, presencia multiplataforma, alcance geográfico, Billboard, actualidad de lanzamiento y persistencia. La persistencia pesa 0 en semanal, 0,22 en mensual y 0,20 en general. Las etiquetas son modalidades de ponderación. FLAMINGO_SCORE_WEEKS configura la ventana de snapshots, con valor predeterminado de cinco en el código revisado aunque el comentario contiguo aún indica tres. En artistas se distinguen créditos principales y colaboraciones con pesos diferentes. Exporta los rankings completos, Top 15 y catálogos reducidos en TOP_SONGS y TOP_ARTISTS. SCORE_DETAILS.json es opcional.
5. El navegador ordena o presenta las filas por Position. Los charts de proveedor reflejan snapshots exportados. La puntuación combinada y su posición se calculan en el proceso Python.

## Publicación

El checkout está en main, con origen SSH en flamingoapp-music/flamingoapp3 y seguimiento de origin/main. Al auditar, HEAD era 54f2e298 y la comparación con la referencia local origin/main arrojó 0 commits de diferencia en ambos sentidos. Había 68 JSON YT_* modificados en el árbol de trabajo. No había workflow propio de Pages en los archivos versionados. La lectura remota por SSH falló por acceso a puerto 22 y la consulta web al repositorio tampoco devolvió contenido. La rama efectiva de Pages, su carpeta de publicación, permisos y último despliegue quedan pendientes de verificación directa.

El historial local registra actualizaciones de datasets como commits del sitio. Antes de publicar una actualización autorizada, revisa alcance del diff, archivos esperados, cobertura por selector, joins, capitalización exacta y ausencia de secretos. Publica el conjunto de catálogos y rankings que pertenecen a la misma generación. Commit y push requieren petición del usuario.

## Límites de la inspección

El orden anterior describe las dependencias observadas en el código. Quedan sin corroborar la programación efectiva de las ejecuciones, la última corrida completa y el estado de producción. No se consultaron APIs ni se ejecutaron los productores.

## Convención de nombres YouTube

Los charts de YouTube se publican en DATABASES/ALL_JSON con el prefijo yt_ en minúsculas. Este nombre coincide con el frontend y con el extractor RAW. Las versiones históricas YT_ siguen disponibles en Git. La consolidación conserva el blob del snapshot MASTER para cada mercado.
