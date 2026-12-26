(async () => {
    let panel = document.querySelector("#pulse");
    const internal = !panel;
    if (internal) {
        if (!matchMedia("(min-width: 1100px) and (hover: hover) and (pointer: fine)").matches) return;
        panel = document.createElement("aside");
        panel.id = "pulse";
        panel.className = "pulse-sidebar";
        panel.setAttribute("aria-label", "Top 5 charts");
        panel.innerHTML = `
            <div class="controls"><b>TOP 5</b>
                <button type="button" aria-label="Previous chart" disabled>‹</button>
                <button type="button" aria-label="Next chart" disabled>›</button>
            </div>
            <h2><i class="pulse-icon" aria-hidden="true"></i><span>Flamingo General</span></h2>
            <small class="pulse-meta"><img class="pulse-flag" alt="" hidden><span>Loading charts…</span></small>
            <ol></ol><a href="flamingocharts.html">Full chart →</a>`;
        document.body.classList.add("has-pulse-sidebar");
        document.body.append(panel);
    }
    const [previous, next] = panel.querySelectorAll("button");
    const heading = panel.querySelector("h2 span");
    const icon = panel.querySelector(".pulse-icon");
    const flag = panel.querySelector(".pulse-flag");
    const meta = panel.querySelector(".pulse-meta span");
    const list = panel.querySelector("ol");
    const link = panel.querySelector("a");
    const fallbackCover = "images/backgroundlogo.png";
    const markets = [
        ["us", "United States"], ["gb", "United Kingdom"], ["es", "Spain"],
        ["mx", "Mexico"], ["kr", "South Korea"]
    ];
    const platforms = [
        ["Spotify", "SP_", "spotify", "fab fa-spotify"],
        ["Apple Music", "am_", "applemusic", "fab fa-apple"],
        ["YouTube", "yt_", "youtube", "fab fa-youtube"]
    ];
    const sources = [
        ...(internal ? [["Flamingo General", "flamingo_global_top100", "flamingo", "Global"]] : []),
        ["Flamingo", "top_15_flamingo_current_week", "flamingo", "Weekly"],
        ...markets.flatMap(([code, scope]) => platforms.map(([name, prefix, page, brand]) => {
            const market = code === "gb" && page === "applemusic" ? "uk" : code;
            return [name, prefix + market, page, scope, market, code, brand];
        })),
        ["Billboard", "billboard_hot100", "billboard", "Hot 100", "US", "us"],
        ["Billboard", "billboard_global200", "billboard", "Global 200", "GLOBAL"]
    ];

    const charts = (await Promise.all(sources.map(async ([name, file, page, scope, market, country, brand]) => {
        try {
            const response = await fetch("DATABASES/ALL_JSON/" + file + ".json", {
                signal: AbortSignal.timeout(8000)
            });
            if (!response.ok) return null;
            const data = await response.json();
            const tracks = Array.isArray(data) ? data : data?.Tracks;
            const rows = Array.isArray(tracks) ? tracks.slice(0, 5) : [];
            if (rows.length !== 5 || rows.some((row, index) =>
                Number(row.Position) !== index + 1 || !row.Title || !row.Artist)) return null;
            return { name, page, scope, market, country, brand, rows, week: data.Week };
        } catch {
            return null;
        }
    }))).filter(Boolean);

    if (!charts.length) {
        meta.textContent = "Charts unavailable";
        return;
    }

    let index = 0;
    let timer;
    function show(step = 0) {
        index = (index + step + charts.length) % charts.length;
        const { name, page, scope, market, country, brand, rows, week } = charts[index];
        heading.textContent = name;
        icon.className = "pulse-icon" + (brand ? " " + brand : "");
        flag.hidden = !country;
        if (country) flag.src = "https://flagcdn.com/w40/" + country + ".png";
        meta.textContent = [scope, rows[0].ChartDate || rows[0].CurrentWeek || week].filter(Boolean).join(" · ");
        link.href = page + "charts.html" + (market ? "?market=" + encodeURIComponent(market) : "");
        list.replaceChildren(...rows.map(row => {
            const item = document.createElement("li");
            item.innerHTML = '<b></b><img alt=""><span><strong></strong><small></small></span>';
            item.firstChild.textContent = row.Position;
            const cover = item.querySelector("img");
            cover.addEventListener("error", () => { cover.src = fallbackCover; }, { once: true });
            cover.src = row.CoverImage || fallbackCover;
            item.querySelector("strong").textContent = row.Title;
            item.querySelector("small").textContent = row.Artist;
            item.title = row.Title + " — " + row.Artist;
            return item;
        }));
    }

    function move(step) {
        clearInterval(timer);
        list.setAttribute("aria-live", "polite");
        show(step);
    }

    flag.addEventListener("error", () => { flag.hidden = true; });
    previous.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    previous.disabled = next.disabled = charts.length < 2;
    show();
    if (charts.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        timer = setInterval(() => show(1), 5000);
    }
})();
