"use strict";

function formatChartWeekRange(week) {
    const match = /^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/.exec(week ?? "");
    if (!match) return "";
    const year = Number(match[1]);
    const start = new Date(Date.UTC(year, 0, 4));
    start.setUTCDate(4 - (start.getUTCDay() + 6) % 7 + (Number(match[2]) - 1) * 7);
    const thursday = new Date(start);
    thursday.setUTCDate(thursday.getUTCDate() + 3);
    if (thursday.getUTCFullYear() !== year) return "";
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 6);
    const format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    const firstYear = start.getUTCFullYear(), lastYear = end.getUTCFullYear();
    if (firstYear !== lastYear) {
        return format.format(start) + " " + firstYear + " to " + format.format(end) + " " + lastYear;
    }
    return format.format(start) + " to " + format.format(end) + " - " + lastYear;
}

function createChartViews(platform, select, reload) {
    const market = new URLSearchParams(window.location.search).get("market");
    if (market && Array.from(select.options).some(option => option.value === market)) {
        select.value = market;
    }
    const base = "DATABASES/ALL_JSON/";
    const viewGroup = document.createElement("div");
    viewGroup.className = "dropdown-container chart-view-toggle";
    viewGroup.setAttribute("role", "group");
    viewGroup.setAttribute("aria-label", "Chart view");

    let mode = "general";
    let newView = "recent";
    let newViews;
    let version = 0;
    let manifestRequest;
    let marketsAdded = false;
    const buttons = new Map();
    for (const view of ["general", "new"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = view.toUpperCase();
        if (view === "new") button.title = "Entradas de esta edición, incluidos regresos";
        button.setAttribute("aria-pressed", String(view === mode));
        button.addEventListener("click", () => {
            if (mode === view) return;
            mode = view;
            if (newViews) newViews.hidden = mode !== "new";
            for (const [key, control] of buttons) {
                control.setAttribute("aria-pressed", String(key === mode));
            }
            reload(select.value);
        });
        buttons.set(view, button);
        viewGroup.appendChild(button);
    }

    if (platform === "flamingo") {
        newViews = document.createElement("div");
        newViews.setAttribute("role", "group");
        newViews.setAttribute("aria-label", "Flamingo NEW view");
        newViews.hidden = true;
        const controls = document.createElement("div");
        controls.className = "chart-view-toggle";
        for (const [key, label] of [["recent", "Recent releases"], ["entries", "Edition entries"]]) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.setAttribute("aria-pressed", String(key === newView));
            button.addEventListener("click", () => {
                if (key === newView) return;
                newView = key;
                for (const control of controls.children) {
                    control.setAttribute("aria-pressed", String(control === button));
                }
                reload(select.value);
            });
            controls.appendChild(button);
        }
        newViews.appendChild(controls);
    }

    const details = document.createElement("p");
    details.setAttribute("role", "status");
    details.className = "chart-view-details";
    details.hidden = true;
    select.closest(".dropdown-container").after(viewGroup, ...(newViews ? [newViews] : []), details);
    select.addEventListener("change", () => reload(select.value));

    async function read(file, folder = base) {
        if (typeof file !== "string" || !/^[a-z0-9_]+\.json$/i.test(file)) {
            throw new Error("Archivo de chart no disponible.");
        }
        const response = await fetch(folder + file, { cache: "no-cache" });
        if (!response.ok) throw new Error("No se pudo cargar " + file + ".");
        return response.json();
    }

    async function load(market) {
        const request = ++version;
        const isNew = mode === "new";
        details.hidden = true;
        details.textContent = "";
        function describe(week, label) {
            if (request !== version) return;
            details.textContent = [label, formatChartWeekRange(week)].filter(Boolean).join(" · ");
            details.hidden = !details.textContent;
        }

        if (platform === "flamingo" && isNew && newView === "recent") {
            describe(null, "Recent releases");
            const tracks = await read("top_15_new_songs.json", "DATABASES/TOP_SONGS/");
            if (!Array.isArray(tracks) || !tracks.length) throw new Error("Recent releases are not available.");
            describe(tracks.find(track => track.CurrentWeek)?.CurrentWeek, "Recent releases");
            return tracks;
        }

        manifestRequest ??= read("chart_views_manifest.json").catch(error => {
            manifestRequest = undefined;
            throw error;
        });
        const manifest = await manifestRequest;

        if (platform === "flamingo") {
            const chart = manifest.Flamingo;
            if (!chart) throw new Error("Chart de Flamingo no disponible.");
            if (isNew) {
                describe(chart.Week, "Edition entries");
                if (chart.NewStatus !== "AVAILABLE" || !chart.NewFile) {
                    throw new Error("Todavía no hay ranking NEW de Flamingo.");
                }
                const edition = await read(chart.NewFile);
                describe(edition.Week || chart.Week, "Edition entries");
                if (!Array.isArray(edition.Tracks)) throw new Error("Ranking NEW de Flamingo no válido.");
                if (!edition.Tracks.length) throw new Error("No hubo entradas en esta edición.");
                return edition.Tracks;
            }
            const edition = await read(chart.GeneralFile);
            describe(edition.Week || chart.Week);
            if (!Array.isArray(edition.Tracks)) throw new Error("Ranking de Flamingo no válido.");
            return edition.Tracks;
        }

        if (!marketsAdded && platform !== "billboard") {
            marketsAdded = true;
            const known = new Set(Array.from(select.options, option => option.value.toUpperCase()));
            const names = new Intl.DisplayNames(["en"], { type: "region" });
            const extra = document.createElement("optgroup");
            extra.label = "More markets";
            for (const entry of manifest.Charts || []) {
                if (entry.Platform !== platform || !/^[A-Z]{2}$/.test(entry.Market) || known.has(entry.Market)) continue;
                extra.appendChild(new Option(names.of(entry.Market), entry.Market.toLowerCase()));
                known.add(entry.Market);
            }
            if (extra.children.length) select.appendChild(extra);
        }

        const code = String(market).toUpperCase();
        const chart = manifest.Charts?.find(row => row.Platform === platform && row.Market === code);
        if (!chart) throw new Error("Chart no disponible para este mercado (" + code + ").");
        describe(chart.Week);
        if (isNew && chart.Status === "NO_COMPARABLE_EDITION") {
            throw new Error("NEW no disponible: falta una edición previa comparable.");
        }
        if (isNew && chart.Status !== "AVAILABLE") throw new Error("NEW no disponible para este mercado.");
        const edition = await read(isNew ? chart.NewFile : chart.GeneralFile);
        const tracks = isNew ? edition.Tracks : edition;
        if (!Array.isArray(tracks)) throw new Error("Formato de chart no válido.");
        if (isNew && !tracks.length) throw new Error("No hubo entradas en esta edición.");
        return tracks;
    }

    return { load };
}
