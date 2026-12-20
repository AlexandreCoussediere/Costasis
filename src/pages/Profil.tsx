import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Clock,
  Target,
  CheckCircle2,
  Headphones,
  Layers,
  Music,
  EyeOff,
  FileText,
} from "lucide-react";

export default function Profil() {
  return (
    <div className="max-w-7xl mx-auto pb-12">
      {/* HEADER */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-violet-600 mb-2">
          TON APPRENTISSAGE
        </p>

        <h1 className="text-3xl font-extrabold">
          Ton profil
        </h1>

        <p className="text-slate-500 mt-2">
          Suis tes efforts et mesure tes progrès.
        </p>
      </div>
    </div>
  );
}