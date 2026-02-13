export interface NetflixItem {
  id: number;
  type: "show" | "movie";
  title: string;
  releaseYear: number;
  isOriginal: boolean;
  maturityLevel: number;
  maturityRating: string;
  seasonCount?: number;
  episodeCount?: number;
  boxArtUrl: string;
  runtime?: number;
}

export interface FilterOptions {
  showOnlyMovies: boolean;
  minLengthMinutes: number;
  maxMaturityLevel: number;
  sortBy: "title" | "runtime" | "releaseYear";
  sortOrder: "asc" | "desc";
}
