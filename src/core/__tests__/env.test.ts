import { variableServeur } from "../env";

describe("variableServeur", () => {
  const sauvegarde = { ...process.env };

  afterEach(() => {
    process.env = { ...sauvegarde };
  });

  it("lit les variables Supabase définies", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://exemple.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "cle-anon";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "cle-service";

    expect(variableServeur("NEXT_PUBLIC_SUPABASE_URL")).toBe("https://exemple.supabase.co");
    expect(variableServeur("NEXT_PUBLIC_SUPABASE_ANON_KEY")).toBe("cle-anon");
    expect(variableServeur("SUPABASE_SERVICE_ROLE_KEY")).toBe("cle-service");
  });

  it("signale explicitement une variable manquante", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(() => variableServeur("NEXT_PUBLIC_SUPABASE_URL")).toThrow("NEXT_PUBLIC_SUPABASE_URL");
  });
});
