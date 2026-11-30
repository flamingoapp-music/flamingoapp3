# Estructura y relaciones de los datos

## Inventario comprobado

El índice de Git registra 483 JSON bajo DATABASES. En el directorio de trabajo hay 414 entradas físicas, todas legibles como JSON. La diferencia son 69 pares YouTube que solo cambian de capitalización. Los 69 blobs YT_* de HEAD también se analizaron como JSON y 68 tienen contenido diferente del blob yt_* correspondiente. Windows puede presentar una única copia física por par.

| Familia | Entradas Git | Consumidores |
| --- | ---: | --- |
| ALL_JSON/SP_*.json | 73 | charts.js y destacados de Spotify en displayer.js |
| ALL_JSON/am_*.json | 157 | charts_apple.js y destacados Apple |
| ALL_JSON/yt_*.json | 131 | charts_yt.js y destacados YouTube |
| ALL_JSON/YT_*.json | 69 | Alternativa de destacados YouTube. charts_yt.js solicita yt_* |
| ALL_JSON/billboard_hot100.json y billboard_global200.json | 2 | charts_billboard.js y destacados Billboard. Los nombres billboard_us.json y billboard_global.json son candidatos ausentes |
| ALL_JSON/catálogos | 20 | Cuatro catálogos globales y cuatro por cada plataforma, con uso detallado abajo |
| TOP_SONGS | 16 | Ranking completo, Top 15 y catálogos reducidos |
| TOP_ARTISTS | 15 | Ranking completo, Top 15, catálogos reducidos y salidas adicionales |

La portada y las páginas Spotify y Apple leen SI, TS, SP y ARTIST_FEATURES globales. La portada también intenta las variantes APPLE_* y BILLBOARD_*. La página Billboard usa BILLBOARD_SI, BILLBOARD_TS y BILLBOARD_SP con alternativas globales, y combina catálogos de artistas. La página YouTube usa equivalentes YOUTUBE_* y alternativas globales. Los cuatro catálogos SPOTIFY_* carecen de consumidor web directo encontrado.

TOP_SONGS utiliza top_{weekly,monthly,general}.json en la vista completa y top_15_{weekly,monthly,general}.json primero en portada. La vista completa carga además SI.json, TS.json, SP.json y ARTIST_FEATURES.json de su propia carpeta. top_new_songs.json, top_15_new_songs.json y top_{spotify,applemusic,youtube,billboard}.json carecen de selector normal. topsongs.js compone el nombre a partir de ?chart= y puede solicitarlos directamente. top_billboard.json contiene un array vacío.

TOP_ARTISTS utiliza artists_{weekly,monthly,general}.json en la vista completa y artists_top15_{weekly,monthly,general}.json primero en portada. artist_top15_monthly.json y artist_top15_general.json son alternativas. La vista completa usa ARTIST_FEATURES.json como respaldo. ARTIST_FEATURES_TOP15.json, artists_new.json, artists_top15_new.json y collaborators_{weekly,monthly,general}.json carecen de selector normal. La vista completa valida ?chart= contra las opciones del selector.

## Contratos y cruces

| Dataset | Clave y contenido |
| --- | --- |
| SI | SongID, Title, Artist, ArtistID y, en ALL_JSON, ArtistLinks |
| TS | SongID, Album, Duration, CoverImage, Popularity, ReleaseDate, Genre y opcionalmente ISRC |
| SP | SongID y Spotify_URL, con SpotifyTrackID en varios catálogos |
| ARTIST_FEATURES | ArtistID, Artist, Alias, Genres, contexto biográfico, SpotifyID, SpotifyURL y SpotifyImageURL |
| Rankings de plataforma | Arrays con Position, SongID, Title, Artist, Platform, CountryCode, ChartDate, WeekFolder y metadatos opcionales de grabación o matching. Spotify incluye Streams y señales de posición. Apple incluye datos de presentación local. YouTube tiene Streams en la muestra de EE. UU. Billboard Hot 100 y Global 200 tienen 100 y 200 filas |
| Top Songs | Arrays de Position y SongID. Las variantes Top 15 incluyen Artists, portada, enlace y componentes de puntuación |
| Top Artists | Arrays de Position, ArtistID, Artist, Number of hits, ArtistScore, métricas derivadas y metadatos opcionales |

La unión principal es chart.SongID → SI, TS y SP por SongID. SI.ArtistID puede contener varios IDs separados por coma. Cada ID enlaza con ARTIST_FEATURES.ArtistID. ArtistLinks aporta una representación estructurada para créditos y enlaces. Las listas de artistas parten de ArtistID y pueden usar nombre normalizado como respaldo. La precedencia de valores depende de la vista. Los IDs provisionales, los códigos de plataforma y SpotifyTrackID no deben intercambiarse con SongID.

En los archivos físicos se midió ausencia de SongID o valor cero sobre 1.775 de 14.422 filas Spotify, 5.920 de 31.200 Apple, 880 de 2.615 YouTube y 0 de 300 Billboard. Entre los IDs restantes, 307, 406, 24 y 12 respectivamente no aparecen ni en SI específico examinado ni en SI global. Spotify se comparó con SI global, que es su catálogo efectivo. YouTube refleja la copia visible en Windows. Son recuentos de filas y de cobertura, no de canciones únicas ni de identidades erróneas confirmadas. Muchas filas pueden renderizarse con los metadatos del propio chart.
