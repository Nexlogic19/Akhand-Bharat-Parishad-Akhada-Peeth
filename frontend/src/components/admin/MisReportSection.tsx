import React from 'react';
import { Link } from 'react-router-dom';
import type { AdminDonationRecord } from '../../types/admin';
import type { Product } from '../../types/product';

export interface WeeklyVolunteerStat {
  week: string;
  total: number;
  approved: number;
}

export interface ServiceClassificationStat {
  service: string;
  total: number;
  pending: number;
  approved: number;
  staying: number;
}

interface MisReportSectionProps {
  donations: AdminDonationRecord[];
  weeklyVolunteers: WeeklyVolunteerStat[];
  serviceClassification: ServiceClassificationStat[];
  totalVolunteers: number;
  products: Product[];
}

export const MisReportSection: React.FC<MisReportSectionProps> = ({
  donations,
  weeklyVolunteers,
  serviceClassification,
  totalVolunteers,
  products,
}) => {
  // 1. Donation MIS Classification (Razorpay vs Direct UPI)
  const upiRows = donations.filter((d) => d.paymentMethod === 'direct_upi');
  const rzpRows = donations.filter((d) => d.paymentMethod === 'razorpay');

  const computeDonationChannel = (rows: AdminDonationRecord[]) => {
    const verified = rows.filter((r) => r.paymentStatus === 'verified');
    const pending = rows.filter((r) => r.paymentStatus === 'pending_verification');
    const rejected = rows.filter((r) => r.paymentStatus === 'rejected');
    const verifiedAmount = verified.reduce((s, r) => s + Number(r.amount || 0), 0);
    const pendingAmount = pending.reduce((s, r) => s + Number(r.amount || 0), 0);
    return {
      totalCount: rows.length,
      verifiedCount: verified.length,
      pendingCount: pending.length,
      rejectedCount: rejected.length,
      verifiedAmount,
      pendingAmount,
    };
  };

  const upiStats = computeDonationChannel(upiRows);
  const rzpStats = computeDonationChannel(rzpRows);
  const grandVerifiedAmount = upiStats.verifiedAmount + rzpStats.verifiedAmount;

  // 2. Order & Stock MIS
  const totalProducts = products.length;
  const totalUnitsAvailable = products.reduce((s, p) => s + (Number(p.stockCount) || 0), 0);
  const inStockCount = products.filter((p) => p.inStock && p.stockCount > 0).length;
  const lowOrOutStock = products.filter((p) => !p.inStock || p.stockCount <= 5);

  const categoryStockMap = new Map<
    string,
    { category: string; skus: number; units: number; inStock: number }
  >();
  products.forEach((p) => {
    const existing = categoryStockMap.get(p.category) || {
      category: p.category,
      skus: 0,
      units: 0,
      inStock: 0,
    };
    existing.skus += 1;
    existing.units += Number(p.stockCount) || 0;
    if (p.inStock && p.stockCount > 0) existing.inStock += 1;
    categoryStockMap.set(p.category, existing);
  });
  const categoryStock = Array.from(categoryStockMap.values());

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#111827] flex items-center gap-2">
            <span className="w-2 h-5 rounded-full bg-[#ee8c2b] inline-block" />
            Executive MIS Reports
          </h3>
          <p className="text-xs text-[#4b5563] mt-0.5">
            Live classification across Donations (Razorpay vs UPI), Volunteers (Weekly &amp; Seva), and Ashram Inventory/Orders.
          </p>
        </div>
      </div>

      {/* MIS 1: Donation Classification (Razorpay vs Direct UPI) */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#111827]">
              1. Donation MIS Report (Razorpay vs. Direct UPI)
            </h4>
            <p className="text-xs text-stone-500">
              Verified, pending verification, and rejected breakdown by payment channel
            </p>
          </div>
          <Link
            to="/admin/donations"
            className="text-xs font-bold text-[#ee8c2b] hover:underline inline-flex items-center gap-1"
          >
            <span>Manage Donations</span>
            <span className="material-icons text-sm">arrow_forward</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 text-stone-600 font-bold uppercase tracking-wider border-b border-stone-200">
                <th className="px-5 py-3">Payment Channel</th>
                <th className="px-5 py-3">Verified Amount</th>
                <th className="px-5 py-3">Share (%)</th>
                <th className="px-5 py-3">Total Submissions</th>
                <th className="px-5 py-3">Verified</th>
                <th className="px-5 py-3">Pending Verification</th>
                <th className="px-5 py-3">Rejected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              <tr className="hover:bg-stone-50/70">
                <td className="px-5 py-3.5 font-bold text-stone-900 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ee8c2b]" />
                  Direct UPI (Ashram QR / VPA)
                </td>
                <td className="px-5 py-3.5 font-extrabold text-emerald-700">
                  ₹{upiStats.verifiedAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3.5 font-semibold text-stone-700">
                  {grandVerifiedAmount > 0
                    ? `${Math.round((upiStats.verifiedAmount / grandVerifiedAmount) * 100)}%`
                    : '0%'}
                </td>
                <td className="px-5 py-3.5 font-semibold">{upiStats.totalCount}</td>
                <td className="px-5 py-3.5 text-emerald-700 font-bold">{upiStats.verifiedCount}</td>
                <td className="px-5 py-3.5 text-amber-600 font-bold">
                  {upiStats.pendingCount}
                  {upiStats.pendingAmount > 0 && (
                    <span className="text-[11px] font-normal text-stone-500 ml-1">
                      (₹{upiStats.pendingAmount.toLocaleString('en-IN')})
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-red-600 font-bold">{upiStats.rejectedCount}</td>
              </tr>
              <tr className="hover:bg-stone-50/70">
                <td className="px-5 py-3.5 font-bold text-stone-900 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4a6741]" />
                  Razorpay (Debit / Credit Card)
                </td>
                <td className="px-5 py-3.5 font-extrabold text-emerald-700">
                  ₹{rzpStats.verifiedAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3.5 font-semibold text-stone-700">
                  {grandVerifiedAmount > 0
                    ? `${Math.round((rzpStats.verifiedAmount / grandVerifiedAmount) * 100)}%`
                    : '0%'}
                </td>
                <td className="px-5 py-3.5 font-semibold">{rzpStats.totalCount}</td>
                <td className="px-5 py-3.5 text-emerald-700 font-bold">{rzpStats.verifiedCount}</td>
                <td className="px-5 py-3.5 text-amber-600 font-bold">{rzpStats.pendingCount}</td>
                <td className="px-5 py-3.5 text-red-600 font-bold">{rzpStats.rejectedCount}</td>
              </tr>
              <tr className="bg-stone-50/80 font-bold text-stone-900 border-t border-stone-200">
                <td className="px-5 py-3">Total Combined</td>
                <td className="px-5 py-3 text-emerald-800">
                  ₹{grandVerifiedAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3">{grandVerifiedAmount > 0 ? '100%' : '0%'}</td>
                <td className="px-5 py-3">{donations.length}</td>
                <td className="px-5 py-3 text-emerald-700">
                  {upiStats.verifiedCount + rzpStats.verifiedCount}
                </td>
                <td className="px-5 py-3 text-amber-600">
                  {upiStats.pendingCount + rzpStats.pendingCount}
                </td>
                <td className="px-5 py-3 text-red-600">
                  {upiStats.rejectedCount + rzpStats.rejectedCount}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* MIS 2: Volunteer Classification (Weekly + Type of Service) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Intake */}
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-[#111827]">
                2A. Volunteer Weekly Classification
              </h4>
              <p className="text-xs text-stone-500">Applications received over the last 6 weeks</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-orange-50 text-[#c96e15]">
              Total: {totalVolunteers}
            </span>
          </div>
          <div className="p-5 space-y-3">
            {weeklyVolunteers.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-6">No weekly volunteer data yet.</p>
            ) : (
              weeklyVolunteers.map((w) => {
                const maxVal = Math.max(...weeklyVolunteers.map((item) => item.total), 1);
                const pct = Math.round((w.total / maxVal) * 100);
                return (
                  <div key={w.week} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-stone-700">{w.week}</span>
                      <span className="font-bold text-stone-900">
                        {w.total} applied{' '}
                        <span className="text-emerald-700 font-semibold">({w.approved} approved)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#ee8c2b] rounded-full transition-all"
                        style={{ width: `${w.total > 0 ? Math.max(pct, 6) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* By Type of Service */}
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-[#111827]">
                2B. Volunteer Service Type Classification
              </h4>
              <p className="text-xs text-stone-500">Breakdown by preferred Seva department</p>
            </div>
            <Link
              to="/admin/volunteers"
              className="text-xs font-bold text-[#ee8c2b] hover:underline inline-flex items-center gap-1"
            >
              <span>View All</span>
              <span className="material-icons text-sm">arrow_forward</span>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stone-50 text-stone-600 font-bold uppercase tracking-wider border-b border-stone-200">
                  <th className="px-4 py-2.5">Service Type</th>
                  <th className="px-4 py-2.5">Total</th>
                  <th className="px-4 py-2.5">Pending</th>
                  <th className="px-4 py-2.5">Approved</th>
                  <th className="px-4 py-2.5">Staying</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {serviceClassification.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-stone-500">
                      No volunteer applications found.
                    </td>
                  </tr>
                ) : (
                  serviceClassification.map((s) => (
                    <tr key={s.service} className="hover:bg-stone-50/70">
                      <td className="px-4 py-2.5 font-semibold text-stone-800">{s.service}</td>
                      <td className="px-4 py-2.5 font-bold text-stone-900">{s.total}</td>
                      <td className="px-4 py-2.5 text-amber-600 font-semibold">{s.pending}</td>
                      <td className="px-4 py-2.5 text-emerald-700 font-semibold">{s.approved}</td>
                      <td className="px-4 py-2.5 text-[#4a6741] font-bold">{s.staying}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MIS 3: Order & Stock Information */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#111827]">
              3. Order &amp; Inventory MIS Report (Stock Available &amp; Pending Delivery)
            </h4>
            <p className="text-xs text-stone-500">
              Live product stock levels from Supabase and order fulfillment status
            </p>
          </div>
          <Link
            to="/admin/products"
            className="text-xs font-bold text-[#ee8c2b] hover:underline inline-flex items-center gap-1"
          >
            <span>Manage Inventory</span>
            <span className="material-icons text-sm">arrow_forward</span>
          </Link>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/80">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                Total Units Available
              </span>
              <p className="text-2xl font-black text-[#4a6741] mt-1">{totalUnitsAvailable}</p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Across {inStockCount} of {totalProducts} products in stock
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/80">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                Low / Out of Stock
              </span>
              <p
                className={`text-2xl font-black mt-1 ${
                  lowOrOutStock.length > 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {lowOrOutStock.length}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">Items with ≤ 5 units left</p>
            </div>
            <div className="p-4 rounded-xl bg-[#fcfaf8] border border-stone-200/80 sm:col-span-2">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                Pending Delivery of Orders
              </span>
              <div className="flex items-baseline gap-3 mt-1">
                <p className="text-2xl font-black text-stone-900">0</p>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                  WhatsApp / Seva Desk Active
                </span>
              </div>
              <p className="text-[11px] text-stone-500 mt-1">
                Online order checkout &amp; dispatch tracking is scheduled for the Orders module; cart orders currently route via Phone/WhatsApp.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Category Stock Table */}
            <div className="border border-stone-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-stone-600 font-bold uppercase tracking-wider border-b border-stone-200">
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Products</th>
                    <th className="px-4 py-2.5">In Stock</th>
                    <th className="px-4 py-2.5">Units Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {categoryStock.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-4 text-center text-stone-500">
                        No products added in inventory yet.
                      </td>
                    </tr>
                  ) : (
                    categoryStock.map((cat) => (
                      <tr key={cat.category} className="hover:bg-stone-50/70">
                        <td className="px-4 py-2.5 font-semibold text-stone-800">{cat.category}</td>
                        <td className="px-4 py-2.5">{cat.skus}</td>
                        <td className="px-4 py-2.5 text-emerald-700 font-semibold">{cat.inStock}</td>
                        <td className="px-4 py-2.5 font-bold text-stone-900">{cat.units}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Low Stock Alerts */}
            <div className="border border-stone-200 rounded-xl p-4 bg-stone-50/50">
              <h5 className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-2.5">
                Low Stock / Restock Alerts (≤ 5 units)
              </h5>
              {lowOrOutStock.length === 0 ? (
                <p className="text-xs text-emerald-700 font-semibold">
                  All products have healthy stock levels.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {lowOrOutStock.slice(0, 5).map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-stone-200"
                    >
                      <span className="font-semibold text-stone-800 truncate max-w-[200px]">
                        {p.name}
                      </span>
                      <span
                        className={`font-bold ${
                          p.stockCount === 0 || !p.inStock ? 'text-red-600' : 'text-amber-600'
                        }`}
                      >
                        {!p.inStock || p.stockCount === 0 ? 'Out of Stock' : `${p.stockCount} left`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MisReportSection;
