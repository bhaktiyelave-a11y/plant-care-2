import { useEffect } from "react";
import { MEDIA_ASSETS } from "../data/library";
import { BrandLogo } from "./BrandLogo";

interface SplashScreenProps {
  onContinue: () => void;
}

export function SplashScreen({ onContinue }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onContinue, 1750);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center bg-[#F4F8F4] px-6"
      data-testid="splash-screen"
    >
      <img
        src={MEDIA_ASSETS.heroBg}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-90"
      />
      <div className="absolute inset-0 bg-white/45" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center text-center animate-fade-up max-w-md">
        <BrandLogo size="lg" showWordmark={false} />
        <h1 className="mt-6 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#1B4D3E]">
          PLANT CARE
        </h1>
        <p className="mt-3 text-base sm:text-lg text-[#355444] font-medium">
          Grow Healthy Plants, Naturally.
        </p>

        <div className="mt-10 w-44 h-1.5 rounded-full bg-[#DCE7DF] overflow-hidden">
          <div className="h-full w-full bg-[#1B4D3E] rounded-full animate-splash-bar" />
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="mt-8 text-sm font-medium text-[#1B4D3E] underline underline-offset-4 hover:text-[#2F7D63] transition-colors cursor-pointer"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
