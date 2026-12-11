
import { get } from "idb-keyval";

export const PODCAST_STORAGE_KEY = "costasis_podcasts";
export const PODCAST_STATS_KEY = "costasis_podcast_stats";

export interface Podcast {
  id: string;
  title: string;
  description: string;
  duration: string;
  audioUrl: string;
  imageUrl?: string;
}

export interface StoredPodcast {
  id: string;
  title: string;
  description: string;
  duration: string;
  audioBlob: Blob;
  imageUrl?: string;
}

export interface DailyListening {
  date: string;
  seconds: number;
}

export interface PodcastListeningStats {
  totalSeconds: number;
  sessions: number;
  lastListenedAt: string | null;
  daily: DailyListening[];
}

export type ListeningStats = Record<string, PodcastListeningStats>;

function isValidStoredPodcast(value: unknown): value is StoredPodcast {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    "title" in value &&
    typeof value.title === "string" &&
    "audioBlob" in value &&
    value.audioBlob instanceof Blob
  );
}

/**
 * Lit les podcasts stockés dans IndexedDB (fichiers audio inclus).
 * Lève une erreur si la lecture échoue, afin que l'appelant puisse
 * distinguer un magasin vide d'un vrai problème de chargement.
 */
export async function getStoredPodcasts(): Promise<StoredPodcast[]> {
  const stored = await get<StoredPodcast[]>(PODCAST_STORAGE_KEY);

  if (!Array.isArray(stored)) return [];

  return stored.filter(isValidStoredPodcast).map((podcast) => ({
    id: podcast.id,
    title: podcast.title,
    description:
      typeof podcast.description === "string"
        ? podcast.description
        : "Podcast importé par l'utilisateur.",
    duration: typeof podcast.duration === "string" ? podcast.duration : "00:00",
    audioBlob: podcast.audioBlob,
    imageUrl:
      typeof podcast.imageUrl === "string" ? podcast.imageUrl : undefined,
  }));
}
