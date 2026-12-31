'use client';

import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { GOOGLE_MAPS_API_KEY } from '../utils/googleMaps';
import ContactGoogleMap from './ContactGoogleMap';

// OpenStreetMap fallback, only downloaded when Google Maps is unavailable.
const ContactMapView = dynamic(() => import('./ContactMapView'), {
  ssr: false,
  loading: () => <div className="contact-map contact-map--loading" aria-hidden="true" />,
});

// Google reports a rejected key only once per page load, so remember it across visits.
let googleMapsFailed = false;

function ContactMap() {
  const [useFallback, setUseFallback] = useState(!GOOGLE_MAPS_API_KEY || googleMapsFailed);
  const handleError = useCallback(() => {
    googleMapsFailed = true;
    setUseFallback(true);
  }, []);

  return (
    <div className="map-embed-wrap">
      {useFallback ? <ContactMapView /> : <ContactGoogleMap onError={handleError} />}
    </div>
  );
}

export default ContactMap;
