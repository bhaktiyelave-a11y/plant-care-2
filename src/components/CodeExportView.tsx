import { useMemo, useState } from "react";
import { Check, Code2, Copy, Download } from "lucide-react";
import type {
  CodeExportFormat,
  FertilizerSchedule,
  Plant,
  WateringSchedule,
} from "../types/plant";
import { generateCodeFile } from "../utils/codeGenerator";
import { triggerFileDownload } from "../utils/storage";

interface CodeExportViewProps {
  plants: Plant[];
  wateringSchedules: WateringSchedule[];
  fertilizerSchedules: FertilizerSchedule[];
}

const FORMAT_OPTIONS: {
  id: CodeExportFormat;
  label: string;
  extension: string;
  description: string;
}[] = [
  {
    id: "typescript",
    label: "TypeScript",
    extension: ".ts",
    description: "Typed plant care config and watering helper function.",
  },
  {
    id: "json",
    label: "JSON Data",
    extension: ".json",
    description: "Portable structured record of plants and schedules.",
  },
  {
    id: "html",
    label: "HTML Care Sheet",
    extension: ".html",
    description: "Standalone printable care guide webpage.",
  },
  {
    id: "arduino",
    label: "Arduino / ESP32",
    extension: ".ino",
    description: "Soil moisture sensor sketch calibrated for your plant.",
  },
  {
    id: "ics",
    label: "Calendar Events",
    extension: ".ics",
    description: "Recurring watering and fertilizer calendar import file.",
  },
  {
    id: "expo-guide",
    label: "Expo Mobile Guide",
    extension: ".md",
    description: "React Native folder tree, install steps, .env, and Android testing guide.",
  },
  {
    id: "backend-schema",
    label: "DB Schema Blueprint",
    extension: ".ts",
    description: "Firestore & MongoDB schemas for users, plants, scans, and admin.",
  },
];

export function CodeExportView({
  plants,
  wateringSchedules,
  fertilizerSchedules,
}: CodeExportViewProps) {
  const [format, setFormat] = useState<CodeExportFormat>("typescript");
  const [scope, setScope] = useState<string>("all");
  const [includeComments, setIncludeComments] = useState(true);
  const [includeSensorThresholds, setIncludeSensorThresholds] = useState(true);
  const [copied, setCopied] = useState(false);

  const selectedPlants = useMemo(() => {
    if (scope === "all") return plants;
    const found = plants.find((p) => p.id === scope);
    return found ? [found] : plants;
  }, [plants, scope]);

  const generated = useMemo(
    () =>
      generateCodeFile({
        format,
        plants: selectedPlants,
        wateringSchedules,
        fertilizerSchedules,
        includeComments,
        includeSensorThresholds,
      }),
    [format, selectedPlants, wateringSchedules, fertilizerSchedules, includeComments, includeSensorThresholds],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Safe fallback
    }
  };

  const handleDownload = () => {
    triggerFileDownload(generated.filename, generated.content, generated.mimeType);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14261C]">Code File Generator</h1>
          <p className="mt-1 text-sm text-[#4D6657]">
            Turn your plant collection and schedules into ready-to-use downloadable code files.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-[#14261C] text-sm font-medium hover:bg-[#EAF2EC] cursor-pointer min-h-[44px]"
          >
            {copied ? <Check className="w-4 h-4 text-[#1B4D3E]" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied" : "Copy Code"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            Download File
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls panel */}
        <div className="lg:col-span-4 bg-white border border-[#DCE7DF] rounded-3xl p-6 space-y-5">
          <div>
            <label htmlFor="export-scope" className="block text-sm font-medium text-[#14261C] mb-1.5">
              Source Plants
            </label>
            <select
              id="export-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm min-h-[44px]"
            >
              <option value="all">All Plants ({plants.length})</option>
              {plants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-[#14261C]">File Format</p>
            <div className="space-y-2">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                    format === opt.id
                      ? "bg-[#EAF2EC] border-[#1B4D3E]"
                      : "bg-white border-[#DCE7DF] hover:bg-[#F9FCF9]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#14261C]">{opt.label}</span>
                    <span className="font-mono text-xs text-[#4D6657]">{opt.extension}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4D6657]">{opt.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#EAF2EC] pt-4 space-y-3">
            <label className="flex items-center gap-2.5 text-sm text-[#14261C] cursor-pointer">
              <input
                type="checkbox"
                checked={includeComments}
                onChange={(e) => setIncludeComments(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1B4D3E]"
              />
              Include header comments
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#14261C] cursor-pointer">
              <input
                type="checkbox"
                checked={includeSensorThresholds}
                onChange={(e) => setIncludeSensorThresholds(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1B4D3E]"
              />
              Include moisture thresholds
            </label>
          </div>
        </div>

        {/* Code preview */}
        <div className="lg:col-span-8 bg-[#0E2920] border border-[#1B4D3E] rounded-3xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-[#DCEBE2] font-mono truncate">
              <Code2 className="w-4 h-4 text-[#9ACBA8] shrink-0" />
              <span className="truncate">{generated.filename}</span>
            </div>
            <span className="text-xs text-[#9ACBA8] font-mono tabular-nums whitespace-nowrap">
              {generated.content.split("\n").length} lines
            </span>
          </div>
          <pre className="p-5 overflow-x-auto max-h-[600px] overflow-y-auto font-mono text-xs sm:text-[13px] leading-relaxed text-[#E7F2EC]">
            <code>{generated.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
