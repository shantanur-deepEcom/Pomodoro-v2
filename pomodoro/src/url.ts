export function readFiltersFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return {
        start: params.get("start") ?? "",
        end: params.get("end") ?? "",
    };
}

export function writeFiltersToUrl(filters: { start: string; end: string }) {
    const params = new URLSearchParams(window.location.search);

    if (filters.start) params.set("start", filters.start);
    else params.delete("start");

    if (filters.end) params.set("end", filters.end);
    else params.delete("end");

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, "", newUrl);
}