"use strict";

function createChartListPager() {
    const batchSize = 25;
    let observer;

    function stop() {
        observer?.disconnect();
        observer = undefined;
    }

    function render(list, rows, createRow) {
        stop();
        list.replaceChildren();
        let next = 0;
        let lastRow;

        function appendBatch() {
            const end = Math.min(next + batchSize, rows.length);
            const fragment = document.createDocumentFragment();
            while (next < end) {
                lastRow = createRow(rows[next]);
                fragment.appendChild(lastRow);
                next += 1;
            }
            list.appendChild(fragment);
        }

        appendBatch();
        if (next >= rows.length) return;

        const currentObserver = new IntersectionObserver(entries => {
            if (observer !== currentObserver) return;
            if (!entries.some(entry => entry.target === lastRow && entry.isIntersecting)) return;

            currentObserver.unobserve(lastRow);
            appendBatch();
            if (next < rows.length) {
                currentObserver.observe(lastRow);
            } else {
                stop();
            }
        });
        observer = currentObserver;
        currentObserver.observe(lastRow);
    }

    return { render, stop };
}
