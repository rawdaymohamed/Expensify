const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const parseSpendingRange = ({ startDate, endDate }) => {
  for (const date of [startDate, endDate]) {
    if (date === undefined) continue;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error("Dates must use YYYY-MM-DD.");
    }
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new Error("Enter a valid date.");
    }
  }
  if (startDate && endDate && startDate > endDate) {
    throw new Error("Start date must be on or before end date.");
  }
  return { startDate, endDate };
};

export const fillDailySpending = (days, range) => {
  const startDate = range.startDate || days[0]?.date || range.endDate || null;
  const endDate = range.endDate || days.at(-1)?.date || range.startDate || null;
  const amounts = new Map(days.map(({ date, totalAmount }) => [date, totalAmount]));
  const dailySpending = [];

  if (startDate && endDate) {
    const end = new Date(`${endDate}T00:00:00.000Z`).getTime();
    for (let time = new Date(`${startDate}T00:00:00.000Z`).getTime(); time <= end; time += DAY_IN_MS) {
      const date = new Date(time).toISOString().slice(0, 10);
      dailySpending.push({ date, totalAmount: amounts.get(date) || 0 });
    }
  }

  const totalExpense = Math.round(dailySpending.reduce((sum, day) => sum + day.totalAmount, 0) * 100) / 100;
  return { dailySpending, totalExpense, startDate, endDate };
};
