import { CigarCategory, CigarProduct } from '../../src/types';
import { Env, jsonError, jsonOk } from './_helpers';

interface ProductPayload {
  id?: string;
  action?: 'adjust_stock';
  stockSticks?: number;
  sku?: string;
  name?: string;
  englishName?: string;
  origin?: string;
  category?: CigarCategory;
  ringGauge?: number;
  lengthMm?: number;
  strength?: string;
  flavorNotes?: string;
  imageUrl?: string;
  humidorLocation?: string;
  costPrice?: number;
  stickPrice?: number;
  boxSize?: number;
  boxPrice?: number;
  lowStockThreshold?: number;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as ProductPayload;
    if (!body.name?.trim()) return jsonError('请输入商品名称');

    const category = body.category ?? 'classic_habano';
    const prod: CigarProduct = {
      id: `p-${Date.now()}`,
      sku: body.sku?.trim() || `CG-${Date.now().toString().slice(-5)}`,
      name: body.name.trim(),
      englishName: body.englishName?.trim() || body.name.trim(),
      origin: body.origin?.trim() || '经典 Habano',
      category,
      ringGauge: body.ringGauge ?? 50,
      lengthMm: body.lengthMm ?? 140,
      strength: body.strength?.trim() || '中等',
      flavorNotes: body.flavorNotes?.trim() || undefined,
      imageUrl: body.imageUrl?.trim() || undefined,
      humidorLocation: body.humidorLocation?.trim() || 'A-01',
      stockSticks: 0,
      lowStockThreshold: body.lowStockThreshold ?? 5,
      costPrice: body.costPrice ?? 0,
      stickPrice: body.stickPrice ?? 0,
      boxSize: Math.max(1, body.boxSize ?? 10),
      boxPrice: body.boxPrice ?? 0,
      unitLabel: category === 'spirits' ? '杯' : '支',
    };

    await env.DB.prepare(
      `INSERT INTO products (
        id, sku, name, english_name, origin, category, ring_gauge, length_mm,
        strength, flavor_notes, image_url, humidor_location, stock_sticks, low_stock_threshold,
        cost_price, stick_price, box_size, box_price, unit_label
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        prod.id,
        prod.sku,
        prod.name,
        prod.englishName,
        prod.origin,
        prod.category,
        prod.ringGauge,
        prod.lengthMm,
        prod.strength,
        prod.flavorNotes ?? null,
        prod.imageUrl ?? null,
        prod.humidorLocation,
        prod.stockSticks,
        prod.lowStockThreshold,
        prod.costPrice,
        prod.stickPrice,
        prod.boxSize,
        prod.boxPrice,
        prod.unitLabel,
      )
      .run();

    return jsonOk({ product: prod });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '创建商品失败', 500);
  }
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as ProductPayload;
    if (!body.id) return jsonError('缺少商品 ID');

    if (body.action === 'adjust_stock') {
      const safeStock = Math.max(0, Math.floor(body.stockSticks ?? 0));
      await env.DB.prepare('UPDATE products SET stock_sticks = ? WHERE id = ?')
        .bind(safeStock, body.id)
        .run();
      return jsonOk({ ok: true });
    }

    const category = body.category ?? 'classic_habano';
    const unitLabel = category === 'spirits' ? '杯' : '支';

    await env.DB.prepare(
      `UPDATE products
       SET sku = ?, name = ?, english_name = ?, origin = ?, category = ?,
           ring_gauge = ?, length_mm = ?, strength = ?, flavor_notes = ?, image_url = ?,
           humidor_location = ?, cost_price = ?, stick_price = ?,
           box_size = ?, box_price = ?, low_stock_threshold = ?, unit_label = ?
       WHERE id = ?`,
    )
      .bind(
        body.sku?.trim() || '',
        body.name?.trim() || '',
        body.englishName?.trim() || body.name?.trim() || '',
        body.origin?.trim() || '',
        category,
        body.ringGauge ?? 0,
        body.lengthMm ?? 0,
        body.strength?.trim() || '中等',
        body.flavorNotes?.trim() || null,
        body.imageUrl?.trim() || null,
        body.humidorLocation?.trim() || 'A-01',
        body.costPrice ?? 0,
        body.stickPrice ?? 0,
        Math.max(1, body.boxSize ?? 1),
        body.boxPrice ?? 0,
        body.lowStockThreshold ?? 5,
        unitLabel,
        body.id,
      )
      .run();

    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '更新商品失败', 500);
  }
};
