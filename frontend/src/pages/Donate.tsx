import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import QRCode from 'qrcode';
import { API_BASE_URL } from '../config/api';

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

interface RazorpayErrorResponse {
  error: {
    code: string;
    description: string;
    source: string;
    step: string;
    reason: string;
    metadata: Record<string, unknown>;
  };
}

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: RazorpayErrorResponse) => void) => void;
    };
  }
}

const NAME_REGEX = /^[A-Za-z\s]{2,100}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;
const TXN_REGEX = /^[A-Za-z0-9_-]{6,50}$/;

const DONATION_PURPOSES = [
  'Gaushala Donation',
  'Gau Grass & Fodder Seva',
  'Medical & Veterinary Care',
  'Ashram Maintenance',
  'General Seva',
];

type DonationStep = 'form' | 'upi_qr' | 'upi_details' | 'success';

const Donate = () => {
  const [amount, setAmount] = useState<number>(500);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('Gaushala Donation');

  // Step & payment state
  const [step, setStep] = useState<DonationStep>('form');
  const [loadingMethod, setLoadingMethod] = useState<'upi' | 'card' | 'submit_upi' | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    phone?: string;
    amount?: string;
    transactionId?: string;
  }>({});
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Direct UPI QR & UTR form state
  const [upiConfig, setUpiConfig] = useState({
    upiId: 'MSAKHANDBHARATPARISHADAKHADAPEETHTRUST.eazypay@icici',
    upiName: 'Akhand Bharat Parishad Akhada Peeth Trust',
  });
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [donationDate, setDonationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submittedSummary, setSubmittedSummary] = useState<{
    method: 'direct_upi' | 'razorpay';
    amount: number;
    transactionId: string;
    status: string;
  } | null>(null);

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formRef.current) {
      gsap.fromTo(
        formRef.current.querySelectorAll('.form-element'),
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power3.out' }
      );
    }
  }, []);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/donations/upi-config`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data?.upiId) {
          setUpiConfig({
            upiId: json.data.upiId,
            upiName: json.data.upiName || 'Akhand Bharat Parishad Akhada Peeth',
          });
        }
      })
      .catch(() => {
        // Keep default UPI config on network failure
      });
  }, []);

  const validateDonorInputs = (): boolean => {
    const errors: typeof fieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      errors.name = 'Full Name is required.';
    } else if (!NAME_REGEX.test(trimmedName)) {
      errors.name = 'Name must contain alphabets and spaces only (no numbers or special characters).';
    }

    if (!trimmedEmail) {
      errors.email = 'Email Address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address with @ and a valid domain.';
    }

    if (!trimmedPhone) {
      errors.phone = 'Phone Number is required.';
    } else if (!PHONE_REGEX.test(trimmedPhone)) {
      errors.phone = 'Phone Number must contain exactly 10 numerical digits.';
    }

    if (!Number.isFinite(amount) || amount < 1) {
      errors.amount = 'Please enter a valid donation amount (minimum ₹1).';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenUpi = async () => {
    setBannerMessage(null);
    if (!validateDonorInputs()) return;

    setLoadingMethod('upi');
    try {
      const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(
        upiConfig.upiName
      )}&am=${encodeURIComponent(String(amount))}&cu=INR&tn=${encodeURIComponent(purpose)}`;

      const dataUrl = await QRCode.toDataURL(upiUri, {
        width: 240,
        margin: 2,
        color: { dark: '#111827', light: '#ffffff' },
      });
      setQrDataUrl(dataUrl);
      setStep('upi_qr');
    } catch {
      setBannerMessage({
        type: 'error',
        text: 'Could not generate UPI QR code. Please copy the UPI ID below.',
      });
      setStep('upi_qr');
    } finally {
      setLoadingMethod(null);
    }
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiConfig.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      setBannerMessage({ type: 'error', text: 'Failed to copy UPI ID.' });
    }
  };

  const handleSubmitUpiDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerMessage(null);

    if (!validateDonorInputs()) return;

    const trimmedTxn = transactionId.trim();
    if (!trimmedTxn) {
      setFieldErrors((prev) => ({ ...prev, transactionId: 'Transaction ID / UTR Number is required.' }));
      return;
    }
    if (!TXN_REGEX.test(trimmedTxn)) {
      setFieldErrors((prev) => ({
        ...prev,
        transactionId: 'Transaction ID / UTR must be 6–50 alphanumeric characters.',
      }));
      return;
    }

    setLoadingMethod('submit_upi');
    try {
      const res = await fetch(`${API_BASE_URL}/api/donations/upi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donorName: name.trim(),
          donorEmail: email.trim(),
          donorPhone: phone.trim(),
          amount,
          transactionId: trimmedTxn,
          purpose,
          donationDate,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setSubmittedSummary({
          method: 'direct_upi',
          amount,
          transactionId: trimmedTxn,
          status: 'Pending Verification',
        });
        setStep('success');
      } else {
        setBannerMessage({
          type: 'error',
          text: json.message || 'Unable to submit donation details.',
        });
      }
    } catch {
      setBannerMessage({
        type: 'error',
        text: 'Network error. Please verify the backend server is running.',
      });
    } finally {
      setLoadingMethod(null);
    }
  };

  const handleCardPayment = async () => {
    setBannerMessage(null);
    if (!validateDonorInputs()) return;

    if (!window.Razorpay) {
      setBannerMessage({
        type: 'error',
        text: 'Razorpay checkout script is not loaded. Please refresh the page and try again.',
      });
      return;
    }

    setLoadingMethod('card');
    try {
      const orderRes = await fetch(`${API_BASE_URL}/api/donations/razorpay/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donorName: name.trim(),
          donorEmail: email.trim(),
          donorPhone: phone.trim(),
          amount,
          purpose,
        }),
      });

      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson.success || !orderJson.data) {
        setBannerMessage({
          type: 'error',
          text: orderJson.message || 'Unable to initialize Razorpay payment.',
        });
        setLoadingMethod(null);
        return;
      }

      const { orderId, amountPaise, currency, keyId } = orderJson.data;

      const options: Record<string, unknown> = {
        key: keyId,
        amount: amountPaise,
        currency,
        order_id: orderId,
        name: 'Akhand Bharat Parishad',
        description: purpose,
        image: "/logo/NGO's_logo.svg",
        config: {
          display: {
            hide: [{ method: 'upi' }],
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verifyRes = await fetch(`${API_BASE_URL}/api/donations/razorpay/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                donorName: name.trim(),
                donorEmail: email.trim(),
                donorPhone: phone.trim(),
                amount,
                purpose,
                razorpayOrderId: response.razorpay_order_id || orderId,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature || '',
              }),
            });
            const verifyJson = await verifyRes.json();
            if (verifyRes.ok && verifyJson.success) {
              setSubmittedSummary({
                method: 'razorpay',
                amount,
                transactionId: response.razorpay_payment_id,
                status: 'Verified',
              });
              setStep('success');
            } else {
              setBannerMessage({
                type: 'error',
                text: verifyJson.message || 'Payment verification failed.',
              });
            }
          } catch {
            setBannerMessage({
              type: 'error',
              text: 'Payment completed, but verification failed due to a network error.',
            });
          } finally {
            setLoadingMethod(null);
          }
        },
        prefill: {
          name: name.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        notes: { purpose },
        theme: { color: '#ee8c2b' },
        modal: {
          ondismiss: () => setLoadingMethod(null),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp: RazorpayErrorResponse) => {
        setBannerMessage({
          type: 'error',
          text: `Payment failed: ${resp.error?.description || 'Transaction declined.'}`,
        });
        setLoadingMethod(null);
      });
      rzp.open();
    } catch {
      setBannerMessage({
        type: 'error',
        text: 'Network error while connecting to payment service.',
      });
      setLoadingMethod(null);
    }
  };

  const resetDonationFlow = () => {
    setStep('form');
    setTransactionId('');
    setSubmittedSummary(null);
    setBannerMessage(null);
    setFieldErrors({});
  };

  return (
    <div className="bg-background-light min-h-screen pt-20 flex flex-col">
      {/* Main Content */}
      <main className="flex-grow py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Column */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="form-element relative overflow-hidden rounded-xl shadow-xl h-64 lg:h-80 group">
              <img
                alt="Close up of a gentle cow"
                className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                src="/WhatsApp Image 2026-02-14 at 20.56.14.jpeg"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-6">
                <div>
                  <span className="inline-block px-3 py-1 bg-primary text-white text-xs font-bold rounded-full mb-2">
                    Daily Seva
                  </span>
                  <h2 className="text-white text-2xl font-bold">
                    "Gau Seva is the highest Dharma."
                  </h2>
                </div>
              </div>
            </div>

            <div className="form-element bg-white p-6 rounded-xl border border-primary/10 shadow-sm">
              <h3 className="text-xl font-bold mb-3 text-gray-900 flex items-center gap-2">
                <span className="material-icons text-primary">volunteer_activism</span>
                Why Support Us?
              </h3>
              <p className="text-gray-600 mb-4 leading-relaxed text-sm">
                Your contribution directly supports the nutrition, shelter, and medical
                care of over 500 cows rescued from slaughter and abandonment.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="material-icons text-green-600 text-sm mt-1">check_circle</span>
                  <span className="text-sm text-gray-700">
                    Provides green fodder and essential minerals daily.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-icons text-green-600 text-sm mt-1">check_circle</span>
                  <span className="text-sm text-gray-700">
                    Funds emergency veterinary surgeries and medicines.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-icons text-green-600 text-sm mt-1">check_circle</span>
                  <span className="text-sm text-gray-700">
                    Maintains clean, airy shelters for old and infirm cattle.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column - Donation Form / Steps */}
          <div ref={formRef} className="lg:col-span-7">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="h-2 w-full bg-gradient-to-r from-primary to-orange-400"></div>
              <div className="p-6 sm:p-10">
                <div className="form-element mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-1">Secure Donation</h2>
                  <p className="text-gray-500 text-sm">
                    Complete the form below to support the Gaushala.
                  </p>
                </div>

                {bannerMessage && (
                  <div
                    className={`mb-6 p-4 rounded-xl text-sm flex items-start gap-3 border ${
                      bannerMessage.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    <span className="material-icons text-base mt-0.5">
                      {bannerMessage.type === 'success' ? 'check_circle' : 'error'}
                    </span>
                    <span>{bannerMessage.text}</span>
                  </div>
                )}

                {/* STEP 1: DONOR DETAILS & PAYMENT OPTIONS */}
                {step === 'form' && (
                  <div className="space-y-7">
                    <div className="form-element">
                      <label className="block text-sm font-semibold text-gray-700 mb-3">
                        Choose Donation Amount
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                        {[500, 1000, 2500].map((amt) => (
                          <button
                            key={amt}
                            onClick={() => {
                              setAmount(amt);
                              setCustomAmount('');
                              setFieldErrors((p) => ({ ...p, amount: undefined }));
                            }}
                            className={`py-3 px-2 border-2 rounded-xl flex flex-col items-center justify-center transition-all ${
                              amount === amt && !customAmount
                                ? 'border-primary bg-primary/5'
                                : 'border-gray-200 hover:border-primary/50 hover:bg-primary/5'
                            }`}
                            type="button"
                          >
                            <span
                              className={`font-bold text-lg ${
                                amount === amt && !customAmount ? 'text-primary' : 'text-gray-600'
                              }`}
                            >
                              ₹{amt}
                            </span>
                          </button>
                        ))}
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                            ₹
                          </span>
                          <input
                            className="w-full h-full pl-7 pr-2 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary text-sm font-semibold"
                            placeholder="Custom"
                            type="number"
                            min={1}
                            value={customAmount}
                            onChange={(e) => {
                              setCustomAmount(e.target.value);
                              setAmount(Number(e.target.value) || 0);
                              setFieldErrors((p) => ({ ...p, amount: undefined }));
                            }}
                          />
                        </div>
                      </div>
                      {fieldErrors.amount && (
                        <p className="text-xs text-red-600 font-medium mb-2">{fieldErrors.amount}</p>
                      )}
                      <div className="flex items-center gap-2 text-sm text-primary bg-primary/5 p-3 rounded-xl border border-primary/10">
                        <span className="material-icons text-base">info</span>
                        <span className="font-medium">
                          ₹500 helps feed a cow green fodder for 3 days.
                        </span>
                      </div>
                    </div>

                    <div className="form-element">
                      <h3 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wider">
                        Your Details
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">
                            Full Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary transition-shadow ${
                              fieldErrors.name ? 'border-red-400 bg-red-50/30' : 'border-gray-200'
                            }`}
                            placeholder="e.g. Rahul Sharma"
                            type="text"
                            value={name}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/[^A-Za-z\s]/g, '');
                              setName(cleaned);
                              setFieldErrors((p) => ({ ...p, name: undefined }));
                            }}
                          />
                          {fieldErrors.name && (
                            <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">
                            Email Address <span className="text-red-500">*</span>
                          </label>
                          <input
                            className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary transition-shadow ${
                              fieldErrors.email ? 'border-red-400 bg-red-50/30' : 'border-gray-200'
                            }`}
                            placeholder="rahul@example.com"
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              setFieldErrors((p) => ({ ...p, email: undefined }));
                            }}
                          />
                          {fieldErrors.email && (
                            <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">
                            Phone Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary transition-shadow ${
                              fieldErrors.phone ? 'border-red-400 bg-red-50/30' : 'border-gray-200'
                            }`}
                            placeholder="10-digit mobile number"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={phone}
                            onChange={(e) => {
                              const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                              setPhone(digitsOnly);
                              setFieldErrors((p) => ({ ...p, phone: undefined }));
                            }}
                          />
                          {fieldErrors.phone && (
                            <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Two Rectangular Rounded Payment Buttons */}
                    <div className="form-element pt-2 space-y-3">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Choose Payment Method (₹{amount})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={handleOpenUpi}
                          disabled={loadingMethod !== null}
                          className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 px-5 rounded-xl shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2.5 text-base disabled:opacity-50"
                        >
                          <span className="material-icons text-xl">qr_code_2</span>
                          <span>Pay via UPI</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCardPayment}
                          disabled={loadingMethod !== null}
                          className="w-full bg-[#4a6741] hover:bg-[#3b5334] text-white font-bold py-4 px-5 rounded-xl shadow-lg shadow-[#4a6741]/25 transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2.5 text-base disabled:opacity-50"
                        >
                          {loadingMethod === 'card' ? (
                            <>
                              <span className="material-icons animate-spin text-xl">refresh</span>
                              <span>Opening Razorpay...</span>
                            </>
                          ) : (
                            <>
                              <span className="material-icons text-xl">credit_card</span>
                              <span>Pay via Debit/Credit Card</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: DIRECT UPI QR CODE & COPY UPI ID */}
                {step === 'upi_qr' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">
                          Scan &amp; Pay ₹{amount} via UPI
                        </h3>
                        <p className="text-xs text-gray-500">
                          Direct transfer to Ashram's official UPI account (0% gateway fee)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep('form')}
                        className="text-xs font-bold text-gray-600 hover:text-primary px-3 py-1.5 rounded-lg border border-gray-200"
                      >
                        ← Edit Details
                      </button>
                    </div>

                    <div className="bg-orange-50/60 border border-primary/20 rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
                      {qrDataUrl && (
                        <div className="bg-white p-3 rounded-xl shadow-md border border-gray-100">
                          <img src={qrDataUrl} alt="Ashram UPI QR Code" className="w-52 h-52" />
                        </div>
                      )}

                      <div className="w-full max-w-sm">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                          Official Ashram UPI ID
                        </p>
                        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3.5 py-2.5">
                          <span className="text-sm font-bold text-gray-900 truncate flex-1 text-left">
                            {upiConfig.upiId}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyUpi}
                            className="px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white text-xs font-bold transition-colors shrink-0"
                          >
                            {copiedUpi ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-gray-600 max-w-md">
                        Open PhonePe, Google Pay, Paytm, or any UPI app to complete your{' '}
                        <strong>₹{amount}</strong> payment. Once done, click below to share your
                        Transaction ID / UTR with our Admin.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setBannerMessage(null);
                          setStep('upi_details');
                        }}
                        className="flex-1 bg-primary hover:bg-primary-dark text-white font-bold py-4 px-6 rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2"
                      >
                        <span className="material-icons text-xl">check_circle</span>
                        <span>I Have Completed Payment → Submit Details</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: UPI TRANSACTION DETAILS FORM */}
                {step === 'upi_details' && (
                  <form onSubmit={handleSubmitUpiDetails} className="space-y-5">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">
                          Submit UPI Payment Details
                        </h3>
                        <p className="text-xs text-gray-500">
                          Enter your UPI Transaction ID / UTR so our Ashram Admin can verify it.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep('upi_qr')}
                        className="text-xs font-bold text-gray-600 hover:text-primary px-3 py-1.5 rounded-lg border border-gray-200"
                      >
                        ← Back to QR
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Donor Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value.replace(/[^A-Za-z\s]/g, ''))}
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Transaction ID / UTR Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={transactionId}
                          onChange={(e) => {
                            setTransactionId(e.target.value);
                            setFieldErrors((p) => ({ ...p, transactionId: undefined }));
                          }}
                          placeholder="e.g. 433612345678"
                          className={`w-full px-4 py-2.5 bg-gray-50 border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-primary ${
                            fieldErrors.transactionId ? 'border-red-400' : 'border-gray-200'
                          }`}
                          required
                        />
                        {fieldErrors.transactionId && (
                          <p className="text-xs text-red-600 mt-1">{fieldErrors.transactionId}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Donation Amount (₹) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={amount}
                          onChange={(e) => setAmount(Number(e.target.value) || 0)}
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-primary focus:border-primary"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Date of Donation <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="date"
                          value={donationDate}
                          onChange={(e) => setDonationDate(e.target.value)}
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                          required
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Purpose of Donation <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={purpose}
                          onChange={(e) => setPurpose(e.target.value)}
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-primary"
                        >
                          {DONATION_PURPOSES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loadingMethod === 'submit_upi'}
                      className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 px-6 rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loadingMethod === 'submit_upi' ? (
                        <>
                          <span className="material-icons animate-spin">refresh</span>
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <span className="material-icons">send</span>
                          <span>Share with Admin</span>
                        </>
                      )}
                    </button>
                  </form>
                )}

                {/* STEP 4: CONFIRMATION SUMMARY */}
                {step === 'success' && submittedSummary && (
                  <div className="text-center py-6 space-y-5">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                      <span className="material-icons text-4xl">check_circle</span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900">
                        {submittedSummary.method === 'direct_upi'
                          ? 'Details Shared with Admin'
                          : 'Donation Verified!'}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1 max-w-md mx-auto">
                        {submittedSummary.method === 'direct_upi'
                          ? 'Thank you for your Gau Seva contribution. Our Ashram Admin will verify your transaction against bank records shortly.'
                          : 'Thank you! Your card donation has been verified and recorded.'}
                      </p>
                    </div>

                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 max-w-md mx-auto text-left text-sm space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Amount:</span>
                        <span className="font-bold text-gray-900">₹{submittedSummary.amount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Transaction ID:</span>
                        <span className="font-mono font-semibold text-gray-900">
                          {submittedSummary.transactionId}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Status:</span>
                        <span
                          className={`font-bold ${
                            submittedSummary.status === 'Verified'
                              ? 'text-emerald-700'
                              : 'text-amber-600'
                          }`}
                        >
                          {submittedSummary.status}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={resetDonationFlow}
                      className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold text-sm transition-colors"
                    >
                      Make Another Donation
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Donate;
