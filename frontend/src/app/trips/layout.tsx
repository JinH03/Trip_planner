
import type { ReactNode } from "react";

import ProtectedRoute from "@/components/ProtectedRoute";

export default function TripsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ProtectedRoute>
      {children}
    </ProtectedRoute>
  );
}
