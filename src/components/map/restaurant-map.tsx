"use client";

import {
  Map,
  useMap,
  AdvancedMarker,
} from "@vis.gl/react-google-maps";
import { useCallback, useEffect, useState, useMemo, useRef } from "react";
import { RestaurantMarker } from "./restaurant-marker";
import type { RestaurantWithDetails } from "@/types/database";

interface RestaurantMapProps {
  restaurants: RestaurantWithDetails[];
  initialCenter?: google.maps.LatLngLiteral;
  initialZoom?: number;
  selectedId?: string | null;
  onMarkerClick?: (restaurant: RestaurantWithDetails) => void;
  onBoundsChange?: (bounds: google.maps.LatLngBounds) => void;
}

// Default center: Tokyo Station
const DEFAULT_CENTER = { lat: 35.6812, lng: 139.7671 };
const DEFAULT_ZOOM = 14;

export function RestaurantMap({
  restaurants,
  initialCenter = DEFAULT_CENTER,
  initialZoom = DEFAULT_ZOOM,
  selectedId,
  onMarkerClick,
  onBoundsChange,
}: RestaurantMapProps) {
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";
  const [selectedRestaurant, setSelectedRestaurant] =
    useState<RestaurantWithDetails | null>(null);
  const [prevSelectedId, setPrevSelectedId] = useState(selectedId);

  // Update selected restaurant when selectedId prop changes
  if (selectedId !== prevSelectedId) {
    setPrevSelectedId(selectedId);
    if (selectedId) {
      const restaurant = restaurants.find((r) => r.id === selectedId);
      if (restaurant) {
        setSelectedRestaurant(restaurant);
      }
    } else {
      setSelectedRestaurant(null);
    }
  }

  const handleMarkerClick = useCallback(
    (restaurant: RestaurantWithDetails) => {
      setSelectedRestaurant(restaurant);
      onMarkerClick?.(restaurant);
    },
    [onMarkerClick]
  );

  const handleInfoWindowClose = useCallback(() => {
    setSelectedRestaurant(null);
  }, []);

  const handleMapClick = useCallback(() => {
    setSelectedRestaurant(null);
  }, []);

  return (
    <>
      <Map
        mapId={mapId}
        defaultCenter={initialCenter}
        defaultZoom={initialZoom}
        gestureHandling="greedy"
        disableDefaultUI={true}
        className="w-full h-full"
        onClick={handleMapClick}
      >
        <MapEventHandler onBoundsChange={onBoundsChange} />
        <MapCenterHandler />
        <CurrentLocationMarker />
        <ClusteredMarkers
          restaurants={restaurants}
          selectedRestaurant={selectedRestaurant}
          onMarkerClick={handleMarkerClick}
          onInfoWindowClose={handleInfoWindowClose}
        />
      </Map>
      <CurrentLocationHandler />
    </>
  );
}

