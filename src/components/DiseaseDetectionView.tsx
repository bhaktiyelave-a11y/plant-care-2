import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  History,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  ScanSearch,
  Trash2,
} from "lucide-react";
import type { DiseaseScanResult, Plant } from "../types/plant";
import { formatReadableDate } from "../utils/plantLogic";

interface DiseaseDetectionViewProps {
  plants: Plant[];
  history: DiseaseScanResult[];
  preselectedPlantId?: string | null;
  onSaveResult: (result: DiseaseScanResult) => void;
  onDeleteHistoryItem: (id: string) => void;
}

export function DiseaseDetectionView({
  plants,
  history,
  preselectedPlantId,
  onSaveResult,
  onDeleteHistoryItem,
}: DiseaseDetectionViewProps) {
  const [tab, setTab] = useState<"scan" | "history">("scan");
  const [selectedPlantId, setSelectedPlantId] = useState<string>(preselectedPlantId || "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<DiseaseScanResult | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setActiveResult(null);

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (JPEG, PNG, or WebP).");
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setErrorMsg("Please choose an image smaller than 7 MB.");
      return;
    }

    setMimeType(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setActiveResult(null);
    setErrorMsg(null);
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const handleDetectDisease = async () => {
    if (!previewUrl) {
      setErrorMsg("Please capture or upload a plant leaf photograph first.");
      return;
    }
    setAnalyzing(true);
    setErrorMsg(null);

    try {
      const linkedPlant = plants.find((p) => p.id === selectedPlantId);
      const response = await fetch("/api/detect-disease", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: previewUrl,
          mimeType,
          plantHint: linkedPlant?.name || "",
        }),
      });

      const data = (await response.json()) as {
        result?: Omit<DiseaseScanResult, "id" | "imageUrl" | "scannedAt" | "plantId">;
        error?: string;
      };

      if (!response.ok || !data.result) {
        setErrorMsg(
          data.error || "Unable to analyze the image right now. Please try again shortly.",
        );
        return;
      }

      const fullResult: DiseaseScanResult = {
        id: `scan-${Date.now()}`,
        plantId: selectedPlantId || undefined,
        imageUrl: previewUrl,
        scannedAt: new Date().toISOString(),
        ...data.result,
      };
      setActiveResult(fullResult);
      onSaveResult(fullResult);
    } catch {
      setErrorMsg(
        "Could not connect to the disease detection service. Please check your connection and try again.",
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const statusStyle = (status: DiseaseScanResult["healthStatus"]) => {
    if (status === "Healthy") return "bg-[#EAF2EC] text-[#1B4D3E]";
    if (status === "Needs Attention") return "bg-[#FDF8E7] text-[#A87A14]";
    if (status === "Diseased") return "bg-[#FDF3F6] text-[#C24E70]";
    return "bg-[#F1F5F2] text-[#4D6657]";
  };

  const renderResultCard = (result: DiseaseScanResult) => (
    <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden animate-fade-up">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-4 bg-[#EAF2EC] aspect-[4/3] lg:aspect-auto lg:h-full">
          <img
            src={result.imageUrl}
            alt={result.plantName}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-8 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#4D6657]">
                {result.plantName}
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{formatReadableDate(result.scannedAt.slice(0, 10))}</span>
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#14261C]">
                {result.diseaseName}
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <span className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${statusStyle(result.healthStatus)}`}>
                {result.healthStatus}
              </span>
              {result.confidence > 0 && result.healthStatus !== "Unclear" && (
                <span className="text-sm font-semibold text-[#14261C] tabular-nums">
                  {result.confidence}% confidence
                </span>
              )}
            </div>
          </div>

          {result.healthStatus === "Unclear" || !result.isPlantImage ? (
            <div className="p-4 rounded-2xl bg-[#FDF8E7] text-[#6F520F] text-sm space-y-1.5">
              <p className="font-semibold">Clearer photo needed</p>
              <p>{result.summary || "We could not clearly evaluate a plant leaf from this image. Please retake a bright, focused close-up photo of the affected leaf."}</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-[#355444] leading-relaxed">{result.summary}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-[#EAF2EC] pt-5">
                {result.symptoms.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#14261C] mb-2">Symptoms</h3>
                    <ul className="space-y-1.5 text-sm text-[#4D6657] list-disc list-inside">
                      {result.symptoms.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.possibleCauses.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#14261C] mb-2">Possible Causes</h3>
                    <ul className="space-y-1.5 text-sm text-[#4D6657] list-disc list-inside">
                      {result.possibleCauses.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.recommendedTreatment.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1B4D3E] mb-2">Recommended Treatment</h3>
                    <ul className="space-y-1.5 text-sm text-[#355444] list-disc list-inside">
                      {result.recommendedTreatment.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.preventionMethods.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#14261C] mb-2">Prevention Methods</h3>
                    <ul className="space-y-1.5 text-sm text-[#4D6657] list-disc list-inside">
                      {result.preventionMethods.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {result.careTip && (
                <div className="p-4 rounded-2xl bg-[#EAF2EC] text-[#1B4D3E] text-sm flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>
                    <span className="font-semibold">Care tip: </span>
                    {result.careTip}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14261C]">
            Plant Disease Detection
          </h1>
          <p className="mt-1 text-sm text-[#4D6657]">
            Upload a photo of your plant leaf to check its health.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EAF2EC]" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "scan"}
            onClick={() => setTab("scan")}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[40px] ${
              tab === "scan" ? "bg-white text-[#14261C] shadow-xs" : "text-[#4D6657]"
            }`}
          >
            Scan Leaf
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            onClick={() => setTab("history")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[40px] ${
              tab === "history" ? "bg-white text-[#14261C] shadow-xs" : "text-[#4D6657]"
            }`}
          >
            <History className="w-4 h-4" />
            History ({history.length})
          </button>
        </div>
      </div>

      {tab === "scan" ? (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE7DF] rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Image capture & preview area */}
              <div className="lg:col-span-6">
                {previewUrl ? (
                  <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#EAF2EC] border border-[#DCE7DF]">
                    <img
                      src={previewUrl}
                      alt="Selected leaf preview for disease analysis"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[4/3] w-full rounded-2xl border-2 border-dashed border-[#C7D9CC] bg-[#F4F8F4] flex flex-col items-center justify-center text-center p-6">
                    <ScanSearch className="w-10 h-10 text-[#1B4D3E] mb-3" strokeWidth={1.6} />
                    <p className="text-base font-medium text-[#14261C]">
                      Ready for a leaf close-up
                    </p>
                    <p className="mt-1 text-sm text-[#4D6657] max-w-xs">
                      Place the leaf in soft daylight against a clean background for the most accurate analysis.
                    </p>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="lg:col-span-6 space-y-5">
                <div>
                  <label htmlFor="scan-plant-select" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Link to one of your plants (optional)
                  </label>
                  <select
                    id="scan-plant-select"
                    value={selectedPlantId}
                    onChange={(e) => setSelectedPlantId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm min-h-[44px]"
                  >
                    <option value="">Identify automatically</option>
                    {plants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelected}
                  className="sr-only"
                  aria-label="Capture leaf photo with camera"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelected}
                  className="sr-only"
                  aria-label="Upload leaf photo from gallery"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#DCE7DF] bg-[#EAF2EC] text-[#1B4D3E] text-sm font-medium hover:bg-[#DCEAE0] transition-colors cursor-pointer min-h-[48px]"
                  >
                    <Camera className="w-4 h-4" />
                    Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#DCE7DF] bg-white text-[#14261C] text-sm font-medium hover:bg-[#F4F8F4] transition-colors cursor-pointer min-h-[48px]"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Upload from Gallery
                  </button>
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-[#FDF3F6] text-[#C24E70] text-sm flex items-start gap-2" role="alert">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDetectDisease}
                    disabled={analyzing || !previewUrl}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] disabled:opacity-50 transition-colors cursor-pointer min-h-[48px]"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing Leaf...
                      </>
                    ) : (
                      <>
                        <ScanSearch className="w-4 h-4" />
                        Detect Disease
                      </>
                    )}
                  </button>
                  {previewUrl && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-xl border border-[#DCE7DF] text-sm font-medium text-[#4D6657] hover:text-[#14261C] cursor-pointer min-h-[48px]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Clear
                    </button>
                  )}
                </div>

                <p className="text-xs text-[#6B8275]">
                  Powered by real-time vision analysis. No placeholder or randomized disease results are ever shown.
                </p>
              </div>
            </div>
          </div>

          {activeResult && renderResultCard(activeResult)}
        </div>
      ) : history.length === 0 ? (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl p-12 text-center">
          <History className="w-8 h-8 text-[#4A9D68] mx-auto mb-3" />
          <p className="text-base font-medium text-[#14261C]">No saved disease scans yet</p>
          <p className="mt-1 text-sm text-[#4D6657]">
            Scan a leaf photograph to record health assessments here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => (
            <div key={item.id} className="relative">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => onDeleteHistoryItem(item.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#C24E70] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove record
                </button>
              </div>
              {renderResultCard(item)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
