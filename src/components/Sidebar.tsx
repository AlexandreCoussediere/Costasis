
import {
  House,
  BookOpen,
  ChartNoAxesCombined,
  Settings,
  Sparkles,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const navigation = [
    { label: "Accueil", icon: House, page: "dashboard" },
    { label: "Mes cours", icon: BookOpen, page: "courses" },
    {
      label: "Progression",
      icon: ChartNoAxesCombined,
      page: "progress",
    },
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

      <p className="text-xs font-bold text-slate-400 uppercase mb-4">
        Menu principal
      </p>

      <nav className="space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.page;

          return (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${
                isActive
                  ? "bg-violet-50 text-violet-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon size={20} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto">
        <button
          onClick={() => onNavigate("settings")}
          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 text-slate-600"
        >
          <Settings size={20} />
          Paramètres
        </button>

        <div className="mt-5 p-4 bg-violet-50 rounded-2xl">
          <Sparkles className="text-violet-600 mb-2" />
          <p className="font-bold text-sm">Continue à progresser !</p>
          <p className="text-xs text-slate-500 mt-1">
            Chaque révision compte.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
