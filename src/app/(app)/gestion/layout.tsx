import { OngletsGestion } from "@/components/espaces/OngletsGestion";
import { SelecteurCycle } from "@/components/app/SelecteurCycle";

export default function LayoutGestion({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OngletsGestion />
      <SelecteurCycle />
      {children}
    </>
  );
}
