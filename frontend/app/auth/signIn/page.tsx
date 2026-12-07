import type { Metadata } from "next";
import SignInForm from "@/components/auth/signInForm";

export const metadata: Metadata = {
  title: "Sign In – ETERA",
  description: "Sign in to your ETERA workspace.",
};

/* =====================================================================
   DATA HALAMAN SIGN IN (statis) — atur teks dan tautan di sini.
   Daftar akun dan pengecekan password ada di backend
   (src/routes/signInRoutes.ts), diakses lewat /api/auth/signIn.
   ===================================================================== */

/** Teks di panel oranye */
const copy = {
  lines: ["Welcome back", "to your", "workspace"],
  text: "Pick up right where you left off. Your finance, HR, inventory, and sales are waiting in one place.",
  perks: ["See today’s numbers on one dashboard", "Pick up orders, stock, and invoices", "Your team, with the right access"],
};

/** Tujuan setelah login berhasil */
const redirectTo = "/dashboard/main";

/** Alamat halaman lain (sesuaikan dengan struktur folder Anda) */
const signUpHref = "/auth/signUp";
const forgotHref = "/forgot-password";

export default function SignInPage() {
  return (
    <SignInForm copy={copy} redirectTo={redirectTo} signUpHref={signUpHref} forgotHref={forgotHref} />
  );
}
