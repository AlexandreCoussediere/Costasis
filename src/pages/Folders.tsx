
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Folder,
  Layers,
  Link2,
  Mic,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Repeat,
  Save,
  Trash2,
  TriangleAlert,
  Unlink,
  X,
} from "lucide-react";
import { get, set } from "idb-keyval";

import type {
  FolderItemKind,
  QuizFlashcard,
  StudyFolder,
  Text,
} from "../types";
import { getCourses } from "../utils/storage";
import { getQuizFlashcards } from "../utils/quizFlashcards";
import { getTexts } from "../utils/storage";
import {
  createStudyFolder,
  getFolders,
  saveFolders,
} from "../utils/folders";
import {
  PODCAST_STATS_KEY,
  getStoredPodcasts,
  type ListeningStats,
  type Podcast,
  type PodcastListeningStats,
} from "../utils/podcasts";
import QuizFlashcardPlayer from "../components/QuizFlashcardPlayer";

interface FoldersProps {
  onOpenCourse: (courseId: string) => void;
  onOpenText: (textId: string) => void;
  onNavigate: (page: string) => void;
}

interface FolderFormState {
  name: string;
  description: string;
}

const FIELD_FOR_KIND: Record<FolderItemKind, "courseIds" | "quizFlashcardIds" | "podcastIds" | "textIds"> = {
  course: "courseIds",
  quizFlashcard: "quizFlashcardIds",
  podcast: "podcastIds",
  text: "textIds",
};

