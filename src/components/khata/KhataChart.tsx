"use client";

import { useState } from "react";
import { rupees, type KhataSummary } from "@/lib/khata";

// Checked for colour-blind separation and contrast on the card surface.
const SALES = "#D9653F";
const EXPENSES = "#4A68B0";

/** Grouped bars: sales and expenses for each of the last six months. */
export function KhataChart({ months }: { months: KhataSummary["months"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...months.flatMap((m) => [m.sales, m.expenses]));
  // A round top for the axis, so the gridlines land on readable values.
  const step = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / step) * step;
  const ticks = [0, top / 2, top];

  return (
    <figure>
      <figcaption className="mb-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: SALES }} /> Sales
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: EXPENSES }} /> Expenses
        </span>
      </figcaption>

      <div className="relative flex h-56 gap-2 pl-14" aria-hidden="true">
        {/* gridlines and axis labels */}
        {ticks.map((t) => (
          <div
            key={t}
            className="absolute inset-x-0 flex items-center gap-2 text-xs text-muted-foreground"
            style={{ bottom: `calc(${(t / top) * 100}% - 0.5rem)` }}
          >
            <span className="w-12 text-right tabular-nums">{t >= 1000 ? `₹${t / 1000}k` : `₹${t}`}</span>
            <span className={`h-px flex-1 ${t === 0 ? "bg-border" : "bg-border/50"}`} />
          </div>
        ))}

        {months.map((m, i) => (
          <div
            key={m.key}
            className="relative z-10 flex flex-1 items-end justify-center gap-0.5 rounded-md hover:bg-secondary/40"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            {[
              [m.sales, SALES],
              [m.expenses, EXPENSES],
            ].map(([v, color]) => (
              <div
                key={color}
                className="w-full max-w-7 rounded-t-[4px]"
                style={{ height: `${((v as number) / top) * 100}%`, background: color as string, minHeight: v ? 2 : 0 }}
              />
            ))}
            {hover === i && (
              <div className="absolute bottom-full z-20 mb-2 w-max rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
                <p className="mb-1 font-semibold">{m.label}</p>
                <p className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm" style={{ background: SALES }} /> Sales {rupees(m.sales)}
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm" style={{ background: EXPENSES }} /> Expenses {rupees(m.expenses)}
                </p>
                <p className="mt-1 border-t pt-1 font-medium">Profit {rupees(m.sales - m.expenses)}</p>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-2 pl-14 pt-2 text-center text-xs text-muted-foreground" aria-hidden="true">
        {months.map((m) => (
          <span key={m.key} className="flex-1">
            {m.label}
          </span>
        ))}
      </div>

      {/* The same numbers as a table, for screen readers */}
      <table className="sr-only">
        <caption>Sales and expenses for the last six months</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Sales</th>
            <th>Expenses</th>
            <th>Profit</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.key}>
              <td>{m.label}</td>
              <td>{rupees(m.sales)}</td>
              <td>{rupees(m.expenses)}</td>
              <td>{rupees(m.sales - m.expenses)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
