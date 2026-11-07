
import type { Course } from "../types";

const STORAGE_KEY = "costasis_courses";

export function getCourses(): Course[] {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (!storedData) return [];

    const parsedData: unknown = JSON.parse(storedData);

    if (!Array.isArray(parsedData)) return [];

    return parsedData as Course[];
  } catch (error) {
    console.error("Erreur lors de la récupération des cours :", error);
    return [];
  }
}

export function saveCourses(courses: Course[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  } catch (error) {
    console.error("Erreur lors de la sauvegarde des cours :", error);
  }
}
