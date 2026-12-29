export const decimalsOf = (value: number) => String(value).split(".")[1]?.length ?? 0;

export const formatNumber = (value: number, decimals: number) =>
  value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
