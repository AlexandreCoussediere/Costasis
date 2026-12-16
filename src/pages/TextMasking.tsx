import { useCallback, useEffect, useMemo, useState } from "react";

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

import {
  startStudyTracking,
  stopStudyTracking,
} from "../utils/studyTracking";

import type { Text } from "../types";

type TextMaskingMode = "words" | "sentences" | "paragraphs";

import {
  generateTextPassages,
  maskTextByMode,
} from "../utils/masking";

interface TextMaskingProps {
  text: Text;
  onBack: () => void;
  onTextUpdate: (text: Text) => void;
}

const MODES: {
  mode: TextMaskingMode;
  title: string;
  description: string;
}[] = [
  {
    mode: "words",
    title: "Masquage de mots",
    description: "Chaque mot masqué conserve sa première lettre.",
  },
  {
    mode: "sentences",
    title: "Masquage de phrases",
    description: "Chaque phrase masquée conserve sa première lettre.",
  },
  {
    mode: "paragraphs",
    title: "Masquage de paragraphes",
    description: "Chaque paragraphe masqué conserve sa première lettre.",
  },
];

function getInitialTextMaskingProgress() {
  return {
    unlockedLevel: 1 as const,
    bestScores: {
      1: null,
      2: null,
      3: null,
    },
    sessions: [] as Array<{
      id: string;
      level: 1 | 2 | 3;
      mode: TextMaskingMode;
      date: string;
      maskPercentage: number;
      successfulPassages: number;
      totalPassages: number;
      score: number;
    }>,
  };
}

