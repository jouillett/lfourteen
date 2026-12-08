import { NextResponse } from 'next/server';
import { runVirtualAccountCheck } from '@/lib/virtualAccounts';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await runVirtualAccountCheck();
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[cron/check-virtual-accounts] Fatal error:', error?.message);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
