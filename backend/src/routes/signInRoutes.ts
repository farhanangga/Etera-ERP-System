import { Router } from "express";
import { createHash, timingSafeEqual } from "crypto";
import { findMemberAnywhere } from "../store";
import { passwords } from "../store/credentials";

const router = Router();

type Account = {
  name: string;
  email: string;
  password: string;
  role: string;
  company: string;
};

/* =====================================================================
   AKUN LOGIN (demo). Nama, peran, dan perusahaan TIDAK ditulis di sini: diambil
   dari data anggota tim tiap perusahaan (src/store), yang namanya mengikuti data karyawan (HR).
   Password demo ada di src/store/credentials.ts. Hanya anggota berstatus "active"
   yang punya password di sana yang bisa login. Daftar akun dibaca saat login, jadi
   perubahan peran, status (suspend), nama, dan password langsung berlaku.
   Password TIDAK pernah dikirim ke browser: hanya name, email, role, dan company
   yang dikembalikan saat login berhasil. Untuk produksi, pindahkan ke database dan
   simpan password dalam bentuk hash (bcrypt/argon2), bukan teks biasa.
   ===================================================================== */
const findAccount = (email: string): Account | undefined => {
  const hit = findMemberAnywhere(email); // email unik di seluruh perusahaan
  const password = passwords[email];
  if (!hit || hit.member.status !== "active" || password === undefined) return undefined;
  const m = hit.member;
  return { name: m.name, email: m.email, password, role: m.role.charAt(0).toUpperCase() + m.role.slice(1), company: hit.companyName };
};

/* Batas percobaan gagal per email (disimpan di memori server) */
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const failed = new Map<string, { count: number; resetAt: number }>();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Bandingkan dua string dengan waktu konstan (hindari timing attack) */
const sameText = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

function lockInfo(key: string) {
  const entry = failed.get(key);
  if (!entry) return { locked: false, left: MAX_ATTEMPTS };
  if (entry.resetAt <= Date.now()) {
    failed.delete(key);
    return { locked: false, left: MAX_ATTEMPTS };
  }
  return { locked: entry.count >= MAX_ATTEMPTS, left: Math.max(0, MAX_ATTEMPTS - entry.count) };
}

// POST /api/signIn  { email, password }
router.post("/", (req, res) => {
  const { email, password } = (req.body ?? {}) as { email?: unknown; password?: unknown };

  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  const cleanEmail = email.trim().toLowerCase();

  if (!EMAIL_RE.test(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid email address",
    });
  }

  const before = lockInfo(cleanEmail);
  if (before.locked) {
    return res.status(429).json({
      success: false,
      locked: true,
      attemptsLeft: 0,
      message: "Too many failed attempts. Please try again in 15 minutes.",
    });
  }

  const account = findAccount(cleanEmail);
  // akun yang dinonaktifkan admin: beri tahu alasannya, tetapi HANYA bila password-nya benar (supaya email tidak bisa ditebak)
  const known = findMemberAnywhere(cleanEmail);
  if (!account && known && known.member.status !== "active" && passwords[cleanEmail] !== undefined && sameText(password, passwords[cleanEmail]!)) {
    return res.status(403).json({ success: false, deactivated: true, message: "This account has been deactivated. Please contact your company’s Owner or Admin." });
  }
  // selalu jalankan perbandingan agar waktu respons tidak membocorkan apakah email terdaftar
  const passwordOk = sameText(password, account?.password ?? "\u0000");

  if (!account || !passwordOk) {
    const entry = failed.get(cleanEmail);
    const count = (entry && entry.resetAt > Date.now() ? entry.count : 0) + 1;
    failed.set(cleanEmail, { count, resetAt: entry && entry.resetAt > Date.now() ? entry.resetAt : Date.now() + LOCK_MS });

    const locked = count >= MAX_ATTEMPTS;
    return res.status(locked ? 429 : 401).json({
      success: false,
      locked,
      attemptsLeft: Math.max(0, MAX_ATTEMPTS - count),
      message: locked ? "Too many failed attempts. Please try again in 15 minutes." : "Incorrect email or password",
    });
  }

  failed.delete(cleanEmail);

  return res.json({
    success: true,
    message: "Signed in successfully",
    data: {
      name: account.name,
      email: account.email,
      role: account.role,
      company: account.company,
    },
  });
});

export default router;
