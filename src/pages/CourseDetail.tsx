
import {
  ArrowLeft,
  Layers,
  EyeOff,
  BookOpen,
} from "lucide-react";

import type { Course } from "../types";

interface CourseDetailProps {
  course: Course;
  onBack: () => void;
  onNavigate: (page: string) => void;
}

function CourseDetail({
  course,
  onBack,
  onNavigate,
}: CourseDetailProps) {
  return (
    <div className="max-w-7xl mx-auto">

      {/* Header */}
      <div className="mb-8">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-500 hover:text-violet-600 mb-5 transition"
        >
          <ArrowLeft size={18} />
          Retour aux cours
        </button>

        <h1 className="text-3xl font-extrabold">
          {course.title}
        </h1>

        <p className="text-slate-500 mt-2">
          Ton espace de révision pour ce cours.
        </p>

      </div>

      {/* Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">

        <div className="bg-white border border-slate-100 rounded-2xl p-5">
          <BookOpen className="text-violet-600 mb-3" size={24} />

          <p className="text-2xl font-bold">
            {course.definitions.length}
          </p>

          <p className="text-sm text-slate-500">
            Définitions
          </p>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-5">
          <Layers className="text-violet-600 mb-3" size={24} />

          <p className="text-2xl font-bold">
            {course.flashcards.length}
          </p>

          <p className="text-sm text-slate-500">
            Flashcards créées
          </p>
        </div>

      </section>

      {/* Revision methods */}
      <section className="mb-10">

        <h2 className="text-xl font-bold mb-2">
          Tes méthodes de révision
        </h2>

        <p className="text-sm text-slate-500 mb-5">
          Choisis comment tu souhaites apprendre ce cours.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Flashcards */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-lg transition">

            <div className="w-14 h-14 bg-violet-100 text-violet-600 rounded-2xl flex items-center justify-center">
              <Layers size={28} />
            </div>

            <h3 className="text-xl font-bold mt-5">
              Flashcards
            </h3>

            <p className="text-slate-500 mt-2">
              Teste tes connaissances avec des cartes
              interactives basées sur tes définitions.
            </p>

            <button
              onClick={() => onNavigate("flashcards")}
              disabled={course.definitions.length === 0}
              className="mt-6 flex items-center gap-2 text-violet-700 font-bold hover:gap-3 transition-all disabled:text-slate-300"
            >
              Commencer
              <Layers size={18} />
            </button>

          </div>

          {/* Masking Method */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-lg transition">

            <div className="w-14 h-14 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center">
              <EyeOff size={28} />
            </div>

            <h3 className="text-xl font-bold mt-5">
              Masking Method
            </h3>

            <p className="text-slate-500 mt-2">
              Cache les termes de tes définitions et
              essaie de les retrouver de mémoire.
            </p>

            <button
              onClick={() => onNavigate("masking")}
              disabled={course.definitions.length === 0}
              className="mt-6 flex items-center gap-2 text-orange-600 font-bold hover:gap-3 transition-all disabled:text-slate-300"
            >
              Commencer
              <EyeOff size={18} />
            </button>

          </div>

        </div>

      </section>

      {/* Definitions */}
      <section>

        <div className="mb-5">
          <h2 className="text-xl font-bold">
            Définitions du cours
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Voici toutes les définitions que tu as ajoutées.
          </p>
        </div>

        {course.definitions.length === 0 ? (

          <div className="bg-white rounded-2xl p-8 text-center text-slate-500">
            Aucune définition dans ce cours.
          </div>

        ) : (

          <div className="space-y-3">

            {course.definitions.map((definition, index) => (

              <div
                key={definition.id}
                className="bg-white border border-slate-100 rounded-2xl p-5"
              >

                <div className="flex items-start gap-4">

                  <span className="w-8 h-8 shrink-0 bg-violet-50 text-violet-700 rounded-lg flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </span>

                  <div>
                    <h3 className="font-bold text-slate-800">
                      {definition.term}
                    </h3>

                    <p className="text-slate-500 mt-2 leading-relaxed">
                      {definition.definition}
                    </p>
                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

      </section>

    </div>
  );
}

export default CourseDetail;
