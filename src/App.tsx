import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";

import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Flashcards from "./pages/Flashcards";
import MaskingMethod from "./pages/MaskingMethod";
import Progress from "./pages/Progress";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Header from "./components/Header";

import type { Course } from "./types";
import { getCourses, saveCourses } from "./utils/storage";

const getInitialPage = () => {
  return window.location.pathname === "/privacy-policy"
    ? "privacy"
    : "dashboard";
};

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

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-slate-800 flex">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header onNewCourse={handleNewCourse} />
        
        <main className="flex-1 p-6 md:p-10 w-full">
          {activePage === "dashboard" && (
            <Dashboard
              setSelectedCourseId={setSelectedCourseId}
              setActivePage={setActivePage}
            />
          )}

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
                Ce cours n&apos;existe plus.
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
            <PrivacyPolicy
              onBack={() => navigate("dashboard")}
            />
          )}
        </main>

        <footer className="px-6 py-4 text-sm text-slate-500 border-t border-slate-100">
          <a
            href="/privacy-policy"
            className="hover:text-violet-700 transition"
          >
            Privacy Policy
          </a>

          <span className="mx-2">·</span>

          <span>
            © {new Date().getFullYear()} Costasis
          </span>
        </footer>
      </div>

      <Analytics />
    </div>
  );
}

export default App;