
import type {
  Course,
  StudyTimeData,
  MaskingLevel,
  Text,
  ExtendedDailyProgressStats,
} from "../types";

import { getHistoricalStats, buildExtendedActivity, getProfileData } from "./historicalStats";

// =====================================
// TYPES DES STATISTIQUES
// =====================================

export interface CourseProgressStats {
  courseId: string;
  title: string;
  totalDefinitions: number;
  evaluatedDefinitions: number;
  knownDefinitions: number;
  reviewDefinitions: number;
  unseenDefinitions: number;
  masteryPercentage: number;
  totalReviews: number;
  maskingSessions: number;
  maskingBestScore: number | null;
  maskingLastScore: number | null;
  maskingAverageScore: number | null;
  unlockedLevel: MaskingLevel | null;
  totalSeconds: number;
  flashcardsSeconds: number;
  maskingSeconds: number;
  isWorked: boolean;
}

export interface DailyProgressStats {
  date: string;
  flashcardsSeconds: number;
  maskingSeconds: number;
  totalSeconds: number;
}



export interface ProgressStats {
  totalCourses: number;
  workedCourses: number;

  totalDefinitions: number;
  evaluatedDefinitions: number;
  knownDefinitions: number;
  reviewDefinitions: number;
  unseenDefinitions: number;

  masteryPercentage: number;
  totalReviews: number;

  totalMaskingSessions: number;
  maskingBestScore: number | null;
  maskingAverageScore: number | null;
  maskingLastScore: number | null;

  totalSeconds: number;
  flashcardsSeconds: number;
  maskingSeconds: number;

  // Statistiques des textes
  totalTexts: number;
  workedTexts: number;
  totalTextMaskingSessions: number;
  textMaskingBestScore: number | null;
  textMaskingAverageScore: number | null;
  textMaskingLastScore: number | null;
  textMaskingSeconds: number;

  courses: CourseProgressStats[];
  activity: DailyProgressStats[];
}

export interface ExtendedProgressStats extends ProgressStats {
  totalActiveDays: number;
  currentStreak: number;
  longestStreak: number;
  timeByFeature: {
    flashcards: number;
    masking: number;
    texts: number;
    podcasts: number;
    total: number;
  };
  historical: {
    totalCoursesEver: number;
    totalDefinitionsEver: number;
    totalKnownDefinitionsEver: number;
    totalReviewsEver: number;
    totalMaskingSessionsEver: number;
    totalSecondsEver: number;
  };
  extendedActivity: ExtendedDailyProgressStats[];
}


// =====================================
// UTILITAIRES
// =====================================

function getLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMaskingScores(course: Course) {
  const sessions = course.maskingProgress?.sessions ?? [];

  if (sessions.length === 0) {
    return {
      count: 0,
      best: null,
      last: null,
      average: null,
    };
  }

  const validSessions = sessions.filter(
    (session) =>
      Number.isFinite(session.score) &&
      session.score >= 0 &&
      session.score <= 100
  );

  if (validSessions.length === 0) {
    return {
      count: sessions.length,
      best: null,
      last: null,
      average: null,
    };
  }

  const scores = validSessions.map((session) => session.score);

  const latestSession = [...validSessions].sort(
    (a, b) => b.date.localeCompare(a.date)
  )[0];

  return {
    count: sessions.length,
    best: Math.max(...scores),
    last: latestSession.score,
    average: Math.round(
      scores.reduce((total, score) => total + score, 0) /
        scores.length
    ),
  };
}

// =====================================
// CALCUL DES STATISTIQUES PAR COURS
// =====================================

function getCourseStats(
  course: Course,
  studyTime: StudyTimeData
): CourseProgressStats {
  const definitions = course.definitions ?? [];
  const progress = course.flashcardProgress ?? [];

  // Une seule progression par dÃ©finition
  const progressByDefinition = new Map(
    progress.map((item) => [item.definitionId, item])
  );

  const validDefinitions = definitions.filter(
    (definition) => progressByDefinition.has(definition.id)
  );

  const knownDefinitions = validDefinitions.filter(
    (definition) =>
      progressByDefinition.get(definition.id)?.status === "known"
  ).length;

  const reviewDefinitions = validDefinitions.filter(
    (definition) =>
      progressByDefinition.get(definition.id)?.status === "review"
  ).length;

  const evaluatedDefinitions =
    knownDefinitions + reviewDefinitions;

  const unseenDefinitions =
    definitions.length - evaluatedDefinitions;

  const totalReviews = validDefinitions.reduce(
    (total, definition) =>
      total +
      (progressByDefinition.get(definition.id)?.reviewCount ?? 0),
    0
  );

  const masteryPercentage =
    evaluatedDefinitions > 0
      ? Math.round(
          (knownDefinitions / evaluatedDefinitions) * 100
        )
      : 0;

  // Temps passÃ© sur ce cours
  const courseDays = studyTime.days.filter(
    (day) => day.courseId === course.id
  );

  const flashcardsSeconds = courseDays.reduce(
    (total, day) => total + day.flashcardsSeconds,
    0
  );

  const maskingSeconds = courseDays.reduce(
    (total, day) => total + day.maskingSeconds,
    0
  );

  const totalSeconds = flashcardsSeconds + maskingSeconds;

  const masking = getMaskingScores(course);

  const isWorked =
    evaluatedDefinitions > 0 ||
    masking.count > 0 ||
    totalSeconds > 0;

  return {
    courseId: course.id,
    title: course.title,

    totalDefinitions: definitions.length,
    evaluatedDefinitions,
    knownDefinitions,
    reviewDefinitions,
    unseenDefinitions,

    masteryPercentage,
    totalReviews,

    maskingSessions: masking.count,
    maskingBestScore: masking.best,
    maskingLastScore: masking.last,
    maskingAverageScore: masking.average,

    unlockedLevel: course.maskingProgress?.unlockedLevel ?? null,

    totalSeconds,
    flashcardsSeconds,
    maskingSeconds,

    isWorked,
  };
}

