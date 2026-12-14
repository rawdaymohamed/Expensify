import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { DropdownMenu } from "radix-ui";
import { ChevronDown, LogOut, Plus, Wallet } from "lucide-react";
import { signedOut } from "../features/auth/authSlice.js";
import { Button } from "@/components/ui/button";
import ThemeSelector from "@/components/ThemeSelector";
import TransactionsList from "@/components/TransactionsList";
import TransactionSummary from "@/components/TransactionSummary";
import DailySpendingChart from "@/components/DailySpendingChart";
import CategoryBreakdown from "@/components/CategoryBreakdown";
import { getPeriodRange, periodOptions } from "@/lib/dashboardPeriod";

const Home = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [selectedPeriod, setSelectedPeriod] = useState("thisMonth");
  const period = useMemo(() => getPeriodRange(selectedPeriod), [selectedPeriod]);
  const filters = useMemo(() => ({
    startDate: period.startDate,
    endDate: period.endDate,
  }), [period.startDate, period.endDate]);
  const name = user?.name?.trim() || "Account";

  const handleLogout = () => {
    dispatch(signedOut());
    navigate("/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10">
        <header className="mb-8 flex items-center justify-between border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-foreground">Expensify</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeSelector />
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="ghost" className="h-11 gap-2 rounded-xl px-2" aria-label="Account menu">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-primary" aria-hidden="true">
                  {name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-40 truncate text-foreground sm:inline">{name}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={8} className="z-50 min-w-48 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg">
                <DropdownMenu.Label className="max-w-64 truncate px-3 py-2 text-xs text-muted-foreground">{name}</DropdownMenu.Label>
                <DropdownMenu.Item onSelect={handleLogout} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-foreground outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground">
                  <LogOut className="h-4 w-4" aria-hidden="true" />Log out
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          </div>
        </header>

        <section className="mb-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end" aria-labelledby="dashboard-title">
          <div>
            <h1 id="dashboard-title" className="text-3xl font-semibold tracking-tight text-foreground">Overview</h1>
            <p className="mt-2 text-sm text-muted-foreground">Your income, spending, and recent activity in one place.</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <label htmlFor="dashboard-period" className="block text-xs font-medium text-muted-foreground">Date range</label>
              <select id="dashboard-period" value={selectedPeriod} onChange={(event) => setSelectedPeriod(event.target.value)} className="h-11 rounded-xl border border-input bg-card px-3 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {periodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <Button onClick={() => navigate("/add-transaction")} className="hidden h-11 gap-2 rounded-xl bg-primary px-4 text-primary-foreground hover:bg-primary/90 md:inline-flex">
              <Plus className="h-4 w-4" aria-hidden="true" />Add transaction
            </Button>
          </div>
        </section>

        <div className="space-y-6">
          <TransactionSummary filters={filters} periodLabel={period.label} />
          <section aria-label="Spending insights" className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <DailySpendingChart filters={filters} periodLabel={period.label} />
            <CategoryBreakdown filters={filters} periodLabel={period.label} />
          </section>
          <TransactionsList filters={filters} periodLabel={period.label} />
        </div>
      </div>

      <Button onClick={() => navigate("/add-transaction")} size="icon" className="fixed bottom-6 right-4 z-40 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 md:hidden" aria-label="Add transaction">
        <Plus className="h-6 w-6" aria-hidden="true" />
      </Button>
    </main>
  );
};

export default Home;
