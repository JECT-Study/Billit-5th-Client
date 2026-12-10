export function formatExchangeDate(exchangeDate: string) {
  return `${exchangeDate.replaceAll('-', '.')} 환전`;
}

export function formatRateAmount(rate: string) {
  const [integer, fraction] = rate.split('.');
  const groupedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction === '00' ? groupedInteger : `${groupedInteger}.${fraction}`;
}
