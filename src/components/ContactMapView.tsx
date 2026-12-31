'use client';

import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  KITE_LAT,
  KITE_LNG,
  KITE_MARKER_HTML,
  MAP_ZOOM,
  MOBILE_MAP_MQ,
  getMarkerScreenX,
} from './contactMapConfig';

const KITE_POSITION: [number, number] = [KITE_LAT, KITE_LNG];

const kiteMarkerIcon = L.divIcon({
  className: 'map-leaflet-pin-host',
  html: KITE_MARKER_HTML,
  iconSize: [72, 86],
  iconAnchor: [36, 86],
});

function MapViewSetup() {
  const map = useMap();

  useEffect(() => {
    const applyView = () => {
      map.invalidateSize();
      map.setView(KITE_POSITION, map.getZoom() || MAP_ZOOM, { animate: false });
      const { x: width } = map.getSize();
      const offsetX = width * (getMarkerScreenX() - 0.5);
      map.panBy([-offsetX, 0], { animate: false });
    };

    applyView();
    const timer = window.setTimeout(applyView, 150);
    map.on('resize', applyView);

    const mq = window.matchMedia(MOBILE_MAP_MQ);
    const onBreakpointChange = () => applyView();
    mq.addEventListener('change', onBreakpointChange);

    return () => {
      window.clearTimeout(timer);
      map.off('resize', applyView);
      mq.removeEventListener('change', onBreakpointChange);
    };
  }, [map]);

  return null;
}

function ContactMapView() {
  return (
    <MapContainer
      center={KITE_POSITION}
      zoom={MAP_ZOOM}
      className="contact-map"
      scrollWheelZoom
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <MapViewSetup />
      <Marker position={KITE_POSITION} icon={kiteMarkerIcon} />
    </MapContainer>
  );
}

export default ContactMapView;
