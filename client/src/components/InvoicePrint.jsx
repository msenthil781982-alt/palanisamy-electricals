import React from 'react';
import { Printer, X } from 'lucide-react';
import { formatINR, formatDateTime } from '../services/api';
import BrandLogo from '../assets/logo';

export function InvoicePrint({ sale, onClose }) {
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 dark:bg-navy-950/85 backdrop-blur-sm">
      <div className="print-surface relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200">
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white border-b border-slate-700">
          <span className="font-display font-semibold text-sm tracking-wide">
            Invoice Preview — {sale.invoiceNumber}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold bg-cyan-400 text-navy-950 hover:bg-cyan-300 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Invoice
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div className="p-8">
          <div className="flex flex-wrap items-start justify-between gap-6 pb-6 border-b-2 border-slate-900">
            <div>
              <div className="flex items-center gap-3">
                <BrandLogo compact />
                <div>
                  <h1 className="font-display font-bold text-2xl tracking-wider text-slate-900">
                    PALANISAMMY ELECTRICALS
                  </h1>
                  <p className="text-xs font-medium text-cyan-700 uppercase tracking-widest mt-0.5">
                    Smart Electrical Supplies & Switchgear
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                Main Road Electrical Market, Tamil Nadu<br />
                Phone: +91 98422 10001 &bull; Email: billing@palanisammy.com
              </p>
            </div>
            <div className="text-right">
              <div className="inline-block px-3 py-1 rounded-md bg-slate-900 text-cyan-300 font-display font-bold text-xs tracking-widest uppercase">
                Tax / Retail Invoice
              </div>
              <p className="font-mono font-semibold text-base text-slate-900 mt-2">
                {sale.invoiceNumber}
              </p>
              <p className="text-xs text-slate-600 mt-1">{formatDateTime(sale.saleDate)}</p>
              <p className="text-xs font-semibold uppercase mt-1 text-emerald-700">
                Status: {sale.paymentStatus} ({String(sale.paymentMethod).replace('_', ' ')})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-b border-slate-200 text-sm">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Billed To</p>
              <p className="font-semibold text-slate-900 mt-1">{sale.customerName || 'Walk-in Customer'}</p>
              {sale.customerPhone && <p className="text-xs text-slate-600 mt-0.5">Phone: {sale.customerPhone}</p>}
              {sale.customerAddress && <p className="text-xs text-slate-600 mt-0.5">{sale.customerAddress}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Handled By</p>
              <p className="font-semibold text-slate-900 mt-1">{sale.soldBy?.name || 'Counter Staff'}</p>
              {sale.notes && <p className="text-xs text-slate-600 mt-1 italic">Note: {sale.notes}</p>}
            </div>
          </div>

          <table className="w-full mt-5 text-sm border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 text-left text-[11px] uppercase tracking-wider text-slate-600">
                <th className="py-2.5 pr-2">#</th>
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 pr-3">SKU</th>
                <th className="py-2.5 pr-3 text-right">Qty</th>
                <th className="py-2.5 pr-3 text-right">Rate</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(sale.items || []).map((item, idx) => (
                <tr key={item._id || idx}>
                  <td className="py-3 pr-2 text-slate-500">{idx + 1}</td>
                  <td className="py-3 pr-3">
                    <div className="font-medium text-slate-900">{item.productSnapshot?.name}</div>
                    {item.productSnapshot?.brand && (
                      <div className="text-[11px] text-slate-500">
                        {item.productSnapshot.brand}
                        {item.productSnapshot.modelNumber ? ` • ${item.productSnapshot.modelNumber}` : ''}
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs text-slate-600">
                    {item.productSnapshot?.sku}
                  </td>
                  <td className="py-3 pr-3 text-right whitespace-nowrap">
                    {item.quantity} {item.productSnapshot?.unit || ''}
                  </td>
                  <td className="py-3 pr-3 text-right">{formatINR(item.unitPrice)}</td>
                  <td className="py-3 text-right font-semibold">{formatINR(item.totalPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 flex justify-end">
            <div className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(sale.subtotal)}</span>
              </div>
              {sale.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount {sale.discountType === 'percent' ? `(${sale.discountValue}%)` : ''}
                  </span>
                  <span>- {formatINR(sale.discountAmount)}</span>
                </div>
              )}
              {sale.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({sale.taxPercent}%)</span>
                  <span>{formatINR(sale.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2.5 border-t-2 border-slate-900 text-lg font-display font-bold text-slate-900">
                <span>Grand Total</span>
                <span>{formatINR(sale.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-5 border-t border-dashed border-slate-300 flex flex-wrap items-end justify-between gap-4 text-xs text-slate-500">
            <div>
              <p className="font-semibold text-slate-700">Thank you for shopping at PALANISAMMY ELECTRICALS!</p>
              <p className="mt-0.5">Goods once sold can be exchanged within 7 days with original invoice.</p>
            </div>
            <div className="text-right">
              <div className="w-36 border-b border-slate-400 mb-1" />
              <p>Authorized Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InvoicePrint;

