import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useGetSummaryQuery } from "@/features/api/transactionApi";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const TransactionSummary = ({ filters, periodLabel = "All-time" }) => {
  const { currentData, isFetching, isError, refetch } = useGetSummaryQuery(filters);
  const summary = currentData?.summary || { income: 0, expense: 0, balance: 0 };
  const stats = [
    { label: "Income", value: summary.income, Icon: ArrowDownLeft, iconClass: "bg-accent text-primary" },
    { label: "Expenses", value: summary.expense, Icon: ArrowUpRight, iconClass: "bg-muted text-muted-foreground" },
    { label: "Net cash flow", value: summary.balance, Icon: Wallet, iconClass: "bg-accent text-primary", description: "Income minus expenses" },
  ];

  return (
    <section aria-label="Financial summary" aria-busy={isFetching} className="grid gap-4 sm:grid-cols-3">
      {isFetching && !currentData ? (
        <div role="status" aria-label="Loading financial summary" className="col-span-full grid gap-4 sm:grid-cols-3">
          {stats.map(({ label }) => <div key={label} className="h-36 animate-pulse rounded-2xl bg-muted ring-1 ring-border" />)}
        </div>
      ) : isError ? (
        <Card className="col-span-full rounded-2xl ring-border">
          <CardContent className="space-y-3">
            <p role="alert" className="text-sm text-destructive">Could not load financial summary.</p>
            <Button variant="outline" onClick={refetch}>Retry summary</Button>
          </CardContent>
        </Card>
      ) : stats.map((stat) => {
        const { label, value, Icon, iconClass, description } = stat;
        return (
        <Card key={label} className={`min-w-0 rounded-2xl py-5 ring-border ${description ? "bg-accent/60" : "bg-card"}`}>
          <CardContent className="px-5">
            <dl>
              <dt className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
                {label}
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
              </dt>
              <dd className="mt-3 break-words text-2xl font-semibold tracking-tight text-foreground tabular-nums lg:text-3xl">{currency.format(Number(value) || 0)}</dd>
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">{periodLabel}{description ? ` · ${description}` : " · USD"}</p>
          </CardContent>
        </Card>
        );
      })}
    </section>
  );
};

export default TransactionSummary;
