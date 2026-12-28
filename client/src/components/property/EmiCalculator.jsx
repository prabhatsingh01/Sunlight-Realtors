import React, { useState } from 'react';

const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export const EmiCalculator = ({ priceLakhs }) => {
  const [loan, setLoan] = useState(Math.round((priceLakhs || 100) * 0.8));
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);

  const principal = Math.max(0, Number(loan) || 0) * 100000;
  const monthlyRate = Math.max(0, Number(rate) || 0) / 1200;
  const months = Math.max(1, Math.round((Number(years) || 0) * 12));
  const emi = monthlyRate
    ? (principal * monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1)
    : principal / months;

  const fields = [
    ['Loan amount (₹ Lakhs)', loan, setLoan, 1],
    ['Interest rate (% a year)', rate, setRate, 0.1],
    ['Tenure (years)', years, setYears, 1],
  ];

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 sm:p-7">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {fields.map(([label, value, set, step]) => (
          <label key={label} className="block text-xs font-semibold text-slate-700">
            {label}
            <input
              type="number"
              min="0"
              step={step}
              value={value}
              onChange={(e) => set(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 border border-slate-300 rounded text-sm"
            />
          </label>
        ))}
      </div>
      <dl className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        {[
          ['Monthly EMI', emi],
          ['Total interest', emi * months - principal],
          ['Total payable', emi * months],
        ].map(([label, value]) => (
          <div key={label} className="bg-[#FDF6EB] rounded p-4">
            <dt className="text-xs text-slate-600">{label}</dt>
            <dd className="text-lg font-bold text-[#0B1E4B] font-heading">{rupees(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[11px] text-slate-500">Indicative only. Your lender decides the actual rate, amount and charges.</p>
    </div>
  );
};
