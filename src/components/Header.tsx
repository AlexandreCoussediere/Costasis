
import { Plus } from "lucide-react";

interface HeaderProps {
  onNewCourse: () => void;
}

function Header({ onNewCourse }: HeaderProps) {
  return (
    <header className="flex justify-between items-center mb-10">
      <div>
        <p className="text-sm text-slate-500">
          Ton espace de révision
        </p>

        <h1 className="text-3xl font-extrabold mt-1">
          Bonjour et bienvenue ! 👋
        </h1>
      </div>

      <button
        type="button"
        onClick={onNewCourse}
        className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold"
      >
        <Plus size={18} aria-hidden="true" />
        Nouveau
      </button>
    </header>
  );
}

export default Header;