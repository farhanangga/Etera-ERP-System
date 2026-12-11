"use client";

/* Tampil bila sebuah halaman dashboard gagal mengambil data dari backend.
   Sidebar dan topbar tetap ada karena error ini hanya menggantikan isi halaman. */
export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto grid max-w-md place-items-center py-20 text-center">
      <h1 className="text-2xl font-black tracking-tight">Can’t load this page</h1>
      <p className="mt-3 text-sm text-[color:var(--muted)]">The data couldn’t be loaded from the server. Make sure the backend is running, then try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex items-center justify-center rounded-full bg-[color:var(--brand)] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[color:var(--accent)] hover:text-[color:var(--on-accent)]"
      >
        Try again
      </button>
    </div>
  );
}
