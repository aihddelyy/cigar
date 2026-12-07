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
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS poker_entries (
        id TEXT PRIMARY KEY,
        month TEXT NOT NULL,
        session_code TEXT NOT NULL,
        player_name TEXT NOT NULL,
        rank_label TEXT,
        points REAL NOT NULL DEFAULT 0,
        mode TEXT NOT NULL DEFAULT 'add',
        note TEXT,
        created_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS poker_settings (
        month TEXT PRIMARY KEY,
        reward_1 TEXT NOT NULL DEFAULT '',
        reward_2 TEXT NOT NULL DEFAULT '',
        reward_3 TEXT NOT NULL DEFAULT '',
        ticker_direction TEXT NOT NULL DEFAULT 'left',
        ticker_enabled INTEGER NOT NULL DEFAULT 1,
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

function mapEntryRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    month: String(r.month),
    sessionCode: String(r.session_code),
    playerName: String(r.player_name),
    rankLabel: r.rank_label ? String(r.rank_label) : undefined,
    points: Number(r.points || 0),
    mode: r.mode === 'set' ? 'set' : 'add',
    note: r.note ? String(r.note) : undefined,
    createdAt: String(r.created_at),
  };
}

function mapSettingRow(r: Record<string, unknown>) {
  return {
    month: String(r.month),
    reward1: String(r.reward_1 || ''),
    reward2: String(r.reward_2 || ''),
    reward3: String(r.reward_3 || ''),
    tickerDirection: r.ticker_direction === 'right' ? 'right' : 'left',
    tickerEnabled: Number(r.ticker_enabled ?? 1) !== 0,
    updatedAt: String(r.updated_at),
  };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensurePokerTable(env.DB);
    const url = new URL(request.url);
    const month = url.searchParams.get('month');

    const [res, entriesRes, settingsRes] = month
      ? await Promise.all([
          env.DB.prepare(
            'SELECT * FROM poker_rankings WHERE month = ? ORDER BY points DESC, updated_at ASC',
          )
            .bind(month)
            .all(),
          env.DB.prepare(
            'SELECT * FROM poker_entries WHERE month = ? ORDER BY created_at DESC LIMIT 200',
          )
            .bind(month)
            .all(),
          env.DB.prepare('SELECT * FROM poker_settings WHERE month = ?').bind(month).all(),
        ])
      : await Promise.all([
          env.DB.prepare(
            'SELECT * FROM poker_rankings ORDER BY month DESC, points DESC, updated_at ASC',
          ).all(),
          env.DB.prepare(
            'SELECT * FROM poker_entries ORDER BY created_at DESC LIMIT 200',
          ).all(),
          env.DB.prepare('SELECT * FROM poker_settings ORDER BY updated_at DESC').all(),
        ]);

    return jsonOk({
      rankings: (res.results ?? []).map((r) => mapRow(r as Record<string, unknown>)),
      entries: (entriesRes.results ?? []).map((r) => mapEntryRow(r as Record<string, unknown>)),
      settings: (settingsRes.results ?? []).map((r) => mapSettingRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '加载德扑排行榜失败', 500);
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    await ensurePokerTable(env.DB);
    const body = (await request.json()) as {
      type?: 'score' | 'settings';
      month?: string;
      sessionCode?: string;
      playerName?: string;
      rankLabel?: string;
      points?: number;
      mode?: 'add' | 'set';
      gamesDelta?: number;
      note?: string;
      reward1?: string;
      reward2?: string;
      reward3?: string;
      tickerDirection?: 'left' | 'right';
      tickerEnabled?: boolean;
    };

    if (body.type === 'settings') {
      const month = body.month?.trim();
      if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        return jsonError('请选择有效的月份（YYYY-MM）');
      }
      const nowIso = new Date().toISOString();
      const dir = body.tickerDirection === 'right' ? 'right' : 'left';
      const enabled = body.tickerEnabled === false ? 0 : 1;
      await env.DB.prepare(
        `INSERT INTO poker_settings (month, reward_1, reward_2, reward_3, ticker_direction, ticker_enabled, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(month) DO UPDATE SET
           reward_1 = excluded.reward_1,
           reward_2 = excluded.reward_2,
           reward_3 = excluded.reward_3,
           ticker_direction = excluded.ticker_direction,
           ticker_enabled = excluded.ticker_enabled,
           updated_at = excluded.updated_at`,
      )
        .bind(
          month,
          (body.reward1 ?? '').trim(),
          (body.reward2 ?? '').trim(),
          (body.reward3 ?? '').trim(),
          dir,
          enabled,
          nowIso,
        )
        .run();

      const saved = await env.DB.prepare('SELECT * FROM poker_settings WHERE month = ?')
        .bind(month)
        .first<Record<string, unknown>>();
      return jsonOk({ setting: mapSettingRow(saved!) });
    }

    const month = body.month?.trim();
    const playerName = body.playerName?.trim();
    const points = Number(body.points);
    const mode = body.mode === 'set' ? 'set' : 'add';
    const gamesDelta = Number.isFinite(Number(body.gamesDelta)) ? Number(body.gamesDelta) : 1;
    const now = new Date();
    const defaultSessionCode = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}01`;
    const sessionCode = body.sessionCode?.trim() || defaultSessionCode;
    const rankLabel = body.rankLabel?.trim() || null;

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

    const entryId = `pke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await env.DB.prepare(
      `INSERT INTO poker_entries (id, month, session_code, player_name, rank_label, points, mode, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        entryId,
        month,
        sessionCode,
        playerName,
        rankLabel,
        Number(points.toFixed(2)),
        mode,
        body.note?.trim() || null,
        nowIso,
      )
      .run();

    const createdEntry = await env.DB.prepare('SELECT * FROM poker_entries WHERE id = ?')
      .bind(entryId)
      .first<Record<string, unknown>>();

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
      return jsonOk({ record: mapRow(updated!), entry: mapEntryRow(createdEntry!) });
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
    return jsonOk({ record: mapRow(created!), entry: mapEntryRow(createdEntry!) });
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
    const entryId = url.searchParams.get('entryId');
    if (entryId) {
      const entry = await env.DB.prepare('SELECT * FROM poker_entries WHERE id = ?')
        .bind(entryId)
        .first<Record<string, unknown>>();
      if (!entry) {
        return jsonError('未找到该条积分录入记录', 404);
      }

      if (entry.mode !== 'set') {
        const ranking = await env.DB.prepare(
          'SELECT * FROM poker_rankings WHERE month = ? AND player_name = ? LIMIT 1',
        )
          .bind(String(entry.month), String(entry.player_name))
          .first<Record<string, unknown>>();

        if (ranking) {
          const nextPoints = Number((Number(ranking.points || 0) - Number(entry.points || 0)).toFixed(2));
          const nextGames = Number(ranking.games_played || 1) - 1;
          if (nextGames <= 0 && nextPoints <= 0) {
            await env.DB.prepare('DELETE FROM poker_rankings WHERE id = ?').bind(ranking.id).run();
          } else {
            await env.DB.prepare(
              'UPDATE poker_rankings SET points = ?, games_played = ?, updated_at = ? WHERE id = ?',
            )
              .bind(nextPoints, Math.max(1, nextGames), new Date().toISOString(), ranking.id)
              .run();
          }
        }
      }

      await env.DB.prepare('DELETE FROM poker_entries WHERE id = ?').bind(entryId).run();
      return jsonOk({ ok: true, reverted: true });
    }
    const id = url.searchParams.get('id');
    if (!id) return jsonError('缺少排名记录 ID');

    await env.DB.prepare('DELETE FROM poker_rankings WHERE id = ?').bind(id).run();
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '撤销或删除失败', 500);
  }
};
