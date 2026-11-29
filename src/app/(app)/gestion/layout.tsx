import { SelecteurCycle } from "@/components/app/SelecteurCycle";

export default function LayoutGestion({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SelecteurCycle />
      {children}
    </>
  );
}
