# Arquitectura de FLAMINGO APP 3

Auditoría del 30 de noviembre de 2026. El sitio sirve HTML5, CSS3, JavaScript, imágenes y JSON estáticos. Usa jQuery y la plantilla Forty de HTML5 UP. El navegador carga datos mediante rutas relativas y compone las vistas. Python y SQLite residen fuera del repositorio. El checkout carece de manifiesto de paquetes, servidor de aplicación, comando de compilación, suite de pruebas y workflow de GitHub Actions propio.

| Carpeta | Contenido |
| --- | --- |
| Raíz | Siete páginas funcionales, tres ejemplos de Forty, .gitignore y spotify_cache.json versionado |
| assets/js | Ocho módulos de aplicación o plantilla y seis utilidades o bibliotecas, detallados en FRONTEND_FEATURES |
| assets/css | main.css para base de Forty y estilos compartidos, charts.css para listas, displayer.css para portada, noscript.css para modo sin JavaScript y fontawesome-all.min.css importado desde main.css |
| assets/sass | Fuentes de Forty con subcarpetas base, components, layout y libs. Las páginas cargan el CSS directamente |
| assets/webfonts | Fuentes locales de Font Awesome |
| images | Marcas, iconos, fondos, portadas de reserva y recursos de plantilla |
| DATABASES/ALL_JSON | Rankings de plataforma y catálogos globales y específicos |
| DATABASES/TOP_SONGS | Rankings y catálogos reducidos de canciones |
| DATABASES/TOP_ARTISTS | Rankings y catálogos reducidos de artistas |
| .git | Historial, índice, referencias y configuración local |

landing.html, generic.html y elements.html son ejemplos de Forty. Las siete páginas funcionales carecen de enlaces a ellos. No se encontró un consumidor de spotify_cache.json en el código web. Antes de retirar estos archivos, comprueba dependencias externas y enlaces directos.

## Ejecutar en Windows

Sirve la raíz por HTTP con el Python del entorno existente. El alias de Python de Windows Apps falló en este entorno.

    Set-Location 'C:\Users\fbrav\Desktop\__DB_FILES\___flamingoapp3'
    & '..\.venv\Scripts\python.exe' -m http.server 8000 --bind 127.0.0.1

Abre http://127.0.0.1:8000/. En Console y Network revisa la carga inicial, las pestañas, los selectores, los enlaces y el scroll. Comprueba navegación por teclado y tamaño móvil. Para reproducir la resolución de rutas de Pages, valida los nombres contra git ls-files o usa un checkout sensible a mayúsculas.

    Get-ChildItem assets/js/*.js | ForEach-Object {
        node --check $_.FullName
        if ($LASTEXITCODE) { throw $_.FullName }
    }
