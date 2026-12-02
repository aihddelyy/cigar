import { SaleUnit, StockInRecord } from '../../src/types';
import { Env, generateSeqNo, jsonError, jsonOk } from './_helpers';

interface StockInPayload {
  requestId?: string;
  productId: string;
  unit: SaleUnit;
  quantity: number;
  unitCost: number;
  humidorLocation: string;
  note?: string;
  operator: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as StockInPayload;
    const recordId = body.requestId?.trim() || `si-${Date.now()}`;
    const existing = await env.DB.prepare('SELECT * FROM stock_in_records WHERE id = ?')
      .bind(recordId)
      .first<Record<string, unknown>>();
    if (existing) {
      return jsonOk({
        record: {
          id: existing.id,
          batchNo: existing.batch_no,
          productId: existing.product_id,
          productName: existing.product_name,
          unit: existing.unit,
          quantityInput: existing.quantity_input,
          sticksAdded: existing.sticks_added,
          unitCost: existing.unit_cost,
          totalCost: existing.total_cost,
          humidorLocation: existing.humidor_location,
          operator: existing.operator,
          note: existing.note ?? undefined,
          createdAt: existing.created_at,
        },
        deduplicated: true,
      });
    }
    const prod = await env.DB.prepare('SELECT * FROM products WHERE id = ?')
      .bind(body.productId)
      .first<Record<string, unknown>>();

    if (!prod) return jsonError('请选择有效的雪茄商品');
    if (body.quantity <= 0) return jsonError('入库数量必须大于 0');
    if (body.unitCost < 0) return jsonError('进货单价不能为负数');

    const boxSize = Number(prod.box_size);
    const sticksAdded = body.unit === 'box' ? body.quantity * boxSize : body.quantity;
    const totalCost = Number((body.quantity * body.unitCost).toFixed(2));
    const unitCostPerStick =
      sticksAdded > 0 ? Number((totalCost / sticksAdded).toFixed(2)) : Number(prod.cost_price);

    const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM stock_in_records').first<{ cnt: number }>();
    const record: StockInRecord = {
      id: recordId,
      batchNo: generateSeqNo('IN', countRow?.cnt ?? 0),
      productId: String(prod.id),
      productName: String(prod.name),
      unit: body.unit,
      quantityInput: body.quantity,
      sticksAdded,
      unitCost: body.unitCost,
      totalCost,
      humidorLocation: body.humidorLocation.trim() || String(prod.humidor_location),
      operator: body.operator || '系统操作员',
      note: body.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    await env.DB.batch([
      env.DB.prepare(
        `UPDATE products
         SET stock_sticks = stock_sticks + ?,
             humidor_location = ?,
             cost_price = ?
         WHERE id = ?`,
      ).bind(
        sticksAdded,
        record.humidorLocation,
        unitCostPerStick > 0 ? unitCostPerStick : Number(prod.cost_price),
        prod.id,
      ),
      env.DB.prepare(
        `INSERT INTO stock_in_records (
          id, batch_no, product_id, product_name, unit, quantity_input, sticks_added,
          unit_cost, total_cost, humidor_location, operator, note, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        record.id,
        record.batchNo,
        record.productId,
        record.productName,
        record.unit,
        record.quantityInput,
        record.sticksAdded,
        record.unitCost,
        record.totalCost,
        record.humidorLocation,
        record.operator,
        record.note ?? null,
        record.createdAt,
      ),
    ]);

    return jsonOk({ record });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '入库失败', 500);
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return jsonError('缺少入库批次 ID');

    const record = await env.DB.prepare('SELECT * FROM stock_in_records WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!record) return jsonError('未找到该入库批次（可能已被撤销）', 404);

    const productId = String(record.product_id);
    const sticksAdded = Number(record.sticks_added || 0);
    const prod = await env.DB.prepare('SELECT id, name, stock_sticks, unit_label FROM products WHERE id = ?')
      .bind(productId)
      .first<Record<string, unknown>>();

    const stmts: D1PreparedStatement[] = [];
    if (prod) {
      const currentStock = Number(prod.stock_sticks || 0);
      if (currentStock < sticksAdded) {
        return jsonError(
          `「${prod.name}」当前库存（${currentStock} ${prod.unit_label}）不足以撤销该入库批次（${sticksAdded} ${prod.unit_label}），可能已有部分售出`,
        );
      }
      stmts.push(
        env.DB.prepare('UPDATE products SET stock_sticks = stock_sticks - ? WHERE id = ?').bind(
          sticksAdded,
          productId,
        ),
      );
    }

    stmts.push(env.DB.prepare('DELETE FROM stock_in_records WHERE id = ?').bind(id));
    await env.DB.batch(stmts);
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : '撤销入库批次失败', 500);
  }
};
