/* Pendaftaran perusahaan baru (Sign Up). Satu pendaftaran = satu perusahaan baru yang kosong dengan
   pendaftar sebagai Owner. Email akun utamanya dibuat otomatis dari nama perusahaan:
   "Kawan Group" -> kawangroup@kawangroup.etera. Karyawan lain dibuat Owner dari halaman HR.
   Dikendalikan oleh: nama perusahaan (dan slug emailnya) unik, batas jumlah perusahaan
   (MAX_WORKSPACES, lihat store/index.ts), dan aturan password. */
import { companyNameTaken, createCompany, MAX_WORKSPACES, slugTaken, workspaceCount } from "./index";
import { companySlug } from "./identity";
import { passwords } from "./credentials";

export type SignUpResult = { ok: true; data: { name: string; email: string; role: string; company: string } } | { ok: false; status: number; field?: string; message: string };

export const INDUSTRIES = ["Retail", "Food & Beverage", "Manufacturing", "Distribution", "Services", "Other"];

export function signUpCompany(b: Record<string, unknown>): SignUpResult {
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const companyName = typeof b.company === "string" ? b.company.trim().replace(/\s+/g, " ") : "";
  const industry = typeof b.industry === "string" && INDUSTRIES.includes(b.industry) ? b.industry : undefined;
  const password = typeof b.password === "string" ? b.password : "";
  const slug = companySlug(companyName);

  if (name.length < 2 || name.length > 80) return { ok: false, status: 400, field: "name", message: "Please enter your full name." };
  if (companyName.length < 2 || companyName.length > 80) return { ok: false, status: 400, field: "company", message: "Please enter your company name." };
  if (slug.length < 3) return { ok: false, status: 400, field: "company", message: "The company name needs at least 3 letters or numbers." };
  if (password.length < 8 || password.length > 100 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { ok: false, status: 400, field: "password", message: "Use at least 8 characters with a letter and a number." };
  }
  if (companyNameTaken(companyName) || slugTaken(slug)) return { ok: false, status: 409, field: "company", message: "A company with this name (or a very similar one) already exists. Add a city or branch to tell them apart." };
  if (workspaceCount() >= MAX_WORKSPACES) return { ok: false, status: 503, message: "New company sign-ups are closed for now (the demo has reached its limit)." };

  const { email } = createCompany({ companyName, ownerName: name, ...(industry ? { industry } : {}) });
  passwords[email] = password;
  return { ok: true, data: { name, email, role: "Owner", company: companyName } };
}
