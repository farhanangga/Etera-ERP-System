/* =====================================================================
   SKEMA AKUN
   Akun utama = akun perusahaan (Owner):     <slug>@<slug>.etera        mis. kawangroup@kawangroup.etera
   Akun karyawan (dibuat saat tambah karyawan): <nama><idKaryawan>@<slug>.etera
                                              mis. susanti1110260001@kawangroup.etera
   - <slug>        nama perusahaan dalam huruf kecil tanpa spasi/tanda baca ("Kawan Group" -> "kawangroup").
   - <idKaryawan>  DDMMYY tanggal bergabung + nomor urut 4 digit di perusahaan itu ("1110260001").
   - <nama>        nama depan karyawan dalam huruf kecil.
   Domain `<slug>.etera` unik per perusahaan, jadi email unik di seluruh aplikasi.
   ===================================================================== */

const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** "Kawan Group" -> "kawangroup" */
export const companySlug = (companyName: string) => clean(companyName).slice(0, 30);

export const companyDomain = (slug: string) => `${slug}.etera`;

/** Email akun utama perusahaan */
export const mainEmail = (slug: string) => `${slug}@${companyDomain(slug)}`;

/** ID karyawan: DDMMYY tanggal bergabung + nomor urut 4 digit */
export function employeeId(joined: string, seq: number): string {
  const [y, m, d] = joined.split("-");
  return `${d}${m}${(y ?? "").slice(2)}${String(seq).padStart(4, "0")}`;
}

/** Nomor urut berikutnya dari ID karyawan yang sudah ada (4 digit terakhir) */
export const nextSequence = (ids: string[]) => Math.max(0, ...ids.map((id) => parseInt(id.slice(-4), 10) || 0)) + 1;

/** Email akun karyawan dari nama dan ID-nya */
export function employeeEmail(name: string, id: string, slug: string): string {
  const first = clean(name.trim().split(/\s+/)[0] ?? "") || "staff";
  return `${first}${id}@${companyDomain(slug)}`;
}

/** Password sementara (10 karakter, selalu ada huruf besar, huruf kecil, dan angka) */
export function tempPassword(): string {
  const up = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const low = "abcdefghijkmnpqrstuvwxyz";
  const num = "23456789";
  const pick = (set: string) => set[Math.floor(Math.random() * set.length)]!;
  const chars = [pick(up), pick(up), pick(low), pick(low), pick(low), pick(low), pick(num), pick(num), pick(num), pick(low)];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}
