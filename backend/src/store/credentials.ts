/* Password per email (huruf kecil), disimpan di memori server.
   Diisi oleh store/factories.ts (akun demo, semuanya "Etera123"), Sign Up (pendiri perusahaan), dan
   saat Owner menambah karyawan (password sementara). Perubahan lewat Profile > Password berlaku
   sampai server dimatikan.
   Untuk produksi: pindahkan ke database dan simpan HASH (bcrypt/argon2), bukan teks biasa. */
export const passwords: Record<string, string> = {};
