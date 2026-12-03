import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatINR } from '../data/mockProductsData';
import CheckoutModal from '../components/checkout/CheckoutModal';
import type { CartItem } from '../types/product';

export const Cart: React.FC = () => {
  const { items, updateQuantity, removeFromCart, clearCart, totalItems, subtotal } = useCart();
  const [checkoutItems, setCheckoutItems] = useState<CartItem[] | null>(null);
  const [checkoutSubtotal, setCheckoutSubtotal] = useState(0);

  return (
    <div className="min-h-screen bg-[#f8f7f6] pt-24 pb-16 font-display">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Breadcrumb & Title */}
        <div className="mb-8">
          <nav className="flex items-center gap-2 text-xs text-[#4b5563] mb-3">
            <Link to="/" className="hover:text-[#ee8c2b] transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link to="/products" className="hover:text-[#ee8c2b] transition-colors">
              Ashram Products
            </Link>
            <span>/</span>
            <span className="text-[#111827] font-semibold">Shopping Cart</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111827] tracking-tight">
                Your Seva Shopping Cart
              </h1>
              <p className="text-xs sm:text-sm text-[#4b5563] mt-1">
                Review your selected authentic Ashram products before placing your request
              </p>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline flex items-center gap-1 self-start sm:self-auto"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Clear Entire Cart
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 sm:p-16 text-center border border-stone-200/80 shadow-xs max-w-lg mx-auto my-8">
            <div className="w-20 h-20 rounded-full bg-orange-50 text-[#ee8c2b] flex items-center justify-center mx-auto mb-5">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-[#111827] mb-2">
              Your Seva Cart is Empty
            </h2>
            <p className="text-xs sm:text-sm text-[#4b5563] max-w-sm mx-auto mb-8 leading-relaxed">
              You haven't added any authentic products yet. Explore our sacred Gau ghee, cow dung kande, and fresh dahi to support the Ashram.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white text-sm font-bold transition-all shadow-md shadow-[#ee8c2b]/20"
            >
              <span>Explore Ashram Products</span>
              <svg className="w-4 h-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left 2 Cols: Cart Items List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs divide-y divide-stone-100 overflow-hidden">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-stone-50/50 transition-colors"
                  >
                    {/* Thumbnail + Details */}
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-stone-100 overflow-hidden flex-shrink-0 border border-stone-200">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#ee8c2b] block">
                          {item.product.category}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-[#111827] truncate">
                          {item.product.name}
                        </h3>
                        <p className="text-xs text-[#4b5563] mt-0.5">
                          Unit: <span className="font-semibold text-[#111827]">{item.product.unit}</span>
                        </p>
                        <p className="text-xs font-bold text-[#ee8c2b] mt-1 sm:hidden">
                          {formatINR(item.product.price)} each
                        </p>
                      </div>
                    </div>

                    {/* Quantity Controls & Line Price */}
                    <div className="flex items-center justify-between w-full sm:w-auto gap-4 sm:gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                      {/* Stepper */}
                      <div className="flex items-center border border-stone-300 rounded-lg bg-white overflow-hidden shadow-xs">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center text-stone-600 hover:bg-stone-100 text-sm font-bold"
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="w-9 text-center text-xs font-bold text-[#111827]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          disabled={item.quantity >= item.product.stockCount}
                          className="w-8 h-8 flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-40 text-sm font-bold"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      {/* Subtotal */}
                      <div className="text-right min-w-[90px]">
                        <span className="text-base sm:text-lg font-black text-[#111827] block">
                          {formatINR(item.product.price * item.quantity)}
                        </span>
                        <span className="text-[11px] text-[#4b5563] hidden sm:block">
                          ({formatINR(item.product.price)} / unit)
                        </span>
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="p-2 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                        title="Remove product"
                        aria-label="Remove item"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Continue Shopping button */}
              <div className="pt-2">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#ee8c2b] hover:text-[#d97b1f] transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  <span>Continue Browsing Products</span>
                </Link>
              </div>
            </div>

            {/* Right 1 Col: Order Summary Panel */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-5 sticky top-28">
                <h2 className="text-lg font-bold text-[#111827] pb-3 border-b border-stone-100">
                  Cart Seva Summary
                </h2>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex justify-between text-[#4b5563]">
                    <span>Total Items:</span>
                    <span className="font-bold text-[#111827]">{totalItems} units</span>
                  </div>
                  <div className="flex justify-between text-[#4b5563]">
                    <span>Items Subtotal:</span>
                    <span className="font-bold text-[#111827]">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#4b5563]">
                    <span>Ashram Vedic Packaging:</span>
                    <span className="font-bold text-[#4a6741]">Complimentary (Free)</span>
                  </div>
                  <div className="flex justify-between text-[#4b5563]">
                    <span>Gaushala Seva Contribution:</span>
                    <span className="font-bold text-[#ee8c2b]">Included in price</span>
                  </div>

                  <div className="pt-3 border-t border-stone-200 flex justify-between items-baseline">
                    <span className="text-sm font-extrabold text-[#111827]">Grand Total:</span>
                    <span className="text-2xl font-black text-[#111827]">{formatINR(subtotal)}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-orange-50/80 border border-[#ee8c2b]/30 rounded-xl text-xs text-[#374151] space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#ee8c2b]">
                    <span className="material-icons text-base">local_shipping</span>
                    <span>Free delivery</span>
                  </div>
                  <p className="leading-relaxed text-[11px] text-[#4b5563]">
                    Delivery is currently complimentary. Choose Cash on Delivery, Direct UPI, or secure Razorpay card payment at checkout.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCheckoutItems(items);
                    setCheckoutSubtotal(subtotal);
                  }}
                  className="w-full h-12 rounded-xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <span className="material-icons text-base">lock</span>
                  <span>Proceed to Checkout</span>
                </button>

                <a
                  href="tel:9536713444"
                  className="w-full h-12 rounded-xl bg-[#4a6741] hover:bg-[#3b5334] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <span className="material-icons text-base">call</span>
                  <span>Call Seva Desk (+91 9536713444)</span>
                </a>

                {/* WhatsApp Order Button */}
                <a
                  href="https://wa.me/918755561112?text=Namaste!%20I%20would%20like%20to%20place%20an%20order%20for%20Ashram%20products."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-12 rounded-xl bg-[#25D366] hover:bg-[#1faa53] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.54 1.77.822 2.791.823h.001c3.181 0 5.768-2.587 5.769-5.766.001-3.182-2.585-5.769-5.77-5.769zm3.385 8.196c-.144.405-.837.774-1.17.824-.312.045-.698.077-2.115-.509-1.745-.722-2.871-2.493-2.958-2.609-.086-.115-.705-.938-.705-1.791 0-.853.447-1.273.606-1.446.159-.173.346-.217.462-.217.115 0 .231.001.332.006.107.005.25-.041.391.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.353.101.173.45 1.056 1.341 1.583.743.44 1.151.492 1.314.593.163.101.26.087.357-.029.098-.116.419-.491.535-.665.115-.173.23-.144.389-.086.159.058 1.011.477 1.184.564.173.087.289.13.332.202.043.072.043.419-.101.824zM12 2C6.477 2 2 6.477 2 12c0 1.891.523 3.662 1.434 5.177L2 22l4.957-1.398A9.957 9.957 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" />
                  </svg>
                  <span>Order via WhatsApp (8755561112)</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
      {checkoutItems && (
        <CheckoutModal
          items={checkoutItems}
          subtotal={checkoutSubtotal}
          onClose={() => setCheckoutItems(null)}
          onOrderPlaced={clearCart}
        />
      )}
    </div>
  );
};

export default Cart;
