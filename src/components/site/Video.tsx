"use client";

import { useState } from "react";
import { PlayIcon } from "@solar-icons/react/linear";

/** Une vidéo YouTube. Rien n'est chargé avant le geste du lecteur : ni données mobiles, ni témoin de connexion. */
export function Video({ id }: { id: string }) {
  const [lue, setLue] = useState(false);
  return (
    <div className="sp-video">
      {lue
        ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title="Vidéo" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        : <button type="button" onClick={() => setLue(true)}><PlayIcon aria-hidden="true" /><b>Lire la vidéo</b><span>Elle s&apos;ouvre depuis YouTube et consomme des données.</span></button>}
    </div>
  );
}
