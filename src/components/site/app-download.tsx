import { QRCodeSVG } from "qrcode.react";
import { RiAndroidLine, RiDownloadLine } from "@remixicon/react";

export const apkUrl =
  process.env.NEXT_PUBLIC_ANDROID_APK_URL ||
  "https://github.com/ronak-kumar-sing/student-nest-mobile/releases/download/v1.0.0-preview.20261219/Student-Nest-Android-preview.apk";

export function AppDownload() {
  return (
    <section
      id="download"
      aria-labelledby="app-heading"
      className="grid items-center gap-6 rounded-3xl bg-midnight px-5 py-8 text-white sm:px-9 md:grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_auto] lg:gap-9"
    >
      <div className="flex items-center gap-4">
        <RiAndroidLine className="hidden size-12 shrink-0 text-sun sm:block" aria-hidden />
        <div>
          <h2 id="app-heading" className="text-2xl font-semibold tracking-tight">
            Take Student Nest with you
          </h2>
          <p className="mt-1 text-sm text-white/80">
            Save rooms, view locations and negotiate rent with owners on Android.
          </p>
        </div>
      </div>
      <div className="w-full min-[390px]:w-fit">
        <a
          href={apkUrl}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-sun px-3 text-sm font-semibold text-midnight transition-colors hover:bg-[#ffda77] focus-visible:ring-2 focus-visible:ring-white min-[375px]:px-5 min-[375px]:text-base"
        >
          <RiDownloadLine className="size-5" aria-hidden />
          Download Android app
        </a>
        <p className="mt-2 text-center text-xs text-white/75">Android preview APK</p>
      </div>
      <div className="hidden text-center lg:block">
        <QRCodeSVG
          value={apkUrl}
          title="Scan to download the Student Nest Android preview"
          size={168}
          marginSize={4}
          level="M"
          fgColor="#101b35"
          className="rounded-xl"
        />
        <p className="mt-2 text-xs font-medium">Scan with your phone</p>
      </div>
    </section>
  );
}
