
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Check,
  X,
  Layers,
  Eye,
} from "lucide-react";

import type { Course, FlashcardProgress } from "../types";
import { getCourses, saveCourses } from "../utils/storage";
import {startStudyTracking, stopStudyTracking,} from "../utils/studyTracking";

interface FlashcardsProps {
  course: Course;
  definitions: Course["definitions"];
  onBack: () => void;
}

type StudyMode = "all" | "review";

function Flashcards({ course, definitions, onBack }: FlashcardsProps) {
  const [progressData, setProgressData] = useState<FlashcardProgress[]>(
    () => {
      const savedCourse = getCourses().find((item) => item.id === course.id);
      return savedCourse?.flashcardProgress ?? course.flashcardProgress ?? [];
    }
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [studyMode, setStudyMode] = useState<StudyMode>("all");
  const [sessionAnswered, setSessionAnswered] = useState<string[]>([]);

  const reviewDefinitions = definitions.filter((definition) =>
    progressData.some(
      (item) =>
        item.definitionId === definition.id &&
        item.status === "review"
    )
  );

  const activeDefinitions =
    studyMode === "review" ? reviewDefinitions : definitions;

  const currentCard = activeDefinitions[currentIndex];

  const totalCards = activeDefinitions.length;
  const completedCards = sessionAnswered.length;

  const knownCards = progressData.filter(
    (item) =>
      definitions.some((definition) => definition.id === item.definitionId) &&
      item.status === "known"
  ).length;

  const cardsToReview = reviewDefinitions.length;

  const progress =
    totalCards > 0 ? (completedCards / totalCards) * 100 : 0;
  // Gestion automatique du temps de révision
  useEffect(() => {
    const shouldTrack =
      definitions.length > 0 &&
      totalCards > 0 &&
      completedCards < totalCards;
  
    if (shouldTrack) {
      startStudyTracking(course.id, "flashcards");
    } else {
      stopStudyTracking();
    }
  
    return () => {
      stopStudyTracking();
    };
  }, [
    course.id,
    definitions.length,
    totalCards,
    completedCards,
  ]);

  const persistProgress = (updatedProgress: FlashcardProgress[]) => {
    setProgressData(updatedProgress);

    const courses = getCourses();

    const updatedCourses = courses.map((item) =>
      item.id === course.id
        ? {
            ...item,
            flashcardProgress: updatedProgress,
            updatedAt: new Date().toISOString(),
          }
        : item
    );

    saveCourses(updatedCourses);
  };

  const handleAnswer = (knewAnswer: boolean) => {
    if (!currentCard) return;

    const cardId = currentCard.id;
    const existingProgress = progressData.find(
      (item) => item.definitionId === cardId
    );

    const updatedCard: FlashcardProgress = {
      definitionId: cardId,
      status: knewAnswer ? "known" : "review",
      reviewCount: (existingProgress?.reviewCount ?? 0) + 1,
      lastReviewedAt: new Date().toISOString(),
    };

    const updatedProgress = [
      ...progressData.filter((item) => item.definitionId !== cardId),
      updatedCard,
    ];

    persistProgress(updatedProgress);

    setSessionAnswered((previous) =>
      previous.includes(cardId)
        ? previous
        : [...previous, cardId]
    );

    setIsRevealed(false);

    if (currentIndex < totalCards - 1) {
      setCurrentIndex((previous) => previous + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((previous) => previous - 1);
      setIsRevealed(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < totalCards - 1) {
      setCurrentIndex((previous) => previous + 1);
      setIsRevealed(false);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setIsRevealed(false);
    setSessionAnswered([]);
  };

  const handleModeChange = (mode: StudyMode) => {
    setStudyMode(mode);
    setCurrentIndex(0);
    setIsRevealed(false);
    setSessionAnswered([]);
  };

  // Aucun contenu à réviser
  if (definitions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <Layers size={48} className="mx-auto text-violet-400 mb-5" />

        <h1 className="text-2xl font-bold">
          Aucune flashcard disponible
        </h1>

        <p className="text-slate-500 mt-2">
          Ajoute des définitions à ce cours pour commencer.
        </p>

        <button
          onClick={onBack}
          className="mt-6 text-violet-700 font-semibold"
        >
          Retour au cours
        </button>
      </div>
    );
  }

  // Mode à revoir sans carte disponible
  if (totalCards === 0) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <Check size={40} />
        </div>

        <h1 className="text-3xl font-extrabold">
          Aucune carte à revoir !
        </h1>

        <p className="text-slate-500 mt-3">
          Toutes tes définitions sont maîtrisées ou n&apos;ont pas encore été évaluées.
        </p>

        <div className="flex justify-center gap-3 mt-8">
          <button
            onClick={() => handleModeChange("all")}
            className="px-5 py-3 rounded-xl bg-violet-600 text-white font-semibold"
          >
            Toutes les cartes
          </button>

          <button
            onClick={onBack}
            className="px-5 py-3 rounded-xl bg-white border border-slate-200 font-semibold"
          >
            Retour au cours
          </button>
        </div>
      </div>
    );
  }

  // Fin de session
  if (completedCards >= totalCards) {
    const sessionKnown = sessionAnswered.filter((id) =>
      progressData.some(
        (item) => item.definitionId === id && item.status === "known"
      )
    ).length;

    const sessionReview = sessionAnswered.length - sessionKnown;

    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <Check size={40} />
        </div>

        <h1 className="text-3xl font-extrabold">
          Session terminée !
        </h1>

        <p className="text-slate-500 mt-3">
          Tu as terminé les {totalCards} cartes de cette session.
        </p>

        <div className="grid grid-cols-2 gap-4 mt-8">
          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <p className="text-3xl font-bold text-green-600">
              {sessionKnown}
            </p>
            <p className="text-sm text-slate-500">Je savais</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100">
            <p className="text-3xl font-bold text-orange-500">
              {sessionReview}
            </p>
            <p className="text-sm text-slate-500">À revoir</p>
          </div>
        </div>

        <div className="bg-violet-50 rounded-2xl p-5 mt-6">
          <p className="text-sm text-slate-600">
            Progression globale de ce cours
          </p>
          <p className="text-2xl font-bold text-violet-700 mt-1">
            {knownCards} / {definitions.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Définitions maîtrisées
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <button
            onClick={handleRestart}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 text-white font-semibold hover:bg-violet-700"
          >
            <RotateCcw size={18} />
            Recommencer
          </button>

          {cardsToReview > 0 && studyMode === "all" && (
            <button
              onClick={() => handleModeChange("review")}
              className="px-5 py-3 rounded-xl bg-orange-50 text-orange-700 font-semibold"
            >
              Revoir les erreurs ({cardsToReview})
            </button>
          )}

          <button
            onClick={onBack}
            className="px-5 py-3 rounded-xl bg-white border border-slate-200 font-semibold"
          >
            Retour au cours
          </button>
        </div>
      </div>
    );
  }

  if (!currentCard) return null;

  return (
    <div className="max-w-4xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-500 hover:text-violet-600 mb-4"
          >
            <ArrowLeft size={18} />
            Retour au cours
          </button>

          <h1 className="text-3xl font-extrabold">
            Flashcards
          </h1>

          <p className="text-slate-500 mt-1">
            {course.title}
          </p>
        </div>

        <div className="bg-violet-50 text-violet-700 p-4 rounded-2xl">
          <Layers size={26} />
        </div>
      </div>

      {/* Study mode */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => handleModeChange("all")}
          className={`flex-1 py-3 rounded-xl font-semibold transition ${
            studyMode === "all"
              ? "bg-violet-600 text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          Toutes les cartes ({definitions.length})
        </button>

        <button
          onClick={() => handleModeChange("review")}
          className={`flex-1 py-3 rounded-xl font-semibold transition ${
            studyMode === "review"
              ? "bg-orange-500 text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          À revoir ({cardsToReview})
        </button>
      </div>

      {/* Global statistics */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white border border-slate-100 rounded-2xl p-4">
          <p className="text-2xl font-bold text-green-600">
            {knownCards}
          </p>
          <p className="text-sm text-slate-500">Maîtrisées</p>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-4">
          <p className="text-2xl font-bold text-orange-500">
            {cardsToReview}
          </p>
          <p className="text-sm text-slate-500">À revoir</p>
        </div>
      </div>

      {/* Session progress */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 mb-8">
        <div className="flex justify-between text-sm mb-3">
          <span className="font-semibold">Progression de la session</span>

          <span className="text-slate-500">
            {completedCards} / {totalCards} cartes évaluées
          </span>
        </div>

        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-violet-600 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Flashcard */}
      <button
        type="button"
        onClick={() => setIsRevealed((previous) => !previous)}
        className="w-full bg-white border border-slate-100 rounded-3xl min-h-[320px] p-10 flex flex-col items-center justify-center text-center cursor-pointer hover:shadow-lg transition relative"
      >
        <span className="absolute top-6 text-xs uppercase tracking-wider font-bold text-slate-400">
          {isRevealed ? "Définition" : "Terme"}
        </span>

        <div className="max-w-2xl">
          <h2 className="text-2xl md:text-3xl font-bold leading-relaxed">
            {isRevealed
              ? currentCard.definition
              : currentCard.term}
          </h2>
        </div>

        <div className="absolute bottom-6 flex items-center gap-2 text-sm text-slate-400">
          <Eye size={16} />
          {isRevealed
            ? "Clique pour revoir le terme"
            : "Clique pour révéler la définition"}
        </div>
      </button>

      {/* Answer buttons */}
      {isRevealed && (
        <div className="grid grid-cols-2 gap-4 mt-6">
          <button
            onClick={() => handleAnswer(false)}
            className="flex items-center justify-center gap-2 p-4 rounded-2xl bg-orange-50 text-orange-700 font-bold hover:bg-orange-100 transition"
          >
            <X size={20} />
            À revoir
          </button>

          <button
            onClick={() => handleAnswer(true)}
            className="flex items-center justify-center gap-2 p-4 rounded-2xl bg-green-50 text-green-700 font-bold hover:bg-green-100 transition"
          >
            <Check size={20} />
            Je savais
          </button>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8">
        <button
          onClick={handlePrevious}
          disabled={currentIndex === 0}
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-200 font-semibold disabled:opacity-30"
        >
          <ArrowLeft size={18} />
          Précédente
        </button>

        <span className="text-sm text-slate-500 font-medium">
          Carte {currentIndex + 1} / {totalCards}
        </span>

        <button
          onClick={handleNext}
          disabled={currentIndex === totalCards - 1}
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-200 font-semibold disabled:opacity-30"
        >
          Suivante
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default Flashcards;
