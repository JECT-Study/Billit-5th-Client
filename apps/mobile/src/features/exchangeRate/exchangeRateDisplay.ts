import { toDateString } from '@/shared/ui/DatePicker';

export function formatRegisteredDate(createdAt: string) {
  return `${toDateString(new Date(createdAt)).replaceAll('-', '.')} 등록`;
}

export function formatRateAmount(rate: string) {
  const [integer, fraction] = rate.split('.');
  const groupedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction === '00' ? groupedInteger : `${groupedInteger}.${fraction}`;
}
