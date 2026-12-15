import { NextResponse } from 'next/server';
import pool from '../../../lib/db';

export const dynamic = 'force-dynamic';

function decodeRows(rows: any[]): any[] {
  return rows.map((item: any) => {
    const pItem = { ...item };
    for (const key in pItem) {
      if (Buffer.isBuffer(pItem[key])) {
        pItem[key] = pItem[key].toString('utf8');
      } else if (pItem[key] && pItem[key].type === 'Buffer') {
        pItem[key] = Buffer.from(pItem[key].data).toString('utf8');
      }
    }
    return pItem;
  });
}

export async function GET(req: Request) {
  try {
    const connection = await pool.getConnection();
    try {
      // Sync grade 7 customers with completed orders (status 2) to grade 9
      try {
        await connection.execute(`
          UPDATE customers c
          JOIN orders o ON o.customer_id = c.id
          SET c.grade = 9
          WHERE c.grade = 7 AND o.status = 2
        `);
      } catch (syncErr) {
        console.error('Failed to sync grade 7 to 9 in /api/manage:', syncErr);
      }

      const [accuseRows]: any = await connection.query('SELECT * FROM accuse ORDER BY created_at DESC');
      const processedAccuse = decodeRows(accuseRows);

      const [orderRows]: any = await connection.query('SELECT * FROM orders WHERE status IN (99, 0, 4, 5, 7) ORDER BY created_at DESC');
      const processedOrders = decodeRows(orderRows);

      const [qnaRows]: any = await connection.query('SELECT *, "qna" as source_table FROM qna WHERE is_answer=0');
      const [myQnaRows]: any = await connection.query('SELECT *, "my_qna" as source_table FROM my_qna WHERE is_answer=0');
      const allQna = [...qnaRows, ...myQnaRows].sort((a, b) => new Date(b.written_at).getTime() - new Date(a.written_at).getTime());
      const processedQna = decodeRows(allQna);

      const [customerRows]: any = await connection.query(`
        SELECT c.id, c.name, c.grade, c.mobile, c.created_at,
               COALESCE(SUM(o.total_price), 0) AS total_spent,
               COUNT(o.id) AS order_count
        FROM customers c
        LEFT JOIN orders o ON c.id = o.customer_id AND o.status NOT IN (3, 8)
        GROUP BY c.id, c.name, c.grade, c.mobile, c.created_at
        ORDER BY c.created_at DESC
      `);
      const processedCustomers = decodeRows(customerRows);

      const [channelOrderRows]: any = await connection.query(`
        SELECT o.id, o.order_number, o.order_name, o.customer_id, o.total_price, o.used_point, o.status, o.source,
               DATE_FORMAT(o.created_at, '%Y-%m-%d %H:%i:%s') as created_at_str
        FROM orders o
        WHERE o.source IS NOT NULL AND o.source != ''
        ORDER BY o.created_at DESC
      `);
      const processedChannelOrders = decodeRows(channelOrderRows);

      return NextResponse.json({
        success: true,
        accuses: processedAccuse,
        orders: processedOrders,
        qnas: processedQna,
        customers: processedCustomers,
        channelOrders: processedChannelOrders,
      });
    } finally {
      connection.release();
    }
  } catch (error: any) {
    console.error('Database error in GET /api/manage:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
