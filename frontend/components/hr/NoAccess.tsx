import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { btnPrimary } from "@/components/ui/Modal";

export default function NoAccess({ text, href = "/dashboard/hr", label = "Back to HR" }: { text: string; href?: string; label?: string }) {
  return (
    <div className="mx-auto max-w-xl pt-10">
      <div className="rounded-[28px] border border-[color:var(--ink)]/10 bg-[color:var(--surface)] p-8 text-center shadow-sm">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[color:var(--accent)]/25">
          <Icon name="shield" className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-2xl font-black tracking-tight">You don’t have access to this page</h1>
        <p className="mt-2 text-[color:var(--muted)]">{text}</p>
        <Link href={href} className={`${btnPrimary} mt-6`}>{label}</Link>
      </div>
    </div>
  );
}
