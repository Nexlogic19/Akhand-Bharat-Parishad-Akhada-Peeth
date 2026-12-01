-- Table to store public site contact & organization details
CREATE TABLE IF NOT EXISTS public.site_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone TEXT NOT NULL DEFAULT '9536713444',
    email TEXT NOT NULL DEFAULT 'brahmananadmaharaj1@gmail.com',
    address TEXT NOT NULL DEFAULT 'Akhada Peeth Ashram, Mathura Vrindavan, Uttar Pradesh',
    whatsapp TEXT NOT NULL DEFAULT '8755561112',
    hours TEXT NOT NULL DEFAULT '6:00 AM - 8:00 PM',
    facebook_url TEXT NOT NULL DEFAULT 'https://www.facebook.com/share/1JAe2PLcdN/',
    youtube_url TEXT NOT NULL DEFAULT 'https://youtube.com/@dharmpeeth?si=8zFOB0tzHATUzGAK',
    instagram_url TEXT NOT NULL DEFAULT 'https://www.instagram.com/brmhanadmaharaj_ji?jplx=YmF4anM2dDZxODJr',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Seed initial row if table is empty
INSERT INTO public.site_settings (phone, email, address, whatsapp, hours, facebook_url, youtube_url, instagram_url)
SELECT 
    '9536713444',
    'brahmananadmaharaj1@gmail.com',
    'Akhada Peeth Ashram, Mathura Vrindavan, Uttar Pradesh',
    '8755561112',
    '6:00 AM - 8:00 PM',
    'https://www.facebook.com/share/1JAe2PLcdN/',
    'https://youtube.com/@dharmpeeth?si=8zFOB0tzHATUzGAK',
    'https://www.instagram.com/brmhanadmaharaj_ji?jplx=YmF4anM2dDZxODJr'
WHERE NOT EXISTS (SELECT 1 FROM public.site_settings);
