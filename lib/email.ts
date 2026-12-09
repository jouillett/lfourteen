import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export interface SubscriptionSuccessData {
  paymentDate: string;
  amount: number;
  nextPaymentDate: string;
  productName?: string;
  quantity?: number;
}

export async function sendSubscriptionSuccessEmail(toEmail: string, data: SubscriptionSuccessData) {
  const fromEmail = `"더기쁜하루" <beluga.in.the.forest@gmail.com>`;
  
  const formattedAmount = new Intl.NumberFormat('ko-KR').format(data.amount);
  const productNameStr = data.quantity && data.quantity > 1 ? `${data.productName}  ${data.quantity}개` : data.productName || '엘포틴 코디 15ml X 15포';

  const htmlContent = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8"/>
  <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
  <title>더기쁜하루 정기 결제 완료</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans KR',sans-serif;color:#333333;">
  <div style="max-width:480px;margin:0 auto;background-color:#ffffff;border:1px solid #e5e5e5;">

    <!-- Main Content Area -->
    <div style="padding:40px 24px 48px 24px;">

      <!-- Logo -->
      <div style="margin-bottom:24px;">
        <a href="https://lfourteen.life" style="text-decoration:none;">
          <h1 style="margin:0;font-size:36px;font-weight:700;font-style:italic;font-family:Georgia,serif;color:#941F32;">더기쁜하루</h1>
        </a>
      </div>

      <!-- Header Text -->
      <div style="margin-bottom:32px;">
        <h2 style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#941F32;line-height:1.4;">엘포틴 코디 정기결제가 시작됩니다.</h2>
        <p style="margin:0;font-size:15px;color:#666666;">결제 정보를 확인해주세요.</p>
      </div>

      <!-- Product Image -->
      <div style="margin-bottom:32px;text-align:center;">
        <a href="https://lfourteen.life/mypage/order" style="text-decoration:none;">
          <img src="https://capofcom.mycafe24.com/l14_coordy/images/l14bill.jpg" alt="엘포틴 코디 제품" width="300" style="max-width:100%;height:auto;display:inline-block;border-radius:8px;" />
        </a>
      </div>

      <!-- Payment Info Section -->
      <div style="margin-bottom:40px;">
        <h3 style="margin:0 0 16px 0;font-size:15px;font-weight:700;color:#333333;">결제 정보</h3>
        <!-- Data Table -->
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-top:2px solid #333333;">
          <tr>
            <td width="34%" style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">결제상품</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${productNameStr}</td>
          </tr>
          <tr>
            <td width="34%" style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">결제일</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${data.paymentDate}</td>
          </tr>
          <tr>
            <td style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">결제금액</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${formattedAmount}원</td>
          </tr>
          <tr>
            <td style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">다음 결제 예정일</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${data.nextPaymentDate}</td>
          </tr>
        </table>
      </div>

      <!-- CTA Button -->
      <div style="text-align:center;">
        <a href="https://lfourteen.life/mypage/billing" style="display:inline-block;background-color:#941F32;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:16px 32px;border-radius:6px;min-width:260px;text-align:center;">더기쁜하루 정기결제 정보 확인하기</a>
      </div>

    </div>
    <!-- End Main Content Area -->

    <!-- Notice Area -->
    <div style="background-color:#f5f5f5;padding:24px;border-top:1px solid #e5e5e5;">
      <p style="margin:0 0 8px 0;font-size:12px;color:#666666;line-height:1.6;">본 메일은 발신 전용으로 회신되지 않습니다. 문의사항은 <a href="https://lfourteen.life/inquiry"><strong>문의 게시판</strong></a>을 이용해주세요.</p>
      <p style="margin:0;font-size:12px;color:#666666;line-height:1.6;">주문 관련 정보, 주요 공지사항등은 수신 동의 여부에 관계없이 발송됩니다.</p>
    </div>

    <!-- Footer -->
    <div style="padding:32px 24px;display:flex;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td width="140" style="vertical-align:middle;padding-right:16px;white-space:nowrap;">
            <a href="https://lfourteen.life" style="text-decoration:none;">
              <span style="font-size:22px;font-weight:700;font-style:italic;font-family:Georgia,serif;color:#941F32;">L14 Cordy</span>
            </a>
          </td>
          <td style="vertical-align:middle;">
            <p style="margin:0 0 4px 0;font-size:11px;color:#888888;line-height:1.6;">대표 한영란 | 사업자등록번호: 227-50-01180</p>
            <p style="margin:0 0 4px 0;font-size:11px;color:#888888;line-height:1.6;">문의전화: 010-2115-2249</p>
            <p style="margin:16px 0 0 0;font-size:10px;color:#aaaaaa;">© 2026 L14 Cordy. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </div>
    <!-- End Footer -->

  </div>
</body>
</html>
  `;

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      subject: '[더기쁜하루] 엘포틴 코디 정기결제가 신청되었습니다.',
      html: htmlContent,
    });
    console.log('Subscription success email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending subscription success email:', error);
  }
}

export async function sendShippingEmail(toEmail: string, data: any) {
  const fromEmail = `"더기쁜하루" <beluga.in.the.forest@gmail.com>`;
  const templatePath = path.join(process.cwd(), 'design', 'mail2.html');
  let htmlContent = await fs.promises.readFile(templatePath, 'utf8');

  // Replace datetime BEFORE date to prevent partial match on $yyyy-mm-dd
  htmlContent = htmlContent.replace(/\$yyyy-mm-dd hh:nn/g, data.now || '');
  htmlContent = htmlContent.replace(/\$yyyy-mm-dd/g, data.createdAt || '');

  htmlContent = htmlContent.replace(/\$customer/g, data.customerName || '');
  htmlContent = htmlContent.replace(/\$orderNo/g, data.orderNumber || '');

  // Replace product image placeholder token
  htmlContent = htmlContent.replace(/\$productImageUrl/g, data.productImage || '');

  htmlContent = htmlContent.replace(/\$prduct name/g, data.productName || '');
  htmlContent = htmlContent.replace(/\$price/g, data.price || '');
  htmlContent = htmlContent.replace(/\$shipment_company/g, data.shipmentCompany || '');
  htmlContent = htmlContent.replace(/\$shipment_number/g, data.shipmentNumber || '');
  htmlContent = htmlContent.replace(/\$receiver_name/g, data.receiverName || '');
  htmlContent = htmlContent.replace(/\$receiver_phone/g, data.receiverPhone || '');
  htmlContent = htmlContent.replace(/\$receive_address/g, data.receiveAddress || '');

  // Link to dedicated non-auth tracking page to open modal automatically
  const shipmentString = `${data.shipmentCompany}|${data.shipmentNumber}`;
  const trackingUrl = `https://lfourteen.life/tracking?shipment=${encodeURIComponent(shipmentString)}`;
  htmlContent = htmlContent.replace(/\$trackingUrl/g, trackingUrl);

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      subject: '[더기쁜하루] 주문하신 상품의 발송준비가 완료되었습니다.',
      html: htmlContent,
    });
    console.log('Shipping email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending shipping email:', error);
    throw error;
  }
}

