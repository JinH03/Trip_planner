import Link from "next/link";
import HealthStatus from "@/components/HealthStatus";

const features = [
  {
    title: "내 여행",
    description: "여행을 만들고 일정을 관리하세요.",
    icon: "✈️",
    href: "/trips",
  },
  {
    title: "즐겨찾기",
    description: "가보고 싶은 장소를 저장하세요.",
    icon: "📍",
    href: "/favorites",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
      <section className="text-center">
        <span className="inline-block rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700">
          Your Travel Companion
        </span>

        <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Plan your next trip.
        </h1>

        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-slate-500">
          여행을 계획하고 일정을 관리하며 새로운 장소를 발견하세요.
          TripCS와 함께 다음 여행을 시작해 보세요.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/trips"
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            여행 시작하기
          </Link>

          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            로그인
          </Link>
        </div>
      </section>

      <section className="mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-2">
        {features.map((feature) => (
          <Link
            key={feature.href}
            href={feature.href}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <span className="text-3xl" aria-hidden="true">
              {feature.icon}
            </span>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              {feature.title}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {feature.description}
            </p>

            <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
              바로가기 →
            </span>
          </Link>
        ))}
      </section>

      <section className="mt-14 flex justify-center">
        <HealthStatus />
      </section>
    </div>
  );
}