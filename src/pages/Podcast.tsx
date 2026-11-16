import { useState } from "react";
import { Mic, PlayCircle, PauseCircle, Upload, Trash2, AlertCircle, Repeat } from "lucide-react";
import ReactPlayer from "react-player";

interface Podcast {
  id: string;
  title: string;
  description: string;
  duration: string;
  audioUrl: string;
  imageUrl?: string;
}

function PodcastPage() {
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);

  const [currentPodcast, setCurrentPodcast] = useState<Podcast | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerKey, setPlayerKey] = useState(0);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [podcastToDelete, setPodcastToDelete] = useState<string | null>(null);
  const [isLoopEnabled, setIsLoopEnabled] = useState(false);

  const playPodcast = (podcast: Podcast) => {
    setCurrentPodcast(podcast);
    setIsPlaying(true);
    setPlayerKey((prev) => prev + 1);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAudioFile(e.target.files[0]);
    }
  };

  const addPodcast = () => {
    if (!audioFile) {
      alert("Veuillez sélectionner un fichier audio.");
      return;
    }

    const newPodcast: Podcast = {
      id: Date.now().toString(),
      title: audioFile.name.replace(/\.[^/.]+$/, ""),
      description: "Podcast importé par l'utilisateur.",
      duration: "00:00",
      audioUrl: URL.createObjectURL(audioFile),
      imageUrl: undefined,
    };

    setPodcasts([...podcasts, newPodcast]);
    setAudioFile(null);
  };

  const confirmDeletePodcast = (id: string) => {
    setPodcastToDelete(id);
    setShowDeleteConfirmation(true);
  };

  const deletePodcast = () => {
    if (podcastToDelete) {
      setPodcasts(podcasts.filter((podcast) => podcast.id !== podcastToDelete));
      if (currentPodcast?.id === podcastToDelete) {
        setCurrentPodcast(null);
        setIsPlaying(false);
      }
      setShowDeleteConfirmation(false);
      setPodcastToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteConfirmation(false);
    setPodcastToDelete(null);
  };

  const toggleLoop = () => {
    setIsLoopEnabled(!isLoopEnabled);
  };

  return (
    <div className="flex-1 p-8">
      {/* En-tête */}
      <div className="flex items-center gap-2 mb-8">
        <Mic size={32} className="text-violet-600" />
        <h1 className="text-3xl font-bold text-slate-800">Mes Podcasts</h1>
      </div>

      <p className="text-slate-600 mb-8 max-w-2xl">
        Découvrez nos épisodes et apprenez en écoutant ! Vous pouvez aussi importer vos propres fichiers audio.
      </p>

      {/* Bouton pour importer un fichier audio */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8">
        <h2 className="text-xl font-semibold text-slate-800 mb-4">Importer un nouveau podcast</h2>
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

      {/* Player audio */}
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
              <p className="text-xs text-slate-500">{currentPodcast.duration}</p>
            </div>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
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
            <ReactPlayer
              key={playerKey}
              src={currentPodcast.audioUrl}
              playing={isPlaying}
              controls
              loop={isLoopEnabled}
              width="100%"
              height="40px"
              className="rounded-lg"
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
              <h3 className="text-lg font-semibold text-slate-800">Confirmer la suppression</h3>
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
