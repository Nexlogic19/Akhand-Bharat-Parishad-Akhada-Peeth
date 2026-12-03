import React, { useState, useEffect } from 'react';
import CustomSelect from './CustomSelect';
import type {
  AdminOrder,
  OrderPaymentStatus,
  OrderStatus,
} from '../../types/order';

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Packed',
  'Out for Delivery',
  'Received by Customer',
];

export const ALL_PAYMENT_STATUSES: OrderPaymentStatus[] = [
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
];

export function getOrderStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Packed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Out for Delivery':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Received by Customer':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}

export function getPaymentStatusBadgeClass(status: OrderPaymentStatus): string {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Pending':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Failed':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'Refunded':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}

interface OrderDetailModalProps {
  order: AdminOrder | null;
  onClose: () => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus, note?: string) => void;
  onUpdatePaymentStatus: (orderId: string, nextStatus: OrderPaymentStatus) => Promise<boolean> | void;
  onUpdateRemarksAndDelivery: (
    orderId: string,
    remarks: string,
    deliveryInfo: AdminOrder['deliveryInfo']
  ) => void;
}

function formatOrderTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  onClose,
  onUpdateOrderStatus,
  onUpdatePaymentStatus,
  onUpdateRemarksAndDelivery,
}) => {
  const [selectedOrderStatus, setSelectedOrderStatus] = useState<OrderStatus>('Pending');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<OrderPaymentStatus>('Pending');
  const [statusNote, setStatusNote] = useState('');
  const [remarks, setRemarks] = useState('');
  const [courierName, setCourierName] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [confirmPendingStatus, setConfirmPendingStatus] = useState<OrderStatus | null>(null);

  useEffect(() => {
    if (order) {
      setSelectedOrderStatus(order.orderStatus);
      setSelectedPaymentStatus(order.paymentStatus);
      setRemarks(order.adminRemarks || '');
      setCourierName(order.deliveryInfo.courierName || '');
      setTrackingId(order.deliveryInfo.trackingId || '');
      setEstimatedDelivery(order.deliveryInfo.estimatedDelivery || '');
      setStatusNote('');
      setConfirmPendingStatus(null);
    }
  }, [order]);

  if (!order) return null;

  const handleApplyOrderStatus = () => {
    if (selectedOrderStatus === order.orderStatus) return;
    setConfirmPendingStatus(selectedOrderStatus);
  };

  const handleConfirmSignificantStatus = () => {
    if (!confirmPendingStatus) return;
    onUpdateOrderStatus(order.id, confirmPendingStatus, statusNote.trim() || undefined);
    setConfirmPendingStatus(null);
    setStatusNote('');
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-stone-200"
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-black text-stone-900 font-mono">
                {order.orderNumber}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-xs font-bold ${getOrderStatusBadgeClass(
                  order.orderStatus
                )}`}
              >
                {order.orderStatus}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-xs font-bold ${getPaymentStatusBadgeClass(
                  order.paymentStatus
                )}`}
              >
                Payment: {order.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Placed on {formatOrderTimestamp(order.orderDateTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors"
            aria-label="Close modal"
          >
            <span className="material-icons text-xl">close</span>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Customer & Delivery Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/80 space-y-1.5 text-xs">
              <h3 className="font-bold text-stone-800 uppercase tracking-wider mb-2">
                Customer Details
              </h3>
              <p className="text-sm font-bold text-stone-900">{order.customerName}</p>
              <p className="text-stone-600">Email: {order.customerEmail}</p>
              <p className="text-stone-600">Mobile: +91 {order.customerPhone}</p>
            </div>

            <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/80 space-y-1.5 text-xs">
              <h3 className="font-bold text-stone-800 uppercase tracking-wider mb-2">
                Delivery Address
              </h3>
              <p className="text-stone-700 leading-relaxed">{order.deliveryAddress}</p>
              <p className="font-bold text-stone-900">PIN Code: {order.pinCode}</p>
            </div>
          </div>

          {/* Order Items Breakdown */}
          <div className="border border-stone-200 rounded-xl overflow-hidden">
            <div className="bg-stone-50 px-4 py-2.5 border-b border-stone-200">
              <h3 className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                Ordered Products ({order.items.length})
              </h3>
            </div>
            <div className="divide-y divide-stone-100">
              {order.items.map((item) => (
                <div
                  key={item.productId}
                  className="p-4 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-14 rounded-lg object-cover border border-stone-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-stone-900 truncate">{item.name}</p>
                      <p className="text-stone-500">
                        Unit: {item.unit} • Unit Price: ₹{item.unitPrice.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-stone-500">Qty: {item.quantity}</p>
                    <p className="text-sm font-black text-stone-900">
                      ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Summary & Transaction Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-stone-200 space-y-2 text-xs">
              <h3 className="font-bold text-stone-800 uppercase tracking-wider mb-2">
                Payment Information
              </h3>
              <div className="flex justify-between">
                <span className="text-stone-500">Payment Method:</span>
                <span className="font-bold text-stone-900">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Transaction ID:</span>
                <span className="font-mono font-semibold text-stone-900">
                  {order.transactionId}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-stone-100 gap-3">
                <span className="text-stone-500 font-semibold">Payment Status:</span>
                <CustomSelect
                  value={selectedPaymentStatus}
                  onChange={(val) => {
                    const next = val as OrderPaymentStatus;
                    const previous = selectedPaymentStatus;
                    setSelectedPaymentStatus(next);
                    void Promise.resolve(onUpdatePaymentStatus(order.id, next)).then((saved) => {
                      if (saved === false) setSelectedPaymentStatus(previous);
                    });
                  }}
                  className="w-36"
                  buttonClassName="py-1.5 font-bold"
                  options={ALL_PAYMENT_STATUSES.map((ps) => ({ value: ps, label: ps }))}
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-stone-200 space-y-2 text-xs">
              <h3 className="font-bold text-stone-800 uppercase tracking-wider mb-2">
                Amount Breakdown
              </h3>
              <div className="flex justify-between">
                <span className="text-stone-500">Subtotal:</span>
                <span className="font-semibold text-stone-900">
                  ₹{order.subtotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Delivery Charges:</span>
                <span className="font-semibold text-stone-900">
                  {order.deliveryCharges === 0
                    ? 'Free'
                    : `₹${order.deliveryCharges.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 text-sm">
                <span className="font-bold text-stone-900">Total Payable Amount:</span>
                <span className="font-black text-[#ee8c2b]">
                  ₹{order.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Order Status Update */}
          <div className="p-4 rounded-xl bg-orange-50/60 border border-orange-200/70 space-y-3">
            <h3 className="text-xs font-bold text-[#c96e15] uppercase tracking-wider">
              Update Order Status
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <CustomSelect
                value={selectedOrderStatus}
                onChange={(val) => setSelectedOrderStatus(val as OrderStatus)}
                buttonClassName="font-bold"
                options={ALL_ORDER_STATUSES.map((st) => ({ value: st, label: st }))}
              />
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Optional status note..."
                className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30"
              />
              <button
                type="button"
                onClick={handleApplyOrderStatus}
                disabled={selectedOrderStatus === order.orderStatus}
                className="px-4 py-2 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-xs font-bold transition-colors disabled:opacity-50"
              >
                Update Order Status
              </button>
            </div>
          </div>

          {/* Delivery Information & Admin Remarks */}
          <div className="p-4 rounded-xl border border-stone-200 space-y-3">
            <h3 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
              Delivery Information &amp; Admin Remarks
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                  Courier / Dispatch Mode
                </label>
                <input
                  type="text"
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                  Tracking ID
                </label>
                <input
                  type="text"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                  Estimated Delivery
                </label>
                <input
                  type="date"
                  value={estimatedDelivery}
                  onChange={(e) => setEstimatedDelivery(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                Admin Remarks
              </label>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onUpdateRemarksAndDelivery(order.id, remarks, {
                    courierName,
                    trackingId,
                    estimatedDelivery,
                  })
                }
                className="px-4 py-2 rounded-xl bg-[#4a6741] hover:bg-[#3b5334] text-white text-xs font-bold transition-colors"
              >
                Save Delivery &amp; Remarks
              </button>
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="p-4 rounded-xl border border-stone-200 space-y-3">
            <h3 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
              Order Status History
            </h3>
            <div className="space-y-2.5">
              {order.statusHistory.map((entry, idx) => (
                <div key={idx} className="flex items-start gap-3 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ee8c2b] mt-1 shrink-0" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-stone-900">{entry.status}</span>
                      <span className="text-[11px] text-stone-500">
                        {formatOrderTimestamp(entry.timestamp)}
                      </span>
                    </div>
                    {entry.note && <p className="text-stone-600 mt-0.5">{entry.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Popup for Significant Status Changes */}
      {confirmPendingStatus && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setConfirmPendingStatus(null);
          }}
          className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-stone-200"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <span className="material-icons">warning</span>
              </div>
              <div>
                <h4 className="text-base font-bold text-stone-900">
                  Confirm Status Change
                </h4>
                <p className="text-xs text-stone-600 mt-0.5">
                  Are you sure you want to mark order <strong>{order.orderNumber}</strong> as{' '}
                  <strong>{confirmPendingStatus}</strong>?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPendingStatus(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSignificantStatus}
                className="px-5 py-2 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-xs font-bold"
              >
                Yes, Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetailModal;
