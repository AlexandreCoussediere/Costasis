
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Eye,
  RotateCcw,
  Shuffle,
  Star,
} from "lucide-react";

import type { QuizFlashcard } from "../types";

interface QuizFlashcardPlayerProps {
  cards: QuizFlashcard[];
  /** Si fourni, étoiler / dételer une carte est persisté via ce callback. */
  onToggleStar?: (cardId: string) => void;
}

/**
 * Lecteur recto/verso (type Quizlet) réutilisé par la page
 * "Mes flashcards" et par l'étude au sein d'un dossier.
 */
function QuizFlashcardPlayer({ cards, onToggleStar }: QuizFlashcardPlayerProps) {
  const [orderIds, setOrderIds] = useState<string[] | null>(null);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSwapped, setIsSwapped] = useState(false);
  const [starOverrides, setStarOverrides] = useState<Record<string, boolean>>(
    {}
  );

  const effectiveCards = useMemo(
    () =>
      cards.map((card) =>
        card.id in starOverrides
          ? { ...card, starred: starOverrides[card.id] }
          : card
      ),
    [cards, starOverrides]
  );

  const orderedCards = useMemo(() => {
    if (!orderIds) return effectiveCards;

    const byId = new Map(effectiveCards.map((card) => [card.id, card]));
    const ordered = orderIds
      .map((id) => byId.get(id))
      .filter((card): card is QuizFlashcard => Boolean(card));
    const missing = effectiveCards.filter(
      (card) => !orderIds.includes(card.id)
    );

    return [...ordered, ...missing];
  }, [effectiveCards, orderIds]);

  const studyCards = useMemo(
    () =>
      onlyStarred
        ? orderedCards.filter((card) => card.starred)
        : orderedCards,
    [orderedCards, onlyStarred]
  );

  const totalCards = studyCards.length;
  const currentCard = studyCards[currentIndex];
  const starredCount = effectiveCards.filter((card) => card.starred).length;

  // Garder l'index valide si des cartes sont retirées / filtrées
  useEffect(() => {
    if (totalCards > 0 && currentIndex > totalCards - 1) {
      setCurrentIndex(totalCards - 1);
      setIsFlipped(false);
      setIsSwapped(false);
    }
  }, [currentIndex, totalCards]);

  const goToCard = (index: number) => {
    if (totalCards === 0) return;
    setCurrentIndex(Math.min(Math.max(index, 0), totalCards - 1));
    setIsFlipped(false);
    setIsSwapped(false);
  };

  // Clavier : Espace = retourner, ← / → = naviguer (hors champs de saisie)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName ?? "";

      if (
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (event.code === "Space" && tagName === "BUTTON") return;

      if (event.code === "Space") {
        event.preventDefault();
        setIsFlipped((previous) => !previous);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goToCard(currentIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToCard(currentIndex - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, totalCards]);

  const toggleStar = (cardId: string) => {
    if (onToggleStar) {
      onToggleStar(cardId);
      return;
    }

    const card = effectiveCards.find((item) => item.id === cardId);
    if (!card) return;
    setStarOverrides((previous) => ({ ...previous, [cardId]: !card.starred }));
  };

  const handleShuffle = () => {
    const shuffled = [...studyCards];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setOrderIds(shuffled.map((card) => card.id));
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsSwapped(false);
  };

  const handleResetOrder = () => {
    setOrderIds(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsSwapped(false);
  };

  const handleToggleStarredOnly = () => {
    setOnlyStarred((previous) => !previous);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const displayFront = currentCard
    ? isSwapped
      ? currentCard.back
      : currentCard.front
    : "";
  const displayBack = currentCard
    ? isSwapped
      ? currentCard.front
      : currentCard.back
    : "";
  const progressPercent =
    totalCards > 0 ? ((currentIndex + 1) / totalCards) * 100 : 0;

  if (cards.length === 0) {
    return (
      <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center">
        <p className="text-slate-500">
          Aucune flashcard à afficher pour le moment.
        </p>
      </div>
    );
  }

  if (totalCards === 0) {
    return (
      <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center">
        <Star size={40} className="mx-auto text-amber-400 mb-4" />
        <h2 className="text-xl font-bold">Aucune carte en favori</h2>
        <p className="text-slate-500 mt-2">
          Étoile des cartes pour les retrouver ici.
        </p>
        <button
          type="button"
          onClick={handleToggleStarredOnly}
          className="mt-6 bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl font-semibold transition"
        >
          Voir toutes les cartes
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-sm text-slate-500 font-medium">
          Carte {currentIndex + 1} / {totalCards}
          {onlyStarred ? " (favoris uniquement)" : ""}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleShuffle}
            disabled={totalCards < 2}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 disabled:opacity-50 text-sm font-semibold transition"
          >
            <Shuffle size={16} />
            Mélanger
          </button>

          {orderIds !== null && (
            <button
              type="button"
              onClick={handleResetOrder}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 text-sm font-semibold transition"
            >
              <RotateCcw size={16} />
              Ordre initial
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsSwapped((previous) => !previous);
              setIsFlipped(false);
            }}
            aria-pressed={isSwapped}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-semibold transition ${
              isSwapped
                ? "bg-violet-600 text-white border-violet-600"
                : "bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100"
            }`}
          >
            <ArrowLeftRight size={16} />
            Inverser recto/verso
          </button>

          <button
            type="button"
            onClick={handleToggleStarredOnly}
            aria-pressed={onlyStarred}
            disabled={starredCount === 0 && !onlyStarred}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-semibold transition ${
              onlyStarred
                ? "bg-amber-400 text-white border-amber-400"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            } disabled:opacity-50`}
          >
            <Star size={16} />
            Favoris ({starredCount})
          </button>
        </div>
      </div>

      <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-violet-600 rounded-full transition-all"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* La carte (cliquable pour la retourner) */}
      <button
        type="button"
        onClick={() => setIsFlipped((previous) => !previous)}
        aria-label={
          isFlipped
            ? "Voir le recto de la carte"
            : "Voir le verso de la carte"
        }
        className="flashcard-scene w-full block text-left cursor-pointer"
      >
        <div
          className={`flashcard-inner min-h-[320px] ${
            isFlipped ? "is-flipped" : ""
          }`}
        >
          <div className="flashcard-face bg-white border border-slate-100 rounded-3xl p-10 flex flex-col items-center justify-center text-center shadow-sm relative">
            <span className="absolute top-6 text-xs uppercase tracking-wider font-bold text-slate-400">
              Recto
            </span>

            {currentCard && (
              <span
                role="button"
                tabIndex={-1}
                aria-label={
                  currentCard.starred
                    ? "Retirer des favoris"
                    : "Ajouter aux favoris"
                }
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  toggleStar(currentCard.id);
                }}
                className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-50 transition cursor-pointer"
              >
                <Star
                  size={20}
                  className={
                    currentCard.starred
                      ? "text-amber-400 fill-amber-400"
                      : "text-slate-300"
                  }
                />
              </span>
            )}

            <div className="max-w-2xl">
              <p className="text-2xl md:text-3xl font-bold leading-relaxed whitespace-pre-wrap break-words">
                {displayFront}
              </p>
            </div>

            <span className="absolute bottom-6 flex items-center gap-2 text-sm text-slate-400">
              <Eye size={16} />
              Clique pour révéler le verso
            </span>
          </div>

          <div className="flashcard-face flashcard-face-back bg-violet-600 rounded-3xl p-10 flex flex-col items-center justify-center text-center shadow-sm relative">
            <span className="absolute top-6 text-xs uppercase tracking-wider font-bold text-violet-200">
              Verso
            </span>

            <div className="max-w-2xl">
              <p className="text-2xl md:text-3xl font-bold leading-relaxed text-white whitespace-pre-wrap break-words">
                {displayBack}
              </p>
            </div>

            <span className="absolute bottom-6 flex items-center gap-2 text-sm text-violet-200">
              <Eye size={16} />
              Clique pour revoir le recto
            </span>
          </div>
        </div>
      </button>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8">
        <button
          type="button"
          onClick={() => goToCard(currentIndex - 1)}
          disabled={currentIndex === 0}
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-200 font-semibold disabled:opacity-30 transition"
        >
          <ArrowLeft size={18} />
          Précédente
        </button>

        <span className="text-sm text-slate-500 font-medium">
          {currentIndex + 1} / {totalCards}
        </span>

        <button
          type="button"
          onClick={() => goToCard(currentIndex + 1)}
          disabled={currentIndex === totalCards - 1}
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-200 font-semibold disabled:opacity-30 transition"
        >
          Suivante
          <ArrowRight size={18} />
        </button>
      </div>

      <p className="text-center text-xs text-slate-400 mt-4">
        Astuce clavier : Espace pour retourner la carte, flèches ← et →
        pour naviguer.
      </p>
    </>
  );
}

export default QuizFlashcardPlayer;
