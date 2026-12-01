import { CartItem, PaymentMethod, SaleOrder, SaleOrderItem } from '../../src/types';
import { Env, generateSeqNo, jsonError, jsonOk } from './_helpers';

interface CheckoutPayload {
  requestId?: string;
  items: CartItem[];
  memberId: string | null;
  discountPercent: number;
  discountMode?: 'percent' | 'amount';
  discountDeductionAmount?: number;
  paymentMethod: PaymentMethod;
  note?: string;
  operator: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as CheckoutPayload;
    if (!body.items || body.items.length === 0) {
      return jsonError('购物车为空，请先选择雪茄或饮品');
    }

    const orderId = body.requestId?.trim() || `so-${Date.now()}`;
    const existing = await env.DB.prepare('SELECT * FROM sale_orders WHERE id = ?')
      .bind(orderId)
      .first<Record<string, unknown>>();
    if (existing) {
      return jsonOk({
        order: {
          id: existing.id,
          orderNo: existing.order_no,
          memberId: existing.member_id ?? null,
          memberName: existing.member_name,
          items: JSON.parse(String(existing.items_json || '[]')),
          subtotal: existing.subtotal,
          discountPercent: existing.discount_percent,
          discountAmount: existing.discount_amount,
          finalAmount: existing.final_amount,
          paymentMethod: existing.payment_method,
          note: existing.note ?? undefined,
          operator: existing.operator,
          createdAt: existing.created_at,
        },
        deduplicated: true,
      });
    }

    let memberRow: Record<string, unknown> | null = null;
    if (body.memberId) {
      memberRow = await env.DB.prepare('SELECT * FROM members WHERE id = ?')
        .bind(body.memberId)
        .first<Record<string, unknown>>();
    }

    if ((body.paymentMethod === 'member_balance' || body.paymentMethod === 'member_credit') && !memberRow) {
      return jsonError('会员扣款或会员挂账需先绑定一位会员');
    }

    const sticksNeededByProduct = new Map<string, number>();
    const orderItems: SaleOrderItem[] = [];

    for (const item of body.items) {
      const prod = await env.DB.prepare('SELECT * FROM products WHERE id = ?')
        .bind(item.productId)
        .first<Record<string, unknown>>();
      if (!prod) {
        return jsonError('部分商品已不存在，请刷新购物车');
      }

      const boxSize = Number(prod.box_size);
      const stockSticks = Number(prod.stock_sticks);
      const sticksPerUnit = item.unit === 'box' ? boxSize : 1;
      const sticksDeducted = sticksPerUnit * item.quantity;
      const totalNeeded = (sticksNeededByProduct.get(String(prod.id)) ?? 0) + sticksDeducted;

      if (totalNeeded > stockSticks) {
        return jsonError(
          `「${prod.name}」库存不足（当前余 ${stockSticks} ${prod.unit_label}，需出库 ${totalNeeded} ${prod.unit_label}）`,
        );
      }
      sticksNeededByProduct.set(String(prod.id), totalNeeded);

      const unitPrice = item.unit === 'box' ? Number(prod.box_price) : Number(prod.stick_price);
      orderItems.push({
        productId: String(prod.id),
        productName: String(prod.name),
        unit: item.unit,
        quantity: item.quantity,
        sticksDeducted,
        unitPrice,
        lineSubtotal: unitPrice * item.quantity,
      });
    }

    const subtotal = orderItems.reduce((sum, i) => sum + i.lineSubtotal, 0);
    const isGift = body.paymentMethod === 'gift';
    let clampedDiscount = Math.min(100, Math.max(10, body.discountPercent));
    let finalAmount = subtotal;
    if (isGift) {
      finalAmount = 0;
      clampedDiscount = 0;
    } else if (body.discountMode === 'amount') {
      const deduct = Math.min(subtotal, Math.max(0, Number(body.discountDeductionAmount ?? 0)));
      finalAmount = Number((subtotal - deduct).toFixed(2));
      clampedDiscount = subtotal > 0 ? Math.round((finalAmount / subtotal) * 100) : 100;
    } else {
      finalAmount = Number(((subtotal * clampedDiscount) / 100).toFixed(2));
    }
    const discountAmount = isGift ? subtotal : Number((subtotal - finalAmount).toFixed(2));

