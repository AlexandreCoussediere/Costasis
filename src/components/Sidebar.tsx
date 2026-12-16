import {
  House,
  BookOpen,
  ChartNoAxesCombined,
  Settings,
  Sparkles,
  Mic,
  Layers,
  Folder,
  FileText,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const navigation = [
    { label: "Accueil", icon: House, page: "dashboard" },
    { label: "Mes définitions", icon: BookOpen, page: "courses" },
    { label: "Dossiers", icon: Folder, page: "folders" },
    { label: "Mes flashcards", icon: Layers, page: "my-flashcards" },
    { label: "Mes textes", icon: FileText, page: "texts" },
    {
      label: "Progression",
      icon: ChartNoAxesCombined,
      page: "progress",
    },
    { label: "Mes podcasts", icon: Mic, page: "podcast" }, // Icône Mic et correction du nom de la page
  ];

  return (
    <aside className="hidden md:flex w-64 bg-white border-r border-slate-100 p-6 flex-col shrink-0">
      <div className="flex items-center mb-12">
        <img
          src="/Costasis_logo.svg"
          alt="Costasis"
          className="h-32 w-auto object-contain"
        />
      </div>

      <p
        id="main-navigation-label"
        className="text-xs font-bold text-slate-400 uppercase mb-4"
      >
        Menu principal
      </p>

      <nav
        aria-labelledby="main-navigation-label"
        className="space-y-2"
      >
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.page;

          return (
            <button
              key={item.page}
              type="button"
              onClick={() => onNavigate(item.page)}
              aria-current={isActive ? "page" : undefined}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${
                isActive
                  ? "bg-violet-50 text-violet-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto">
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          aria-current={activePage === "settings" ? "page" : undefined}
          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 text-slate-600"
        >
          <Settings size={20} aria-hidden="true" />
          Paramètres
        </button>

        <div className="mt-5 p-4 bg-violet-50 rounded-2xl">
          <Sparkles
            className="text-violet-600 mb-2"
            aria-hidden="true"
          />

          <p className="font-bold text-sm">
            Continue à progresser !
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Chaque révision compte.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;