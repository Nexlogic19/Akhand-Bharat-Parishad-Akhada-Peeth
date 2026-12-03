import React, { useState, useMemo, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import CustomSelect from '../../components/admin/CustomSelect';
import DownloadReportModal, {
  DownloadReportButton,
} from '../../components/admin/DownloadReportModal';
import {
  exportStyledExcelReport,
  isDateWithinIstRange,
  type ResolvedDateRange,
} from '../../utils/excelExport';
import { API_BASE_URL } from '../../config/api';
import OrderDetailModal, {
  ALL_ORDER_STATUSES,
  ALL_PAYMENT_STATUSES,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
} from '../../components/admin/OrderDetailModal';
import type {
  AdminOrder,
  OrderPaymentStatus,
  OrderStatus,
} from '../../types/order';

function formatOrderTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Quick Update Status modal state (from Action column)
  const [statusModalOrderId, setStatusModalOrderId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<OrderStatus>('Pending');
  const [draftNote, setDraftNote] = useState('');
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'All' | OrderPaymentStatus>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      try {
        const token = sessionStorage.getItem('admin_token') || '';
        const response = await fetch(`${API_BASE_URL}/api/orders/admin`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          data?: AdminOrder[];
        };
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || 'Unable to load orders.');
        }
        if (active) setOrders(result.data);
      } catch (error) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Unable to load orders.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadOrders();
    return () => {
      active = false;
    };
  }, []);

  // Summary Statistics (4 statuses + Total + Revenue)
  const summary = useMemo(() => {
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;
    const packedOrders = orders.filter((o) => o.orderStatus === 'Packed').length;
    const outForDeliveryOrders = orders.filter(
      (o) => o.orderStatus === 'Out for Delivery'
    ).length;
    const receivedOrders = orders.filter(
      (o) => o.orderStatus === 'Received by Customer'
    ).length;
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === 'Paid')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      totalOrders,
      pendingOrders,
      packedOrders,
      outForDeliveryOrders,
      receivedOrders,
      totalRevenue,
    };
  }, [orders]);

  // Filtered & Sorted Orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = orders.filter((order) => {
      if (orderStatusFilter !== 'All' && order.orderStatus !== orderStatusFilter) {
        return false;
      }
      if (paymentStatusFilter !== 'All' && order.paymentStatus !== paymentStatusFilter) {
        return false;
      }

      const orderDateStr = order.orderDateTime.slice(0, 10);
      if (dateFrom && orderDateStr < dateFrom) return false;
      if (dateTo && orderDateStr > dateTo) return false;

      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.includes(q) ||
        order.transactionId.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const aDate = new Date(a.orderDateTime.replace(' ', 'T').slice(0, 16)).getTime() || 0;
      const bDate = new Date(b.orderDateTime.replace(' ', 'T').slice(0, 16)).getTime() || 0;
      if (aDate !== bDate) {
        return sortOrder === 'newest' ? bDate - aDate : aDate - bDate;
      }
      return sortOrder === 'newest'
        ? b.orderNumber.localeCompare(a.orderNumber)
        : a.orderNumber.localeCompare(b.orderNumber);
    });
  }, [orders, searchQuery, orderStatusFilter, paymentStatusFilter, dateFrom, dateTo, sortOrder]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const statusModalOrder = useMemo(
    () => orders.find((o) => o.id === statusModalOrderId) || null,
    [orders, statusModalOrderId]
  );

  const handleResetFilters = () => {
    setSearchQuery('');
    setOrderStatusFilter('All');
    setPaymentStatusFilter('All');
    setDateFrom('');
    setDateTo('');
    setSortOrder('newest');
  };

  const saveOrderChanges = async (
    orderId: string,
    changes: Record<string, unknown>,
    successMessage: string
  ): Promise<boolean> => {
    try {
      const token = sessionStorage.getItem('admin_token') || '';
      const response = await fetch(`${API_BASE_URL}/api/orders/admin/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(changes),
      });
      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
        data?: AdminOrder;
      };
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Unable to save order changes.');
      }
      const updatedOrder = result.data;
      setOrders((previous) =>
        previous.map((order) => (order.id === orderId ? updatedOrder : order))
      );
      showToast(successMessage);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to save order changes.');
      return false;
    }
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus, note?: string) => {
    void saveOrderChanges(
      orderId,
      { orderStatus: nextStatus, statusNote: note },
      `Order status updated to "${nextStatus}".`
    );
  };

  const handleUpdatePaymentStatus = (orderId: string, nextStatus: OrderPaymentStatus) =>
    saveOrderChanges(
      orderId,
      { paymentStatus: nextStatus },
      `Payment status updated to "${nextStatus}".`
    );

  const handleUpdateRemarksAndDelivery = (
    orderId: string,
    remarks: string,
    deliveryInfo: AdminOrder['deliveryInfo']
  ) => {
    void saveOrderChanges(
      orderId,
      { adminRemarks: remarks, deliveryInfo },
      'Delivery information and admin remarks saved.'
    );
  };

  const openUpdateStatusModal = (order: AdminOrder) => {
    setStatusModalOrderId(order.id);
    setDraftStatus(order.orderStatus);
    setDraftNote('');
    setShowConfirmPopup(false);
  };

  const handleConfirmQuickStatusUpdate = () => {
    if (!statusModalOrder) return;
    handleUpdateOrderStatus(
      statusModalOrder.id,
      draftStatus,
      draftNote.trim() || undefined
    );
    setShowConfirmPopup(false);
    setStatusModalOrderId(null);
    setDraftNote('');
  };

  const handleExportOrdersExcel = async (range: ResolvedDateRange) => {
    const q = searchQuery.trim().toLowerCase();
    const matching = orders.filter((order) => {
      if (orderStatusFilter !== 'All' && order.orderStatus !== orderStatusFilter) {
        return false;
      }
      if (paymentStatusFilter !== 'All' && order.paymentStatus !== paymentStatusFilter) {
        return false;
      }
      if (
        q &&
        !(
          order.orderNumber.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.customerPhone.includes(q) ||
          order.transactionId.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return isDateWithinIstRange(order.orderDateTime, range);
    });

    if (matching.length === 0) {
      return { exportedCount: 0 };
    }

    const totalPaidAmount = matching
      .filter((o) => o.paymentStatus === 'Paid')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    await exportStyledExcelReport({
      reportTitle: 'Orders Report',
      sheetName: 'Orders Report',
      fileName: `Orders_Report_${range.fileSuffix}.xlsx`,
      periodLabel: range.label,
      columns: [
        { header: 'Order ID', key: 'orderNumber', type: 'text', minWidth: 18 },
        { header: 'Customer Name', key: 'customerName', type: 'text', minWidth: 20 },
        { header: 'Email Address', key: 'customerEmail', type: 'text', minWidth: 24 },
        { header: 'Mobile Number', key: 'customerPhone', type: 'text', minWidth: 15 },
        { header: 'Product Details', key: 'productDetails', type: 'text', minWidth: 32, maxWidth: 46 },
        { header: 'Quantity', key: 'quantity', type: 'number', minWidth: 10 },
        { header: 'Product Price', key: 'subtotal', type: 'currency', minWidth: 15 },
        { header: 'Delivery Charges', key: 'deliveryCharges', type: 'currency', minWidth: 16 },
        { header: 'Total Order Amount', key: 'totalAmount', type: 'currency', minWidth: 18 },
        { header: 'Delivery Address', key: 'deliveryAddress', type: 'text', minWidth: 32, maxWidth: 46 },
        { header: 'Payment Method', key: 'paymentMethod', type: 'text', minWidth: 16 },
        { header: 'Payment Status', key: 'paymentStatus', type: 'text', minWidth: 15 },
        { header: 'Transaction ID', key: 'transactionId', type: 'text', minWidth: 20 },
        { header: 'Order Date and Time', key: 'orderDateTime', type: 'text', minWidth: 20 },
        { header: 'Order Status', key: 'orderStatus', type: 'text', minWidth: 18 },
        { header: 'Admin Remarks', key: 'adminRemarks', type: 'text', minWidth: 26 },
      ],
      rows: matching.map((o) => {
        const totalQty = o.items.reduce((sum, item) => sum + item.quantity, 0);
        const productDetails = o.items
          .map((item) => `${item.name} (x${item.quantity} @ ₹${item.unitPrice})`)
          .join('; ');
        return {
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          customerEmail: o.customerEmail,
          customerPhone: o.customerPhone,
          productDetails,
          quantity: totalQty,
          subtotal: o.subtotal,
          deliveryCharges: o.deliveryCharges,
          totalAmount: o.totalAmount,
          deliveryAddress: `${o.deliveryAddress} (PIN: ${o.pinCode})`,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          transactionId: o.transactionId,
          orderDateTime: formatOrderTimestamp(o.orderDateTime),
          orderStatus: o.orderStatus,
          adminRemarks: o.adminRemarks || '—',
        };
      }),
      summaryRows: [
        {
          label: `Total Orders: ${matching.length}`,
          values: {
            totalAmount: totalPaidAmount,
            paymentStatus: 'Total Paid Amount',
          },
        },
      ],
    });

    showToast(`Downloaded Orders Report (${matching.length} orders).`);
    return { exportedCount: matching.length };
  };

  return (
    <AdminLayout>
      {toast && (
        <div className="fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 border text-sm bg-[#15231b] border-emerald-500/40 text-emerald-200 max-w-md">
          <span className="material-icons text-lg text-emerald-400">check_circle</span>
          <span className="font-medium">{toast}</span>
        </div>
      )}

      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-stone-200">
          <div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-orange-100 text-[#ee8c2b] rounded-xl inline-flex">
                <span className="material-icons text-xl">shopping_bag</span>
              </span>
              Order Management
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Lifecycle: Pending → Packed → Out for Delivery → Received by Customer
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <span className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              Live Orders · Supabase
            </span>
            <DownloadReportButton onClick={() => setIsReportModalOpen(true)} />
          </div>
        </div>

        {/* 1. Order Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
              Total Orders
            </span>
            <p className="text-2xl font-black text-stone-900 mt-1">{summary.totalOrders}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
              Pending
            </span>
            <p className="text-2xl font-black text-amber-600 mt-1">{summary.pendingOrders}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
              Packed
            </span>
            <p className="text-2xl font-black text-blue-600 mt-1">{summary.packedOrders}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
              Out for Delivery
            </span>
            <p className="text-2xl font-black text-indigo-600 mt-1">
              {summary.outForDeliveryOrders}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
              Received
            </span>
            <p className="text-2xl font-black text-emerald-700 mt-1">{summary.receivedOrders}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
              Total Revenue
            </span>
            <p className="text-xl font-black text-[#ee8c2b] mt-1">
              ₹{summary.totalRevenue.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* 2. Search & Filters */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                Search Orders
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Customer, Order ID, Mobile, or Txn ID..."
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                Order Status
              </label>
              <CustomSelect
                value={orderStatusFilter}
                onChange={(val) => setOrderStatusFilter(val as 'All' | OrderStatus)}
                options={[
                  { value: 'All', label: 'All Order Statuses' },
                  ...ALL_ORDER_STATUSES.map((st) => ({ value: st, label: st })),
                ]}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                Payment Status
              </label>
              <CustomSelect
                value={paymentStatusFilter}
                onChange={(val) => setPaymentStatusFilter(val as 'All' | OrderPaymentStatus)}
                options={[
                  { value: 'All', label: 'All Payment Statuses' },
                  ...ALL_PAYMENT_STATUSES.map((ps) => ({ value: ps, label: ps })),
                ]}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                From Date
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                To Date
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
            <span className="text-xs font-semibold text-stone-500">
              Showing {filteredOrders.length} of {orders.length} orders
            </span>

            <div className="flex items-center gap-2.5">
              <CustomSelect
                value={sortOrder}
                onChange={(val) => setSortOrder(val as 'newest' | 'oldest')}
                className="w-44"
                buttonClassName="py-1.5"
                options={[
                  { value: 'newest', label: 'Sort: Newest First' },
                  { value: 'oldest', label: 'Sort: Oldest First' },
                ]}
              />
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3.5 py-1.5 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>

        {/* 3. Order Management Table */}
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="py-16 text-center text-stone-500 text-sm">Loading orders…</div>
          ) : loadError ? (
            <div className="py-16 text-center text-red-700 text-sm">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-3 rounded-lg bg-stone-100 px-4 py-2 font-bold text-stone-700 hover:bg-stone-200"
              >
                Reload page
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-16 text-center text-stone-500 text-sm">
              No orders match your current search or filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-50 text-stone-600 font-bold uppercase tracking-wider border-b border-stone-200">
                    <th className="px-4 py-3.5">Order ID</th>
                    <th className="px-4 py-3.5">Customer Name</th>
                    <th className="px-4 py-3.5">Email Address</th>
                    <th className="px-4 py-3.5">Mobile</th>
                    <th className="px-4 py-3.5 min-w-[200px]">Product Information</th>
                    <th className="px-4 py-3.5">Qty</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Payment Method</th>
                    <th className="px-4 py-3.5">Payment Status</th>
                    <th className="px-4 py-3.5 min-w-[140px]">Order Date &amp; Time</th>
                    <th className="px-4 py-3.5">Order Status</th>
                    <th className="px-4 py-3.5 min-w-[200px]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredOrders.map((order) => {
                    const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);
                    const primaryProduct = order.items[0];
                    const extraCount = order.items.length - 1;

                    return (
                      <tr key={order.id} className="hover:bg-stone-50/80 transition-colors">
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.id)}
                            className="font-mono font-bold text-[#ee8c2b] hover:underline text-left"
                          >
                            {order.orderNumber}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-stone-900 whitespace-nowrap">
                          {order.customerName}
                        </td>
                        <td className="px-4 py-3.5 text-stone-600">{order.customerEmail}</td>
                        <td className="px-4 py-3.5 text-stone-700 font-medium whitespace-nowrap">
                          {order.customerPhone}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            {primaryProduct && (
                              <img
                                src={primaryProduct.image}
                                alt={primaryProduct.name}
                                className="w-9 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-stone-800 truncate max-w-[180px]">
                                {primaryProduct?.name}
                              </p>
                              {extraCount > 0 && (
                                <span className="text-[11px] font-bold text-[#ee8c2b]">
                                  +{extraCount} more item{extraCount > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-stone-900">{totalQty}</td>
                        <td className="px-4 py-3.5 font-black text-stone-900 whitespace-nowrap">
                          ₹{order.totalAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-stone-700 whitespace-nowrap">
                          {order.paymentMethod}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${getPaymentStatusBadgeClass(
                              order.paymentStatus
                            )}`}
                          >
                            {order.paymentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-stone-600 whitespace-nowrap">
                          {formatOrderTimestamp(order.orderDateTime)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${getOrderStatusBadgeClass(
                              order.orderStatus
                            )}`}
                          >
                            {order.orderStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openUpdateStatusModal(order)}
                              className="px-3 py-1.5 rounded-lg bg-[#4a6741]/10 hover:bg-[#4a6741] text-[#4a6741] hover:text-white font-bold text-[11px] transition-colors"
                            >
                              Update Status
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedOrderId(order.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#ee8c2b]/10 hover:bg-[#ee8c2b] text-[#c96e15] hover:text-white font-bold text-[11px] transition-colors"
                            >
                              View Details
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quick Update Status Modal (from Action column) */}
      {statusModalOrder && (
        <div
          onClick={() => {
            setStatusModalOrderId(null);
            setShowConfirmPopup(false);
          }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">Update Order Status</h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  {statusModalOrder.orderNumber} • {statusModalOrder.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStatusModalOrderId(null);
                  setShowConfirmPopup(false);
                }}
                className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center"
              >
                <span className="material-icons text-lg">close</span>
              </button>
            </div>

            {!showConfirmPopup ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                    Select New Status
                  </label>
                  <CustomSelect
                    value={draftStatus}
                    onChange={(val) => setDraftStatus(val as OrderStatus)}
                    buttonClassName="py-2.5 font-bold"
                    options={ALL_ORDER_STATUSES.map((st) => ({ value: st, label: st }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                    Status Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="e.g. Dispatched via Ashram van..."
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]/30 focus:border-[#ee8c2b]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStatusModalOrderId(null)}
                    className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={draftStatus === statusModalOrder.orderStatus}
                    onClick={() => setShowConfirmPopup(true)}
                    className="px-5 py-2 rounded-xl bg-[#ee8c2b] hover:bg-[#d67b20] text-white text-xs font-bold disabled:opacity-50"
                  >
                    Save Status
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                  <span className="material-icons text-amber-600 text-xl shrink-0">warning</span>
                  <div className="text-xs text-stone-700">
                    <p className="font-bold text-stone-900">Confirm Status Update</p>
                    <p className="mt-1">
                      Change order <strong>{statusModalOrder.orderNumber}</strong> from{' '}
                      <strong>{statusModalOrder.orderStatus}</strong> to{' '}
                      <strong>{draftStatus}</strong>?
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowConfirmPopup(false)}
                    className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmQuickStatusUpdate}
                    className="px-5 py-2 rounded-xl bg-[#4a6741] hover:bg-[#3b5334] text-white text-xs font-bold"
                  >
                    Confirm &amp; Update
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onUpdatePaymentStatus={handleUpdatePaymentStatus}
        onUpdateRemarksAndDelivery={handleUpdateRemarksAndDelivery}
      />

      <DownloadReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Download Orders Report"
        description="Export matching order records as a formatted Excel (.xlsx) file."
        onExport={handleExportOrdersExcel}
      />
    </AdminLayout>
  );
};

export default AdminOrders;
