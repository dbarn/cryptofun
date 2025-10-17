export function formatCurrency(value: number, currency: string = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch (error) {
    return `$${value.toFixed(0)}`;
  }
}

export function formatPercentage(value: number, fractionDigits = 2) {
  return `${value > 0 ? '+' : ''}${value.toFixed(fractionDigits)}%`;
}

export function formatDateTime(value: string | number | Date) {
  try {
    const date = value instanceof Date ? value : new Date(value);
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch (error) {
    return String(value);
  }
}
