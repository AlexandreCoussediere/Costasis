import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Plus,
  X,
  Save,
  Copy,
  Trash2,
  Pencil,
  FileText,
} from "lucide-react";

import type { Text } from "../types";

import {
  getTexts,
  saveTexts,
  createText,
  duplicateText,
} from "../utils/texts";

import { getStudyTime, archiveTextStats } from "../utils/storage";

interface TextsProps {
  onOpenText: (textId: string) => void;
}

function Texts({ onOpenText }: TextsProps) {
  const [texts, setTexts] = useState<Text[]>(getTexts);

  const [isCreating, setIsCreating] = useState(false);
  const [editingText, setEditingText] = useState<Text | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);

  useEffect(() => {
    saveTexts(texts);
  }, [texts]);

  const resetForm = () => {
    setIsCreating(false);
    setEditingText(null);
    setTitle("");
    setContent("");
    setFolderId(null);
  };

  const handleCreate = () => {
    resetForm();
    setIsCreating(true);
  };

  const handleEdit = (text: Text) => {
    setIsCreating(false);
    setEditingText(text);
    setTitle(text.title);
    setContent(text.content);
    setFolderId(text.folderId);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    if (editingText) {
      const updatedText: Text = {
        ...editingText,
        title: trimmedTitle,
        content,
        folderId,
        updatedAt: new Date().toISOString(),
      };

      setTexts((previous) =>
        previous.map((t) =>
          t.id === editingText.id ? updatedText : t
        )
      );
    } else {
      const newText: Text = createText(trimmedTitle, content, folderId);

      setTexts((previous) => [...previous, newText]);
    }

    resetForm();
  };

  const handleDelete = (textId: string) => {
    const confirmed = window.confirm(
      "Veux-tu vraiment supprimer ce texte ?"
    );

    if (!confirmed) return;

    const text = texts.find((item) => item.id === textId);

    if (text) {
      const studyTime = getStudyTime();
      const totalSeconds = studyTime.days
        .filter((day) => day.courseId === textId)
        .reduce((sum, day) => sum + day.maskingSeconds, 0);

      const progress = text.maskingProgress;
      const sessions = progress?.sessions ?? [];
      const scores = sessions.map((session) => session.score);
      const bestScores = progress?.bestScores
        ? Object.values(progress.bestScores).filter(
            (score): score is number => score !== null
          )
        : [];

      const latestSession = [...sessions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      )[0];

      archiveTextStats(text.id, text.title, {
        totalSeconds,
        maskingSessions: sessions.length,
        maskingBestScore:
          bestScores.length > 0
            ? Math.max(...bestScores)
            : scores.length > 0
              ? Math.max(...scores)
              : null,
        maskingLastScore: latestSession?.score ?? null,
        maskingAverageScore:
          scores.length > 0
            ? scores.reduce((sum, score) => sum + score, 0) / scores.length
            : null,
        maskingSessionsHistory: sessions.map((session) => ({
          id: session.id,
          level: session.level,
          mode: session.mode,
          date: session.date,
          maskPercentage: session.maskPercentage,
          successfulPassages: session.successfulPassages,
          totalPassages: session.totalPassages,
          score: session.score,
        })),
      });
    }

    setTexts((previous) => previous.filter((t) => t.id !== textId));
  };

  const handleDuplicate = (text: Text) => {
    const duplicated = duplicateText(text);
    setTexts((previous) => [...previous, duplicated]);
  };

  const isFormOpen = isCreating || editingText !== null;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8 gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Textes à apprendre
          </p>
          <h1 className="text-3xl font-extrabold mt-1">
            Mes textes
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Crée, modifie et apprends des textes grâce à la Masking Method.
          </p>
        </div>

        {!isFormOpen && (
          <button
            onClick={handleCreate}
            className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
          >
            <Plus size={18} />
            Nouveau texte
          </button>
        )}
      </div>

      {isFormOpen && (
        <section className="bg-white border border-slate-100 rounded-3xl p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">
              {editingText ? "Modifier le texte" : "Créer un texte"}
            </h2>
            <button
              onClick={resetForm}
              aria-label="Fermer le formulaire"
              className="p-2 rounded-lg hover:bg-slate-100 transition"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-2">
                Titre du texte
              </label>
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ex. Le cycle de l'eau"
                required
                className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Dossier (optionnel)
              </label>
              <input
                type="text"
                value={folderId ?? ""}
                onChange={(event) =>
                  setFolderId(event.target.value || null)
                }
                placeholder="ID du dossier"
                className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
              <p className="text-xs text-slate-400 mt-1">
                L`&apos;`identifiant du dossier auquel ce texte appartient.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Contenu du texte
              </label>
              <p className="text-sm text-slate-500 mb-3">
                Écrivez ou collez le contenu du texte à apprendre.
              </p>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Contenu du texte…"
                rows={12}
                required
                className="w-full border border-slate-200 rounded-xl p-4 outline-none resize-y focus:border-violet-500 focus:ring-2 focus:ring-violet-100 font-mono text-sm"
              />
              <div className="flex justify-between items-center mt-3">
                <p className="text-sm text-slate-500">
                  {content.length} caractère(s)
                </p>
              </div>
            </div>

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
                disabled={!title.trim()}
                className="bg-violet-600 hover:bg-violet-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
              >
                <Save size={18} />
                {editingText ? "Enregistrer" : "Créer le texte"}
              </button>
            </div>
          </form>
        </section>
      )}

      {texts.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center">
          <FileText size={40} className="mx-auto text-violet-400 mb-4" />
          <h2 className="text-xl font-bold">
            Aucun texte pour le moment
          </h2>
          <p className="text-slate-500 mt-2">
            Crée ton premier texte pour commencer à l`&apos;`apprendre.
          </p>
          {!isFormOpen && (
            <button
              onClick={handleCreate}
              className="mt-6 bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl font-semibold transition"
            >
              Créer mon premier texte
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {texts.map((text) => (
            <article
              key={text.id}
              className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-lg transition"
            >
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                  <FileText size={24} />
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleEdit(text)}
                    aria-label={`Modifier le texte ${text.title}`}
                    title="Modifier le texte"
                    className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition"
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    onClick={() => handleDuplicate(text)}
                    aria-label={`Dupliquer le texte ${text.title}`}
                    title="Dupliquer le texte"
                    className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                  >
                    <Copy size={18} />
                  </button>

                  <button
                    onClick={() => handleDelete(text.id)}
                    aria-label={`Supprimer le texte ${text.title}`}
                    title="Supprimer le texte"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <h3 className="text-xl font-bold mt-5 break-words">
                {text.title}
              </h3>

              <p className="text-sm text-slate-500 mt-2">
                {text.content.length} caractère(s) ·
                {text.content.split(/\s+/).length} mot(s)
              </p>

              {text.folderId && (
                <p className="text-xs text-slate-400 mt-1">
                  Dossier : {text.folderId}
                </p>
              )}

              <button
                onClick={() => onOpenText(text.id)}
                className="mt-6 w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl transition"
              >
                Apprendre le texte
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Texts;

