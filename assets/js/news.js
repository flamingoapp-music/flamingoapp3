(() => {
    const stories = [
{"url": "news-20270101-2100.html", "title": "Brazil’s six-million showdown goes to “Flash”", "edition": "YouTube · Brazil · 2026-12-27", "image": "images/news-20270101-2100.jpg"},
{"url": "news-20270101-2000.html", "title": "Fuerza Regida own every other spot in Mexico’s first five", "edition": "Spotify · Mexico · 2026-12-27", "image": "images/news-20270101-2000.jpg"},
{"url": "news-20270101-1930.html", "title": "Ella Langley leaves a gap of 469,269 plays at the top of YouTube US", "edition": "YouTube · United States · 2026-12-27", "image": "images/news-20270101-1930.jpg"},
{"url": "news-20261229-2300.html", "title": "The Weeknd edges Ella Langley by 2,369 plays in Canada", "edition": "YouTube Canada · 2026-12-27", "image": "images/news-20261229-2300.jpg"},
{"url": "news-20261229-1600.html", "title": "L2B lead France twice as Tiakola finds three ways onto the charts", "edition": "Spotify France · 2026-12-27", "image": "images/news-20261229-1600.jpg"},
{"url": "news-20261229-1300.html", "title": "“Vuelve” takes No. 1 on Flamingo · New Songs", "edition": "Flamingo · New Songs · 2026-W52", "image": "images/news-20261229-1300.jpg"},

    {
        "url": "spain-2026-dec27.html",
        "image": "images/spain-dec27.jpg",
        "edition": "Billboard · Spain · 26 Dec 2026",
        "title": "Quevedo appears five times in Spain’s Top 10, starting with a one-two alongside mvrk"
    },
    {
        "url": "olimpomx-2026-dec27.html",
        "image": "images/olimpomx-dec27.jpg",
        "edition": "Billboard · Mexico · 26 Dec 2026",
        "title": "Fuerza Regida claim four of Mexico’s first five spots"
    },
    {
        "url": "brazil-2026-dec27.html",
        "image": "images/brazil-dec27.jpg",
        "edition": "YouTube · Brazil · 27 Dec 2026",
        "title": "Two Brazilian hits clear six million plays, with just 25,919 between them"
    },
    {
        "url": "atlantic-2026-dec27.html",
        "image": "images/atlantic-dec27.jpg",
        "edition": "YouTube · US and UK · 27 Dec 2026",
        "title": "Ella Langley leads the US while Jamie Miller keeps Wham! at No. 2 in Britain"
    },
    {
        "url": "karol-2026-dec27.html",
        "image": "images/karol-dec27.jpg",
        "edition": "YouTube · Mexico and Chile · 27 Dec 2026",
        "title": "KAROL G, Judeline and rusowsky take two No. 1 spots with “BbY WOW”"
    }
,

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
