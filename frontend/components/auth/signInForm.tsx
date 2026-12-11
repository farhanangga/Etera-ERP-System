"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import Logo from "@/components/ui/Logo";
import Reveal from "@/components/ui/Reveal";

export type SignInCopy = { lines: string[]; text: string; perks: string[] };

type Props = {
  copy: SignInCopy;
  redirectTo?: string;
  signUpHref?: string;
  forgotHref?: string;
};

type Errors = { email?: string; password?: string; form?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputBase =
  "h-12 w-full rounded-2xl border bg-[color:var(--surface)] pl-11 pr-4 text-[15px] outline-none transition placeholder:text-[color:var(--muted)]/60 focus:ring-4";
const inputOk = "border-[color:var(--ink)]/15 hover:border-[color:var(--ink)]/30 focus:border-[color:var(--accent)] focus:ring-[color:var(--accent)]/25";
const inputBad = "border-[#c8362b] focus:ring-[#c8362b]/20";

function Field({
  id,
  label,
  icon,
  error,
  right,
  children,
}: {
  id: string;
  label: string;
  icon: IconName;
  error?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <div className="group relative">
        <Icon
          name={icon}
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[color:var(--muted)] transition-colors group-focus-within:text-[color:var(--accent-strong)]"
        />
        {children}
        {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#c8362b]">
          <Icon name="alert" className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export default function SignInForm({
  copy,
  redirectTo = "/dashboard",
  signUpHref = "/auth/signUp",
  forgotHref = "/forgot-password",
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [locked, setLocked] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");

  const busy = status !== "idle";

  /* Kembalikan form ke keadaan awal. Dipanggil setiap halaman ini tampil lagi
     (mis. setelah Sign out), supaya tombol tidak tertinggal di "Signing in…"
     atau "Success, redirecting…" dari login sebelumnya. */
  const reset = useCallback(() => {
    clearTimeout(redirectTimer.current);
    setStatus("idle");
    setEmail("");
    setPassword("");
    setShow(false);
    setErrors({});
  }, []);

  useEffect(() => {
    reset();
    // halaman dipulihkan dari cache browser (tombol back / bfcache)
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) reset();
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pageshow", onShow);
      clearTimeout(redirectTimer.current);
    };
  }, [pathname, reset]);

  async function onSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (locked || busy) return;

    const next: Errors = {};
    if (!email.trim()) next.email = "Please enter your email.";
    else if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    if (!password) next.password = "Please enter your password.";
    setErrors(next);
    if (next.email || next.password) return;

    setStatus("loading");

    let res: Response | null = null;
    let json: {
      success?: boolean;
      message?: string;
      locked?: boolean;
      attemptsLeft?: number;
      data?: { name: string; email: string; role: string; company: string };
    } | null = null;
    try {
      res = await fetch("/api/auth/signIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password, remember }),
      });
      json = await res.json().catch(() => null);
    } catch {
      // jaringan putus
    }

    if (!res || !json) {
      setStatus("idle");
      setErrors({ form: "Can’t reach the server. Please try again." });
      return;
    }

    if (!res.ok || !json.success || !json.data) {
      const isLocked = !!json.locked;
      const left = json.attemptsLeft ?? 0;
      setLocked(isLocked);
      setStatus("idle");
      setErrors({
        form: isLocked
          ? "Too many failed attempts. Please try again in 15 minutes."
          : res.status === 401
            ? `Incorrect email or password. ${left} attempt${left === 1 ? "" : "s"} left.`
            : (json.message ?? "Something went wrong. Please try again."),
      });
      return;
    }

    // cookie sesi sudah dipasang server; dashboard membaca akun dan perusahaan dari server
    setStatus("success");
    redirectTimer.current = setTimeout(() => router.replace(redirectTo), 700);
  }

  return (
    <div className="relative grid min-h-[100svh] overflow-hidden bg-[color:var(--surface)] text-[color:var(--ink)] lg:grid-cols-[1.1fr_1fr]">
      {/* latar grid bersama */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(31,18,24,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(31,18,24,.06)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_85%_80%_at_75%_50%,black,transparent)]"
      />

      {/* ===== Panel oranye (kiri) ===== */}
      <aside className="relative z-10 flex flex-col overflow-hidden rounded-br-[32px] bg-[color:var(--accent)] px-6 pb-10 pt-6 sm:px-10 lg:mb-10 lg:rounded-br-[44px] lg:px-14 lg:pt-8 text-[color:var(--on-accent)]">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-white/15" />
        <div aria-hidden className="pointer-events-none absolute -bottom-36 left-[28%] h-80 w-80 rounded-full bg-[color:var(--ink)]/[0.06]" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(31,18,24,.16)_1.5px,transparent_1.5px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom_left,black,transparent_55%)]"
        />

        <div className="relative z-10 flex flex-1 flex-col">
          <Reveal variant="down" delay={100}>
            <div className="flex items-center justify-between">
              <Link href="/" aria-label="ETERA" className="inline-flex transition-transform duration-300 hover:scale-105">
                <Logo iconClassName="h-8 w-8" textClassName="text-base font-black tracking-wide" />
              </Link>
              <Link href="/" className="group inline-flex items-center gap-1.5 text-[13px] font-semibold">
                <Icon name="arrow" className="h-4 w-4 rotate-180 transition-transform duration-300 group-hover:-translate-x-1" />
                Back to home
              </Link>
            </div>
          </Reveal>

          <div className="my-auto py-10 lg:py-6">
            <h1
              aria-label={copy.lines.join(" ")}
              className="text-[clamp(2.1rem,min(4.8vw,9vh),4rem)] font-black uppercase leading-[1.04] tracking-tight"
            >
              {copy.lines.map((line, i) => (
                <span key={line} aria-hidden className="block overflow-hidden pb-[0.05em]">
                  <Reveal as="span" variant="mask" delay={200 + i * 130} duration={900} className="block">
                    {line}
                  </Reveal>
                </span>
              ))}
            </h1>

            <Reveal delay={600}>
              <p className="mt-4 max-w-[30rem] text-sm font-semibold leading-relaxed text-white lg:text-[15px]">{copy.text}</p>
            </Reveal>

            <Reveal delay={750} className="mt-6 hidden max-w-[30rem] md:block">
              <ul className="grid gap-3 rounded-2xl bg-[color:var(--surface)] p-5 shadow-[0_16px_32px_-14px_rgba(31,18,24,.45)] ring-1 ring-[color:var(--ink)]/5">
                {copy.perks.map((p) => (
                  <li key={p} className="flex items-center gap-3 text-sm font-semibold">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[color:var(--brand)] text-[color:var(--accent)]">
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </aside>

      {/* ===== Form (kanan) ===== */}
      <main className="relative z-10 flex items-center justify-center px-6 py-12 sm:px-10 lg:px-14">
        <div className="w-full max-w-[26rem]">
          <Reveal>
            <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Sign in</h2>
            <span aria-hidden className="mt-3 block h-1.5 w-14 rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]" />
            <p className="mt-3 text-[color:var(--muted)]">Welcome back. Enter your details to continue.</p>
          </Reveal>

          <Reveal delay={150}>
            <form onSubmit={onSubmit} noValidate className="mt-7 grid gap-5">
              {errors.form && (
                <p role="alert" className="flex items-start gap-2 rounded-2xl bg-[#c8362b]/10 px-4 py-3 text-sm font-semibold text-[#9f2a20]">
                  <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                  {errors.form}
                </p>
              )}

              <Field id="email" label="Email" icon="mail" error={errors.email}>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  disabled={locked}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className={`${inputBase} ${errors.email ? inputBad : inputOk}`}
                />
              </Field>

              <Field
                id="password"
                label="Password"
                icon="lock"
                error={errors.password}
                right={
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="grid h-9 w-9 place-items-center rounded-full text-[color:var(--muted)] transition hover:bg-[color:var(--accent)]/25 hover:text-[color:var(--ink)]"
                  >
                    <Icon name={show ? "eyeOff" : "eye"} className="h-[18px] w-[18px]" />
                  </button>
                }
              >
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  disabled={locked}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  className={`${inputBase} pr-12 ${errors.password ? inputBad : inputOk}`}
                />
              </Field>

              <div className="flex items-center justify-between gap-4 text-sm">
                <label className="flex cursor-pointer items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded accent-[color:var(--ink)]"
                  />
                  Remember me
                </label>
                <Link href={forgotHref} className="font-bold text-[color:var(--accent-strong)] hover:underline">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={locked || busy}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[color:var(--brand)] px-8 py-4 text-base font-semibold text-white transition-colors duration-200 hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)] disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1e7be0]"
              >
                {status === "loading" ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Signing in…
                  </>
                ) : status === "success" ? (
                  <>
                    <Icon name="check" className="h-5 w-5" />
                    Success, redirecting…
                  </>
                ) : (
                  <>
                    Sign in
                    <Icon name="arrow" className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </Reveal>

          <Reveal delay={400}>
            <p className="mt-7 text-center text-sm text-[color:var(--muted)]">
              Don’t have an account?{" "}
              <Link href={signUpHref} className="font-bold text-[color:var(--ink)] underline decoration-[color:var(--accent)] decoration-2 underline-offset-4 hover:text-[color:var(--accent-strong)]">
                Sign up
              </Link>
            </p>
          </Reveal>
        </div>
      </main>
    </div>
  );
}
