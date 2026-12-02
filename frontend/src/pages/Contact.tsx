import { API_BASE_URL } from '../config/api';
import { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useSiteSettings } from '../hooks/useSiteSettings';

const Contact = () => {
  const formRef = useRef<HTMLDivElement>(null);
  const { settings } = useSiteSettings();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setFeedback({ type: 'error', message: 'Please fill in your name, email, and message.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/email/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setFeedback({
          type: 'success',
          message: 'Namaste! Your message has been sent successfully. A confirmation has been sent to your email.',
        });
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        setFeedback({
          type: 'error',
          message: data.message || 'Unable to deliver message at this moment. Please try again.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error. Please verify the backend service is running.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (formRef.current) {
      gsap.fromTo(
        formRef.current.querySelectorAll('.contact-element'),
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'power3.out' }
      );
    }
  }, []);

  return (
    <div className="bg-background-light min-h-screen pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Contact <span className="text-primary">Us</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get in touch with us for any queries or support
          </p>
        </div>

        <div ref={formRef} className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div className="space-y-8">
            <div className="contact-element bg-white p-8 rounded-2xl shadow-xl">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="material-icons text-primary">call</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-gray-900">
                    Phone & WhatsApp
                  </h3>
                  <div className="space-y-1">
                    <p className="text-gray-600">
                      <span className="text-xs text-gray-500 font-medium block">Phone Call:</span>
                      <a href={`tel:${settings.phone}`} className="hover:text-primary transition-colors font-medium">
                        +91 {settings.phone}
                      </a>
                    </p>
                    {settings.whatsapp && (
                      <p className="text-gray-600 pt-1">
                        <span className="text-xs text-gray-500 font-medium block">WhatsApp Chat:</span>
                        <a
                          href={`https://wa.me/91${settings.whatsapp.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#25D366] hover:underline font-medium inline-flex items-center gap-1.5"
                        >
                          <span>+91 {settings.whatsapp}</span>
                          <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Chat</span>
                        </a>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="contact-element bg-white p-8 rounded-2xl shadow-xl">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="material-icons text-primary">email</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-gray-900">
                    Email
                  </h3>
                  <p className="text-gray-600">
                    <a href={`mailto:${settings.email}`} className="hover:text-primary transition-colors font-medium break-all">
                      {settings.email}
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <div className="contact-element bg-white p-8 rounded-2xl shadow-xl">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="material-icons text-primary">home</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-gray-900">
                    Address
                  </h3>
                  <p className="text-gray-600 whitespace-pre-line">
                    {settings.address}
                  </p>
                  {settings.hours && (
                    <p className="text-xs text-primary font-semibold mt-2">
                      Timings: {settings.hours}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="contact-element bg-white p-8 rounded-2xl shadow-xl">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="material-icons text-primary">share</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2 text-gray-900">
                    Follow & Connect
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Stay connected with our ashram on official social handles:
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {settings.facebookUrl && (
                      <a
                        href={settings.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 text-[#1877F2] hover:bg-blue-100 font-semibold text-xs transition-colors"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                        <span>Facebook</span>
                      </a>
                    )}
                    {settings.instagramUrl && (
                      <a
                        href={settings.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-pink-50 text-[#E4405F] hover:bg-pink-100 font-semibold text-xs transition-colors"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                        </svg>
                        <span>Instagram</span>
                      </a>
                    )}
                    {settings.whatsapp && (
                      <a
                        href={`https://wa.me/91${settings.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 text-[#25D366] hover:bg-emerald-100 font-semibold text-xs transition-colors"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.54 1.77.822 2.791.823h.001c3.181 0 5.768-2.587 5.769-5.766.001-3.182-2.585-5.769-5.77-5.769zm3.385 8.196c-.144.405-.837.774-1.17.824-.312.045-.698.077-2.115-.509-1.745-.722-2.871-2.493-2.958-2.609-.086-.115-.705-.938-.705-1.791 0-.853.447-1.273.606-1.446.159-.173.346-.217.462-.217.115 0 .231.001.332.006.107.005.25-.041.391.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.353.101.173.45 1.056 1.341 1.583.743.44 1.151.492 1.314.593.163.101.26.087.357-.029.098-.116.419-.491.535-.665.115-.173.23-.144.389-.086.159.058 1.011.477 1.184.564.173.087.289.13.332.202.043.072.043.419-.101.824zM12 2C6.477 2 2 6.477 2 12c0 1.891.523 3.662 1.434 5.177L2 22l4.957-1.398A9.957 9.957 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" />
                        </svg>
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="contact-element bg-white p-8 rounded-2xl shadow-xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Send us a Message
            </h2>

            {feedback && (
              <div
                className={`mb-6 p-4 rounded-xl text-sm flex items-start gap-3 border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                <span className="material-icons text-base mt-0.5">
                  {feedback.type === 'success' ? 'check_circle' : 'error'}
                </span>
                <span>{feedback.message}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-shadow"
                  placeholder="Enter your name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-shadow"
                  placeholder="your.email@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-shadow"
                  placeholder="How can we help?"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={5}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition-shadow resize-none"
                  placeholder="Tell us more about your inquiry..."
                ></textarea>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Sending Message...</span>
                  </>
                ) : (
                  <>
                    <span>Send Message</span>
                    <span className="material-icons">send</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Google Map Section */}
        <div className="mt-16">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-gray-900">Find Your Way to Us</h3>
            <p className="text-gray-500 mt-2">Come and experience the serenity of our Gaushala.</p>
          </div>
          <div className="rounded-xl overflow-hidden shadow-lg h-96 w-full relative group">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3507.4977891719217!2d77.63341137550071!3d27.552169976282893!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3973720befbb9921%3A0x406242738cadbe3f!2sSankat%20Mochan%20Hanuman%20Dham!5e0!3m2!1sen!2sus!4v1707931200000!5m2!1sen!2sus"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
            <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur px-4 py-2 rounded-lg shadow-sm text-xs font-medium text-gray-600">
              <a
                className="hover:text-primary flex items-center gap-1"
                href="https://maps.app.goo.gl/aUta7c5Q3MUd7Ld5A?g_st=aw"
                target="_blank"
                rel="noopener noreferrer"
              >
                View larger map <span className="material-icons text-xs">open_in_new</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;

