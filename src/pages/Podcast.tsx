import { useState, useEffect, useRef } from "react";
import {
  Mic,
  PlayCircle,
  PauseCircle,
  Upload,
  Trash2,
  AlertCircle,
  Repeat,
} from "lucide-react";
import { get, set } from "idb-keyval";

import {
  PODCAST_STATS_KEY,
  PODCAST_STORAGE_KEY,
  type ListeningStats,
  type Podcast,
  type PodcastListeningStats,
  type StoredPodcast,
} from "../utils/podcasts";
import { archivePodcastStats } from "../utils/storage";

function PodcastPage() {
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [currentPodcast, setCurrentPodcast] = useState<Podcast | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [podcastToDelete, setPodcastToDelete] = useState<string | null>(null);
  const [isLoopEnabled, setIsLoopEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const objectUrls = useRef<Set<string>>(new Set());

  const audioRef = useRef<HTMLAudioElement>(null);
  const lastMediaTime = useRef<number | null>(null);

  // Ã‰vite les Ã©critures IndexedDB concurrentes
  const statsQueue = useRef<Promise<void>>(Promise.resolve());

  const createAudioUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    objectUrls.current.add(url);
    return url;
  };

  const revokeAudioUrl = (url: string) => {
    URL.revokeObjectURL(url);
    objectUrls.current.delete(url);
  };

  // Charger les podcasts depuis IndexedDB
  useEffect(() => {
    let cancelled = false;

    const loadPodcasts = async () => {
      try {
        const stored = await get<StoredPodcast[]>(PODCAST_STORAGE_KEY);
        if (cancelled) return;

        const loadedPodcasts = (stored ?? []).map((podcast) => ({
          id: podcast.id,
          title: podcast.title,
          description: podcast.description,
          duration: podcast.duration,
          imageUrl: podcast.imageUrl,
          audioUrl: createAudioUrl(podcast.audioBlob),
        }));

        setPodcasts(loadedPodcasts);
      } catch (error) {
        console.error("Erreur de chargement des podcasts :", error);
        alert("Impossible de charger les podcasts sauvegardés.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadPodcasts();

    return () => {
      cancelled = true;
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current.clear();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.play().catch((error) => {
        console.error("Erreur de lecture audio :", error);
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, currentPodcast]);

  const updateListeningStats = (
    podcastId: string,
    update: (stats: PodcastListeningStats) => PodcastListeningStats
  ) => {
    statsQueue.current = statsQueue.current
      .then(async () => {
        const allStats =
          await get<ListeningStats>(PODCAST_STATS_KEY) ?? {};

        const previous = allStats[podcastId] ?? {
          totalSeconds: 0,
          sessions: 0,
          lastListenedAt: null,
          daily: [],
        };

        allStats[podcastId] = update(previous);

        await set(PODCAST_STATS_KEY, allStats);
      })
      .catch((error) => {
        console.error("Erreur de sauvegarde des statistiques :", error);
      });

    return statsQueue.current;
  };

  const handleAudioPlay = () => {
    if (!currentPodcast) return;

    lastMediaTime.current = audioRef.current?.currentTime ?? null;
    setIsPlaying(true);

    const now = new Date();

    updateListeningStats(currentPodcast.id, (stats) => ({
      ...stats,
      sessions: stats.sessions + 1,
      lastListenedAt: now.toISOString(),
    }));
  };

  const handleAudioTimeUpdate = (
    event: React.SyntheticEvent<HTMLAudioElement>
  ) => {
    const currentTime = event.currentTarget.currentTime;
    const previousTime = lastMediaTime.current;

    lastMediaTime.current = currentTime;

    if (previousTime === null || !currentPodcast || !isPlaying) {
      return;
    }

    const elapsed = currentTime - previousTime;

    // Ignore les sauts dans le fichier et les valeurs anormales
    if (elapsed <= 0 || elapsed > 2) return;

    const seconds = Math.round(elapsed * 10) / 10;

    const now = new Date();
    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    updateListeningStats(currentPodcast.id, (stats) => {
      const daily = [...stats.daily];
      const today = daily.find((day) => day.date === date);

      if (today) {
        today.seconds += seconds;
      } else {
        daily.push({ date, seconds });
      }

      return {
        ...stats,
        totalSeconds: stats.totalSeconds + seconds,
        daily,
      };
    });
  };

  const playPodcast = (podcast: Podcast) => {
    setCurrentPodcast(podcast);
    setIsPlaying(true);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (file) setAudioFile(file);

    e.target.value = "";
  };

  // Sauvegarder le fichier audio dans IndexedDB
  const addPodcast = async () => {
    if (!audioFile) {
      alert("Veuillez sélectionner un fichier audio.");
      return;
    }

    try {
      const stored = await get<StoredPodcast[]>(PODCAST_STORAGE_KEY) ?? [];

      const newStoredPodcast: StoredPodcast = {
        id: Date.now().toString(),
        title: audioFile.name.replace(/\.[^/.]+$/, ""),
        description: "Podcast importé par l'utilisateur.",
        duration: "00:00",
        audioBlob: audioFile,
      };

      const updatedStored = [...stored, newStoredPodcast];

      await set(PODCAST_STORAGE_KEY, updatedStored);

      const newPodcast: Podcast = {
        id: newStoredPodcast.id,
        title: newStoredPodcast.title,
        description: newStoredPodcast.description,
        duration: newStoredPodcast.duration,
        audioUrl: createAudioUrl(audioFile),
      };

      setPodcasts((prev) => [...prev, newPodcast]);
      setAudioFile(null);
    } catch (error) {
      console.error("Erreur de sauvegarde du podcast :", error);
      alert("Impossible de sauvegarder ce podcast. Vérifiez l'espace disponible.");
    }
  };

  const confirmDeletePodcast = (id: string) => {
    setPodcastToDelete(id);
    setShowDeleteConfirmation(true);
  };

  // Supprimer le podcast d'IndexedDB
  const deletePodcast = async () => {
    if (!podcastToDelete) return;

    try {
      await statsQueue.current;

      const stored = await get<StoredPodcast[]>(PODCAST_STORAGE_KEY) ?? [];
      const podcast = podcasts.find((p) => p.id === podcastToDelete);
      const storedPodcast = stored.find((p) => p.id === podcastToDelete);

      const allStats =
        await get<ListeningStats>(PODCAST_STATS_KEY) ?? {};
      const podcastStats = allStats[podcastToDelete];

      const podcastTitle = podcast?.title ?? storedPodcast?.title;

      if (podcastTitle) {
        archivePodcastStats(podcastToDelete, podcastTitle, {
          totalSeconds: podcastStats?.totalSeconds ?? 0,
          totalSessions: podcastStats?.sessions ?? 0,
          lastListenedAt: podcastStats?.lastListenedAt ?? null,
          dailyHistory: podcastStats?.daily ?? [],
        });
      }

      const updatedStored = stored.filter(
        (item) => item.id !== podcastToDelete
      );

      await set(PODCAST_STORAGE_KEY, updatedStored);

      if (podcast) revokeAudioUrl(podcast.audioUrl);

      setPodcasts((prev) =>
        prev.filter((item) => item.id !== podcastToDelete)
      );

      if (currentPodcast?.id === podcastToDelete) {
        setCurrentPodcast(null);
        setIsPlaying(false);
      }

      setShowDeleteConfirmation(false);
      setPodcastToDelete(null);

      delete allStats[podcastToDelete];
      await set(PODCAST_STATS_KEY, allStats);
    } catch (error) {
      console.error("Erreur de suppression du podcast :", error);
      alert("Impossible de supprimer ce podcast.");
    }
  };
    
  const cancelDelete = () => {
    setShowDeleteConfirmation(false);
    setPodcastToDelete(null);
  };

  const toggleLoop = () => {
    setIsLoopEnabled((prev) => !prev);
  };

  return (
    <div className="flex-1 p-8">
      {/* En-tÃªte */}
      <div className="flex items-center gap-2 mb-8">
        <Mic size={32} className="text-violet-600" />
        <h1 className="text-3xl font-bold text-slate-800">Mes Podcasts</h1>
      </div>

      <p className="text-slate-600 mb-8 max-w-2xl">
        Découvrez nos épisodes et apprenez en écoutant ! Vous pouvez aussi importer vos propres fichiers audio.
      </p>

      {/* Importation */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8">
        <h2 className="text-xl font-semibold text-slate-800 mb-4">
          Importer un nouveau podcast
        </h2>

        <div className="flex items-center gap-2 mb-4">
          <input
            type="file"
            accept="audio/*"
            onChange={handleAudioUpload}
            className="hidden"
            id="audio-upload"
          />
          <label
            htmlFor="audio-upload"
            className="flex items-center gap-2 p-3 bg-violet-600 text-white rounded-lg cursor-pointer hover:bg-violet-700 transition-colors"
          >
            <Upload size={20} />
            {audioFile ? audioFile.name : "Choisir un fichier audio"}
          </label>
        </div>

        {audioFile && (
          <button
            onClick={addPodcast}
            className="flex items-center gap-2 p-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <PlayCircle size={20} />
            Ajouter le podcast
          </button>
        )}
      </div>

      {/* Liste des podcasts */}
      {isLoading ? (
        <p className="text-slate-500">Chargement des podcasts...</p>
      ) : podcasts.length === 0 ? (
        <p className="text-slate-500">Aucun podcast enregistré pour le moment.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {podcasts.map((podcast) => (
            <div
              key={podcast.id}
              className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-slate-100 relative"
            >
              <button
                onClick={() => confirmDeletePodcast(podcast.id)}
                className="absolute top-2 right-2 text-slate-400 hover:text-red-500 transition-colors"
                aria-label="Supprimer le podcast"
              >
                <Trash2 size={16} />
              </button>

              <div className="flex items-center gap-4 mb-4">
                {podcast.imageUrl ? (
                  <img
                    src={podcast.imageUrl}
                    alt={podcast.title}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-20 h-20 bg-violet-100 rounded-lg flex items-center justify-center">
                    <Mic size={24} className="text-violet-600" />
                  </div>
                )}

                <div>
                  <h2 className="font-semibold text-lg text-slate-800">
                    {podcast.title}
                  </h2>
                  <p className="text-sm text-slate-500">{podcast.duration}</p>
                </div>
              </div>

              <p className="text-slate-600 mb-4 text-sm">
                {podcast.description}
              </p>

              <button
                onClick={() => playPodcast(podcast)}
                className="w-full flex items-center justify-center gap-2 p-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors"
              >
                <PlayCircle size={20} />
                Écouter
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Lecteur audio */}
      {currentPodcast && (
        <div className="fixed bottom-6 right-6 bg-white p-4 rounded-xl shadow-lg border border-slate-100 max-w-sm w-full">
          <div className="flex items-center gap-3">
            {currentPodcast.imageUrl ? (
              <img
                src={currentPodcast.imageUrl}
                alt={currentPodcast.title}
                className="w-12 h-12 object-cover rounded-lg"
              />
            ) : (
              <div className="w-12 h-12 bg-violet-100 rounded-lg flex items-center justify-center">
                <Mic size={16} className="text-violet-600" />
              </div>
            )}

            <div className="flex-1">
              <p className="text-sm font-medium text-slate-800">
                {currentPodcast.title}
              </p>
              <p className="text-xs text-slate-500">
                {currentPodcast.duration}
              </p>
            </div>

            <button
              onClick={() => setIsPlaying((prev) => !prev)}
              className="text-violet-600 hover:text-violet-800"
            >
              {isPlaying ? <PauseCircle size={24} /> : <PlayCircle size={24} />}
            </button>

            <button
              onClick={toggleLoop}
              className={`text-violet-600 hover:text-violet-800 ${isLoopEnabled ? "bg-violet-100 rounded-full p-1" : ""}`}
              aria-label={isLoopEnabled ? "Désactiver la boucle" : "Activer la boucle"}
            >
              <Repeat size={24} className={isLoopEnabled ? "text-violet-700" : ""} />
            </button>
          </div>

          <div className="mt-3">
            <audio
              ref={audioRef}
              src={currentPodcast.audioUrl}
              controls
              loop={isLoopEnabled}
              className="w-full h-10"
              onPlay={handleAudioPlay}
              onPause={() => {
                lastMediaTime.current = null;
                setIsPlaying(false);
              }}
              onTimeUpdate={handleAudioTimeUpdate}
              onEnded={() => {
                lastMediaTime.current = null;
                setIsPlaying(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Confirmation de suppression */}
      {showDeleteConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-lg max-w-sm w-full">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle size={24} className="text-red-500" />
              <h3 className="text-lg font-semibold text-slate-800">
                Confirmer la suppression
              </h3>
            </div>

            <p className="text-slate-600 mb-6">
             Êtes-vous sûr de vouloir supprimer ce podcast ? Cette action est irréversible.
            </p>

            <div className="flex gap-3">
              <button
                onClick={cancelDelete}
                className="flex-1 p-3 bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300 transition-colors"
              >
                Annuler
              </button>

              <button
                onClick={deletePodcast}
                className="flex-1 p-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default PodcastPage;

