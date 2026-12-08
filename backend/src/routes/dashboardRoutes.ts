import { Router } from "express";
import { config } from "../data/dashboard/config";
import main from "../data/dashboard/main";
import finance from "../data/dashboard/finance";
import hr from "../data/dashboard/hr";
import inventory from "../data/dashboard/inventory";
import purchasing from "../data/dashboard/purchasing";
import reports from "../data/dashboard/reports";
import sales from "../data/dashboard/sales";
import team from "../data/dashboard/team";
import profile from "../data/dashboard/profile";
import settings from "../data/dashboard/settings";
import settingsAbout from "../data/dashboard/settingsAbout";
import settingsActivity from "../data/dashboard/settingsActivity";
import settingsCompany from "../data/dashboard/settingsCompany";
import settingsNotifications from "../data/dashboard/settingsNotifications";
import settingsTheme from "../data/dashboard/settingsTheme";

const router = Router();

/* =====================================================================
   DATA HALAMAN DASHBOARD. Semua endpoint hanya membaca (GET) dan
   membalas { success, data }. Sumber datanya ada di src/data/dashboard/,
   tipenya di src/types/dashboard/.
   Dilindungi x-api-key (lihat middlewares/apiKeyMiddleware.ts), jadi hanya
   dipanggil dari server Next.js, bukan langsung dari browser.
   ===================================================================== */

const endpoints: Record<string, unknown> = {
  "config": config,
  "main": main,
  "finance": finance,
  "hr": hr,
  "inventory": inventory,
  "purchasing": purchasing,
  "reports": reports,
  "sales": sales,
  "team": team,
  "profile": profile,
  "settings": settings,
  "settings/about": settingsAbout,
  "settings/activity": settingsActivity,
  "settings/company": settingsCompany,
  "settings/notifications": settingsNotifications,
  "settings/theme": settingsTheme,
};

for (const [path, data] of Object.entries(endpoints)) {
  router.get(`/${path}`, (_req, res) => {
    res.json({ success: true, data });
  });
}

export default router;
