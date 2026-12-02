import React, { useMemo, useState } from 'react';
import { Download, Edit3, ImagePlus, PackageCheck, Search, X } from 'lucide-react';
import { NewProductInput, useCigarStore } from '../store/CigarStore';
import { CigarCategory, CigarProduct } from '../types';
import { downloadCsv } from '../utils/csv';
import { CATEGORY_LABELS, formatCNY } from '../utils/format';
import {
  compressImageFile,
  DEFAULT_CIGAR_IMAGE,
  getProductImageUrl,
} from '../utils/imageHelper';

export const InventoryWorkspace: React.FC = () => {
  const { products, adjustProductStock, updateProduct } = useCigarStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | CigarCategory>('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [adjustingProduct, setAdjustingProduct] = useState<CigarProduct | null>(null);
  const [adjustStockVal, setAdjustStockVal] = useState<number>(0);

  const [editingSkuProduct, setEditingSkuProduct] = useState<CigarProduct | null>(null);
  const [skuForm, setSkuForm] = useState<NewProductInput>({
    sku: '',
    name: '',
    englishName: '',
    origin: '经典 Habano',
    category: 'classic_habano',
    ringGauge: 50,
    lengthMm: 140,
    strength: '中等',
    flavorNotes: '',
    imageUrl: '',
    humidorLocation: 'A-01',
    costPrice: 0,
    stickPrice: 0,
    boxSize: 25,
    boxPrice: 0,
    lowStockThreshold: 10,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (onlyLowStock && p.stockSticks > p.lowStockThreshold) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.humidorLocation.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q)
      );
    });
  }, [products, category, onlyLowStock, search]);

  const openAdjust = (p: CigarProduct) => {
    setAdjustingProduct(p);
    setAdjustStockVal(p.stockSticks);
  };

  const openEditSku = (p: CigarProduct) => {
    setEditingSkuProduct(p);
    setSkuForm({
      sku: p.sku,
      name: p.name,
      englishName: p.englishName,
      origin: p.origin,
      category: p.category,
      ringGauge: p.ringGauge,
      lengthMm: p.lengthMm,
      strength: p.strength,
      flavorNotes: p.flavorNotes ?? '',
      imageUrl: p.imageUrl ?? '',
      humidorLocation: p.humidorLocation,
      costPrice: p.costPrice,
      stickPrice: p.stickPrice,
      boxSize: p.boxSize,
      boxPrice: p.boxPrice,
      lowStockThreshold: p.lowStockThreshold,
    });
  };

  const handleSaveAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;
    await adjustProductStock(adjustingProduct.id, adjustStockVal);
    setAdjustingProduct(null);
  };

  const handleSaveSku = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSkuProduct || !skuForm.name.trim()) return;
    await updateProduct(editingSkuProduct.id, skuForm);
    setEditingSkuProduct(null);
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-ivory">
            养护柜库存台账
          </h1>
          <p className="text-sm text-ash mt-0.5">
            实时盘点各养护柜余量、编辑雪茄 SKU 参数、售价与低库存预警线
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setOnlyLowStock((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
              onlyLowStock
                ? 'bg-amber-aged/20 text-amber-aged border-amber-aged/40'
                : 'bg-cedar text-ash border-brass/20 hover:text-ivory'
            }`}
          >
            仅看低库存预警
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              downloadCsv(
                `雪茄库存台账_${new Date().toISOString().slice(0, 10)}.csv`,
                [
                  'SKU',
                  '品名',
                  '英文名',
                  '分类',
                  '产地/系列',
                  '浓郁度',
                  '风味特色',
                  '养护柜',
                  '进货成本(元)',
                  '单支售价(元)',
                  '整盒支数',
                  '整盒售价(元)',
                  '当前库存',
                  '单位',
                  '预警阈值',
                ],
                filtered.map((p) => [
                  p.sku,
                  p.name,
                  p.englishName,
                  CATEGORY_LABELS[p.category],
                  p.origin,
                  p.strength,
                  p.flavorNotes ?? '',
                  p.humidorLocation,
                  p.costPrice,
                  p.stickPrice,
                  p.boxSize,
                  p.boxPrice,
                  p.stockSticks,
                  p.unitLabel,
                  p.lowStockThreshold,
                ]),
              )
            }
            className="px-3.5 py-2 rounded-xl bg-cedar hover:bg-brass/15 text-ash hover:text-brass border border-brass/20 text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出 CSV</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索品名、SKU、产地或养护柜号..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cedar border border-brass/20 text-sm text-ivory placeholder:text-ash/70 focus:outline-none focus:border-brass"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(Object.keys(CATEGORY_LABELS) as ('all' | CigarCategory)[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap border cursor-pointer ${
                category === cat
                  ? 'bg-brass text-espresso border-brass font-semibold'
                  : 'bg-cedar text-ash border-brass/15 hover:text-ivory'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-xl bg-cedar border border-brass/15 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-brass/15 text-[11px] uppercase tracking-wider text-ash">
              <th className="py-3.5 px-4 font-medium">品名 / SKU</th>
              <th className="py-3.5 px-4 font-medium">产地与规格</th>
              <th className="py-3.5 px-4 font-medium">养护柜</th>
              <th className="py-3.5 px-4 font-medium text-right">进货成本</th>
              <th className="py-3.5 px-4 font-medium text-right">单支 / 整盒售价</th>
              <th className="py-3.5 px-4 font-medium text-right">当前库存</th>
              <th className="py-3.5 px-4 font-medium text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brass/10 text-sm">
            {filtered.map((p) => {
              const isOut = p.stockSticks <= 0;
              const isLow = p.stockSticks > 0 && p.stockSticks <= p.lowStockThreshold;
              return (
                <tr key={p.id} className="hover:bg-mahogany/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={getProductImageUrl(p.imageUrl)}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_CIGAR_IMAGE;
                        }}
                        className="w-9 h-9 rounded-lg object-cover bg-espresso border border-brass/20 shrink-0"
                      />
                      <div>
                        <div className="font-medium text-ivory">{p.name}</div>
                        <div className="text-xs font-mono text-ash">{p.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ash">
                    {p.origin}
                    {p.ringGauge > 0 ? ` · 环径 ${p.ringGauge} · ${p.lengthMm}mm` : ' · 吧台酒饮'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-mahogany font-mono text-xs text-ivory">
                      {p.humidorLocation}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-ash">
                    {formatCNY(p.costPrice)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs">
                    <div className="text-brass font-semibold">{formatCNY(p.stickPrice)}</div>
                    {p.boxSize > 1 && (
                      <div className="text-ash">
                        盒({p.boxSize}): {formatCNY(p.boxPrice)}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span
                      className={`inline-block font-mono text-xs font-semibold px-2.5 py-1 rounded border ${
                        isOut
                          ? 'bg-crimson/15 text-crimson border-crimson/30'
                          : isLow
                            ? 'bg-amber-aged/15 text-amber-aged border-amber-aged/30'
                            : 'bg-sage/15 text-sage border-sage/30'
                      }`}
                    >
                      {p.stockSticks} {p.unitLabel}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditSku(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-brass/20 text-ash hover:text-brass border border-brass/15 text-xs flex items-center gap-1 cursor-pointer"
                        title="编辑 SKU 信息"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>编辑</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openAdjust(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-brass/20 text-ash hover:text-ivory border border-brass/15 text-xs flex items-center gap-1 cursor-pointer"
                        title="盘点调整库存"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>盘点</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {filtered.map((p) => {
          const isOut = p.stockSticks <= 0;
          const isLow = p.stockSticks > 0 && p.stockSticks <= p.lowStockThreshold;
          return (
            <div
              key={p.id}
              className="p-4 rounded-xl bg-cedar border border-brass/15 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-ivory">{p.name}</div>
                  <div className="text-xs text-ash font-mono mt-0.5">
                    {p.sku} · {p.origin} · 柜位 {p.humidorLocation}
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border shrink-0 ${
                    isOut
                      ? 'bg-crimson/15 text-crimson border-crimson/30'
                      : isLow
                        ? 'bg-amber-aged/15 text-amber-aged border-amber-aged/30'
                        : 'bg-sage/15 text-sage border-sage/30'
                  }`}
                >
                  {p.stockSticks} {p.unitLabel}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-brass/10 text-xs">
                <span className="font-mono text-ash">
                  成本 {formatCNY(p.costPrice)} · 售价{' '}
                  <strong className="text-brass">{formatCNY(p.stickPrice)}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditSku(p)}
                    className="px-3 py-1.5 rounded-lg bg-brass/15 border border-brass/30 text-brass font-medium"
                  >
                    编辑 SKU
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdjust(p)}
                    className="px-3 py-1.5 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                  >
                    盘点
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit SKU Modal */}
      {editingSkuProduct && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSku}
            className="w-full max-w-lg rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">编辑雪茄 / 饮品 SKU</h3>
              <button
                type="button"
                onClick={() => setEditingSkuProduct(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* Product Image Upload */}
              <div className="sm:col-span-2 flex items-center gap-3 p-3 rounded-xl bg-mahogany/70 border border-brass/15">
                <div className="w-14 h-14 rounded-lg bg-espresso border border-brass/25 overflow-hidden shrink-0">
                  <img
                    src={getProductImageUrl(skuForm.imageUrl)}
                    alt="商品预览"
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_CIGAR_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-ash">产品图片 / 品牌 Logo（未上传将使用默认图）</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-brass/15 hover:bg-brass text-brass hover:text-espresso border border-brass/30 font-medium inline-flex items-center gap-1 cursor-pointer transition-colors">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>上传 / 更换图片</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await compressImageFile(file);
                            setSkuForm((prev) => ({ ...prev, imageUrl: dataUrl }));
                          } catch {
                            // Ignore invalid image
                          }
                        }}
                      />
                    </label>
                    {skuForm.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setSkuForm({ ...skuForm, imageUrl: '' })}
                        className="px-2.5 py-1.5 rounded-lg bg-cedar text-ash hover:text-ivory border border-brass/15 cursor-pointer"
                      >
                        恢复默认图
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-ash">SKU 编码 *</label>
                <input
                  required
                  value={skuForm.sku}
                  onChange={(e) => setSkuForm({ ...skuForm, sku: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">中文品名 *</label>
                <input
                  required
                  value={skuForm.name}
                  onChange={(e) => setSkuForm({ ...skuForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">英文名称</label>
                <input
                  value={skuForm.englishName}
                  onChange={(e) => setSkuForm({ ...skuForm, englishName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">分类</label>
                <select
                  value={skuForm.category}
                  onChange={(e) =>
                    setSkuForm({ ...skuForm, category: e.target.value as CigarCategory })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                >
                  {(['classic_habano', 'hunter_series', 'regional_select', 'domestic_select', 'spirits'] as CigarCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-ash">产地</label>
                <input
                  value={skuForm.origin}
                  onChange={(e) => setSkuForm({ ...skuForm, origin: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">存放养护柜</label>
                <input
                  value={skuForm.humidorLocation}
                  onChange={(e) => setSkuForm({ ...skuForm, humidorLocation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">浓郁度</label>
                <input
                  value={skuForm.strength}
                  onChange={(e) => setSkuForm({ ...skuForm, strength: e.target.value })}
                  placeholder="如：淡醇、中等、浓郁、醇厚"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">风味特色</label>
                <input
                  value={skuForm.flavorNotes ?? ''}
                  onChange={(e) => setSkuForm({ ...skuForm, flavorNotes: e.target.value })}
                  placeholder="如：木质、咖啡"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">环径 (Ring Gauge)</label>
                <input
                  type="number"
                  min={0}
                  value={skuForm.ringGauge}
                  onChange={(e) =>
                    setSkuForm({ ...skuForm, ringGauge: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">长度 (mm)</label>
                <input
                  type="number"
                  min={0}
                  value={skuForm.lengthMm}
                  onChange={(e) =>
                    setSkuForm({ ...skuForm, lengthMm: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">单支进货参考价 (¥)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={skuForm.costPrice}
                  onChange={(e) =>
                    setSkuForm({ ...skuForm, costPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">单支零售价 (¥)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={skuForm.stickPrice}
                  onChange={(e) =>
                    setSkuForm({ ...skuForm, stickPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">整盒支数 (单品填 1)</label>
                <input
                  type="number"
                  min={1}
                  value={skuForm.boxSize}
                  onChange={(e) =>
                    setSkuForm({
                      ...skuForm,
                      boxSize: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">整盒零售价 (¥)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={skuForm.boxPrice}
                  onChange={(e) =>
                    setSkuForm({ ...skuForm, boxPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-ash">低库存预警阈值 ({editingSkuProduct.unitLabel})</label>
                <input
                  type="number"
                  min={0}
                  value={skuForm.lowStockThreshold}
                  onChange={(e) =>
                    setSkuForm({
                      ...skuForm,
                      lowStockThreshold: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer"
            >
              保存 SKU 修改
            </button>
          </form>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAdjust}
            className="w-full max-w-sm rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">库存盘点调整</h3>
              <button
                type="button"
                onClick={() => setAdjustingProduct(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-ash">
              商品：<strong className="text-ivory">{adjustingProduct.name}</strong>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">
                实盘库存数量 ({adjustingProduct.unitLabel})
              </label>
              <input
                type="number"
                min={0}
                value={adjustStockVal}
                onChange={(e) => setAdjustStockVal(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/25 font-mono text-base text-ivory"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer"
            >
              保存实盘库存
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
