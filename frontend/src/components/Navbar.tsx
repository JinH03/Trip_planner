
"use client";

import Link from "next/link";
import {
  usePathname,
  useRouter,
} from "next/navigation";

import { useState } from "react";

import { useAuth } from "@/contexts/AuthContext";

const publicNavigation = [
  { name: "홈", href: "/" },
];

const guestNavigation = [
  { name: "로그인", href: "/login" },
  { name: "회원가입", href: "/register" },
];

const privateNavigation = [
  { name: "내 여행", href: "/trips" },
  { name: "즐겨찾기", href: "/favorites" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);

  const {
    user,
    isLoading,
    isAuthenticated,
    logout,
  } = useAuth();

  const navigation = [
    ...publicNavigation,
    ...(isLoading
      ? []
      : isAuthenticated
        ? privateNavigation
        : guestNavigation),
  ];

  function handleLogout() {
    logout();
    setMenuOpen(false);
    router.replace("/login");
  }

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  function linkClass(href: string) {
    if (href === "/register") {
      return isActive(href)
        ? "rounded-lg bg-blue-500 px-4 py-2 font-semibold text-white"
        : "rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500";
    }

    return `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive(href)
        ? "bg-slate-800 text-blue-400"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="text-2xl font-bold tracking-tight"
        >
          Trip<span className="text-blue-400">CS</span>
        </Link>

        <nav
          aria-label="주 메뉴"
          className="hidden items-center gap-2 md:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={linkClass(item.href)}
              aria-current={
                isActive(item.href) ? "page" : undefined
              }
            >
              {item.name}
            </Link>
          ))}

          {isLoading && (
            <span
              role="status"
              className="px-3 text-sm text-slate-400"
            >
              인증 확인 중...
            </span>
          )}

          {!isLoading && isAuthenticated && (
            <>
              <span
                className="max-w-40 truncate px-2 text-sm text-slate-400"
                title={user?.email ?? "사용자"}
              >
                {user?.email ?? "사용자"}
              </span>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium transition hover:bg-slate-800"
              >
                로그아웃
              </button>
            </>
          )}
        </nav>

        <button
          type="button"
          aria-label={menuOpen ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="rounded-lg border border-slate-700 px-3 py-2 text-sm md:hidden"
        >
          {menuOpen ? "닫기 ✕" : "메뉴 ☰"}
        </button>
      </div>

      <nav
        id="mobile-menu"
        aria-label="모바일 메뉴"
        hidden={!menuOpen}
        className="space-y-2 border-t border-slate-800 px-6 py-4 md:hidden"
      >
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`block ${linkClass(item.href)}`}
            onClick={() => setMenuOpen(false)}
            aria-current={
              isActive(item.href) ? "page" : undefined
            }
          >
            {item.name}
          </Link>
        ))}

        {isLoading && (
          <p
            role="status"
            className="px-3 py-2 text-sm text-slate-400"
          >
            인증 확인 중...
          </p>
        )}

        {!isLoading && isAuthenticated && (
          <div className="space-y-3 border-t border-slate-700 pt-3">
            <p className="break-all px-3 text-sm text-slate-400">
              {user?.email ?? "사용자"}
            </p>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-lg border border-slate-700 px-3 py-2 text-left text-sm font-medium transition hover:bg-slate-800"
            >
              로그아웃
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
