document.addEventListener("DOMContentLoaded", function () {
	const DEFAULT_COVER = "images/backgroundlogo.png";
	const paths = {
		top_general: "DATABASES/ALL_JSON/top_15_flamingo_current_week.json",
		top_new_songs: "DATABASES/TOP_SONGS/top_15_new_songs.json"
	};
	const select = document.getElementById("topListSelect");
	const requested = new URLSearchParams(window.location.search).get("chart");
	const selected = Object.hasOwn(paths, requested) ? requested : "top_general";
	const pager = createChartListPager();
	let loadVersion = 0;
	select.value = selected;
	select.addEventListener("change", () => loadTopData(select.value));
	loadTopData(selected);

	async function loadTopData(chart) {
		const current = ++loadVersion;
		const list = document.getElementById("songList");
		pager.stop();
		list.textContent = "Loading song data...";
		document.getElementById("listName").textContent = chart === "top_new_songs" ? "TOP SONGS - NEW" : "TOP SONGS - GENERAL";
		document.getElementById("platformLogo").src = "images/logo.png";
		try {
			const response = await fetch(paths[chart]);
			if (!response.ok) throw new Error("Could not load top songs.");
			const rows = await response.json();
			if (!Array.isArray(rows) || !rows.length) throw new Error("Empty top songs ranking.");
			if (current !== loadVersion) return;
			updateSongListUI(rows.slice(0, 5).map(row => {
				const credits = row.ArtistLinks?.length ? row.ArtistLinks : row.Artists;
				return {
					Position: row.Position,
					Title: row.Title,
					ArtistNames: credits?.length ? credits.map(artist => ({ name: artist.Artist || artist.name, url: artist.SpotifyURL || artist.Spotify_URL || artist.url })) : [{ name: row.Artist }],
					CoverImage: row.CoverImage || DEFAULT_COVER,
					SpotifyURL: row.Spotify_URL || row.SpotifyURL,
				};
			}));
		} catch (error) {
			if (current === loadVersion) list.textContent = "Could not load top songs.";
		}
	}
	function updateSongListUI(songs) {
		const songList = document.getElementById("songList");
		pager.render(songList, songs, song => {
			const li = document.createElement("li");

			const rank = document.createElement("div");
			rank.className = "song-rank";
			rank.textContent = `${song.Position}.`;

			const img = document.createElement("img");
			img.loading = "lazy";
			img.src = song.CoverImage || DEFAULT_COVER;
			img.alt = `${song.Title} Cover`;

			// ✅ fallback si la imagen falla al cargar
			img.onerror = () => {
				img.src = DEFAULT_COVER;
			};

			const info = document.createElement("div");
			info.className = "song-info-list";

			const title = document.createElement("span");
			title.className = "song-title";
			title.textContent = song.Title;

			const artistContainer = document.createElement("div");
			artistContainer.className = "song-artist";

			song.ArtistNames.forEach((artistObj, index) => {
				if (artistObj.url) {
					const link = document.createElement("a");
					link.href = artistObj.url;
					link.textContent = artistObj.name;
					link.target = "_blank";
					link.rel = "noopener noreferrer";
					link.style.color = "#3498db";
					link.style.textDecoration = "underline";
					artistContainer.appendChild(link);
				} else {
					const span = document.createElement("span");
					span.textContent = artistObj.name;
					artistContainer.appendChild(span);
				}
				if (index < song.ArtistNames.length - 1) {
					artistContainer.appendChild(document.createTextNode(", "));
				}
			});

			info.appendChild(title);
			info.appendChild(artistContainer);
			li.appendChild(rank);
			li.appendChild(img);
			li.appendChild(info);

			li.addEventListener("click", () => {
				document.querySelectorAll(".song-list li").forEach(el => el.classList.remove("selected"));
				li.classList.add("selected");
			});

			if (song.SpotifyURL) {
				img.style.cursor = "pointer";
				img.addEventListener("click", () => {
					const isSelected = li.classList.contains("selected");
					if (!isSelected) {
						document.querySelectorAll(".song-list li").forEach(el => el.classList.remove("selected"));
						li.classList.add("selected");
					} else {
						window.open(song.SpotifyURL, "_blank");
					}
				});
			}

			return li;
		});
	}
});
