
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Clock,
  Target,
  CheckCircle2,
  Headphones,
  Layers,
  Music,
  EyeOff,
  FileText,
  Flame,
  CalendarDays,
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

import {
  getPodcastStats,
  type PodcastStatsSummary,
} from "../utils/podcastStats";

import { getCourses, getStudyTime, getTexts, getProfileData, updateProfileName } from "../utils/storage";
import { getExtendedProgressStats } from "../utils/progressStats";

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

function Profil() {
  const [activityDays, setActivityDays] = useState<7 | 30>(7);
  const [profile, setProfile] = useState(getProfileData);
  const [profileName, setProfileName] = useState(() => getProfileData().userName ?? "");

    const [podcastStats, setPodcastStats] =
    useState<PodcastStatsSummary | null>(null);

  const [podcastStatsLoading, setPodcastStatsLoading] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadPodcastStats = async () => {
      try {
        const result = await getPodcastStats();

        if (!cancelled) {
          setPodcastStats(result);
        }
      } catch (error) {
        console.error(
          "Erreur de chargement des statistiques podcasts :",
          error
        );
      } finally {
        if (!cancelled) {
          setPodcastStatsLoading(false);
        }
      }
    };

    loadPodcastStats();

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    return getExtendedProgressStats(
      getCourses(),
      getStudyTime(),
      getTexts(),
      podcastStats,
      activityDays
    );
  }, [activityDays, podcastStats]);

  const chartData = stats.extendedActivity.map((day) => ({
    date: formatDate(day.date),
    Flashcards: Math.round(day.flashcardsSeconds / 60),
    Masking: Math.round(day.maskingSeconds / 60),
    Textes: Math.round(day.textMaskingSeconds / 60),
    Podcasts: Math.round(day.podcastSeconds / 60),
  }));

  return (
    <div className="max-w-7xl mx-auto pb-12">

      {/* HEADER */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-violet-600 mb-2">
          TON APPRENTISSAGE
        </p>

        <h1 className="text-3xl font-extrabold">
          Ton profil
        </h1>

        <p className="text-slate-500 mt-2">
          Suis tes efforts et mesure tes progrès.
        </p>
      </div>

      {/* IDENTITÉ DU PROFIL */}
      <section className="bg-white rounded-2xl border border-slate-100 p-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-20 h-20 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-3xl font-extrabold">
            {profile.avatarInitial}
          </div>

          <div className="flex-1 min-w-0">
            <label htmlFor="profile-name" className="block text-sm font-semibold text-slate-600 mb-2">
              Ton nom
            </label>
            <input
              id="profile-name"
              type="text"
              value={profileName}
              onChange={(event) => {
                setProfileName(event.target.value);
                updateProfileName(event.target.value);
                setProfile(getProfileData());
              }}
              placeholder="Entre ton nom"
              maxLength={40}
              className="w-full max-w-sm rounded-xl border border-slate-200 px-4 py-2 text-lg font-semibold outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
            />
            <p className="text-sm text-slate-500 mt-2">
              Membre depuis le {new Date(profile.createdAt).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <Flame className="text-orange-500" size={22} />
            <div>
              <p className="text-2xl font-bold">{profile.streak.currentStreak}</p>
              <p className="text-xs text-slate-500">Jours consécutifs</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Target className="text-violet-500" size={22} />
            <div>
              <p className="text-2xl font-bold">{profile.streak.longestStreak}</p>
              <p className="text-xs text-slate-500">Record de série</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <CalendarDays className="text-blue-500" size={22} />
            <div>
              <p className="text-2xl font-bold">{profile.streak.totalActiveDays}</p>
              <p className="text-xs text-slate-500">Jours actifs</p>
            </div>
          </div>
        </div>
      </section>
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
          title="Définitions maitrisées"
          value={stats.knownDefinitions}
          description={`Sur ${stats.totalDefinitions} définitions`}
          icon={CheckCircle2}
          color="bg-green-100 text-green-600"
        />

        <StatCard
          title="Taux de maitrise"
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

        <StatCard
          title="Textes créés"
          value={stats.totalTexts}
          description={`${stats.workedTexts} textes travaillés`}
          icon={FileText}
          color="bg-violet-100 text-violet-600"
        />

        <StatCard
          title="Sessions textes"
          value={stats.totalTextMaskingSessions}
          description={`Meilleur score : ${stats.textMaskingBestScore ?? "é”"}%`}
          icon={EyeOff}
          color="bg-orange-100 text-orange-600"
        />

        <StatCard
          title="Temps textes"
          value={formatTime(stats.textMaskingSeconds)}
          description="Temps d'entrainement textes"
          icon={Clock}
          color="bg-amber-100 text-amber-600"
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
              Maitrisées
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
              Non Évaluées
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

      {/* PROGRESSION DES PODCASTS */}
      <section className="bg-white rounded-3xl border border-slate-100 p-6 mb-8">

        <div className="flex items-center gap-3 mb-6">
          <div className="bg-cyan-100 text-cyan-600 p-3 rounded-xl">
            <Headphones size={24} />
          </div>

          <div>
            <h2 className="text-xl font-bold">
              Progression des podcasts
            </h2>
            <p className="text-sm text-slate-500">
              Ton activité d&apos;écoute réelle.
            </p>
          </div>
        </div>

        {podcastStatsLoading ? (
          <p className="text-slate-500 py-6">
            Chargement des statistiques...
          </p>
        ) : !podcastStats ? (
          <p className="text-slate-500 py-6">
            Impossible de charger les statistiques des podcasts.
          </p>
        ) : (
          <>
            {/* INDICATEURS */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        
              <div className="bg-cyan-50 rounded-2xl p-5">
                <p className="text-sm text-cyan-700">
                  Temps d`&apos;`écoute
                </p>
                <p className="text-2xl font-extrabold text-cyan-700 mt-2">
                  {formatTime(podcastStats.totalSeconds)}
                </p>
              </div>
        
              <div className="bg-violet-50 rounded-2xl p-5">
                <p className="text-sm text-violet-700">
                  Podcasts importés
                </p>
                <p className="text-2xl font-extrabold text-violet-700 mt-2">
                  {podcastStats.importedCount}
                </p>
              </div>
        
              <div className="bg-green-50 rounded-2xl p-5">
                <p className="text-sm text-green-700">
                  Podcasts écoutés
                </p>
                <p className="text-2xl font-extrabold text-green-700 mt-2">
                  {podcastStats.listenedCount}
                </p>
              </div>
        
              <div className="bg-orange-50 rounded-2xl p-5">
                <p className="text-sm text-orange-700">
                  Sessions d`&apos;`écoute
                </p>
                <p className="text-2xl font-extrabold text-orange-700 mt-2">
                  {podcastStats.totalSessions}
                </p>
              </div>
        
            </div>
        
            {/* PERIODE */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
        
              <div className="border border-slate-100 rounded-2xl p-4">
                <p className="text-sm text-slate-500">
                  Écoute sur 7 jours
                </p>
                <p className="text-xl font-bold mt-2">
                  {formatTime(podcastStats.secondsLast7Days)}
                </p>
              </div>
        
              <div className="border border-slate-100 rounded-2xl p-4">
                <p className="text-sm text-slate-500">
                  Écoute sur 30 jours
                </p>
                <p className="text-xl font-bold mt-2">
                  {formatTime(podcastStats.secondsLast30Days)}
                </p>
              </div>
        
              <div className="border border-slate-100 rounded-2xl p-4">
                <p className="text-sm text-slate-500">
                  Jours avec écoute
                </p>
                <p className="text-xl font-bold mt-2">
                  {podcastStats.activeDays}
                </p>
              </div>
        
            </div>
        
            {/* CLASSEMENT */}
            <div className="mt-8">
        
              <h3 className="font-bold text-lg mb-4">
                Podcasts les plus écoutés
              </h3>
        
              {podcastStats.mostListened.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  Tu n&apos;as pas encore écouté de podcast.
                </p>
              ) : (
                <div className="space-y-4">
                
                  {podcastStats.mostListened.slice(0, 5).map(
                    (podcast, index) => {
                    
                      const percentage =
                        podcastStats.mostListened[0].seconds > 0
                          ? podcast.seconds /
                            podcastStats.mostListened[0].seconds * 100
                          : 0;
                    
                      return (
                        <div key={podcast.id}>
                        
                          <div className="flex items-center gap-3 mb-2">
                      
                            <div className="bg-cyan-50 text-cyan-600 p-2 rounded-lg">
                              <Music size={18} />
                            </div>
                      
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold truncate">
                                {index + 1}. {podcast.title}
                              </p>
                      
                              <p className="text-xs text-slate-500">
                                {podcast.sessions} sessions
                              </p>
                            </div>
                      
                            <p className="font-bold text-cyan-700 text-sm shrink-0">
                              {formatTime(podcast.seconds)}
                            </p>
                      
                          </div>
                      
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-cyan-500 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                      
                        </div>
                      );
                    }
                  )}

                </div>
              )}

            </div>
            
            {/* DERNIERE ECOUTE */}
            <div className="mt-6 pt-5 border-t border-slate-100">
            
              <p className="text-sm text-slate-500">
                Dernière écoute
              </p>
            
              <p className="font-semibold mt-1">
                {podcastStats.lastListenedAt
                  ? new Date(
                      podcastStats.lastListenedAt
                    ).toLocaleString("fr-FR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "Aucune écoute enregistrée"}
              </p>
                  
            </div>
          </>
        )}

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

              <Bar
                dataKey="Textes"
                stackId="a"
                fill="#10b981"
                radius={[0, 0, 0, 0]}
              />

              <Bar
                dataKey="Podcasts"
                stackId="a"
                fill="#06b6d4"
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
                Temps d&apos;entrainement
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
                ? "â€”"
                : `${stats.maskingBestScore}%`}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Moyenne</p>
            <p className="text-2xl font-extrabold mt-1">
              {stats.maskingAverageScore === null
                ? "â€”"
                : `${stats.maskingAverageScore}%`}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Dernier score</p>
            <p className="text-2xl font-extrabold mt-1">
              {stats.maskingLastScore === null
                ? "â€”"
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
                      {course.knownDefinitions} maitrisées·{" "}
                      {course.reviewDefinitions} À revoir·{" "}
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

export default Profil;



