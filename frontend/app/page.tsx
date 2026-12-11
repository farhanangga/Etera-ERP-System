import type { Metadata } from "next";
import { Suspense } from "react";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Steps from "@/components/sections/Steps";
import Footer from "@/components/sections/Footer";
import PricingFaq from "@/components/sections/pricingFaq";
import PageLoader from "@/components/ui/pageLoader";


export const metadata: Metadata = {
  title: "ETERA – Manage your company more easily",
  description:
    "ETERA unifies finance, HR, inventory, sales, and operations in one platform. Faster decisions, streamlined processes, and a more growth-ready business.",
};

export default function LandingPage() {
  return (
    <div className="overflow-x-clip bg-[color:var(--surface)] font-sans text-[color:var(--ink)]">
      <main>
        <Suspense fallback={<PageLoader />}>
          <Hero />
          <About />
        </Suspense>
        <Steps />
        <PricingFaq />
      </main>
      <Footer />
    </div>
  );
}