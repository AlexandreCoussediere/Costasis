import { Layers, Play } from "lucide-react";
import type { Course } from "../types";
import type { CourseProgressStats } from "../utils/progressStats";

interface RecommendedCourseItem {
  course: Course;
  stats: CourseProgressStats;
  recommendedMethod: "flashcards" | "masking";
}

function RecommendedCourses({ courses, onStartStudy }: { courses: RecommendedCourseItem[]; onStartStudy: (courseId: string, method: "flashcards" | "masking") => void; }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
      {courses.map((item) => {
        const { course, stats, recommendedMethod } = item;

        return (
          <article
            key={course.id}
            className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-lg transition"
          >
            {/* Header de la carte */}
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center">
                <Layers size={24} />
              </div>
              <span
                className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                  recommendedMethod === "flashcards"
                    ? "text-green-700 bg-green-50"
                    : "text-orange-700 bg-orange-50"
                }`}
              >
                {recommendedMethod === "flashcards" ? "Flashcards" : "Masquage"}
              </span>
            </div>

            {/* Titre du cours */}
            <h3 className="text-xl font-bold mt-2 line-clamp-1">{course.title}</h3>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <div>
                <p className="text-slate-500">Définitions</p>
                <p className="font-bold">
                  {stats.knownDefinitions} maîtrisées · {stats.reviewDefinitions} à revoir · {stats.unseenDefinitions} non vues
                </p>
              </div>
              <div>
                <p className="text-slate-500">Maîtrise</p>
                <p className="font-bold">{stats.masteryPercentage}%</p>
              </div>
              <div>
                <p className="text-slate-500">Temps de révision</p>
                <p className="font-bold">{formatTime(stats.totalSeconds)}</p>
              </div>
              <div>
                <p className="text-slate-500">Score de masquage</p>
                <p className="font-bold">{stats.maskingBestScore ?? "—"}%</p>
              </div>
            </div>

            {/* Bouton d'action */}
            <button
              onClick={() => onStartStudy(course.id, recommendedMethod)}
              className="mt-6 w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl transition"
            >
              <Play size={18} />
              Étudier maintenant
            </button>
          </article>
        );
      })}
    </div>
  );
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
}

export default RecommendedCourses;