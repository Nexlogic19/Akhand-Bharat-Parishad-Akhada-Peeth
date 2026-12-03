-- Run after schema_orders.sql has created orders, order_items, and
-- order_status_history. These functions are called only by the backend
-- using its Supabase service-role client.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS razorpay_order_id text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_transaction_id_unique
  ON public.orders (lower(btrim(transaction_id)))
  WHERE transaction_id IS NOT NULL AND btrim(transaction_id) <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_razorpay_order_id_unique
  ON public.orders (razorpay_order_id)
  WHERE razorpay_order_id IS NOT NULL AND razorpay_order_id <> '';

CREATE OR REPLACE FUNCTION public.create_store_order(
  p_order_number text,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_delivery_address text,
  p_pin_code text,
  p_payment_method text,
  p_payment_status text,
  p_transaction_id text,
  p_razorpay_order_id text,
  p_expected_subtotal numeric,
  p_items jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_product record;
  v_subtotal numeric(12, 2) := 0;
  v_order_id uuid;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'At least one product is required.';
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one product is required.';
  END IF;

  FOR v_item IN
    SELECT item
    FROM jsonb_array_elements(p_items) AS input_items(item)
    ORDER BY item->>'product_id'
  LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;

    IF v_quantity < 1 OR v_quantity > 50 THEN
      RAISE EXCEPTION 'Product quantity must be between 1 and 50.';
    END IF;

    SELECT id, name, image_url, unit, price, in_stock, stock_count, is_published
    INTO v_product
    FROM public.products
    WHERE id = v_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'A selected product is no longer available.';
    END IF;

    IF NOT v_product.is_published THEN
      RAISE EXCEPTION 'A selected product is no longer available.';
    END IF;

    IF NOT v_product.in_stock OR v_product.stock_count < v_quantity THEN
      RAISE EXCEPTION 'Insufficient stock for product %.', v_product.name;
    END IF;

    v_subtotal := v_subtotal + (v_product.price * v_quantity);

    UPDATE public.products
    SET stock_count = stock_count - v_quantity,
        in_stock = (stock_count - v_quantity) > 0,
        updated_at = now()
    WHERE id = v_product_id;
  END LOOP;

  v_subtotal := round(v_subtotal, 2);
  IF v_subtotal IS DISTINCT FROM p_expected_subtotal THEN
    RAISE EXCEPTION 'Product prices changed. Please refresh your cart and try again.';
  END IF;

  INSERT INTO public.orders (
    order_number,
    customer_name,
    customer_email,
    customer_phone,
    delivery_address,
    pin_code,
    subtotal,
    delivery_charges,
    total_amount,
    payment_method,
    payment_status,
    transaction_id,
    razorpay_order_id,
    order_status
  )
  VALUES (
    p_order_number,
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    p_delivery_address,
    p_pin_code,
    v_subtotal,
    0,
    v_subtotal,
    p_payment_method,
    p_payment_status,
    p_transaction_id,
    p_razorpay_order_id,
    'Pending'
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN
    SELECT item
    FROM jsonb_array_elements(p_items) AS input_items(item)
    ORDER BY item->>'product_id'
  LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;

    SELECT id, name, image_url, unit, price
    INTO v_product
    FROM public.products
    WHERE id = v_product_id;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      product_image,
      unit,
      unit_price,
      quantity,
      line_total
    )
    VALUES (
      v_order_id,
      v_product_id,
      v_product.name,
      v_product.image_url,
      v_product.unit,
      v_product.price,
      v_quantity,
      round(v_product.price * v_quantity, 2)
    );
  END LOOP;

  INSERT INTO public.order_status_history (order_id, status, note)
  VALUES (v_order_id, 'Pending', 'Order placed');

  RETURN v_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_store_order_admin(
  p_order_id uuid,
  p_changes jsonb
)
RETURNS public.orders
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_previous_status text;
  v_updated_order public.orders;
BEGIN
  SELECT order_status
  INTO v_previous_status
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  UPDATE public.orders
  SET order_status = COALESCE(p_changes->>'order_status', order_status),
      payment_status = COALESCE(p_changes->>'payment_status', payment_status),
      admin_remarks = COALESCE(p_changes->>'admin_remarks', admin_remarks),
      courier_name = CASE
        WHEN p_changes ? 'courier_name' THEN NULLIF(p_changes->>'courier_name', '')
        ELSE courier_name
      END,
      tracking_id = CASE
        WHEN p_changes ? 'tracking_id' THEN NULLIF(p_changes->>'tracking_id', '')
        ELSE tracking_id
      END,
      estimated_delivery = CASE
        WHEN p_changes ? 'estimated_delivery'
          THEN NULLIF(p_changes->>'estimated_delivery', '')::date
        ELSE estimated_delivery
      END,
      updated_at = now()
  WHERE id = p_order_id
  RETURNING * INTO v_updated_order;

  IF v_updated_order.order_status IS DISTINCT FROM v_previous_status THEN
    INSERT INTO public.order_status_history (order_id, status, note)
    VALUES (
      p_order_id,
      v_updated_order.order_status,
      NULLIF(p_changes->>'status_note', '')
    );
  END IF;

  RETURN v_updated_order;
END;
$$;

REVOKE ALL ON FUNCTION public.create_store_order(
  text, text, text, text, text, text, text, text, text, text, numeric, jsonb
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_store_order(
  text, text, text, text, text, text, text, text, text, text, numeric, jsonb
) TO service_role;

REVOKE ALL ON FUNCTION public.update_store_order_admin(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_store_order_admin(uuid, jsonb) TO service_role;
