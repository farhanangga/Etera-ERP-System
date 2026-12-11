/* Password demo per email (huruf kecil). Disimpan di memori server, jadi perubahan lewat
   Profile > Password berlaku sampai server dimatikan.
   Untuk produksi: pindahkan ke database dan simpan HASH (bcrypt/argon2), bukan teks biasa. */
export const passwords: Record<string, string> = {
  "owner@etera.app": "Etera123",
  "admin@etera.app": "Etera123",
  "manager@etera.app": "Etera123",
  "finance@etera.app": "Etera123",
  "staff@etera.app": "Etera123",
  // perusahaan kedua: Kopi Senja Roastery
  "owner@kopisenja.id": "Etera123",
  "manager@kopisenja.id": "Etera123",
  "staff@kopisenja.id": "Etera123",
};
