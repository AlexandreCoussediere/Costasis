import { useEffect, useState } from "react";

import { Analytics } from "@vercel/analytics/react";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Flashcards from "./pages/Flashcards";
import MaskingMethod from "./pages/MaskingMethod";
import Progress from "./pages/Progress";

import PrivacyPolicy from "./pages/PrivacyPolicy";

import type { Course } from "./types";

import { getCourses, saveCourses } from "./utils/storage";

import {
  Layers,
  EyeOff,
  BookOpen,
  Target,
  ArrowRight,
} from "lucide-react";

const getInitialPage = () => {
  return window.location.pathname === "/privacy-policy"
    ? "privacy"
    : "dashboard";
};

const modules = [
  {
    title: "Flashcards",
    description: "Apprends avec des cartes interactives.",
    icon: Layers,
    color: "bg-violet-100 text-violet-600",
    button: "Créer des cartes",
  },
  {
    title: "Masking Method",
    description: "Retrouve les mots cachés dans tes cours.",
    icon: EyeOff,
    color: "bg-orange-100 text-orange-600",
    button: "Créer un exercice",
  },
];

function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [createCourseTrigger, setCreateCourseTrigger] = useState(0);

  const [courses, setCourses] = useState<Course[]>(getCourses);

  const selectedCourse = courses.find(
    (course) => course.id === selectedCourseId
  );

  useEffect(() => {
    const handlePopState = () => {
      setActivePage(
        window.location.pathname === "/privacy-policy"
          ? "privacy"
          : "dashboard"
      );

      setSelectedCourseId(null);
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Navigation générale
  const navigate = (page: string) => {
    setActivePage(page);
    setSelectedCourseId(null);

    const url = page === "privacy"
      ? "/privacy-policy"
      : "/";

    window.history.pushState({}, "", url);
  };

  // Ouverture d'un cours
  const openCourse = (courseId: string) => {
    setCourses(getCourses());
    setSelectedCourseId(courseId);
    setActivePage("course-detail");
  };

  // Création d'un cours
  const handleNewCourse = () => {
    setActivePage("courses");
    setSelectedCourseId(null);
    setCreateCourseTrigger((previous) => previous + 1);
  };

  // Retour au détail après une révision
  const backToCourse = () => {
    setCourses(getCourses());
    setActivePage("course-detail");
  };

  const handleCourseUpdate = (updatedCourse: Course) => {
    setCourses((previousCourses) => {
      const updatedCourses = previousCourses.map((course) =>
        course.id === updatedCourse.id ? updatedCourse : course
      );

      saveCourses(updatedCourses);

      return updatedCourses;
    });
  };

  const renderDashboard = () => (
    <>
      <Header onNewCourse={handleNewCourse} />

      <section className="bg-gradient-to-r from-violet-600 to-indigo-500 rounded-3xl p-8 text-white mb-8">
        <div className="max-w-xl">
          <span className="text-sm bg-white/20 px-3 py-1 rounded-full">
            ✨ Ton espace d'apprentissage
          </span>

          <h2 className="text-3xl font-extrabold mt-5">
            Apprends mieux.
            <br />
            Retiens plus longtemps.
          </h2>

          <p className="text-violet-100 mt-3">
            Transforme tes cours en expériences de révision interactives.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {[
          { label: "Cours enregistrés", value: courses.length, icon: BookOpen },
          {
            label: "Cartes créées",
            value: courses.reduce(
              (total, course) => total + course.flashcards.length,
              0
            ),
            icon: Layers,
          },
          {
            label: "Définitions",
            value: courses.reduce(
              (total, course) => total + course.definitions.length,
              0
            ),
            icon: Target,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white p-5 rounded-2xl border border-slate-100"
          >
            <stat.icon className="text-violet-600 mb-3" size={22} />
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-sm text-slate-500">{stat.label}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold">Tes méthodes de révision</h2>
          <p className="text-sm text-slate-500 mt-1">
            Choisis comment tu veux apprendre aujourd'hui.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {modules.map((module) => {
            const Icon = module.icon;

            return (
              <div
                key={module.title}
                className="bg-white border border-slate-100 rounded-3xl p-6 hover:shadow-lg transition"
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${module.color}`}>
                  <Icon size={28} />
                </div>

                <h3 className="text-xl font-bold mt-5">
                  {module.title}
                </h3>

                <p className="text-slate-500 mt-2">
                  {module.description}
                </p>

                <button
                  onClick={() => navigate("courses")}
                  className="mt-6 flex items-center gap-2 text-violet-700 font-bold"
                >
                  {module.button}
                  <ArrowRight size={18} />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );

    
  return (
    <div className="min-h-screen bg-[#F8F7FC] text-slate-800 flex">

      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
      />

      <div className="flex-1 min-w-0 flex flex-col">

        <main className="flex-1 p-6 md:p-10 w-full">

          {activePage === "dashboard" && renderDashboard()}

          {activePage === "courses" && (
            <Courses
              onOpenCourse={openCourse}
              createCourseTrigger={createCourseTrigger}
            />
          )}

          {activePage === "course-detail" && selectedCourse && (
            <CourseDetail
              course={selectedCourse}
              onBack={() => setActivePage("courses")}
              onNavigate={setActivePage}
            />
          )}

          {activePage === "flashcards" && selectedCourse && (
            <Flashcards
              course={selectedCourse}
              onBack={backToCourse}
            />
          )}

          {activePage === "masking" && selectedCourse && (
            <MaskingMethod
              key={selectedCourse.id}
              course={selectedCourse}
              onBack={() => setActivePage("course-detail")}
              onCourseUpdate={handleCourseUpdate}
            />
          )}

          {activePage === "course-detail" && !selectedCourse && (
            <div>
              <p className="text-slate-500 mb-4">
                Ce cours n'existe plus.
              </p>

              <button
                onClick={() => navigate("courses")}
                className="text-violet-700 font-semibold"
              >
                Retour aux cours
              </button>
            </div>
          )}

          {activePage === "progress" && <Progress />}

          {activePage === "settings" && (
            <div>
              <h1 className="text-3xl font-extrabold mb-4">
                Paramètres
              </h1>
              <p className="text-slate-500">
                Les paramètres arriveront prochainement.
              </p>
            </div>
          )}
          {activePage === "privacy" && (
            <PrivacyPolicy onBack={() => navigate("dashboard")} />
          )}

        </main>

        <footer className="px-6 py-4 text-sm text-slate-500 border-t border-slate-100">
          <button
            onClick={() => navigate("privacy")}
            className="hover:text-violet-700 transition"
          >
            Privacy Policy
          </button>
          <span className="mx-2">·</span>
          <span>© {new Date().getFullYear()} Costasis</span>
        </footer>

      </div>

      <Analytics />

    </div>
  );
}

export default App;