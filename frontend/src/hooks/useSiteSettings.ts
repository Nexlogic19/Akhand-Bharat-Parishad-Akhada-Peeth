import { API_BASE_URL } from '../config/api';
import { useState, useEffect } from 'react';
import type { SiteContactSettings } from '../types/admin';

export const DEFAULT_SITE_SETTINGS: SiteContactSettings = {
  phone: '9536713444',
  email: 'brahmananadmaharaj1@gmail.com',
  address: 'Akhada Peeth Ashram, Mathura Vrindavan, Uttar Pradesh',
  whatsapp: '8755561112',
  hours: '6:00 AM - 8:00 PM',
  facebookUrl: 'https://www.facebook.com/share/1JAe2PLcdN/',
  youtubeUrl: 'https://youtube.com/@dharmpeeth?si=8zFOB0tzHATUzGAK',
  instagramUrl: 'https://www.instagram.com/brmhanadmaharaj_ji?jplx=YmF4anM2dDZxODJr',
};

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteContactSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/settings/public`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && isMounted) {
            setSettings({
              phone: json.data.phone || DEFAULT_SITE_SETTINGS.phone,
              email: json.data.email || DEFAULT_SITE_SETTINGS.email,
              address: json.data.address || DEFAULT_SITE_SETTINGS.address,
              whatsapp: json.data.whatsapp || DEFAULT_SITE_SETTINGS.whatsapp,
              hours: json.data.hours || DEFAULT_SITE_SETTINGS.hours,
              facebookUrl: json.data.facebookUrl || DEFAULT_SITE_SETTINGS.facebookUrl,
              youtubeUrl: json.data.youtubeUrl || DEFAULT_SITE_SETTINGS.youtubeUrl,
              instagramUrl: json.data.instagramUrl || DEFAULT_SITE_SETTINGS.instagramUrl,
            });
          }
        }
      } catch {
        // Silently preserve defaults on network failure
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchSettings();
    return () => {
      isMounted = false;
    };
  }, []);

  return { settings, loading };
}
