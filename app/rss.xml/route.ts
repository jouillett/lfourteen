import pool from '@/lib/db';

export const dynamic = 'force-dynamic';

const SITE_URL = 'https://lfourteen.life';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function decodeText(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (Buffer.isBuffer(val)) return val.toString('utf8');
  if (typeof val === 'object' && (val as any).type === 'Buffer' && Array.isArray((val as any).data)) {
    return Buffer.from((val as any).data).toString('utf8');
  }
  return String(val);
}

export async function GET() {
  const now = new Date();
  const buildDate = now.toUTCString();

  let reviewSnippetHtml = '';
  let latestReviewDate = now;

  try {
    const [reviews]: any = await pool.query(
      'SELECT content, rating, created_at FROM review ORDER BY created_at DESC LIMIT 5'
    );
    if (Array.isArray(reviews) && reviews.length > 0) {
      if (reviews[0].created_at) {
        const d = new Date(reviews[0].created_at);
        if (!Number.isNaN(d.getTime())) latestReviewDate = d;
      }
      const listItems = reviews
        .map((r: any) => {
          const rating = Number(r.rating) || 5;
          const content = escapeXml(decodeText(r.content).trim());
          return `<li>[${rating}점] ${content}</li>`;
        })
        .join('');
      reviewSnippetHtml = `<h3>최근 실제 구매 고객 후기</h3><ul>${listItems}</ul>`;
    }
  } catch {
    // Fallback cleanly to static content if DB is unavailable
  }

  const items = [
    {
      title: '엘포틴 코디 (L14 Cordy) - 특허 엘포틴 유산균 × 발효동충하초 추출물',
      link: `${SITE_URL}/`,
      guid: `${SITE_URL}/#product-l14-cordy`,
      pubDate: buildDate,
      description: `
        <p><img src="${SITE_URL}/images/l14coordy.png" alt="엘포틴 코디" /></p>
        <p><strong>특허 종균 엘포틴 유산균(L14)</strong>과 <strong>발효동충하초 추출물</strong>을 한 포(15ml) 액상 스틱에 균형 있게 담은 프리미엄 듀얼 포뮬러 <strong>엘포틴 코디</strong> 공식 쇼핑몰(더기쁜하루)입니다.</p>
        <ul>
          <li>규격: 15ml × 15포 (액상 스틱 / 일반식품 액상차)</li>
          <li>신규 가입 혜택: 가입 즉시 바로 사용하는 웰컴 3,000P 지급</li>
          <li>첫 구매 혜택: 옵션별 최대 30,000P 추가 적립 (1개 5,000P / 2개 10,000P / 6개 20,000P / 12개 30,000P)</li>
          <li>배송 안내: 전 옵션 무료배송 (롯데택배)</li>
        </ul>
      `,
    },
    {
      title: '엘포틴 코디 실구매 고객 리뷰',
      link: `${SITE_URL}/review`,
      guid: `${SITE_URL}/review`,
      pubDate: latestReviewDate.toUTCString(),
      description: `
        <p><img src="${SITE_URL}/videos/L14Intro_thumb.jpg" alt="엘포틴 코디 고객 리뷰" /></p>
        <p>더기쁜하루 공식몰(lfourteen.life)에서 엘포틴 코디를 직접 구매하고 경험하신 고객님들의 솔직한 후기를 확인하실 수 있습니다.</p>
        ${reviewSnippetHtml}
      `,
    },
    {
      title: '엘포틴 코디 정기구독 - 매회 최대 30,000P 상시 할인',
      link: `${SITE_URL}/billing`,
      guid: `${SITE_URL}/billing`,
      pubDate: buildDate,
      description: `
        <p><img src="${SITE_URL}/videos/L14Cordy2_thumb.jpg" alt="엘포틴 코디 정기구독" /></p>
        <p>정기구독 신청 시 매 회차마다 5,000P ~ 30,000P가 적립되어 다음 정기 결제 금액에서 자동 할인됩니다. 원하는 주기(주/개월 단위)로 간편하게 관리하실 수 있습니다.</p>
      `,
    },
    {
      title: '엘포틴 코디 자주 묻는 질문 & 상품 Q&A',
      link: `${SITE_URL}/qna`,
      guid: `${SITE_URL}/qna`,
      pubDate: buildDate,
      description: `
        <p><img src="${SITE_URL}/videos/cordyceps_thumb.jpg" alt="엘포틴 코디 상품 Q&A" /></p>
        <p>엘포틴 코디 섭취 방법, 보관 방법, 특허 유산균(L14) 및 발효동충하초 원료, 배송·교환 관련 궁금한 점을 확인하고 1:1 문의를 남기실 수 있습니다.</p>
      `,
    },
  ];

  const itemsXml = items
    .map(
      (item) => `    <item>
      <title><![CDATA[${item.title}]]></title>
      <link>${item.link}</link>
      <guid isPermaLink="false">${item.guid}</guid>
      <pubDate>${item.pubDate}</pubDate>
      <description><![CDATA[${item.description.trim()}]]></description>
    </item>`
    )
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title><![CDATA[더기쁜하루 엘포틴 코디 (L14 Cordy) 공식몰]]></title>
    <link>${SITE_URL}/</link>
    <description><![CDATA[특허 종균 엘포틴 유산균과 발효동충하초 추출물을 균형 있게 담은 프리미엄 듀얼 포뮬러 엘포틴 코디 공식 온라인몰입니다.]]></description>
    <language>ko</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new Response(rssXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
