
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Layers,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
} from "lucide-react";

import type { QuizFlashcard } from "../types";
import QuizFlashcardPlayer from "../components/QuizFlashcardPlayer";
import {
  createQuizFlashcard,
  getQuizFlashcards,
  parseFlashcardLines,
  saveQuizFlashcards,
  serializeQuizFlashcards,
} from "../utils/quizFlashcards";

// Page autonome "Mes flashcards" (type Quizlet) : cartes recto/verso
// indépendantes des définitions des cours. Ajout au format "recto:verso".
function QuizFlashcards() {
  const [cards, setCards] = useState<QuizFlashcard[]>(getQuizFlashcards);

  const [frontInput, setFrontInput] = useState("");
  const [backInput, setBackInput] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const frontInputRef = useRef<HTMLInputElement>(null);
  const studyRef = useRef<HTMLDivElement>(null);

  // Sauvegarde automatique (stockage séparé des cours)
  useEffect(() => {
    saveQuizFlashcards(cards);
  }, [cards]);

  useEffect(() => {
    if (!copyFeedback) return;
    const timer = setTimeout(() => setCopyFeedback(null), 2500);
    return () => clearTimeout(timer);
  }, [copyFeedback]);

  // --- Ajout unitaire : recto + verso ---
  const handleAddCard = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const front = frontInput.trim();
    const back = backInput.trim();

    if (!front || !back) {
      setAddError("Renseigne le recto et le verso de la carte.");
      return;
    }

    const card = createQuizFlashcard(front, back);
    setCards((previous) => [...previous, card]);
    setFrontInput("");
    setBackInput("");
    setAddError(null);
    frontInputRef.current?.focus();
  };

  // --- Import en masse : une ligne par carte au format "recto:verso" ---
  const handleImportBulk = () => {
    const parsed = parseFlashcardLines(bulkText);

    if (parsed.cards.length === 0) {
      setImportNotice(
        parsed.errors.length > 0
          ? "Aucune carte valide : vérifie le format \"recto:verso\" de tes lignes."
          : "Colle d'abord tes cartes au format \"recto:verso\", une par ligne."
      );
      return;
    }

    const newCards = parsed.cards.map((card) =>
      createQuizFlashcard(card.front, card.back)
    );

    setCards((previous) => [...previous, ...newCards]);

    const skipped = parsed.errors.length;
    setImportNotice(
      skipped > 0
        ? `${newCards.length} carte(s) ajoutée(s), ${skipped} ligne(s) ignorée(s) (format "recto:verso" incorrect).`
        : `${newCards.length} carte(s) ajoutée(s) avec succès.`
    );
    setBulkText(parsed.invalidLines.join("\n"));
    studyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setBulkText((previous) => (previous ? `${previous}\n${text}` : text));
      }
    } catch {
      setImportNotice("Impossible de lire le presse-papiers : colle le texte avec Ctrl+V.");
    }
  };

  // --- Édition / suppression / favori ---
  const startEditing = (card: QuizFlashcard) => {
    setEditingId(card.id);
    setEditFront(card.front);
    setEditBack(card.back);
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError(null);
  };

  const handleSaveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!editFront.trim() || !editBack.trim()) {
      setEditError("Le recto et le verso ne peuvent pas être vides.");
      return;
    }

    setCards((previous) =>
      previous.map((card) =>
        card.id === editingId
          ? { ...card, front: editFront.trim(), back: editBack.trim() }
          : card
      )
    );
    setEditingId(null);
    setEditError(null);
  };

  const handleDelete = (card: QuizFlashcard) => {
    const confirmed = window.confirm(
      `Supprimer la carte « ${card.front} » ?`
    );
    if (!confirmed) return;

    setCards((previous) => previous.filter((item) => item.id !== card.id));
    if (editingId === card.id) cancelEditing();
  };

  const toggleStar = (cardId: string) => {
    setCards((previous) =>
      previous.map((card) =>
        card.id === cardId ? { ...card, starred: !card.starred } : card
      )
    );
  };

  // --- Copie / export au format "recto:verso" ---
  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(serializeQuizFlashcards(cards));
      setCopyFeedback("Toutes les cartes ont été copiées (format recto:verso).");
    } catch {
      setCopyFeedback("Copie impossible : autorise l'accès au presse-papiers, puis réessaie.");
    }
  };

  const handleExportFile = () => {
    const blob = new Blob([serializeQuizFlashcards(cards)], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "costasis-flashcards.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const parsedPreview = parseFlashcardLines(bulkText);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-sm text-slate-500">Ton espace de révision</p>
          <h1 className="text-3xl font-extrabold mt-1">Mes flashcards</h1>
          <p className="text-sm text-slate-500 mt-2">
            Des cartes libres type Quizlet : ajoute-les au format recto:verso.
          </p>
        </div>
        <div className="bg-violet-50 text-violet-700 p-4 rounded-2xl">
          <Layers size={26} />
        </div>
      </div>

      {/* Zone d'étude */}
      <div ref={studyRef} className="scroll-mt-6">
        {cards.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center">
            <Layers size={40} className="mx-auto text-violet-400 mb-4" />
            <h2 className="text-xl font-bold">Aucune flashcard pour le moment</h2>
            <p className="text-slate-500 mt-2">
              Ajoute ta première carte ci-dessous, au format recto:verso.
            </p>
          </div>
        ) : (
          <QuizFlashcardPlayer cards={cards} onToggleStar={toggleStar} />
        )}

      </div>

      {/* Ajouter des cartes */}
      <section className="bg-white border border-slate-100 rounded-3xl p-6 mt-8">
        <div className="flex items-center gap-3 mb-6">
          <Plus className="text-violet-600" size={22} />
          <h2 className="text-xl font-bold">Ajouter des flashcards</h2>
        </div>

        <form onSubmit={handleAddCard} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="quiz-front"
                className="block text-sm font-semibold mb-2"
              >
                Recto
              </label>
              <input
                ref={frontInputRef}
                id="quiz-front"
                type="text"
                value={frontInput}
                onChange={(event) => setFrontInput(event.target.value)}
                placeholder="Ex. Quelle est la capitale de la France ?"
                className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <label
                htmlFor="quiz-back"
                className="block text-sm font-semibold mb-2"
              >
                Verso
              </label>
              <input
                id="quiz-back"
                type="text"
                value={backInput}
                onChange={(event) => setBackInput(event.target.value)}
                placeholder="Ex. Paris"
                className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>
          </div>

          {addError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">
              {addError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
            >
              <Plus size={18} />
              Ajouter la carte
            </button>
          </div>
        </form>

        <div className="border-t border-slate-100 mt-6 pt-6">
          <div className="flex justify-between items-center mb-2 gap-3 flex-wrap">
            <label
              htmlFor="quiz-bulk"
              className="block text-sm font-semibold"
            >
              Ou ajoute plusieurs cartes d&apos;un coup
            </label>

            <button
              type="button"
              onClick={handlePasteFromClipboard}
              className="px-3 py-2 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 text-sm font-semibold transition"
            >
              <span className="flex items-center gap-2">
                <ClipboardPaste size={16} />
                Coller depuis le presse-papiers
              </span>
            </button>
          </div>

          <p className="text-sm text-slate-500 mb-3">
            Colle tes cartes au format « recto:verso », une par ligne. Le
            premier « : » sépare le recto du verso.
          </p>

          <textarea
            id="quiz-bulk"
            value={bulkText}
            onChange={(event) => setBulkText(event.target.value)}
            placeholder={`Quelle est la capitale de la France ? : Paris
Mitochondrie : Organite qui produit l'énergie de la cellule.
2 + 2 : 4`}
            rows={6}
            className="w-full border border-slate-200 rounded-xl p-4 outline-none resize-y focus:border-violet-500 focus:ring-2 focus:ring-violet-100 font-mono text-sm"
          />

          <div className="flex justify-between items-center mt-3 flex-wrap gap-2">
            <p className="text-sm text-slate-500">
              {parsedPreview.cards.length} carte(s) détectée(s)
              {parsedPreview.errors.length > 0 &&
                `, ${parsedPreview.errors.length} ligne(s) invalide(s)`}
            </p>

            {parsedPreview.errors.length === 0 &&
              parsedPreview.cards.length > 0 && (
                <span className="text-sm text-green-600 font-semibold">
                  Format valide
                </span>
              )}
          </div>

          {parsedPreview.errors.length > 0 && (
            <div className="mt-3 p-4 bg-red-50 rounded-xl">
              <p className="text-sm font-semibold text-red-700 mb-2">
                Certaines lignes sont incorrectes :
              </p>
              {parsedPreview.errors.slice(0, 5).map((error) => (
                <p key={error} className="text-sm text-red-600">
                  {error}
                </p>
              ))}
              {parsedPreview.errors.length > 5 && (
                <p className="text-sm text-red-600">
                  … et {parsedPreview.errors.length - 5} autre(s) ligne(s).
                </p>
              )}
            </div>
          )}

          {importNotice && (
            <p className="mt-3 text-sm text-slate-600 bg-slate-50 rounded-xl p-3">
              {importNotice}
            </p>
          )}

          <div className="flex justify-end mt-4">
            <button
              type="button"
              onClick={handleImportBulk}
              disabled={parsedPreview.cards.length === 0}
              className="bg-violet-600 hover:bg-violet-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
            >
              <Plus size={18} />
              Ajouter les cartes
            </button>
          </div>
        </div>
      </section>

      {/* Liste des cartes */}
      {cards.length > 0 && (
        <section className="bg-white border border-slate-100 rounded-3xl p-6 mt-8">
          <div className="flex justify-between items-center mb-5 gap-3 flex-wrap">
            <h2 className="text-xl font-bold">
              Toutes mes cartes ({cards.length})
            </h2>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 text-sm font-semibold transition"
              >
                {copyFeedback ? <Check size={16} /> : <Copy size={16} />}
                Copier (recto:verso)
              </button>

              <button
                type="button"
                onClick={handleExportFile}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 text-sm font-semibold transition"
              >
                <Download size={16} />
                Exporter en .txt
              </button>
            </div>
          </div>

          {copyFeedback && (
            <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3 mb-4">
              {copyFeedback}
            </p>
          )}

          <div className="space-y-3">
            {cards.map((card) => (
              <div
                key={card.id}
                className="flex items-start gap-3 border border-slate-100 rounded-2xl p-4"
              >
                <button
                  type="button"
                  onClick={() => toggleStar(card.id)}
                  aria-label={
                    card.starred
                      ? "Retirer des favoris"
                      : "Ajouter aux favoris"
                  }
                  aria-pressed={card.starred ?? false}
                  className="mt-0.5 p-1 rounded-lg hover:bg-slate-50 transition shrink-0"
                >
                  <Star
                    size={18}
                    className={
                      card.starred
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-300"
                    }
                  />
                </button>

                {editingId === card.id ? (
                  <form
                    onSubmit={handleSaveEdit}
                    className="flex-1 min-w-0 space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={editFront}
                        onChange={(event) => setEditFront(event.target.value)}
                        aria-label="Recto"
                        className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                      />
                      <input
                        type="text"
                        value={editBack}
                        onChange={(event) => setEditBack(event.target.value)}
                        aria-label="Verso"
                        className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                      />
                    </div>

                    {editError && (
                      <p className="text-sm text-red-600">{editError}</p>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition"
                      >
                        <Save size={16} />
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="px-3 py-2 rounded-lg bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 text-sm font-semibold transition"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        studyRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }}
                      className="flex-1 min-w-0 text-left grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl"
                      aria-label={`Voir la carte ${card.front}`}
                    >
                      <span className="font-semibold break-words">
                        {card.front}
                      </span>
                      <span className="text-slate-500 break-words">
                        {card.back}
                      </span>
                    </button>

                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditing(card)}
                        aria-label="Modifier la carte"
                        className="p-2 rounded-lg text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition"
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(card)}
                        aria-label="Supprimer la carte"
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default QuizFlashcards;
