/* Foto profil bulat; bila belum ada foto, tampilkan inisial nama. */
export const initialsOf = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "U";

export default function Avatar({ name, photo, size = 36, className = "" }: { name: string; photo?: string | null; size?: number; className?: string }) {
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) };
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" style={style} className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span aria-hidden style={style} className={`grid shrink-0 place-items-center rounded-full bg-[color:var(--accent)] font-black text-[color:var(--on-accent)] ${className}`}>
      {initialsOf(name)}
    </span>
  );
}
