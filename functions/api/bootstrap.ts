import { Env, jsonError, jsonOk } from './_helpers';
import { ensureSeeded } from './_seed';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    await ensureSeeded(env.DB);
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS poker_rankings (
        id TEXT PRIMARY KEY,
        month TEXT NOT NULL,
        player_name TEXT NOT NULL,
        points REAL NOT NULL DEFAULT 0,
        games_played INTEGER NOT NULL DEFAULT 1,
        note TEXT,
        updated_at TEXT NOT NULL
      )`,
    ).run();
    await env.DB.prepare(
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
    ).run();
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS poker_settings (
        month TEXT PRIMARY KEY,
        reward_1 TEXT NOT NULL DEFAULT '',
        reward_2 TEXT NOT NULL DEFAULT '',
        reward_3 TEXT NOT NULL DEFAULT '',
        ticker_direction TEXT NOT NULL DEFAULT 'left',
        ticker_enabled INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      )`,
    ).run();

    const [
      productsRes,
      membersRes,
      staffRes,
      ordersRes,
      stockInRes,
      ledgerRes,
      heldRes,
      pokerRes,
      pokerEntriesRes,
      pokerSettingsRes,
    ] = await Promise.all([
      env.DB.prepare('SELECT * FROM products ORDER BY rowid ASC').all(),
      env.DB.prepare('SELECT * FROM members ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM staff ORDER BY created_at ASC').all(),
      env.DB.prepare('SELECT * FROM sale_orders ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM stock_in_records ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM member_ledger_records ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM held_orders ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM poker_rankings ORDER BY month DESC, points DESC, updated_at ASC').all(),
      env.DB.prepare('SELECT * FROM poker_entries ORDER BY created_at DESC LIMIT 200').all(),
      env.DB.prepare('SELECT * FROM poker_settings ORDER BY updated_at DESC').all(),
    ]);

    const products = (productsRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      sku: r.sku,
      name: r.name,
      englishName: r.english_name,
      origin: r.origin,
      category: r.category,
      ringGauge: r.ring_gauge,
      lengthMm: r.length_mm,
      strength: r.strength,
      flavorNotes: r.flavor_notes ?? undefined,
      imageUrl: r.image_url ?? undefined,
      humidorLocation: r.humidor_location,
      stockSticks: r.stock_sticks,
      lowStockThreshold: r.low_stock_threshold,
      costPrice: r.cost_price,
      stickPrice: r.stick_price,
      boxSize: r.box_size,
      boxPrice: r.box_price,
      unitLabel: r.unit_label,
    }));

    const members = (membersRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      tier: r.tier,
      defaultDiscountPercent: r.default_discount_percent,
      balance: r.balance,
      creditTab: r.credit_tab,
      creditLimit: r.credit_limit,
      lockerNumber: r.locker_number ?? undefined,
      createdAt: r.created_at,
    }));

    const staffList = (staffRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      role: r.role,
      pin: r.pin,
      active: Boolean(r.active),
      createdAt: r.created_at,
    }));

    const saleOrders = (ordersRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      orderNo: r.order_no,
      memberId: r.member_id ?? null,
      memberName: r.member_name,
      items: JSON.parse(String(r.items_json || '[]')),
      subtotal: r.subtotal,
      discountPercent: r.discount_percent,
      discountAmount: r.discount_amount,
      finalAmount: r.final_amount,
      paymentMethod: r.payment_method,
      note: r.note ?? undefined,
      operator: r.operator,
      createdAt: r.created_at,
    }));

    const stockInRecords = (stockInRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      batchNo: r.batch_no,
      productId: r.product_id,
      productName: r.product_name,
      unit: r.unit,
      quantityInput: r.quantity_input,
      sticksAdded: r.sticks_added,
      unitCost: r.unit_cost,
      totalCost: r.total_cost,
      humidorLocation: r.humidor_location,
      operator: r.operator,
      note: r.note ?? undefined,
      createdAt: r.created_at,
    }));

    const ledgerRecords = (ledgerRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      memberId: r.member_id,
      memberName: r.member_name,
      type: r.type,
      amount: r.amount,
      note: r.note ?? undefined,
      operator: r.operator,
      createdAt: r.created_at,
    }));

    const heldOrders = (heldRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      label: r.label,
      memberId: r.member_id ?? null,
      discountPercent: r.discount_percent,
      paymentMethod: r.payment_method,
      items: JSON.parse(String(r.items_json || '[]')),
      createdAt: r.created_at,
    }));

    const pokerRankings = (pokerRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      month: r.month,
      playerName: r.player_name,
      points: Number(r.points || 0),
      gamesPlayed: Number(r.games_played || 1),
      note: r.note ?? undefined,
      updatedAt: r.updated_at,
    }));

    const pokerEntries = (pokerEntriesRes.results ?? []).map((r: Record<string, unknown>) => ({
      id: r.id,
      month: r.month,
      sessionCode: r.session_code,
      playerName: r.player_name,
      rankLabel: r.rank_label ?? undefined,
      points: Number(r.points || 0),
      mode: r.mode === 'set' ? 'set' : 'add',
      note: r.note ?? undefined,
      createdAt: r.created_at,
    }));

    const pokerSettings = (pokerSettingsRes.results ?? []).map((r: Record<string, unknown>) => ({
      month: String(r.month),
      reward1: String(r.reward_1 || ''),
      reward2: String(r.reward_2 || ''),
      reward3: String(r.reward_3 || ''),
      tickerDirection: r.ticker_direction === 'right' ? 'right' : 'left',
      tickerEnabled: Number(r.ticker_enabled ?? 1) !== 0,
      updatedAt: String(r.updated_at),
    }));

    return jsonOk({
      products,
      members,
      staffList,
      saleOrders,
      stockInRecords,
      ledgerRecords,
      heldOrders,
      pokerRankings,
      pokerEntries,
      pokerSettings,
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '加载云端数据失败', 500);
  }
};
