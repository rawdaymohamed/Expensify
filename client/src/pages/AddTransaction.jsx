import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import TransactionPageHeader from "@/components/TransactionPageHeader";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { addTransactionSchema } from "../validations/transactionSchema";
import { useCreateTransactionMutation } from "@/features/api/transactionApi";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const categoryOptions = [
  "Food",
  "Transport",
  "Rent",
  "Salary",
  "Shopping",
  "Bills",
];

const typeButtonStyles = {
  expense: {
    active: "bg-secondary text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground",
    inactive: "text-muted-foreground hover:text-foreground",
  },
  income: {
    active:
      "bg-success-muted text-success hover:bg-success-muted hover:text-success",
    inactive: "text-muted-foreground hover:text-foreground",
  },
};

const getDefaultValues = () => ({
  amount: "",
  type: "expense",
  category: "",
  date: new Date().toISOString().split("T")[0],
  note: "",
});

const AddTransaction = () => {
  const saveAndAddAnotherRef = useRef(false);
  const amountErrorId = "amount-error";
  const typeErrorId = "type-error";
  const categoryErrorId = "category-error";
  const dateErrorId = "date-error";
  const noteErrorId = "note-error";
  const formErrorId = "add-transaction-error";
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addTransactionSchema),
    defaultValues: getDefaultValues(),
  });

  const selectedType = watch("type");
  const selectedCategory = watch("category");

  const [createTransaction, { isLoading, error }] =
    useCreateTransactionMutation();
  const navigate = useNavigate();
  const onSubmit = async (data) => {
    const shouldAddAnother = saveAndAddAnotherRef.current;

    try {
      await createTransaction(data).unwrap();

      toast.success(
        `${data.type === "expense" ? "Expense recorded 💸" : "Income added 💰"}`,
      );

      if (shouldAddAnother) {
        reset(getDefaultValues());
        setFocus("amount");
        saveAndAddAnotherRef.current = false;
        return;
      }

      navigate("/");
    } catch (err) {
      console.error("Failed to create transaction:", err);

      toast.error(err?.data?.message || "Failed to save transaction");
      saveAndAddAnotherRef.current = false;
    }
  };
  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-md">
        <TransactionPageHeader />
        <Card className="border-none shadow-sm sm:border sm:shadow-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Add Transaction</CardTitle>
            <CardDescription>
              Quickly record an expense or income.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit, () => {
                saveAndAddAnotherRef.current = false;
              })}
              className="space-y-5"
            >
              <div className="space-y-2">
                <Label htmlFor="amount">Amount</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    $
                  </span>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0.00"
                    autoFocus
                    className="h-11 pl-7 text-lg font-semibold"
                    aria-invalid={Boolean(errors.amount)}
                    aria-describedby={
                      errors.amount ? amountErrorId : undefined
                    }
                    {...register("amount")}
                  />
                </div>
                {errors.amount && (
                  <p id={amountErrorId} className="text-sm text-destructive">
                    {errors.amount.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label id="type-label">Type</Label>
                <input type="hidden" {...register("type")} />
                <div
                  className="grid grid-cols-2 rounded-lg border border-input bg-background p-1"
                  role="group"
                  aria-labelledby="type-label"
                  aria-describedby={errors.type ? typeErrorId : undefined}
                >
                  {["expense", "income"].map((type) => (
                    <Button
                      key={type}
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        setValue("type", type, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      aria-pressed={selectedType === type}
                      className={`capitalize ${
                        selectedType === type
                          ? typeButtonStyles[type].active
                          : typeButtonStyles[type].inactive
                      } focus-visible:ring-ring`}
                    >
                      {type}
                    </Button>
                  ))}
                </div>
                {errors.type && (
                  <p id={typeErrorId} className="text-sm text-destructive">
                    {errors.type.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  type="text"
                  placeholder="Food, Salary, Transport..."
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={
                    errors.category ? categoryErrorId : undefined
                  }
                  {...register("category")}
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {categoryOptions.map((category) => (
                    <Button
                      key={category}
                      type="button"
                      variant={
                        selectedCategory === category ? "secondary" : "outline"
                      }
                      size="sm"
                      onClick={() =>
                        setValue("category", category, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      aria-pressed={selectedCategory === category}
                      className="rounded-lg focus-visible:ring-ring"
                    >
                      {category}
                    </Button>
                  ))}
                </div>
                {errors.category && (
                  <p id={categoryErrorId} className="text-sm text-destructive">
                    {errors.category.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <div className="relative">
                  <Input
                    id="date"
                    type="date"
                    aria-invalid={Boolean(errors.date)}
                    aria-describedby={errors.date ? dateErrorId : undefined}
                    {...register("date")}
                  />
                  <CalendarIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </div>
                {errors.date && (
                  <p id={dateErrorId} className="text-sm text-destructive">
                    {errors.date.message}
                  </p>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <Label htmlFor="note" className="text-muted-foreground">
                  Note <span className="font-normal">(optional)</span>
                </Label>
                <Textarea
                  id="note"
                  placeholder="Optional note"
                  rows={3}
                  className="bg-muted/50 text-sm"
                  aria-invalid={Boolean(errors.note)}
                  aria-describedby={errors.note ? noteErrorId : undefined}
                  {...register("note")}
                />
                {errors.note && (
                  <p id={noteErrorId} className="text-sm text-destructive">
                    {errors.note.message}
                  </p>
                )}
              </div>
              {error && (
                <p id={formErrorId} className="text-sm text-destructive">
                  {error?.data?.message || "Something went wrong"}
                </p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                  aria-describedby={error ? formErrorId : undefined}
                  onClick={() => {
                    saveAndAddAnotherRef.current = false;
                  }}
                >
                  {isLoading ? "Saving..." : "Save Transaction"}
                </Button>
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full"
                  disabled={isLoading}
                  aria-describedby={error ? formErrorId : undefined}
                  onClick={() => {
                    saveAndAddAnotherRef.current = true;
                  }}
                >
                  Save and add another
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default AddTransaction;
