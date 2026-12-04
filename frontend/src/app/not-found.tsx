import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="text-7xl font-bold text-blue-600 sm:text-9xl">
        404
      </p>

      <h1 className="mt-6 text-3xl font-bold text-slate-900">
        페이지를 찾을 수 없습니다.
      </h1>

      <p className="mt-4 text-slate-500">
        요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다.
      </p>

      <Link
        href="/"
        className="mt-8 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
      >
        홈으로 돌아가기
      </Link>
    </section>
  );
}