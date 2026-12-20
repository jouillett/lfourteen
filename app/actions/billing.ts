"use server";

import pool from "@/lib/db";
import { sendSubscriptionSuccessEmail } from "@/lib/email";
import { sendSubscriptionAlimtalk } from "@/lib/alimtalk";
import { formatCardPaymentMethod } from "@/lib/card";
import { normalizeOrderSource } from "@/lib/orderSource";
import { checkSubscriptionEligibility } from "@/lib/subscription";
import { checkFirstPurchaseEligibility, getQuitBlockStatus } from "@/lib/firstPurchaseServer";
import { SPECIAL_BAND_NAME } from "@/lib/specialBand";

export async function issueBillingKeyAndSave(
  customerKey: string,
  authKey: string,
  option: number,
  duration: number,
  period: "weeks" | "months"
) {
  const secretKey = process.env.TOSS_API_SECRET_KEY;
  if (!secretKey) throw new Error("TOSS_API_SECRET_KEY is not defined");

  const encodedSecretKey = Buffer.from(secretKey + ":").toString("base64");

  const response = await fetch("https://api.tosspayments.com/v1/billing/authorizations/issue", {
    method: "POST",
    headers: {
      Authorization: `Basic ${encodedSecretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      customerKey,
      authKey,
    }),
  });

  const data = await response.json();
  console.log("Toss billing issue response:", JSON.stringify(data));

  if (!response.ok) {
    // If the authKey was already used, Toss returns ALREADY_PROCESSED_PAYMENT or similar.
    // Try to find any existing billing key in DB for this customer and reuse it.
    // Parse customerId from customerKey (supports both legacy user_1 and new user_1_hash...)
    const matchFallback = customerKey.match(/^user_(\d+)/);
    const customerIdFallback = matchFallback ? parseInt(matchFallback[1], 10) : (parseInt(customerKey.replace(/^user_/, ""), 10) || 1);
    const [existingFallback]: any = await pool.query(
      "SELECT billing_key, customer_key FROM billing WHERE customer_id = ? LIMIT 1",
      [customerIdFallback]
    );
    if (existingFallback && existingFallback.length > 0) {
      console.log("Reusing existing billing record for customer", customerIdFallback);
      return { success: true, billingKey: existingFallback[0].billing_key, customerKey: existingFallback[0].customer_key, customerId: customerIdFallback };
    }
    throw new Error(`토스 빌링키 발급 실패: ${data.message || data.code || "Unknown error"}`);
  }

  const billingKey = data.billingKey;
  
  // Save to DB
  // Parse customerId from customerKey (supports both legacy user_1 and new user_1_hash...)
  const match = customerKey.match(/^user_(\d+)/);
  const customerId = match ? parseInt(match[1], 10) : (parseInt(customerKey.replace(/^user_/, ""), 10) || 1);

  const eligibility = await checkSubscriptionEligibility(pool, customerId);
  if (!eligibility.eligible && eligibility.nextDate) {
    throw new Error(`다음 정기구매가 가능한 날짜는 '${eligibility.nextDate}'입니다.`);
  } 

  const periodInt = period === "weeks" ? 0 : 1;

  try {
    const isWeeks = periodInt === 0;

    // Check if billing already exists for this customer
    const [existingRows]: any = await pool.query(
      "SELECT id, billing_key FROM billing WHERE customer_id = ?",
      [customerId]
    );

    if (existingRows && existingRows.length > 0) {
      for (const row of existingRows) {
        if (row.billing_key) {
          // Delete from Toss API
          try {
            await fetch(`https://api.tosspayments.com/v1/billing/${row.billing_key}`, {
              method: "POST", // Note: Some Toss APIs use POST or DELETE depending on version, attempting POST first
              headers: {
                Authorization: `Basic ${encodedSecretKey}`,
              }
            }).then(r => {
                if(!r.ok) {
                    return fetch(`https://api.tosspayments.com/v1/billing/authorizations/${row.billing_key}`, {
                        method: "DELETE", // Fallback to DELETE
                        headers: { Authorization: `Basic ${encodedSecretKey}` }
                    });
                }
            }).catch(e => console.error("Toss billing delete error:", e));
          } catch(e) {}
        }
      }
      // Delete from DB to prevent unique constraint error
      for (const row of existingRows) {
        if (row.id) {
          await pool.query("DELETE FROM billing_item WHERE billing_id = ?", [row.id]);
        }
      }
      await pool.query("DELETE FROM billing WHERE customer_id = ?", [customerId]);
    }

    const [billingResult]: any = await pool.query(
      `INSERT INTO billing (customer_id, \`interval\`, period, next_billing_at, customer_key, billing_key) 
       VALUES (?, ?, ?, ${isWeeks ? "DATE_ADD(NOW(), INTERVAL ? DAY)" : "DATE_ADD(NOW(), INTERVAL ? MONTH)"}, ?, ?)`,
      isWeeks
        ? [customerId, duration, periodInt, duration * 7, customerKey, billingKey]
        : [customerId, duration, periodInt, duration, customerKey, billingKey]
    );

    const billingId = billingResult.insertId;

    const productIdForBilling = 1;
    await pool.query(
      `INSERT INTO billing_item (billing_id, product_id, priced_id, quantity)
       VALUES (?, ?, ?, ?)`,
      [billingId, productIdForBilling, option, 1]
    );

    try {
      const [priceRows]: any = await pool.query("SELECT price, quantity FROM prices WHERE id = ?", [option]);
      const amount = priceRows && priceRows.length > 0 ? Number(priceRows[0].price) : 0;
      const itemQuantity = priceRows && priceRows.length > 0 && priceRows[0].quantity ? Number(priceRows[0].quantity) : 1;

      const [customerRows]: any = await pool.query("SELECT email, mobile FROM customers WHERE id = ?", [customerId]);
      const customer = customerRows && customerRows.length > 0 ? customerRows[0] : null;

      const parseBuffer = (val: any) => {
        if (val === null || val === undefined) return '';
        if (Buffer.isBuffer(val)) return val.toString('utf8');
        if (val && val.type === 'Buffer') return Buffer.from(val.data).toString('utf8');
        return String(val);
      };

      const [productRows]: any = await pool.query("SELECT description FROM products WHERE id = 1");
      let productName = "엘포틴 코디 15ml X 15포";
      if (productRows && productRows.length > 0 && productRows[0].description) {
        productName = Buffer.isBuffer(productRows[0].description) ? productRows[0].description.toString('utf8') : productRows[0].description;
      }

      if (customer) {
        const emailStr = parseBuffer(customer.email);
        const mobileStr = parseBuffer(customer.mobile);

        const today = new Date();
        const paymentDateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        
        let nextPaymentDateStr = '-';
        const [billingRows]: any = await pool.query("SELECT next_billing_at, billing.interval, period FROM billing WHERE customer_id = ? ORDER BY id DESC LIMIT 1", [customerId]);
        if (billingRows && billingRows.length > 0 && billingRows[0].next_billing_at) {
          const nextDate = new Date(billingRows[0].next_billing_at);
          const dateStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;
          const intervalVal = billingRows[0].interval;
          const periodVal = billingRows[0].period;
          const periodStr = periodVal === 0 ? '주' : '달';
          nextPaymentDateStr = `${dateStr} (${intervalVal}${periodStr} 마다)`;
        }

        if (emailStr) {
          try {
            await sendSubscriptionSuccessEmail(emailStr, {
              paymentDate: paymentDateStr,
              amount: amount,
              nextPaymentDate: nextPaymentDateStr,
              productName: productName,
              quantity: itemQuantity
            });
          } catch (e) { console.error("Email send failed in issueBillingKeyAndSave:", e); }
        }

        if (mobileStr) {
          try {
            const productStr = `${productName}  ${itemQuantity}개`;
            await sendSubscriptionAlimtalk(mobileStr, {
              product: productStr,
              date: paymentDateStr,
              amount: amount.toLocaleString() + '원',
              next: nextPaymentDateStr
            });
          } catch (e) { console.error("Alimtalk send failed in issueBillingKeyAndSave:", e); }
        }
      }
    } catch (notifyErr) {
      console.error("Failed to send notification on billing issue:", notifyErr);
    }

    return { success: true, billingKey, customerKey, customerId };
  } catch (dbError: any) {
    console.error("DB Error:", dbError?.message || dbError);
    throw new Error("DB 저장 실패: " + (dbError?.message || String(dbError)));
  }
}

