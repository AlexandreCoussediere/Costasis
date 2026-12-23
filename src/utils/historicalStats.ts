import type { HistoricalStats, HistoricalCourseStats, HistoricalTextStats, HistoricalPodcastStats, StreakData, ProfileData, ExtendedDailyProgressStats } from "../types";

// =====================================
// STOCKAGE HISTORIQUE & PROFIL
// Données persistantes même après suppression de contenu
// =====================================

const HISTORICAL_STATS_KEY = "costasis_historical_stats_v1";
const PROFILE_DATA_KEY = "costasis_profile_data_v1";

const DEFAULT_HISTORICAL_STATS: HistoricalStats = {
  courses: [],
  texts: [],
  podcasts: [],
};

const DEFAULT_PROFILE_DATA: ProfileData = {
  userName: null,
  createdAt: new Date().toISOString(),
  avatarInitial: "U",
  streak: {
    currentStreak: 0,
    longestStreak: 0,
    totalActiveDays: 0,
    lastActiveDate: null,
    activeDaysHistory: [],
  },
};

function getLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getProfileCreatedAt(): string {
  const existing = localStorage.getItem(PROFILE_DATA_KEY);
  if (existing) {
    try {
      const parsed = JSON.parse(existing) as ProfileData;
      return parsed.createdAt || new Date().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  return new Date().toISOString();
}

// =====================================
// PROFIL UTILISATEUR
// =====================================

export function getProfileData(): ProfileData {
  try {
    const storedData = localStorage.getItem(PROFILE_DATA_KEY);
    if (!storedData) return DEFAULT_PROFILE_DATA;
    
    const parsed = JSON.parse(storedData) as Partial<ProfileData>;
    return {
      userName: parsed.userName ?? null,
      createdAt: parsed.createdAt ?? getProfileCreatedAt(),
      avatarInitial: parsed.avatarInitial ?? "U",
      streak: parsed.streak ?? DEFAULT_PROFILE_DATA.streak,
    };
  } catch {
    return DEFAULT_PROFILE_DATA;
  }
}

export function saveProfileData(data: ProfileData): void {
  try {
    localStorage.setItem(PROFILE_DATA_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Erreur sauvegarde profil :", error);
  }
}

export function updateProfileName(name: string): void {
  const profile = getProfileData();
  profile.userName = name.trim() || null;
  profile.avatarInitial = name.trim() ? name.trim()[0].toUpperCase() : "U";
  saveProfileData(profile);
}

// =====================================
// HISTORIQUE DES STATISTIQUES
// =====================================

export function getHistoricalStats(): HistoricalStats {
  try {
    const storedData = localStorage.getItem(HISTORICAL_STATS_KEY);
    if (!storedData) return DEFAULT_HISTORICAL_STATS;
    
    const parsed = JSON.parse(storedData) as HistoricalStats;
    return {
      courses: Array.isArray(parsed.courses) ? parsed.courses : [],
      texts: Array.isArray(parsed.texts) ? parsed.texts : [],
      podcasts: Array.isArray(parsed.podcasts) ? parsed.podcasts : [],
    };
  } catch {
    return DEFAULT_HISTORICAL_STATS;
  }
}

export function saveHistoricalStats(data: HistoricalStats): void {
  try {
    localStorage.setItem(HISTORICAL_STATS_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Erreur sauvegarde historique :", error);
  }
}

// =====================================
// MISE À JOUR HISTORIQUE LORS DE LA SUPPRESSION
// =====================================

export function archiveCourseStats(
  courseId: string,
  courseTitle: string,
  stats: {
    totalSeconds: number;
    flashcardsSeconds: number;
    maskingSeconds: number;
    totalDefinitions: number;
    evaluatedDefinitions: number;
    knownDefinitions: number;
    reviewDefinitions: number;
    totalReviews: number;
    maskingSessions: number;
    maskingBestScore: number | null;
    maskingLastScore: number | null;
    maskingAverageScore: number | null;
    maskingSessionsHistory: HistoricalCourseStats["maskingSessionsHistory"];
    flashcardProgressHistory: HistoricalCourseStats["flashcardProgressHistory"];
  }
): void {
  const historical = getHistoricalStats();
  const existingIndex = historical.courses.findIndex(c => c.courseId === courseId);
  
  const archived: HistoricalCourseStats = {
    courseId,
    courseTitle,
    deletedAt: new Date().toISOString(),
    ...stats,
  };
  
  if (existingIndex >= 0) {
    historical.courses[existingIndex] = archived;
  } else {
    historical.courses.push(archived);
  }
  
  saveHistoricalStats(historical);
}

export function archiveTextStats(
  textId: string,
  textTitle: string,
  stats: {
    totalSeconds: number;
    maskingSessions: number;
    maskingBestScore: number | null;
    maskingLastScore: number | null;
    maskingAverageScore: number | null;
    maskingSessionsHistory: HistoricalTextStats["maskingSessionsHistory"];
  }
): void {
  const historical = getHistoricalStats();
  const existingIndex = historical.texts.findIndex(t => t.textId === textId);
  
  const archived: HistoricalTextStats = {
    textId,
    textTitle,
    deletedAt: new Date().toISOString(),
    ...stats,
  };
  
  if (existingIndex >= 0) {
    historical.texts[existingIndex] = archived;
  } else {
    historical.texts.push(archived);
  }
  
  saveHistoricalStats(historical);
}

export function archivePodcastStats(
  podcastId: string,
  podcastTitle: string,
  stats: {
    totalSeconds: number;
    totalSessions: number;
    lastListenedAt: string | null;
    dailyHistory: HistoricalPodcastStats["dailyHistory"];
  }
): void {
  const historical = getHistoricalStats();
  const existingIndex = historical.podcasts.findIndex(p => p.podcastId === podcastId);
  
  const archived: HistoricalPodcastStats = {
    podcastId,
    podcastTitle,
    deletedAt: new Date().toISOString(),
    ...stats,
  };
  
  if (existingIndex >= 0) {
    historical.podcasts[existingIndex] = archived;
  } else {
    historical.podcasts.push(archived);
  }
  
  saveHistoricalStats(historical);
}

// =====================================
// GESTION DES SÉRIES (STREAKS)
// =====================================

export function updateStreakOnActivity(): StreakData {
  const profile = getProfileData();
  const today = getLocalDate();
  const yesterday = getLocalDate(new Date(Date.now() - 24 * 60 * 60 * 1000));
  
  const streak = { ...profile.streak };
  const activeDaysSet = new Set(streak.activeDaysHistory);
  
  // Si déjà actif aujourd'hui, ne rien faire
  if (activeDaysSet.has(today)) {
    return streak;
  }
  
  // Ajouter aujourd'hui
  activeDaysSet.add(today);
  streak.activeDaysHistory = Array.from(activeDaysSet).sort();
  streak.totalActiveDays = activeDaysSet.size;
  streak.lastActiveDate = today;
  
  // Calculer streak courant
  if (streak.lastActiveDate === yesterday) {
    // Continuité - streak continue
    streak.currentStreak += 1;
  } else if (streak.lastActiveDate !== today) {
    // Nouvelle série (premier jour ou après trou)
    streak.currentStreak = 1;
  }
  
  // Mettre à jour le record
  if (streak.currentStreak > streak.longestStreak) {
    streak.longestStreak = streak.currentStreak;
  }
  
  profile.streak = streak;
  saveProfileData(profile);
  
  return streak;
}

export function getStreakData(): StreakData {
  return getProfileData().streak;
}

// =====================================
// ACTIVITÉ ÉTENDUE POUR GRAPHIQUES
// =====================================

export function buildExtendedActivity(
  studyTime: { days: Array<{ date: string; courseId: string; flashcardsSeconds: number; maskingSeconds: number }> },
  texts: Array<{ id: string }>,
  podcastStats: { daily: Array<{ date: string; seconds: number }> } | null,
  activityDays: 7 | 30
): ExtendedDailyProgressStats[] {
  const today = new Date();
  const profile = getProfileData();
  const activeDaysSet = new Set(profile.streak.activeDaysHistory);
  
  // Map podcast daily
  const podcastDaily = new Map(
    (podcastStats?.daily ?? []).map(d => [d.date, d.seconds])
  );
  
  // Map text masking days
  const textIds = new Set(texts.map(t => t.id));
  const studyTimeByDate = new Map<string, { flashcards: number; masking: number; textMasking: number }>();
  
  studyTime.days.forEach(day => {
    const existing = studyTimeByDate.get(day.date) ?? { flashcards: 0, masking: 0, textMasking: 0 };
    if (textIds.has(day.courseId)) {
      existing.textMasking += day.maskingSeconds;
    } else {
      existing.flashcards += day.flashcardsSeconds;
      existing.masking += day.maskingSeconds;
    }
    studyTimeByDate.set(day.date, existing);
  });
  
  const result: ExtendedDailyProgressStats[] = [];
  
  for (let i = activityDays - 1; i >= 0; i--) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - i
    );
    const dateKey = getLocalDate(date);
    
    const study = studyTimeByDate.get(dateKey) ?? { flashcards: 0, masking: 0, textMasking: 0 };
    const podcast = podcastDaily.get(dateKey) ?? 0;
    const total = study.flashcards + study.masking + study.textMasking + podcast;
    const isActive = total > 0 && activeDaysSet.has(dateKey);
    
    result.push({
      date: dateKey,
      flashcardsSeconds: study.flashcards,
      maskingSeconds: study.masking,
      textMaskingSeconds: study.textMasking,
      podcastSeconds: podcast,
      totalSeconds: total,
      isActive,
    });
  }
  
  return result;
}