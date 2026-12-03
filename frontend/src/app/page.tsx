import HealthStatus from "@/components/HealthStatus";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="text-2xl font-bold">
            TripCS
          </span>

          <span className="text-sm text-slate-300">
            Developer v0.1
          </span>
        </div>
      </header>

      <section className="mx-auto flex max-w-6xl flex-col items-center px-6 py-20">
        <span className="mb-4 rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700">
          Your Travel Companion
        </span>

        <h1 className="text-center text-4xl font-bold tracking-tight sm:text-5xl">
          Plan your next trip.
        </h1>

        <p className="mt-4 max-w-lg text-center text-slate-500">
          Create trips, organize schedules, discover
          new places, and manage your travel plans.
        </p>

        <div className="mt-12 flex w-full justify-center">
          <HealthStatus />
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-slate-400">
        TripCS — FastAPI & Next.js
      </footer>
    </main>
  );
}