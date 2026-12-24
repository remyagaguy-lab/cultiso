"use client";

import React from "react";
import BoutiqueClient from "../BoutiqueClient";
import CatalogueMarcheClient from "../CatalogueMarcheClient";
import LivreurPwaClient from "../LivreurPwaClient";
import SuiviLivraisonClient from "../SuiviLivraisonClient";
import { AchatsReel } from "./AchatsReel";
import { BoutiqueReelle } from "./BoutiqueReelle";
import { CatalogueReel } from "./CatalogueReel";
import { LivreurReel } from "./LivreurReel";
import { useMarcheDemo } from "./outils";

// Une entreprise de l'appareil garde les écrans de démonstration ; un compte réel ne voit que des données de la base.
export const PageCatalogue = () => (useMarcheDemo() ? <CatalogueMarcheClient /> : <CatalogueReel />);
export const PageAchats = () => (useMarcheDemo() ? <SuiviLivraisonClient /> : <AchatsReel />);
export const PageBoutiqueVendeur = () => (useMarcheDemo() ? <BoutiqueClient /> : <BoutiqueReelle />);
export const PageCourses = () => (useMarcheDemo() ? <LivreurPwaClient /> : <LivreurReel />);
