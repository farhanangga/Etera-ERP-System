import Image from "next/image";
import { brand } from "@/lib/content";

type Props = {
  /** kelas ukuran ikon, mis. "h-8 w-8" */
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
      <Image
        src="/assets/icon.png"
        alt={showText ? "" : brand.name}
        width={96}
        height={96}
        className={`shrink-0 object-contain ${iconClassName}`}
      />
      {showText && <span className={textClassName}>{brand.name}</span>}
    </span>
  );
}
