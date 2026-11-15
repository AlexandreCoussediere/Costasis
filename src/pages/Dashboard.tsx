import { useMemo } from "react";
import { BookOpen, Layers, Target } from "lucide-react";
import type { Course } from "../types";
import type { CourseProgressStats } from "../utils/progressStats";
import { getCourses, getStudyTime } from "../utils/storage";
import { getProgressStats } from "../utils/progressStats";
import RecommendedCourses from "../components/RecommendedCourses";

type RecommendedCourseItem = {
  course: Course;
  stats: CourseProgressStats;
  recommendedMethod: "flashcards" | "masking";
};

interface DashboardProps {
  setSelectedCourseId: (id: string | null) => void;
  setActivePage: (page: string) => void;
}

function Dashboard({
  setSelectedCourseId,
  setActivePage,
}: DashboardProps) {
  const courses = getCourses();

  const stats = useMemo(() => {
    return getProgressStats(courses, getStudyTime(), 7);
  }, [courses]);

  const recommendedItems = useMemo<RecommendedCourseItem[]>(() => {
    return stats.courses
      .filter((c) => c.totalDefinitions > 0)
      .sort((a, b) => {
        if (b.reviewDefinitions !== a.reviewDefinitions) {
          return b.reviewDefinitions - a.reviewDefinitions;
        }

        if (a.masteryPercentage !== b.masteryPercentage) {
          return a.masteryPercentage - b.masteryPercentage;
        }

        return b.totalSeconds - a.totalSeconds;
      })
      .slice(0, 5)
      .flatMap((rc): RecommendedCourseItem[] => {
        const course = courses.find((c) => c.id === rc.courseId);

        if (!course) {
          return [];
        }

        const bestMaskingScore =
          course.maskingProgress?.bestScores[1] ?? 0;

        const recommendedMethod: "flashcards" | "masking" =
          rc.reviewDefinitions > 0
            ? "flashcards"
            : bestMaskingScore >= 70
              ? "masking"
              : "flashcards";

        return [
          {
            course,
            stats: rc,
            recommendedMethod,
          },
        ];
      });
  }, [stats.courses, courses]);

  const handleStartStudy = (
    courseId: string,
    method: "flashcards" | "masking"
  ) => {
    setSelectedCourseId(courseId);
    setActivePage(method);
  };

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="mb-8">
        <p className="text-sm font-semibold text-violet-600 mb-2">
          TON ESPACE D&apos;APPRENTISSAGE
        </p>

        <h1 className="text-3xl font-extrabold">
          Apprends mieux. Retiens plus longtemps.
        </h1>

        <p className="text-slate-500 mt-2">
          Transforme tes cours en expériences de révision interactives.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {[
          {
            label: "Cours enregistrés",
            value: stats.totalCourses,
            icon: BookOpen,
          },
          {
            label: "Cartes créées",
            value: courses.reduce(
              (total, course) => total + course.flashcards.length,
              0
            ),
            icon: Layers,
          },
          {
            label: "Définitions",
            value: courses.reduce(
              (total, course) => total + course.definitions.length,
              0
            ),
            icon: Target,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white p-5 rounded-2xl border border-slate-100"
          >
            <stat.icon className="text-violet-600 mb-3" size={22} />
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-sm text-slate-500">{stat.label}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold">
            Cours recommandés pour toi
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Commence par les cours ayant le plus de définitions à revoir.
          </p>
        </div>

        <RecommendedCourses
          courses={recommendedItems}
          onStartStudy={handleStartStudy}
        />
      </section>
    </div>
  );
}

export default Dashboard;