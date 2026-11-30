# Instrucciones para Codex

El checkout local de FLAMINGO APP 3 es la fuente de desarrollo. GitHub es el destino de publicación. FLAMINGO DJ es independiente y queda fuera del trabajo. Antes de inspeccionar otra carpeta de __DB_FILES, informa cuál necesitas y por qué.

- Revisa primero el estado de Git, los archivos afectados y sus consumidores. Edita directamente el checkout cuando el usuario solicite cambios. Conserva el comportamiento existente y los cambios locales ajenos. Prueba los puntos de entrada normales.
- Conserva SongID y ArtistID. No elimines ni inventes información musical. Analiza los consumidores antes de cambiar el contrato de cualquier JSON. Solicita autorización antes de modificar SQLite o ejecutar procesos Python que reescriban datos.
- Evita solicitudes innecesarias a Spotify. Mantén credenciales, claves y tokens fuera del repositorio y de las salidas de diagnóstico.
- Conserva el frontend estático y la compatibilidad con GitHub Pages. No migres automáticamente a React. Comprueba el uso de archivos antiguos antes de retirarlos.
- Evita resets destructivos y sobrescrituras. Haz commits o push únicamente cuando el usuario lo solicite.
- Actualiza la documentación afectada e informa qué archivos modificaste, por qué y qué pruebas ejecutaste. Distingue hechos comprobados, hipótesis, limitaciones y recomendaciones.

Consulta [arquitectura](ARCHITECTURE.md), [datos](DATA_STRUCTURE.md), [pipeline](DATA_PIPELINE.md), [funcionalidades](FRONTEND_FEATURES.md), [incidencias](KNOWN_ISSUES.md) y [hoja de ruta](ROADMAP.md).
