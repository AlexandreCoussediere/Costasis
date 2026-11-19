
import {
  Palette,
  Database,
  Info,
  ExternalLink,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
} from "lucide-react";

export type ThemeMode = "light" | "dark" | "system";

interface SettingsProps {
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
}

function Settings({
  theme,
  onThemeChange,
  onExport,
  onImportFile,
}: SettingsProps) {
  const themes = [
    { id: "light" as const, label: "Clair", icon: Sun },
    { id: "dark" as const, label: "Sombre", icon: Moon },
    { id: "system" as const, label: "Appareil", icon: Monitor },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportFile(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold mb-2">Paramètres</h1>
        <p className="text-slate-500">
          Personnalise ton expérience Costasis.
        </p>
      </div>

      {/* Apparence */}
      <section className="bg-white rounded-2xl p-6 border border-slate-100">
        <div className="flex items-center gap-3 mb-3">
          <Palette className="text-violet-600" size={22} />
          <h2 className="text-xl font-bold">Apparence</h2>
        </div>

        <p className="text-sm text-slate-500 mb-5">
          Choisis le thème de ton application.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themes.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onThemeChange(id)}
              aria-pressed={theme === id}
              className={`theme-option ${
                theme === id ? "theme-option-active" : ""
              }`}
            >
              <Icon size={22} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Gestion des données */}
      <section className="bg-white rounded-2xl p-6 border border-slate-100">
        <div className="flex items-center gap-3 mb-3">
          <Database className="text-violet-600" size={22} />
          <h2 className="text-xl font-bold">Gestion des données</h2>
        </div>

        <p className="text-sm text-slate-500 mb-5">
          Sauvegarde et restaure tes données Costasis.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onExport}
            className="flex-1 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-semibold transition"
          >
            <Download size={20} />
            Exporter les données
          </button>

          <label className="flex-1 flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold cursor-pointer transition">
            <Upload size={20} />
            Importer des données
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>
      </section>

      
      {/* À propos */}
      <section className="bg-white rounded-2xl p-6 border border-slate-100">
        <div className="flex items-center gap-3 mb-3">
          <Info className="text-violet-600" size={22} />
          <h2 className="text-xl font-bold">À propos</h2>
        </div>

        <p className="text-sm text-slate-500 mb-3">
          Costasis est une application dédiée à la révision et à
          la mémorisation de définitions.
        </p>

        <p className="text-sm text-slate-500 mb-4">
          Grâce aux flashcards, à la méthode du masquage et au
          suivi de progression, Costasis t`&apos;`accompagne dans ton
          apprentissage.
        </p>

        <a
          href="https://www.github.com/AlexandreCoussediere"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-violet-700 font-semibold hover:text-violet-900 transition"
        >
          <ExternalLink size={20} />
          Voir le profil GitHub du developpeur
        </a>
      </section>
    </div>
  );
}

export default Settings;