    if (memberRow && body.paymentMethod === 'member_balance') {
      const bal = Number(memberRow.balance);
      if (bal < finalAmount) {
        return jsonError(`会员储值余额不足（当前余额 ¥${bal.toFixed(2)}，应付 ¥${finalAmount.toFixed(2)}）`);
      }
    }

    if (memberRow && body.paymentMethod === 'member_credit') {
      const creditTab = Number(memberRow.credit_tab);
      const creditLimit = Number(memberRow.credit_limit);
      if (creditTab + finalAmount > creditLimit) {
        const avail = Math.max(0, creditLimit - creditTab);
        return jsonError(`超出会员可用挂账额度（剩余可用额度 ¥${avail.toFixed(2)}）`);
      }
    }

    const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM sale_orders').first<{ cnt: number }>();
    const nowIso = new Date().toISOString();
    const order: SaleOrder = {
      id: orderId,
      orderNo: generateSeqNo('CS', countRow?.cnt ?? 0),
      memberId: memberRow ? String(memberRow.id) : null,
      memberName: memberRow ? String(memberRow.name) : '散客',
      items: orderItems,
      subtotal,
      discountPercent: isGift ? 0 : clampedDiscount,
      discountAmount,
      finalAmount,
      paymentMethod: body.paymentMethod,
      note: body.note?.trim() || undefined,
      operator: body.operator || '系统操作员',
      createdAt: nowIso,
    };

    const stmts: D1PreparedStatement[] = [];

    for (const [pid, deduct] of sticksNeededByProduct.entries()) {
      stmts.push(
        env.DB.prepare('UPDATE products SET stock_sticks = stock_sticks - ? WHERE id = ?').bind(
          deduct,
          pid,
        ),
      );
    }

    stmts.push(
      env.DB.prepare(
        `INSERT INTO sale_orders (
          id, order_no, member_id, member_name, items_json, subtotal,
          discount_percent, discount_amount, final_amount, payment_method, note, operator, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        order.id,
        order.orderNo,
        order.memberId,
        order.memberName,
        JSON.stringify(order.items),
        order.subtotal,
        order.discountPercent,
        order.discountAmount,
        order.finalAmount,
        order.paymentMethod,
        order.note ?? null,
        order.operator,
        order.createdAt,
      ),
    );

    if (memberRow && (body.paymentMethod === 'member_balance' || body.paymentMethod === 'member_credit')) {
      if (body.paymentMethod === 'member_balance') {
        stmts.push(
          env.DB.prepare('UPDATE members SET balance = ROUND(balance - ?, 2) WHERE id = ?').bind(
            finalAmount,
            memberRow.id,
          ),
        );
      } else {
        stmts.push(
          env.DB.prepare('UPDATE members SET credit_tab = ROUND(credit_tab + ?, 2) WHERE id = ?').bind(
            finalAmount,
            memberRow.id,
          ),
        );
      }

      stmts.push(
        env.DB.prepare(
          `INSERT INTO member_ledger_records (id, member_id, member_name, type, amount, note, operator, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ).bind(
          `ml-${Date.now()}`,
          memberRow.id,
          memberRow.name,
          body.paymentMethod === 'member_balance' ? 'consume_balance' : 'credit_charge',
          finalAmount,
          `订单 ${order.orderNo} ${body.paymentMethod === 'member_balance' ? '会员扣款' : '会员挂账'}`,
          order.operator,
          nowIso,
        ),
      );
    }

    await env.DB.batch(stmts);
    return jsonOk({ order });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '结账失败', 500);
  }
};