export async function sendReturnEmail(toEmail: string, data: any) {
  const fromEmail = `"더기쁜하루" <beluga.in.the.forest@gmail.com>`;
  const templatePath = path.join(process.cwd(), 'design', 'mail3.html');
  let htmlContent = await fs.promises.readFile(templatePath, 'utf8');

  htmlContent = htmlContent.replace(/\$customer/g, data.customerName || '');
  htmlContent = htmlContent.replace(/\$orderNo/g, data.orderNumber || '');
  htmlContent = htmlContent.replace(/\$yyyy-mm-dd/g, data.createdAt || '');
  htmlContent = htmlContent.replace(/\$productImageUrl/g, data.productImage || '');
  htmlContent = htmlContent.replace(/\$prduct name/g, data.productName || '');
  htmlContent = htmlContent.replace(/\$price/g, data.price || '');

  const rawPrice = data.price ? Number(data.price.replace(/,/g, '')) : 0;
  const refundAmount = rawPrice > 3300 ? rawPrice - 3300 : 0;
  htmlContent = htmlContent.replace(/\$refundAmount/g, refundAmount.toLocaleString());
  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      subject: '[더기쁜하루] 주문하신 상품의 반품이 완료되었습니다.',
      html: htmlContent,
    });
    console.log('Return email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending return email:', error);
    throw error;
  }
}

