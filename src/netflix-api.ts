import { NetflixItem } from "./types";

const API_URL =
  "https://www.netflix.com/nq/website/memberapi/release/pathEvaluator" +
  "?webp=true&drmSystem=widevine&isVolatileBillboardsEnabled=true" +
  "&isTop10Supported=true&hasVideoMerchInBob=true&hasVideoMerchInJaw=true" +
  "&falcor_server=0.1.0&withSize=true&materialize=true" +
  "&original_path=/shakti/mre/pathEvaluator";

const GENRE_ID = 81509379;

function buildFormBody(paths: unknown[], authURL: string): string {
  const parts = paths.map(
    (p) => "path=" + encodeURIComponent(JSON.stringify(p))
  );
  parts.push("authURL=" + encodeURIComponent(authURL));
  return parts.join("&");
}

async function falcorRequest(
  paths: unknown[],
  authURL: string
): Promise<any> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: buildFormBody(paths, authURL),
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(`Netflix API error: ${response.status}`);
  }
  return response.json();
}

export async function fetchGenreItems(
  authURL: string
): Promise<NetflixItem[]> {
  const data = await falcorRequest(
    [["genres", GENRE_ID, "su", { from: 0, to: 500 }, "itemSummary"]],
    authURL
  );

  const items: NetflixItem[] = [];
  const suData = data?.jsonGraph?.genres?.[GENRE_ID]?.su;
  if (!suData) return items;

  for (const key of Object.keys(suData)) {
    const index = parseInt(key, 10);
    if (isNaN(index)) continue;

    const summary = suData[key]?.itemSummary?.value;
    if (!summary?.title) continue;

    items.push({
      id: summary.id,
      type: summary.type === "movie" ? "movie" : "show",
      title: summary.title,
      releaseYear: summary.releaseYear,
      isOriginal: summary.isOriginal || false,
      maturityLevel: summary.maturity?.rating?.maturityLevel ?? 999,
      maturityRating: summary.maturity?.rating?.value ?? "לא ידוע",
      seasonCount: summary.seasonCount,
      episodeCount: summary.episodeCount,
      boxArtUrl: summary.boxArt?.url ?? "",
    });
  }

  return items;
}

export async function fetchMovieRuntimes(
  movieIds: number[],
  authURL: string
): Promise<Map<number, number>> {
  const data = await falcorRequest(
    [["videos", movieIds, ["runtime"]]],
    authURL
  );

  const runtimes = new Map<number, number>();
  const videos = data?.jsonGraph?.videos;
  if (!videos) return runtimes;

  for (const id of movieIds) {
    const runtime = videos[id]?.runtime?.value;
    if (typeof runtime === "number") {
      runtimes.set(id, runtime);
    }
  }

  return runtimes;
}
