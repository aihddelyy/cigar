import { SaleOrderItem } from '../../src/types';
import { Env, jsonError, jsonOk } from './_helpers';

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const operator = url.searchParams.get('operator') || '系统操作员';
    if (!id) return jsonError('缺少订单 ID');

    const orderRow = await env.DB.prepare('SELECT * FROM sale_orders WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!orderRow) return jsonError('未找到该销售订单（可能已被撤销）', 404);

    const items = JSON.parse(String(orderRow.items_json || '[]')) as SaleOrderItem[];
    const paymentMethod = String(orderRow.payment_method);
    const memberId = orderRow.member_id ? String(orderRow.member_id) : null;
    const memberName = String(orderRow.member_name || '散客');
    const finalAmount = Number(orderRow.final_amount || 0);
    const orderNo = String(orderRow.order_no);
    const nowIso = new Date().toISOString();

    const stmts: D1PreparedStatement[] = [];

    // 1. Return deducted sticks back to inventory
    for (const item of items) {
      stmts.push(
        env.DB.prepare('UPDATE products SET stock_sticks = stock_sticks + ? WHERE id = ?').bind(
          item.sticksDeducted,
          item.productId,
        ),
      );
    }

    // 2. Reverse member balance or credit tab if applicable
    if (memberId && (paymentMethod === 'member_balance' || paymentMethod === 'member_credit')) {
      if (paymentMethod === 'member_balance') {
        stmts.push(
          env.DB.prepare('UPDATE members SET balance = ROUND(balance + ?, 2) WHERE id = ?').bind(
            finalAmount,
            memberId,
          ),
        );
      } else {
        stmts.push(
          env.DB.prepare(
            'UPDATE members SET credit_tab = MAX(0, ROUND(credit_tab - ?, 2)) WHERE id = ?',
          ).bind(finalAmount, memberId),
        );
      }

      stmts.push(
        env.DB.prepare(
          `INSERT INTO member_ledger_records (id, member_id, member_name, type, amount, note, operator, created_at)
           VALUES (?, ?, ?, 'refund', ?, ?, ?, ?)`,
        ).bind(
          `ml-${Date.now()}`,
          memberId,
          memberName,
          finalAmount,
          `撤销订单 ${orderNo}（${paymentMethod === 'member_balance' ? '退回储值余额' : '冲正挂账额度'}）`,
          operator,
          nowIso,
        ),
      );
    }

    // 3. Delete the sale order
    stmts.push(env.DB.prepare('DELETE FROM sale_orders WHERE id = ?').bind(id));

    await env.DB.batch(stmts);
    return jsonOk({ ok: true, orderNo });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '撤销订单失败', 500);
  }
};
