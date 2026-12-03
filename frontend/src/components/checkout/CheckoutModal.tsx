import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { API_BASE_URL } from '../../config/api';
import type { CartItem } from '../../types/product';

type CheckoutMethod = 'Cash on Delivery' | 'Direct UPI' | 'Razorpay Card';

interface CheckoutModalProps {
  items: CartItem[];
  subtotal: number;
  onClose: () => void;
  onOrderPlaced: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;
const PIN_CODE_REGEX = /^\d{6}$/;
const UTR_REGEX = /^[A-Za-z0-9_-]{6,50}$/;

const CheckoutModal: React.FC<CheckoutModalProps> = ({
  items,
  subtotal,
  onClose,
  onOrderPlaced,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<CheckoutMethod>('Cash on Delivery');
  const [quotedSubtotal, setQuotedSubtotal] = useState<number | null>(null);
  const [quoteLoadError, setQuoteLoadError] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [upiConfig, setUpiConfig] = useState<{ upiId: string; upiName: string } | null>(null);
  const [upiLoadError, setUpiLoadError] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successOrderNumber, setSuccessOrderNumber] = useState('');

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/orders/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
      }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success || typeof result.data?.totalAmount !== 'number') {
          throw new Error(result.message || 'Unable to confirm current prices and stock.');
        }
        return result.data.totalAmount as number;
      })
      .then((amount) => {
        if (active) {
          setQuotedSubtotal(amount);
          setQuoteLoadError('');
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setQuoteLoadError(
            error instanceof Error ? error.message : 'Unable to confirm current prices and stock.'
          );
        }
      });

    return () => {
      active = false;
    };
  }, [items]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/donations/upi-config`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load UPI payment details.');
        return response.json();
      })
      .then((result) => {
        if (!result.success || !result.data?.upiId) {
          throw new Error('UPI details are not configured.');
        }
        if (active) {
          setUpiConfig({
            upiId: result.data.upiId,
            upiName: result.data.upiName || 'Akhand Bharat Parishad Akhada Peeth',
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setUpiLoadError(
            error instanceof Error ? error.message : 'UPI details could not be loaded. Please try another payment method.'
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (paymentMethod !== 'Direct UPI' || !upiConfig || quotedSubtotal === null) {
      setQrDataUrl('');
      return;
    }

    let active = true;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(
      upiConfig.upiName
    )}&am=${encodeURIComponent(quotedSubtotal.toFixed(2))}&cu=INR&tn=${encodeURIComponent(
      'Ashram product order'
    )}`;
    QRCode.toDataURL(upiUri, { width: 220, margin: 2 })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setErrorMessage('Could not generate the UPI QR code. Please use another payment method.');
      });

    return () => {
      active = false;
    };
  }, [paymentMethod, quotedSubtotal, upiConfig]);

  const getCustomerPayload = () => ({
    customerName: customerName.trim(),
    customerEmail: customerEmail.trim(),
    customerPhone: customerPhone.trim(),
    deliveryAddress: deliveryAddress.trim(),
    pinCode: pinCode.trim(),
    items: items.map(({ product, quantity }) => ({
      productId: product.id,
      quantity,
    })),
  });

  const validateForm = (): boolean => {
    if (customerName.trim().length < 2) {
      setErrorMessage('Enter your full name (at least 2 characters).');
      return false;
    }
    if (!EMAIL_REGEX.test(customerEmail.trim())) {
      setErrorMessage('Enter a valid email address.');
      return false;
    }
    if (!PHONE_REGEX.test(customerPhone.trim())) {
      setErrorMessage('Enter a 10-digit mobile number.');
      return false;
    }
    if (deliveryAddress.trim().length < 10) {
      setErrorMessage('Enter a complete delivery address (at least 10 characters).');
      return false;
    }
    if (!PIN_CODE_REGEX.test(pinCode.trim())) {
      setErrorMessage('Enter a 6-digit PIN code.');
      return false;
    }
    if (paymentMethod === 'Direct UPI' && !UTR_REGEX.test(transactionId.trim())) {
      setErrorMessage('After paying by UPI, enter a valid transaction ID / UTR (6–50 letters, numbers, - or _).');
      return false;
    }
    setErrorMessage('');
    return true;
  };

  const submitOrder = async (
    endpoint: string,
    payload: Record<string, unknown>
  ): Promise<{ success: boolean; message?: string; data?: { orderNumber?: string } }> => {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Unable to place the order.');
    }
    return result;
  };

  const finishOrder = (orderNumber: string) => {
    setSuccessOrderNumber(orderNumber);
    onOrderPlaced();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateForm()) return;
    if (quotedSubtotal === null || quoteLoadError) {
      setErrorMessage(quoteLoadError || 'Wait while we confirm current prices and stock.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    const customer = getCustomerPayload();

    try {
      if (paymentMethod !== 'Razorpay Card') {
        const result = await submitOrder('/api/orders', {
          ...customer,
          paymentMethod,
          expectedSubtotal: quotedSubtotal,
          ...(paymentMethod === 'Direct UPI' ? { transactionId: transactionId.trim() } : {}),
        });
        finishOrder(result.data?.orderNumber || 'Order received');
        return;
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay checkout did not load. Refresh the page or choose another payment method.');
      }

      const checkout = await submitOrder('/api/orders/razorpay/order', {
        ...customer,
        expectedSubtotal: quotedSubtotal,
      });
      if (!checkout.data) throw new Error('The payment service returned an invalid response.');

      const { orderId, amountPaise, currency, keyId } = checkout.data as {
        orderId: string;
        amountPaise: number;
        currency: string;
        keyId: string;
      };

      const razorpay = new window.Razorpay({
        key: keyId,
        amount: amountPaise,
        currency,
        order_id: orderId,
        name: 'Akhand Bharat Parishad',
        description: 'Ashram product order',
        image: "/logo/NGO's_logo.svg",
        config: { display: { hide: [{ method: 'upi' }] } },
        prefill: {
          name: customer.customerName,
          email: customer.customerEmail,
          contact: customer.customerPhone,
        },
        theme: { color: '#ee8c2b' },
        handler: async (payment: RazorpaySuccessResponse) => {
          try {
            const result = await submitOrder('/api/orders/razorpay/verify', {
              ...customer,
              razorpayOrderId: payment.razorpay_order_id || orderId,
              razorpayPaymentId: payment.razorpay_payment_id,
              razorpaySignature: payment.razorpay_signature || '',
            });
            finishOrder(result.data?.orderNumber || 'Order received');
          } catch (error) {
            setErrorMessage(
              error instanceof Error
                ? error.message
                : 'Payment verification failed. Contact support if money was deducted.'
            );
          } finally {
            setLoading(false);
          }
        },
        modal: { ondismiss: () => setLoading(false) },
      });

      razorpay.on('payment.failed', (failure: RazorpayFailureResponse) => {
        setErrorMessage(failure.error?.description || 'Payment failed. Please try again.');
        setLoading(false);
      });
      razorpay.open();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to place the order.');
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
          <div>
            <h2 id="checkout-title" className="text-xl font-black text-stone-900">
              Secure Checkout
            </h2>
            <p className="text-xs text-stone-500">
              Order total: {quotedSubtotal === null ? 'Confirming…' : `₹${quotedSubtotal.toLocaleString('en-IN')}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"
            aria-label="Close checkout"
          >
            <span className="material-icons">close</span>
          </button>
        </div>

        {successOrderNumber ? (
          <div className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
              <span className="material-icons text-3xl">check_circle</span>
            </div>
            <h3 className="text-xl font-black text-stone-900">Order placed successfully</h3>
            <p className="mt-2 text-sm text-stone-600">Your order number is</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#ee8c2b]">{successOrderNumber}</p>
            <p className="mt-3 text-sm text-stone-600">
              {paymentMethod === 'Direct UPI'
                ? 'Your UPI payment is pending admin verification.'
                : paymentMethod === 'Cash on Delivery'
                  ? 'Payment will be collected on delivery.'
                  : 'Your online payment has been verified.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-xl bg-[#ee8c2b] px-6 py-3 text-sm font-bold text-white hover:bg-[#d97b1f]"
            >
              Continue shopping
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">
            {(errorMessage || quoteLoadError || (paymentMethod === 'Direct UPI' ? upiLoadError : '')) && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage || quoteLoadError || upiLoadError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-stone-700">
                Full name *
                <input
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-stone-700">
                Email *
                <input
                  required
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-stone-700">
                Mobile number *
                <input
                  required
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-stone-700">
                PIN code *
                <input
                  required
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  value={pinCode}
                  onChange={(event) => setPinCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-stone-700 sm:col-span-2">
                Delivery address *
                <textarea
                  required
                  autoComplete="street-address"
                  minLength={10}
                  maxLength={500}
                  rows={3}
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm"
                />
              </label>
            </div>

            <fieldset className="space-y-2">
              <legend className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-600">
                Payment method
              </legend>
              {([
                ['Cash on Delivery', 'Pay when your order arrives'],
                ['Direct UPI', 'Pay to the Ashram UPI ID and submit the UTR'],
                ['Razorpay Card', 'Pay securely online by card'],
              ] as const).map(([method, description]) => (
                <label
                  key={method}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
                    paymentMethod === method ? 'border-[#ee8c2b] bg-orange-50' : 'border-stone-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={paymentMethod === method}
                    onChange={() => {
                      setPaymentMethod(method);
                      setErrorMessage('');
                    }}
                    className="mt-1 accent-[#ee8c2b]"
                  />
                  <span>
                    <span className="block text-sm font-bold text-stone-800">{method}</span>
                    <span className="block text-xs text-stone-500">{description}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            {paymentMethod === 'Direct UPI' && (
              <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4">
                <p className="text-sm font-bold text-stone-800">Pay the exact order total, then enter your UTR</p>
                {upiConfig ? (
                  <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row">
                    {qrDataUrl && <img src={qrDataUrl} alt="UPI payment QR code" className="h-40 w-40 rounded-lg border bg-white p-2" />}
                    <div className="text-center text-sm sm:text-left">
                      <p className="text-stone-600">UPI ID</p>
                      <p className="break-all font-bold text-stone-900">{upiConfig.upiId}</p>
                      <p className="mt-2 text-stone-600">
                        Payable: <strong>₹{(quotedSubtotal ?? subtotal).toLocaleString('en-IN')}</strong>
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-stone-600">Loading UPI details…</p>
                )}
                <label className="mt-3 block text-xs font-semibold text-stone-700">
                  UPI transaction ID / UTR *
                  <input
                    required
                    minLength={6}
                    maxLength={50}
                    value={transactionId}
                    onChange={(event) => setTransactionId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"
                    placeholder="Enter the UTR shown in your payment app"
                  />
                </label>
                <p className="mt-2 text-xs text-stone-500">
                  Direct UPI orders remain payment-pending until an administrator verifies the transaction.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-stone-200 pt-4">
              <span className="text-sm font-bold text-stone-700">Delivery charges</span>
              <span className="text-sm font-bold text-green-700">Free</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-lg font-black text-stone-900">Total</span>
              <span className="text-xl font-black text-[#ee8c2b]">
                ₹{(quotedSubtotal ?? subtotal).toLocaleString('en-IN')}
              </span>
            </div>

            <button
              type="submit"
              disabled={
                loading ||
                quotedSubtotal === null ||
                Boolean(quoteLoadError) ||
                (paymentMethod === 'Direct UPI' && (!upiConfig || Boolean(upiLoadError)))
              }
              className="w-full rounded-xl bg-[#ee8c2b] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#d97b1f] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? 'Please wait…'
                : paymentMethod === 'Razorpay Card'
                  ? 'Continue to secure payment'
                  : paymentMethod === 'Direct UPI'
                    ? 'Place UPI order'
                    : 'Place Cash on Delivery order'}
            </button>
            <p className="text-center text-[11px] text-stone-500">
              Prices and stock are confirmed again by the server when you place the order.
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default CheckoutModal;
