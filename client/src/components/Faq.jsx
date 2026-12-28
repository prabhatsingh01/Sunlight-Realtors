import React from 'react';
import { ChevronDown } from 'lucide-react';

export const FaqList = ({ items }) => (
  <div className="space-y-3">
    {items.map((item, i) => (
      <details key={`${item.question}-${i}`} className="group bg-white border border-slate-200 rounded-lg p-4">
        <summary className="flex items-center justify-between gap-3 cursor-pointer text-sm font-semibold text-[#0B1E4B] list-none">
          {item.question}
          <ChevronDown className="w-4 h-4 text-[#F39C12] shrink-0 group-open:rotate-180 transition-transform" />
        </summary>
        <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">{item.answer}</p>
      </details>
    ))}
  </div>
);
