import { Member, MemberTier } from '../../src/types';
import { Env, jsonError, jsonOk } from './_helpers';

interface CreateMemberPayload {
  name: string;
  phone: string;
  tier: MemberTier;
  defaultDiscountPercent: number;
  initialBalance: number;
  creditLimit: number;
  lockerNumber?: string;
  operator: string;
}

type UpdateMemberActionPayload =
  | {
      action: 'update';
      id: string;
      name: string;
      phone: string;
      tier: MemberTier;
      defaultDiscountPercent: number;
      creditLimit: number;
      lockerNumber?: string;
    }
  | {
      action: 'discount';
      id: string;
      discountPercent: number;
    }
  | {
      action: 'topup';
      requestId?: string;
      id: string;
      amount: number;
      autoDeductCredit?: boolean;
      note?: string;
      operator: string;
    }
  | {
      action: 'repay';
      requestId?: string;
      id: string;
      amount: number;
      via: 'cash' | 'balance';
      note?: string;
      operator: string;
    }
  | {
      action: 'adjust_balance';
      requestId?: string;
      id: string;
      newBalance: number;
      note?: string;
      operator: string;
    };

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as CreateMemberPayload;
    if (!body.name?.trim() || !body.phone?.trim()) {
      return jsonError('请输入会员姓名与手机号');
    }

    const nowIso = new Date().toISOString();
    const member: Member = {
      id: `m-${Date.now()}`,
      name: body.name.trim(),
      phone: body.phone.trim(),
      tier: body.tier ?? '标准会员',
      defaultDiscountPercent: body.defaultDiscountPercent ?? 100,
      balance: Math.max(0, body.initialBalance ?? 0),
      creditTab: 0,
      creditLimit: Math.max(0, body.creditLimit ?? 5000),
      lockerNumber: body.lockerNumber?.trim() || undefined,
      createdAt: nowIso,
    };

    const stmts: D1PreparedStatement[] = [
      env.DB.prepare(
        `INSERT INTO members (
          id, name, phone, tier, default_discount_percent, balance,
          credit_tab, credit_limit, locker_number, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        member.id,
        member.name,
        member.phone,
        member.tier,
        member.defaultDiscountPercent,
        member.balance,
        member.creditTab,
        member.creditLimit,
        member.lockerNumber ?? null,
        member.createdAt,
      ),
    ];

    if (member.balance > 0) {
      stmts.push(
        env.DB.prepare(
          `INSERT INTO member_ledger_records (id, member_id, member_name, type, amount, note, operator, created_at)
           VALUES (?, ?, ?, 'topup', ?, '开卡初始储值', ?, ?)`,
        ).bind(`ml-${Date.now()}`, member.id, member.name, member.balance, body.operator || '系统操作员', nowIso),
      );
    }

    await env.DB.batch(stmts);
    return jsonOk({ member });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '创建会员失败', 500);
  }
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as UpdateMemberActionPayload;
    const member = await env.DB.prepare('SELECT * FROM members WHERE id = ?')
      .bind(body.id)
      .first<Record<string, unknown>>();
    if (!member) return jsonError('未找到该会员', 404);

    if (body.action === 'update') {
      const safeDiscount = Math.min(100, Math.max(10, Math.round(body.defaultDiscountPercent)));
      await env.DB.prepare(
        `UPDATE members
         SET name = ?, phone = ?, tier = ?, default_discount_percent = ?, credit_limit = ?, locker_number = ?
         WHERE id = ?`,
      )
        .bind(
          body.name.trim() || member.name,
          body.phone.trim() || member.phone,
          body.tier,
          safeDiscount,
          Math.max(0, body.creditLimit),
          body.lockerNumber?.trim() || null,
          body.id,
        )
        .run();
      return jsonOk({ ok: true });
    }

    if (body.action === 'discount') {
      const safeDiscount = Math.min(100, Math.max(10, Math.round(body.discountPercent)));
      await env.DB.prepare('UPDATE members SET default_discount_percent = ? WHERE id = ?')
        .bind(safeDiscount, body.id)
        .run();
      return jsonOk({ ok: true });
    }

    if (body.action === 'topup') {
      if (body.amount <= 0) return jsonError('充值金额必须大于 0');
      const ledgerId = body.requestId?.trim() || `ml-${Date.now()}`;
      const existingLedger = await env.DB.prepare('SELECT id FROM member_ledger_records WHERE id = ?')
        .bind(ledgerId)
        .first();
      if (existingLedger) return jsonOk({ ok: true, deduplicated: true });

      const currentCredit = Number(member.credit_tab || 0);
      const offsetAmount =
        body.autoDeductCredit && currentCredit > 0
          ? Number(Math.min(body.amount, currentCredit).toFixed(2))
          : 0;
      const balanceAdd = Number((body.amount - offsetAmount).toFixed(2));
      const nowIso = new Date().toISOString();

      const stmts: D1PreparedStatement[] = [
        env.DB.prepare(
          'UPDATE members SET balance = ROUND(balance + ?, 2), credit_tab = MAX(0, ROUND(credit_tab - ?, 2)) WHERE id = ?',
        ).bind(balanceAdd, offsetAmount, body.id),
        env.DB.prepare(
          `INSERT INTO member_ledger_records (id, member_id, member_name, type, amount, note, operator, created_at)
           VALUES (?, ?, ?, 'topup', ?, ?, ?, ?)`,
        ).bind(
          ledgerId,
          member.id,
          member.name,
          body.amount,
          body.note?.trim() ||
            (offsetAmount > 0
              ? `会员储值充值（自动抵扣挂账 ¥${offsetAmount.toFixed(2)}，余 ¥${balanceAdd.toFixed(2)} 入余额）`
              : '会员储值充值'),
          body.operator || '系统操作员',
          nowIso,
        ),
      ];

      if (offsetAmount > 0) {
        stmts.push(
          env.DB.prepare(
            `INSERT INTO member_ledger_records (id, member_id, member_name, type, amount, note, operator, created_at)
             VALUES (?, ?, ?, 'repay_balance', ?, ?, ?, ?)`,
          ).bind(
            `${ledgerId}-offset`,
            member.id,
            member.name,
            offsetAmount,
            '充值后自动抵扣挂账金额',
            body.operator || '系统操作员',
            nowIso,
          ),
        );
      }

      await env.DB.batch(stmts);
      return jsonOk({ ok: true, offsetAmount });
    }

    if (body.action === 'repay') {
      if (body.amount <= 0) return jsonError('还款金额必须大于 0');
      const ledgerId = body.requestId?.trim() || `ml-${Date.now()}`;
      const existingLedger = await env.DB.prepare('SELECT id FROM member_ledger_records WHERE id = ?')
        .bind(ledgerId)
        .first();
      if (existingLedger) return jsonOk({ ok: true, deduplicated: true });

      const creditTab = Number(member.credit_tab);
      const balance = Number(member.balance);
      if (body.amount > creditTab) {
        return jsonError(`还款金额不能超过当前挂账总额 (¥${creditTab.toFixed(2)})`);
      }
      if (body.via === 'balance' && body.amount > balance) {
        return jsonError(`储值余额不足 (当前余额 ¥${balance.toFixed(2)})`);
      }

      const nowIso = new Date().toISOString();
      const stmts: D1PreparedStatement[] = [
        body.via === 'balance'
          ? env.DB.prepare(
              'UPDATE members SET credit_tab = ROUND(credit_tab - ?, 2), balance = ROUND(balance - ?, 2) WHERE id = ?',
            ).bind(body.amount, body.amount, body.id)
          : env.DB.prepare('UPDATE members SET credit_tab = ROUND(credit_tab - ?, 2) WHERE id = ?').bind(
              body.amount,
              body.id,
            ),
        env.DB.prepare(
          `INSERT INTO member_ledger_records (id, member_id, member_name, type, amount, note, operator, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ).bind(
          ledgerId,
          member.id,
          member.name,
          body.via === 'balance' ? 'repay_balance' : 'repay_cash',
          body.amount,
          body.note?.trim() || (body.via === 'balance' ? '储值余额抵扣挂账' : '现金/转账核销挂账'),
          body.operator || '系统操作员',
          nowIso,
        ),
      ];
      await env.DB.batch(stmts);
      return jsonOk({ ok: true });
    }

    if (body.action === 'adjust_balance') {
      const nextBal = Number(body.newBalance);
      if (Number.isNaN(nextBal) || nextBal < 0) {
        return jsonError('调整后的余额不能为负数');
      }
      const ledgerId = body.requestId?.trim() || `ml-${Date.now()}`;
      const existingLedger = await env.DB.prepare('SELECT id FROM member_ledger_records WHERE id = ?')
        .bind(ledgerId)
        .first();
      if (existingLedger) return jsonOk({ ok: true, deduplicated: true });

      const oldBal = Number(member.balance);
      const roundedNext = Number(nextBal.toFixed(2));
      const diff = Number((roundedNext - oldBal).toFixed(2));
      const nowIso = new Date().toISOString();

      await env.DB.batch([
        env.DB.prepare('UPDATE members SET balance = ? WHERE id = ?').bind(roundedNext, body.id),
        env.DB.prepare(
          `INSERT INTO member_ledger_records (id, member_id, member_name, type, amount, note, operator, created_at)
           VALUES (?, ?, ?, 'adjust_balance', ?, ?, ?, ?)`,
        ).bind(
          ledgerId,
          member.id,
          member.name,
          Math.abs(diff),
          `${body.note?.trim() ? `${body.note.trim()} · ` : ''}管理员调账：¥${oldBal.toFixed(2)} → ¥${roundedNext.toFixed(2)}`,
          body.operator || '管理员',
          nowIso,
        ),
      ]);
      return jsonOk({ ok: true });
    }

    return jsonError('未知操作');
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '操作失败', 500);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return jsonError('缺少会员 ID');

    const member = await env.DB.prepare('SELECT * FROM members WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!member) return jsonError('未找到该会员（可能已被删除）', 404);

    const creditTab = Number(member.credit_tab || 0);
    const balance = Number(member.balance || 0);
    if (creditTab > 0) {
      return jsonError(
        `会员「${member.name}」仍有待核销挂账（¥${creditTab.toFixed(2)}），请先核销挂账后再删除`,
      );
    }
    if (balance > 0) {
      return jsonError(
        `会员「${member.name}」仍有储值余额（¥${balance.toFixed(2)}），请先通过管理员调账清零后再删除`,
      );
    }

    await env.DB.prepare('DELETE FROM members WHERE id = ?').bind(id).run();
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '删除会员失败', 500);
  }
};
