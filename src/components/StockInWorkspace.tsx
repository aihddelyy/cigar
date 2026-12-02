import React, { useMemo, useState } from 'react';
import {
  ArchiveRestore,
  CheckCircle2,
  Download,
  ImagePlus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';
import { CigarCategory, SaleUnit, StockInRecord } from '../types';
import { downloadCsv } from '../utils/csv';
import { CATEGORY_LABELS, formatCNYDecimal, formatDateTime } from '../utils/format';
import {
  compressImageFile,
  DEFAULT_CIGAR_IMAGE,
  getProductImageUrl,
} from '../utils/imageHelper';

export const StockInWorkspace: React.FC = () => {
  const { products, stockInRecords, submitStockIn, cancelStockIn, createProduct } = useCigarStore();

  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id ?? '');
  const [unit, setUnit] = useState<SaleUnit>('box');
  const [quantity, setQuantity] = useState<number>(1);
  const [unitCost, setUnitCost] = useState<number>(
    products[0] ? products[0].costPrice * products[0].boxSize : 0,
  );
  const [humidorLocation, setHumidorLocation] = useState<string>(
    products[0]?.humidorLocation ?? 'A-02',
  );
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isSubmittingStockIn, setIsSubmittingStockIn] = useState(false);
  const [cancelBatchTarget, setCancelBatchTarget] = useState<StockInRecord | null>(null);
  const [isCancellingBatch, setIsCancellingBatch] = useState(false);

  const [newSkuModalOpen, setNewSkuModalOpen] = useState(false);
  const [newSkuForm, setNewSkuForm] = useState({
    sku: '',
    name: '',
    englishName: '',
    origin: '经典 Habano',
    category: 'classic_habano' as CigarCategory,
    ringGauge: 50,
    lengthMm: 140,
    strength: '中等',
    flavorNotes: '',
    imageUrl: '',
    humidorLocation: 'A-01',
    costPrice: 250,
    stickPrice: 380,
    boxSize: 25,
    boxPrice: 9000,
    lowStockThreshold: 10,
  });

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  const handleSelectProduct = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (prod) {
      setHumidorLocation(prod.humidorLocation);
      const nextUnit: SaleUnit = prod.boxSize > 1 ? unit : 'stick';
      setUnit(nextUnit);
      setUnitCost(nextUnit === 'box' ? prod.costPrice * prod.boxSize : prod.costPrice);
    }
  };

  const handleUnitChange = (nextUnit: SaleUnit) => {
    setUnit(nextUnit);
    if (selectedProduct) {
      setUnitCost(
        nextUnit === 'box'
          ? selectedProduct.costPrice * selectedProduct.boxSize
          : selectedProduct.costPrice,
      );
    }
  };

  const sticksToAdd = selectedProduct
    ? unit === 'box'
      ? quantity * selectedProduct.boxSize
      : quantity
    : 0;
  const totalCost = Number((quantity * unitCost).toFixed(2));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingStockIn) return;
    setFeedback(null);
    setIsSubmittingStockIn(true);
    try {
      const res = await submitStockIn({
        productId: selectedProductId,
        unit,
        quantity,
        unitCost,
        humidorLocation,
        note,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setNote('');
      setFeedback({
        type: 'ok',
        text: `入库成功！批次号 ${res.record.batchNo}，已增加 ${res.record.sticksAdded} ${selectedProduct?.unitLabel ?? '支'}至 ${res.record.humidorLocation}`,
      });
    } finally {
      setIsSubmittingStockIn(false);
    }
  };

  const handleCreateSku = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkuForm.name.trim()) return;
    const created = await createProduct(newSkuForm);
    setNewSkuModalOpen(false);
    setSelectedProductId(created.id);
    setHumidorLocation(created.humidorLocation);
    const nextUnit: SaleUnit = created.boxSize > 1 ? 'box' : 'stick';
    setUnit(nextUnit);
    setUnitCost(nextUnit === 'box' ? created.costPrice * created.boxSize : created.costPrice);
  };

  const confirmCancelBatch = async () => {
    if (!cancelBatchTarget || isCancellingBatch) return;
    setFeedback(null);
    setIsCancellingBatch(true);
    try {
      const res = await cancelStockIn(cancelBatchTarget.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error ?? '撤销入库批次失败' });
        setCancelBatchTarget(null);
        return;
      }
      setFeedback({
        type: 'ok',
        text: `入库批次 ${cancelBatchTarget.batchNo} 已撤销，已从库存中扣回 ${cancelBatchTarget.sticksAdded} 支`,
      });
      setCancelBatchTarget(null);
    } finally {
      setIsCancellingBatch(false);
    }
  };

  const exportStockInCsv = () => {
    downloadCsv(
      `雪茄入库批次台账_${new Date().toISOString().slice(0, 10)}.csv`,
      ['批次号', '商品名称', '入库单位', '入库数量', '折合支数', '单价(元)', '总成本(元)', '养护柜', '操作人', '备注', '入库时间'],
      stockInRecords.map((r) => [
        r.batchNo,
        r.productName,
        r.unit === 'box' ? '整盒' : '单支',
        r.quantityInput,
        r.sticksAdded,
        r.unitCost,
        r.totalCost,
        r.humidorLocation,
        r.operator,
        r.note ?? '',
        formatDateTime(r.createdAt),
      ]),
    );
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-ivory">
            雪茄入库登记与批次台账
          </h1>
          <p className="text-sm text-ash mt-0.5">
            录入新采购批次、分配养护柜位置并自动更新库存与加权成本
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewSkuModalOpen(true)}
          className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-mahogany hover:bg-mahogany/80 border border-brass/30 text-xs font-semibold text-brass flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>新增雪茄 SKU</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Stock-In Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-5 rounded-xl bg-cedar border border-brass/20 space-y-4 self-start"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-ivory pb-2 border-b border-brass/10">
            <ArchiveRestore className="w-4 h-4 text-brass" />
            <span>新批次入库单</span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">选择雪茄品名 / SKU</label>
            <select
              value={selectedProductId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-sm text-ivory focus:outline-none focus:border-brass"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.origin} · 余 {p.stockSticks}
                  {p.unitLabel})
                </option>
              ))}
            </select>
            {selectedProduct && (
              <div className="text-[11px] text-ash font-mono pt-0.5">
                SKU: {selectedProduct.sku} ·{' '}
                {selectedProduct.ringGauge > 0
                  ? `环径 ${selectedProduct.ringGauge} · ${selectedProduct.lengthMm}mm`
                  : '配饮/酒水'}
              </div>
            )}
          </div>

          {/* Unit Toggle */}
          {selectedProduct && selectedProduct.boxSize > 1 && (
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">入库计量单位</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUnitChange('stick')}
                  className={`py-2.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    unit === 'stick'
                      ? 'bg-brass text-espresso border-brass font-semibold'
                      : 'bg-mahogany text-ash border-brass/15'
                  }`}
                >
                  单{selectedProduct.unitLabel}入库
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitChange('box')}
                  className={`py-2.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    unit === 'box'
                      ? 'bg-brass text-espresso border-brass font-semibold'
                      : 'bg-mahogany text-ash border-brass/15'
                  }`}
                >
                  整盒入库 ({selectedProduct.boxSize}支/盒)
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">
                入库数量 ({unit === 'box' ? '盒' : selectedProduct?.unitLabel ?? '支'})
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-sm font-mono text-ivory focus:outline-none focus:border-brass"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-ash">
                进货单价 (¥/{unit === 'box' ? '盒' : selectedProduct?.unitLabel ?? '支'})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-sm font-mono text-ivory focus:outline-none focus:border-brass"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">存放养护柜位置</label>
            <input
              type="text"
              value={humidorLocation}
              onChange={(e) => setHumidorLocation(e.target.value)}
              placeholder="例如：A-02"
              className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-sm text-ivory focus:outline-none focus:border-brass"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">批次备注（可选）</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="如：原厂防伪封条完好、2024陈年批"
              className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/20 text-sm text-ivory focus:outline-none focus:border-brass"
            />
          </div>

          {/* Summary Strip */}
          <div className="p-3 rounded-lg bg-mahogany/70 border border-brass/15 flex items-center justify-between text-xs">
            <span className="text-ash">
              折合入库 <strong className="text-ivory font-mono">{sticksToAdd}</strong>{' '}
              {selectedProduct?.unitLabel ?? '支'}
            </span>
            <span className="text-ash">
              进货总额{' '}
              <strong className="text-brass font-mono text-sm">
                {formatCNYDecimal(totalCost)}
              </strong>
            </span>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-lg text-xs border flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-sage/15 border-sage/35 text-sage'
                  : 'bg-crimson/15 border-crimson/35 text-crimson'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmittingStockIn}
            className="w-full py-3 rounded-xl bg-brass hover:bg-brass-light text-espresso text-sm font-bold cursor-pointer transition-colors disabled:opacity-45"
          >
            {isSubmittingStockIn ? '正在入库同步...' : '确认入库并更新库存'}
          </button>
        </form>

        {/* Right: Batch History */}
        <div className="lg:col-span-7 rounded-xl bg-cedar border border-brass/15 overflow-hidden">
          <div className="p-4 border-b border-brass/15 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ivory">近期入库批次台账</h2>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono text-ash">共 {stockInRecords.length} 笔</span>
              <button
                type="button"
                disabled={stockInRecords.length === 0}
                onClick={exportStockInCsv}
                className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-brass/15 text-ash hover:text-brass border border-brass/20 text-xs font-medium flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出 CSV</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-brass/10">
            {stockInRecords.length === 0 ? (
              <div className="p-8 text-center text-sm text-ash">暂无入库批次记录</div>
            ) : (
              stockInRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-mahogany/40"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brass">
                        {rec.batchNo}
                      </span>
                      <span className="text-sm font-medium text-ivory">{rec.productName}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-mahogany text-ash font-mono">
                        柜位 {rec.humidorLocation}
                      </span>
                    </div>
                    <div className="text-xs text-ash">
                      {formatDateTime(rec.createdAt)} · 操作人：{rec.operator}
                      {rec.note ? ` · ${rec.note}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-left sm:text-right">
                      <span className="block font-mono text-sm font-semibold text-sage">
                        +{rec.sticksAdded} 支
                      </span>
                      <span className="block font-mono text-xs text-ash">
                        成本 {formatCNYDecimal(rec.totalCost)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCancelBatchTarget(rec)}
                      className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 hover:border-crimson/40 text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>撤销</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Cancel Stock-In Batch Confirmation Modal */}
      {cancelBatchTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-cedar border border-crimson/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-crimson/15 border border-crimson/35 flex items-center justify-center text-crimson shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-ivory">确认撤销入库批次？</h3>
                  <p className="text-xs font-mono text-brass mt-0.5">{cancelBatchTarget.batchNo}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelBatchTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 rounded-xl bg-mahogany/70 border border-brass/15 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ash">商品名称</span>
                <span className="text-ivory font-medium">{cancelBatchTarget.productName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">入库数量</span>
                <span className="font-mono font-bold text-sage">
                  +{cancelBatchTarget.sticksAdded} 支
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">进货成本</span>
                <span className="font-mono text-ivory">
                  {formatCNYDecimal(cancelBatchTarget.totalCost)}
                </span>
              </div>
            </div>
            <p className="text-xs text-ash leading-relaxed">
              撤销后将从商品当前库存中扣回 {cancelBatchTarget.sticksAdded} 支，并移除此条入库批次记录。
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isCancellingBatch}
                onClick={() => setCancelBatchTarget(null)}
                className="py-2.5 rounded-xl bg-mahogany hover:bg-espresso border border-brass/20 text-xs font-semibold text-ivory cursor-pointer disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                disabled={isCancellingBatch}
                onClick={() => void confirmCancelBatch()}
                className="py-2.5 rounded-xl bg-crimson hover:bg-crimson/90 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isCancellingBatch ? '正在撤销...' : '确认撤销'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New SKU Modal */}
      {newSkuModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSku}
            className="w-full max-w-lg rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">新增雪茄 / 饮品 SKU</h3>
              <button
                type="button"
                onClick={() => setNewSkuModalOpen(false)}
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
                    src={getProductImageUrl(newSkuForm.imageUrl)}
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
                      <span>上传图片</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await compressImageFile(file);
                            setNewSkuForm((prev) => ({ ...prev, imageUrl: dataUrl }));
                          } catch {
                            // Ignore invalid image
                          }
                        }}
                      />
                    </label>
                    {newSkuForm.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setNewSkuForm({ ...newSkuForm, imageUrl: '' })}
                        className="px-2.5 py-1.5 rounded-lg bg-cedar text-ash hover:text-ivory border border-brass/15 cursor-pointer"
                      >
                        恢复默认图
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-ash">中文品名 *</label>
                <input
                  required
                  value={newSkuForm.name}
                  onChange={(e) => setNewSkuForm({ ...newSkuForm, name: e.target.value })}
                  placeholder="如：高希霸 世纪6号"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">英文名称</label>
                <input
                  value={newSkuForm.englishName}
                  onChange={(e) => setNewSkuForm({ ...newSkuForm, englishName: e.target.value })}
                  placeholder="Cohiba Siglo VI"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">分类</label>
                <select
                  value={newSkuForm.category}
                  onChange={(e) =>
                    setNewSkuForm({ ...newSkuForm, category: e.target.value as CigarCategory })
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
                  value={newSkuForm.origin}
                  onChange={(e) => setNewSkuForm({ ...newSkuForm, origin: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">浓郁度</label>
                <input
                  value={newSkuForm.strength}
                  onChange={(e) => setNewSkuForm({ ...newSkuForm, strength: e.target.value })}
                  placeholder="如：淡醇、中等、浓郁"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">风味特色</label>
                <input
                  value={newSkuForm.flavorNotes}
                  onChange={(e) => setNewSkuForm({ ...newSkuForm, flavorNotes: e.target.value })}
                  placeholder="如：木质、咖啡"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">单支进货参考价 (¥)</label>
                <input
                  type="number"
                  min={0}
                  value={newSkuForm.costPrice}
                  onChange={(e) =>
                    setNewSkuForm({ ...newSkuForm, costPrice: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">单支零售价 (¥)</label>
                <input
                  type="number"
                  min={0}
                  value={newSkuForm.stickPrice}
                  onChange={(e) =>
                    setNewSkuForm({ ...newSkuForm, stickPrice: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">整盒支数 (单品填1)</label>
                <input
                  type="number"
                  min={1}
                  value={newSkuForm.boxSize}
                  onChange={(e) =>
                    setNewSkuForm({ ...newSkuForm, boxSize: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">整盒零售价 (¥)</label>
                <input
                  type="number"
                  min={0}
                  value={newSkuForm.boxPrice}
                  onChange={(e) =>
                    setNewSkuForm({ ...newSkuForm, boxPrice: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer"
            >
              创建 SKU 并用于入库
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
