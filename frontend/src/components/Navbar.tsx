import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap } from 'gsap';
import { useCart } from '../context/CartContext';

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const { totalItems } = useCart();

  useEffect(() => {
    if (navRef.current) {
      gsap.fromTo(
        navRef.current,
        { y: -100, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }
      );
    }
  }, []);

  // Close mobile menu when route changes
  useEffect(() => {
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  return (
    <nav
      ref={navRef}
      className="fixed w-full z-50 bg-background-light/90 backdrop-blur-md transition-all duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo Area */}
          <Link to="/" className="flex-shrink-0 flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center">
              <img
                src="/logo/NGO's_logo.svg"
                alt="Akhand Bharat Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg leading-tight tracking-tight text-gray-900">
                Akhand Bharat
              </span>
              <span className="text-xs font-medium text-primary uppercase tracking-widest">
                Parishad Akhada Peeth
              </span>
            </div>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            <Link
              to="/"
              className={`font-medium transition-colors ${location.pathname === '/'
                ? 'text-primary font-bold border-b-2 border-primary'
                : 'text-gray-600 hover:text-primary'
                }`}
            >
              Home Page
            </Link>
            <Link
              to="/about"
              className={`font-medium transition-colors ${location.pathname === '/about'
                ? 'text-primary font-bold border-b-2 border-primary'
                : 'text-gray-600 hover:text-primary'
                }`}
            >
              About Us
            </Link>
            <Link
              to="/gallery"
              className={`font-medium transition-colors ${location.pathname === '/gallery'
                ? 'text-primary font-bold border-b-2 border-primary'
                : 'text-gray-600 hover:text-primary'
                }`}
            >
              Gallery
            </Link>
            <Link
              to="/gaushala"
              className={`font-medium transition-colors ${location.pathname === '/gaushala'
                ? 'text-primary font-bold border-b-2 border-primary'
                : 'text-gray-600 hover:text-primary'
                }`}
            >
              Our Gaushala
            </Link>
            <Link
              to="/products"
              className={`font-medium transition-colors ${location.pathname === '/products'
                ? 'text-primary font-bold border-b-2 border-primary'
                : 'text-gray-600 hover:text-primary'
                }`}
            >
              Products
            </Link>
            <Link
              to="/contact"
              className={`font-medium transition-colors ${location.pathname === '/contact'
                ? 'text-primary font-bold border-b-2 border-primary'
                : 'text-gray-600 hover:text-primary'
                }`}
            >
              Contact Us
            </Link>
          </div>

          {/* Desktop Right Area: Cart + Donate CTA */}
          <div className="hidden md:flex items-center gap-3">
            {/* Cart Icon Link */}
            <Link
              to="/cart"
              className="relative p-2.5 rounded-full text-gray-700 hover:text-primary hover:bg-primary/5 transition-all focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label={`Shopping Cart with ${totalItems} items`}
              title="View Seva Cart"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {totalItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 bg-primary text-white text-[11px] font-black rounded-full flex items-center justify-center shadow-xs">
                  {totalItems}
                </span>
              )}
            </Link>

            <Link
              to="/donate"
              className="group relative inline-flex items-center justify-center px-6 py-2.5 text-base font-bold text-white transition-all duration-200 bg-primary rounded-full hover:bg-primary-dark shadow-lg hover:shadow-primary/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
            >
              <span>Donate Now</span>
              <span className="material-icons ml-2 text-sm group-hover:animate-pulse">
                volunteer_activism
              </span>
            </Link>
          </div>

          {/* Mobile menu button and cart */}
          <div className="md:hidden flex items-center gap-2">
            <Link
              to="/cart"
              className="relative p-2 text-gray-700 hover:text-primary focus:outline-none"
              aria-label="View Shopping Cart"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {totalItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-4.5 px-1 bg-primary text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-xs">
                  {totalItems}
                </span>
              )}
            </Link>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-600 hover:text-primary focus:outline-none p-1"
            >
              <span className="material-icons text-3xl">menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-background-light border-t border-primary/10">
          <div className="px-4 pt-2 pb-4 space-y-2">
            <Link
              to="/"
              className={`block px-3 py-2 rounded-md font-medium transition-colors ${location.pathname === '/'
                ? 'text-primary bg-primary/10 font-bold'
                : 'text-gray-600 hover:text-primary hover:bg-primary/5'
                }`}
            >
              Home Page
            </Link>
            <Link
              to="/about"
              className={`block px-3 py-2 rounded-md font-medium transition-colors ${location.pathname === '/about'
                ? 'text-primary bg-primary/10 font-bold'
                : 'text-gray-600 hover:text-primary hover:bg-primary/5'
                }`}
            >
              About Us
            </Link>
            <Link
              to="/gallery"
              className={`block px-3 py-2 rounded-md font-medium transition-colors ${location.pathname === '/gallery'
                ? 'text-primary bg-primary/10 font-bold'
                : 'text-gray-600 hover:text-primary hover:bg-primary/5'
                }`}
            >
              Gallery
            </Link>
            <Link
              to="/gaushala"
              className={`block px-3 py-2 rounded-md font-medium transition-colors ${location.pathname === '/gaushala'
                ? 'text-primary bg-primary/10 font-bold'
                : 'text-gray-600 hover:text-primary hover:bg-primary/5'
                }`}
            >
              Our Gaushala
            </Link>
            <Link
              to="/products"
              className={`block px-3 py-2 rounded-md font-medium transition-colors ${location.pathname === '/products'
                ? 'text-primary bg-primary/10 font-bold'
                : 'text-gray-600 hover:text-primary hover:bg-primary/5'
                }`}
            >
              Ashram Products
            </Link>
            <Link
              to="/cart"
              className={`flex items-center justify-between px-3 py-2 rounded-md font-medium transition-colors ${location.pathname === '/cart'
                ? 'text-primary bg-primary/10 font-bold'
                : 'text-gray-600 hover:text-primary hover:bg-primary/5'
                }`}
            >
              <span>Shopping Cart</span>
              {totalItems > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-primary text-white text-xs font-bold">
                  {totalItems} items
                </span>
              )}
            </Link>
            <Link
              to="/contact"
              className={`block px-3 py-2 rounded-md font-medium transition-colors ${location.pathname === '/contact'
                ? 'text-primary bg-primary/10 font-bold'
                : 'text-gray-600 hover:text-primary hover:bg-primary/5'
                }`}
            >
              Contact Us
            </Link>
            <Link
              to="/donate"
              className={`block px-3 py-2 rounded-md text-center font-bold transition-colors ${location.pathname === '/donate'
                ? 'text-white bg-orange-600'
                : 'text-white bg-primary hover:bg-primary-dark'
                }`}
            >
              Donate Now
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