const KIND_SINGULAR: Record<FolderItemKind, string> = {
  course: "cette liste",
  quizFlashcard: "cette flashcard",
  podcast: "ce podcast",
  text: "ce texte",
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toggleId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

function Folders({ onOpenCourse, onOpenText, onNavigate }: FoldersProps) {
  const [folders, setFolders] = useState<StudyFolder[]>(getFolders);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(
    null
  );

  const [courses] = useState(getCourses);
  const [quizCards, setQuizCards] = useState<QuizFlashcard[]>(
    getQuizFlashcards
  );
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [podcastsStatus, setPodcastsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [texts] = useState<Text[]>(getTexts);

  const [isCreating, setIsCreating] = useState(false);
  const [editingFolder, setEditingFolder] = useState<StudyFolder | null>(
    null
  );
  const [formError, setFormError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);

  // URLs audio (créées une seule fois par podcast lié)
  const objectUrls = useRef<Set<string>>(new Set());
  const audioRef = useRef<HTMLAudioElement>(null);
  const lastMediaTime = useRef<number | null>(null);
  const statsQueue = useRef<Promise<void>>(Promise.resolve());
  const [currentPodcast, setCurrentPodcast] = useState<Podcast | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoopEnabled, setIsLoopEnabled] = useState(false);

  const [form, setForm] = useState<FolderFormState>({
    name: "",
    description: "",
  });
  const [draftCourseIds, setDraftCourseIds] = useState<string[]>([]);
  const [draftQuizIds, setDraftQuizIds] = useState<string[]>([]);
  const [draftPodcastIds, setDraftPodcastIds] = useState<string[]>([]);
  const [draftTextIds, setDraftTextIds] = useState<string[]>([]);

  const selectedFolder =
    folders.find((folder) => folder.id === selectedFolderId) ?? null;

  const createAudioUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    objectUrls.current.add(url);
    return url;
  };

  // Sauvegarde automatique des dossiers
  useEffect(() => {
    saveFolders(folders);
  }, [folders]);

  // Chargement des podcasts depuis IndexedDB (même source que la page Podcasts)
  useEffect(() => {
    let cancelled = false;

    const loadPodcasts = async () => {
      try {
        const stored = await getStoredPodcasts();
        if (cancelled) return;

        const loaded = stored.map((podcast) => ({
          id: podcast.id,
          title: podcast.title,
          description: podcast.description,
          duration: podcast.duration,
          imageUrl: podcast.imageUrl,
          audioUrl: createAudioUrl(podcast.audioBlob),
        }));

        setPodcasts(loaded);
        setPodcastsStatus("ready");
      } catch (error) {
        console.error("Erreur de chargement des podcasts :", error);
        if (!cancelled) setPodcastsStatus("error");
      }
    };

    void loadPodcasts();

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

  // --- Résolution des références (les éléments supprimés ailleurs
  // sont simplement signalés, jamais restaurés silencieusement) ---
  const courseById = useMemo(
    () => new Map(courses.map((course) => [course.id, course])),
    [courses]
  );
  const quizById = useMemo(
    () => new Map(quizCards.map((card) => [card.id, card])),
    [quizCards]
  );
  const podcastById = useMemo(
    () => new Map(podcasts.map((podcast) => [podcast.id, podcast])),
    [podcasts]
  );
  const textById = useMemo(
    () => new Map(texts.map((text) => [text.id, text])),
    [texts]
  );

  const resolvedFor = (folder: StudyFolder) => ({
    courses: folder.courseIds
      .map((id) => courseById.get(id))
      .filter((course) => course !== undefined),
    missingCourses: folder.courseIds.filter(
      (id) => !courseById.has(id)
    ).length,
    quizCards: folder.quizFlashcardIds
      .map((id) => quizById.get(id))
      .filter((card) => card !== undefined),
    missingQuiz: folder.quizFlashcardIds.filter(
      (id) => !quizById.has(id)
    ).length,
    folderPodcasts: folder.podcastIds
      .map((id) => podcastById.get(id))
      .filter((podcast) => podcast !== undefined),
    missingPodcasts:
      podcastsStatus === "ready"
        ? folder.podcastIds.filter((id) => !podcastById.has(id)).length
        : 0,
    folderTexts: folder.textIds
      .map((id) => textById.get(id))
      .filter((text) => text !== undefined),
    missingTexts: folder.textIds.filter((id) => !textById.has(id)).length,
  });

  // --- Mise à jour d'un dossier (avec date de modification) ---
  const updateFolder = (folderId: string, patch: Partial<StudyFolder>) => {
    setFolders((previous) =>
      previous.map((folder) =>
        folder.id === folderId
          ? { ...folder, ...patch, updatedAt: new Date().toISOString() }
          : folder
      )
    );
  };

  const toggleItem = (
    kind: FolderItemKind,
    id: string,
    isDraft: boolean
  ) => {
    const folder = isDraft ? editingFolder : selectedFolder;

    if (isDraft) {
      if (kind === "course")
        setDraftCourseIds((previous) => toggleId(previous, id));
      if (kind === "quizFlashcard")
        setDraftQuizIds((previous) => toggleId(previous, id));
      if (kind === "podcast")
        setDraftPodcastIds((previous) => toggleId(previous, id));
      if (kind === "text")
        setDraftTextIds((previous) => toggleId(previous, id));
      return;
    }

    if (!folder) return;
    const field = FIELD_FOR_KIND[kind];
    updateFolder(folder.id, { [field]: toggleId(folder[field], id) });
  };

  const isLinked = (
    kind: FolderItemKind,
    id: string,
    isDraft: boolean
  ): boolean => {
    const ids =
      kind === "course"
        ? isDraft
          ? draftCourseIds
          : (selectedFolder?.courseIds ?? [])
        : kind === "quizFlashcard"
          ? isDraft
            ? draftQuizIds
            : (selectedFolder?.quizFlashcardIds ?? [])
          : kind === "podcast"
            ? isDraft
              ? draftPodcastIds
              : (selectedFolder?.podcastIds ?? [])
            : isDraft
              ? draftTextIds
              : (selectedFolder?.textIds ?? []);

    return ids.includes(id);
  };

  const toggleStarInFolder = (cardId: string) => {
    setQuizCards((previous) =>
      previous.map((card) =>
        card.id === cardId ? { ...card, starred: !card.starred } : card
      )
    );
  };

  // --- Création / édition / suppression de dossiers ---
  const resetForm = () => {
    setForm({ name: "", description: "" });
    setDraftCourseIds([]);
    setDraftQuizIds([]);
    setDraftPodcastIds([]);
    setDraftTextIds([]);
    setFormError(null);
    setIsCreating(false);
    setEditingFolder(null);
  };

  const handleCreate = () => {
    resetForm();
    setIsCreating(true);
    requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const handleEdit = (folder: StudyFolder) => {
    setIsCreating(false);
    setEditingFolder(folder);
    setForm({ name: folder.name, description: folder.description });
    setDraftCourseIds(folder.courseIds);
    setDraftQuizIds(folder.quizFlashcardIds);
    setDraftPodcastIds(folder.podcastIds);
    setFormError(null);
    requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = form.name.trim();
    if (!name) {
      setFormError("Donne un nom à ton dossier.");
      return;
    }

    if (editingFolder) {
      updateFolder(editingFolder.id, {
        name,
        description: form.description.trim(),
        courseIds: draftCourseIds,
        quizFlashcardIds: draftQuizIds,
        podcastIds: draftPodcastIds,
        textIds: draftTextIds,
      });
    } else {
      const folder = createStudyFolder(name, form.description.trim());
      folder.courseIds = draftCourseIds;
      folder.quizFlashcardIds = draftQuizIds;
      folder.podcastIds = draftPodcastIds;
      folder.textIds = draftTextIds;
      setFolders((previous) => [...previous, folder]);
    }

    resetForm();
  };

  const handleDeleteFolder = (folder: StudyFolder) => {
    const confirmed = window.confirm(
      `Supprimer le dossier « ${folder.name} » ? Les éléments liés (listes, flashcards, podcasts) ne seront pas supprimés.`
    );
    if (!confirmed) return;

    setFolders((previous) =>
      previous.filter((item) => item.id !== folder.id)
    );
    if (selectedFolderId === folder.id) setSelectedFolderId(null);
    if (editingFolder?.id === folder.id) resetForm();
  };

  const handleRemoveMissing = (folder: StudyFolder) => {
    const confirmed = window.confirm(
      "Retirer les références vers des éléments introuvables ? Ils ont déjà été supprimés depuis leur section d'origine."
    );
    if (!confirmed) return;

    updateFolder(folder.id, {
      courseIds: folder.courseIds.filter((id) => courseById.has(id)),
      quizFlashcardIds: folder.quizFlashcardIds.filter((id) =>
        quizById.has(id)
      ),
      podcastIds:
        podcastsStatus === "ready"
          ? folder.podcastIds.filter((id) => podcastById.has(id))
          : folder.podcastIds,
    });
  };

  // --- Lecture audio (mêmes statistiques que la page Podcasts) ---
  const updateListeningStats = (
    podcastId: string,
    update: (stats: PodcastListeningStats) => PodcastListeningStats
  ) => {
    statsQueue.current = statsQueue.current
      .then(async () => {
        const allStats =
          (await get<ListeningStats>(PODCAST_STATS_KEY)) ?? {};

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

  const playPodcast = (podcast: Podcast) => {
    setCurrentPodcast(podcast);
    setIsPlaying(true);
  };

  const handleAudioPlay = () => {
    if (!currentPodcast) return;
    lastMediaTime.current = audioRef.current?.currentTime ?? null;
    setIsPlaying(true);
    const now = new Date();

    void updateListeningStats(currentPodcast.id, (stats) => ({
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

    if (previousTime === null || !currentPodcast || !isPlaying) return;

    const elapsed = currentTime - previousTime;
    if (elapsed <= 0 || elapsed > 2) return;

    const seconds = Math.round(elapsed * 10) / 10;
    const now = new Date();
    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    void updateListeningStats(currentPodcast.id, (stats) => {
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

  // --- Sélecteurs d'éléments (formulaire) ---
  const checkboxRow = (
    kind: FolderItemKind,
    id: string,
    title: string,
    subtitle: string
  ) => (
    <label
      key={id}
      className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition"
    >
      <input
        type="checkbox"
        checked={isLinked(kind, id, true)}
        onChange={() => toggleItem(kind, id, true)}
        className="mt-1 accent-violet-600"
      />
      <span className="min-w-0">
        <span className="block font-semibold break-words">{title}</span>
        <span className="block text-sm text-slate-500 break-words">{subtitle}</span>
      </span>
    </label>
  );

  const pickerSection = (
    title: string,
    emptyText: string,
    rows: React.ReactNode
  ) => (
    <fieldset className="border border-slate-100 rounded-2xl p-4 space-y-2">
      <legend className="px-2 text-sm font-bold">{title}</legend>
      {rows ?? <p className="text-sm text-slate-500">{emptyText}</p>}
    </fieldset>
  );

  const isFormOpen = isCreating || editingFolder !== null;

  // --- Rendu : liste des dossiers ---
  const renderFolderList = () => (
    <>
      <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
        <div>
          <p className="text-sm text-slate-500">Ton espace de révision</p>
          <h1 className="text-3xl font-extrabold mt-1 flex items-center gap-3">
            <Folder className="text-violet-600" size={30} />
            Dossiers
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Rassemble dans un même dossier des définitions, des flashcards et
            des podcasts. Un élément peut être dans plusieurs dossiers.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreate}
          className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
        >
          <Plus size={18} />
          Nouveau dossier
        </button>
      </div>

      {isFormOpen && (
        <section className="bg-white border border-slate-100 rounded-3xl p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">
              {editingFolder ? "Modifier le dossier" : "Créer un dossier"}
            </h2>
            <button
              type="button"
              onClick={resetForm}
              aria-label="Fermer le formulaire"
              className="p-2 rounded-lg hover:bg-slate-100 transition"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="folder-name" className="block text-sm font-semibold mb-2">
                Nom du dossier
              </label>
              <input
                ref={nameInputRef}
                id="folder-name"
                type="text"
                value={form.name}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, name: event.target.value }))
                }
                placeholder="Ex. Biologie — Semestre 1"
                required
                className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <label htmlFor="folder-description" className="block text-sm font-semibold mb-2">
                Description (optionnel)
              </label>
              <textarea
                id="folder-description"
                value={form.description}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
                placeholder="À quoi sert ce dossier ?"
                rows={2}
                className="w-full border border-slate-200 rounded-xl p-3 outline-none resize-y focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            {formError && (
              <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">
                {formError}
              </p>
            )}

            {pickerSection(
              "Listes de définitions",
              "Aucune liste de définitions pour le moment. Crée-en une dans « Mes définitions ».",
              courses.length > 0
                ? courses.map((course) =>
                    checkboxRow(
                      "course",
                      course.id,
                      course.title,
                      `${course.definitions.length} définition(s)`
                    )
                  )
                : null
            )}

            {pickerSection(
              "Flashcards libres",
              "Aucune flashcard libre pour le moment. Ajoute-en dans « Mes flashcards ».",
              quizCards.length > 0
                ? quizCards.map((card) =>
                    checkboxRow("quizFlashcard", card.id, card.front, card.back)
                  )
                : null
            )}

            {pickerSection(
              "Podcasts",
              podcastsStatus === "loading"
                ? "Chargement des podcasts…"
                : podcastsStatus === "error"
                  ? "Impossible de lire les podcasts sauvegardés."
                  : "Aucun podcast enregistré. Importes-en dans « Mes podcasts ».",
              podcasts.length > 0
                ? podcasts.map((podcast) =>
                    checkboxRow(
                      "podcast",
                      podcast.id,
                      podcast.title,
                      podcast.description
                    )
                  )
                : null
            )}

            {pickerSection(
              "Textes",
              "Aucun texte pour le moment. Crée-en dans « Mes textes ».",
              texts.length > 0
                ? texts.map((text) =>
                    checkboxRow(
                      "text",
                      text.id,
                      text.title,
                      `${text.content.length} caractère(s)`
                    )
                  )
                : null
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-3 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
              >
                <Save size={18} />
                {editingFolder ? "Enregistrer" : "Créer le dossier"}
              </button>
            </div>
          </form>
        </section>
      )}

      {folders.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center">
          <Folder size={40} className="mx-auto text-violet-400 mb-4" />
          <h2 className="text-xl font-bold">Aucun dossier pour le moment</h2>
          <p className="text-slate-500 mt-2">
            Crée un dossier pour rassembler tes définitions, flashcards et
            podcasts au même endroit.
          </p>
          {!isFormOpen && (
            <button
              type="button"
              onClick={handleCreate}
              className="mt-6 bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl font-semibold transition"
            >
              Créer mon premier dossier
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {folders.map((folder) => {
            const resolved = resolvedFor(folder);
            const missingTotal =
              resolved.missingCourses +
              resolved.missingQuiz +
              resolved.missingPodcasts;

            return (
              <article
                key={folder.id}
                className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="bg-violet-50 text-violet-700 p-3 rounded-2xl shrink-0">
                      <Folder size={22} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-bold text-lg break-words">{folder.name}</h2>
                      <p className="text-xs text-slate-400">
                        Modifié le {formatDate(folder.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(folder)}
                      aria-label="Modifier le dossier"
                      className="p-2 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFolder(folder)}
                      aria-label="Supprimer le dossier"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {folder.description && (
                  <p className="text-sm text-slate-500 mt-3 break-words">
                    {folder.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mt-4 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-50 text-violet-700">
                    <BookOpen size={14} />
                    {resolved.courses.length} liste(s)
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-50 text-violet-700">
                    <Layers size={14} />
                    {resolved.quizCards.length} flashcard(s)
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-orange-50 text-orange-700">
                    <Mic size={14} />
                    {resolved.folderPodcasts.length} podcast(s)
                  </span>
                </div>

                {missingTotal > 0 && (
                  <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-orange-600 bg-orange-50 rounded-lg px-3 py-2">
                    <TriangleAlert size={14} className="shrink-0" />
                    {missingTotal} élément(s) introuvable(s)
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedFolderId(folder.id)}
                  className="mt-5 w-full bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl font-semibold transition"
                >
                  Ouvrir le dossier
                </button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );

  // --- Rendu : détail d'un dossier ---
  const sectionHeader = (
    icon: React.ReactNode,
    title: string,
    count: number
  ) => (
    <div className="flex items-center gap-3 mb-4">
      <div className="bg-violet-50 text-violet-700 p-2.5 rounded-xl">{icon}</div>
      <h2 className="text-xl font-bold">
        {title} ({count})
      </h2>
    </div>
  );

  const unlinkButton = (
    kind: FolderItemKind,
    id: string,
    confirmLabel: string
  ) => (
    <button
      type="button"
      onClick={() => {
        const confirmed = window.confirm(
          `Retirer ${KIND_SINGULAR[kind]} de ce dossier ? ${confirmLabel}`
        );
        if (confirmed) toggleItem(kind, id, false);
      }}
      aria-label={`Retirer de ce dossier`}
      className="p-2 rounded-lg text-slate-400 hover:text-orange-600 hover:bg-orange-50 transition shrink-0"
    >
      <Unlink size={18} />
    </button>
  );

  const renderFolderDetail = (folder: StudyFolder) => {
    const resolved = resolvedFor(folder);
    const missingTotal =
      resolved.missingCourses +
      resolved.missingQuiz +
      resolved.missingPodcasts;

    return (
      <>
        <button
          type="button"
          onClick={() => setSelectedFolderId(null)}
          className="flex items-center gap-2 text-slate-500 hover:text-violet-600 mb-6 transition"
        >
          <ArrowLeft size={18} />
          Retour aux dossiers
        </button>

        <div className="flex justify-between items-start gap-4 mb-2 flex-wrap">
          <div>
            <h1 className="text-3xl font-extrabold flex items-center gap-3">
              <Folder className="text-violet-600 shrink-0" size={30} />
              <span className="break-words">{folder.name}</span>
            </h1>
            {folder.description && (
              <p className="text-slate-500 mt-2 break-words">
                {folder.description}
              </p>
            )}
            <p className="text-xs text-slate-400 mt-2">
              Créé le {formatDate(folder.createdAt)} · Modifié le{" "}
              {formatDate(folder.updatedAt)}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleEdit(folder)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition"
            >
              <Pencil size={16} />
              Modifier
            </button>
            <button
              type="button"
              onClick={() => handleDeleteFolder(folder)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-red-200 text-red-600 font-semibold hover:bg-red-50 transition"
            >
              <Trash2 size={16} />
              Supprimer
            </button>
          </div>
        </div>

        {missingTotal > 0 && (
          <div className="flex flex-wrap items-center gap-3 bg-orange-50 border border-orange-100 rounded-2xl p-4 mt-4">
            <TriangleAlert size={20} className="text-orange-600 shrink-0" />
            <p className="text-sm text-orange-700 flex-1 min-w-[200px]">
              {missingTotal} élément(s) lié(s) est introuvable : il a
              probablement été supprimé depuis sa section d&apos;origine.
            </p>
            <button
              type="button"
              onClick={() => handleRemoveMissing(folder)}
              className="px-3 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition"
            >
              Retirer les références
            </button>
          </div>
        )}

        {podcastsStatus === "error" && (
          <div className="flex items-center gap-3 bg-orange-50 border border-orange-100 rounded-2xl p-4 mt-4">
            <TriangleAlert size={20} className="text-orange-600 shrink-0" />
            <p className="text-sm text-orange-700">
              Impossible de charger les podcasts sauvegardés.
            </p>
          </div>
        )}

        <section className="mt-8">
          {sectionHeader(
            <BookOpen size={20} />,
            "Listes de définitions",
            resolved.courses.length
          )}

          {resolved.courses.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center">
              <p className="text-slate-500">Aucune liste liée à ce dossier.</p>
              <button
                type="button"
                onClick={() => onNavigate("courses")}
                className="mt-4 text-violet-700 font-semibold"
              >
                Voir « Mes définitions »
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {resolved.courses.map((course) => (
                <article
                  key={course.id}
                  className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-violet-50 text-violet-700 p-3 rounded-2xl shrink-0">
                        <BookOpen size={22} />
                      </div>
                      <h3 className="font-bold break-words">{course.title}</h3>
                    </div>
                    {unlinkButton(
                      "course",
                      course.id,
                      "La liste restera dans « Mes définitions »."
                    )}
                  </div>

                  <p className="text-sm text-slate-500 mt-3">
                    {course.definitions.length} définition(s)
                  </p>

                  <button
                    type="button"
                    onClick={() => onOpenCourse(course.id)}
                    className="mt-4 w-full bg-violet-600 hover:bg-violet-700 text-white px-4 py-2.5 rounded-xl font-semibold transition"
                  >
                    Ouvrir la liste
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8">
          {sectionHeader(
            <Layers size={20} />,
            "Flashcards libres",
            resolved.quizCards.length
          )}

          {resolved.quizCards.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center">
              <p className="text-slate-500">Aucune flashcard liée à ce dossier.</p>
              <button
                type="button"
                onClick={() => onNavigate("my-flashcards")}
                className="mt-4 text-violet-700 font-semibold"
              >
                Voir « Mes flashcards »
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
                {resolved.quizCards.map((card) => (
                  <article
                    key={card.id}
                    className="bg-white border border-slate-100 rounded-3xl p-5 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid grid-cols-1 gap-1 min-w-0 flex-1">
                        <p className="font-semibold break-words">{card.front}</p>
                        <p className="text-sm text-slate-500 break-words">
                          {card.back}
                        </p>
                      </div>
                      {unlinkButton(
                        "quizFlashcard",
                        card.id,
                        "La carte restera dans « Mes flashcards »."
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <QuizFlashcardPlayer
                key={folder.id}
                cards={resolved.quizCards}
                onToggleStar={toggleStarInFolder}
              />
            </>
          )}
        </section>

        <section className="mt-8">
          {sectionHeader(
            <Mic size={20} />,
            "Podcasts",
            resolved.folderPodcasts.length
          )}

          {podcastsStatus === "loading" ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center">
              <p className="text-slate-500">Chargement des podcasts…</p>
            </div>
          ) : resolved.folderPodcasts.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center">
              <p className="text-slate-500">Aucun podcast lié à ce dossier.</p>
              <button
                type="button"
                onClick={() => onNavigate("podcast")}
                className="mt-4 text-violet-700 font-semibold"
              >
                Voir « Mes podcasts »
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {resolved.folderPodcasts.map((podcast) => (
                <article
                  key={podcast.id}
                  className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-4 min-w-0">
                      {podcast.imageUrl ? (
                        <img
                          src={podcast.imageUrl}
                          alt={podcast.title}
                          className="w-16 h-16 object-cover rounded-xl shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-violet-100 rounded-xl flex items-center justify-center shrink-0">
                          <Mic size={22} className="text-violet-600" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold break-words">{podcast.title}</h3>
                        <p className="text-sm text-slate-500">{podcast.duration}</p>
                      </div>
                    </div>

                    {unlinkButton(
                      "podcast",
                      podcast.id,
                      "Le podcast restera dans « Mes podcasts »."
                    )}
                  </div>

                  <p className="text-sm text-slate-500 mt-3 break-words">
                    {podcast.description}
                  </p>

                  <button
                    type="button"
                    onClick={() => playPodcast(podcast)}
                    className="mt-4 w-full bg-violet-600 hover:bg-violet-700 text-white px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 font-semibold transition"
                  >
                    <PlayCircle size={18} />
                    Écouter
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8">
          {sectionHeader(
            <FileText size={20} />,
            "Textes",
            resolved.folderTexts.length
          )}

          {resolved.folderTexts.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center">
              <p className="text-slate-500">Aucun texte lié à ce dossier.</p>
              <button
                type="button"
                onClick={() => onNavigate("texts")}
                className="mt-4 text-violet-700 font-semibold"
              >
                Voir « Mes textes »
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {resolved.folderTexts.map((text) => (
                <article
                  key={text.id}
                  className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-16 bg-violet-100 rounded-xl flex items-center justify-center shrink-0">
                        <FileText size={22} className="text-violet-600" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold break-words">{text.title}</h3>
                        <p className="text-sm text-slate-500">
                          {text.content.length} caractère(s)
                        </p>
                      </div>
                    </div>

                    {unlinkButton(
                      "text",
                      text.id,
                      "Le texte restera dans « Mes textes »."
                    )}
                  </div>

                  <p className="text-sm text-slate-500 mt-3 break-words">
                    {text.content.slice(0, 100)}{text.content.length > 100 ? "..." : ""}
                  </p>

                  <button
                    type="button"
                    onClick={() => onOpenText(text.id)}
                    className="mt-4 w-full bg-violet-600 hover:bg-violet-700 text-white px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 font-semibold transition"
                  >
                    Apprendre
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center gap-3 bg-violet-50 rounded-2xl p-4 mt-8">
          <Link2 size={18} className="text-violet-600 shrink-0" />
          <p className="text-sm text-slate-600 flex-1 min-w-[220px]">
            Ces éléments restent disponibles dans leurs sections d&apos;origine.
            Retirer un élément d&apos;ici ne le supprime pas.
          </p>
          <button
            type="button"
            onClick={() => handleEdit(folder)}
            className="px-4 py-2.5 rounded-xl bg-white border border-violet-200 text-violet-700 font-semibold hover:bg-violet-100 transition"
          >
            Gérer les éléments liés
          </button>
        </div>
      </>
    );
  };

  // --- Rendu final : liste ou détail + lecteur audio intégré ---
  const detailToRender = selectedFolder ?? null;

  return (
    <div className="max-w-7xl mx-auto">
      {detailToRender ? renderFolderDetail(detailToRender) : renderFolderList()}

      {currentPodcast && (
        <div className="fixed bottom-6 right-6 bg-white p-4 rounded-2xl shadow-lg border border-slate-100 max-w-sm w-full z-40">
          <div className="flex items-center gap-3">
            {currentPodcast.imageUrl ? (
              <img
                src={currentPodcast.imageUrl}
                alt={currentPodcast.title}
                className="w-12 h-12 object-cover rounded-lg shrink-0"
              />
            ) : (
              <div className="w-12 h-12 bg-violet-100 rounded-lg flex items-center justify-center shrink-0">
                <Mic size={16} className="text-violet-600" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {currentPodcast.title}
              </p>
              <p className="text-xs text-slate-500">
                {currentPodcast.duration}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsPlaying((previous) => !previous)}
              aria-label={isPlaying ? "Mettre en pause" : "Lire"}
              className="text-violet-600 hover:text-violet-800 shrink-0"
            >
              {isPlaying ? (
                <PauseCircle size={24} />
              ) : (
                <PlayCircle size={24} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsLoopEnabled((previous) => !previous)}
              aria-label={
                isLoopEnabled ? "Désactiver la boucle" : "Activer la boucle"
              }
              className={`text-violet-600 hover:text-violet-800 shrink-0 ${
                isLoopEnabled ? "bg-violet-100 rounded-full p-1" : ""
              }`}
            >
              <Repeat size={24} />
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentPodcast(null);
                setIsPlaying(false);
              }}
              aria-label="Fermer le lecteur"
              className="text-slate-400 hover:text-slate-600 shrink-0"
            >
              <X size={20} />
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
    </div>
  );
}

export default Folders;
