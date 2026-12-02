import { API_BASE_URL } from '../config/api';
import { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSiteSettings } from '../hooks/useSiteSettings';
import type { GalleryImageRecord } from '../types/admin';

gsap.registerPlugin(ScrollTrigger);

const Gallery = () => {
  const galleryRef = useRef<HTMLDivElement>(null);
  const { settings } = useSiteSettings();

  const [images, setImages] = useState<GalleryImageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<GalleryImageRecord | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchGallery = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE_URL}/api/gallery`);
        const json = await res.json();
        if (res.ok && json.success && Array.isArray(json.data)) {
          if (isMounted) setImages(json.data);
        } else if (isMounted) {
          setError(json.message || 'Unable to load gallery images.');
        }
      } catch {
        if (isMounted) {
          setError('Unable to connect to the server to load gallery images.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchGallery();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loading && images.length > 0 && galleryRef.current) {
      const items = galleryRef.current.querySelectorAll('.gallery-item');
      gsap.fromTo(
        items,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power2.out',
        }
      );
    }
  }, [loading, images]);

  return (
    <div className="min-h-screen bg-background-light">
      {/* Hero Section */}
      <header className="relative pt-32 pb-20 overflow-hidden min-h-[55vh] flex items-center bg-background-dark">
        <div className="absolute inset-0 bg-gradient-to-br from-background-dark via-[#2c1a0e] to-background-dark opacity-95"></div>
        <div className="absolute inset-0 bg-pattern opacity-10"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-12">
          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight drop-shadow-md">
              Gallery of Love &amp; <span className="text-primary">Compassion</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-200 mb-4 font-light leading-relaxed max-w-xl">
              Glimpse into the sacred sanctuary where every life is cherished and every moment tells a story of devotion and care.
            </p>
          </div>
        </div>
      </header>

      {/* Gallery Grid Section */}
      <section className="py-20 bg-background-light relative">
        <div className="absolute inset-0 bg-pattern"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-primary font-bold tracking-wider uppercase text-sm">Visual Stories</span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 mb-4">
              Moments from Our Sanctuary
            </h2>
            <div className="w-20 h-1 bg-primary mx-auto rounded-full"></div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="aspect-square rounded-2xl bg-stone-200/70 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="max-w-lg mx-auto text-center py-14 px-6 bg-white rounded-2xl shadow-md border border-red-100">
              <span className="material-icons text-4xl text-red-500 mb-3">cloud_off</span>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Gallery Unavailable</h3>
              <p className="text-sm text-gray-600">{error}</p>
            </div>
          ) : images.length === 0 ? (
            <div className="max-w-lg mx-auto text-center py-16 px-6 bg-white rounded-2xl shadow-sm border border-stone-200/70">
              <span className="material-icons text-5xl text-primary/60 mb-3">photo_library</span>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Photos Published Yet</h3>
              <p className="text-sm text-gray-600">
                New photographs from our Ashram and Gaushala will appear here soon.
              </p>
            </div>
          ) : (
            <div ref={galleryRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {images.map((image) => (
                <div
                  key={image.id}
                  onClick={() => setSelectedImage(image)}
                  className="gallery-item group relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 aspect-square cursor-pointer bg-stone-100"
                >
                  <img
                    src={image.imageUrl}
                    alt={image.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
                    <div>
                      <h3 className="text-white font-bold text-lg">{image.title}</h3>
                      {image.description && (
                        <p className="text-gray-200 text-sm mt-0.5">{image.description}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* View More on Instagram */}
          {settings.instagramUrl && (
            <div className="mt-14 text-center">
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-3 px-8 py-4 text-base font-bold text-white transition-all duration-200 bg-primary rounded-xl hover:bg-primary-dark shadow-xl hover:shadow-primary/40 hover:-translate-y-1"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                <span>View More</span>
                <span className="material-icons text-lg">open_in_new</span>
              </a>
              <p className="text-sm text-gray-500 mt-3">
                See newer pictures &amp; daily updates on our official Instagram page
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-background-dark rounded-2xl overflow-hidden shadow-2xl border border-white/10"
          >
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-primary text-white flex items-center justify-center transition-colors"
              aria-label="Close preview"
            >
              <span className="material-icons">close</span>
            </button>
            <div className="max-h-[75vh] bg-black flex items-center justify-center">
              <img
                src={selectedImage.imageUrl}
                alt={selectedImage.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="p-5 text-white">
              <h3 className="text-lg font-bold">{selectedImage.title}</h3>
              {selectedImage.description && (
                <p className="text-sm text-gray-300 mt-1">{selectedImage.description}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CTA Section */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Be Part of Our Journey
          </h2>
          <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
            Your support helps us continue providing a safe haven for these gentle beings. Join us in making a difference.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/donate"
              className="inline-flex items-center justify-center px-8 py-4 text-base font-bold text-white transition-all duration-200 bg-primary rounded-xl hover:bg-primary-dark shadow-xl hover:shadow-primary/40 hover:-translate-y-1"
            >
              Donate Now
              <span className="material-icons ml-2">favorite</span>
            </a>
            <a
              href="/contact"
              className="inline-flex items-center justify-center px-8 py-4 text-base font-semibold text-gray-700 transition-all duration-200 bg-gray-100 border border-gray-200 rounded-xl hover:bg-gray-200 hover:-translate-y-1"
            >
              Contact Us
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Gallery;
