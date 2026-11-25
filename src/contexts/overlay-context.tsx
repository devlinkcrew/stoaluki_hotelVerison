"use client";

import { createContext, useContext, useState, ReactNode } from "react";

type OverlayType = "archives" | "restaurant-detail" | "login" | "settings" | null;

interface OverlayContextType {
  activeOverlay: OverlayType;
  selectedRestaurantId: string | null;
  openOverlay: (type: OverlayType, restaurantId?: string) => void;
  closeOverlay: () => void;
}

const OverlayContext = createContext<OverlayContextType | undefined>(undefined);

export function OverlayProvider({ children }: { children: ReactNode }) {
  const [activeOverlay, setActiveOverlay] = useState<OverlayType>(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);

  const openOverlay = (type: OverlayType, restaurantId?: string) => {
    setActiveOverlay(type);
    if (restaurantId) {
      setSelectedRestaurantId(restaurantId);
    }
  };

  const closeOverlay = () => {
    setActiveOverlay(null);
    setSelectedRestaurantId(null);
  };

  return (
    <OverlayContext.Provider value={{ activeOverlay, selectedRestaurantId, openOverlay, closeOverlay }}>
      {children}
    </OverlayContext.Provider>
  );
}

export function useOverlay() {
  const context = useContext(OverlayContext);
  // Return null functions if not within provider (for pages without overlay support)
  if (context === undefined) {
    return {
      activeOverlay: null as OverlayType,
      selectedRestaurantId: null,
      openOverlay: () => {},
      closeOverlay: () => {},
      isAvailable: false,
    };
  }
  return { ...context, isAvailable: true };
}
