"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { Taches } from "@/components/taches/Taches";

export default function PageTaches() {
  return <SiDemo>{(membre) => <Taches membre={membre} />}</SiDemo>;
}
