document.addEventListener("DOMContentLoaded", () => {
    const chartsBase = "DATABASES/ALL_JSON/";
    const artistBase = "DATABASES/TOP_ARTISTS/";
    const defaultImage = "images/backgroundlogo.png";
    const platform = document.getElementById("artistPlatformSelect");
    const view = document.getElementById("topListSelect");
    const title = document.getElementById("listName");
    const source = document.getElementById("artistRankingSource");
    const list = document.getElementById("songList");
    const pager = createChartListPager();
    const requests = new Map();
    const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
    // Verified countries for artists whose catalog entries lack them.
    const verifiedCountries = new Map([
        ["104097", "FR"], // Mauvais djo (French music scene)
        ["97274", "GB"], // Harry Styles
        ["103604", "CO"], // Koddy G
        ["104588", "CZ"], // P T K
    ]);
    const countryCode = value => {
        const code = String(value ?? "").trim().toUpperCase().replace(/^UK$/, "GB");
        return /^[A-Z]{2}$/.test(code) && code !== "ZZ" && regionNames.of(code) !== code ? code : "";
    };
    let version = 0;

    function read(path) {
        if (!requests.has(path)) {
            requests.set(path, fetch(path, { cache: "no-cache" }).then(response => {
                if (!response.ok) throw new Error("Could not load artist data.");
                return response.json();
            }).catch(error => {
                requests.delete(path);
                throw error;
            }));
        }
        return requests.get(path);
    }

    const key = value => String(value ?? "").normalize("NFKC").trim().toLowerCase();
    const artistUrl = value => /^https:\/\/open\.spotify\.com\/artist\/[a-z0-9]+(?:\?.*)?$/i.test(value || "") ? value : "";

    function artistCatalog(rows) {
        const byID = new Map(), byURL = new Map(), byName = new Map();
        for (const row of rows) {
            if (row.ArtistID != null && row.ArtistID !== "") byID.set(String(row.ArtistID), row);
            const url = artistUrl(row.SpotifyURL)?.split("?")[0];
            if (url) byURL.set(url, row);
            const name = key(row.Artist);
            if (name) byName.set(name, byName.has(name) ? null : row);
        }
        return row => byID.get(String(row.ArtistID)) ||
            byURL.get(artistUrl(row.SpotifyURL)?.split("?")[0]) ||
            byName.get(key(row.Artist)) || {};
    }

    function calculateArtists(editions, getArtist) {
        const artists = new Map();
        for (const { rows, depth } of editions) {
            for (const track of rows) {
                const rank = Number(track.Position);
                if (!Number.isInteger(rank) || rank < 1 || rank > depth) continue;
                const credits = Array.isArray(track.ArtistLinks) && track.ArtistLinks.length
                    ? track.ArtistLinks : [{ Artist: track.Artist }];
                const counted = new Set();
                for (const credit of credits) {
                    const entry = { ...credit, Artist: credit.Artist || credit.Name || credit.name };
                    if (!entry.Artist) continue;
                    const artist = getArtist(entry);
                    const id = artist.ArtistID ?? entry.ArtistID ?? (artistUrl(entry.SpotifyURL) || key(entry.Artist));
                    if (counted.has(id)) continue;
                    counted.add(id);
                    if (!artists.has(id)) artists.set(id, { ...entry, ...artist, points: 0 });
                    artists.get(id).points += (depth - rank + 1) / depth;
                }
            }
        }
        return [...artists.values()].sort((a, b) => b.points - a.points || a.Artist.localeCompare(b.Artist))
            .slice(0, 100).map((artist, index) => ({ ...artist, Position: index + 1 }));
    }

    async function platformRanking(code, news, getArtist) {
        if (news) {
            const debuts = await read(chartsBase + "artist_debuts.json");
            return {
                rows: debuts.Platforms[code] || [],
                note: "First Flamingo chart appearance · " + debuts.Week + " · All markets",
                empty: "No artist debuts recorded for this platform this week.",
            };
        }
        const manifest = await read(chartsBase + "chart_views_manifest.json");
        const charts = manifest.Charts.filter(chart => chart.Platform === code);
        const global = charts.find(chart => chart.Market === "GLOBAL");
        const comparable = global ? [global] : charts;
        const editionLabel = global ? "Global chart" : comparable.length + " national charts";
        if (!comparable.length) return { rows: [], note: global ? editionLabel : "", empty: "No comparable edition is available." };

        const editions = [];
        for (let start = 0; start < comparable.length; start += 12) {
            const batch = comparable.slice(start, start + 12);
            editions.push(...await Promise.all(batch.map(async chart => {
                const general = await read(chartsBase + chart.GeneralFile);
                return { rows: general, depth: Math.max(...general.map(track => Number(track.Position) || 0)) };
            })));
        }
        return {
            rows: calculateArtists(editions, getArtist),
            note: "Based on track chart positions · " + editionLabel,
            empty: "No artists in this edition.",
        };
    }

    function renderArtist(artist, feature) {
        const li = document.createElement("li");
        const rank = document.createElement("div");
        rank.className = "song-rank";
        rank.textContent = artist.Position + ".";
        const image = document.createElement("img");
        image.loading = "lazy";
        image.alt = "";
        image.src = artist.SpotifyImageURL || feature.SpotifyImageURL || defaultImage;
        image.addEventListener("error", () => { image.src = defaultImage; }, { once: true });
        const info = document.createElement("div");
        info.className = "song-info-list";
        const name = document.createElement("span");
        name.className = "song-title";
        name.textContent = artist.Artist || feature.Artist;
        info.appendChild(name);
        li.append(rank, image, info);

        const country = countryCode(artist.Country) || countryCode(feature.Country) ||
            verifiedCountries.get(String(artist.ArtistID || feature.ArtistID));
        if (country) {
            const countryName = regionNames.of(country);
            const label = document.createElement("span");
            label.className = "artist-country";
            const flag = document.createElement("img");
            flag.alt = "";
            flag.loading = "lazy";
            flag.src = "https://flagcdn.com/w40/" + country.toLowerCase() + ".png";
            flag.addEventListener("error", () => flag.remove(), { once: true });
            label.append(flag, countryName);
            li.appendChild(label);
        }

        const url = artistUrl(artist.SpotifyURL) || artistUrl(feature.SpotifyURL);
        li.addEventListener("click", () => {
            for (const row of list.querySelectorAll(".selected")) row.classList.remove("selected");
            li.classList.add("selected");
        });
        if (url) {
            image.style.cursor = "pointer";
            image.addEventListener("click", event => {
                event.stopPropagation();
                if (li.classList.contains("selected")) window.open(url, "_blank", "noopener,noreferrer");
                else li.click();
            });
        }
        return li;
    }

    async function load() {
        const current = ++version;
        const code = platform.value;
        const news = view.value === "artists_new";
        const scope = platform.selectedOptions[0].textContent;
        title.textContent = `TOP ARTISTS - ${scope.toUpperCase()} - ${news ? "NEWS" : "GENERAL"}`;
        pager.stop();
        source.hidden = true;
        list.textContent = "Loading artist data…";
        try {
            const getArtist = artistCatalog(await read(chartsBase + "ARTIST_FEATURES.json"));
            if (current !== version) return;
            const ranking = code === "flamingo"
                ? {
                    rows: await read(news
                        ? artistBase + "artists_new.json"
                        : chartsBase + "artists_top15_flamingo_current_week.json"),
                    empty: "No artists in this ranking."
                }
                : await platformRanking(code, news, getArtist);
            if (current !== version) return;
            if (news && code === "flamingo" && ranking.rows.length) ranking.note = "First Flamingo chart appearance · " + ranking.rows[0].FirstChartWeek;
            source.textContent = ranking.note || "";
            source.hidden = !ranking.note;
            if (!ranking.rows.length) {
                list.textContent = ranking.empty;
                return;
            }
            pager.render(list, ranking.rows, artist => renderArtist(artist, getArtist(artist)));
        } catch {
            if (current === version) list.textContent = "Could not load this artist ranking.";
        }
    }

    const requested = new URLSearchParams(window.location.search).get("chart");
    view.value = requested === "artists_new" ? "artists_new" : "artists_general";
    platform.addEventListener("change", load);
    view.addEventListener("change", load);
    load();
});
