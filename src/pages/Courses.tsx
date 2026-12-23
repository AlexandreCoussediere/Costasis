
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Plus,
  X,
  Save,
  BookOpen,
} from "lucide-react";

import type { Course } from "../types";

import CourseCard from "../components/CourseCard";

import {
  getCourses,
  saveCourses,
  archiveCourseStats,
  getStudyTime,
} from "../utils/storage";
import type { StudyTimeData, DailyStudyTime } from "../types";

import { parseDefinitions } from "../utils/definitions";

interface CoursesProps {
  onOpenCourse: (courseId: string) => void;
  createCourseTrigger?: number;
}

function Courses({
  onOpenCourse,
  createCourseTrigger = 0,
}: CoursesProps) {
  const [courses, setCourses] = useState<Course[]>(getCourses);

  const [isCreating, setIsCreating] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const [title, setTitle] = useState("");
  const [definitionsText, setDefinitionsText] = useState("");
  const [lastSavedDefinitionsText, setLastSavedDefinitionsText] = useState("");

  const parsed = parseDefinitions(definitionsText);

  // Save courses automatically
  useEffect(() => {
    saveCourses(courses);
  }, [courses]);

  // Open creation form from Header
  useEffect(() => {
    if (createCourseTrigger > 0) {
      handleCreate();
    }
  }, [createCourseTrigger]);

  // Reset form
  const resetForm = () => {
    setIsCreating(false);
    setEditingCourse(null);
    setTitle("");
    setDefinitionsText("");
  };

  // Create course
  const handleCreate = () => {
    resetForm();
    setLastSavedDefinitionsText("");
    setIsCreating(true);
  };

    // MÃ©langer directement les lignes du textarea
  const shuffleDefinitions = () => {
    const lines = definitionsText.split("\n");

    for (let i = lines.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lines[i], lines[j]] = [lines[j], lines[i]];
    }

    setDefinitionsText(lines.join("\n"));
  };

  // Inverser directement les lignes du textarea
  const reverseDefinitions = () => {
    setDefinitionsText(
      definitionsText.split("\n").reverse().join("\n")
    );
  };

  // Restaurer la derniÃ¨re version enregistrÃ©e
  const restoreLastSavedDefinitions = () => {
    setDefinitionsText(lastSavedDefinitionsText);
  };

  // Edit course
  const handleEdit = (course: Course) => {
    setIsCreating(false);
    setEditingCourse(course);

    setTitle(course.title);

    const savedText = course.definitions
      .map(
        (definition) =>
          `${definition.term} : ${definition.definition}`
      )
      .join("\n");
    
    setLastSavedDefinitionsText(savedText);

    setDefinitionsText(
      course.definitions
        .map(
          (definition) =>
            `${definition.term} : ${definition.definition}`
        )
        .join("\n")
    );
  };

  // Save course
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();

    if (!trimmedTitle) return;
    if (parsed.definitions.length === 0) return;
    if (parsed.errors.length > 0) return;

    // Preserve definition IDs when their terms remain unchanged
    const definitions = parsed.definitions.map((definition) => {
      const existingDefinition = editingCourse?.definitions.find(
        (item) =>
          item.term.trim().toLowerCase() ===
          definition.term.trim().toLowerCase()
      );

      return {
        ...definition,
        id: existingDefinition?.id ?? definition.id,
      };
    });

    if (editingCourse) {
      // Update existing course
      const updatedCourse: Course = {
        ...editingCourse,
        title: trimmedTitle,
        definitions,
        updatedAt: new Date().toISOString(),
      };

      setCourses((previous) =>
        previous.map((course) =>
          course.id === editingCourse.id
            ? updatedCourse
            : course
        )
      );
    } else {
      // Create new course
      const now = new Date().toISOString();

      const newCourse: Course = {
        id: crypto.randomUUID(),
        title: trimmedTitle,
        createdAt: now,
        updatedAt: now,
        definitions,
        flashcards: [],
        maskingExercises: [],
      };

      setCourses((previous) => [...previous, newCourse]);
    }

    const savedText = definitions
      .map(
        (definition) =>
          `${definition.term} : ${definition.definition}`
      )
      .join("\n");
    
    setLastSavedDefinitionsText(savedText);

    resetForm();
  };

  // Delete course
  const handleDelete = (courseId: string) => {
    const confirmed = window.confirm(
      "Veux-tu vraiment supprimer ce cours ? Les statistiques de révision seront conservées dans ton profil."
    );

    if (!confirmed) return;

    // RÃ©cupÃ©rer le cours pour archiver ses stats
    const courseToDelete = courses.find(c => c.id === courseId);
    if (courseToDelete) {
      const progress = courseToDelete.maskingProgress;
      const maskingHistory = progress?.sessions.map(s => ({
        id: s.id,
        level: s.level,
        date: s.date,
        successfulDefinitions: s.successfulDefinitions,
        totalDefinitions: s.totalDefinitions,
        score: s.score,
      })) ?? [];
      
      const flashcardProgressHistory = courseToDelete.flashcardProgress?.map(fp => ({
        definitionId: fp.definitionId,
        status: fp.status,
        reviewCount: fp.reviewCount,
        lastReviewedAt: fp.lastReviewedAt,
      })) ?? [];
      
      // Calculer les stats de temps
      const studyTime: StudyTimeData = getStudyTime();
      const courseDays: DailyStudyTime[] = studyTime.days.filter(d => d.courseId === courseId);
      const flashcardsSeconds = courseDays.reduce((sum: number, d: DailyStudyTime) => sum + d.flashcardsSeconds, 0);
      const maskingSeconds = courseDays.reduce((sum: number, d: DailyStudyTime) => sum + d.maskingSeconds, 0);
      
      archiveCourseStats(courseId, courseToDelete.title, {
        totalSeconds: flashcardsSeconds + maskingSeconds,
        flashcardsSeconds,
        maskingSeconds,
        totalDefinitions: courseToDelete.definitions.length,
        evaluatedDefinitions: courseToDelete.flashcardProgress?.length ?? 0,
        knownDefinitions: courseToDelete.flashcardProgress?.filter(fp => fp.status === "known").length ?? 0,
        reviewDefinitions: courseToDelete.flashcardProgress?.filter(fp => fp.status === "review").length ?? 0,
        totalReviews: courseToDelete.flashcardProgress?.reduce((sum, fp) => sum + fp.reviewCount, 0) ?? 0,
        maskingSessions: progress?.sessions.length ?? 0,
        maskingBestScore: progress?.bestScores ? Math.max(...Object.values(progress.bestScores).filter(v => v !== null)) ?? null : null,
        maskingLastScore: progress?.sessions.length ? progress.sessions[progress.sessions.length - 1].score : null,
        maskingAverageScore: progress?.sessions.length ? Math.round(progress.sessions.reduce((sum, s) => sum + s.score, 0) / progress.sessions.length) : null,
        maskingSessionsHistory: maskingHistory,
        flashcardProgressHistory,
      });
    }

    setCourses((previous) =>
      previous.filter((course) => course.id !== courseId)
    );
  };

  const isFormOpen = isCreating || editingCourse !== null;

  return (
    <div className="max-w-7xl mx-auto">

      {/* Page header */}
      <div className="flex justify-between items-center mb-8 gap-4">

        <div>
          <p className="text-sm text-slate-500">
            Ton espace de révision
          </p>

          <h1 className="text-3xl font-extrabold mt-1">
            Mes listes
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Organise tes listes et prépare tes révisions.
          </p>
        </div>

        {!isFormOpen && (
          <button
            onClick={handleCreate}
            className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
          >
            <Plus size={18} />
            Nouvelle liste
          </button>
        )}

      </div>

      {/* Creation / Edition form */}
      {isFormOpen && (
        <section className="bg-white border border-slate-100 rounded-3xl p-6 mb-8">

          <div className="flex justify-between items-center mb-6">

            <h2 className="text-xl font-bold">
              {editingCourse
                ? "Modifier la liste"
                : "Créer une liste"}
            </h2>

            <button
              onClick={resetForm}
              aria-label="Fermer le formulaire"
              className="p-2 rounded-lg hover:bg-slate-100 transition"
            >
              <X size={20} />
            </button>

          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* Course title */}
            <div>

              <label className="block text-sm font-semibold mb-2">
                Nom de la liste
              </label>

              <input
                type="text"
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Ex. Biologie - Chapitre 1"
                required
                className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />

            </div>

            {/* Definitions */}
            <div>
                          
              <div className="flex justify-between items-center mb-2 gap-3 flex-wrap">
                <label className="block text-sm font-semibold">
                  Tes définitions
                </label>
                          
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={shuffleDefinitions}
                    disabled={definitionsText.trim().length === 0}
                    className="px-3 py-2 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 disabled:opacity-50 text-sm font-semibold"
                  >
                    Mélanger
                  </button>
                          
                  <button
                    type="button"
                    onClick={reverseDefinitions}
                    disabled={definitionsText.trim().length === 0}
                    className="px-3 py-2 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 disabled:opacity-50 text-sm font-semibold"
                  >
                    Inverser
                  </button>
                          
                  <button
                    type="button"
                    onClick={restoreLastSavedDefinitions}
                    disabled={!lastSavedDefinitionsText}
                    className="px-3 py-2 rounded-lg bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 disabled:opacity-50 text-sm font-semibold"
                  >
                    Restaurer la derniÃ¨re sauvegarde
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-500 mb-3">
                Copie-colle tes définitions. Une définition
                par ligne, au format nom : définition.
              </p>

              <textarea
                value={definitionsText}
                onChange={(event) =>
                  setDefinitionsText(event.target.value)
                }
                placeholder={`Mitochondrie : Organite responsable de la production d'énergie.
Ribosome : Structure assurant la synthèse des protéines.
Membrane plasmique : Enveloppe qui délimite la cellule.`}
                rows={10}
                required
                className="w-full border border-slate-200 rounded-xl p-4 outline-none resize-y focus:border-violet-500 focus:ring-2 focus:ring-violet-100 font-mono text-sm"
              />

              {/* Definition counter */}
              <div className="flex justify-between items-center mt-3">

                <p className="text-sm text-slate-500">
                  {parsed.definitions.length} définition(s) détectée(s)
                </p>

                {parsed.errors.length === 0 &&
                  parsed.definitions.length > 0 && (
                    <span className="text-sm text-green-600 font-semibold">
                      Format valide
                    </span>
                  )}

              </div>

              {/* Parsing errors */}
              {parsed.errors.length > 0 && (
                <div className="mt-3 p-4 bg-red-50 rounded-xl">

                  <p className="text-sm font-semibold text-red-700 mb-2">
                    Certaines lignes sont incorrectes :
                  </p>

                  {parsed.errors.map((error, index) => (
                    <p
                      key={index}
                      className="text-sm text-red-600"
                    >
                      {error}
                    </p>
                  ))}

                </div>
              )}

            </div>

            {/* Form actions */}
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
                disabled={
                  !title.trim() ||
                  parsed.definitions.length === 0 ||
                  parsed.errors.length > 0
                }
                className="bg-violet-600 hover:bg-violet-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition"
              >
                <Save size={18} />

                {editingCourse
                  ? "Enregistrer"
                  : "Créer mon cours"}
              </button>

            </div>

          </form>

        </section>
      )}

      {/* Courses list */}
      {courses.length === 0 ? (

        <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center">

          <BookOpen
            size={40}
            className="mx-auto text-violet-400 mb-4"
          />

          <h2 className="text-xl font-bold">
            Aucun cours pour le moment
          </h2>

          <p className="text-slate-500 mt-2">
            Crée ta première liste pour commencer à réviser.
          </p>

          {!isFormOpen && (
            <button
              onClick={handleCreate}
              className="mt-6 bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl font-semibold transition"
            >
              Créer ma première liste
            </button>
          )}

        </div>

      ) : (

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">

          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onOpen={onOpenCourse}
              onDelete={handleDelete}
              onEdit={handleEdit}
            />
          ))}

        </div>

      )}

    </div>
  );
}

export default Courses;
