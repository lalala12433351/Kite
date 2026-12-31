/** Public browser key: restrict it by website and API in Google Cloud. */
export const GOOGLE_MAPS_API_KEY = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '').trim();

const CALLBACK_NAME = '__kiteGoogleMapsReady';

let mapsPromise: Promise<any> | null = null;

/** Loads the Maps JavaScript API once and resolves with `google.maps`. */
export function loadGoogleMaps(apiKey: string): Promise<any> {
  if (mapsPromise) return mapsPromise;

  mapsPromise = new Promise((resolve, reject) => {
    const win = window as any;
    const script = document.createElement('script');
    const params = new URLSearchParams({
      key: apiKey,
      v: 'weekly',
      loading: 'async',
      callback: CALLBACK_NAME,
    });

    win[CALLBACK_NAME] = () => {
      delete win[CALLBACK_NAME];
      resolve(win.google.maps);
    };
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = () => {
      mapsPromise = null;
      script.remove();
      reject(new Error('Google Maps script failed to load'));
    };
    document.head.appendChild(script);
  });

  return mapsPromise;
}
