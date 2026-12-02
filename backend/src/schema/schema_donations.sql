-- 1. Create donations table
CREATE TABLE IF NOT EXISTS public.donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_name TEXT NOT NULL,
    donor_email TEXT NOT NULL,
    donor_phone TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    purpose TEXT NOT NULL DEFAULT 'Gaushala Donation',
    donation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('direct_upi', 'razorpay')),
    payment_status TEXT NOT NULL DEFAULT 'pending_verification'
        CHECK (payment_status IN ('pending_verification', 'verified', 'rejected')),
    transaction_id TEXT,
    razorpay_order_id TEXT,
    razorpay_signature TEXT,
    is_manual_entry BOOLEAN NOT NULL DEFAULT false,
    admin_remarks TEXT DEFAULT '',
    verified_by UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 2. Prevent duplicate Transaction IDs / UTR numbers (case-insensitive, trimmed)
CREATE UNIQUE INDEX IF NOT EXISTS idx_donations_unique_transaction_id
    ON public.donations (LOWER(TRIM(transaction_id)))
    WHERE transaction_id IS NOT NULL AND TRIM(transaction_id) <> '';

-- 3. Indexes for fast admin filtering and dashboard metrics
CREATE INDEX IF NOT EXISTS idx_donations_status_created
    ON public.donations (payment_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_donations_method_date
    ON public.donations (payment_method, donation_date DESC);

-- 4. Enable Row Level Security (protects donor PII; backend uses service_role)
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
