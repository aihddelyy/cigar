import { INITIAL_MEMBERS, INITIAL_PRODUCTS, INITIAL_STAFF } from '../../src/data/seed';

export async function ensureSeeded(db: D1Database): Promise<void> {
  const prodCount = await db.prepare('SELECT COUNT(*) AS cnt FROM products').first<{ cnt: number }>();
  if ((prodCount?.cnt ?? 0) === 0) {
    const stmts = INITIAL_PRODUCTS.map((p) =>
      db
        .prepare(
          `INSERT INTO products (
            id, sku, name, english_name, origin, category, ring_gauge, length_mm,
            strength, flavor_notes, image_url, humidor_location, stock_sticks,
            low_stock_threshold, cost_price, stick_price, box_size, box_price, unit_label
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          p.id,
          p.sku,
          p.name,
          p.englishName,
          p.origin,
          p.category,
          p.ringGauge,
          p.lengthMm,
          p.strength,
          p.flavorNotes ?? null,
          p.imageUrl ?? null,
          p.humidorLocation,
          p.stockSticks,
          p.lowStockThreshold,
          p.costPrice,
          p.stickPrice,
          p.boxSize,
          p.boxPrice,
          p.unitLabel,
        ),
    );
    await db.batch(stmts);
  }

  const memberCount = await db.prepare('SELECT COUNT(*) AS cnt FROM members').first<{ cnt: number }>();
  if ((memberCount?.cnt ?? 0) === 0) {
    const stmts = INITIAL_MEMBERS.map((m) =>
      db
        .prepare(
          `INSERT INTO members (
            id, name, phone, tier, default_discount_percent, balance,
            credit_tab, credit_limit, locker_number, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          m.id,
          m.name,
          m.phone,
          m.tier,
          m.defaultDiscountPercent,
          m.balance,
          m.creditTab,
          m.creditLimit,
          m.lockerNumber ?? null,
          m.createdAt,
        ),
    );
    await db.batch(stmts);
  }

  const staffCount = await db.prepare('SELECT COUNT(*) AS cnt FROM staff').first<{ cnt: number }>();
  if ((staffCount?.cnt ?? 0) === 0) {
    const stmts = INITIAL_STAFF.map((s) =>
      db
        .prepare(
          `INSERT INTO staff (id, name, phone, role, pin, active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(s.id, s.name, s.phone, s.role, s.pin, s.active ? 1 : 0, s.createdAt),
    );
    await db.batch(stmts);
  }
}
