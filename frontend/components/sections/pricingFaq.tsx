import { Suspense, cache } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import { Container, SectionHeading } from "@/components/ui/Section";

/* ===== Types ===== */
type PlanTone = "white" | "orange" | "brown";

type PlanItem = {
  name: string;
  price: string;
  suffix: string;
  text: string;
  items: string[];
  cta: string;
  href: string;
  tone: PlanTone;
};

type FaqItem = {
  q: string;
  a: string;
};

type PricingFaqData = {
  plans: PlanItem[];
  faqs: FaqItem[];
};

type ApiResponse = {
  success: boolean;
  message: string;
  data: PricingFaqData;
};

/* ===== Satu jalur API (di-cache, hanya 1 request per render) ===== */
const getPricingFaq = cache(async (): Promise<PricingFaqData> => {
  const apiUrl = process.env.API_URL || "http://localhost:3001";
  const apiKey = process.env.API_SECRET_KEY;

  if (!apiKey) {
    throw new Error("API_SECRET_KEY is not configured");
  }

  const response = await fetch(`${apiUrl}/api/pricingFaq`, {
    method: "GET",
    headers: {
      "x-api-key": apiKey,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch pricing-faq: ${response.status}`);
  }

  const result: ApiResponse = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data;
});

/* ===== Data statis CTA ===== */
const cta = { label: "Start Now", href: "/auth/signUp" };

/* ===== Warna kartu pricing: putih (Starter), oranye (Business), coklat (Enterprise) ===== */
const tones = {
  white: {
    card: "border-[color:var(--ink)]/10 bg-[color:var(--surface)] text-[color:var(--ink)] shadow-[0_18px_36px_-24px_rgba(31,18,24,.35)] hover:border-[color:var(--accent)] hover:shadow-[0_28px_48px_-24px_rgba(31,18,24,.45)]",
    muted: "text-[color:var(--muted)]",
    check: "bg-[color:var(--accent)] text-[color:var(--on-accent)]",
    button: "bg-[color:var(--brand)] text-white hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)] shadow-[0_10px_24px_-10px_rgba(31,18,24,.6)]",
  },
  orange: {
    card: "border-[color:var(--accent)] bg-[color:var(--accent)] text-[color:var(--on-accent)] shadow-[0_24px_44px_-22px_rgba(255,157,102,.9)] hover:shadow-[0_32px_56px_-22px_rgba(255,157,102,1)]",
    muted: "text-[color:var(--ink)]/80",
    check: "bg-[color:var(--brand)] text-[color:var(--accent)]",
    button: "bg-[color:var(--surface)] text-[color:var(--ink)] hover:bg-[color:var(--brand)] hover:text-white shadow-[0_10px_24px_-10px_rgba(31,18,24,.4)]",
  },
  brown: {
    card: "border-[color:var(--ink)] bg-[color:var(--brand)] text-white shadow-[0_18px_36px_-24px_rgba(31,18,24,.6)] hover:shadow-[0_28px_50px_-24px_rgba(31,18,24,.8)]",
    muted: "text-[color:var(--line)]",
    check: "bg-[color:var(--accent)] text-[color:var(--on-accent)]",
    button: "bg-[color:var(--accent)] text-[color:var(--on-accent)] hover:bg-[color:var(--surface)] hover:text-[color:var(--on-accent)] shadow-[0_10px_24px_-10px_rgba(255,157,102,.8)]",
  },
} as const;

/* ===== Tombol seragam ===== */
const btnBase =
  "group inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all duration-300 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--ink)] sm:h-14 sm:px-8 sm:text-base";

/* Class dipakai bersama oleh konten asli dan skeleton */
const plansGrid = "grid items-stretch gap-5 md:grid-cols-3 md:gap-6";

function Arrow() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/* =====================================================================
 *  BAGIAN DINAMIS (butuh data API) — di-stream lewat <Suspense>
 * ===================================================================== */

async function PlansGrid() {
  const { plans } = await getPricingFaq();

  return (
    <div className={plansGrid}>
      {plans.map((p, i) => {
        const t = tones[p.tone] ?? tones.white;
        const featured = p.tone === "orange";
        return (
          <Reveal key={p.name} delay={i * 130} className="h-full">
            <article
              className={`relative flex h-full flex-col rounded-[28px] border p-7 transition-all duration-300 hover:-translate-y-2 sm:p-8 ${
                featured ? "md:py-10" : ""
              } ${t.card}`}
            >
              <div className="flex min-h-[1.75rem] items-center justify-between gap-3">
                <h3 className="text-lg font-bold">{p.name}</h3>
                {featured && (
                  <span className="shrink-0 rounded-full bg-[color:var(--brand)] px-3 py-1 text-xs font-semibold text-white">
                    Most popular
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-black tracking-tight sm:text-5xl">{p.price}</span>
                {p.suffix && <span className={`text-sm font-semibold ${t.muted}`}>{p.suffix}</span>}
              </div>
              <p className={`mt-2 text-[15px] ${t.muted}`}>{p.text}</p>

              <div className="my-6 h-px w-full bg-current opacity-10" />

              <ul className="grid gap-3.5 text-[15px]">
                {p.items.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${t.check}`}>
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-8">
                <Link href={p.href} className={`${btnBase} w-full ${t.button}`}>
                  {p.cta}
                </Link>
              </div>
            </article>
          </Reveal>
        );
      })}
    </div>
  );
}

