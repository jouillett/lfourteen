export type FirstPurchaseReason =
  | 'first_purchase'
  | 'excluded_grade'
  | 'already_ordered'
  | 'quit_history'
  | 'not_logged_in';

export interface QuitBlockStatus {
  hasRow: boolean;
  hadOrder: boolean;
  withinOneYear: boolean;
  blockedForSignup: boolean;
  blockedForFirstPurchase: boolean;
}

export function decodeDbValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (Buffer.isBuffer(val)) return val.toString('utf8');
  if (typeof val === 'object' && (val as any).type === 'Buffer' && Array.isArray((val as any).data)) {
    return Buffer.from((val as any).data).toString('utf8');
  }
  return String(val);
}

export async function getQuitBlockStatus(db: any, mobile: string): Promise<QuitBlockStatus> {
  if (!mobile) {
    return {
      hasRow: false,
      hadOrder: false,
      withinOneYear: false,
      blockedForSignup: false,
      blockedForFirstPurchase: false,
    };
  }

  const [quitRows]: any = await db.execute(
    'SELECT created_at, had_order FROM quit WHERE mobile = ? ORDER BY created_at DESC LIMIT 1',
    [mobile]
  );

  if (!quitRows || quitRows.length === 0) {
    return {
      hasRow: false,
      hadOrder: false,
      withinOneYear: false,
      blockedForSignup: false,
      blockedForFirstPurchase: false,
    };
  }

  const row = quitRows[0];
  const quitDate = new Date(row.created_at);
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  const withinOneYear = quitDate > oneYearAgo;
  const hadOrder = Number(row.had_order) === 1;

  return {
    hasRow: true,
    hadOrder,
    withinOneYear,
    blockedForSignup: withinOneYear,
    blockedForFirstPurchase: hadOrder || withinOneYear,
  };
}

export async function checkFirstPurchaseEligibility(
  db: any,
  customerId: number | string | null,
  options: { includePendingVirtualAccount?: boolean } = {}
): Promise<{
  eligible: boolean;
  reason: FirstPurchaseReason;
  grade: string;
}> {
  if (!customerId) {
    return { eligible: false, reason: 'not_logged_in', grade: '' };
  }

  const [custRows]: any = await db.execute(
    'SELECT grade, mobile FROM customers WHERE id = ? LIMIT 1',
    [customerId]
  );

  if (!custRows || custRows.length === 0) {
    return { eligible: false, reason: 'not_logged_in', grade: '' };
  }

  const grade = decodeDbValue(custRows[0].grade).trim();
  const mobile = decodeDbValue(custRows[0].mobile).trim();

  if (grade === '7' || grade === '8') {
    return { eligible: false, reason: 'excluded_grade', grade };
  }

  const statuses = options.includePendingVirtualAccount ? '(0, 1, 2, 99)' : '(0, 1, 2)';
  const [orderRows]: any = await db.execute(
    `SELECT COUNT(*) AS cnt FROM orders WHERE customer_id = ? AND status IN ${statuses}`,
    [customerId]
  );
  const orderCount = Number(orderRows?.[0]?.cnt || 0);
  if (orderCount > 0) {
    return { eligible: false, reason: 'already_ordered', grade };
  }

  const quitStatus = await getQuitBlockStatus(db, mobile);
  if (quitStatus.blockedForFirstPurchase) {
    return { eligible: false, reason: 'quit_history', grade };
  }

  return { eligible: true, reason: 'first_purchase', grade };
}
