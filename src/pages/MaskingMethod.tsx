import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Check,
  X,
  Lock,
  Trophy,
  RotateCcw,
  ChevronRight,
  Sparkles,
} from "lucide-react";

import type {
  Course,
  MaskingLevel,
  MaskingProgress,
  MaskingSession,
} from "../types";

import {
  detectComplexWords,
  maskDefinition,
} from "../utils/masking";

interface MaskingMethodProps {
  course: Course;
  onBack: () => void;
  onCourseUpdate: (course: Course) => void;
}

const LEVELS: {
  level: MaskingLevel;
  title: string;
  description: string;
}[] = [
  {
    level: 1,
    title: "Masquage intelligent",
    description: "Les mots complexes sont masqués.",
  },
  {
    level: 2,
    title: "Masquage des mots",
    description: "Seule la première lettre de chaque mot reste visible.",
  },
  {
    level: 3,
    title: "Masquage des phrases",
    description: "Seule la première lettre de chaque phrase reste visible.",
  },
];

function getInitialProgress(): MaskingProgress {
  return {
    unlockedLevel: 1,
    bestScores: {
      1: null,
      2: null,
      3: null,
    },
    sessions: [],
  };
}

function MaskingMethod({
  course,
  onBack,
  onCourseUpdate,
}: MaskingMethodProps) {
  const progress = course.maskingProgress ?? getInitialProgress();

  const [selectedLevel, setSelectedLevel] =
    useState<MaskingLevel>(progress.unlockedLevel);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [hiddenWords, setHiddenWords] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);

  const currentDefinition = course.definitions[currentIndex];

  const detectedWords = useMemo(() => {
    if (!currentDefinition) return [];

    return detectComplexWords(currentDefinition.definition);
  }, [currentDefinition]);

  useEffect(() => {
    setHiddenWords(detectedWords);
    setRevealed(false);
  }, [currentDefinition?.id, detectedWords]);

  const displayedDefinition = currentDefinition
    ? maskDefinition(
        currentDefinition.definition,
        selectedLevel,
        hiddenWords
      )
    : "";

  // const score = answers.length > 0
    // ? Math.round(
        // (answers.filter(Boolean).length / answers.length) * 100
      // )
    // : 0;

  const handleEvaluate = (success: boolean) => {
    const updatedAnswers = [...answers, success];

    setAnswers(updatedAnswers);

    if (currentIndex < course.definitions.length - 1) {
      setCurrentIndex((previous) => previous + 1);
      return;
    }

    finishSession(updatedAnswers);
  };

  const finishSession = (sessionAnswers: boolean[]) => {
    const successfulDefinitions = sessionAnswers.filter(Boolean).length;
    const totalDefinitions = course.definitions.length;

    const finalScore = Math.round(
      (successfulDefinitions / totalDefinitions) * 100
    );

    const currentProgress =
      course.maskingProgress ?? getInitialProgress();

    const session: MaskingSession = {
      id: crypto.randomUUID(),
      level: selectedLevel,
      date: new Date().toISOString(),
      successfulDefinitions,
      totalDefinitions,
      score: finalScore,
    };

    const newUnlockedLevel: MaskingLevel =
      finalScore >= 80 && selectedLevel < 3
        ? (selectedLevel + 1) as MaskingLevel
        : currentProgress.unlockedLevel;

    const previousBest = currentProgress.bestScores[selectedLevel];

    const updatedProgress: MaskingProgress = {
      unlockedLevel: Math.max(
        currentProgress.unlockedLevel,
        newUnlockedLevel
      ) as MaskingLevel,

      bestScores: {
        ...currentProgress.bestScores,
        [selectedLevel]:
          previousBest === null
            ? finalScore
            : Math.max(previousBest, finalScore),
      },

      sessions: [
        ...currentProgress.sessions,
        session,
      ],
    };

    onCourseUpdate({
      ...course,
      updatedAt: new Date().toISOString(),
      maskingProgress: updatedProgress,
    });

    setFinished(true);
  };

  const restartSession = () => {
    setCurrentIndex(0);
    setAnswers([]);
    setFinished(false);
    setRevealed(false);
    setHiddenWords(
      detectComplexWords(course.definitions[0]?.definition ?? "")
    );
  };

  const changeLevel = (level: MaskingLevel) => {
    if (level > progress.unlockedLevel) return;

    setSelectedLevel(level);
    setCurrentIndex(0);
    setAnswers([]);
    setFinished(false);
    setRevealed(false);
  };

  if (course.definitions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <EyeOff size={44} className="mx-auto text-orange-500 mb-5" />
        <h1 className="text-2xl font-bold">Aucune définition</h1>
        <p className="text-slate-500 mt-3">
          Ajoute des définitions à ce cours pour commencer.
        </p>
        <button
          onClick={onBack}
          className="mt-6 px-5 py-3 bg-white border rounded-xl font-semibold"
        >
          Retour au cours
        </button>
      </div>
    );
  }

  if (finished) {
    const successful = answers.filter(Boolean).length;
    const finalScore = Math.round(
      (successful / course.definitions.length) * 100
    );

    const unlocked = finalScore >= 80 && selectedLevel < 3;

    return (
      <div className="max-w-3xl mx-auto py-10">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-500 hover:text-violet-600 mb-8"
        >
          <ArrowLeft size={18} />
          Retour au cours
        </button>

        <div className="bg-white border border-slate-100 rounded-3xl p-8 md:p-12 text-center shadow-sm">
          <div className="w-20 h-20 bg-violet-100 text-violet-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Trophy size={38} />
          </div>

          <p className="text-sm font-bold text-violet-600 uppercase tracking-wider">
            Entraînement terminé
          </p>

          <h1 className="text-3xl font-extrabold mt-3">
            {finalScore >= 80 ? "Excellent travail !" : "Continue tes efforts !"}
          </h1>

          <div className="my-8">
            <p className="text-6xl font-extrabold text-violet-600">
              {finalScore}%
            </p>
            <p className="text-slate-500 mt-2">
              {successful} réussite(s) sur {course.definitions.length}
            </p>
          </div>

          <div className={`rounded-2xl p-5 mb-8 ${
            unlocked
              ? "bg-green-50 text-green-800"
              : "bg-orange-50 text-orange-800"
          }`}>
            {unlocked ? (
              <>
                <Check className="mx-auto mb-2" size={28} />
                <p className="font-bold">
                  Niveau {selectedLevel + 1} débloqué !
                </p>
                <p className="text-sm mt-1">
                  Tu peux maintenant accéder au niveau suivant.
                </p>
              </>
            ) : selectedLevel === 3 ? (
              <>
                <Trophy className="mx-auto mb-2" size={28} />
                <p className="font-bold">
                  Tu as terminé le niveau 3 !
                </p>
                <p className="text-sm mt-1">
                  Continue à t'entraîner pour améliorer ton score.
                </p>
              </>
            ) : (
              <>
                <Lock className="mx-auto mb-2" size={28} />
                <p className="font-bold">
                  Le niveau suivant reste verrouillé.
                </p>
                <p className="text-sm mt-1">
                  Obtiens au moins 80 % lors d'un nouvel entraînement complet.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={restartSession}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-violet-600 text-white font-bold hover:bg-violet-700"
            >
              <RotateCcw size={18} />
              Recommencer
            </button>

            <button
              onClick={onBack}
              className="px-6 py-3 rounded-xl border border-slate-200 font-bold hover:bg-slate-50"
            >
              Retour au cours
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">

      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-500 hover:text-violet-600 mb-7"
      >
        <ArrowLeft size={18} />
        Retour au cours
      </button>

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center">
            <EyeOff size={25} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Masking Method</p>
            <h1 className="text-2xl md:text-3xl font-extrabold">
              {course.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Sélection du niveau */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
        {LEVELS.map((item) => {
          const locked = item.level > progress.unlockedLevel;
          const active = item.level === selectedLevel;

          return (
            <button
              key={item.level}
              onClick={() => changeLevel(item.level)}
              disabled={locked}
              className={`relative text-left p-4 rounded-2xl border-2 transition ${
                active
                  ? "border-orange-500 bg-orange-50"
                  : locked
                    ? "border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed"
                    : "border-slate-100 bg-white hover:border-orange-200"
              }`}
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Niveau {item.level}
                </span>
                {locked ? (
                  <Lock size={17} className="text-slate-400" />
                ) : active ? (
                  <Check size={18} className="text-orange-600" />
                ) : (
                  <ChevronRight size={18} className="text-slate-400" />
                )}
              </div>

              <p className="font-bold text-slate-800">
                {item.title}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {item.description}
              </p>

              {progress.bestScores[item.level] !== null && (
                <p className="text-xs text-violet-600 font-semibold mt-3">
                  Meilleur score : {progress.bestScores[item.level]}%
                </p>
              )}
            </button>
          );
        })}
      </section>

      {/* Progression de la session */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 mb-5">
        <div className="flex justify-between text-sm mb-3">
          <span className="font-semibold text-slate-700">
            Définition {currentIndex + 1} sur {course.definitions.length}
          </span>
          <span className="text-slate-500">
            {Math.round(
              ((currentIndex + 1) / course.definitions.length) * 100
            )}%
          </span>
        </div>

        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-orange-500 rounded-full transition-all"
            style={{
              width: `${
                ((currentIndex + 1) / course.definitions.length) * 100
              }%`,
            }}
          />
        </div>

        <p className="text-sm text-slate-500 mt-3">
          {answers.filter(Boolean).length} réussie(s) · {answers.filter((answer) => !answer).length} ratée(s)
        </p>
      </div>

      {/* Carte de révision */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-3 py-2 rounded-full">
            Niveau {selectedLevel}
          </span>
          <Sparkles size={20} className="text-orange-400" />
        </div>

        <p className="text-sm text-slate-400 font-semibold mb-2">
          TERME À RETROUVER
        </p>

        <h2 className="text-2xl font-extrabold text-slate-800 mb-8">
          {currentDefinition.term}
        </h2>

        {selectedLevel === 1 && (
          <div className="mb-6 p-4 bg-orange-50 rounded-2xl">
            <p className="text-sm font-bold text-orange-800 mb-3">
              Mots à masquer
            </p>

            {detectedWords.length === 0 ? (
              <p className="text-sm text-orange-700">
                Aucun mot complexe détecté automatiquement.
                Tu peux tout de même réviser cette définition.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {detectedWords.map((word) => {
                  const checked = hiddenWords.includes(word);

                  return (
                    <label
                      key={word}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer text-sm ${
                        checked
                          ? "bg-orange-100 border-orange-300 text-orange-800"
                          : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={revealed}
                        onChange={(event) => {
                          setHiddenWords((previous) =>
                            event.target.checked
                              ? [...previous, word]
                              : previous.filter((item) => item !== word)
                          );
                        }}
                        className="accent-orange-600"
                      />
                      {word}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 min-h-36 flex items-center">
          <p className="text-lg leading-relaxed text-slate-700 break-words">
            {revealed
              ? currentDefinition.definition
              : displayedDefinition}
          </p>
        </div>

        {!revealed ? (
          <button
            onClick={() => setRevealed(true)}
            className="w-full mt-6 flex items-center justify-center gap-2 py-4 rounded-xl bg-violet-600 text-white font-bold hover:bg-violet-700 transition"
          >
            <Eye size={19} />
            Révéler la définition
          </button>
        ) : (
          <div className="mt-6">
            <p className="text-center text-sm text-slate-500 mb-4">
              As-tu réussi à retrouver la définition ?
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleEvaluate(true)}
                className="flex items-center justify-center gap-2 py-4 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700"
              >
                <Check size={19} />
                Réussi
              </button>

              <button
                onClick={() => handleEvaluate(false)}
                className="flex items-center justify-center gap-2 py-4 rounded-xl bg-red-50 text-red-700 font-bold hover:bg-red-100"
              >
                <X size={19} />
                Raté
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-slate-400 mt-5">
        Objectif : obtenir au moins 80 % pour débloquer le niveau suivant.
      </p>
    </div>
  );
}

export default MaskingMethod;