function TextMasking({
  text,
  onBack,
  onTextUpdate,
}: TextMaskingProps) {
  const progress = text.maskingProgress ?? getInitialTextMaskingProgress();

  const [selectedLevel, setSelectedLevel] = useState<1 | 2 | 3>(
    progress.unlockedLevel
  );
  const [selectedMode, setSelectedMode] = useState<TextMaskingMode>("words");
  const [maskPercentage, setMaskPercentage] = useState(50);
  const [manualSelection, setManualSelection] = useState<boolean>(false);
  const [selectedPassageIds, setSelectedPassageIds] = useState<string[]>([]);

  const [currentPassageIndex, setCurrentPassageIndex] = useState(0);
  const [revealedPassageIds, setRevealedPassageIds] = useState<string[]>([]);
  const [evaluations, setEvaluations] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const allPassages = useMemo(
    () => generateTextPassages(text.content, selectedMode),
    [text.content, selectedMode]
  );

  const { maskedText } = useMemo(() => {
    if (manualSelection && selectedPassageIds.length > 0) {
      return maskTextByMode(
        text.content,
        selectedMode,
        maskPercentage,
        selectedPassageIds
      );
    }
    return maskTextByMode(text.content, selectedMode, maskPercentage);
  }, [text.content, selectedMode, maskPercentage, manualSelection, selectedPassageIds]);

  useEffect(() => {
    if (finished || allPassages.length === 0) {
      stopStudyTracking();
      return;
    }

    startStudyTracking(text.id, "masking");

    return () => {
      stopStudyTracking();
    };
  }, [text.id, allPassages.length, finished]);

  const handleTogglePassageSelection = useCallback(
    (passageId: string) => {
      setSelectedPassageIds((prev) =>
        prev.includes(passageId)
          ? prev.filter((id) => id !== passageId)
          : [...prev, passageId]
      );
    },
    []
  );

  const handleRevealAll = useCallback(() => {
    setShowAll(true);
    setRevealedPassageIds(allPassages.map((p) => p.id));
  }, [allPassages]);

  
  const finishSession = useCallback(
    (sessionEvaluations: boolean[]) => {
      const successfulPassages = sessionEvaluations.filter(Boolean).length;
      const totalPassages = allPassages.length;

      const finalScore =
        totalPassages > 0
          ? Math.round((successfulPassages / totalPassages) * 100)
          : 0;

      const currentProgress =
        text.maskingProgress ?? getInitialTextMaskingProgress();

      const session = {
        id: crypto.randomUUID(),
        level: selectedLevel,
        mode: selectedMode,
        date: new Date().toISOString(),
        maskPercentage,
        successfulPassages,
        totalPassages,
        score: finalScore,
      };

      const newUnlockedLevel: 1 | 2 | 3 =
        finalScore >= 80 && selectedLevel < 3
          ? ((selectedLevel + 1) as 1 | 2 | 3)
          : currentProgress.unlockedLevel;

      const previousBest =
        currentProgress.bestScores[selectedLevel];

      const updatedProgress = {
        unlockedLevel: Math.max(
          currentProgress.unlockedLevel,
          newUnlockedLevel
        ) as 1 | 2 | 3,

        bestScores: {
          ...currentProgress.bestScores,
          [selectedLevel]:
            previousBest === null
              ? finalScore
              : Math.max(previousBest, finalScore),
        },

        sessions: [...currentProgress.sessions, session],
      };

      onTextUpdate({
        ...text,
        updatedAt: new Date().toISOString(),
        maskingProgress: updatedProgress,
      });

      setFinished(true);
    },
    [
      allPassages.length,
      selectedLevel,
      selectedMode,
      maskPercentage,
      text,
      onTextUpdate,
    ]
  );

  const handleEvaluate = useCallback(
    (success: boolean) => {
      const updatedEvaluations = [...evaluations, success];

      setEvaluations(updatedEvaluations);

      if (currentPassageIndex < allPassages.length - 1) {
        setCurrentPassageIndex((prev) => prev + 1);
        return;
      }

      finishSession(updatedEvaluations);
    },
    [
      currentPassageIndex,
      allPassages.length,
      evaluations,
      finishSession,
    ]
  );

  const restartSession = useCallback(() => {
    setCurrentPassageIndex(0);
    setEvaluations([]);
    setFinished(false);
    setRevealedPassageIds([]);
    setShowAll(false);
  }, []);

  const changeLevel = (level: 1 | 2 | 3) => {
    if (level > progress.unlockedLevel) return;

    setSelectedLevel(level);
    setCurrentPassageIndex(0);
    setEvaluations([]);
    setFinished(false);
    setRevealedPassageIds([]);
    setShowAll(false);
  };

  if (allPassages.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <EyeOff size={44} className="mx-auto text-orange-500 mb-5" />
        <h1 className="text-2xl font-bold">Aucun passage à apprendre</h1>
        <p className="text-slate-500 mt-3">
          Ce texte ne contient pas de contenu utilisable pour l`&apos;`entraînement.
        </p>
        <button
          onClick={onBack}
          className="mt-6 px-5 py-3 bg-white border rounded-xl font-semibold"
        >
          Retour au texte
        </button>
      </div>
    );
  }

  if (finished) {
    const successful = evaluations.filter(Boolean).length;
    const finalScore = Math.round(
      (successful / allPassages.length) * 100
    );
    const unlocked = finalScore >= 80 && selectedLevel < 3;

    return (
      <div className="max-w-3xl mx-auto py-10">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-500 hover:text-violet-600 mb-8"
        >
          <ArrowLeft size={18} />
          Retour au texte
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
              {successful} réussite(s) sur {allPassages.length}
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
                  Continue à t`&apos;`entraîner pour améliorer ton score.
                </p>
              </>
            ) : (
              <>
                <Lock className="mx-auto mb-2" size={28} />
                <p className="font-bold">
                  Le niveau suivant reste verrouillé.
                </p>
                <p className="text-sm mt-1">
                  Obtiens au moins 80 % lors d`&apos;`un nouvel entraînement complet.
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
              Retour au texte
            </button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-3xl mx-auto py-10">
      <section className="bg-white border border-slate-100 rounded-3xl p-6 mb-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm font-semibold text-violet-600 uppercase tracking-wider mb-1">
              Configuration de l`&apos;`entraînement
            </p>
            <h2 className="text-xl font-bold">Mode de masquage</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          {MODES.map((item) => {
            const active = item.mode === selectedMode;
            return (
              <button
                key={item.mode}
                onClick={() => {
                  setSelectedMode(item.mode);
                  setCurrentPassageIndex(0);
                  setEvaluations([]);
                  setFinished(false);
                  setRevealedPassageIds([]);
                  setShowAll(false);
                }}
                className={`relative text-left p-4 rounded-2xl border-2 transition ${
                  active
                    ? "border-orange-500 bg-orange-50"
                    : "border-slate-100 bg-white hover:border-orange-200"
                }`}
              >
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Mode
                  </span>
                  {active ? (
                    <Check size={18} className="text-orange-600" />
                  ) : (
                    <ChevronRight size={18} className="text-slate-400" />
                  )}
                </div>

                <p className="font-bold text-slate-800">{item.title}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-semibold text-slate-700">
                Pourcentage de contenu masqué
              </span>
              <span className="text-sm font-bold text-orange-600">
                {maskPercentage}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={maskPercentage}
              onChange={(e) => setMaskPercentage(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-orange-600"
            />
          </div>

          <div className="flex items-center gap-3 p-4 rounded-xl border border-slate-100 bg-slate-50">
            <input
              type="checkbox"
              checked={manualSelection}
              onChange={() => setManualSelection(!manualSelection)}
              className="accent-violet-600 shrink-0"
            />
            <label className="text-sm font-semibold text-slate-700 cursor-pointer">
              Sélection manuelle des passages à masquer
            </label>
          </div>

          {manualSelection && allPassages.length > 0 && (
            <div className="max-h-60 overflow-y-auto p-3 rounded-xl border border-slate-100 bg-white space-y-2">
              <p className="text-xs text-slate-400 mb-3">
                Clique sur les passages à masquer :
              </p>
              <div className="space-y-1">
                {allPassages.map((passage) => (
                  <button
                    key={passage.id}
                    onClick={() => handleTogglePassageSelection(passage.id)}
                    className={`w-full text-left p-2 rounded-lg text-sm transition ${
                      selectedPassageIds.includes(passage.id)
                        ? "bg-orange-50 text-orange-700 border border-orange-200"
                        : "bg-slate-50 text-slate-600 border border-slate-100 hover:bg-orange-50"
                    }`}
                  >
                    {passage.content.length > 60
                      ? passage.content.slice(0, 60) + "..."
                      : passage.content}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
        {([1, 2, 3] as const).map((level) => {
          const locked = level > progress.unlockedLevel;
          const active = level === selectedLevel;
          const bestScore = progress.bestScores[level];

          return (
            <button
              key={level}
              onClick={() => changeLevel(level as 1 | 2 | 3)}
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
                  Niveau {level}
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
                Niveau {level}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {level === 1
                  ? "Mots"
                  : level === 2
                    ? "Mots + phrases"
                    : "Paragraphes"}
              </p>

              {bestScore !== null && (
                <p className="text-xs text-violet-600 font-semibold mt-3">
                  Meilleur score : {bestScore}%
                </p>
              )}
            </button>
          );
        })}
      </section>

      <div className="bg-white border border-slate-100 rounded-2xl p-5 mb-5">
        <div className="flex justify-between text-sm mb-3">
          <span className="font-semibold text-slate-700">
            Passage {currentPassageIndex + 1} sur {allPassages.length}
          </span>
          <span className="text-slate-500">
            {Math.round(
              ((currentPassageIndex + 1) / allPassages.length) * 100
            )}%
          </span>
        </div>

        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-orange-500 rounded-full transition-all"
            style={{
              width: `${((currentPassageIndex + 1) / allPassages.length) * 100}%`,
            }}
          />
        </div>

        <p className="text-sm text-slate-500 mt-3">
          {evaluations.filter(Boolean).length} réussie(s) ·{" "}
          {evaluations.filter((e) => !e).length} ratée(s)
        </p>
      </div>

      <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm min-h-[400px]">
        <div className="flex justify-between items-center mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-3 py-2 rounded-full">
            Niveau {selectedLevel}
          </span>
          <Sparkles size={20} className="text-orange-400" />
        </div>

        <div
          className="bg-slate-50 border border-slate-100 rounded-2xl p-6 min-h-36 text-lg leading-relaxed text-slate-700 break-words whitespace-pre-wrap font-mono text-sm md:text-base"
        >
          {showAll || revealedPassageIds.length === allPassages.length
            ? text.content
            : maskedText}
        </div>

        {!showAll && revealedPassageIds.length < allPassages.length ? (
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleRevealAll}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-orange-50 text-orange-700 font-bold border border-orange-200 hover:bg-orange-100 transition"
            >
              <Eye size={18} />
              Révéler tout le texte
            </button>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-center text-sm text-slate-500 mb-4">
              As-tu réussi à retrouver ce passage ?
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

export default TextMasking;