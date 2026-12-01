import { Env, jsonError, jsonOk } from './_helpers';
import { ensureSeeded } from './_seed';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensureSeeded(env.DB);
    const body = (await request.json()) as { identifier?: string; password?: string };
    const identifier = body.identifier?.trim() ?? '';
    const password = body.password ?? '';

    if (!identifier || !password.trim()) {
      return jsonError('请输入账号和密码', 400);
    }

    const row = await env.DB.prepare('SELECT * FROM staff WHERE name = ? OR phone = ? LIMIT 1')
      .bind(identifier, identifier)
      .first<Record<string, unknown>>();

    if (!row) {
      return jsonError('未找到该管理员或收银员账号', 404);
    }
    if (!row.active) {
      return jsonError('该账号已被停用，请联系管理员', 403);
    }
    if (row.pin !== password) {
      return jsonError('密码错误，请重试', 401);
    }

    return jsonOk({
      staff: {
        id: row.id,
        name: row.name,
        phone: row.phone,
        role: row.role,
        pin: row.pin,
        active: Boolean(row.active),
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '登录失败', 500);
  }
};
