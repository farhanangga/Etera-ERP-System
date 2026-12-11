/* Pendaftaran perusahaan baru (Sign Up). Satu pendaftaran = satu perusahaan baru yang kosong dengan
   pendaftar sebagai Owner. Dikendalikan oleh: email unik di seluruh aplikasi, nama perusahaan unik,
   batas jumlah perusahaan (MAX_WORKSPACES, lihat store/index.ts), dan aturan password. */
import { companyNameTaken, createCompany, findMemberAnywhere, MAX_WORKSPACES, workspaceCount } from "./index";
import { passwords } from "./credentials";

export type SignUpResult = { ok: true; data: { name: string; email: string; role: string; company: string } } | { ok: false; status: number; field?: string; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const INDUSTRIES = ["Retail", "Food & Beverage", "Manufacturing", "Distribution", "Services", "Other"];

export function signUpCompany(b: Record<string, unknown>): SignUpResult {
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const companyName = typeof b.company === "string" ? b.company.trim().replace(/\s+/g, " ") : "";
  const industry = typeof b.industry === "string" && INDUSTRIES.includes(b.industry) ? b.industry : undefined;
  const password = typeof b.password === "string" ? b.password : "";

  if (name.length < 2 || name.length > 80) return { ok: false, status: 400, field: "name", message: "Please enter your full name." };
  if (!EMAIL_RE.test(email) || email.length > 120) return { ok: false, status: 400, field: "email", message: "Enter a valid email address." };
  if (companyName.length < 2 || companyName.length > 80) return { ok: false, status: 400, field: "company", message: "Please enter your company name." };
  if (password.length < 8 || password.length > 100 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { ok: false, status: 400, field: "password", message: "Use at least 8 characters with a letter and a number." };
  }
  if (findMemberAnywhere(email)) return { ok: false, status: 409, field: "email", message: "This email is already registered. Try signing in." };
  if (companyNameTaken(companyName)) return { ok: false, status: 409, field: "company", message: "A company with this name already exists. Add a branch or city to tell them apart." };
  if (workspaceCount() >= MAX_WORKSPACES) return { ok: false, status: 503, message: "New company sign-ups are closed for now (the demo has reached its limit)." };

  createCompany({ companyName, ownerName: name, ownerEmail: email, ...(industry ? { industry } : {}) });
  passwords[email] = password;
  return { ok: true, data: { name, email, role: "Owner", company: companyName } };
}
