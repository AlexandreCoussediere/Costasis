
import { Plus } from "lucide-react";

interface HeaderProps {
  onNewCourse: () => void;
}

function Header({ onNewCourse }: HeaderProps) {
  return (
    <header className="flex flex-col items-start pt-10 mb-10 gap-6 pl-10">
      <div className="text-left">
        <p className="text-sm text-slate-500">
          🎄 Ton espace de révision 🎄
        </p>

        <h1 className="text-3xl font-extrabold mt-2">
          Bonjour et bienvenue ! 👋🎅🏻👋
        </h1>
      </div>

      <div className="flex flex-row items-center justify-start gap-3 flex-wrap">
        <button
          type="button"
          onClick={onNewCourse}
          className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center justify-center gap-2 font-semibold transition"
        >
          <Plus size={18} aria-hidden="true" />
          Nouveau
        </button>
      </div>
    </header>
  );
}

export default Header;
