import { useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { BrandLogo } from "./BrandLogo";

interface PWAInstallButtonProps {
  variant?: "sidebar" | "compact" | "row";
}

export function PWAInstallButton({ variant = "sidebar" }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === "compact" ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          aria-label="Install Plant Care App"
          className="p-2 rounded-xl text-[#1B4D3E] hover:bg-[#EAF2EC] min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
        >
          <Download className="w-4.5 h-4.5" />
        </button>
      ) : variant === "row" ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] flex items-center justify-center shrink-0">
              <Smartphone className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#14261C]">Install App</p>
              <p className="text-xs text-[#4D6657] mt-0.5">
                Add PLANT CARE to your Android, iPhone, or desktop home screen.
              </p>
            </div>
          </div>
          <Download className="w-4.5 h-4.5 text-[#1B4D3E] shrink-0" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[#EAF2EC] text-[#1B4D3E] hover:bg-[#DCEAE0] transition-colors cursor-pointer min-h-[40px] mb-1.5"
        >
          <Download className="w-4 h-4 shrink-0" />
          Install App
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Plant Care App"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h2 className="font-display text-2xl font-semibold text-[#14261C]">
              Install PLANT CARE
            </h2>
            <p className="mt-1.5 text-sm text-[#4D6657] leading-relaxed">
              Add PLANT CARE to your home screen so it opens full-screen like a native mobile app with offline access.
            </p>

            <div className="mt-5 space-y-3 text-sm text-[#2D4739]">
              {isIOS ? (
                <div className="p-4 rounded-2xl bg-[#F4F8F4] border border-[#DCE7DF] space-y-2">
                  <p className="font-semibold text-[#1B4D3E] flex items-center gap-2">
                    <Share className="w-4 h-4" />
                    iPhone / iPad (Safari)
                  </p>
                  <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed">
                    <li>Tap the <strong>Share</strong> button in the Safari toolbar.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> to launch PLANT CARE from your home screen.</li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-2xl bg-[#F4F8F4] border border-[#DCE7DF] space-y-2">
                    <p className="font-semibold text-[#1B4D3E]">Android (Chrome)</p>
                    <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed">
                      <li>Open this app in Google Chrome on your phone.</li>
                      <li>Tap the <strong>⋮ menu</strong> in the top-right corner.</li>
                      <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                    </ol>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#F4F8F4] border border-[#DCE7DF] space-y-2">
                    <p className="font-semibold text-[#1B4D3E]">iPhone / iPad (Safari)</p>
                    <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed">
                      <li>Tap the <strong>Share</strong> button in Safari.</li>
                      <li>Select <strong>Add to Home Screen</strong> and tap <strong>Add</strong>.</li>
                    </ol>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full py-3 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
