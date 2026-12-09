import crypto from 'crypto';

function makeSignature(method: string, uri: string, timestamp: string, accessKey: string, secretKey: string) {
  const space = " ";
  const newLine = "\n";
  const message = [];

  message.push(method);
  message.push(space);
  message.push(uri);
  message.push(newLine);
  message.push(timestamp);
  message.push(newLine);
  message.push(accessKey);

  const signature = crypto.createHmac('sha256', secretKey)
    .update(message.join(''))
    .digest('base64');

  return signature;
}

export async function sendShipmentAlimtalk(toPhone: string, data: { name: string, delivery: string, invoice: string }) {
  const serviceId = 'ncp:kkobizmsg:kr:375127873584:lfourteen';
  const plusFriendId = '@엘포틴코디';
  const templateCode = 'delivery';

  const accessKey = process.env.SMS_ACCESS_KEY || '';
  const secretKey = process.env.SMS_SECRET_KEY || '';

  if (!accessKey || !secretKey) {
    console.error('Missing SMS_ACCESS_KEY or SMS_SECRET_KEY');
    return;
  }

  const method = 'POST';
  const uri = `/alimtalk/v2/services/${encodeURIComponent(serviceId)}/messages`;
  const url = `https://sens.apigw.ntruss.com${uri}`;
  const timestamp = Date.now().toString();

  const signature = makeSignature(method, uri, timestamp, accessKey, secretKey);

  // Parse phone number (e.g. remove hyphens)
  const phone = toPhone.replace(/[^0-9]/g, '');

  const content = `[ 배송 시작 ]

${data.name.trim()} 고객님, 안녕하세요.
고객님께서 주문하신 상품을 택배사에 전달하기 위한 발송 준비가 완료되었습니다.

택배사명 ${data.delivery.trim()}
송장번호 ${data.invoice.trim()}`;

  const body = {
    plusFriendId,
    templateCode,
    messages: [
      {
        to: phone,
        content: content,
        buttons: [
          {
            type: 'DS',
            name: '배송조회'
          }
        ]
      }
    ]
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'x-ncp-apigw-timestamp': timestamp,
        'x-ncp-iam-access-key': accessKey,
        'x-ncp-apigw-signature-v2': signature,
      },
      body: JSON.stringify(body)
    });

    const result = await response.json();
    console.log('Shipment Alimtalk send result:', result);
    return result;
  } catch (error) {
    console.error('Error sending shipment alimtalk:', error);
  }
}

export async function sendReturnAlimtalk(toPhone: string, data: { name: string, amount: string, charge: string, refund: string }, customTemplateCode: string = 'cancel') {
  const serviceId = 'ncp:kkobizmsg:kr:375127873584:lfourteen';
  const plusFriendId = '@엘포틴코디';
  const templateCode = customTemplateCode;

  const accessKey = process.env.SMS_ACCESS_KEY || '';
  const secretKey = process.env.SMS_SECRET_KEY || '';

  if (!accessKey || !secretKey) {
    console.error('Missing SMS_ACCESS_KEY or SMS_SECRET_KEY');
    return;
  }

  const method = 'POST';
  const uri = `/alimtalk/v2/services/${encodeURIComponent(serviceId)}/messages`;
  const url = `https://sens.apigw.ntruss.com${uri}`;
  const timestamp = Date.now().toString();

  const signature = makeSignature(method, uri, timestamp, accessKey, secretKey);
  const phone = toPhone.replace(/[^0-9]/g, '');

  const content = `[더기쁜하루 반품 완료]

${data.name} 고객님, 안녕하세요.
고객님께서 주문하신 상품의 반품이 완료되었습니다.

환불 금액 ${data.amount}원에서 반품 금액 ${data.charge}원을 차감한 ${data.refund}원이 결제 수단에 따라 영업일 기준 3~5일 내 처리될 예정입니다.`;

  const body = {
    plusFriendId,
    templateCode,
    messages: [
      {
        to: phone,
        content: content,
        buttons: [
          {
            type: 'WL',
            name: '반품확인',
            linkMobile: 'https://lfourteen.life/mypage/cancel',
            linkPc: 'https://lfourteen.life/mypage/cancel'
          }
        ]
      }
    ]
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'x-ncp-apigw-timestamp': timestamp,
        'x-ncp-iam-access-key': accessKey,
        'x-ncp-apigw-signature-v2': signature,
      },
      body: JSON.stringify(body)
    });

    const result = await response.json();
    console.log('Return Alimtalk send result:', result);
    return result;
  } catch (error) {
    console.error('Error sending return alimtalk:', error);
  }
}

