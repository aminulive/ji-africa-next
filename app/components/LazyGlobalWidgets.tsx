"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";

const PwaInstallBanner = dynamic(() => import("./PwaInstallBanner"), { ssr: false });
const FeedbackWidget = dynamic(() => import("./FeedbackWidget"), { ssr: false });
const MobileBottomNav = dynamic(() => import("./MobileBottomNav"), { ssr: false });

export default function LazyGlobalWidgets() {
  return (
    <>
      <PwaInstallBanner />
      <Suspense fallback={null}>
        <FeedbackWidget />
      </Suspense>
      <MobileBottomNav />
    </>
  );
}
