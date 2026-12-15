import pool, { RowDataPacket } from './db';

export interface TopReviewItem {
  customer_name: string;
  rating: number;
  content: string;
  created_at: string;
}

export interface HomePageData {
  reviewCount: number;
  averageRating: number;
  qnaCount: number;
  topReviews: TopReviewItem[];
}

export async function getHomePageData(): Promise<HomePageData> {
  let reviewCount = 0;
  let averageRating = 5.0;
  let qnaCount = 0;
  let topReviews: TopReviewItem[] = [];

  try {
    const [reviewRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count, AVG(rating) as avgRating FROM review');
    const [qnaRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM qna');
    reviewCount = reviewRows[0].count;
    qnaCount = qnaRows[0].count;
    if (reviewCount > 0 && reviewRows[0].avgRating !== null) {
      averageRating = Number(Number(reviewRows[0].avgRating).toFixed(1));
    }

    const [topReviewsData] = await pool.query<RowDataPacket[]>(
      'SELECT customer_name, rating, content, created_at FROM review ORDER BY focus LIMIT 2'
    );
    topReviews = topReviewsData.map((r) => {
      let dateStr = '';
      if (r.created_at) {
        const d = new Date(r.created_at);
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yy = String(d.getFullYear()).slice(2);
        dateStr = `${yy}.${mm}.${dd}`;
      }

      const custName = Buffer.isBuffer(r.customer_name) ? r.customer_name.toString('utf8') : (r.customer_name || 'User');
      const contentStr = Buffer.isBuffer(r.content) ? r.content.toString('utf8') : (r.content || '');

      return {
        customer_name: custName,
        rating: r.rating,
        content: contentStr,
        created_at: dateStr,
      };
    });
  } catch (error) {
    console.error('Failed to fetch counts from database', error);
  }

  return { reviewCount, averageRating, qnaCount, topReviews };
}
