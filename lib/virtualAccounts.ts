import pool from './db';
import { revertOrderPurchaseAndVipOnCancel } from './firstPurchaseServer';

export interface VirtualAccountCheckResult {
  success: true;
  total: number;
  confirmed: number;
  expired: number;
  errors: number;
}

export async function runVirtualAccountCheck(): Promise<VirtualAccountCheckResult> {
  console.log('[check-virtual-accounts] Starting virtual account verification...');

  const secretKey = process.env.TOSS_API_SECRET_KEY || process.env.TOSS_SECRET_KEY || '';
  const authTossHeader = 'Basic ' + Buffer.from(secretKey + ':').toString('base64');

  const connection = await pool.getConnection();
  try {
    // Status 99인 주문 모두 조회
    const [pendingOrders]: any = await connection.execute(
      `SELECT o.id, o.order_number, o.payment_key, o.payment_method, o.customer_id, o.used_point, o.is_vip_reward, o.created_at, c.grade 
       FROM orders o LEFT JOIN customers c ON o.customer_id = c.id WHERE o.status = 99 ORDER BY o.created_at ASC`
    );

    console.log('[check-virtual-accounts] Found pending orders:', pendingOrders.length);

    let confirmedCount = 0;
    let expiredCount = 0;
    let errorCount = 0;

    for (const order of pendingOrders) {
      if (!order.payment_key) {
        console.warn('[check-virtual-accounts] No payment_key for order:', order.id);
        continue;
      }

      try {
        const tossRes = await fetch(`https://api.tosspayments.com/v1/payments/${order.payment_key}`, {
          method: 'GET',
          headers: { 'Authorization': authTossHeader },
        });

        if (!tossRes.ok) {
          console.error('[check-virtual-accounts] Toss API error for order:', order.id, tossRes.status);
          errorCount++;
          continue;
        }

        const payment = await tossRes.json();
        console.log(`[check-virtual-accounts] Order ${order.id}: Toss status = ${payment.status}`);

        if (payment.status === 'DONE') {
          // 입금 확인 → 결제완료(0)로 변경
          await connection.execute(
            'UPDATE orders SET status = 0 WHERE id = ?',
            [order.id]
          );

          confirmedCount++;
          console.log(`[check-virtual-accounts] Order ${order.id}: 99 → 0 (결제완료)`);
        } else if (payment.status === 'EXPIRED' || payment.status === 'CANCELED') {
          // 만료/취소 → 취소(3)로 변경, 포인트 환불
          await connection.execute(
            'UPDATE orders SET status = 3 WHERE id = ?',
            [order.id]
          );
          await revertOrderPurchaseAndVipOnCancel(connection, {
            customerId: order.customer_id,
            oldStatus: 99,
            isVipReward: order.is_vip_reward,
          });
          expiredCount++;
          console.log(`[check-virtual-accounts] Order ${order.id}: 99 → 3 (취소/만료). Toss status: ${payment.status}`);

          // 사용 포인트 환불 처리
          const rawGrade = order.grade;
          const gradeStr = Buffer.isBuffer(rawGrade)
            ? rawGrade.toString('utf8')
            : rawGrade && rawGrade.type === 'Buffer'
              ? Buffer.from(rawGrade.data).toString('utf8')
              : String(rawGrade ?? '');

          if (gradeStr !== '8') {
            if (order.used_point > 0 && order.customer_id) {
              await connection.execute(
                `INSERT INTO points (customer_id, order_id, point_amount, created_at, expired_at)
                 VALUES (?, ?, ?, NOW(), DATE_ADD(CURDATE(), INTERVAL 1 MONTH))`,
                [order.customer_id, order.id, order.used_point]
              );
              await connection.execute(
                'UPDATE customers SET point = point + ? WHERE id = ?',
                [order.used_point, order.customer_id]
              );
              console.log(`[check-virtual-accounts] Refunded ${order.used_point} points to customer ${order.customer_id}`);
            }
          }
        } else {
          // WAITING_FOR_DEPOSIT 등 아직 입금 대기 중
          console.log(`[check-virtual-accounts] Order ${order.id}: Still pending. Toss status: ${payment.status}`);
        }
      } catch (innerError: any) {
        console.error(`[check-virtual-accounts] Error processing order ${order.id}:`, innerError?.message);
        errorCount++;
      }
    }

    console.log(`[check-virtual-accounts] Done. confirmed=${confirmedCount}, expired=${expiredCount}, errors=${errorCount}`);

    return {
      success: true,
      total: pendingOrders.length,
      confirmed: confirmedCount,
      expired: expiredCount,
      errors: errorCount,
    };
  } finally {
    connection.release();
  }
}
