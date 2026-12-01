-- Table to store dynamic public gallery images managed from Admin Panel
CREATE TABLE IF NOT EXISTS public.gallery_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL,
    image_path TEXT NOT NULL UNIQUE,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
    mime_type TEXT NOT NULL DEFAULT 'image/webp',
    width INTEGER,
    height INTEGER,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Index for fast public gallery queries (ordered by display_order, then newest first)
CREATE INDEX IF NOT EXISTS idx_gallery_published_order
    ON public.gallery_images (is_published, display_order ASC, created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;

-- Allow public read access only for published images
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'gallery_images'
          AND policyname = 'Public can view published gallery images'
    ) THEN
        CREATE POLICY "Public can view published gallery images"
            ON public.gallery_images
            FOR SELECT
            TO anon, authenticated
            USING (is_published = true);
    END IF;
END $$;
