export type FirstPurchaseReason =
  | 'first_purchase'
  | 'vip_thank_you'
  | 'excluded_grade'
  | 'already_ordered'
  | 'quit_history'
  | 'not_logged_in';

export type RewardEligibilityType = 'first_purchase' | 'vip_thank_you' | 'regular';

export interface EligibilityResult {
  eligible: boolean;
  isFirstPurchase: boolean;
  isVipEligible: boolean;
  rewardType: RewardEligibilityType;
  purchaseCount: number;
  lastVipReward: boolean;
  reason: FirstPurchaseReason;
  grade: string;
}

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
): Promise<EligibilityResult> {
  if (!customerId) {
    return {
      eligible: false,
      isFirstPurchase: false,
      isVipEligible: false,
      rewardType: 'regular',
      purchaseCount: 0,
      lastVipReward: false,
      reason: 'not_logged_in',
      grade: '',
    };
  }

  const [custRows]: any = await db.execute(
    'SELECT grade, mobile, purchase_count, last_vip_reward FROM customers WHERE id = ? LIMIT 1',
    [customerId]
  );

  if (!custRows || custRows.length === 0) {
    return {
      eligible: false,
      isFirstPurchase: false,
      isVipEligible: false,
      rewardType: 'regular',
      purchaseCount: 0,
      lastVipReward: false,
      reason: 'not_logged_in',
      grade: '',
    };
  }

  const grade = decodeDbValue(custRows[0].grade).trim();
  const mobile = decodeDbValue(custRows[0].mobile).trim();
  const purchaseCount = Number(custRows[0].purchase_count) || 0;
  const lastVipReward = Number(custRows[0].last_vip_reward) === 1;

  if (grade === '7' || grade === '8') {
    return {
      eligible: false,
      isFirstPurchase: false,
      isVipEligible: false,
      rewardType: 'regular',
      purchaseCount,
      lastVipReward,
      reason: 'excluded_grade',
      grade,
    };
  }

  if (purchaseCount > 0 && purchaseCount % 10 === 0 && !lastVipReward) {
    return {
      eligible: true,
      isFirstPurchase: false,
      isVipEligible: true,
      rewardType: 'vip_thank_you',
      purchaseCount,
      lastVipReward,
      reason: 'vip_thank_you',
      grade,
    };
  }

  const statuses = options.includePendingVirtualAccount ? '(0, 1, 2, 99)' : '(0, 1, 2)';
  const [orderRows]: any = await db.execute(
    `SELECT COUNT(*) AS cnt FROM orders WHERE customer_id = ? AND status IN ${statuses}`,
    [customerId]
  );
  const orderCount = Number(orderRows?.[0]?.cnt || 0);
  if (orderCount > 0) {
    return {
      eligible: false,
      isFirstPurchase: false,
      isVipEligible: false,
      rewardType: 'regular',
      purchaseCount,
      lastVipReward,
      reason: 'already_ordered',
      grade,
    };
  }

  const quitStatus = await getQuitBlockStatus(db, mobile);
  if (quitStatus.blockedForFirstPurchase) {
    return {
      eligible: false,
      isFirstPurchase: false,
      isVipEligible: false,
      rewardType: 'regular',
      purchaseCount,
      lastVipReward,
      reason: 'quit_history',
      grade,
    };
  }

  return {
    eligible: true,
    isFirstPurchase: true,
    isVipEligible: false,
    rewardType: 'first_purchase',
    purchaseCount,
    lastVipReward,
    reason: 'first_purchase',
    grade,
  };
}

/**
 * Increment customer's completed purchase_count on delivery completion (status -> 2).
 * When purchase_count reaches a multiple of 10 (10, 20, 30...), resets last_vip_reward to 0
 * so the customer becomes eligible for the '우수고객감사' reward on next login/order.
 * Also transitions grade 7 (special band) customers to grade 9.
 */
export async function recordDeliveryCompletedForCustomer(
  db: any,
  customerId: number | string | null
): Promise<{ customerGrade: string; nextPurchaseCount: number; unlockedVip: boolean }> {
  if (!customerId) {
    return { customerGrade: '', nextPurchaseCount: 0, unlockedVip: false };
  }

  const [custRows]: any = await db.execute(
    'SELECT grade, purchase_count, last_vip_reward FROM customers WHERE id = ? LIMIT 1',
    [customerId]
  );
  if (!custRows || custRows.length === 0) {
    return { customerGrade: '', nextPurchaseCount: 0, unlockedVip: false };
  }

  const customerGrade = decodeDbValue(custRows[0].grade).trim();
  const nextPurchaseCount = (Number(custRows[0].purchase_count) || 0) + 1;
  const unlockedVip = customerGrade !== '7' && customerGrade !== '8' && nextPurchaseCount > 0 && nextPurchaseCount % 10 === 0;
  const nextLastVipReward = unlockedVip ? 0 : Number(custRows[0].last_vip_reward) === 1 ? 1 : 0;
  const nextGrade = customerGrade === '7' ? '9' : customerGrade;

  await db.execute(
    'UPDATE customers SET grade = ?, purchase_count = ?, last_vip_reward = ? WHERE id = ?',
    [nextGrade, nextPurchaseCount, nextLastVipReward, customerId]
  );

  return { customerGrade, nextPurchaseCount, unlockedVip };
}

/**
 * Reverts customer's purchase_count (if previously delivered) and unlocks last_vip_reward
 * (if an unused VIP-reward order was cancelled before delivery).
 */
export async function revertOrderPurchaseAndVipOnCancel(
  db: any,
  params: {
    customerId: number | string | null;
    oldStatus: number;
    isVipReward?: number | boolean | null;
  }
): Promise<void> {
  const { customerId, oldStatus, isVipReward } = params;
  if (!customerId) return;

  const wasDelivered = oldStatus >= 2 && oldStatus !== 99 && oldStatus !== 3 && oldStatus !== 8;
  if (wasDelivered) {
    await db.execute(
      'UPDATE customers SET purchase_count = GREATEST(0, purchase_count - 1) WHERE id = ?',
      [customerId]
    );
  }

  if (Number(isVipReward) === 1 && (oldStatus < 2 || oldStatus === 99)) {
    await db.execute('UPDATE customers SET last_vip_reward = 0 WHERE id = ?', [customerId]);
  }
}
