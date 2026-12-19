"use client";

import { useEffect, useState } from "react";
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  APIProvider,
  APILoadingStatus,
  Circle,
  Map,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";
import { RiFocus3Line } from "@remixicon/react";
import type { RoomCard } from "@/lib/api";
import { formatRupees } from "@/lib/api/format";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

type Pin = Pick<RoomCard, "id" | "title" | "rentPaise" | "publicLocation">;
type Props = {
  rooms: Pin[];
  selectedId: string;
  onSelect?: (id: string) => void;
  exact?: boolean;
};

function fitRooms(map: google.maps.Map, rooms: Pin[], exact: boolean) {
  const bounds = new google.maps.LatLngBounds();
  for (const room of rooms) bounds.extend(room.publicLocation);
  const span = bounds.toSpan();
  if (Math.max(span.lat(), span.lng()) < 0.001) {
    map.setCenter(bounds.getCenter());
    map.setZoom(exact ? 17 : 15);
  } else {
    map.fitBounds(bounds, { top: 96, right: 58, bottom: 60, left: 58 });
  }
}

function RoomPins({ rooms, selectedId, onSelect, exact = false }: Props) {
  const map = useMap();
  const [anchors, setAnchors] = useState<Record<string, "TOP" | "BOTTOM" | "CENTER">>({});

  // Try a price above or below each pin at this zoom. In a crowd, keep a clickable dot.
  useEffect(() => {
    if (!map || rooms.length < 2) return;
    let lastZoom: number | undefined;
    const listener = map.addListener("idle", () => {
      const projection = map.getProjection();
      const zoom = map.getZoom();
      if (!projection || zoom === undefined || zoom === lastZoom) return;
      lastZoom = zoom;
      const scale = 2 ** zoom;
      const labels: { x: number; y: number }[] = [];
      const next: typeof anchors = {};
      for (const room of rooms) {
        const point = projection.fromLatLngToPoint(room.publicLocation);
        if (!point) continue;
        const x = point.x * scale;
        const y = point.y * scale;
        const fits = (center: number) =>
          labels.every((label) => Math.abs(label.x - x) >= 82 || Math.abs(label.y - center) >= 38);
        const offset = fits(y - 24) ? -24 : fits(y + 24) ? 24 : 0;
        next[room.id] = offset < 0 ? "BOTTOM" : offset > 0 ? "TOP" : "CENTER";
        if (offset) labels.push({ x, y: y + offset });
      }
      setAnchors(next);
    });
    return () => listener.remove();
  }, [map, rooms]);

  useEffect(() => {
    if (map) fitRooms(map, rooms, exact);
  }, [map, rooms, exact]);

  const selected = rooms.find((room) => room.id === selectedId);
  useEffect(() => {
    if (map && selected && map.getBounds() && !map.getBounds()?.contains(selected.publicLocation)) {
      map.panTo(selected.publicLocation);
    }
  }, [map, selected]);

  return (
    <>
      {rooms.length === 1 && !exact && (
        <Circle
          center={rooms[0].publicLocation}
          radius={400}
          strokeColor="#214684"
          strokeWeight={1.5}
          fillColor="#214684"
          fillOpacity={0.1}
          clickable={false}
        />
      )}
      {rooms.map((room) => {
        const active = room.id === selectedId;
        const price = formatRupees(room.rentPaise);
        const preferred = rooms.length > 1 ? anchors[room.id] : "BOTTOM";
        const anchor = !preferred || (active && preferred === "CENTER") ? "BOTTOM" : preferred;
        return (
          <AdvancedMarker
            key={room.id}
            position={room.publicLocation}
            anchorPoint={AdvancedMarkerAnchorPoint[anchor]}
            title={`${room.title} · ${price}/month`}
            zIndex={active ? 2 : 1}
            onClick={onSelect ? () => onSelect(room.id) : undefined}
          >
            {anchor === "CENTER" ? (
              <span className="block size-5 rounded-full border-2 border-white bg-midnight shadow-md hover:bg-sun" />
            ) : (
              <span
                className={cn(
                  "relative block rounded-full border border-midnight/20 px-2.5 py-1.5 font-sans text-sm font-bold whitespace-nowrap text-midnight shadow-md transition-transform hover:scale-105",
                  "after:absolute after:left-1/2 after:size-2 after:-translate-x-1/2 after:rounded-full after:border after:border-white after:bg-midnight",
                  anchor === "TOP" ? "mt-2 after:-top-3" : "mb-2 after:-bottom-3",
                  active ? "bg-sun ring-2 ring-midnight" : "bg-white"
                )}
              >
                {price}
              </span>
            )}
          </AdvancedMarker>
        );
      })}
      {map && (
        <button
          type="button"
          aria-label="Reset map view"
          title="Reset map view"
          onClick={() => fitRooms(map, rooms, exact)}
          className="absolute top-3 left-3 grid size-11 cursor-pointer place-items-center rounded-full bg-white text-midnight shadow-md hover:bg-sun focus-visible:ring-2"
        >
          <RiFocus3Line className="size-5" aria-hidden="true" />
        </button>
      )}
    </>
  );
}

function MapContent(props: Props) {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return <Unavailable />;
  }
  if (status !== APILoadingStatus.LOADED) {
    return (
      <div className="grid h-full place-items-center" role="status">
        Loading map…
      </div>
    );
  }
  return (
    <Map
      mapId={env.googleMapsMapId}
      defaultCenter={props.rooms[0].publicLocation}
      defaultZoom={15}
      mapTypeControl={false}
      streetViewControl={false}
      clickableIcons={false}
      zoomControl
      isFractionalZoomEnabled
      cameraControl={false}
    >
      <RoomPins {...props} />
    </Map>
  );
}

function Unavailable() {
  return (
    <p
      role="status"
      className="grid h-full place-items-center bg-muted p-6 text-center text-muted-ink"
    >
      The map is unavailable right now. You can still browse room details below.
    </p>
  );
}

export default function GoogleRoomMap(props: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const mapsWindow = window as Window & { gm_authFailure?: () => void };
    const previous = mapsWindow.gm_authFailure;
    mapsWindow.gm_authFailure = () => setFailed(true);
    return () => {
      mapsWindow.gm_authFailure = previous;
    };
  }, []);

  if (!env.googleMapsApiKey || failed) return <Unavailable />;
  return (
    <APIProvider apiKey={env.googleMapsApiKey} onError={() => setFailed(true)}>
      <MapContent {...props} />
    </APIProvider>
  );
}
