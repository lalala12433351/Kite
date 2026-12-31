export const KITE_LAT = 12.92199144490488;
export const KITE_LNG = 77.63651978088221;
export const MAP_ZOOM = 16;

export const KITE_MARKER_HTML = `
    <div class="map-custom-marker" aria-hidden="true">
      <div class="map-custom-marker__body">
        <img src="/favicon.png" alt="" />
      </div>
      <span class="map-custom-marker__tip"></span>
    </div>
  `.trim();

/** Pin horizontal position from the left edge of the map (0–1). */
const MARKER_SCREEN_X_DESKTOP = 0.64;
const MARKER_SCREEN_X_MOBILE = 0.5;
export const MOBILE_MAP_MQ = '(max-width: 768px)';

export function getMarkerScreenX() {
  if (typeof window === 'undefined') {
    return MARKER_SCREEN_X_DESKTOP;
  }
  return window.matchMedia(MOBILE_MAP_MQ).matches
    ? MARKER_SCREEN_X_MOBILE
    : MARKER_SCREEN_X_DESKTOP;
}
