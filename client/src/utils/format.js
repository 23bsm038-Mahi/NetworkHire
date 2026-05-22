export const money = (salary) =>
  salary?.min ? `${salary.currency || "USD"} ${salary.min.toLocaleString()} - ${(salary.max || salary.min).toLocaleString()}` : "Salary disclosed on call";
export const timeAgo = (value) =>
  new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    Math.round((new Date(value) - Date.now()) / 86400000),
    "day"
  );
