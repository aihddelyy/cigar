import { Env, jsonError, jsonOk } from './_helpers';

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return jsonError('缺少充值记录 ID');

    const record = await env.DB.prepare('SELECT * FROM member_ledger_records WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!record) return jsonError('未找到该充值记录（可能已被撤销）', 404);
    if (record.type !== 'topup') return jsonError('仅支持撤销「会员充值」类型的记录');

    const memberId = String(record.member_id);
    const amount = Number(record.amount || 0);
    const member = await env.DB.prepare('SELECT * FROM members WHERE id = ?')
      .bind(memberId)
      .first<Record<string, unknown>>();
    if (!member) return jsonError('未找到对应的会员信息', 404);

    const currentBalance = Number(member.balance || 0);
    if (currentBalance < amount) {
      return jsonError(
        `会员「${member.name}」当前储值余额（¥${currentBalance.toFixed(2)}）不足以撤销此笔充值（¥${amount.toFixed(2)}）`,
      );
    }

    await env.DB.batch([
      env.DB.prepare('UPDATE members SET balance = ROUND(balance - ?, 2) WHERE id = ?').bind(
        amount,
        memberId,
      ),
      env.DB.prepare('DELETE FROM member_ledger_records WHERE id = ?').bind(id),
    ]);

    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '撤销充值失败', 500);
  }
};
