# Funcionalidades del frontend

| Entrada | Módulo | Comportamiento |
| --- | --- | --- |
| index.html | displayer.js | Top 15 de canciones y artistas por período, destacados Top 5 por mercado y plataforma, enlaces a las listas completas |
| spotifycharts.html | charts.js | Spotify Weekly por mercado, posición y metadatos de la fila completados con catálogos comunes. Carga incremental |
| applemusiccharts.html | charts_apple.js | Rankings por storefront con crédito localizado y metadatos de la fila Apple. Carga incremental |
| youtubecharts.html | charts_yt.js | YouTube Insights por mercado, orden por posición, lotes al hacer scroll y control de versiones al cambiar de país |
| billboardcharts.html | charts_billboard.js | Hot 100 y Global 200, enriquecimiento mediante catálogos Billboard o globales y resolución de créditos compuestos |
| topsongs.html | topsongs.js | Semanal, mensual, general y New Music, admite ?chart=, une rankings con catálogos reducidos y carga filas al hacer scroll |
| topartists.html | topartists.js | Semanal, mensual y general, metadatos de fila o catálogo de artistas y número de hits. También ofrece cuatro opciones por plataforma sin dataset |

main.js inicializa la interfaz Forty, menú y submenú de charts, encabezado, tiles, breakpoints y efectos. util.js aporta utilidades jQuery de paneles y navegación. jquery.min.js provee DOM y eventos. jquery.scrolly.min.js añade scroll suave y jquery.scrollex.min.js detecta entrada y salida de elementos del viewport. browser.min.js identifica el navegador y breakpoints.min.js gestiona tamaños de pantalla.

Las portadas se obtienen de CoverImage y las fotos de artista de campos como SpotifyImageURL. Hay imágenes locales de reserva. Las canciones y artistas pueden enlazar a Spotify. Se solicitan banderas a FlagCDN, algunos logos a servidores externos y la fuente Source Sans Pro a Google Fonts.

Las seis vistas completas de charts, canciones y artistas renderizan filas en lotes de 25 y cargan las portadas cerca del área visible. El último lote puede ser menor. Los JSON se descargan completos una vez por selección. La portada conserva sus destacados compactos.
