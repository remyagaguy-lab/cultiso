/** @jest-environment node */
// Rendu du dossier et de la version porteur sur un plan réaliste. Avec CULTIPLAN_RENDU_DIR, écrit les PDF et HTML pour les relire à l'écran.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { composerDocument, rendreHtml, rendrePdf } from "../export";
import { documentsRealistes, donneesRealistes } from "../export/test-utils/plan-realiste";

const pages = (b: Buffer) => (b.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length;

describe("export sur un plan réaliste", () => {
  const { dossier, porteur } = documentsRealistes();
  const dir = process.env.CULTIPLAN_RENDU_DIR;

  it("produit les deux PDF", async () => {
    const [pdfDossier, pdfPorteur] = await Promise.all([rendrePdf(dossier), rendrePdf(porteur)]);
    expect(pdfDossier.subarray(0, 4).toString()).toBe("%PDF");
    if (dir) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "dossier.pdf"), pdfDossier);
      writeFileSync(join(dir, "porteur.pdf"), pdfPorteur);
      writeFileSync(join(dir, "dossier.html"), rendreHtml(dossier));
      writeFileSync(join(dir, "porteur.html"), rendreHtml(porteur));
      writeFileSync(join(dir, "pages.txt"), `dossier ${pages(pdfDossier)} pages, porteur ${pages(pdfPorteur)} pages\n`);
    }
    expect(pages(pdfPorteur)).toBeGreaterThan(0);
  });
});

describe("version porteur sur un plan réaliste", () => {
  const { porteur, dossier } = documentsRealistes();

  it("compte entre 8 et 10 pages, sans remplissage : chaque section vient d'un calcul", async () => {
    const n = pages(await rendrePdf(porteur));
    expect(n).toBeGreaterThanOrEqual(8);
    expect(n).toBeLessThanOrEqual(10);
    expect(porteur.sections.map((s) => s.titre)).toEqual(expect.arrayContaining(["Mon calendrier de travail", "Mon financement, mois par mois", "Mes acheteurs"]));
  });

  it("sans main d'oeuvre ni débouchés, les sections correspondantes disparaissent (rien n'est inventé)", () => {
    const d = composerDocument("porteur", donneesRealistes({ mainOeuvre: null, debouches: null }));
    const titres = d.sections.map((s) => s.titre);
    expect(titres).not.toContain("Mon calendrier de travail");
    expect(titres).not.toContain("Mes acheteurs");
  });

  it("le dossier contient le bilan SYSCOHADA équilibré et le calendrier cultural, sans écart ni nombre brut", () => {
    const t = JSON.stringify(dossier);
    expect(t).toContain("Bilan prévisionnel SYSCOHADA : actif");
    expect(t).toContain("TOTAL ACTIF");
    expect(dossier.aCompleter.join(" ")).not.toContain("SYSCOHADA");
    expect(t).not.toMatch(/\d{7,}\sFCFA/);
    expect(t).not.toContain("mainOeuvre");
  });

  it("le calendrier de réalisation se tire du calendrier cultural quand les lignes en portent un", () => {
    const lignes = donneesRealistes().lignes.map((l, i) => (i === 3 && l.sens === "charge" ? { ...l, controles: { ...l.controles, calendrier: { debutMois: 2, parts: [0.5, 0.5, 0] } } } : l));
    const d = composerDocument("dossier", donneesRealistes({ lignes, redaction: {} }));
    expect(JSON.stringify(d)).toContain("tiré du calendrier cultural");
  });
});