export async function executeBillingPayment(customerId: number, billingKey: string, customerKey: string, priceId: number, isFirstPayment: boolean = false, channelSource: string | null = null) {
  try {
    // 1. Get product price from DB
    const [priceRows]: any = await pool.query("SELECT price, quantity FROM prices WHERE id = ?", [priceId]);
    if (!priceRows || priceRows.length === 0) throw new Error("Price not found");
    const originalPrice = Number(priceRows[0].price);

    // 2. Check Customer Address, Email, and Points
    const [customerRows]: any = await pool.query(
      "SELECT name, mobile, phone, zip_code, address, detail_address, email, grade, point FROM customers WHERE id = ?",
      [customerId]
    );

    if (!customerRows || customerRows.length === 0) {
      throw new Error("사용자 정보를 찾을 수 없습니다.");
    }

    const parseBuffer = (val: any) => {
      if (val === null || val === undefined) return '';
      if (Buffer.isBuffer(val)) return val.toString('utf8');
      if (val && val.type === 'Buffer') return Buffer.from(val.data).toString('utf8');
      return String(val);
    };

    const customer = customerRows[0];
    if (!customer.address) {
      return { success: false, requireAddress: true, message: "등록된 주소가 없어 진행할 수 없습니다." };
    }

    const receiverName = parseBuffer(customer.name);
    const receiverMobile = parseBuffer(customer.mobile);
    const receiverPhone = parseBuffer(customer.phone);
    const zipCodePart = customer.zip_code ? `[${parseBuffer(customer.zip_code)}] ` : '';
    const detailPart = customer.detail_address ? ` ${parseBuffer(customer.detail_address)}` : '';
    const fullAddress = `${zipCodePart}${parseBuffer(customer.address)}${detailPart}`.trim();
    customer.email = parseBuffer(customer.email);

    // Get Product Description
    const [productRows]: any = await pool.query("SELECT description FROM products WHERE id = 1");
    let productName = "엘포틴 코디 15ml X 15포";
    if (productRows && productRows.length > 0 && productRows[0].description) {
      productName = Buffer.isBuffer(productRows[0].description) ? productRows[0].description.toString('utf8') : productRows[0].description;
    }
    
    // Set Order Name based on whether it is the first payment or a recurring payment
    const suffix = isFirstPayment ? "(정기구독 첫 결제)" : "(정기구독 결제)";
    const orderNameText = `${productName} ${suffix}`;

    // 3. Points Calculation (Apply total points to subscription purchase)
    let usedPoint = 0;
    let chargedAmount = originalPrice;
    let rewardPoint = 0;

    const customerGrade = String(customer.grade ?? '');
    let isVipReward = 0;
    if (customerGrade !== '8' && customerGrade !== '7') {
      const eligibility = isFirstPayment
        ? await checkFirstPurchaseEligibility(pool, customerId, { includePendingVirtualAccount: true })
        : null;
      const quitStatus = isFirstPayment
        ? await getQuitBlockStatus(pool, receiverMobile)
        : { blockedForFirstPurchase: false };

      if (eligibility?.isVipEligible) {
        isVipReward = 1;
      }

      if (isFirstPayment && quitStatus.blockedForFirstPurchase && !eligibility?.isVipEligible) {
        // Re-joined quit cherry-pickers do not get the large first-cycle point gift
        rewardPoint = Math.round(chargedAmount * 0.01);
      } else {
        // Calculate reward point for subscription (5k / 10k / 20k / 30k)
        const [priceRows]: any = await pool.query(
          "SELECT id, price FROM prices WHERE id IN (1, 2, 3, 4, 9, 10, 11, 12)"
        );
        const priceMap: Record<number, number> = {};
        for (const pr of priceRows) {
          priceMap[Number(pr.id)] = Number(pr.price);
        }
        if (priceId === 1) rewardPoint = Math.max(0, (priceMap[1] || 65000) - (priceMap[9] || 60000));
        else if (priceId === 2) rewardPoint = Math.max(0, (priceMap[2] || 110000) - (priceMap[10] || 100000));
        else if (priceId === 3) rewardPoint = Math.max(0, (priceMap[3] || 270000) - (priceMap[11] || 250000));
        else if (priceId === 4) rewardPoint = Math.max(0, (priceMap[4] || 480000) - (priceMap[12] || 450000));
      }

      // Clean up expired points
      await pool.query('DELETE FROM points WHERE customer_id = ? AND expired_at < NOW()', [customerId]);

      // Query sum of valid points
      const [pointSumRow]: any = await pool.query(
        'SELECT IFNULL(SUM(point_amount), 0) as total FROM points WHERE customer_id = ?',
        [customerId]
      );
      const availablePoints = Math.max(0, Number(pointSumRow[0]?.total) || 0);

      // Sync customer points
      await pool.query('UPDATE customers SET point = ? WHERE id = ?', [availablePoints, customerId]);

      // Apply total available points up to originalPrice
      if (availablePoints > 0) {
        usedPoint = Math.min(availablePoints, originalPrice);
        chargedAmount = originalPrice - usedPoint;
      }
    }

    // 4. Execute Toss Billing (if chargedAmount > 0)
    const orderId = "auto_order_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    const secretKey = process.env.TOSS_API_SECRET_KEY;
    if (!secretKey) throw new Error("TOSS_API_SECRET_KEY is not defined in environment variables");
    const encodedSecretKey = Buffer.from(secretKey + ":").toString("base64");

    let paymentData: any = null;
    let paymentKey = `POINT_AUTO_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    let paymentMethod = "전액포인트결제";

    if (chargedAmount > 0) {
      const tossRes = await fetch(`https://api.tosspayments.com/v1/billing/${billingKey}`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${encodedSecretKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          customerKey,
          amount: chargedAmount,
          orderId,
          orderName: orderNameText,
        })
      });

      paymentData = await tossRes.json();
      console.log("Toss billing response status:", tossRes.status);
      console.log("Toss billing response data:", JSON.stringify(paymentData));
      if (!tossRes.ok) {
        throw new Error(`Billing execution failed: ${paymentData.message || paymentData.code}`);
      }

      paymentKey = paymentData.paymentKey;
      paymentMethod = paymentData.method || paymentData.type || "카드";
      if (paymentData.card) {
        const cardCode = paymentData.card.issuerCode || paymentData.card.acquirerCode || paymentData.card.cardCompany || paymentData.card.company;
        paymentMethod = formatCardPaymentMethod(cardCode);
      } else if (paymentData.easyPay?.provider) {
        paymentMethod = paymentData.easyPay.provider;
      }
    }

    // 5. Deduct used points
    if (usedPoint > 0) {
      let pointsToDeduct = usedPoint;
      const [pointRecords]: any = await pool.query(
        `SELECT id, point_amount FROM points WHERE customer_id = ? ORDER BY expired_at ASC`,
        [customerId]
      );
      for (const record of pointRecords) {
        if (pointsToDeduct <= 0) break;
        const available = Number(record.point_amount) || 0;
        if (available <= pointsToDeduct) {
          await pool.query(`DELETE FROM points WHERE id = ?`, [record.id]);
          pointsToDeduct -= available;
        } else {
          await pool.query(`UPDATE points SET point_amount = point_amount - ? WHERE id = ?`, [pointsToDeduct, record.id]);
          pointsToDeduct = 0;
        }
      }
      await pool.query(
        `UPDATE customers SET point = GREATEST(0, point - ?) WHERE id = ?`,
        [usedPoint, customerId]
      );
    }

    // 6. Insert into orders and order_items
    const customerSource = normalizeOrderSource(parseBuffer(customer.source)) || (customerGrade === '7' ? SPECIAL_BAND_NAME : null);
    const normalizedSource = normalizeOrderSource(channelSource) || customerSource;
    const [orderResult]: any = await pool.query(
      `INSERT INTO orders (order_number, order_name, customer_id, total_price, used_point, reward_point, is_vip_reward, payment_key, payment_method, receiver_name, receiver_mobile, receiver_phone, receiver_address, delivery_message, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)`,
      [orderId, orderNameText, customerId, chargedAmount, usedPoint, rewardPoint, isVipReward, paymentKey, paymentMethod, receiverName, receiverMobile, receiverPhone, fullAddress, normalizedSource]
    );

    if (isVipReward === 1 && customerId) {
      await pool.query('UPDATE customers SET last_vip_reward = 1 WHERE id = ?', [customerId]);
    }

    const insertedOrderId = orderResult.insertId;

    const productIdForOrder = 1;
    await pool.query(
      `INSERT INTO order_items (order_id, product_id, price_id, quantity) VALUES (?, ?, ?, 1)`,
      [insertedOrderId, productIdForOrder, priceId]
    );

    return { 
      success: true, 
      orderId: insertedOrderId,
      chargedAmount,
      usedPoint,
      originalPrice
    };
  } catch (error: any) {
    console.error("Execute Billing Error:", error);
    throw new Error(error.message || "Failed to execute billing payment");
  }
}