export async function sendSubscriptionAlimtalk(toPhone: string, data: { product: string, date: string, amount: string, next: string }) {
  const serviceId = 'ncp:kkobizmsg:kr:375127873584:lfourteen';
  const plusFriendId = '@엘포틴코디';
  const templateCode = 'subscription';

  const accessKey = process.env.SMS_ACCESS_KEY || '';
  const secretKey = process.env.SMS_SECRET_KEY || '';

  if (!accessKey || !secretKey) {
    console.error('Missing SMS_ACCESS_KEY or SMS_SECRET_KEY');
    return;
  }

  const method = 'POST';
  const uri = `/alimtalk/v2/services/${encodeURIComponent(serviceId)}/messages`;
  const url = `https://sens.apigw.ntruss.com${uri}`;
  const timestamp = Date.now().toString();

  const signature = makeSignature(method, uri, timestamp, accessKey, secretKey);
  const phone = toPhone.replace(/[^0-9]/g, '');

  const content = `[ 정기 결제 ]

엘포틴 코디 정기결제가 신청되었습니다.

결제상품: ${data.product}
결제일: ${data.date}
결제금액: ${data.amount}
다음 결제 예정일: ${data.next}`;

  const body = {
    plusFriendId,
    templateCode,
    messages: [
      {
        to: phone,
        content: content,
        buttons: [
          {
            type: 'WL',
            name: '정기결제정보',
            linkMobile: 'https://lfourteen.life/mypage/billing',
            linkPc: 'https://lfourteen.life/mypage/billing'
          }
        ]
      }
    ]
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'x-ncp-apigw-timestamp': timestamp,
        'x-ncp-iam-access-key': accessKey,
        'x-ncp-apigw-signature-v2': signature,
      },
      body: JSON.stringify(body)
    });

    const result = await response.json();
    console.log('Subscription Alimtalk send result:', result);
    return result;
  } catch (error) {
    console.error('Error sending subscription alimtalk:', error);
  }
}

export async function sendSubscriptionCancelAlimtalk(toPhone: string, data: { product: string, date: string, amount: string }) {
  const serviceId = 'ncp:kkobizmsg:kr:375127873584:lfourteen';
  const plusFriendId = '@엘포틴코디';
  const templateCode = 'stop';

  const accessKey = process.env.SMS_ACCESS_KEY || '';
  const secretKey = process.env.SMS_SECRET_KEY || '';

  if (!accessKey || !secretKey) {
    console.error('Missing SMS_ACCESS_KEY or SMS_SECRET_KEY');
    return;
  }

  const method = 'POST';
  const uri = `/alimtalk/v2/services/${encodeURIComponent(serviceId)}/messages`;
  const url = `https://sens.apigw.ntruss.com${uri}`;
  const timestamp = Date.now().toString();

  const signature = makeSignature(method, uri, timestamp, accessKey, secretKey);
  const phone = toPhone.replace(/[^0-9]/g, '');

  const content = `[ 정기 결제 취소 ]

엘포틴 코디 정기결제가 취소되었습니다.

취소상품: ${data.product}
결제일: ${data.date}
결제금액: ${data.amount}`;

  const body = {
    plusFriendId,
    templateCode,
    messages: [
      {
        to: phone,
        content: content,
        buttons: [
          {
            type: 'WL',
            name: '정기결제취소',
            linkMobile: 'https://lfourteen.life/mypage/billing',
            linkPc: 'https://lfourteen.life/mypage/billing'
          }
        ]
      }
    ]
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'x-ncp-apigw-timestamp': timestamp,
        'x-ncp-iam-access-key': accessKey,
        'x-ncp-apigw-signature-v2': signature,
      },
      body: JSON.stringify(body)
    });

    const result = await response.json();
    console.log('Subscription Cancel Alimtalk send result:', result);
    return result;
  } catch (error) {
    console.error('Error sending subscription cancel alimtalk:', error);
  }
}


export async function sendOrderCancelNotification(toPhone: string, data: { orderNumber: string, product: string, amount: string, date: string, isSubscription?: boolean }) {
  if (data.isSubscription) {
    return sendSubscriptionCancelAlimtalk(toPhone, {
      product: data.product,
      date: data.date,
      amount: data.amount
    });
  }

  const accessKey = process.env.SMS_ACCESS_KEY || '';
  const secretKey = process.env.SMS_SECRET_KEY || '';
  const apiId = process.env.SMS_API_ID || '';

  if (!accessKey || !secretKey || !apiId) {
    console.error('Missing SMS credentials');
    return;
  }

  const phone = toPhone.replace(/[^0-9]/g, '');
  const method = "POST";
  const space = " ";
  const newLine = "\n";
  const timestamp = Date.now().toString();
  const url2 = `/sms/v2/services/${encodeURIComponent(apiId)}/messages`;

  const hmac = crypto.createHmac('sha256', secretKey);
  hmac.update(method);
  hmac.update(space);
  hmac.update(url2);
  hmac.update(newLine);
  hmac.update(timestamp);
  hmac.update(newLine);
  hmac.update(accessKey);
  const signature = hmac.digest('base64');

  const apiUrl = `https://sens.apigw.ntruss.com${url2}`;
  const message = `[더기쁜하루] 주문이 정상적으로 취소되었습니다.\n\n- 주문번호: ${data.orderNumber}\n- 취소상품: ${data.product}\n- 취소금액: ${data.amount}\n- 취소일자: ${data.date}\n\n이용해 주셔서 감사합니다.`;

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "x-ncp-apigw-timestamp": timestamp,
        "x-ncp-iam-access-key": accessKey,
        "x-ncp-apigw-signature-v2": signature,
      },
      body: JSON.stringify({
        type: "SMS",
        contentType: "COMM",
        countryCode: "82",
        from: "01021152249",
        content: message,
        messages: [{ to: phone }]
      })
    });
    const result = await response.json();
    console.log('Order cancel SMS send result:', result);
    return result;
  } catch (error) {
    console.error('Error sending order cancel SMS:', error);
  }
}
