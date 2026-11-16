import { useEffect, useState, useRef } from "react";
import { Analytics } from "@vercel/analytics/react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Flashcards from "./pages/Flashcards";
import MaskingMethod from "./pages/MaskingMethod";
import Progress from "./pages/Progress";
import PodcastPage from "./pages/Podcast.tsx"
import PrivacyPolicy from "./pages/PrivacyPolicy";
import type { Course } from "./types";
import { getCourses, saveCourses, getStudyTime, saveStudyTime } from "./utils/storage";
import { Download, Upload } from "lucide-react";

const getInitialPage = () => window.location.pathname === "/privacy-policy" ? "privacy" : "dashboard";

function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [createCourseTrigger, setCreateCourseTrigger] = useState(0);
  const [courses, setCourses] = useState<Course[]>(getCourses);
  const [isExportImportOpen, setIsExportImportOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const navigate = (page: string) => {
    setActivePage(page);
    setSelectedCourseId(null);
    const url = page === "privacy" ? "/privacy-policy" : "/";
    window.history.pushState({}, "", url);
  };

  const openCourse = (id: string) => {
    setCourses(getCourses());
    setSelectedCourseId(id);
    setActivePage("course-detail");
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

  const openExportImport = () => setIsExportImportOpen(true);
  const closeExportImport = () => setIsExportImportOpen(false);

  const handleExport = () => {
    const data = { courses: getCourses(), studyTime: getStudyTime() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "costasis-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
      closeExportImport();
    } catch {
      alert("Invalid export file");
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  useEffect(() => {
    const onPop = () => {
      setActivePage(window.location.pathname === "/privacy-policy" ? "privacy" : "dashboard");
      setSelectedCourseId(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const selectedCourse = courses.find(c => c.id === selectedCourseId);

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-slate-800 flex">
      <Sidebar activePage={activePage} onNavigate={navigate} />
      <div className="flex-1 flex flex-col">
        <Header onNewCourse={handleNewCourse} onOpenExportImport={openExportImport} />
        <main className="flex-1 p-6 md:p-10 w-full">
          {activePage === "dashboard" && (
            <Dashboard setSelectedCourseId={setSelectedCourseId} setActivePage={setActivePage} />
          )}
          {activePage === "courses" && (
            <Courses onOpenCourse={openCourse} createCourseTrigger={createCourseTrigger} />
          )}
          {activePage === "course-detail" && selectedCourse && (
            <CourseDetail course={selectedCourse} onBack={() => setActivePage("courses")} onNavigate={setActivePage} />
          )}
          {activePage === "flashcards" && selectedCourse && (
            <Flashcards course={selectedCourse} onBack={backToCourse} />
          )}
          {activePage === "masking" && selectedCourse && (
            <MaskingMethod key={selectedCourse.id} course={selectedCourse} onBack={() => setActivePage("course-detail")} onCourseUpdate={handleCourseUpdate} />
          )}
          {activePage === "course-detail" && !selectedCourse && (
            <div>
              <p className="text-slate-500 mb-4">Ce cours n'existe plus.</p>
              <button onClick={() => navigate("courses")} className="text-violet-700 font-semibold">Retour aux cours</button>
            </div>
          )}
          {activePage === "progress" && <Progress />}
          {activePage === "podcast" && <PodcastPage />}
          {activePage === "settings" && (
            <div>
              <h1 className="text-3xl font-extrabold mb-4">Paramètres</h1>
              <p className="text-slate-500">Les paramètres arriveront prochainement.</p>
            </div>
          )}
          {activePage === "privacy" && (
            <PrivacyPolicy onBack={() => navigate("dashboard")} />
          )}
          {isExportImportOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white rounded-3xl p-8 max-w-md w-full">
                <h2 className="text-2xl font-bold mb-6">Exporter / Importer</h2>
                <div className="space-y-4">
                  <button onClick={handleExport} className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-semibold">
                    <Download size={20} /> Exporter les données
                  </button>
                  <label className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold cursor-pointer">
                    <Upload size={20} /> Importer
                    <input ref={inputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
                  </label>
                </div>
                <button onClick={closeExportImport} className="mt-6 text-sm text-slate-500 underline hover:text-violet-700">Fermer</button>
              </div>
            </div>
          )}
        </main>
        <footer className="px-6 py-4 text-sm text-slate-500 border-t border-slate-100">
          <a href="/privacy-policy" className="hover:text-violet-700 transition">Privacy Policy</a>
          <span className="mx-2">·</span>
          <span>© {new Date().getFullYear()} Costasis</span>
        </footer>
      </div>
      <Analytics />
    </div>
  );
}
export default App;
