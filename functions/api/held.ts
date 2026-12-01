import { HeldOrder } from '../../src/types';
import { Env, jsonError, jsonOk } from './_helpers';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as Omit<HeldOrder, 'id' | 'createdAt'>;
    const held: HeldOrder = {
      ...body,
      id: `hold-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    await env.DB.prepare(
      `INSERT INTO held_orders (id, label, member_id, discount_percent, payment_method, items_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        held.id,
        held.label,
        held.memberId,
        held.discountPercent,
        held.paymentMethod,
        JSON.stringify(held.items),
        held.createdAt,
      )
      .run();

    return jsonOk({ held });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '挂单失败', 500);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return jsonError('缺少挂单 ID');
    await env.DB.prepare('DELETE FROM held_orders WHERE id = ?').bind(id).run();
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '移除挂单失败', 500);
  }
};
