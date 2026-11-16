
import { useMemo, useState } from "react";
import {
  BookOpen,
  Clock,
  Target,
  CheckCircle2,
  Layers,
  EyeOff,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { getCourses, getStudyTime } from "../utils/storage";
import { getProgressStats } from "../utils/progressStats";

function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) return `${hours} h ${minutes} min`;
  return `${minutes} min`;
}

function formatDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
  });
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: typeof BookOpen;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} />
      </div>

      <p className="text-sm text-slate-500 mt-4">{title}</p>
      <p className="text-3xl font-extrabold mt-1">{value}</p>
      <p className="text-xs text-slate-400 mt-2">{description}</p>
    </div>
  );
}

function Progress() {
  const [activityDays, setActivityDays] = useState<7 | 30>(7);

  const stats = useMemo(() => {
    return getProgressStats(
      getCourses(),
      getStudyTime(),
      activityDays
    );
  }, [activityDays]);

  const chartData = stats.activity.map((day) => ({
    date: formatDate(day.date),
    Flashcards: Math.round(day.flashcardsSeconds / 60),
    Masking: Math.round(day.maskingSeconds / 60),
  }));

  return (
    <div className="max-w-7xl mx-auto pb-12">

      {/* HEADER */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-violet-600 mb-2">
          TON APPRENTISSAGE
        </p>

        <h1 className="text-3xl font-extrabold">
          Ta progression
        </h1>

        <p className="text-slate-500 mt-2">
          Suis tes efforts et mesure tes progrès.
        </p>
      </div>

      {/* STATISTIQUES GLOBALES */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">

        <StatCard
          title="Listes enregistrés"
          value={stats.totalCourses}
          description={`${stats.workedCourses} cours travaillés`}
          icon={BookOpen}
          color="bg-violet-100 text-violet-600"
        />

        <StatCard
          title="Définitions maîtrisées"
          value={stats.knownDefinitions}
          description={`Sur ${stats.totalDefinitions} définitions`}
          icon={CheckCircle2}
          color="bg-green-100 text-green-600"
        />

        <StatCard
          title="Taux de maîtrise"
          value={`${stats.masteryPercentage}%`}
          description={`${stats.totalReviews} évaluations réalisées`}
          icon={Target}
          color="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Temps de révision"
          value={formatTime(stats.totalSeconds)}
          description="Temps total enregistré"
          icon={Clock}
          color="bg-orange-100 text-orange-600"
        />

      </section>

      {/* REPARTITION DES DEFINITIONS */}
      <section className="bg-white rounded-3xl border border-slate-100 p-6 mb-8">

        <h2 className="text-xl font-bold mb-6">
          État de tes connaissances
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          <div className="bg-green-50 rounded-2xl p-5">
            <p className="text-3xl font-extrabold text-green-600">
              {stats.knownDefinitions}
            </p>
            <p className="text-sm text-green-800 font-semibold mt-1">
              Maîtrisées
            </p>
          </div>

          <div className="bg-orange-50 rounded-2xl p-5">
            <p className="text-3xl font-extrabold text-orange-600">
              {stats.reviewDefinitions}
            </p>
            <p className="text-sm text-orange-800 font-semibold mt-1">
              À revoir
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-5">
            <p className="text-3xl font-extrabold text-slate-600">
              {stats.unseenDefinitions}
            </p>
            <p className="text-sm text-slate-600 font-semibold mt-1">
              Non évaluées
            </p>
          </div>

        </div>

        <div className="h-3 bg-slate-100 rounded-full overflow-hidden flex mt-6">
          {stats.totalDefinitions > 0 && (
            <>
              <div
                className="bg-green-500"
                style={{
                  width: `${stats.knownDefinitions / stats.totalDefinitions * 100}%`,
                }}
              />

              <div
                className="bg-orange-400"
                style={{
                  width: `${stats.reviewDefinitions / stats.totalDefinitions * 100}%`,
                }}
              />
            </>
          )}
        </div>

        <p className="text-xs text-slate-400 mt-3">
          Répartition sur l&apos;ensemble des définitions.
        </p>

      </section>

      {/* ACTIVITE */}
      <section className="bg-white rounded-3xl border border-slate-100 p-6 mb-8">

        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold">
              Activité de révision
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Temps passé chaque jour en minutes.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setActivityDays(7)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                activityDays === 7
                  ? "bg-violet-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              7 jours
            </button>

            <button
              onClick={() => setActivityDays(30)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                activityDays === 30
                  ? "bg-violet-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              30 jours
            </button>
          </div>
        </div>

        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />

              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                interval={activityDays === 30 ? 4 : 0}
              />

              <YAxis
                tick={{ fontSize: 11 }}
                unit=" min"
              />

              <Tooltip />
              <Legend />

              <Bar
                dataKey="Flashcards"
                stackId="a"
                fill="#8b5cf6"
                radius={[0, 0, 0, 0]}
              />

              <Bar
                dataKey="Masking"
                stackId="a"
                fill="#f97316"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </section>

      {/* TEMPS PAR METHODE */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">

        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <div className="bg-violet-100 text-violet-600 p-3 rounded-xl">
              <Layers size={22} />
            </div>
            <div>
              <p className="font-bold">Flashcards</p>
              <p className="text-xs text-slate-500">
                Temps de mémorisation
              </p>
            </div>
          </div>

          <p className="text-3xl font-extrabold mt-5">
            {formatTime(stats.flashcardsSeconds)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <div className="bg-orange-100 text-orange-600 p-3 rounded-xl">
              <EyeOff size={22} />
            </div>
            <div>
              <p className="font-bold">Masking Method</p>
              <p className="text-xs text-slate-500">
                Temps d&apos;entraînement
              </p>
            </div>
          </div>

          <p className="text-3xl font-extrabold mt-5">
            {formatTime(stats.maskingSeconds)}
          </p>
        </div>

      </section>

      {/* MASKING METHOD */}
      <section className="bg-white rounded-3xl border border-slate-100 p-6 mb-8">

        <h2 className="text-xl font-bold mb-6">
          Résultats de la Masking Method
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

          <div>
            <p className="text-sm text-slate-500">Sessions</p>
            <p className="text-2xl font-extrabold mt-1">
              {stats.totalMaskingSessions}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Meilleur score</p>
            <p className="text-2xl font-extrabold mt-1">
              {stats.maskingBestScore === null
                ? "—"
                : `${stats.maskingBestScore}%`}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Moyenne</p>
            <p className="text-2xl font-extrabold mt-1">
              {stats.maskingAverageScore === null
                ? "—"
                : `${stats.maskingAverageScore}%`}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Dernier score</p>
            <p className="text-2xl font-extrabold mt-1">
              {stats.maskingLastScore === null
                ? "—"
                : `${stats.maskingLastScore}%`}
            </p>
          </div>

        </div>

      </section>

      {/* STATISTIQUES PAR COURS */}
      <section className="bg-white rounded-3xl border border-slate-100 p-6">

        <h2 className="text-xl font-bold mb-6">
          Progression par cours
        </h2>

        {stats.courses.length === 0 ? (
          <p className="text-slate-500 text-center py-8">
            Aucun cours enregistré pour le moment.
          </p>
        ) : (
          <div className="space-y-5">
            {stats.courses.map((course) => (
              <div key={course.courseId}>

                <div className="flex justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <p className="font-bold truncate">
                      {course.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {course.knownDefinitions} maîtrisées ·{" "}
                      {course.reviewDefinitions} à revoir ·{" "}
                      {course.unseenDefinitions} non évaluées
                    </p>
                  </div>

                  <span className="font-bold text-violet-600 shrink-0">
                    {course.masteryPercentage}%
                  </span>
                </div>

                <div className="h-2 bg-slate-100 rounded-full overflow-hidden flex">
                  <div
                    className="bg-green-500"
                    style={{
                      width: `${
                        course.totalDefinitions > 0
                          ? course.knownDefinitions / course.totalDefinitions * 100
                          : 0
                      }%`,
                    }}
                  />

                  <div
                    className="bg-orange-400"
                    style={{
                      width: `${
                        course.totalDefinitions > 0
                          ? course.reviewDefinitions / course.totalDefinitions * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-400">
                  <span>{formatTime(course.totalSeconds)} de révision</span>
                  <span>{course.totalReviews} évaluations</span>
                  <span>{course.maskingSessions} sessions de masking</span>
                </div>

              </div>
            ))}
          </div>
        )}

      </section>

    </div>
  );
}

export default Progress;
