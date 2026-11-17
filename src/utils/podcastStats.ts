
import { get } from "idb-keyval";

const PODCAST_STORAGE_KEY = "costasis_podcasts";
const PODCAST_STATS_KEY = "costasis_podcast_stats";

interface StoredPodcast {
  id: string;
  title: string;
  description: string;
  duration: string;
  audioBlob: Blob;
  imageUrl?: string;
}

interface DailyListening {
  date: string;
  seconds: number;
}

interface PodcastListeningStats {
  totalSeconds: number;
  sessions: number;
  lastListenedAt: string | null;
  daily: DailyListening[];
}

type ListeningStats = Record<string, PodcastListeningStats>;

export interface PodcastStatsSummary {
  importedCount: number;
  listenedCount: number;
  totalSeconds: number;
  totalSessions: number;
  lastListenedAt: string | null;
  secondsLast7Days: number;
  secondsLast30Days: number;
  activeDays: number;
  mostListened: {
    id: string;
    title: string;
    seconds: number;
    sessions: number;
    lastListenedAt: string | null;
  }[];
  daily: {
    date: string;
    seconds: number;
  }[];
}

const emptyStats = (): PodcastListeningStats => ({
  totalSeconds: 0,
  sessions: 0,
  lastListenedAt: null,
  daily: [],
});

export async function getPodcastStats(): Promise<PodcastStatsSummary> {
  const podcasts =
    await get<StoredPodcast[]>(PODCAST_STORAGE_KEY) ?? [];

  const storedStats =
    await get<ListeningStats>(PODCAST_STATS_KEY) ?? {};

  const now = new Date();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const dailyMap = new Map<string, number>();

  let totalSeconds = 0;
  let totalSessions = 0;
  let secondsLast7Days = 0;
  let secondsLast30Days = 0;
  let lastListenedAt: string | null = null;

  const mostListened = podcasts.map((podcast) => {
    const stats = storedStats[podcast.id] ?? emptyStats();

    const validSeconds = Math.max(
      0,
      Number(stats.totalSeconds) || 0
    );

    totalSeconds += validSeconds;
    totalSessions += Math.max(0, Number(stats.sessions) || 0);

    if (
      stats.lastListenedAt &&
      (!lastListenedAt ||
        stats.lastListenedAt > lastListenedAt)
    ) {
      lastListenedAt = stats.lastListenedAt;
    }

    for (const entry of stats.daily ?? []) {
      const seconds = Math.max(0, Number(entry.seconds) || 0);

      dailyMap.set(
        entry.date,
        (dailyMap.get(entry.date) ?? 0) + seconds
      );

      const entryDate = new Date(
        `${entry.date}T00:00:00`
      );

      const daysAgo = Math.floor(
        (today.getTime() - entryDate.getTime()) /
          86400000
      );

      if (daysAgo >= 0 && daysAgo < 7) {
        secondsLast7Days += seconds;
      }

      if (daysAgo >= 0 && daysAgo < 30) {
        secondsLast30Days += seconds;
      }
    }

    return {
      id: podcast.id,
      title: podcast.title,
      seconds: validSeconds,
      sessions: Math.max(0, Number(stats.sessions) || 0),
      lastListenedAt: stats.lastListenedAt ?? null,
    };
  });

  const activeDays = [...dailyMap.values()].filter(
    (seconds) => seconds > 0
  ).length;

  const daily = Array.from(dailyMap.entries())
    .map(([date, seconds]) => ({ date, seconds }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const listenedCount = mostListened.filter(
    (podcast) => podcast.seconds > 0
  ).length;

  return {
    importedCount: podcasts.length,
    listenedCount,
    totalSeconds,
    totalSessions,
    lastListenedAt,
    secondsLast7Days,
    secondsLast30Days,
    activeDays,
    mostListened: mostListened
      .filter((podcast) => podcast.seconds > 0)
      .sort((a, b) => b.seconds - a.seconds),
    daily,
  };
}
