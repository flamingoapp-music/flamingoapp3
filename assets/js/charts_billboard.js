document.addEventListener("DOMContentLoaded", function () {
    const JSON_BASE = "DATABASES/ALL_JSON/";

    const fallbackMarkets = [
        { marketCode: "US", name: "Billboard Hot 100", files: ["billboard_hot100.json", "billboard_us.json"] },
        { marketCode: "GLOBAL", name: "Billboard Global 200", files: ["billboard_global200.json", "billboard_global.json"] }
    ];

    const supportFiles = {
        si: [
            JSON_BASE + "BILLBOARD_SI.json",
            JSON_BASE + "SI.json"
        ],
        ts: [
            JSON_BASE + "BILLBOARD_TS.json",
            JSON_BASE + "TS.json"
        ],
        sp: [
            JSON_BASE + "BILLBOARD_SP.json",
            JSON_BASE + "SP.json"
        ],
        artist: [
            JSON_BASE + "BILLBOARD_ARTIST_FEATURES.json",
            JSON_BASE + "ARTIST_FEATURES.json"
        ]
    };

    const platformLogoUrl =
        "https://upload.wikimedia.org/wikipedia/commons/4/40/Billboard_logo.svg";

    async function fetchJson(url) {
        const response = await fetch(url, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status} - ${url}`);
        }

        return response.json();
    }

    async function fetchFirstAvailable(urls, label, required = true) {
        let lastError = null;

        for (const url of urls) {
            try {
                const data = await fetchJson(url);

                console.log(
                    `[Billboard] ${label} loaded:`,
                    url,
                    Array.isArray(data) ? `${data.length} rows` : "object"
                );

                return data;
            } catch (error) {
                lastError = error;
                console.warn(
                    `[Billboard] ${label} failed:`,
                    url,
                    error.message
                );
            }
        }

        if (required) {
            throw lastError || new Error(
                `No ${label} JSON could be loaded.`
            );
        }

        console.warn(
            `[Billboard] Optional ${label} unavailable. Continuing with chart data.`
        );

        return [];
    }

    function makeMap(rows, keyName) {
        const map = new Map();

        (rows || []).forEach(row => {
            const key = row?.[keyName];

            if (key === null || key === undefined || key === "") {
                return;
            }

            map.set(String(key), row);
        });

        return map;
    }

    function normalizeArtistIDs(value) {
        if (Array.isArray(value)) {
            return value
                .map(String)
                .map(x => x.trim())
                .filter(Boolean);
        }

        return String(value || "")
            .split(",")
            .map(x => x.trim())
            .filter(Boolean);
    }

    // Load both catalogs: platform-specific rows can be incomplete.
    async function fetchAllAvailable(urls, label) {
        const results = await Promise.all(urls.map(async url => {
            try {
                const rows = await fetchJson(url);
                return Array.isArray(rows) ? rows : [];
            } catch (error) {
                console.warn(`[Billboard] Optional ${label}: ${url}`, error.message);
                return [];
            }
        }));
        return results.flat();
    }

    function artistKey(value) {
        return String(value || "")
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    }

    function artistURL(row) {
        const url = String(row?.SpotifyURL || row?.Spotify_URL || "").trim();
        return /^https:\/\/open\.spotify\.com\/artist\/[A-Za-z0-9]+(?:[/?#].*)?$/i.test(url)
            ? url : null;
    }

    function buildArtistIndex(rows) {
        const byID = new Map();
        const byName = new Map();
        for (const row of rows || []) {
            if (!row) continue;
            const id = String(row.ArtistID ?? "").trim();
            const name = String(row.Artist || row.Name || "").trim();
            if (!name) continue;
            const key = artistKey(name);
            const better = (old) => !old || (!artistURL(old) && !!artistURL(row));
            if (id && better(byID.get(id))) byID.set(id, row);
            if (key && better(byName.get(key))) byName.set(key, row);
        }
        const byInitial = new Map();
        for (const [key, row] of byName) {
            if (!artistURL(row)) continue;
            const name = String(row.Artist || row.Name || '').trim();
            const initial = key[0];
            if (!byInitial.has(initial)) byInitial.set(initial, []);
            byInitial.get(initial).push({ row, name, key });
        }
        for (const group of byInitial.values()) group.sort((a,b) => b.name.length - a.name.length);
        return { byID, byName, byInitial };
    }

    // Match known artist names before splitting punctuation. This preserves
    // Tyler, The Creator and Earth, Wind & Fire, but splits Drake&Don Toliver.
    function resolveBillboardArtists(rawText, rawIDs, index, structuredLinks) {
        const text = String(rawText || "").trim();
        if (!text) return [];
        const ids = normalizeArtistIDs(rawIDs);
        const byID = index.byID, byName = index.byName;
        const norm = artistKey;
        if (Array.isArray(structuredLinks) && structuredLinks.length) {
            const credits = structuredLinks.map(credit => ({
                name: String(credit?.Artist || credit?.Name || credit?.name || '').trim(),
                rawName: String(credit?.CreditName || credit?.Artist || credit?.Name || credit?.name || '').trim(),
                url: artistURL(credit)
            }));
            if (credits.every(credit => credit.name && credit.rawName)) {
                const tokens = credits.map(credit => norm(credit.rawName));
                const pattern = tokens.join('(?:featuring|feat|ft|with|and|vs|x)?');
                if (tokens.every(Boolean) && new RegExp(`^${pattern}$`, 'u').test(norm(text))) {
                    return credits.map(credit => ({
                        name: credit.name,
                        url: credit.url || artistURL(byName.get(norm(credit.name)))
                    }));
                }
            }
        }
        function matchesAt(pos) {
            const rest = text.slice(pos);
            const matches = [];
            const chars = Array.from(rest);
            const candidates = index.byInitial.get(norm(rest)[0]) || [];
            for (const item of candidates) {
                // A punctuation-insensitive comparison of a bounded prefix,
                // while allowing spacing and accents to differ.
                const min = Math.max(1, item.name.length - 4);
                const max = Math.min(chars.length, item.name.length + 8);
                for (let len=min; len<=max; len++) {
                    const part = chars.slice(0,len).join('');
                    if (norm(part) !== item.key) continue;
                    const next = rest.slice(part.length);
                    if (next && !/^[\s,&+\/]/.test(next)
                        && !/^X(?=[A-ZÀ-ÖØ-Þ])/u.test(next)
                        && !/^(?:featuring|feat\.?|ft\.?|with|and)(?=[A-ZÀ-ÖØ-Þ]|\s|$)/i.test(next)) continue;
                    matches.push({ length:part.length, row:item.row, name:part.trim() });
                    break;
                }
            }
            return matches;
        }
        const memo = new Map();
        function solve(pos) {
            if (memo.has(pos)) return memo.get(pos);
            if (pos === text.length) return [];
            const tail = text.slice(pos);
            const sep = tail.match(/^(?:[\s,&+\/]+|X(?=[A-ZÀ-ÖØ-Þ])|(?:featuring|feat\.?|ft\.?|with|and)(?=[A-ZÀ-ÖØ-Þ]|\s|$)\s*)/i);
            if (sep) {
                const result = solve(pos + sep[0].length);
                if (result) { memo.set(pos,result); return result; }
            }
            for (const match of matchesAt(pos)) {
                const rest = solve(pos + match.length);
                if (rest) {
                    const result = [{name:match.name, url:artistURL(match.row), artistId:match.row.ArtistID}, ...rest];
                    memo.set(pos,result);
                    return result;
                }
            }
            memo.set(pos,null);
            return null;
        }
        const parsed = solve(0);
        if (parsed?.length) return parsed;

        // Structured links are only safe when their identities match the raw
        // display; never assign links by array index alone.
        if (Array.isArray(structuredLinks) && structuredLinks.length) {
            const cleaned = structuredLinks.map(a => {
                const name = String(a?.name || a?.Artist || '').trim();
                const known = byID.get(String(a?.artistId ?? a?.ArtistID ?? '')) || byName.get(norm(name));
                const verified = known && norm(known.Artist || known.Name) === norm(name) ? known : byName.get(norm(name));
                return {name, url:artistURL(verified)};
            }).filter(a => a.name);
            if (cleaned.length && norm(cleaned.map(a=>a.name).join('')) === norm(text)) return cleaned;
        }

        // Conservative fallback: retain unrecognized raw artist text rather
        // than invent a link or split a real band's name incorrectly.
        const exact = byName.get(norm(text));
        if (exact && artistURL(exact)) return [{name:text,url:artistURL(exact),artistId:exact.ArtistID}];
        console.warn('[Billboard] Unresolved artist:', {text, ids});
        return [{name:text,url:null}];
    }

    function fallbackArtistLinks(artistText) {
        const name = String(artistText || "").trim();

        if (!name) {
            return [];
        }

        return [{
            name,
            url: null
        }];
    }

    const pager = createChartListPager();
    let loadVersion = 0;

    async function loadChartData(market) {
        const chartFiles = market.files.map(file => JSON_BASE + file);
        const currentVersion = ++loadVersion;
        pager.stop();
        const titleEl = document.getElementById("countryName");
        const logoEl = document.getElementById("platformLogo");
        const icon = document.getElementById("countryIcon");
        const songList = document.getElementById("songList");
        const chartDate = document.getElementById("billboardChartDate");
        if (chartDate) chartDate.hidden = true;

        if (titleEl) {
            titleEl.textContent =
                market.name;
        }

        if (logoEl) {
            logoEl.src = platformLogoUrl;
            logoEl.alt = "Billboard";
        }

        if (icon) {
            icon.hidden = market.marketCode === "GLOBAL";
            if (!icon.hidden) {
                icon.src = "https://flagcdn.com/w40/" + market.marketCode.toLowerCase() + ".png";
                icon.alt = market.name;
            }
        }

        if (songList) {
            songList.innerHTML =
                "<li>Loading Billboard data...</li>";
        }

        try {
            /*
             * Only the chart JSON is mandatory.
             *
             * SI / TS / SP / ARTIST_FEATURES are optional enrichment.
             * A missing support file must NOT blank the whole Billboard page.
             */
            const [
                data,
                siData,
                tsData,
                spData,
                artistFeatures
            ] = await Promise.all([
                fetchFirstAvailable(
                    chartFiles,
                    "chart",
                    true
                ),
                fetchFirstAvailable(
                    supportFiles.si,
                    "SI",
                    false
                ),
                fetchFirstAvailable(
                    supportFiles.ts,
                    "TS",
                    false
                ),
                fetchFirstAvailable(
                    supportFiles.sp,
                    "SP",
                    false
                ),
                fetchAllAvailable(
                    supportFiles.artist,
                    "ARTIST_FEATURES"
                )
            ]);

            if (!Array.isArray(data) || data.length === 0) {
                throw new Error(
                    "Billboard chart is empty."
                );
            }

            const siMap = makeMap(siData, "SongID");
            const tsMap = makeMap(tsData, "SongID");
            const spMap = makeMap(spData, "SongID");
            const artistIndex = buildArtistIndex(artistFeatures);

            const merged = data.map(entry => {
                const id = String(entry?.SongID ?? "");
                const si = siMap.get(id) || {};
                const ts = tsMap.get(id) || {};
                const sp = spMap.get(id) || {};

                const title =
                    entry.Title ||
                    si.Title ||
                    "Unknown Title";

                const artistText =
                    entry.Artist ||
                    si.Artist ||
                    "Unknown Artist";

                const finalArtistLinks = resolveBillboardArtists(
                    artistText,
                    entry.ArtistID || si.ArtistID,
                    artistIndex,
                    entry.ArtistLinks || si.ArtistLinks
                );

                return {
                    SongID: id,
                    Position: entry.Position,
                    ChartDate: entry.ChartDate,
                    Title: title,
                    ArtistNames: finalArtistLinks,
                    CoverImage:
                        entry.CoverImage ||
                        ts.CoverImage ||
                        "images/backgroundlogo.png",
                    SpotifyURL:
                        entry.Spotify_URL ||
                        entry.SpotifyURL ||
                        sp.Spotify_URL ||
                        sp.SpotifyURL ||
                        null
                };
            });

            if (currentVersion !== loadVersion) return;

            const date = market.chartDate || merged.find(song => song.ChartDate)?.ChartDate;
            if (chartDate && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
                chartDate.dateTime = date;
                chartDate.textContent = "Chart date " + date;
                chartDate.hidden = false;
            }
            updateSongListUI(merged);

        } catch (error) {
            if (currentVersion !== loadVersion) return;
            console.error(
                "Error loading Billboard data:",
                error
            );

            if (songList) {
                const message = document.createElement("li");
                message.textContent = "No Billboard chart data available for " + market.name + ".";
                songList.replaceChildren(message);
            }
        }
    }

    async function loadMarkets() {
        try {
            const index = await fetchJson(JSON_BASE + "billboard_markets.json");
            if (!Array.isArray(index?.markets)) return fallbackMarkets;

            const markets = new Map();
            for (const entry of index.markets) {
                const marketCode = String(entry?.marketCode ?? "").trim().toUpperCase();
                const name = typeof entry?.name === "string" ? entry.name.trim() : "";
                const file = entry?.file;
                if (!/^(GLOBAL|[A-Z]{2})$/.test(marketCode) || !name ||
                    typeof file !== "string" || !/^billboard_[a-z0-9]+\.json$/.test(file)) continue;
                markets.set(marketCode, { marketCode, name, files: [file], chartDate: entry.chartDate });
            }
            return markets.size || !index.markets.length ? [...markets.values()] : fallbackMarkets;
        } catch {
            return fallbackMarkets;
        }
    }

    async function initMarkets() {
        const markets = await loadMarkets();
        const select = document.getElementById("chartSelect");
        if (!markets.length) {
            if (select) select.replaceChildren(new Option("No markets available"));
            document.getElementById("songList").textContent = "No Billboard chart data available.";
            return;
        }

        if (select) {
            const byCode = new Map(markets.map(market => [market.marketCode, market]));
            select.replaceChildren(...markets.map(market => new Option(market.name, market.marketCode)));
            select.disabled = false;
            select.addEventListener("change", () => loadChartData(byCode.get(select.value)));
        }
        loadChartData(markets[0]);
    }

    initMarkets();

    function updateSongListUI(songs) {
        const songList =
            document.getElementById("songList");

        if (!songList) {
            return;
        }

        pager.render(songList, songs, song => {
            const li =
                document.createElement("li");

            const rank =
                document.createElement("div");
            rank.className = "song-rank";
            rank.textContent =
                `${song.Position}.`;

            const img =
                document.createElement("img");
            img.loading = "lazy";
            img.src =
                song.CoverImage ||
                "images/backgroundlogo.png";
            img.alt =
                `${song.Title} Cover`;

            img.addEventListener(
                "error",
                () => {
                    img.src =
                        "images/backgroundlogo.png";
                },
                { once: true }
            );

            const info =
                document.createElement("div");
            info.className =
                "song-info-list";

            const title =
                document.createElement("span");
            title.className =
                "song-title";
            title.textContent =
                song.Title;

            const artistContainer =
                document.createElement("div");
            artistContainer.className =
                "song-artist";

            song.ArtistNames.forEach(
                (artistObj, index) => {
                    if (artistObj.url) {
                        const link =
                            document.createElement("a");

                        link.href =
                            artistObj.url;
                        link.textContent =
                            artistObj.name;
                        link.target =
                            "_blank";
                        link.rel =
                            "noopener noreferrer";
                        link.style.color =
                            "#3498db";
                        link.style.textDecoration =
                            "underline";

                        artistContainer.appendChild(
                            link
                        );
                    } else {
                        const span =
                            document.createElement("span");

                        span.textContent =
                            artistObj.name;

                        artistContainer.appendChild(
                            span
                        );
                    }

                    if (
                        index <
                        song.ArtistNames.length - 1
                    ) {
                        artistContainer.appendChild(
                            document.createTextNode(", ")
                        );
                    }
                }
            );

            info.appendChild(title);
            info.appendChild(
                artistContainer
            );

            li.appendChild(rank);
            li.appendChild(img);
            li.appendChild(info);

            li.addEventListener(
                "click",
                () => {
                    document
                        .querySelectorAll(
                            ".song-list li"
                        )
                        .forEach(el =>
                            el.classList.remove(
                                "selected"
                            )
                        );

                    li.classList.add(
                        "selected"
                    );
                }
            );

            if (song.SpotifyURL) {
                img.style.cursor =
                    "pointer";

                img.addEventListener(
                    "click",
                    event => {
                        event.stopPropagation();

                        const isSelected =
                            li.classList.contains(
                                "selected"
                            );

                        if (!isSelected) {
                            document
                                .querySelectorAll(
                                    ".song-list li"
                                )
                                .forEach(el =>
                                    el.classList.remove(
                                        "selected"
                                    )
                                );

                            li.classList.add(
                                "selected"
                            );
                        } else {
                            window.open(
                                song.SpotifyURL,
                                "_blank",
                                "noopener"
                            );
                        }
                    }
                );
            }

            return li;
        });
    }
});
