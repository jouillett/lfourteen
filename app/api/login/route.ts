import { NextResponse } from 'next/server';
import pool from '../../../lib/db';

export async function POST(req: Request) {
  try {
    const { mobile, password } = await req.json();

    if (!mobile || !password) {
      return NextResponse.json({ success: false, message: 'Missing mobile or password' }, { status: 400 });
    }

    const connection = await pool.getConnection();
    try {
      const [userRows]: any = await connection.execute(
        'SELECT id, password, name, point, grade, purchase_count, last_vip_reward FROM customers WHERE mobile = ?',
        [mobile]
      );

      if (userRows.length === 0) {
        return NextResponse.json({ success: false, reason: 'not_found', message: '가입되지 않은 전화번호입니다.' });
      }

      const { Blowfish } = require('javascript-blowfish');
      const bf = new Blowfish('yrhan');
      
      const storedPassword = userRows[0].password.toString();
      let decryptedStoredPassword = '';
      try {
        decryptedStoredPassword = bf.trimZeros(bf.decrypt(bf.base64Decode(storedPassword)));
      } catch (e) {
        // Fallback for raw text passwords
        decryptedStoredPassword = storedPassword;
      }

      if (decryptedStoredPassword !== password) {
        return NextResponse.json({ success: false, reason: 'incorrect_password', message: '비밀번호가 일치하지 않습니다.' });
      }

      await connection.execute(
        'UPDATE customers SET login = NOW() WHERE mobile = ?',
        [mobile]
      );

      const userId = userRows[0].id;
      const userName = userRows[0].name;
      const grade = userRows[0].grade || null;
      const gradeStr = grade !== null ? String(grade).trim() : '';
      const purchaseCount = Number(userRows[0].purchase_count) || 0;
      const lastVipReward = Number(userRows[0].last_vip_reward) === 1;
      const vipEligible =
        gradeStr !== '7' &&
        gradeStr !== '8' &&
        purchaseCount > 0 &&
        purchaseCount % 10 === 0 &&
        !lastVipReward;

      // Clean up expired points and sync total for this user
      await connection.execute('DELETE FROM points WHERE customer_id = ? AND expired_at < NOW()', [userId]);
      const [pointSumRow]: any = await connection.execute(
        'SELECT IFNULL(SUM(point_amount), 0) as total FROM points WHERE customer_id = ?',
        [userId]
      );
      const syncedPoint = Number(pointSumRow[0].total) || 0;
      if (Number(userRows[0].point) !== syncedPoint) {
        await connection.execute('UPDATE customers SET point = ? WHERE id = ?', [syncedPoint, userId]);
      }

      return NextResponse.json({
        success: true,
        message: 'Login successful',
        userId,
        name: userName,
        point: syncedPoint,
        grade,
        purchaseCount,
        lastVipReward,
        vipEligible,
      });
    } finally {
      connection.release();
    }
  } catch (error: any) {
    console.error('Database error in /api/login:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
