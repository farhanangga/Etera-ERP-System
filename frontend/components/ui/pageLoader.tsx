import Logo from "@/components/ui/Logo";

/* Layar loading ETERA: dipakai sebagai fallback <Suspense> di landing page.
   Gaya mengikuti footer (coklat tua, grid garis, blur oranye) supaya logo
   berlingkaran putih terlihat jelas. Tanpa JavaScript, hanya animasi CSS,
   dan berhenti otomatis bila pengguna memilih "reduce motion". */
export default function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading ETERA"
      className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-[color:var(--brand)] px-6 text-white"
    >
      <style>{`@keyframes etera-slide{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}`}</style>

      {/* Latar: grid garis kotak + blur oranye */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.06)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_45%,black,transparent)]"
      />
      <div aria-hidden className="pointer-events-none absolute -left-40 top-[-8rem] h-[26rem] w-[26rem] rounded-full bg-[color:var(--accent)]/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-[color:var(--accent)]/20 blur-3xl" />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Logo dikelilingi cincin berputar dan denyut */}
        <div className="relative grid h-36 w-36 place-items-center sm:h-44 sm:w-44">
          <span aria-hidden className="absolute inset-2 animate-ping rounded-full bg-[color:var(--accent)]/20 [animation-duration:2.2s] motion-reduce:animate-none" />
          <span aria-hidden className="absolute inset-3 rounded-full border border-white/10" />
          <span
            aria-hidden
            className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-r-[color:var(--accent)]/35 border-t-[color:var(--accent)] [animation-duration:1.2s] motion-reduce:animate-none"
          />
          <Logo showText={false} iconClassName="h-20 w-20 sm:h-24 sm:w-24" className="drop-shadow-[0_12px_30px_rgba(255,157,102,.45)]" />
        </div>

        <p className="mt-8 text-2xl font-black tracking-[0.35em] pl-[0.35em]">ETERA</p>
        <p className="mt-2 text-sm font-medium text-[color:var(--line)]">Getting things ready…</p>

        {/* Garis progres tak tentu */}
        <div aria-hidden className="mt-6 h-1 w-44 overflow-hidden rounded-full bg-white/10">
          <span className="block h-full w-1/3 animate-[etera-slide_1.3s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[color:var(--accent-light)] via-[color:var(--accent)] to-[color:var(--accent-hover)] motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}