'use client';

import { useEffect, useRef } from 'react';
import { GOOGLE_MAPS_API_KEY, loadGoogleMaps } from '../utils/googleMaps';
import {
  KITE_LAT,
  KITE_LNG,
  KITE_MARKER_HTML,
  MAP_ZOOM,
  MOBILE_MAP_MQ,
  getMarkerScreenX,
} from './contactMapConfig';

const KITE_POSITION = { lat: KITE_LAT, lng: KITE_LNG };

/** Map centre that places the pin at its configured horizontal screen position. */
function getOffsetCenter(width: number, zoom: number) {
  const offsetX = width * (getMarkerScreenX() - 0.5);
  const degreesPerPixel = 360 / (256 * 2 ** zoom);
  return { lat: KITE_LAT, lng: KITE_LNG - offsetX * degreesPerPixel };
}

/** Custom HTML pin. An OverlayView needs no Map ID, unlike AdvancedMarkerElement. */
function createKitePin(maps: any) {
  const pin = new maps.OverlayView();
  let host: HTMLDivElement | null = null;

  pin.onAdd = () => {
    // Google provides no panes when it rejects the key.
    const panes = pin.getPanes();
    if (!panes) return;
    host = document.createElement('div');
    host.className = 'map-google-pin-host';
    host.innerHTML = KITE_MARKER_HTML;
    panes.overlayMouseTarget.appendChild(host);
  };
  pin.draw = () => {
    const point = pin.getProjection()?.fromLatLngToDivPixel(new maps.LatLng(KITE_POSITION));
    if (host && point) {
      host.style.left = `${point.x}px`;
      host.style.top = `${point.y}px`;
    }
  };
  pin.onRemove = () => {
    host?.remove();
    host = null;
  };

  return pin;
}

function ContactGoogleMap({ onError }: { onError: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    let cleanup = () => {};

    // Google calls this global when the key is invalid or not allowed on this site.
    const handleAuthFailure = () => {
      if (active) onError();
    };
    (window as any).gm_authFailure = handleAuthFailure;

    loadGoogleMaps(GOOGLE_MAPS_API_KEY)
      .then((maps) => {
        const container = containerRef.current;
        if (!active || !container) return;

        const map = new maps.Map(container, {
          center: getOffsetCenter(container.clientWidth, MAP_ZOOM),
          zoom: MAP_ZOOM,
          maxZoom: 20,
          gestureHandling: 'greedy',
          mapTypeControl: false,
          streetViewControl: false,
          cameraControl: false,
          zoomControl: true,
        });
        const pin = createKitePin(maps);
        pin.setMap(map);

        const recenter = () => {
          map.setCenter(getOffsetCenter(container.clientWidth, map.getZoom() ?? MAP_ZOOM));
        };
        const resizeObserver = new ResizeObserver(recenter);
        resizeObserver.observe(container);
        const mq = window.matchMedia(MOBILE_MAP_MQ);
        mq.addEventListener('change', recenter);

        cleanup = () => {
          resizeObserver.disconnect();
          mq.removeEventListener('change', recenter);
          pin.setMap(null);
          maps.event.clearInstanceListeners(map);
        };
      })
      .catch((error) => {
        console.error('Google Maps could not be loaded', error);
        if (active) onError();
      });

    return () => {
      active = false;
      cleanup();
      if ((window as any).gm_authFailure === handleAuthFailure) {
        delete (window as any).gm_authFailure;
      }
    };
  }, [onError]);

  return <div ref={containerRef} className="contact-map contact-map--google" />;
}

export default ContactGoogleMap;