export async function sendExchangeEmail(toEmail: string, data: any) {
  const fromEmail = `"더기쁜하루" <beluga.in.the.forest@gmail.com>`;
  const templatePath = path.join(process.cwd(), 'design', 'mail4.html');
  let htmlContent = await fs.promises.readFile(templatePath, 'utf8');

  htmlContent = htmlContent.replace(/\$customer/g, data.customerName || '');
  htmlContent = htmlContent.replace(/\$orderNo/g, data.orderNumber || '');
  htmlContent = htmlContent.replace(/\$yyyy-mm-dd/g, data.createdAt || '');
  htmlContent = htmlContent.replace(/\$productImageUrl/g, data.productImage || '');
  htmlContent = htmlContent.replace(/\$prduct name/g, data.productName || '');
  htmlContent = htmlContent.replace(/\$price/g, data.price || '');

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      subject: '[더기쁜하루] 주문하신 상품의 교환이 완료되었습니다.',
      html: htmlContent,
    });
    console.log('Exchange email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending exchange email:', error);
    throw error;
  }
}

export async function sendSubscriptionCancelEmail(toEmail: string, data: { productName: string, paymentDate: string, amount: number }) {
  const fromEmail = `"더기쁜하루" <beluga.in.the.forest@gmail.com>`;
  
  const formattedAmount = new Intl.NumberFormat('ko-KR').format(data.amount);
  const productNameStr = data.productName || '엘포틴 코디';

  const htmlContent = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8"/>
  <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
  <title>더기쁜하루 정기 결제 취소</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans KR',sans-serif;color:#333333;">
  <div style="max-width:480px;margin:0 auto;background-color:#ffffff;border:1px solid #e5e5e5;">
    <div style="padding:40px 24px 48px 24px;">
      <div style="margin-bottom:24px;">
        <a href="https://lfourteen.life" style="text-decoration:none;">
          <h1 style="margin:0;font-size:36px;font-weight:700;font-style:italic;font-family:Georgia,serif;color:#941F32;">더기쁜하루</h1>
        </a>
      </div>
      <div style="margin-bottom:32px;">
        <h2 style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#941F32;line-height:1.4;">엘포틴 코디 정기결제가 취소되었습니다.</h2>
        <p style="margin:0;font-size:15px;color:#666666;">취소된 결제 정보를 확인해주세요.</p>
      </div>
      <div style="margin-bottom:40px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-top:2px solid #333333;">
          <tr>
            <td width="34%" style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">취소상품</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${productNameStr}</td>
          </tr>
          <tr>
            <td width="34%" style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">결제일</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${data.paymentDate}</td>
          </tr>
          <tr>
            <td style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">결제금액</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${formattedAmount}원</td>
          </tr>
        </table>
      </div>
      <div style="text-align:center;">
        <a href="https://lfourteen.life/mypage/billing" style="display:inline-block;background-color:#941F32;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:16px 32px;border-radius:6px;min-width:260px;text-align:center;">더기쁜하루 정기결제 정보 확인하기</a>
      </div>
    </div>
  </div>
</body>
</html>
`;

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      subject: '[더기쁜하루] 엘포틴 코디 정기결제가 취소되었습니다.',
      html: htmlContent,
    });
    console.log('Subscription cancel email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending subscription cancel email:', error);
  }
}


export interface OrderCancelData {
  orderNumber: string;
  productName: string;
  cancelDate: string;
  amount: number;
  paymentMethod?: string;
  customerName?: string;
}

export async function sendOrderCancelEmail(toEmail: string, data: OrderCancelData) {
  const fromEmail = `"더기쁜하루" <beluga.in.the.forest@gmail.com>`;
  const formattedAmount = new Intl.NumberFormat('ko-KR').format(data.amount);

  const htmlContent = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8"/>
  <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
  <title>더기쁜하루 결제 취소 완료</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans KR',sans-serif;color:#333333;">
  <div style="max-width:480px;margin:0 auto;background-color:#ffffff;border:1px solid #e5e5e5;">
    <div style="padding:40px 24px 48px 24px;">
      <div style="margin-bottom:24px;">
        <a href="https://lfourteen.life" style="text-decoration:none;">
          <h1 style="margin:0;font-size:36px;font-weight:700;font-style:italic;font-family:Georgia,serif;color:#941F32;">더기쁜하루</h1>
        </a>
      </div>
      <div style="margin-bottom:32px;">
        <h2 style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#941F32;line-height:1.4;">주문 결제가 정상적으로 취소되었습니다.</h2>
        <p style="margin:0;font-size:15px;color:#666666;">취소 및 환불 정보를 확인해주세요.</p>
      </div>
      <div style="margin-bottom:40px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-top:2px solid #333333;">
          <tr>
            <td width="34%" style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">주문번호</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${data.orderNumber}</td>
          </tr>
          <tr>
            <td width="34%" style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">취소상품</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${data.productName}</td>
          </tr>
          <tr>
            <td style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">취소일시</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${data.cancelDate}</td>
          </tr>
          <tr>
            <td style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">취소(환불)금액</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#941F32;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${formattedAmount}원</td>
          </tr>
          ${data.paymentMethod ? `
          <tr>
            <td style="padding:12px;background-color:#f5f5f5;font-size:13px;font-weight:500;color:#555555;border-bottom:1px solid #e5e5e5;vertical-align:middle;">결제수단</td>
            <td style="padding:12px;font-size:13px;font-weight:600;color:#111111;border-bottom:1px solid #e5e5e5;vertical-align:middle;">${data.paymentMethod}</td>
          </tr>` : ''}
        </table>
      </div>
      <div style="text-align:center;">
        <a href="https://lfourteen.life/mypage/cancel" style="display:inline-block;background-color:#941F32;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:16px 32px;border-radius:6px;min-width:260px;text-align:center;">취소/반품 내역 확인하기</a>
      </div>
    </div>
    <!-- Notice Area -->
    <div style="background-color:#f5f5f5;padding:24px;border-top:1px solid #e5e5e5;">
      <p style="margin:0 0 8px 0;font-size:12px;color:#666666;line-height:1.6;">본 메일은 발신 전용으로 회신되지 않습니다. 문의사항은 <a href="https://lfourteen.life/inquiry"><strong>문의 게시판</strong></a>을 이용해주세요.</p>
      <p style="margin:0;font-size:12px;color:#666666;line-height:1.6;">카드 결제 취소의 경우 카드사 사정에 따라 영업일 기준 3~5일 내에 한도 복구 또는 환불 처리됩니다.</p>
    </div>
    <!-- Footer -->
    <div style="padding:32px 24px;display:flex;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td width="140" style="vertical-align:middle;padding-right:16px;white-space:nowrap;">
            <a href="https://lfourteen.life" style="text-decoration:none;">
              <span style="font-size:22px;font-weight:700;font-style:italic;font-family:Georgia,serif;color:#941F32;">L14 Cordy</span>
            </a>
          </td>
          <td style="vertical-align:middle;">
            <p style="margin:0 0 4px 0;font-size:11px;color:#888888;line-height:1.6;">대표 한영란 | 사업자등록번호: 227-50-01180</p>
            <p style="margin:0 0 4px 0;font-size:11px;color:#888888;line-height:1.6;">문의전화: 010-2115-2249</p>
            <p style="margin:16px 0 0 0;font-size:10px;color:#aaaaaa;">© 2026 L14 Cordy. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </div>
  </div>
</body>
</html>
`;

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      subject: '[더기쁜하루] 결제가 취소되었습니다.',
      html: htmlContent,
    });
    console.log('Order cancel email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending order cancel email:', error);
  }
}
