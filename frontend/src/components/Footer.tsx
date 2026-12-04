import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
        <div>
          <Link
            href="/"
            className="text-lg font-bold text-slate-900"
          >
            Trip<span className="text-blue-600">CS</span>
          </Link>

          <p className="mt-1 text-sm text-slate-500">
            Your Travel Companion
          </p>
        </div>

        <div className="text-center text-sm text-slate-500 sm:text-right">
          <p>Built with FastAPI &amp; Next.js</p>

          <p className="mt-1">
            © 2026 TripCS
          </p>
        </div>
      </div>
    </footer>
  );
}