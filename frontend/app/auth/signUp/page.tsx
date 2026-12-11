import type { Metadata } from "next";
import SignUpForm from "@/components/auth/signUpForm";

export const metadata: Metadata = {
  title: "Sign Up – ETERA",
  description: "Create your ETERA account and start managing your company in one place.",
};

/* =====================================================================
   DATA HALAMAN SIGN UP (statis) — atur semuanya di sini.
   Pendaftaran dikirim ke backend (POST /api/signUp): email dicek unik di semua
   perusahaan, lalu dibuat perusahaan baru yang kosong dengan pendaftar sebagai Owner.
   ===================================================================== */

/** Pilihan jenis usaha */
const industries = ["Retail", "Food & Beverage", "Manufacturing", "Distribution", "Services", "Other"];

/** Teks di panel oranye */
const copy = {
  lines: ["Start running", "your company", "in minutes"],
  text: "Create your account, set up your business, and invite your team. No long implementation needed.",
  steps: [
    { title: "Create your account", text: "Sign up with your email and name your company." },
    { title: "Set up your business", text: "Add products and customers, then invite your team." },
    { title: "Run it from one dashboard", text: "Record transactions and watch your numbers update live." },
  ],
};

/** Tujuan setelah akun berhasil dibuat */
const redirectTo = "/dashboard";

/** Alamat halaman Sign In (sesuaikan dengan struktur folder Anda) */
const signInHref = "/auth/signIn";

export default function SignUpPage() {
  return (
    <SignUpForm
      industries={industries}
      copy={copy}
      redirectTo={redirectTo}
      signInHref={signInHref}
    />
  );
}
