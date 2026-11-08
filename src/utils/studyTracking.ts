
import type { StudyMethod } from "../types";
import { getStudyTime, saveStudyTime } from "./storage";

const SAVE_INTERVAL = 5000;

interface ActiveStudySession {
  courseId: string;
  method: StudyMethod;
  startedAt: number;
  lastSavedAt: number;
  accumulatedSeconds: number;
  paused: boolean;
}

let activeSession: ActiveStudySession | null = null;
let intervalId: ReturnType<typeof setInterval> | null = null;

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
}

function handleVisibilityChange(): void {
  if (!activeSession) return;

  if (document.hidden) {
    pauseStudyTracking();
  } else {
    resumeStudyTracking();
  }
}

function startInterval(): void {
  if (intervalId !== null) return;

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
  };

  document.addEventListener(
    "visibilitychange",
    handleVisibilityChange
  );

  if (!activeSession.paused) {
    startInterval();
  }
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

  startInterval();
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
