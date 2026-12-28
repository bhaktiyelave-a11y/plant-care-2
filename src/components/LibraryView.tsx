import { useState } from "react";
import { Plus, Search, X } from "lucide-react";
import type { LibraryPlant, PlantCategory } from "../types/plant";
import { PLANT_CATEGORIES, PLANT_LIBRARY } from "../data/library";
import { filterLibraryPlants } from "../utils/plantLogic";
import { BotanicalIllustration, PlantPhoto } from "./BotanicalVisuals";

interface LibraryViewProps {
  onAddToMyPlants: (plant: LibraryPlant) => void;
}

export function LibraryView({ onAddToMyPlants }: LibraryViewProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<PlantCategory | "All">("All");
  const [activePlant, setActivePlant] = useState<LibraryPlant | null>(null);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  const filtered = filterLibraryPlants(PLANT_LIBRARY, search, category);

  const handleAdd = (plant: LibraryPlant) => {
    onAddToMyPlants(plant);
    setAddedBanner(`Added "${plant.name}" to My Plants.`);
    setActivePlant(null);
    window.setTimeout(() => setAddedBanner(null), 3500);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#14261C]">Plant Library</h1>
        <p className="mt-1 text-sm text-[#4D6657]">
          Explore care guides across indoor, outdoor, flowering, medicinal, vegetable, and succulent species.
        </p>
      </div>

      {addedBanner && (
        <div className="p-3.5 rounded-2xl bg-[#EAF2EC] text-[#1B4D3E] text-sm font-medium" role="status">
          {addedBanner}
        </div>
      )}

      <div className="space-y-3">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plant name, botanical name, or care traits..."
            aria-label="Search plant library"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 min-h-[44px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Plant categories">
          {(["All", ...PLANT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
                category === cat
                  ? "bg-[#1B4D3E] text-white"
                  : "bg-white border border-[#DCE7DF] text-[#4D6657] hover:text-[#14261C]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl p-12 text-center">
          <p className="text-base font-medium text-[#14261C]">No plants found</p>
          <p className="mt-1 text-sm text-[#4D6657]">Try a different search term or category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((plant) => (
            <article
              key={plant.id}
              className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden flex flex-col hover:border-[#9ACBA8] transition-colors"
            >
              <button
                type="button"
                onClick={() => setActivePlant(plant)}
                className="aspect-[4/3] w-full overflow-hidden bg-[#EAF2EC] text-left cursor-pointer"
                aria-label={`Read care guide for ${plant.name}`}
              >
                {plant.photoUrl ? (
                  <PlantPhoto
                    src={plant.photoUrl}
                    alt={plant.name}
                    fallbackKey={plant.illustrationKey}
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <BotanicalIllustration variant={plant.illustrationKey} className="w-full h-full object-cover" />
                )}
              </button>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#4D6657]">
                  {plant.category}
                  <span aria-hidden="true"> · </span>
                  {plant.sunlightRequirements}
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[#14261C]">
                  {plant.name}
                </h2>
                <p className="mt-1.5 text-sm text-[#4D6657] line-clamp-2 flex-1">
                  {plant.description}
                </p>
                <div className="mt-4 pt-3.5 border-t border-[#EAF2EC] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActivePlant(plant)}
                    className="text-sm font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
                  >
                    Care Guide
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdd(plant)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAF2EC] text-[#1B4D3E] text-xs font-semibold hover:bg-[#1B4D3E] hover:text-white transition-colors cursor-pointer min-h-[36px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {activePlant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${activePlant.name} care guide`}
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-[#EAF2EC] px-6 py-4 flex items-center justify-between z-10">
              <div>
                <p className="text-xs text-[#4D6657]">{activePlant.category}</p>
                <h2 className="font-display text-2xl font-semibold text-[#14261C]">
                  {activePlant.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePlant(null)}
                aria-label="Close care guide"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-[16/9] w-full overflow-hidden bg-[#EAF2EC]">
              {activePlant.photoUrl ? (
                <PlantPhoto
                  src={activePlant.photoUrl}
                  alt={activePlant.name}
                  fallbackKey={activePlant.illustrationKey}
                />
              ) : (
                <BotanicalIllustration variant={activePlant.illustrationKey} />
              )}
            </div>

            <div className="p-6 space-y-5">
              <p className="text-sm italic text-[#4D6657]">{activePlant.scientificName}</p>
              <p className="text-sm text-[#14261C] leading-relaxed">{activePlant.description}</p>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#EAF2EC] pt-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-[#4D6657]">Water Requirements</dt>
                  <dd className="mt-1 text-[#14261C]">{activePlant.waterRequirements}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#4D6657]">Sunlight Requirements</dt>
                  <dd className="mt-1 text-[#14261C]">{activePlant.sunlightRequirements}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#4D6657]">Soil Requirements</dt>
                  <dd className="mt-1 text-[#14261C]">{activePlant.soilRequirements}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#4D6657]">Fertilizer Requirements</dt>
                  <dd className="mt-1 text-[#14261C]">{activePlant.fertilizerRequirements}</dd>
                </div>
              </dl>

              <div className="border-t border-[#EAF2EC] pt-4">
                <h3 className="text-sm font-semibold text-[#14261C] mb-2">Common Diseases</h3>
                <ul className="space-y-1 text-sm text-[#4D6657] list-disc list-inside">
                  {activePlant.commonDiseases.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#EAF2EC] pt-4">
                <h3 className="text-sm font-semibold text-[#1B4D3E] mb-2">Care Instructions</h3>
                <ul className="space-y-1.5 text-sm text-[#355444] list-disc list-inside">
                  {activePlant.careInstructions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActivePlant(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleAdd(activePlant)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
                >
                  <Plus className="w-4 h-4" />
                  Add to My Plants
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