// =====================================
// CALCUL DES STATISTIQUES GLOBALES
// =====================================

export function getProgressStats(
  courses: Course[],
  studyTime: StudyTimeData,
  activityDays: 7 | 30 = 7,
  texts: Text[] = []
): ProgressStats {
  const courseStats = courses.map((course) =>
    getCourseStats(course, studyTime)
  );

  const totalDefinitions = courseStats.reduce(
    (total, course) => total + course.totalDefinitions,
    0
  );

  const evaluatedDefinitions = courseStats.reduce(
    (total, course) => total + course.evaluatedDefinitions,
    0
  );

  const knownDefinitions = courseStats.reduce(
    (total, course) => total + course.knownDefinitions,
    0
  );

  const reviewDefinitions = courseStats.reduce(
    (total, course) => total + course.reviewDefinitions,
    0
  );

  const unseenDefinitions = courseStats.reduce(
    (total, course) => total + course.unseenDefinitions,
    0
  );

  const totalReviews = courseStats.reduce(
    (total, course) => total + course.totalReviews,
    0
  );

  const totalMaskingSessions = courseStats.reduce(
    (total, course) => total + course.maskingSessions,
    0
  );

  const allMaskingSessions = courses.flatMap(
    (course) => course.maskingProgress?.sessions ?? []
  );

  const validMaskingSessions = allMaskingSessions.filter(
    (session) =>
      Number.isFinite(session.score) &&
      session.score >= 0 &&
      session.score <= 100
  );

  const maskingBestScore =
    validMaskingSessions.length > 0
      ? Math.max(...validMaskingSessions.map((s) => s.score))
      : null;

  const maskingAverageScore =
    validMaskingSessions.length > 0
      ? Math.round(
          validMaskingSessions.reduce(
            (total, session) => total + session.score,
            0
          ) / validMaskingSessions.length
        )
      : null;

  const latestMaskingSession = [...validMaskingSessions].sort(
    (a, b) => b.date.localeCompare(a.date)
  )[0];

  const maskingLastScore =
    latestMaskingSession?.score ?? null;

  const flashcardsSeconds = courseStats.reduce(
    (total, course) => total + course.flashcardsSeconds,
    0
  );

  const maskingSeconds = courseStats.reduce(
    (total, course) => total + course.maskingSeconds,
    0
  );

  const totalSeconds = flashcardsSeconds + maskingSeconds;

  const masteryPercentage =
    evaluatedDefinitions > 0
      ? Math.round(
          (knownDefinitions / evaluatedDefinitions) * 100
        )
      : 0;

  // Statistiques des textes
  const workedTexts = texts.filter(
    (text) =>
      (text.maskingProgress?.sessions.length ?? 0) > 0
  ).length;

  const allTextMaskingSessions = texts.flatMap(
    (text) => text.maskingProgress?.sessions ?? []
  );

  const validTextMaskingSessions = allTextMaskingSessions.filter(
    (session) =>
      Number.isFinite(session.score) &&
      session.score >= 0 &&
      session.score <= 100
  );

  const textMaskingBestScore =
    validTextMaskingSessions.length > 0
      ? Math.max(...validTextMaskingSessions.map((s) => s.score))
      : null;

  const textMaskingAverageScore =
    validTextMaskingSessions.length > 0
      ? Math.round(
          validTextMaskingSessions.reduce(
            (total, session) => total + session.score,
            0
          ) / validTextMaskingSessions.length
        )
      : null;

  const latestTextSession = [...validTextMaskingSessions].sort(
    (a, b) => b.date.localeCompare(a.date)
  )[0];

  const textMaskingLastScore = latestTextSession?.score ?? null;

  // Temps passÃ© sur les textes (Ã©tudiÃ© via le masking sur l'ID du texte)
  const textMaskingSeconds = studyTime.days.reduce(
    (total, day) => {
      const textDay = texts.find((t) => t.id === day.courseId);
      return textDay ? total + day.maskingSeconds : total;
    },
    0
  );

  // ActivitÃ© quotidienne sur les 7 ou 30 derniers jours
  const today = new Date();

  const activity: DailyProgressStats[] = [];

  for (let i = activityDays - 1; i >= 0; i--) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - i
    );

    const dateKey = getLocalDate(date);

    const dailyData = studyTime.days.filter(
      (day) => day.date === dateKey
    );

    const dailyFlashcards = dailyData.reduce(
      (total, day) => total + day.flashcardsSeconds,
      0
    );

    const dailyMasking = dailyData.reduce(
      (total, day) => total + day.maskingSeconds,
      0
    );

    activity.push({
      date: dateKey,
      flashcardsSeconds: dailyFlashcards,
      maskingSeconds: dailyMasking,
      totalSeconds: dailyFlashcards + dailyMasking,
    });
  }

  return {
    totalCourses: courses.length,

    workedCourses: courseStats.filter(
      (course) => course.isWorked
    ).length,

    totalDefinitions,
    evaluatedDefinitions,
    knownDefinitions,
    reviewDefinitions,
    unseenDefinitions,

    masteryPercentage,
    totalReviews,

    totalMaskingSessions,
    maskingBestScore,
    maskingAverageScore,
    maskingLastScore,

    totalSeconds,
    flashcardsSeconds,
    maskingSeconds,

    totalTexts: texts.length,
    workedTexts,
    totalTextMaskingSessions: allTextMaskingSessions.length,
    textMaskingBestScore,
    textMaskingAverageScore,
    textMaskingLastScore,
    textMaskingSeconds,

    courses: courseStats,
    activity,
  };
}

