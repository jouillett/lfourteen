import { NextResponse } from 'next/server';
import pool from '../../../lib/db';
import { getQuitBlockStatus } from '@/lib/firstPurchaseServer';
import { isSpecialBandString, SPECIAL_BAND_PATH } from '@/lib/specialBand';

export async function POST(req: Request) {
  try {
    const { mobile, password, name, redirect } = await req.json();

    if (!mobile || !password) {
      return NextResponse.json({ success: false, message: 'Missing mobile or password' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const { Blowfish } = require('javascript-blowfish');
      const bf = new Blowfish('yrhan');
      const encryptedPassword = bf.base64Encode(bf.encrypt(password));

      const cookieHeader = req.headers.get('cookie') || '';
      const cookieHasBandwalk =
        cookieHeader.includes('bandwalk_entry=1') ||
        isSpecialBandString(cookieHeader);

      const isBandwalk =
        cookieHasBandwalk ||
        (typeof redirect === 'string' && isSpecialBandString(redirect));

      const initialGrade = isBandwalk ? 7 : 9;

      const customerQuery = `
        INSERT INTO customers (mobile, password, name, grade, point)
        VALUES (?, ?, ?, ?, 0)
      `;
      const [customerResult]: any = await connection.execute(customerQuery, [
        mobile, 
        encryptedPassword, 
        name ? String(name).trim() : '',
        initialGrade
      ]);
      const customerId = customerResult.insertId;

      // 올바른걷기 회원은 웰컴 포인트 지급 대상 제외
      let givePoints = !isBandwalk;
      if (givePoints) {
        // Check if user exists in quit table
        const quitStatus = await getQuitBlockStatus(connection, mobile);
        if (quitStatus.blockedForSignup) {
          givePoints = false;
        }

        if (givePoints) {
          const pointsQuery = `
            INSERT INTO points (customer_id, order_id, point_amount, expired_at)
            VALUES (?, 0, 1000, DATE_ADD(NOW(), INTERVAL 1 MONTH))
          `;
          await connection.execute(pointsQuery, [customerId]);
          await connection.execute('UPDATE customers SET point = 1000 WHERE id = ?', [customerId]);

          // Preserve quit record when user previously placed orders (blocks repeat first-purchase gifts)
          if (quitStatus.hasRow && !quitStatus.hadOrder) {
            await connection.execute('DELETE FROM quit WHERE mobile = ?', [mobile]);
          }
        }
      }

      await connection.commit();
      return NextResponse.json({
        success: true,
        message: 'Customer registered successfully',
        userId: customerId,
        grade: initialGrade,
        redirect: initialGrade === 7 ? SPECIAL_BAND_PATH : (redirect || '/')
      });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error: any) {
    console.error('Database error in /api/register:', error);
    // If it's a duplicate entry error, we can inform the client
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ success: false, message: '이미 가입된 전화번호입니다.' }, { status: 409 });
    }
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
