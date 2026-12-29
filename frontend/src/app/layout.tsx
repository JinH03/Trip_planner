import type { Metadata } from "next";
import { Suspense } from "react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import {
  AuthProvider,
} from "@/contexts/AuthContext";

import {
  FavoriteProvider,
} from "@/contexts/FavoriteContext";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "TripCS",
    template: "%s | TripCS",
  },
  description:
    "Plan your trips, organize schedules, and discover new places.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <FavoriteProvider>
            <Suspense
              fallback={
                <header className="bg-slate-900 px-6 py-4 text-2xl font-bold text-white">
                  TripCS
                </header>
              }
            >
              <Navbar />
            </Suspense>

            <main className="flex-1">
              {children}
            </main>

            <Footer />
          </FavoriteProvider>
        </AuthProvider>
      </body>
    </html>
  );
}