// Clustered markers component
function ClusteredMarkers({
  restaurants,
  selectedRestaurant,
  onMarkerClick,
  onInfoWindowClose,
}: {
  restaurants: RestaurantWithDetails[];
  selectedRestaurant: RestaurantWithDetails | null;
  onMarkerClick: (restaurant: RestaurantWithDetails) => void;
  onInfoWindowClose: () => void;
}) {
  const map = useMap();
  const [clusters, setClusters] = useState<
    Array<{
      id: string;
      position: google.maps.LatLngLiteral;
      count: number;
      restaurants: RestaurantWithDetails[];
    }>
  >([]);
  const [zoom, setZoom] = useState(14);

  // Prepare restaurant positions
  const restaurantsWithPosition = useMemo(() => {
    return restaurants
      .map((r) => {
        const lat = r.latitude ?? r.manual_latitude;
        const lng = r.longitude ?? r.manual_longitude;
        if (!lat || !lng) return null;
        return {
          restaurant: r,
          position: { lat: Number(lat), lng: Number(lng) },
        };
      })
      .filter(Boolean) as Array<{
      restaurant: RestaurantWithDetails;
      position: google.maps.LatLngLiteral;
    }>;
  }, [restaurants]);

  // Calculate clusters based on zoom level
  useEffect(() => {
    if (!map) return;

    const calculateClusters = () => {
      const currentZoom = map.getZoom() || 14;
      setZoom(currentZoom);

      // If zoomed in enough, show individual markers
      if (currentZoom >= 14) {
        setClusters([]);
        return;
      }

      // Calculate grid-based clustering
      const gridSize = Math.pow(2, 14 - currentZoom) * 0.01; // Adjust grid size based on zoom
      const clusterRecord: Record<
        string,
        {
          restaurants: RestaurantWithDetails[];
          sumLat: number;
          sumLng: number;
        }
      > = {};

      restaurantsWithPosition.forEach(({ restaurant, position }) => {
        const gridX = Math.floor(position.lng / gridSize);
        const gridY = Math.floor(position.lat / gridSize);
        const key = `${gridX},${gridY}`;

        if (!clusterRecord[key]) {
          clusterRecord[key] = { restaurants: [], sumLat: 0, sumLng: 0 };
        }

        clusterRecord[key].restaurants.push(restaurant);
        clusterRecord[key].sumLat += position.lat;
        clusterRecord[key].sumLng += position.lng;
      });

      const newClusters = Object.entries(clusterRecord).map(
        ([key, data]) => ({
          id: key,
          position: {
            lat: data.sumLat / data.restaurants.length,
            lng: data.sumLng / data.restaurants.length,
          },
          count: data.restaurants.length,
          restaurants: data.restaurants,
        })
      );

      setClusters(newClusters);
    };

    calculateClusters();

    const listener = map.addListener("zoom_changed", calculateClusters);
    const idleListener = map.addListener("idle", calculateClusters);

    return () => {
      google.maps.event.removeListener(listener);
      google.maps.event.removeListener(idleListener);
    };
  }, [map, restaurantsWithPosition]);

  // Handle cluster click - zoom in
  const handleClusterClick = useCallback(
    (cluster: { position: google.maps.LatLngLiteral; count: number }) => {
      if (map) {
        map.panTo(cluster.position);
        const currentZoom = map.getZoom() || 10;
        map.setZoom(Math.min(currentZoom + 2, 16));
      }
    },
    [map]
  );

  // If zoomed in, show individual markers
  if (zoom >= 14 || clusters.length === 0) {
    return (
      <>
        {restaurantsWithPosition.map(({ restaurant, position }) => (
          <RestaurantMarker
            key={restaurant.id}
            restaurant={restaurant}
            position={position}
            isSelected={selectedRestaurant?.id === restaurant.id}
            onClick={() => onMarkerClick(restaurant)}
            onInfoWindowClose={onInfoWindowClose}
          />
        ))}
      </>
    );
  }

  // Show cluster markers
  return (
    <>
      {clusters.map((cluster) =>
        cluster.count === 1 ? (
          <RestaurantMarker
            key={cluster.restaurants[0].id}
            restaurant={cluster.restaurants[0]}
            position={cluster.position}
            isSelected={selectedRestaurant?.id === cluster.restaurants[0].id}
            onClick={() => onMarkerClick(cluster.restaurants[0])}
            onInfoWindowClose={onInfoWindowClose}
          />
        ) : (
          <AdvancedMarker
            key={cluster.id}
            position={cluster.position}
            onClick={() => handleClusterClick(cluster)}
          >
            <div
              className="flex items-center justify-center bg-[#2d5a4c] text-white font-bold text-lg rounded-full shadow-lg cursor-pointer hover:scale-110 transition-transform"
              style={{
                width: Math.min(40 + cluster.count * 2, 60),
                height: Math.min(40 + cluster.count * 2, 60),
              }}
            >
              {cluster.count}
            </div>
          </AdvancedMarker>
        )
      )}
    </>
  );
}

