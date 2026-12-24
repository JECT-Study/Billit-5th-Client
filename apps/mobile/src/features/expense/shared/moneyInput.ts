// 입력 중인 소수점과 0을 보존하고 정수부에만 구분자를 넣는다.
export function formatMoneyInput(value: string): string {
  const index = value.indexOf('.');
  const integer = index === -1 ? value : value.slice(0, index);
  const fraction = index === -1 ? '' : value.slice(index);
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + fraction;
}

export function unformatMoneyInput(value: string): string {
  return value.replace(/,/g, '');
}

// 소수점까지만 입력한 상태는 아직 입력 중으로 보고 형식 오류를 미룬다.
export function isDecimalPointPending(value: string): boolean {
  return value.endsWith('.');
}
