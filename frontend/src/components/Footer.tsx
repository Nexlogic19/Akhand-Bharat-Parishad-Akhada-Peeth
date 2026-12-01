import { Link } from 'react-router-dom';
import { useSiteSettings } from '../hooks/useSiteSettings';

const Footer = () => {
  const { settings } = useSiteSettings();
  return (
    <footer className="bg-background-dark text-white pt-16 pb-8 border-t border-primary/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 flex items-center justify-center">
                <img
                  src="/logo.svg"
                  alt="Akhand Bharat Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-bold text-lg">Akhand Bharat Parishad</span>
            </div>
            <p className="text-gray-400 leading-relaxed mb-6">
              Dedicated to the welfare of Gau Mata and the preservation of Vedic
              culture. A non-profit organization registered under the Indian Trust
              Act.
            </p>
            <div className="flex gap-3">
              {settings.facebookUrl && (
                <a
                  className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#1877F2] transition-colors text-white"
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  title="Follow us on Facebook"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
              )}
              {settings.instagramUrl && (
                <a
                  className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#E4405F] transition-colors text-white"
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title="Follow us on Instagram"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
              )}
              {settings.whatsapp && (
                <a
                  className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#25D366] transition-colors text-white"
                  href={`https://wa.me/91${settings.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  title="Chat with us on WhatsApp"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.54 1.77.822 2.791.823h.001c3.181 0 5.768-2.587 5.769-5.766.001-3.182-2.585-5.769-5.77-5.769zm3.385 8.196c-.144.405-.837.774-1.17.824-.312.045-.698.077-2.115-.509-1.745-.722-2.871-2.493-2.958-2.609-.086-.115-.705-.938-.705-1.791 0-.853.447-1.273.606-1.446.159-.173.346-.217.462-.217.115 0 .231.001.332.006.107.005.25-.041.391.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.353.101.173.45 1.056 1.341 1.583.743.44 1.151.492 1.314.593.163.101.26.087.357-.029.098-.116.419-.491.535-.665.115-.173.23-.144.389-.086.159.058 1.011.477 1.184.564.173.087.289.13.332.202.043.072.043.419-.101.824zM12 2C6.477 2 2 6.477 2 12c0 1.891.523 3.662 1.434 5.177L2 22l4.957-1.398A9.957 9.957 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" />
                  </svg>
                </a>
              )}
              {settings.youtubeUrl && (
                <a
                  className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#FF0000] transition-colors text-white"
                  href={settings.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  title="Subscribe on YouTube"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              )}
            </div>
          </div>
          <div>
            <h4 className="text-lg font-bold mb-6 text-primary">Quick Links</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/gaushala" className="hover:text-white transition-colors">
                  Our Gaushala
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-white transition-colors">
                  Ashram Products
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-white transition-colors">
                  Gallery
                </Link>
              </li>
              <li>
                <Link to="/donate" className="hover:text-white transition-colors">
                  Donate
                </Link>
              </li>
              <li>
                <Link to="/volunteer/register" className="hover:text-white transition-colors">
                  Become a Volunteer
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-bold mb-6 text-primary">Contact Us</h4>
            <ul className="space-y-4 text-sm text-gray-400">
              <li className="flex items-start gap-3">
                <span className="material-icons text-primary text-sm mt-1">call</span>
                <div>
                  <span className="text-xs text-gray-500 block">Phone</span>
                  <a href={`tel:${settings.phone}`} className="hover:text-white transition-colors">
                    {settings.phone}
                  </a>
                </div>
              </li>
              {settings.whatsapp && (
                <li className="flex items-start gap-3">
                  <span className="material-icons text-[#25D366] text-sm mt-1">chat</span>
                  <div>
                    <span className="text-xs text-gray-500 block">WhatsApp</span>
                    <a
                      href={`https://wa.me/91${settings.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      {settings.whatsapp}
                    </a>
                  </div>
                </li>
              )}
              <li className="flex items-start gap-3">
                <span className="material-icons text-primary text-sm mt-1">email</span>
                <div>
                  <span className="text-xs text-gray-500 block">Email</span>
                  <a href={`mailto:${settings.email}`} className="hover:text-white transition-colors break-all">
                    {settings.email}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="material-icons text-primary text-sm mt-1">home</span>
                <div>
                  <span className="text-xs text-gray-500 block">Address</span>
                  <span className="whitespace-pre-line">
                    {settings.address}
                  </span>
                </div>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-bold mb-6 text-primary">Stay Connected</h4>
            <p className="text-gray-400 text-sm mb-4">
              Receive updates on our activities and impact stories.
            </p>
            <form className="flex flex-col gap-3">
              <input
                className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary placeholder-gray-500"
                placeholder="Your Email Address"
                type="email"
              />
              <button
                className="bg-primary hover:bg-primary-dark text-white text-sm font-bold py-2 rounded-lg transition-colors"
                type="submit"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>
        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-500">
          <p>© 2023 Akhand Bharat Parishad Akhada Peeth. All rights reserved.</p>
          <div className="flex space-x-6">
            <a className="hover:text-gray-300" href="#">
              Privacy Policy
            </a>
            <a className="hover:text-gray-300" href="#">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

