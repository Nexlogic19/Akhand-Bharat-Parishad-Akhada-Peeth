interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: Record<string, unknown>;
  };
}

interface Window {
  Razorpay: new (options: Record<string, unknown>) => {
    open: () => void;
    on: (event: string, handler: (response: RazorpayFailureResponse) => void) => void;
  };
}
