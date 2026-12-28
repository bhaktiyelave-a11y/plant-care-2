import { useState } from "react";
import { ArrowRight, Droplets, Leaf, ScanSearch } from "lucide-react";
import { MEDIA_ASSETS } from "../data/library";
import { BrandLogo } from "./BrandLogo";
import { BotanicalIllustration } from "./BotanicalVisuals";

interface OnboardingScreenProps {
  onFinish: () => void;
}

const SLIDES = [
  {
    id: "welcome",
    kicker: "01. Your Personal Conservatory",
    title: "Welcome to Plant Care",
    description:
      "Organize every houseplant, balcony flower, and kitchen herb in one calm botanical space designed for healthier daily habits.",
    image: MEDIA_ASSETS.monstera,
    illustration: "monstera" as const,
    icon: Leaf,
    accent: "bg-[#EAF2EC] text-[#1B4D3E]",
  },
  {
    id: "reminders",
    kicker: "02. Gentle Daily Rhythm",
    title: "Smart Watering and Fertilization Reminders",
    description:
      "Track watering frequency, upcoming feedings, and overdue tasks with clear schedules and timely care notifications.",
    image: MEDIA_ASSETS.peaceLily,
    illustration: "lily" as const,
    icon: Droplets,
    accent: "bg-[#FDF8E7] text-[#A87A14]",
  },
  {
    id: "detection",
    kicker: "03. Leaf Health Guidance",
    title: "AI-Based Plant Disease Detection",
    description:
      "Snap or upload a clear leaf photograph to detect signs of stress, identify likely causes, and receive practical treatment steps.",
    image: MEDIA_ASSETS.rosePink,
    illustration: "rose" as const,
    icon: ScanSearch,
    accent: "bg-[#FDF3F6] text-[#C24E70]",
  },
];

export function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const current = SLIDES[step];
  const Icon = current.icon;
  const isLast = step === SLIDES.length - 1;

  return (
    <div className="min-h-screen bg-[#F4F8F4] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={onFinish}
          className="px-4 py-2 text-sm font-medium text-[#4D6657] hover:text-[#1B4D3E] transition-colors cursor-pointer min-h-[44px]"
        >
          Skip
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 pb-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center animate-fade-up" key={current.id}>
          <div className="relative aspect-[4/3] w-full rounded-3xl overflow-hidden bg-white border border-[#DCE7DF]">
            <img
              src={current.image}
              alt={current.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="hidden">
              <BotanicalIllustration variant={current.illustration} />
            </div>
          </div>

          <div className="flex flex-col items-start">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${current.accent}`}>
              <Icon className="w-6 h-6" strokeWidth={1.8} />
            </div>
            <p className="mt-5 text-sm font-medium text-[#4D6657]">
              {current.kicker}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#14261C] leading-tight text-balance">
              {current.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#4D6657] leading-relaxed max-w-xl">
              {current.description}
            </p>

            {/* Progress indicators */}
            <div className="mt-8 flex items-center gap-2" role="tablist" aria-label="Onboarding steps">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === step}
                  aria-label={`Go to step ${idx + 1}: ${s.title}`}
                  onClick={() => setStep(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === step ? "w-8 bg-[#1B4D3E]" : "w-2.5 bg-[#C8D9CE] hover:bg-[#9ACBA8]"
                  }`}
                />
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => (isLast ? onFinish() : setStep((prev) => prev + 1))}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#1B4D3E] text-white font-medium text-sm hover:bg-[#143B2F] transition-colors cursor-pointer min-h-[48px]"
              >
                {isLast ? "Get Started" : "Next"}
                <ArrowRight className="w-4 h-4" />
              </button>
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((prev) => prev - 1)}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl border border-[#DCE7DF] bg-white text-[#1B4D3E] font-medium text-sm hover:bg-[#EAF2EC] transition-colors cursor-pointer min-h-[48px]"
                >
                  Back
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
