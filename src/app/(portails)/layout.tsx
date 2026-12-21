import React from "react";
import { AppWorkspaceProvider } from "@/components/app/AppWorkspaceContext";
import { DemoProvider } from "@/components/app/DemoContext";
import { AppShell } from "@/components/app/AppShell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppWorkspaceProvider>
      <DemoProvider>
        <AppShell>{children}</AppShell>
      </DemoProvider>
    </AppWorkspaceProvider>
  );
}
