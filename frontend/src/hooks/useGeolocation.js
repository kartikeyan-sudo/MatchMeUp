import { useCallback, useEffect, useState } from 'react';

export const useGeolocation = () => {
  const [permission, setPermission] = useState('prompt'); // 'prompt' | 'granted' | 'denied' | 'unsupported'
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setPermission('unsupported');
      return;
    }

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          setPermission(status.state);
          status.onchange = () => setPermission(status.state);
        })
        .catch(() => null);
    }
  }, []);

  const requestLocation = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setPermission('unsupported');
        reject(new Error('Geolocation is not supported by your browser.'));
        return;
      }

      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPermission('granted');
          setLocating(false);
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          });
        },
        (err) => {
          setLocating(false);
          if (err.code === err.PERMISSION_DENIED) {
            setPermission('denied');
            reject(new Error('Location permission denied. Enable it in browser settings to see nearby students.'));
          } else if (err.code === err.TIMEOUT) {
            reject(new Error('Location request timed out. Please try again.'));
          } else {
            reject(new Error('Could not determine your location.'));
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  }, []);

  return {
    permission,
    locating,
    requestLocation
  };
};
