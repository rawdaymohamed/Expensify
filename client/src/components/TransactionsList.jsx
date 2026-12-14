import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DropdownMenu } from "radix-ui";
import { toast } from "sonner";
import {
  Receipt, ArrowLeft, ArrowRight, Plus, Trash2, Edit,
  AlertTriangle, Search, MoreHorizontal, Utensils, Car, House, Banknote, ShoppingBag,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDeleteTransactionMutation, useGetTransactionsQuery } from "@/features/api/transactionApi";

const formatCurrency = (amount) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD",
}).format(Number(amount) || 0);

const formatDate = (date) => new Date(date).toLocaleDateString("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

const typeMeta = {
  income: { label: "Income", amountClass: "text-success", sign: "+" },
  expense: { label: "Expense", amountClass: "text-foreground", sign: "-" },
};
const categoryIcons = { Food: Utensils, Transport: Car, Rent: House, Salary: Banknote, Shopping: ShoppingBag, Bills: Receipt };

const typeFilterOptions = [
  { value: "all", label: "All" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
];

const TransactionFilters = ({
  searchTerm,
  selectedType,
  onSearchChange,
  onTypeChange,
}) => (
  <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={searchTerm}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search category or note"
        className="h-11 rounded-xl border-border pl-9"
        aria-label="Search transactions by category or note"
      />
    </div>
    <div
      className="grid grid-cols-3 rounded-lg border border-input bg-background p-1"
      role="group"
      aria-label="Filter transactions by type"
    >
      {typeFilterOptions.map((option) => (
        <Button
          key={option.value}
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onTypeChange(option.value)}
          aria-pressed={selectedType === option.value}
          className={`h-9 rounded-lg ${
            selectedType === option.value
              ? "bg-muted text-foreground hover:bg-muted"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {option.label}
        </Button>
      ))}
    </div>
  </div>
);

const PaginationControls = ({ page, pages, onPageChange }) => {
  if (!pages || pages <= 1) return null;

  return (
    <div className="mt-6 flex items-center justify-between gap-3">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className="gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Previous
      </Button>

      <div className="text-sm text-muted-foreground">
        Page <span className="font-semibold">{page}</span> of{" "}
        <span className="font-semibold">{pages}</span>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page + 1)}
        disabled={page === pages}
        className="gap-2"
      >
        Next
        <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
};

const TransactionListSkeleton = () => (
  <div role="status" aria-label="Loading transactions" className="divide-y divide-border/60">
    {Array.from({ length: 3 }, (_, index) => (
      <div key={index} className="flex animate-pulse items-center gap-3 py-4">
        <div className="h-9 w-9 rounded-xl bg-muted" />
        <div className="flex-1 space-y-2"><div className="h-4 w-24 rounded bg-muted" /><div className="h-3 w-32 rounded bg-muted" /></div>
        <div className="h-5 w-20 rounded bg-muted" />
      </div>
    ))}
  </div>
);

const DeleteConfirmationModal = ({
  transaction,
  isDeleting,
  onCancel,
  onConfirm,
}) => {
  React.useEffect(() => {
    if (!transaction) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, transaction]);

  if (!transaction) return null;

  const meta = typeMeta[transaction.type] || typeMeta.expense;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay px-4"
      role="presentation"
      onMouseDown={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-transaction-title"
        aria-describedby="delete-transaction-description"
        className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-destructive-muted text-destructive">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="delete-transaction-title"
              className="text-lg font-semibold text-foreground"
            >
              Delete transaction?
            </h3>
            <p
              id="delete-transaction-description"
              className="mt-2 text-sm leading-6 text-muted-foreground"
            >
              This will permanently delete the {transaction.category}{" "}
              {meta.label.toLowerCase()} for{" "}
              <span className="font-medium text-foreground">
                {formatCurrency(transaction.amount)}
              </span>
              .
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isDeleting}
            autoFocus
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting}
            className="gap-2"
          >
            <Trash2 className="h-4 w-4" />
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </div>
    </div>
  );
};

const TransactionItem = ({ transaction, onDelete, isDeleting }) => {
  const navigate = useNavigate();
  const meta = typeMeta[transaction.type] || typeMeta.expense;
  const Icon = categoryIcons[transaction.category] || Receipt;

  return (
    <li aria-label={`${transaction.category} ${meta.label.toLowerCase()} transaction`} className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto_2.5rem] items-center gap-2 py-4 sm:gap-4">
      <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${transaction.type === "income" ? "bg-success-muted text-success" : "bg-muted text-muted-foreground"}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{transaction.category}</p>
        <p className="mt-1 text-xs text-muted-foreground"><span>{meta.label}</span> · <time dateTime={transaction.date}>{formatDate(transaction.date)}</time></p>
        {transaction.note && <p className="mt-1 truncate text-xs text-muted-foreground">{transaction.note}</p>}
      </div>
      <p className={`max-w-32 break-words text-right text-sm font-semibold tabular-nums sm:max-w-none ${meta.amountClass}`} aria-label={`${meta.label} amount ${formatCurrency(transaction.amount)}`}>
        {meta.sign}{formatCurrency(transaction.amount)}
      </p>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground" disabled={isDeleting} aria-label={`Actions for ${transaction.category} transaction`}>
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-44 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg">
            <DropdownMenu.Item onSelect={() => navigate(`/update-transaction/${transaction._id}`)} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-foreground outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground">
              <Edit className="h-4 w-4" aria-hidden="true" />Edit transaction
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => onDelete(transaction)} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-destructive outline-none data-highlighted:bg-destructive-muted">
              <Trash2 className="h-4 w-4" aria-hidden="true" />Delete transaction
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </li>
  );
};

const TransactionsList = ({ filters = {}, periodLabel = "All-time" }) => {
  const navigate = useNavigate();
  const [pagination, setPagination] = useState({ key: null, page: 1 });
  const [transactionToDelete, setTransactionToDelete] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearchTerm(searchTerm.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchTerm]);

  // Each filter combination starts on page one, preserving the user's search.
  const paginationKey = JSON.stringify([filters.startDate, filters.endDate, debouncedSearchTerm, selectedType]);
  const page = pagination.key === paginationKey ? pagination.page : 1;
  const setPage = (nextPage) => setPagination({ key: paginationKey, page: nextPage });
  const queryArgs = React.useMemo(() => ({
    page, limit: 6, ...filters,
    q: debouncedSearchTerm || undefined,
    type: selectedType === "all" ? undefined : selectedType,
  }), [page, filters, debouncedSearchTerm, selectedType]);
  const { currentData, isFetching, isError, error, refetch } = useGetTransactionsQuery(queryArgs);
  const transactions = currentData?.transactions || [];
  const pages = currentData?.pages || 1;
  const hasActiveFilters = Boolean(debouncedSearchTerm) || selectedType !== "all";
  const [deleteTransaction, { isLoading: isDeleting }] = useDeleteTransactionMutation();

  const handleCancelDelete = React.useCallback(() => {
    if (!isDeleting) setTransactionToDelete(null);
  }, [isDeleting, setTransactionToDelete]);

  const handleConfirmDelete = async () => {
    if (!transactionToDelete) return;
    try {
      await deleteTransaction(transactionToDelete._id).unwrap();
      toast.success("Transaction deleted successfully");
      setTransactionToDelete(null);
      if (transactions.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      toast.error("Failed to delete transaction");
      console.error("Failed to delete transaction:", error);
    }
  };

  return (
    <section aria-labelledby="recent-transactions-title">
      <Card className="rounded-2xl bg-card py-5 ring-border">
        <CardHeader className="px-5">
          <h2 id="recent-transactions-title" className="text-lg font-semibold text-foreground">Recent transactions</h2>
          <p className="text-sm text-muted-foreground">{periodLabel} activity · Amounts in USD</p>
        </CardHeader>
        <CardContent className="px-5" aria-busy={isFetching}>
          <TransactionFilters searchTerm={searchTerm} selectedType={selectedType} onSearchChange={setSearchTerm} onTypeChange={setSelectedType} />
          {isFetching && !currentData ? (
            <TransactionListSkeleton />
          ) : isError ? (
            <div className="space-y-3 py-6">
              <p role="alert" className="text-sm text-destructive">{error?.data?.message || "Failed to load transactions."}</p>
              <Button variant="outline" onClick={refetch}>Retry transactions</Button>
            </div>
          ) : !transactions.length ? (
            <div className="py-10 text-center">
              <Receipt className="mx-auto mb-4 h-8 w-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-medium text-foreground">{hasActiveFilters ? "No matching transactions" : "No transactions in this period"}</p>
              <p className="mt-2 text-sm text-muted-foreground">{hasActiveFilters ? "Try changing your search, type filter, or date range." : `Add your first expense or income for ${periodLabel.toLowerCase()}.`}</p>
              {!hasActiveFilters && <Button onClick={() => navigate("/add-transaction")} className="mt-5 h-10 rounded-xl bg-primary px-4 hover:bg-primary/90"><Plus className="h-4 w-4" aria-hidden="true" />Add transaction</Button>}
            </div>
          ) : (
            <>
              <ul aria-label="Transactions" className="divide-y divide-border/60">
                {transactions.map((transaction) => <TransactionItem key={transaction._id} transaction={transaction} onDelete={setTransactionToDelete} isDeleting={isDeleting} />)}
              </ul>
              <PaginationControls page={page} pages={pages} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
      <DeleteConfirmationModal transaction={transactionToDelete} isDeleting={isDeleting} onCancel={handleCancelDelete} onConfirm={handleConfirmDelete} />
    </section>
  );
};

export default TransactionsList;
