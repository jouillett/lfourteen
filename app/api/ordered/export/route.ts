import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import ExcelJS from 'exceljs';
import path from 'path';
import fs from 'fs';
import { buildOrderedDateFilter } from '@/lib/orderedFilter';

export const dynamic = 'force-dynamic';

const parseBuffer = (val: any) => {
  if (val === null || val === undefined) return '';
  if (Buffer.isBuffer(val)) return val.toString('utf8');
  if (val && val.type === 'Buffer') return Buffer.from(val.data).toString('utf8');
  return String(val);
};

export async function GET(req: Request) {
  const connection = await pool.getConnection();
  try {
    const { whereClause, params, startDate, endDate } = buildOrderedDateFilter(req.url);
    const [rows]: any = await connection.execute(`
      SELECT 
        o.id as order_id,
        o.shipment,
        p.name as product_name,
        (oi.quantity * pr.quantity) as total_qty,
        o.receiver_name, 
        o.receiver_mobile, 
        o.receiver_phone, 
        o.receiver_address,
        o.delivery_message
      FROM orders o
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      JOIN prices pr ON oi.price_id = pr.id
      WHERE ${whereClause}
      ORDER BY o.receiver_name ASC
    `, params);
    
    const templatePath = path.join(process.cwd(), 'design', 'company.xlsx');
    const workbook = new ExcelJS.Workbook();
    
    if (fs.existsSync(templatePath)) {
      await workbook.xlsx.readFile(templatePath);
    } else {
      throw new Error("Template file not found");
    }

    const worksheet = workbook.worksheets[0];
    
    // Keep row 1 (company.xlsx header) and clear sample/empty rows starting from row 2
    const rowCount = worksheet.rowCount;
    for (let i = rowCount; i >= 2; i--) {
      worksheet.spliceRows(i, 1);
    }

    // Insert actual data starting from row 2 matching design/company.xlsx columns (A..L)
    let currentRow = 2;
    rows.forEach((row: any) => {
      let postalCode = '';
      let fullAddress = parseBuffer(row.receiver_address);
      const match = fullAddress.match(/^[\[\(]?(\d{5})[\]\)]?\s*(.*)$/);
      if (match) {
        postalCode = match[1];
        fullAddress = match[2];
      }

      const shipmentRaw = parseBuffer(row.shipment);
      const shipmentDisplay = shipmentRaw ? shipmentRaw.replace('|', ' ') : '';

      const excelRow = worksheet.getRow(currentRow);
      excelRow.values = [
        shipmentDisplay,                         // A: 운송장번호
        parseBuffer(row.product_name),           // B: 품목명
        '',                                      // C: 내품명 (비워둠)
        Number(row.total_qty) || 1,              // D: 내품수량
        parseBuffer(row.receiver_name),          // E: 이름
        parseBuffer(row.receiver_mobile),        // F: 받는분전화번호
        parseBuffer(row.receiver_phone),         // G: 받는분기타연락처
        postalCode,                              // H: 받는분우편번호
        fullAddress,                             // I: 받는분주소(전체, 분할)
        parseBuffer(row.delivery_message),       // J: 배송메세지
        row.order_id || '',                      // K: 주문번호
        ''                                       // L: 비고
      ];
      excelRow.font = { name: '맑은 고딕', size: 10 };
      excelRow.alignment = { vertical: 'middle' };
      currentRow++;
    });

    const buffer = await workbook.xlsx.writeBuffer();

    // Create a filename matching selected date range or current date (KST)
    const dt = new Date();
    const formatter = new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
    });
    const todayStr = formatter.format(dt).replace(/[^0-9]/g, '');
    let fileDatePart = todayStr;
    if (startDate && endDate) {
      const s = startDate.replace(/-/g, '');
      const e = endDate.replace(/-/g, '');
      fileDatePart = s === e ? s : `${s}_${e}`;
    } else if (startDate) {
      fileDatePart = `${startDate.replace(/-/g, '')}_`;
    } else if (endDate) {
      fileDatePart = `_${endDate.replace(/-/g, '')}`;
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Disposition': `attachment; filename="company_orders_${fileDatePart}.xlsx"`,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }
    });

  } catch (error) {
    console.error('Error generating ordered excel:', error);
    return new NextResponse('Error generating excel', { status: 500 });
  } finally {
    connection.release();
  }
}
