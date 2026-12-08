import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { runVirtualAccountCheck } from '@/lib/virtualAccounts';

export const dynamic = 'force-dynamic';

function parseGrade(rawGrade: any): number | null {
  if (rawGrade === null || rawGrade === undefined) return null;
  let str: string;
  if (Buffer.isBuffer(rawGrade)) {
    str = rawGrade.toString('utf8');
  } else if (rawGrade && rawGrade.type === 'Buffer' && Array.isArray(rawGrade.data)) {
    str = Buffer.from(rawGrade.data).toString('utf8');
  } else {
    str = String(rawGrade);
  }
  const trimmed = str.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return isNaN(num) ? null : num;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const customerId = body?.customerId;
    if (!customerId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const connection = await pool.getConnection();
    let isAdmin = false;
    try {
      const [rows]: any = await connection.execute('SELECT grade FROM customers WHERE id = ?', [customerId]);
      if (rows.length > 0) {
        const grade = parseGrade(rows[0].grade);
        isAdmin = grade !== null && grade < 3;
      }
    } finally {
      connection.release();
    }

    if (!isAdmin) {
      return NextResponse.json({ success: false, message: '접근 권한이 없습니다.' }, { status: 403 });
    }

    const result = await runVirtualAccountCheck();
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[manage/check-virtual-accounts] Error:', error?.message);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
