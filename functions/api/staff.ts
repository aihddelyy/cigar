import { StaffMember, StaffRole } from '../../src/types';
import { Env, jsonError, jsonOk } from './_helpers';

interface StaffPayload {
  id?: string;
  name: string;
  phone: string;
  role: StaffRole;
  pin: string;
  active: boolean;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as StaffPayload;
    if (!body.name?.trim()) return jsonError('请输入员工姓名');

    const staff: StaffMember = {
      id: `st-${Date.now()}`,
      name: body.name.trim(),
      phone: body.phone?.trim() || '',
      role: body.role ?? 'cashier',
      pin: body.pin?.trim() || '123456',
      active: body.active ?? true,
      createdAt: new Date().toISOString(),
    };

    await env.DB.prepare(
      `INSERT INTO staff (id, name, phone, role, pin, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(staff.id, staff.name, staff.phone, staff.role, staff.pin, staff.active ? 1 : 0, staff.createdAt)
      .run();

    return jsonOk({ staff });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '新增员工失败', 500);
  }
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as StaffPayload;
    if (!body.id) return jsonError('缺少员工 ID');

    const target = await env.DB.prepare('SELECT * FROM staff WHERE id = ?')
      .bind(body.id)
      .first<Record<string, unknown>>();
    if (!target) return jsonError('未找到该员工', 404);

    const adminRow = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM staff WHERE role = 'admin' AND active = 1",
    ).first<{ cnt: number }>();

    if (
      target.role === 'admin' &&
      Boolean(target.active) &&
      (body.role !== 'admin' || !body.active) &&
      (adminRow?.cnt ?? 0) <= 1
    ) {
      return jsonError('系统至少需要保留 1 名在岗管理员');
    }

    await env.DB.prepare(
      `UPDATE staff SET name = ?, phone = ?, role = ?, pin = ?, active = ? WHERE id = ?`,
    )
      .bind(
        body.name.trim() || target.name,
        body.phone.trim() || target.phone,
        body.role,
        body.pin.trim() || target.pin,
        body.active ? 1 : 0,
        body.id,
      )
      .run();

    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '更新员工失败', 500);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return jsonError('缺少员工 ID');

    const target = await env.DB.prepare('SELECT * FROM staff WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!target) return jsonError('未找到该员工', 404);

    const adminRow = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM staff WHERE role = 'admin'",
    ).first<{ cnt: number }>();

    if (target.role === 'admin' && (adminRow?.cnt ?? 0) <= 1) {
      return jsonError('系统至少需要保留 1 名管理员账号');
    }

    await env.DB.prepare('DELETE FROM staff WHERE id = ?').bind(id).run();
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '删除员工失败', 500);
  }
};
