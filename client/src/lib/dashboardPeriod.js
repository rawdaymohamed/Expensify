const formatDateParam = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const getPeriodRange = (period) => {
  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  if (period === "thisMonth") {
    return {
      startDate: formatDateParam(
        new Date(today.getFullYear(), today.getMonth(), 1),
      ),
      endDate: formatDateParam(startOfToday),
      label: "This month",
    };
  }

  if (period === "lastMonth") {
    return {
      startDate: formatDateParam(
        new Date(today.getFullYear(), today.getMonth() - 1, 1),
      ),
      endDate: formatDateParam(new Date(today.getFullYear(), today.getMonth(), 0)),
      label: "Last month",
    };
  }

  if (period === "last30") {
    const startDate = new Date(startOfToday);
    startDate.setDate(startDate.getDate() - 29);

    return {
      startDate: formatDateParam(startDate),
      endDate: formatDateParam(startOfToday),
      label: "Last 30 days",
    };
  }

  return { label: "All-time" };
};

export const periodOptions = [
  { value: "all", label: "All-time" },
  { value: "thisMonth", label: "This month" },
  { value: "last30", label: "Last 30 days" },
  { value: "lastMonth", label: "Last month" },
];

