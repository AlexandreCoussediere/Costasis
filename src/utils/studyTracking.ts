
import type { StudyMethod } from "../types";
import { getStudyTime, saveStudyTime } from "./storage";
import { updateStreakOnActivity } from "./historicalStats";

const SAVE_INTERVAL = 5000;
const INACTIVITY_THRESHOLD = 60000; // 1 minute d'inactivité = pause

interface ActiveStudySession {
  courseId: string;
  method: StudyMethod;
  startedAt: number;
  lastSavedAt: number;
  accumulatedSeconds: number;
  paused: boolean;
  lastActivityAt: number; // Dernière interaction utilisateur
}

let activeSession: ActiveStudySession | null = null;
let intervalId: ReturnType<typeof setInterval> | null = null;
let lastUserInteraction = Date.now();

// Tracker l'activité utilisateur
function trackUserActivity(): void {
  lastUserInteraction = Date.now();
  
  if (activeSession && activeSession.paused) {
    // Si l'utilisateur revient après inactivité, reprendre
    const inactiveDuration = Date.now() - activeSession.lastActivityAt;
    if (inactiveDuration > INACTIVITY_THRESHOLD) {
      resumeStudyTracking();
    }
  }
  
  if (activeSession) {
    activeSession.lastActivityAt = Date.now();
  }
}

// Initialiser les listeners d'activité une seule fois
let activityListenersInitialized = false;
function initActivityListeners(): void {
  if (activityListenersInitialized || typeof document === "undefined") return;
  
  ["mousedown", "keydown", "touchstart", "scroll", "click"].forEach(event => {
    document.addEventListener(event, trackUserActivity, { passive: true });
  });
  
  activityListenersInitialized = true;
}

function getLocalDate(timestamp: number): string {
  const date = new Date(timestamp);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function addStudyTime(
  courseId: string,
  method: StudyMethod,
  seconds: number,
  timestamp: number
): void {
  if (seconds <= 0) return;

  const studyTime = getStudyTime();
  const date = getLocalDate(timestamp);

  let day = studyTime.days.find(
    (item) => item.date === date && item.courseId === courseId
  );

  if (!day) {
    day = {
      date,
      courseId,
      flashcardsSeconds: 0,
      maskingSeconds: 0,
    };

    studyTime.days.push(day);
  }

  if (method === "flashcards") {
    day.flashcardsSeconds += seconds;
  } else {
    day.maskingSeconds += seconds;
  }

  saveStudyTime(studyTime);
}

function saveElapsedTime(): void {
  if (!activeSession || activeSession.paused) return;

  const now = Date.now();

  // Vérifier inactivité
  const inactiveDuration = now - activeSession.lastActivityAt;
  if (inactiveDuration > INACTIVITY_THRESHOLD) {
    pauseStudyTracking();
    return;
  }

  const elapsedSeconds = Math.floor(
    (now - activeSession.lastSavedAt) / 1000
  );

  if (elapsedSeconds <= 0) return;

  const saveTimestamp = activeSession.lastSavedAt;

  activeSession.lastSavedAt += elapsedSeconds * 1000;
  activeSession.accumulatedSeconds += elapsedSeconds;

  addStudyTime(
    activeSession.courseId,
    activeSession.method,
    elapsedSeconds,
    saveTimestamp
  );
  
  // Mettre à jour le streak si activité réelle
  updateStreakOnActivity();
}

function handleVisibilityChange(): void {
  if (!activeSession) return;

  if (document.hidden) {
    pauseStudyTracking();
  } else {
    // Ne pas reprendre automatiquement - attendre interaction utilisateur
    activeSession.paused = true;
    activeSession.lastActivityAt = Date.now();
    stopInterval();
  }
}

function startInterval(): void {
  if (intervalId !== null) return;
  initActivityListeners();

  intervalId = setInterval(() => {
    saveElapsedTime();
  }, SAVE_INTERVAL);
}

function stopInterval(): void {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

export function startStudyTracking(
  courseId: string,
  method: StudyMethod
): void {
  if (typeof document === "undefined") return;

  if (
    activeSession &&
    activeSession.courseId === courseId &&
    activeSession.method === method
  ) {
    // Même session - mettre à jour l'activité
    activeSession.lastActivityAt = Date.now();
    if (activeSession.paused) {
      activeSession.paused = false;
      activeSession.lastSavedAt = Date.now();
      startInterval();
    }
    return;
  }

  if (activeSession) {
    stopStudyTracking();
  }

  activeSession = {
    courseId,
    method,
    startedAt: Date.now(),
    lastSavedAt: Date.now(),
    accumulatedSeconds: 0,
    paused: document.hidden,
    lastActivityAt: Date.now(),
  };

  document.addEventListener(
    "visibilitychange",
    handleVisibilityChange
  );

  if (!activeSession.paused) {
    startInterval();
  }
  
  // Tracker le streak au début d'une session
  updateStreakOnActivity();
}

export function pauseStudyTracking(): void {
  if (!activeSession || activeSession.paused) return;

  saveElapsedTime();

  activeSession.paused = true;

  stopInterval();
}

export function resumeStudyTracking(): void {
  if (!activeSession || !activeSession.paused) return;

  activeSession.paused = false;
  activeSession.lastSavedAt = Date.now();
  activeSession.lastActivityAt = Date.now();

  startInterval();
  
  updateStreakOnActivity();
}

export function stopStudyTracking(): void {
  if (!activeSession) return;

  if (!activeSession.paused) {
    saveElapsedTime();
  }

  stopInterval();

  if (typeof document !== "undefined") {
    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );
  }

  activeSession = null;
}
