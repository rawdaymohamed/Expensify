import { useId, useState } from "react";
import { ChartLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetDailySpendingQuery } from "@/features/api/transactionApi";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const axisCurrency = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1,
});
const dateLabel = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});
const shortDate = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});

const DailySpendingPlot = ({ data }) => {
  const days = data.dailySpending;
  const highestIndex = days.reduce((best, day, index) => day.totalAmount > days[best].totalAmount ? index : best, 0);
  const [selectedIndex, setSelectedIndex] = useState(highestIndex);
  const [showTable, setShowTable] = useState(false);
  const descriptionId = useId();
  const tableId = useId();
  const gradientId = useId();
  const index = Math.min(selectedIndex, days.length - 1);
  const selected = days[index];
  const ceiling = Math.max(1, Math.ceil(days[highestIndex].totalAmount / 4) * 4);
  const x = (i) => days.length === 1 ? 320 : 8 + (i / (days.length - 1)) * 624;
  const y = (amount) => 168 - (amount / ceiling) * 156;
  const points = days.map((day, i) => `${x(i)},${y(day.totalAmount)}`).join(" ");
  const tickIndexes = [...new Set([0, Math.floor((days.length - 1) / 2), days.length - 1])];

  const selectFromPointer = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return;
    const position = ((event.clientX - bounds.left) / bounds.width) * 640;
    const next = Math.round(((position - 8) / 624) * (days.length - 1));
    setSelectedIndex(Math.max(0, Math.min(days.length - 1, next)));
  };

  const selectFromKeyboard = (event) => {
    const next = {
      ArrowLeft: index - 1, ArrowDown: index - 1,
      ArrowRight: index + 1, ArrowUp: index + 1,
      Home: 0, End: days.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSelectedIndex(Math.max(0, Math.min(days.length - 1, next)));
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Total spent · USD</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{currency.format(data.totalExpense)}</p>
        </div>
        <div className="rounded-lg bg-muted/50 px-3 py-2 text-right" role="status" aria-live="polite" aria-atomic="true">
          <p className="text-xs text-muted-foreground">{dateLabel(selected.date)}</p>
          <p className="text-sm font-semibold text-foreground">{currency.format(selected.totalAmount)} spent</p>
        </div>
      </div>

      <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-2">
        <div className="flex h-48 flex-col justify-between py-3 text-right text-xs text-muted-foreground" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((fraction) => <span key={fraction}>{axisCurrency.format(ceiling * fraction)}</span>)}
        </div>
        <svg
          viewBox="0 0 640 180"
          preserveAspectRatio="none"
          className="h-48 w-full touch-pan-y rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          role="slider"
          tabIndex={0}
          aria-label="Explore daily spending"
          aria-describedby={descriptionId}
          aria-valuemin={1}
          aria-valuemax={days.length}
          aria-valuenow={index + 1}
          aria-valuetext={`${dateLabel(selected.date)}: ${currency.format(selected.totalAmount)} spent`}
          onPointerMove={selectFromPointer}
          onPointerDown={selectFromPointer}
          onKeyDown={selectFromKeyboard}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <line key={fraction} x1="8" x2="632" y1={y(ceiling * fraction)} y2={y(ceiling * fraction)} stroke="var(--border)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          ))}
          <polygon points={`${x(0)},168 ${points} ${x(days.length - 1)},168`} fill={`url(#${gradientId})`} />
          <polyline points={points} fill="none" stroke="var(--chart-1)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <line x1={x(index)} x2={x(index)} y1="12" y2="168" stroke="var(--muted-foreground)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
          <ellipse cx={x(index)} cy={y(selected.totalAmount)} rx="4" ry="4" fill="var(--chart-1)" stroke="var(--card)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <div />
        <div className="mt-2 flex justify-between gap-2 text-xs text-muted-foreground" aria-hidden="true">
          {tickIndexes.map((i) => <span key={i}>{shortDate(days[i].date)}</span>)}
        </div>
      </div>

      <p id={descriptionId} className="mt-4 text-xs text-muted-foreground">
        Hover, tap, or use arrow keys to explore each day. Days without recorded expenses show $0.
      </p>
      <Button type="button" variant="ghost" size="sm" className="mt-2" aria-expanded={showTable} aria-controls={tableId} onClick={() => setShowTable(!showTable)}>
        {showTable ? "Hide daily totals" : "View daily totals"}
      </Button>
      <div id={tableId} hidden={!showTable} className="mt-3 max-h-64 overflow-auto rounded-lg border border-border">
        {showTable && (
          <table className="w-full text-sm">
            <caption className="sr-only">Daily spending in USD</caption>
            <thead className="sticky top-0 bg-muted/50 text-left text-muted-foreground">
              <tr><th scope="col" className="px-4 py-2">Date</th><th scope="col" className="px-4 py-2 text-right">Expenses</th></tr>
            </thead>
            <tbody>
              {days.map((day) => <tr key={day.date} className="border-t border-border/60"><th scope="row" className="px-4 py-2 text-left font-normal">{dateLabel(day.date)}</th><td className="px-4 py-2 text-right tabular-nums">{currency.format(day.totalAmount)}</td></tr>)}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};

const DailySpendingChart = ({ filters, periodLabel = "All-time" }) => {
  const { currentData, isFetching, isError, refetch } = useGetDailySpendingQuery(filters);
  const titleId = useId();
  const hasSpending = currentData?.dailySpending?.length > 0 && currentData.totalExpense > 0;

  return (
    <Card className="min-w-0 rounded-2xl bg-card py-5 ring-border" aria-labelledby={titleId}>
      <CardHeader>
        <CardTitle id={titleId} className="flex items-center gap-2 text-lg"><ChartLine className="h-4 w-4 text-primary" aria-hidden="true" />Daily spending</CardTitle>
        <p className="text-sm text-muted-foreground">{periodLabel} expenses, one day at a time.</p>
        {hasSpending && <p className="text-xs text-muted-foreground">{dateLabel(currentData.startDate)} – {dateLabel(currentData.endDate)} · USD</p>}
      </CardHeader>
      <CardContent aria-busy={isFetching}>
        {isFetching && !currentData ? (
          <div role="status" aria-label="Loading daily spending" className="h-64 animate-pulse rounded-lg bg-muted" />
        ) : isError ? (
          <div className="space-y-3"><p role="alert" className="text-sm text-destructive">Could not load daily spending.</p><Button type="button" variant="outline" size="sm" onClick={refetch}>Retry</Button></div>
        ) : !hasSpending ? (
          <div className="py-10 text-center"><ChartLine className="mx-auto mb-3 h-8 w-8 text-muted-foreground" aria-hidden="true" /><p className="font-medium text-foreground">No expenses in this period</p><p className="mt-2 text-sm text-muted-foreground">Add an expense or choose another date range to see your daily spending.</p></div>
        ) : (
          <DailySpendingPlot key={`${currentData.startDate}:${currentData.endDate}`} data={currentData} />
        )}
      </CardContent>
    </Card>
  );
};

export default DailySpendingChart;
