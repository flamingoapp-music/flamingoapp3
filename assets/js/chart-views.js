"use strict";

function createChartViews(platform, select, reload) {
    const base = "DATABASES/ALL_JSON/";
    const viewGroup = document.createElement("div");
    viewGroup.className = "dropdown-container chart-view-toggle";
    viewGroup.setAttribute("role", "group");
    viewGroup.setAttribute("aria-label", "Chart view");

    let mode = "general";
    let version = 0;
    let manifestRequest;
    let marketsAdded = false;
    const buttons = new Map();
    for (const view of ["general", "new"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = view.toUpperCase();
        button.setAttribute("aria-pressed", String(view === mode));
        button.addEventListener("click", () => {
            if (mode === view) return;
            mode = view;
            for (const [key, control] of buttons) {
                control.setAttribute("aria-pressed", String(key === mode));
            }
            reload(select.value);
        });
        buttons.set(view, button);
        viewGroup.appendChild(button);
    }

    const details = document.createElement("p");
    details.setAttribute("role", "status");
    details.className = "chart-view-details";
    details.hidden = true;
    select.closest(".dropdown-container").after(viewGroup, details);
    select.addEventListener("change", () => reload(select.value));

    async function read(file) {
        if (typeof file !== "string" || !/^[a-z0-9_]+\.json$/i.test(file)) {
            throw new Error("Archivo de chart no disponible.");
        }
        const response = await fetch(base + file, { cache: "no-cache" });
        if (!response.ok) throw new Error("No se pudo cargar " + file + ".");
        return response.json();
    }

    async function load(market, loadDerived) {
        const request = ++version;
        const isNew = mode === "new";
        details.hidden = true;
        details.textContent = "";
        function describe(...parts) {
            if (request !== version) return;
            details.textContent = parts.filter(Boolean).join(" · ");
            details.hidden = !details.textContent;
        }

        const newLabel = "Entradas de esta edición";
        if (loadDerived) {
            if (isNew) {
                describe(newLabel);
                throw new Error("NEW no está disponible para este ranking derivado de YouTube.");
            }
            return loadDerived();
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
                describe(newLabel, chart.Week);
                if (chart.NewStatus !== "AVAILABLE" || !chart.NewFile) {
                    throw new Error("Todavía no hay ranking NEW de Flamingo.");
                }
                const edition = await read(chart.NewFile);
                if (!Array.isArray(edition.Tracks)) throw new Error("Ranking NEW de Flamingo no válido.");
                if (!edition.Tracks.length) throw new Error("No hubo entradas en esta edición.");
                return edition.Tracks;
            }
            const edition = await read(chart.GeneralFile);
            const labels = { sp: "Spotify", am: "Apple Music", yt: "YouTube", billboard: "Billboard" };
            describe(edition.Week, edition.Platforms?.map(key => labels[key] || key).join(", "));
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
        describe(isNew ? newLabel : "", chart.ChartDate, chart.Week,
            isNew ? "Incluye regresos y excluye identidades pendientes" : "");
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
