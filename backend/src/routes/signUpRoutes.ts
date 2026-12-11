import { Router } from "express";
import { signUpCompany } from "../store/accounts";

const router = Router();

/* Pembatas pendaftaran per alamat IP: maksimal 5 percobaan per jam (disimpan di memori server).
   Untuk produksi, pakai rate limiter terpusat (mis. di gateway atau Redis). */
const LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, { count: number; resetAt: number }>();

// POST /api/signUp  { name, email, company, industry?, password }
router.post("/", (req, res) => {
  const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "unknown").split(",")[0]!.trim();
  const now = Date.now();
  const entry = hits.get(ip);
  if (entry && entry.resetAt > now && entry.count >= LIMIT) {
    return res.status(429).json({ success: false, message: "Too many sign-up attempts. Please try again in an hour." });
  }
  hits.set(ip, entry && entry.resetAt > now ? { count: entry.count + 1, resetAt: entry.resetAt } : { count: 1, resetAt: now + WINDOW_MS });

  const r = signUpCompany((req.body ?? {}) as Record<string, unknown>);
  if (!r.ok) return res.status(r.status).json({ success: false, field: r.field, message: r.message });
  res.status(201).json({ success: true, message: "Account created", data: r.data });
});

export default router;
