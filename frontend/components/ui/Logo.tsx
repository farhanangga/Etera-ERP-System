import Image from "next/image";
import { brand } from "@/lib/content";

type Props = {
  /** kelas ukuran lingkaran putih pembungkus ikon, mis. "h-8 w-8" */
  iconClassName?: string;
  /** kelas untuk tulisan ETERA */
  textClassName?: string;
  /** tampilkan tulisan ETERA di samping ikon */
  showText?: boolean;
  className?: string;
};

/** Logo ETERA: memakai public/assets/icon.png supaya sama di seluruh halaman. */
export default function Logo({
  iconClassName = "h-8 w-8",
  textClassName = "",
  showText = true,
  className = "",
}: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className={`grid shrink-0 place-items-center rounded-full bg-[color:var(--surface)] p-1.5 shadow-sm ring-1 ring-black/5 ${iconClassName}`}>
        <Image
          src="/assets/icon.png"
          alt={showText ? "" : brand.name}
          width={96}
          height={96}
          className="h-full w-full object-contain"
        />
      </span>
      {showText && <span className={textClassName}>{brand.name}</span>}
    </span>
  );
}
