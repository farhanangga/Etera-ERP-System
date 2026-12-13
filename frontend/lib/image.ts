/* Perkecil gambar di browser sebelum dikirim: foto profil jadi JPEG persegi kecil. */
export function resizeToDataUrl(file: File, side = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error("Choose a JPG, PNG, or WebP image."));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Can’t process this image."));
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, side, side);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Can’t read this image."));
    };
    img.src = url;
  });
}

/** Baca berkas (bukti pembayaran) sebagai data URL; maksimal 2 MB */
export function fileToDataUrl(file: File, maxBytes = 2 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) return reject(new Error("Use an image (JPG, PNG, WebP) or a PDF."));
    if (file.size > maxBytes) return reject(new Error("The file is too large (max 2 MB)."));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Can’t read this file."));
    r.readAsDataURL(file);
  });
}
