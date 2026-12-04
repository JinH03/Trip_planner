import Link from "next/link";

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: string;
  developmentDay: number;
}

export default function PagePlaceholder({
  title,
  description,
  icon,
  developmentDay,
}: PagePlaceholderProps) {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <span className="text-5xl" aria-hidden="true">
          {icon}
        </span>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          {title}
        </h1>

        <p className="mt-4 text-slate-500">
          {description}
        </p>

        <div className="mt-6 inline-block rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
          Day{developmentDay} 구현 예정
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="inline-block rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-700"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </section>
  );
}
