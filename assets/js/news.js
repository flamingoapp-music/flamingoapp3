(() => {
    const stories = [

    {
        "url": "january-2026-dec26.html",
        "image": "images/january-dec26.jpg",
        "edition": "Flamingo · New music · 21–27 Dec 2026 · Provisional",
        "title": "Five songs to take into January once the holiday playlist ends"
    },
    {
        "url": "north-2026-dec26.html",
        "image": "images/north-dec26.jpg",
        "edition": "Spotify · US & Canada · 25 Dec 2026",
        "title": "Wham! win Canada by 495 streams as Brenda Lee takes the US"
    },
    {
        "url": "south-2026-dec26.html",
        "image": "images/south-dec26.jpg",
        "edition": "Spotify · South America · 25 Dec 2026",
        "title": "One song tops three of five South American charts"
    }
,
        {
            url: "top-artists-2026-w52.html",
            image: "images/w52-mariah.jpg",
            edition: "Flamingo · Top Artists · 21–27 Dec 2026",
            title: "Mariah Carey leads Flamingo with nine songs on the chart"
        },
        {
            url: "spotify-global-2026-12-20.html",
            image: "images/wham-20261220.jpg",
            edition: "Spotify Global · 20 Dec 2026",
            title: "Wham! hold off Mariah Carey by 482,097 streams"
        }
    ];

    function renderStory(story, featured = false) {
        const link = document.createElement("a");
        link.className = featured ? "news-card editorial-lead" : "news-card";
        link.href = story.url;

        const image = document.createElement("img");
        image.src = story.image;
        image.alt = "";
        image.loading = featured ? "eager" : "lazy";
        image.width = 160;
        image.height = 120;

        const copy = document.createElement("span");
        const edition = document.createElement("span");
        edition.className = "news-edition";
        edition.textContent = story.edition;
        const title = document.createElement("strong");
        title.textContent = story.title;
        copy.append(edition, title);
        link.append(image, copy);
        return link;
    }

    for (const list of document.querySelectorAll("[data-news-list]")) {
        const limit = Number(list.dataset.newsLimit) || stories.length;
        const current = window.location.pathname.split("/").pop();
        const entries = list.hasAttribute("data-news-related")
            ? stories.filter(story => story.url !== current)
            : stories;
        const hasLead = list.hasAttribute("data-news-lead");
        list.replaceChildren(...entries.slice(0, limit).map((story, index) =>
            renderStory(story, hasLead && index === 0)
        ));
    }

    const weekly = document.querySelector("[data-weekly-chart]");
    if (weekly && window.location.protocol !== "file:") {
        fetch("DATABASES/ALL_JSON/flamingo_global_top100.json", { cache: "no-cache" })
            .then(response => {
                if (!response.ok) throw new Error("Flamingo chart unavailable");
                return response.json();
            })
            .then(edition => {
                if (!Array.isArray(edition.Tracks) || !edition.Tracks.length || !edition.Week) return;
                const rows = edition.Tracks.slice(0, 5).map((track, index) => {
                    const row = document.createElement("li");
                    const rank = document.createElement("span");
                    rank.className = "weekly-rank";
                    rank.textContent = track.Position || index + 1;
                    const copy = document.createElement("span");
                    const title = document.createElement("strong");
                    title.textContent = track.Title;
                    const artist = document.createElement("small");
                    artist.textContent = track.Artist;
                    copy.append(title, artist);
                    row.append(rank, copy);
                    return row;
                });
                weekly.replaceChildren(...rows);
                const status = edition.Status === "PROVISIONAL" ? " · Provisional" : "";
                document.querySelector("[data-weekly-edition]").textContent = edition.Week + status;
            })
            .catch(() => { /* Keep the dated chart already in the page. */ });
    }
})();
