(() => {
	// ======================================================
	// FLAMINGO DISPLAY / DISPLAYER.JS - MASTER COMPATIBLE
	// ======================================================

	const $  = (sel, root = document) => root.querySelector(sel);
	const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

	const JSON_BASE_SONGS   = "DATABASES/TOP_SONGS/";
	const JSON_BASE_ARTISTS = "DATABASES/TOP_ARTISTS/";
	const JSON_BASE_ALL     = "DATABASES/ALL_JSON/";
	const DEFAULT_COVER = "images/backgroundlogo.png";

	const _cache = new Map();

	function safeExternalURL(value) {
		try {
			const url = new URL(value);
			return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
		} catch {
			return null;
		}
	}

	function normalizeText(value) {
		return String(value ?? "")
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.toLowerCase()
			.replace(/\s+/g, " ")
			.trim();
	}

	function firstNonEmpty(...values) {
		for (const v of values) {
			if (typeof v === "string" && v.trim() !== "") return v.trim();
			if (v !== null && v !== undefined && v !== "") return v;
		}
		return "";
	}

	function safeSongID(value) {
		const n = Number(value);
		return Number.isFinite(n) ? String(Math.trunc(n)) : String(value ?? "").trim();
	}

	async function getJSON(url) {
		if (_cache.has(url)) return _cache.get(url);

		const p = (async () => {
			try {
				const res = await fetch(url, { cache: "no-cache" });

				if (!res.ok) {
					console.warn(`[getJSON] ${url} -> ${res.status}`);
					return [];
				}

				return await res.json();
			} catch (err) {
				console.error(`[getJSON] error para ${url}:`, err);
				return [];
			}
		})();

		_cache.set(url, p);
		return p;
	}

	async function getFirstAvailableJSON(basePath, candidates) {
		for (const name of candidates) {
			const data = await getJSON(basePath + name);
			if (Array.isArray(data) && data.length > 0) {
				console.info(`[JSON] Usando ${basePath + name}`);
				return data;
			}
		}
		console.warn("[JSON] Ningún archivo disponible:", candidates);
		return [];
	}

	function indexBy(arr, key, mapValue = x => x) {
		const m = Object.create(null);
		for (const it of Array.isArray(arr) ? arr : []) {
			if (!it || !Object.prototype.hasOwnProperty.call(it, key)) continue;
			const rawKey = it[key];
			const stringKey = safeSongID(rawKey);
			m[stringKey] = mapValue(it);
			m[rawKey] = mapValue(it);
		}
		return m;
	}

	let metaReady;
	const meta = {
		siMap: Object.create(null),
		tsMap: Object.create(null),
		spMap: Object.create(null),		artistByName: Object.create(null),
		appleSiMap: Object.create(null),
		appleTsMap: Object.create(null),
		appleSpMap: Object.create(null),
		billboardSiMap: Object.create(null),
		billboardTsMap: Object.create(null),
		billboardSpMap: Object.create(null),
	};

	function registerArtistFeature(a, preserveExisting = false) {
		if (!a || !a.Artist) return;

		const name = String(a.Artist).trim();
		const key = normalizeText(name);

		const normalized = {
			Artist: name,
			SpotifyURL: firstNonEmpty(a.SpotifyURL, a.Spotify_URL),
			SpotifyImageURL: firstNonEmpty(a.SpotifyImageURL, a.Image, a.image, a.CoverImage),
		};
		if (key && (!preserveExisting || !meta.artistByName[key])) meta.artistByName[key] = normalized;

		if (a.Alias) {
			String(a.Alias)
				.split(/[,;|]/)
				.map(x => normalizeText(x))
				.filter(Boolean)
				.forEach(aliasKey => {
					if (!meta.artistByName[aliasKey]) meta.artistByName[aliasKey] = normalized;
				});
		}
	}

	function getArtistFeatureByName(name) {
		return meta.artistByName[normalizeText(name)] || null;
	}

	function getSongURL(songID, entry = {}) {
		const id = safeSongID(songID);
		return firstNonEmpty(
			entry.SpotifyURL,
			entry.Spotify_URL,
			meta.spMap[id],
			meta.appleSpMap[id],
			meta.billboardSpMap[id],
			null
		);
	}

	function getSongImage(songID, entry = {}, platform = "") {
		const id = safeSongID(songID);
		let ts = meta.tsMap[id] || {};

		if (platform === "apple_music" && meta.appleTsMap[id]) ts = meta.appleTsMap[id];
		if (platform === "billboard" && meta.billboardTsMap[id]) ts = meta.billboardTsMap[id];

		return firstNonEmpty(entry.CoverImage, entry.Image, entry.image, ts.CoverImage, DEFAULT_COVER);
	}

	function getSongSI(songID, entry = {}, platform = "") {
		const id = safeSongID(songID);
		let si = meta.siMap[id] || {};

		if (platform === "apple_music" && meta.appleSiMap[id]) si = meta.appleSiMap[id];
		if (platform === "billboard" && meta.billboardSiMap[id]) si = meta.billboardSiMap[id];

		return {
			Title: firstNonEmpty(si.Title, entry.Title, "Unknown Title"),
			Artist: firstNonEmpty(si.Artist, entry.Artist, "Unknown Artist"),
			ArtistID: firstNonEmpty(si.ArtistID, entry.ArtistID, ""),
		};
	}

	function splitArtistNames(artistText) {
		return String(artistText || "")
			.split(",")
			.map(x => x.trim())
			.filter(Boolean);
	}

	function ensureMetaLoaded() {
		if (metaReady) return metaReady;

		metaReady = (async () => {
			const [
				si,
				ts,
				sp,
				artistFeatures,
				appleSi,
				appleTs,
				appleSp,
				appleArtistFeatures,
				billboardSi,
				billboardTs,
				billboardSp,
				billboardArtistFeatures,
			] = await Promise.all([
				getJSON(`${JSON_BASE_ALL}SI.json`),
				getJSON(`${JSON_BASE_ALL}TS.json`),
				getJSON(`${JSON_BASE_ALL}SP.json`),
				getJSON(`${JSON_BASE_ALL}ARTIST_FEATURES.json`),

				getFirstAvailableJSON(JSON_BASE_ALL, ["APPLE_SI.json", "APPLEMUSIC_SI.json", "APPLE_MUSIC_SI.json"]),
				getFirstAvailableJSON(JSON_BASE_ALL, ["APPLE_TS.json", "APPLEMUSIC_TS.json", "APPLE_MUSIC_TS.json"]),
				getFirstAvailableJSON(JSON_BASE_ALL, ["APPLE_SP.json", "APPLEMUSIC_SP.json", "APPLE_MUSIC_SP.json"]),
				getFirstAvailableJSON(JSON_BASE_ALL, ["APPLE_ARTIST_FEATURES.json", "APPLEMUSIC_ARTIST_FEATURES.json", "APPLE_MUSIC_ARTIST_FEATURES.json"]),

				getFirstAvailableJSON(JSON_BASE_ALL, ["BILLBOARD_SI.json", "BB_SI.json"]),
				getFirstAvailableJSON(JSON_BASE_ALL, ["BILLBOARD_TS.json", "BB_TS.json"]),
				getFirstAvailableJSON(JSON_BASE_ALL, ["BILLBOARD_SP.json", "BB_SP.json"]),
				getFirstAvailableJSON(JSON_BASE_ALL, ["BILLBOARD_ARTIST_FEATURES.json", "BB_ARTIST_FEATURES.json"]),
			]);

			meta.siMap = indexBy(si, "SongID");
			meta.tsMap = indexBy(ts, "SongID");
			meta.spMap = indexBy(sp, "SongID", x => firstNonEmpty(x.Spotify_URL, x.SpotifyURL));

			meta.appleSiMap = indexBy(appleSi, "SongID");
			meta.appleTsMap = indexBy(appleTs, "SongID");
			meta.appleSpMap = indexBy(appleSp, "SongID", x => firstNonEmpty(x.Spotify_URL, x.SpotifyURL));

			meta.billboardSiMap = indexBy(billboardSi, "SongID");
			meta.billboardTsMap = indexBy(billboardTs, "SongID");
			meta.billboardSpMap = indexBy(billboardSp, "SongID", x => firstNonEmpty(x.Spotify_URL, x.SpotifyURL));

			// Global MASTER artist metadata is canonical and must never be overwritten
			// by service-specific snapshots. Secondary sources only fill missing artists.
			(Array.isArray(artistFeatures) ? artistFeatures : [])
				.forEach(a => registerArtistFeature(a, false));
			(Array.isArray(appleArtistFeatures) ? appleArtistFeatures : [])
				.forEach(a => registerArtistFeature(a, true));
			(Array.isArray(billboardArtistFeatures) ? billboardArtistFeatures : [])
				.forEach(a => registerArtistFeature(a, true));

			console.log("[META] Metadata cargada correctamente");
		})();

		return metaReady;
	}

	function makeRankingCard(row, artistView, feature) {
		const card = document.createElement("article");
		card.className = artistView ? "chart-card artist-card" : "chart-card";
		const name = artistView ? row.Artist : row.Title;
		const image = document.createElement("img");
		image.className = "chart-img";
		image.src = (artistView ? row.SpotifyImageURL || feature?.SpotifyImageURL : row.CoverImage) || DEFAULT_COVER;
		image.alt = name || "";
		image.loading = "lazy";
		image.onerror = () => { image.onerror = null; image.src = DEFAULT_COVER; };
		const url = safeExternalURL(row.SpotifyURL || row.Spotify_URL || feature?.SpotifyURL);
		if (url) {
			const link = document.createElement("a");
			link.href = url;
			link.target = "_blank";
			link.rel = "noopener noreferrer";
			link.appendChild(image);
			card.appendChild(link);
		} else {
			card.appendChild(image);
		}
		const title = document.createElement("div");
		title.className = "chart-title";
		title.textContent = name;
		card.appendChild(title);
		if (artistView) {
			const country = String(row.Country || feature?.Country || "").trim().toLowerCase();
			if (/^[a-z]{2}$/.test(country)) {
				const code = country === "uk" ? "gb" : country;
				const flag = document.createElement("img");
				flag.src = "https://flagcdn.com/24x18/" + code + ".png";
				flag.alt = new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase());
				flag.width = 24;
				flag.height = 18;
				flag.loading = "lazy";
				flag.onerror = () => flag.remove();
				card.appendChild(flag);
			}
		} else {
			const artist = document.createElement("div");
			artist.className = "chart-artist";
			const credit = String(row.Artist || "");
			const credits = (row.ArtistLinks || row.Artists || []).map(entry => {
				const label = entry.Artist || entry.name || "";
				return { label, start: label ? credit.indexOf(label) : -1, url: safeExternalURL(entry.SpotifyURL || entry.Spotify_URL || entry.url) };
			}).filter(entry => entry.start >= 0 && entry.url).sort((a, b) => a.start - b.start);
			let cursor = 0;
			for (const entry of credits) {
				if (entry.start < cursor) continue;
				artist.appendChild(document.createTextNode(credit.slice(cursor, entry.start)));
				const link = document.createElement("a");
				link.href = entry.url;
				link.target = "_blank";
				link.rel = "noopener noreferrer";
				link.textContent = entry.label;
				artist.appendChild(link);
				cursor = entry.start + entry.label.length;
			}
			artist.appendChild(document.createTextNode(credit.slice(cursor)));
			card.appendChild(artist);
		}
		return card;
	}
	function initRankingPanel(container, tabs, paths, artistView) {
		if (!container) return;
		let version = 0;
		async function render(key) {
			const request = ++version;
			for (const tab of tabs) {
				const active = tab.dataset.chart === key;
				tab.classList.toggle("active", active);
				tab.setAttribute("aria-pressed", String(active));
			}
			container.textContent = "Loading ranking…";
			const [data, features] = await Promise.all([
				getJSON(paths[key]),
				artistView ? getJSON(JSON_BASE_ALL + "ARTIST_FEATURES.json") : [],
			]);
			if (request !== version) return;
			if (!Array.isArray(data) || !data.length) {
				container.textContent = "Could not load the " + key.toUpperCase() + " ranking.";
				return;
			}
			const byID = indexBy(features, "ArtistID");
			container.replaceChildren(...data.slice(0, 5).map(row =>
				makeRankingCard(row, artistView, byID[row.ArtistID])
			));
		}
		for (const tab of tabs) tab.addEventListener("click", () => render(tab.dataset.chart));
		render("general");
	}

	const songRankings = {
		general: JSON_BASE_ALL + "top_15_flamingo_current_week.json",
		new: JSON_BASE_SONGS + "top_15_new_songs.json",
	};
	const artistRankings = {
		general: JSON_BASE_ALL + "artists_top15_flamingo_current_week.json",
		new: JSON_BASE_ARTISTS + "artists_top15_new.json",
	};

	async function renderHomeStory(panel, path, isArtist = false) {
		if (!panel) return;
		const rows = await getJSON(path);
		const leader = (Array.isArray(rows) ? rows : []).find(row => Number(row?.Position) === 1);
		const headline = $("h2", panel);
		const title = isArtist ? leader?.Artist : leader?.Title;
		if (!title) {
			headline.textContent = "Ranking unavailable";
			return;
		}

		headline.textContent = title;
		const summary = $(".home-summary", panel);
		if (summary) {
			const countries = Number(leader.CountryCount);
			const reach = Number.isInteger(countries) && countries > 0
				? " · Charted in " + countries + (countries === 1 ? " market" : " markets")
				: "";
			summary.textContent = (leader.Artist || "") + reach;
		}
		$(".home-date", panel).textContent = formatChartWeekRange(leader.CurrentWeek);

		const cover = $(".home-cover", panel);
		if (cover) {
			cover.addEventListener("error", () => { cover.src = DEFAULT_COVER; }, { once: true });
			cover.src = safeExternalURL(isArtist ? leader.SpotifyImageURL : leader.CoverImage) || DEFAULT_COVER;
			cover.hidden = false;
		}
	}

	renderHomeStory($("#homeLead"), songRankings.general);
	renderHomeStory($("#homeNew"), songRankings.new);
	renderHomeStory($("#homeArtist"), artistRankings.general, true);
	initRankingPanel($("#chartCardsContainer"), $$(".chart-tab"), songRankings, false);
	initRankingPanel($("#chartCardsContainerArtists"), $$(".chart-tab-artist"), artistRankings, true);

	// STREAMING HIGHLIGHTS
	// ======================================================
	(function initStreamingHighlights() {
		const container      = $("#chartCardsContainerStreaming");
		if (!container) return;
		const toggleButtons  = $$(".chart-tab-stream");
		const viewAllButton  = $("#viewAllButtonStreaming");

		const chartGroups = {
			spotify:         [["us", "gb", "es", "mx", "kr"]],
			apple_music:     [["us", "uk", "es", "mx", "kr"]],
			youtubeInsights: [["us", "gb", "es", "mx", "kr"]],
			billboard:       [["hot100", "global200"]],
		};

		let currentPlatform = "spotify";

		function platformFiles(platform, code) {
			if (platform === "spotify") {
				return [`SP_${code}.json`, `SPOTIFY_${code}.json`, `sp_${code}.json`];
			}

			if (platform === "apple_music") {
				return [
					`am_${code}.json`,
					`AM_${code}.json`,
					`APPLE_${code}.json`,
					`APPLE_MUSIC_${code}.json`,
					`apple_music_${code}.json`,
					`APPLEMUSIC_${code}.json`,
				];
			}

			if (platform === "youtubeInsights") {
				return [`yt_${code}.json`, `YOUTUBE_${code}.json`, `youtube_${code}.json`];
			}

			if (platform === "billboard") {
				if (code === "hot100") {
					return [
						"billboard_hot100.json",
						"billboard_us.json",
						"billboard_hot_100.json",
						"billboard_hot-100.json",
						"BILLBOARD_HOT100.json",
						"BB_hot100.json",
					];
				}

				if (code === "global200") {
					return [
						"billboard_global200.json",
						"billboard_global.json",
						"billboard_global_200.json",
						"billboard_global-200.json",
						"BILLBOARD_GLOBAL200.json",
						"BB_global200.json",
					];
				}
			}

			return [];
		}

		function makeArtistInline(artistText) {
			const wrapper = document.createElement("div");
			wrapper.className = "chart-artist";

			const names = splitArtistNames(artistText);
			if (!names.length) {
				wrapper.textContent = artistText || "Unknown Artist";
				return wrapper;
			}

			names.forEach((name, i) => {
				const feature = getArtistFeatureByName(name);
				const url = safeExternalURL(feature?.SpotifyURL);

				const node = url
					? Object.assign(document.createElement("a"), {
						href: url,
						target: "_blank",
						rel: "noopener noreferrer",
						textContent: name,
						style: "text-decoration:underline",
					})
					: Object.assign(document.createElement("span"), { textContent: name });

				wrapper.appendChild(node);
				if (i < names.length - 1) wrapper.appendChild(document.createTextNode(", "));
			});

			return wrapper;
		}

		function makeStreamCard(top5, code, platform) {
			if (!top5.length) return null;

			const card = document.createElement("div");
			card.className = "chart-card stream-card";

			const top = top5[0];

			const img = document.createElement("img");
			img.className = "chart-img";
			img.src = top.Image || DEFAULT_COVER;
			img.alt = top.Title;
			img.loading = "lazy";
			img.decoding = "async";
			img.onerror = () => { img.src = DEFAULT_COVER; };

			if (safeExternalURL(top.SpotifyURL)) {
				img.style.cursor = "pointer";
				img.addEventListener("click", () => window.open(safeExternalURL(top.SpotifyURL), "_blank", "noopener,noreferrer"));
			}

			const rank = document.createElement("div");
			rank.className = "chart-rank";

			if (platform !== "billboard") {
				const flagCode = code === "uk" ? "gb" : code;
				const flagImg = document.createElement("img");
				flagImg.src = `https://flagcdn.com/24x18/${flagCode}.png`;
				flagImg.alt = code;
				flagImg.className = "chart-flag";
				flagImg.loading = "lazy";
				flagImg.decoding = "async";
				rank.appendChild(flagImg);
			} else {
				rank.textContent = code === "hot100" ? "HOT 100" : code === "global200" ? "GLOBAL 200" : code.toUpperCase();
			}

			const title = document.createElement("div");
			title.className = "chart-title";
			title.textContent = top.Title;

			const artist = makeArtistInline(top.Artist);

			const buttonList = document.createElement("div");
			buttonList.className = "chart-others";

			for (const row of top5.slice(1, 5)) {
				const button = document.createElement("button");
				button.className = "stream-button-green";
				const rank = document.createElement("strong");
				rank.textContent = String(row.Position) + ".";
				const title = document.createElement("span");
				title.style.color = "#000000";
				title.textContent = row.Title;
				button.append(rank, " ", title);

				if (safeExternalURL(row.SpotifyURL)) {
					button.style.cursor = "pointer";
					button.addEventListener("click", () => window.open(safeExternalURL(row.SpotifyURL), "_blank", "noopener,noreferrer"));
				}

				buttonList.appendChild(button);
			}

			card.append(img, rank, title, artist, buttonList);
			return card;
		}

		async function renderGroup(codes, platform) {
			if (!container) return;

			await ensureMetaLoaded();
			container.textContent = "Loading...";

			const frag = document.createDocumentFragment();

			for (const code of codes) {
				const data = await getFirstAvailableJSON(JSON_BASE_ALL, platformFiles(platform, code));

				if (!Array.isArray(data) || data.length === 0) {
					console.warn(`[Streaming] Sin datos para ${platform}/${code}`);
					continue;
				}

				const top5 = data
					.slice()
					.sort((a, b) => (a.Position ?? 9999) - (b.Position ?? 9999))
					.slice(0, 5)
					.map(entry => {
						const id = safeSongID(entry.SongID);
						const platformKey = platform === "youtubeInsights" ? "youtube" : platform;
						const si = getSongSI(id, entry, platformKey);

						return {
							Position: entry.Position ?? "",
							Title: firstNonEmpty(si.Title, entry.Title, "Unknown Title"),
							Artist: firstNonEmpty(si.Artist, entry.Artist, "Unknown Artist"),
							Image: getSongImage(id, entry, platformKey),
							SpotifyURL: getSongURL(id, entry),
						};
					});

				const card = makeStreamCard(top5, code, platform);
				if (card) frag.appendChild(card);
			}

			requestAnimationFrame(() => {
				container.textContent = "";
				if (!frag.childNodes.length) {
					container.innerHTML = "<p>No data available.</p>";
				} else {
					container.appendChild(frag);
				}
			});
		}

		toggleButtons.forEach(btn => {
			btn.addEventListener("click", () => {
				toggleButtons.forEach(b => b.classList.remove("active"));
				btn.classList.add("active");

				currentPlatform = btn.dataset.platform;

				document.body.classList.toggle("apple_music-active", currentPlatform === "apple_music");
				document.body.classList.toggle("youtube-active", currentPlatform === "youtubeInsights");
				document.body.classList.toggle("billboard-active", currentPlatform === "billboard");

				if (viewAllButton) {
					viewAllButton.href =
						currentPlatform === "spotify"         ? "spotifycharts.html" :
						currentPlatform === "apple_music"     ? "applemusiccharts.html" :
						currentPlatform === "youtubeInsights" ? "youtubecharts.html" :
						                                         "billboardcharts.html";
				}

				renderGroup(chartGroups[currentPlatform][0], currentPlatform);
			}, { passive: true });
		});

		ensureMetaLoaded().then(() => {
			renderGroup(chartGroups[currentPlatform][0], currentPlatform);
		});
	})();
})();
