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

import { getPodcastStats, type PodcastStatsSummary } from "../utils/podcastStats";
import { getCourses, getStudyTime, getTexts } from "../utils/storage";
import { getProgressStats } from "../utils/progressStats";
import { getProfileData } from "../utils/historicalStats";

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
  icon,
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

export default function ProfilFull() {
  const [activityDays, setActivityDays] = useState<7 | 30>(7);
  const [podcastStats, setPodcastStats] = useState<PodcastStatsSummary | null>(null);
  const [podcastStatsLoading, setPodcastStatsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadPodcastStats = async () => {
      try {
        const result = await getPodcastStats();
        if (!cancelled) {
          setPodcastStats(result);
        }
      } catch (error) {
        console.error("Erreur de chargement des statistiques podcasts :", error);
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
    </div>
  );
}