interface MoveMapCenterDetail {
  lat: number;
  lng: number;
}

function MapCenterHandler() {
  const map = useMap();

  useEffect(() => {
    const handleMoveMapCenter = (event: Event) => {
      if (!map) return;
      const { detail } = event as CustomEvent<MoveMapCenterDetail>;
      map.panTo(detail);
    };

    window.addEventListener("moveMapCenter", handleMoveMapCenter);
    return () => {
      window.removeEventListener("moveMapCenter", handleMoveMapCenter);
    };
  }, [map]);

  return null;
}

// Separate component to handle map events
function MapEventHandler({
  onBoundsChange,
}: {
  onBoundsChange?: (bounds: google.maps.LatLngBounds) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !onBoundsChange) return;

    const listener = map.addListener("idle", () => {
      const bounds = map.getBounds();
      if (bounds) {
        onBoundsChange(bounds);
      }
    });

    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map, onBoundsChange]);

  return null;
}

// Current location handler component (listens for event from header + auto-centers on load)
function CurrentLocationHandler() {
  const map = useMap();
  const hasInitializedRef = useRef(false);

  // Auto-center on user's location when map loads
  useEffect(() => {
    if (!map || hasInitializedRef.current) return;

    if (!navigator.geolocation) return;

    hasInitializedRef.current = true;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        map.panTo({ lat: latitude, lng: longitude });
        map.setZoom(13);

        // Store location in sessionStorage for the marker to read
        sessionStorage.setItem(
          "currentLocation",
          JSON.stringify({ lat: latitude, lng: longitude })
        );
        window.dispatchEvent(new Event("currentLocationUpdated"));
      },
      (error) => {
        // Silently fail on initial load - don't show alert
        console.log("Initial geolocation failed:", error.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, [map]);

  // Listen for manual location requests from header
  useEffect(() => {
    const handleRequest = () => {
      if (!map || !navigator.geolocation) {
        alert("位置情報が利用できません");
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          map.panTo({ lat: latitude, lng: longitude });
          map.setZoom(13);

          // Store location in sessionStorage for the marker to read
          sessionStorage.setItem(
            "currentLocation",
            JSON.stringify({ lat: latitude, lng: longitude })
          );
          window.dispatchEvent(new Event("currentLocationUpdated"));
        },
        (error) => {
          console.error("Geolocation error:", error);
          alert("現在位置を取得できませんでした");
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    };

    window.addEventListener("requestCurrentLocation", handleRequest);
    return () => {
      window.removeEventListener("requestCurrentLocation", handleRequest);
    };
  }, [map]);

  return null;
}

// Current location marker component
function CurrentLocationMarker() {
  const [location, setLocation] = useState<google.maps.LatLngLiteral | null>(
    null
  );

  useEffect(() => {
    const handleLocationUpdate = () => {
      const stored = sessionStorage.getItem("currentLocation");
      if (stored) {
        setLocation(JSON.parse(stored));
      }
    };

    // Check for existing location
    handleLocationUpdate();

    // Listen for updates
    window.addEventListener("currentLocationUpdated", handleLocationUpdate);
    return () => {
      window.removeEventListener("currentLocationUpdated", handleLocationUpdate);
    };
  }, []);

  if (!location) return null;

  return (
    <AdvancedMarker position={location}>
      <div className="relative">
        <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-lg" />
        <div className="absolute inset-0 w-4 h-4 bg-blue-500 rounded-full animate-ping opacity-75" />
      </div>
    </AdvancedMarker>
  );
}

// Map loading skeleton
export function RestaurantMapSkeleton() {
  return (
    <div className="w-full h-full bg-gray-100 animate-pulse flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-gray-300 border-t-gray-600 rounded-full animate-spin mx-auto"></div>
        <p className="mt-4 text-gray-500">地図を読み込み中...</p>
      </div>
    </div>
  );
}
