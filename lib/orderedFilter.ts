const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function buildOrderedDateFilter(reqUrl: string): {
  whereClause: string;
  params: string[];
  startDate: string | null;
  endDate: string | null;
} {
  const { searchParams } = new URL(reqUrl);
  const rawStart = searchParams.get('startDate');
  const rawEnd = searchParams.get('endDate');

  const startDate = rawStart && DATE_REGEX.test(rawStart) ? rawStart : null;
  const endDate = rawEnd && DATE_REGEX.test(rawEnd) ? rawEnd : null;

  const conditions = ['o.status < 2'];
  const params: string[] = [];

  if (startDate) {
    conditions.push('o.created_at >= ?');
    params.push(`${startDate} 00:00:00`);
  }
  if (endDate) {
    conditions.push('o.created_at <= ?');
    params.push(`${endDate} 23:59:59`);
  }

  return {
    whereClause: conditions.join(' AND '),
    params,
    startDate,
    endDate,
  };
}
