import React from "react";
import { SECTIONS_MEGA_MENU } from "./marketing-nav";
import { MegaMenuPanel } from "./MegaMenuPanel";

export const MegaMenuResources = ({
  isOpen = false,
  onClose = () => {},
  onPointerEnter,
  onPointerLeave,
}: {
  isOpen?: boolean;
  onClose?: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
}) => (
  <MegaMenuPanel
    section={SECTIONS_MEGA_MENU.ressources}
    isOpen={isOpen}
    onClose={onClose}
    onPointerEnter={onPointerEnter}
    onPointerLeave={onPointerLeave}
  />
);
