import { useId } from "react";
import { Receipt } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetCategoryBreakdownQuery } from "@/features/api/transactionApi";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(amount) || 0);
};

const CategoryBreakdownSkeleton = () => (
  <div className="space-y-4">
    {Array.from({ length: 4 }).map((_, index) => (
      <div key={index} className="animate-pulse space-y-2">
        <div className="flex items-center justify-between gap-4">
          <div className="h-4 w-28 rounded bg-muted" />
          <div className="h-4 w-20 rounded bg-muted" />
        </div>
        <div className="h-2 rounded-full bg-muted" />
      </div>
    ))}
  </div>
);

const CategoryBreakdown = ({ filters, periodLabel = "All-time" }) => {
  const { currentData, isFetching, isError, refetch } =
    useGetCategoryBreakdownQuery(filters);
  const titleId = useId();

  const categories = currentData?.breakdown || [];
  const totalExpense = Number(currentData?.totalExpense) || 0;

  return (
    <Card className="min-w-0 rounded-2xl bg-card py-5 ring-border" aria-labelledby={titleId}>
      <CardHeader>
        <CardTitle id={titleId} className="text-lg">Spending by category</CardTitle>
        <p className="text-sm text-muted-foreground">
          Expense categories for {periodLabel.toLowerCase()}.
        </p>
      </CardHeader>
      <CardContent aria-busy={isFetching}>
        {isFetching && !currentData ? (
          <CategoryBreakdownSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-destructive">
              Failed to load category spending.
            </p>
            <Button variant="outline" size="sm" onClick={refetch}>
              Retry
            </Button>
          </div>
        ) : !categories.length ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <Receipt className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-base font-medium text-foreground">
              No expense categories yet
            </p>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Add an expense for {periodLabel.toLowerCase()} to see where your
              money is going.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {categories.map((item) => {
              const totalAmount = Number(item.totalAmount) || 0;
              const percentage = totalExpense
                ? Math.round((totalAmount / totalExpense) * 100)
                : 0;
              const barWidth = totalAmount > 0 ? Math.max(percentage, 2) : 0;

              return (
                <div key={item.category} className="space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.category}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {percentage}% of expenses
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                      {formatCurrency(totalAmount)}
                    </p>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-muted"
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percentage}
                    aria-label={`${item.category}: ${percentage}% of expenses`}
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CategoryBreakdown;
