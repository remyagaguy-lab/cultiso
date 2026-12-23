"use client";

import { useState } from "react";

export function Partage({ adresse, titre }: { adresse: string; titre: string }) {
  const [dit, setDit] = useState("Copier le lien");
  const copier = async () => {
    try { await navigator.clipboard.writeText(adresse); setDit("Lien copié"); } catch { setDit("Copie impossible"); }
    setTimeout(() => setDit("Copier le lien"), 2500);
  };
  return (
    <div className="sp-art-partage">
      <a className="cs-btn cs-btn-outline cs-btn-sm" href={`https://wa.me/?text=${encodeURIComponent(`${titre} ${adresse}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a className="cs-btn cs-btn-outline cs-btn-sm" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(adresse)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      <button type="button" className="cs-btn cs-btn-outline cs-btn-sm" onClick={copier}><span role="status">{dit}</span></button>
    </div>
  );
}
