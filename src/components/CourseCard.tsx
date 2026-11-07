
import {
  BookOpen,
  EyeOff,
  Layers,
  ArrowRight,
  Trash2,
  Pencil,
} from "lucide-react";

import type { Course } from "../types";

interface CourseCardProps {
  course: Course;
  onOpen: (courseId: string) => void;
  onDelete: (courseId: string) => void;
  onEdit: (course: Course) => void;
}

function CourseCard({
  course,
  onOpen,
  onDelete,
  onEdit,
}: CourseCardProps) {
  return (
    <article className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-lg transition">

      {/* Card header */}
      <div className="flex items-start justify-between">
        <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center">
          <BookOpen size={24} />
        </div>

        <div className="flex items-center gap-1">
          {/* Edit */}
          <button
            onClick={() => onEdit(course)}
            aria-label={`Modifier le cours ${course.title}`}
            title="Modifier le cours"
            className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition"
          >
            <Pencil size={18} />
          </button>

          {/* Delete */}
          <button
            onClick={() => onDelete(course.id)}
            aria-label={`Supprimer le cours ${course.title}`}
            title="Supprimer le cours"
            className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Course title */}
      <h3 className="text-xl font-bold mt-5">
        {course.title}
      </h3>

      <p className="text-sm text-slate-500 mt-2">
        {course.definitions.length} définition(s) enregistrée(s)
      </p>

      {/* Learning methods */}
      <div className="grid grid-cols-2 gap-3 mt-5">

        {/* Flashcards */}
        <div className="bg-violet-50 rounded-xl p-3">
          <Layers
            size={18}
            className="text-violet-600 mb-2"
          />

          <p className="text-lg font-bold">
            {course.flashcards.length}
          </p>

          <p className="text-xs text-slate-500">
            Flashcards
          </p>
        </div>

        {/* Masking Method */}
        <div className="bg-orange-50 rounded-xl p-3">
          <EyeOff
            size={18}
            className="text-orange-600 mb-2"
          />

          <p className="text-lg font-bold">
            {course.maskingExercises.length}
          </p>

          <p className="text-xs text-slate-500">
            Exercices
          </p>
        </div>

      </div>

      {/* Open course */}
      <button
        onClick={() => onOpen(course.id)}
        className="mt-6 w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl transition"
      >
        Ouvrir le cours
        <ArrowRight size={18} />
      </button>

    </article>
  );
}

export default CourseCard;
