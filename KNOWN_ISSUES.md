# Incidencias conocidas

## Correcciones implementadas después de la auditoría

- Se retiraron de los selectores las opciones sin archivos publicados. Billboard intenta primero los nombres que existen.
- La portada inserta los títulos como texto y valida que los enlaces externos usen HTTP o HTTPS.
- Top Songs protege la selección de respuestas desordenadas y el menú NEW MUSIC abre su lista real. Spotify y Apple reutilizan los catálogos durante cada sesión de página. La portada permite la revalidación HTTP de los JSON.
- Se preparó un commit que retira la caché OAuth del árbol versionado y añade la regla de exclusión. La revocación del acceso y la revisión del historial siguen pendientes.

Los siguientes hallazgos describen el estado observado durante la auditoría inicial.

## Confirmadas durante la auditoría

- **Prioridad inmediata — caché OAuth versionada.** spotify_cache.json en la raíz contiene valores en access_token y refresh_token y se confirmó que HEAD contiene ambos campos con valores. No se comprobó su vigencia ni exposición pública. Trátalos como potencialmente expuestos, revoca la autorización asociada, vuelve a autenticar la integración y coordina retirar el archivo del repositorio y del historial según la exposición confirmada. .gitignore actualmente solo contempla __pycache__/. La comprobación se limitó a verificar la presencia de valores, sin imprimirlos ni probar los tokens.
- **Top Artists por plataforma sin datos.** topartists.html ofrece Spotify, Apple Music, YouTube y Billboard, pero artists_spotify.json, artists_applemusic.json, artists_youtube.json y artists_billboard.json no figuran en TOP_ARTISTS. Se confirmó HTTP 404 para la opción Spotify en el servidor local.
- **Mercados sin ruta exacta.** De 154 opciones Apple Music, ma y pk carecen del nombre solicitado. De 121 opciones YouTube, gb, ug y zw carecen del nombre solicitado. Las 71 opciones Spotify tienen archivo exacto. El cotejo se realizó contra el índice de Git.
- **Colisiones de nombre en YouTube.** Git registra 69 pares YT_* y yt_*. En HEAD, 68 pares difieren por contenido. Windows presenta una sola copia física por par y Git ya mostraba 68 cambios locales YT_*. Antes de consolidar, compara procedencia y metadatos de cada versión y conserva la copia aprobada.
- **Peticiones fallidas de Billboard antes de la ruta real.** La portada y la página Billboard prueban billboard_us.json o billboard_global.json antes de los nombres hot100 y global200, que sí existen.
- **Coste de carga de catálogos.** Los cuatro catálogos globales suman aproximadamente 32,8 MiB en disco. Spotify y Apple los vuelven a cargar con no-store al cambiar de mercado. displayer.js inicia metadatos globales, Apple y Billboard, unos 58,3 MiB sin compresión, y usa un parámetro de invalidación de caché. Son tamaños en disco, no tiempos ni bytes de red medidos. Renderizar por lotes reduce el trabajo DOM inicial, pero los JSON completos siguen descargándose y parseándose.
- **HTML construido desde datos.** displayer.js asigna Position y Title de los destacados a innerHTML. Es una superficie de inyección de contenido si se incorpora un valor no confiable al JSON. Mantén los valores externos como texto y valida esquemas de enlaces. La explotación y el comportamiento de producción no se probaron.
- **Cobertura parcial de los cruces.** Hay IDs ausentes, provisionales o sin entrada de catálogo. Consulta los recuentos en DATA_STRUCTURE. topsongs.js usa ArtistID como texto separado por comas y depende del catálogo reducido. Los archivos actuales se analizaron como JSON correctamente.
- **Navegación de descubrimiento.** El menú NEW MUSIC abre topsongs.html, cuyo valor inicial es top_weekly, aunque existen salidas top_new_songs y top_15_new_songs sin selector.

## Hipótesis a validar

- Los aliases por nombre normalizado o por separación de créditos pueden unir homónimos o dividir nombres legítimos con comas y ampersands. Comparar ArtistID, créditos estructurados y enlaces para confirmar casos.
- Un título parecido y artista coincidente pueden vincular ediciones diferentes, sobre todo versiones live, remixes, clean, remasters o grabaciones localizadas. Auditar discrepancias de ISRC, duración, VersionType, versión de portada y grabación del enlace. La ausencia de un join no demuestra por sí sola un matching incorrecto.
- Los cambios rápidos de selector son candidatos a mostrar respuestas fuera de orden en vistas sin control explícito de generación de petición, como Top Songs. Se requiere una prueba interactiva con latencia.
- El beneficio real de ajustar caché y payload debe medirse en navegador con caché fría y cálida, móvil y red limitada.

## Verificación realizada

Node pasó la comprobación sintáctica de los 14 archivos JavaScript. Se analizaron los 414 JSON físicos de DATABASES y los 69 blobs YT_* de HEAD. El servidor local entregó HTTP 200 para las siete páginas y seis endpoints de datos representativos. El cotejo exacto de paths usó el índice de Git. La prueba HTTP cubrió archivos estáticos. Quedan pendientes ejecución en navegador, validación visual y verificación de GitHub Pages.
