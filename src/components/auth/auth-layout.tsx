import Link from "next/link";
import type { ReactNode } from "react";

const GOOGLE_PLAY_URL =
  "https://play.google.com/store/apps/details?id=com.dignitestudios.nexahome&hl=en";
const APP_STORE_URL =
  "https://apps.apple.com/us/app/nexahome-app/id6769668269";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="w-full min-h-screen bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-[700px_1fr] w-full overflow-hidden shadow-2xl h-screen bg-white">
        {/* LEFT PANEL */}
        <div className="hidden lg:flex bg-[#005864] relative flex-col items-center justify-between text-center px-8 py-10">
          {/* Glow circles */}
          <div className="pointer-events-none absolute w-[900px] h-[650px] bg-[radial-gradient(ellipse,rgba(215,223,35,0.18)_0%,transparent_50%)] bottom-[-180px]" />

          {/* Brand */}
          <div className="relative z-10 flex flex-1 items-center justify-center">
            <img
              src="/asset/authLogo.png"
              alt="BrandMark"
              className="w-[300px]"
            />
          </div>

          <div className="relative z-10 flex w-full flex-col items-center">
            {/* Homeowner sign-up link */}
            <p className="mb-4 text-sm text-white/90 font-normal leading-relaxed">
              Click here if you want to sign up as an homeowner
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
              {/* Apple App Store */}
              <Link
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-black/80 hover:bg-black text-white border border-white/15 transition-all shadow-md hover:scale-[1.02] active:scale-[0.98] w-full sm:w-auto min-w-[150px]"
              >
                <svg
                  className="w-6 h-6 fill-current shrink-0"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.85-.9.04-1.98.6-2.61 1.34-.55.63-1.03 1.66-.9 2.69 1.01.08 2.02-.49 2.59-1.18z" />
                </svg>
                <div className="flex flex-col text-left leading-tight ">
                  <span className="text-[10px] font-normal uppercase tracking-wider text-white/80">
                    Download on the
                  </span>
                  <span className="text-[14px] font-semibold tracking-tight text-white">
                    App Store
                  </span>
                </div>
              </Link>

              {/* Google Play Store */}
              <Link
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-black/80 hover:bg-black text-white border border-white/15 transition-all shadow-md hover:scale-[1.02] active:scale-[0.98] w-full sm:w-auto min-w-[150px]"
              >
                <svg
                  className="w-6 h-6 shrink-0"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M3.609 1.814L13.792 12 3.61 22.186a1.91 1.91 0 0 1-.22-.916V2.73c0-.336.082-.647.22-.916z"
                    fill="#00E676"
                  />
                  <path
                    d="M17.207 8.586l-3.415 3.414 3.415 3.414 3.84-2.178c1.096-.622 1.096-1.636 0-2.257l-3.84-2.393z"
                    fill="#FFD600"
                  />
                  <path
                    d="M3.609 1.814l10.183 10.186 3.415-3.414L5.42 1.353C4.693.94 3.99 1.134 3.609 1.814z"
                    fill="#00B0FF"
                  />
                  <path
                    d="M3.609 22.186c.381.68 1.084.874 1.811.461l11.787-7.233-3.415-3.414L3.609 22.186z"
                    fill="#FF3D00"
                  />
                </svg>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-[10px] font-normal uppercase tracking-wider text-white/80">
                    Get it on
                  </span>
                  <span className="text-[14px] font-semibold tracking-tight text-white">
                    Google Play
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-white flex items-center justify-center p-10 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

