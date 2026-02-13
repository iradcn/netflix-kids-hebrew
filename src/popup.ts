import { NetflixItem, FilterOptions } from "./types";
import { fetchGenreItems, fetchMovieRuntimes } from "./netflix-api";

let allItems: NetflixItem[] = [];

async function getAuthURL(): Promise<string> {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (!tab?.id || !tab.url?.includes("netflix.com")) {
    throw new Error("Please open Netflix in the active tab first.");
  }

  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(
      tab.id!,
      { type: "GET_AUTH_URL" },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error("Cannot communicate with Netflix page. Try refreshing."));
          return;
        }
        if (response?.authURL) {
          resolve(response.authURL);
        } else {
          reject(new Error("Could not extract auth token. Make sure you are logged in."));
        }
      }
    );
  });
}

async function loadData(): Promise<void> {
  const loadingEl = document.getElementById("loading")!;
  const errorEl = document.getElementById("error")!;
  const controlsEl = document.getElementById("controls")!;
  const resultsEl = document.getElementById("results")!;

  try {
    const authURL = await getAuthURL();

    loadingEl.textContent = "טוען רשימת תוכן...";
    allItems = await fetchGenreItems(authURL);

    const movieIds = allItems
      .filter((item) => item.type === "movie")
      .map((item) => item.id);

    if (movieIds.length > 0) {
      loadingEl.textContent = "טוען אורך סרטים...";
      const runtimes = await fetchMovieRuntimes(movieIds, authURL);
      for (const item of allItems) {
        if (runtimes.has(item.id)) {
          item.runtime = runtimes.get(item.id);
        }
      }
    }

    loadingEl.classList.add("hidden");
    controlsEl.classList.remove("hidden");
    resultsEl.classList.remove("hidden");
    renderTable();
  } catch (err: any) {
    loadingEl.classList.add("hidden");
    errorEl.textContent = err.message;
    errorEl.classList.remove("hidden");
  }
}

function getFilterOptions(): FilterOptions {
  return {
    showOnlyMovies: (document.getElementById("movies-only") as HTMLInputElement).checked,
    minLengthMinutes: parseInt(
      (document.getElementById("min-length") as HTMLInputElement).value, 10
    ) || 0,
    maxMaturityLevel: parseInt(
      (document.getElementById("max-maturity") as HTMLSelectElement).value, 10
    ),
    sortBy: (document.getElementById("sort-by") as HTMLSelectElement).value as FilterOptions["sortBy"],
    sortOrder: (document.getElementById("sort-order") as HTMLSelectElement).value as FilterOptions["sortOrder"],
  };
}

function filterAndSort(items: NetflixItem[], opts: FilterOptions): NetflixItem[] {
  let filtered = items.filter((item) => {
    if (opts.showOnlyMovies && item.type !== "movie") return false;
    if (item.type === "movie" && item.runtime) {
      const minutes = item.runtime / 60;
      if (minutes < opts.minLengthMinutes) return false;
    }
    if (item.maturityLevel > opts.maxMaturityLevel) return false;
    return true;
  });

  filtered.sort((a, b) => {
    let cmp = 0;
    switch (opts.sortBy) {
      case "title":
        cmp = a.title.localeCompare(b.title, "he");
        break;
      case "runtime":
        cmp = (a.runtime ?? 0) - (b.runtime ?? 0);
        break;
      case "releaseYear":
        cmp = a.releaseYear - b.releaseYear;
        break;
    }
    return opts.sortOrder === "desc" ? -cmp : cmp;
  });

  return filtered;
}

function formatRuntime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}:${m.toString().padStart(2, "0")} שעות` : `${m} דקות`;
}

function renderTable(): void {
  const opts = getFilterOptions();
  const items = filterAndSort(allItems, opts);
  const tbody = document.getElementById("results-body")!;
  const countEl = document.getElementById("count")!;

  countEl.textContent = `${items.length} תוצאות`;
  tbody.innerHTML = "";

  for (const item of items) {
    const tr = document.createElement("tr");
    const netflixUrl = `https://www.netflix.com/title/${item.id}`;

    const tdTitle = document.createElement("td");
    const link = document.createElement("a");
    link.href = netflixUrl;
    link.target = "_blank";
    link.textContent = item.title;
    tdTitle.appendChild(link);

    const tdType = document.createElement("td");
    tdType.textContent = item.type === "movie" ? "סרט" : "סדרה";

    const tdLength = document.createElement("td");
    if (item.type === "movie" && item.runtime) {
      tdLength.textContent = formatRuntime(item.runtime);
    } else if (item.type === "show") {
      tdLength.textContent = `${item.seasonCount ?? "?"} עונות`;
    } else {
      tdLength.textContent = "-";
    }

    const tdYear = document.createElement("td");
    tdYear.textContent = String(item.releaseYear);

    const tdMaturity = document.createElement("td");
    tdMaturity.textContent = item.maturityRating;

    tr.append(tdTitle, tdType, tdLength, tdYear, tdMaturity);
    tbody.appendChild(tr);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  for (const id of ["movies-only", "min-length", "max-maturity", "sort-by", "sort-order"]) {
    document.getElementById(id)!.addEventListener("change", renderTable);
  }
  document.getElementById("min-length")!.addEventListener("input", renderTable);

  loadData();
});
