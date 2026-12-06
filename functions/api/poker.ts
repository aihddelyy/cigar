import { Env, jsonError, jsonOk } from './_helpers';

async function ensurePokerTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS poker_rankings (
        id TEXT PRIMARY KEY,
        month TEXT NOT NULL,
        player_name TEXT NOT NULL,
        points REAL NOT NULL DEFAULT 0,
        games_played INTEGER NOT NULL DEFAULT 1,
        note TEXT,
        updated_at TEXT NOT NULL
      )`,
    )
    .run();
}

function mapRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    month: String(r.month),
    playerName: String(r.player_name),
    points: Number(r.points || 0),
    gamesPlayed: Number(r.games_played || 1),
    note: r.note ? String(r.note) : undefined,
    updatedAt: String(r.updated_at),
  };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensurePokerTable(env.DB);
    const url = new URL(request.url);
    const month = url.searchParams.get('month');

    const res = month
      ? await env.DB.prepare(
          'SELECT * FROM poker_rankings WHERE month = ? ORDER BY points DESC, updated_at ASC',
        )
          .bind(month)
          .all()
      : await env.DB.prepare(
          'SELECT * FROM poker_rankings ORDER BY month DESC, points DESC, updated_at ASC',
        ).all();

    return jsonOk({
      rankings: (res.results ?? []).map((r) => mapRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '加载德扑排行榜失败', 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensurePokerTable(env.DB);
    const body = (await request.json()) as {
      month?: string;
      playerName?: string;
      points?: number;
      mode?: 'add' | 'set';
      gamesDelta?: number;
      note?: string;
    };

    const month = body.month?.trim();
    const playerName = body.playerName?.trim();
    const points = Number(body.points);
    const mode = body.mode === 'set' ? 'set' : 'add';
    const gamesDelta = Number.isFinite(Number(body.gamesDelta)) ? Number(body.gamesDelta) : 1;

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return jsonError('请选择有效的月份（YYYY-MM）');
    }
    if (!playerName) {
      return jsonError('请输入玩家姓名');
    }
    if (Number.isNaN(points)) {
      return jsonError('请输入有效的积分数值');
    }

    const existing = await env.DB.prepare(
      'SELECT * FROM poker_rankings WHERE month = ? AND player_name = ? LIMIT 1',
    )
      .bind(month, playerName)
      .first<Record<string, unknown>>();

    const nowIso = new Date().toISOString();

    if (existing) {
      const nextPoints =
        mode === 'add'
          ? Number((Number(existing.points || 0) + points).toFixed(2))
          : Number(points.toFixed(2));
      const nextGames =
        mode === 'add'
          ? Math.max(1, Number(existing.games_played || 0) + gamesDelta)
          : Math.max(1, Number(existing.games_played || 1));

      await env.DB.prepare(
        'UPDATE poker_rankings SET points = ?, games_played = ?, note = ?, updated_at = ? WHERE id = ?',
      )
        .bind(
          nextPoints,
          nextGames,
          body.note?.trim() || (existing.note ? String(existing.note) : null),
          nowIso,
          existing.id,
        )
        .run();

      const updated = await env.DB.prepare('SELECT * FROM poker_rankings WHERE id = ?')
        .bind(existing.id)
        .first<Record<string, unknown>>();
      return jsonOk({ record: mapRow(updated!) });
    }

    const id = `pk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await env.DB.prepare(
      `INSERT INTO poker_rankings (id, month, player_name, points, games_played, note, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        month,
        playerName,
        Number(points.toFixed(2)),
        Math.max(1, gamesDelta),
        body.note?.trim() || null,
        nowIso,
      )
      .run();

    const created = await env.DB.prepare('SELECT * FROM poker_rankings WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    return jsonOk({ record: mapRow(created!) });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '保存玩家积分失败', 500);
  }
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensurePokerTable(env.DB);
    const body = (await request.json()) as {
      id?: string;
      playerName?: string;
      points?: number;
      gamesPlayed?: number;
      note?: string;
    };
    if (!body.id) return jsonError('缺少排名记录 ID');
    if (!body.playerName?.trim()) return jsonError('玩家姓名不能为空');

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'UPDATE poker_rankings SET player_name = ?, points = ?, games_played = ?, note = ?, updated_at = ? WHERE id = ?',
    )
      .bind(
        body.playerName.trim(),
        Number((Number(body.points) || 0).toFixed(2)),
        Math.max(1, Math.floor(Number(body.gamesPlayed) || 1)),
        body.note?.trim() || null,
        nowIso,
        body.id,
      )
      .run();

    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '更新玩家排名失败', 500);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensurePokerTable(env.DB);
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return jsonError('缺少排名记录 ID');

    await env.DB.prepare('DELETE FROM poker_rankings WHERE id = ?').bind(id).run();
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '删除玩家排名失败', 500);
  }
};
