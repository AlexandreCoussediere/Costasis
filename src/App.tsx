import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react"
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Flashcards from "./pages/Flashcards";
import QuizFlashcards from "./pages/QuizFlashcards";
import Texts from "./pages/Texts";
import TextMasking from "./pages/TextMasking";
import Folders from "./pages/Folders";
import MaskingMethod from "./pages/MaskingMethod";
import Profil from "./pages/Profil";
import PodcastPage from "./pages/Podcast.tsx"
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Settings, { type ThemeMode } from "./pages/Settings";
import type { Course, Text } from "./types";
import { getCourses, saveCourses, getStudyTime, saveStudyTime, getQuizFlashcards, saveQuizFlashcards, sanitizeQuizFlashcards, getFolders, saveFolders, sanitizeFolders, getTexts, saveTexts, sanitizeTexts } from "./utils/storage";

const getInitialPage = () => window.location.pathname === "/privacy-policy" ? "privacy" : "dashboard";

function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [reviewDefinitions, setReviewDefinitions] = useState<Course["definitions"]>([]);
  const [createCourseTrigger, setCreateCourseTrigger] = useState(0);
  const [courses, setCourses] = useState<Course[]>(getCourses);
  const [texts, setTexts] = useState<Text[]>(getTexts);

  const navigate = (page: string) => {
    setActivePage(page);
    setSelectedCourseId(null);
    setSelectedTextId(null);
    const url = page === "privacy" ? "/privacy-policy" : "/";
    window.history.pushState({}, "", url);
  };

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const savedTheme = localStorage.getItem("costasis-theme");

    if (
      savedTheme === "light" ||
      savedTheme === "dark" ||
      savedTheme === "system"
    ) {
      return savedTheme;
    }

    return "system";
  });

  const openCourse = (id: string) => {
    const updatedCourses = getCourses();
    setCourses(updatedCourses);
    const course = updatedCourses.find(c => c.id === id);
    if (course) {
      try {
        const savedOrder = localStorage.getItem(
          `costasis_definition_order_${id}`
        );

        setReviewDefinitions(
          savedOrder
            ? JSON.parse(savedOrder)
            : course.definitions
        );
      } catch {
        setReviewDefinitions(course.definitions);
      }
    } else {
      setReviewDefinitions([]);
    }
    setSelectedCourseId(id);
    setActivePage("course-detail");
  };

  const openText = (id: string) => {
    const latestTexts = getTexts();
    setTexts(latestTexts);
    setSelectedTextId(id);
    setActivePage("text-masking");
  };

  const selectedText = texts.find(t => t.id === selectedTextId);

  const updateReviewDefinitions = (
    definitions: Course["definitions"]
  ) => {
    setReviewDefinitions(definitions);

    if (selectedCourseId) {
      localStorage.setItem(
        `costasis_definition_order_${selectedCourseId}`,
        JSON.stringify(definitions)
      );
    }
  };

  const handleNewCourse = () => {
    setActivePage("courses");
    setSelectedCourseId(null);
    setCreateCourseTrigger(p => p + 1);
  };

  const backToCourse = () => {
    setCourses(getCourses());
    setActivePage("course-detail");
  };

  const handleCourseUpdate = (updated: Course) => {
    setCourses(prev => {
      const upd = prev.map(c => c.id === updated.id ? updated : c);
      saveCourses(upd);
      return upd;
    });
  };

  // Auto-save texts
  useEffect(() => {
    saveTexts(texts);
  }, [texts]);

  const handleTextUpdate = (updated: Text) => {
    setTexts(prev => {
      const upd = prev.map(t => t.id === updated.id ? updated : t);
      saveTexts(upd);
      return upd;
    });
  };

  const handleExport = () => {
    const data = {
      courses: getCourses(),
      studyTime: getStudyTime(),
      quizFlashcards: getQuizFlashcards(),
      folders: getFolders(),
      texts: getTexts(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "costasis-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    const text = await file.text();

    try {
      const imported = JSON.parse(text);

      if (imported.courses) {
        saveCourses(imported.courses);
        setCourses(imported.courses);
      }

      if (imported.studyTime) {
        saveStudyTime(imported.studyTime);
      }

      if (Array.isArray(imported.quizFlashcards)) {
        saveQuizFlashcards(sanitizeQuizFlashcards(imported.quizFlashcards));
      }

      if (Array.isArray(imported.folders)) {
        saveFolders(sanitizeFolders(imported.folders));
      }

      if (Array.isArray(imported.texts)) {
        saveTexts(sanitizeTexts(imported.texts));
        setTexts(sanitizeTexts(imported.texts));
      }
    } catch {
      alert("Invalid export file");
    }
  };

  useEffect(() => {
    const onPop = () => {
      setActivePage(window.location.pathname === "/privacy-policy" ? "privacy" : "dashboard");
      setSelectedCourseId(null);
      setSelectedTextId(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const isDark =
        theme === "dark" ||
        (theme === "system" && mediaQuery.matches);

      root.classList.toggle("dark", isDark);
    };

    localStorage.setItem("costasis-theme", theme);
    applyTheme();

    if (theme === "system") {
      mediaQuery.addEventListener("change", applyTheme);
    }

    return () => {
      mediaQuery.removeEventListener("change", applyTheme);
    };
  }, [theme]);

  const selectedCourse = courses.find(c => c.id === selectedCourseId);

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-slate-800 flex">
      <Sidebar activePage={activePage} onNavigate={navigate} />
      <div className="flex-1 flex flex-col">
        <Header onNewCourse={handleNewCourse} />
        <main className="flex-1 p-6 md:p-10 w-full">
          {activePage === "dashboard" && (
            <Dashboard setSelectedCourseId={setSelectedCourseId} setActivePage={setActivePage} />
          )}
          {activePage === "courses" && (
            <Courses onOpenCourse={openCourse} createCourseTrigger={createCourseTrigger} />
          )}
          {activePage === "texts" && (
            <Texts onOpenText={openText} />
          )}
          {activePage === "text-masking" && selectedText && (
            <TextMasking
              key={selectedText.id}
              text={selectedText}
              onBack={() => setActivePage("texts")}
              onTextUpdate={handleTextUpdate}
            />
          )}
          {activePage === "my-flashcards" && (
            <QuizFlashcards key={activePage} />
          )}
          {activePage === "folders" && (
            <Folders onOpenCourse={openCourse} onOpenText={openText} onNavigate={navigate} />
          )}
          {activePage === "course-detail" && selectedCourse && (
            <CourseDetail course={selectedCourse} displayDefinitions={reviewDefinitions} onDefinitionsChange={updateReviewDefinitions} onBack={() => setActivePage("courses")} onNavigate={setActivePage} />
          )}
          {activePage === "flashcards" && selectedCourse && (
            <Flashcards course={selectedCourse} definitions={reviewDefinitions} onBack={backToCourse} />
          )}
          {activePage === "masking" && selectedCourse && (
            <MaskingMethod key={selectedCourse.id} course={selectedCourse} definitions={reviewDefinitions} onBack={() => setActivePage("course-detail")} onCourseUpdate={handleCourseUpdate} />
          )}
          {activePage === "course-detail" && !selectedCourse && (
            <div>
              <p className="text-slate-500 mb-4">Ce cours n`&apos;`existe plus.</p>
              <button onClick={() => navigate("courses")} className="text-violet-700 font-semibold">Retour aux cours</button>
            </div>
          )}
          {activePage === "profil" && <Profil />}
          {activePage === "podcast" && <PodcastPage />}
          {activePage === "settings" && (
            <Settings
              theme={theme}
              onThemeChange={setTheme}
              onExport={handleExport}
              onImportFile={handleImport}
            />
          )}
          {activePage === "privacy" && (
            <PrivacyPolicy onBack={() => navigate("dashboard")} />
          )}
          
        </main>
        <footer className="px-6 py-4 text-sm text-slate-500 border-t border-slate-100">
          <a href="/privacy-policy" className="hover:text-violet-700 transition">Privacy Policy</a>
          <span className="mx-2">·</span>
          <span>© {new Date().getFullYear()} Costasis</span>
           <span className="mx-2">·</span>
           <span>Ce projet inclut du code sous licence CC BY-NC 4.0 par Alexandre Coussediere (https://github.com/AlexandreCoussediere/Costasis)</span>
        </footer>
      </div>
      <Analytics />
      <SpeedInsights/>
    </div>
  );
}
export default App;