/**
 * FAQ memakai <details name="faq"> (accordion native, eksklusif: hanya 1 terbuka).
 * Tidak butuh useState, jadi halaman tetap server component.
 */
async function FaqList() {
  const { faqs } = await getPricingFaq();

  return (
    <div className="grid gap-3">
      {faqs.map((f, i) => (
        <Reveal key={f.q} delay={i * 90}>
          <details
            name="faq"
            open={i === 0}
            className="group/faq overflow-hidden rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--accent)] text-[color:var(--on-accent)] shadow-[0_18px_36px_-22px_rgba(255,157,102,.9)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[color:var(--ink)] hover:bg-[color:var(--brand)] hover:text-white open:border-[color:var(--ink)] open:bg-[color:var(--brand)] open:text-white open:shadow-[0_24px_40px_-22px_rgba(31,18,24,.7)]"
          >
            <summary className="flex w-full cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-left text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[color:var(--accent)] sm:text-lg [&::-webkit-details-marker]:hidden">
              <span>{f.q}</span>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[color:var(--brand)] text-[color:var(--accent)] transition-all duration-300 group-hover/faq:scale-110 group-hover/faq:bg-[color:var(--accent)] group-hover/faq:text-[color:var(--on-accent)] group-open/faq:rotate-45 group-open/faq:bg-[color:var(--accent)] group-open/faq:text-[color:var(--on-accent)]">
                <Icon name="plus" className="h-4 w-4" />
              </span>
            </summary>
            <p className="max-w-[42rem] px-6 pb-6 leading-relaxed text-[color:var(--line)]">{f.a}</p>
          </details>
        </Reveal>
      ))}
    </div>
  );
}

/* ===== Skeleton ===== */

function PlanCardSkeleton({ index }: { index: number }) {
  const featured = index === 1;
  return (
    <div
      className={`flex h-full animate-pulse flex-col rounded-[28px] border border-[color:var(--ink)]/10 bg-[color:var(--ink)]/5 p-7 sm:p-8 ${
        featured ? "md:py-10" : ""
      }`}
      style={{ animationDelay: `${index * 130}ms` }}
    >
      <div className="h-6 w-2/5 rounded-md bg-[color:var(--ink)]/15" />
      <div className="mt-4 h-10 w-1/2 rounded-md bg-[color:var(--ink)]/20 sm:h-12" />
      <div className="mt-3 h-4 w-3/4 rounded-full bg-[color:var(--ink)]/10" />

      <div className="my-6 h-px w-full bg-[color:var(--ink)]/10" />

      <div className="grid gap-3.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="h-5 w-5 shrink-0 rounded-full bg-[color:var(--ink)]/15" />
            <span className="h-4 w-4/5 rounded-full bg-[color:var(--ink)]/10" />
          </div>
        ))}
      </div>

      <div className="mt-auto pt-8">
        <div className="h-12 w-full rounded-full bg-[color:var(--ink)]/15 sm:h-14" />
      </div>
    </div>
  );
}

function PlansGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" className={plansGrid}>
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }).map((_, i) => (
        <PlanCardSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

function FaqListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" className="grid gap-3">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex h-[68px] animate-pulse items-center justify-between gap-4 rounded-[24px] border border-[color:var(--ink)]/10 bg-[color:var(--accent)]/40 px-6 sm:h-[76px]"
          style={{ animationDelay: `${i * 90}ms` }}
        >
          <span className="h-4 w-3/5 rounded-full bg-[color:var(--ink)]/20" />
          <span className="h-8 w-8 shrink-0 rounded-full bg-[color:var(--ink)]/25" />
        </div>
      ))}
    </div>
  );
}

/* =====================================================================
 *  PRICING + FAQ — BUKAN async, kerangka langsung tampil
 * ===================================================================== */

export default function PricingFaq() {
  return (
    <section className="relative overflow-hidden bg-[color:var(--surface)] px-6 py-20 text-[color:var(--ink)] sm:px-10 lg:px-14 lg:py-28">
      {/* ===== Latar: grid garis kotak ===== */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(31,18,24,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(31,18,24,.07)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_90%_85%_at_50%_50%,black,transparent)]"
      />
      {/* ===== Latar: blur oranye (kanan atas, kiri tengah, kanan bawah) ===== */}
      <div aria-hidden className="pointer-events-none absolute -right-40 top-[4%] h-[28rem] w-[28rem] rounded-full bg-[color:var(--accent)]/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -left-40 top-[48%] h-[26rem] w-[26rem] rounded-full bg-[color:var(--accent)]/35 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-32 bottom-[2%] h-80 w-80 rounded-full bg-[color:var(--accent)]/25 blur-3xl" />

      <Container className="relative z-10">
        {/* ================= PRICING ================= */}
        <div id="pricing" className="scroll-mt-24">
          <SectionHeading title="Simple pricing" lead="Start free. Upgrade when your company grows." />
          <Suspense fallback={<PlansGridSkeleton />}>
            <PlansGrid />
          </Suspense>
        </div>

        {/* ================= FAQ ================= */}
        <div id="faq" className="mt-20 grid scroll-mt-24 gap-4 sm:mt-24 lg:mt-28 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <SectionHeading title="Questions" lead="Quick answers about getting started with ETERA." />
          <Suspense fallback={<FaqListSkeleton />}>
            <FaqList />
          </Suspense>
        </div>

        {/* ================= CTA ================= */}
        <Reveal variant="scale" duration={900} className="mt-20 sm:mt-24 lg:mt-28">
          <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-[color:var(--accent-light)] via-[color:var(--accent)] to-[color:var(--accent-hover)] px-8 py-12 text-[color:var(--ink)] shadow-[0_28px_50px_-26px_rgba(255,157,102,.95)] sm:px-14 sm:py-16">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-gradient-to-br from-[color:var(--brand)]/45 via-[color:var(--ink)]/15 to-transparent" />
            <div aria-hidden className="pointer-events-none absolute -bottom-32 left-[30%] h-72 w-72 rounded-full bg-gradient-to-tr from-[color:var(--ink)]/40 via-[color:var(--ink)]/10 to-transparent" />
            <div aria-hidden className="pointer-events-none absolute -right-8 top-[18%] h-48 w-48 rounded-full border border-[color:var(--ink)]/20" />

            <div className="relative flex flex-wrap items-center justify-between gap-8">
              <h2 className="max-w-[30rem] text-[clamp(1.75rem,3.8vw,2.75rem)] font-black uppercase leading-[1.05] tracking-tight">
                Ready to manage your company more easily?
              </h2>
              <Link
                href={cta.href}
                className={`${btnBase} w-full bg-[color:var(--brand)] text-white shadow-[0_10px_24px_-8px_rgba(31,18,24,.65)] hover:bg-[color:var(--surface)] hover:text-[color:var(--ink)] sm:w-auto sm:min-w-[11rem]`}
              >
                {cta.label}
                <Arrow />
              </Link>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}