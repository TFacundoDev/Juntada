import { useEffect, useRef, useState } from "react";
import { useClickOutside } from "./useClickOutside";

/**
 * Toggles de UI del header (dropdown de perfil / reglas) — extraído de
 * useAppNavigation.ts. Separado de useAppDialogs porque no son
 * confirmaciones, son simples toggles de visibilidad.
 */
export function useHeaderUI(loggedIn = true) {
  // Despite the name, this drives the profile/avatar dropdown in the header
  // (AppHeader's jt-home-profile-wrap/ProfilePanel) — the actual "crear/
  // unirme a un grupo" menu is GroupMenuDropdown, a self-contained sibling
  // component with its own state. Two unrelated triggers sitting next to
  // each other in the same navbar, easy to conflate by name alone.
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [showRules, setShowRules] = useState(false);

  useClickOutside(profileMenuRef, showProfileMenu, () => setShowProfileMenu(false));

  // App no se desmonta al cerrar sesión, así que este estado sobrevivía: quien
  // cerraba sesión desde el menú de perfil y volvía a entrar lo encontraba
  // abierto, y el primer clic en "Tu perfil" lo cerraba en vez de abrirlo.
  useEffect(() => {
    if (!loggedIn) setShowProfileMenu(false);
  }, [loggedIn]);

  return {
    showProfileMenu,
    setShowProfileMenu,
    profileMenuRef,
    showRules,
    setShowRules,
  };
}