// =====================================
// STATISTIQUES Ã‰TENDUES POUR LE PROFIL
// Inclut l'historique (contenus supprimÃ©s) et graphiques Ã©tendus
// =====================================

export function getExtendedProgressStats(
  courses: Course[],
  studyTime: StudyTimeData,
  texts: Text[],
  podcastStats: { daily: Array<{ date: string; seconds: number }>; totalSeconds: number } | null,
  activityDays: 7 | 30 = 7
): ExtendedProgressStats {
  // Stats de base
  const baseStats = getProgressStats(courses, studyTime, activityDays, texts);
  
  // Stats historiques
  const historical = getHistoricalStats();
  
  // Calculer les stats "ever" (incluent contenus supprimÃ©s)
  const totalCoursesEver = new Set([
    ...courses.map(c => c.id),
    ...historical.courses.map(c => c.courseId),
  ]).size;
  
  const totalDefinitionsEver = courses.reduce((sum, c) => sum + c.definitions.length, 0) +
    historical.courses.reduce((sum, c) => sum + c.totalDefinitions, 0);
  
  const totalKnownDefinitionsEver = baseStats.knownDefinitions +
    historical.courses.reduce((sum, c) => sum + c.knownDefinitions, 0);
  
  const totalReviewsEver = baseStats.totalReviews +
    historical.courses.reduce((sum, c) => sum + c.totalReviews, 0);
  
  const totalMaskingSessionsEver = baseStats.totalMaskingSessions +
    historical.courses.reduce((sum, c) => sum + c.maskingSessions, 0) +
    historical.texts.reduce((sum, t) => sum + t.maskingSessions, 0);
  
  const totalSecondsEver = baseStats.totalSeconds +
    historical.courses.reduce((sum, c) => sum + c.totalSeconds, 0) +
    historical.texts.reduce((sum, t) => sum + t.totalSeconds, 0) +
    historical.podcasts.reduce((sum, p) => sum + p.totalSeconds, 0) +
    (podcastStats?.totalSeconds ?? 0);
  
  // RÃ©partition temps par fonctionnalitÃ©
  const timeByFeature = {
    flashcards: baseStats.flashcardsSeconds,
    masking: baseStats.maskingSeconds,
    texts: baseStats.textMaskingSeconds,
    podcasts: podcastStats?.totalSeconds ?? 0,
    total: baseStats.totalSeconds + (podcastStats?.totalSeconds ?? 0),
  };
  
  // ActivitÃ© Ã©tendue
  const extendedActivity = buildExtendedActivity(studyTime, [...texts, ...historical.texts.map((text) => ({ id: text.textId }))], podcastStats, activityDays);
  
  // Streak
  const profileData = getProfileData();
  
  return {
    ...baseStats,
    totalActiveDays: profileData.streak.totalActiveDays,
    currentStreak: profileData.streak.currentStreak,
    longestStreak: profileData.streak.longestStreak,
    timeByFeature,
    historical: {
      totalCoursesEver,
      totalDefinitionsEver,
      totalKnownDefinitionsEver,
      totalReviewsEver,
      totalMaskingSessionsEver,
      totalSecondsEver,
    },
    extendedActivity,
  };
}




