/** @jest-environment node */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { liensProjetReel } from "../liens";

const RACINE = join(process.cwd(), "src", "app", "(app)");

/** `/cultiplan/plans/abc/bilan` -> `<racine>/cultiplan/plans/[id]/bilan/page.tsx`, en remplaçant les deux identifiants. */
function pageAttendue(href: string, planId: string, exploitationId: string): string {
  const segments = href.split("/").filter(Boolean).map((s) => (s === planId || s === exploitationId ? "[id]" : s));
  return join(RACINE, ...segments, "page.tsx");
}

describe("liens d'un projet réel", () => {
  const groupes = liensProjetReel("plan-123", "expl-456");
  const liens = groupes.flatMap((g) => g.liens);

  it("chaque lien pointe vers une page qui existe", () => {
    for (const l of liens) {
      expect({ href: l.href, existe: existsSync(pageAttendue(l.href, "plan-123", "expl-456")) }).toEqual({ href: l.href, existe: true });
    }
  });

  it("les liens du plan portent l'identifiant du plan, ceux du porteur l'identifiant de l'exploitation", () => {
    expect(groupes[0].liens.every((l) => l.href.startsWith("/cultiplan/plans/plan-123"))).toBe(true);
    expect(groupes[1].liens.every((l) => l.href.startsWith("/cultiplan/projets/expl-456/"))).toBe(true);
  });

  it("aucun doublon, chaque lien a une aide", () => {
    expect(new Set(liens.map((l) => l.href)).size).toBe(liens.length);
    expect(liens.every((l) => l.aide.length > 10)).toBe(true);
  });
});
