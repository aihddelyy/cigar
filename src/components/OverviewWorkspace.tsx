import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArchiveRestore,
  Calendar,
  Crown,
  Gift,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';
import { NavTab, PaymentMethod } from '../types';
import {
  formatCNY,
  formatCNYDecimal,
  formatDateTime,
  formatDiscountLabel,
  PAYMENT_METHOD_META,
} from '../utils/format';

interface OverviewWorkspaceProps {
  onNavigate: (tab: NavTab) => void;
}

type DateFilterMode = 'all' | 'day' | 'month';

function getLocalDateStr(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getLocalMonthStr(iso: string): string {
  return getLocalDateStr(iso).slice(0, 7);
}

export const OverviewWorkspace: React.FC<OverviewWorkspaceProps> = ({ onNavigate }) => {
  const { products, members, saleOrders, stockInRecords, resetDemoData } = useCigarStore();

  const todayStr = getLocalDateStr(new Date().toISOString());
  const thisMonthStr = todayStr.slice(0, 7);

  const [dateMode, setDateMode] = useState<DateFilterMode>('all');
  const [selectedDay, setSelectedDay] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(thisMonthStr);
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');

  const matchesTimeFilter = (iso: string): boolean => {
    if (dateMode === 'all') return true;
    if (dateMode === 'day') return getLocalDateStr(iso) === selectedDay;
    return getLocalMonthStr(iso) === selectedMonth;
  };

  const timeScopedOrders = useMemo(
    () => saleOrders.filter((o) => matchesTimeFilter(o.createdAt)),
    [saleOrders, dateMode, selectedDay, selectedMonth],
  );

  const timeScopedStockIns = useMemo(
    () => stockInRecords.filter((r) => matchesTimeFilter(r.createdAt)),
    [stockInRecords, dateMode, selectedDay, selectedMonth],
  );

  const totalSticks = products.reduce((sum, p) => sum + p.stockSticks, 0);
  const totalInventoryValue = products.reduce((sum, p) => sum + p.stockSticks * p.costPrice, 0);
  const totalSalesRevenue = timeScopedOrders.reduce((sum, o) => sum + o.finalAmount, 0);
  const totalCreditOutstanding = members.reduce((sum, m) => sum + m.creditTab, 0);
  const giftOriginalValue = timeScopedOrders
    .filter((o) => o.paymentMethod === 'gift')
    .reduce((sum, o) => sum + o.subtotal, 0);
  const lowStockProducts = products.filter((p) => p.stockSticks <= p.lowStockThreshold);

  const filteredOrders =
    paymentFilter === 'all'
      ? timeScopedOrders
      : timeScopedOrders.filter((o) => o.paymentMethod === paymentFilter);

  const periodLabel =
    dateMode === 'all'
      ? '全部时间'
      : dateMode === 'day'
        ? selectedDay
        : `${selectedMonth} 月`;

  return (
    <div className="p-4 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-ivory">
            经营概览与销售流水
          </h1>
          <p className="text-sm text-ash mt-0.5">
            实时汇总雪茄吧库存资产、会员挂账及各结算渠道营收
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('确定要恢复初始演示数据吗？当前本地修改将被重置。')) {
              resetDemoData();
            }
          }}
          className="self-start sm:self-auto px-3.5 py-2 rounded-lg bg-mahogany hover:bg-mahogany/80 border border-brass/20 text-xs text-ash hover:text-ivory flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>重置演示数据</span>
        </button>
      </div>

      {/* Date / Month Filter Bar */}
      <div className="p-3.5 rounded-xl bg-cedar border border-brass/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs text-ash mr-1">
            <Calendar className="w-3.5 h-3.5 text-brass" />
            统计周期：
          </span>
          {(
            [
              ['all', '全部时间'],
              ['day', '按日期'],
              ['month', '按月份'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setDateMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                dateMode === mode
                  ? 'bg-brass text-espresso border-brass font-semibold'
                  : 'bg-mahogany text-ash border-brass/15 hover:text-ivory'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {dateMode === 'day' && (
            <input
              type="date"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value || todayStr)}
              className="px-3 py-1.5 rounded-lg bg-mahogany border border-brass/25 text-xs font-mono text-ivory focus:outline-none focus:border-brass"
            />
          )}
          {dateMode === 'month' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value || thisMonthStr)}
              className="px-3 py-1.5 rounded-lg bg-mahogany border border-brass/25 text-xs font-mono text-ivory focus:outline-none focus:border-brass"
            />
          )}
          <span className="text-xs font-mono text-brass px-2 py-1 rounded bg-brass/10 border border-brass/20">
            {periodLabel}
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>实收营收 ({periodLabel})</span>
            <TrendingUp className="w-4 h-4 text-brass" />
          </div>
          <div className="mt-2 text-xl lg:text-2xl font-bold font-mono tabular-nums text-brass">
            {formatCNYDecimal(totalSalesRevenue)}
          </div>
          <div className="mt-1 text-xs text-ash">共 {timeScopedOrders.length} 笔成交账单</div>
        </div>

        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>养护柜当前总库存</span>
            <ArchiveRestore className="w-4 h-4 text-sage" />
          </div>
          <div className="mt-2 text-xl lg:text-2xl font-bold font-mono tabular-nums text-ivory">
            {totalSticks} <span className="text-sm font-normal text-ash">支/杯</span>
          </div>
          <div className="mt-1 text-xs text-ash">
            成本估值 {formatCNY(totalInventoryValue)} · 周期入库 {timeScopedStockIns.length} 批
          </div>
        </div>

        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>会员挂账待收</span>
            <Crown className="w-4 h-4 text-amber-aged" />
          </div>
          <div className="mt-2 text-xl lg:text-2xl font-bold font-mono tabular-nums text-amber-aged">
            {formatCNYDecimal(totalCreditOutstanding)}
          </div>
          <div className="mt-1 text-xs text-ash">
            {members.filter((m) => m.creditTab > 0).length} 位会员待核销
          </div>
        </div>

        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>招待赠送原值 ({periodLabel})</span>
            <Gift className="w-4 h-4 text-ivory/70" />
          </div>
          <div className="mt-2 text-xl lg:text-2xl font-bold font-mono tabular-nums text-ivory">
            {formatCNY(giftOriginalValue)}
          </div>
          <div className="mt-1 text-xs text-ash">
            低库存预警{' '}
            <span className={lowStockProducts.length > 0 ? 'text-crimson font-medium' : ''}>
              {lowStockProducts.length} 款
            </span>
          </div>
        </div>
      </div>

      {/* Low Stock Alert Strip */}
      {lowStockProducts.length > 0 && (
        <div className="p-4 rounded-xl bg-cedar border border-amber-aged/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-aged">
              <AlertTriangle className="w-4 h-4" />
              <span>低库存补货预警 ({lowStockProducts.length})</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('stockin')}
              className="text-xs text-brass hover:underline cursor-pointer"
            >
              前往入库登记 →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="px-3 py-2.5 rounded-lg bg-mahogany/70 border border-brass/10 flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-sm font-medium text-ivory truncate">{p.name}</div>
                  <div className="text-xs text-ash">
                    柜位 {p.humidorLocation} · 警戒线 {p.lowStockThreshold}
                    {p.unitLabel}
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold px-2 py-1 rounded bg-crimson/15 text-crimson border border-crimson/30 shrink-0">
                  余 {p.stockSticks} {p.unitLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sales Orders Table */}
      <div className="rounded-xl bg-cedar border border-brass/15 overflow-hidden">
        <div className="p-4 border-b border-brass/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ivory">
            销售账单流水 <span className="text-xs font-normal text-ash">({periodLabel})</span>
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', '全部'],
                ['cash', '现金结账'],
                ['member_balance', '会员扣款'],
                ['member_credit', '会员挂账'],
                ['gift', '赠送'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPaymentFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  paymentFilter === key
                    ? 'bg-brass text-espresso'
                    : 'bg-mahogany text-ash hover:text-ivory'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-brass/10">
          {filteredOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-ash">该周期内暂无符合条件的销售记录</div>
          ) : (
            filteredOrders.map((order) => {
              const meta = PAYMENT_METHOD_META[order.paymentMethod];
              return (
                <div
                  key={order.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-mahogany/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-brass font-semibold">
                        {order.orderNo}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border font-medium ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs text-ivory font-medium">{order.memberName}</span>
                      <span className="text-xs text-ash font-mono">
                        {formatDateTime(order.createdAt)}
                      </span>
                    </div>
                    <div className="text-xs text-ash truncate">
                      {order.items
                        .map(
                          (it) =>
                            `${it.productName} (${it.unit === 'box' ? '整盒' : '单支'}×${it.quantity})`,
                        )
                        .join(' · ')}
                    </div>
                    {order.note && <div className="text-xs text-brass/80">备注：{order.note}</div>}
                  </div>

                  <div className="flex items-center justify-between md:flex-col md:items-end gap-1 shrink-0">
                    <div className="font-mono tabular-nums text-base font-bold text-ivory">
                      {formatCNYDecimal(order.finalAmount)}
                    </div>
                    <div className="text-[11px] font-mono text-ash">
                      {order.paymentMethod === 'gift'
                        ? `原值 ${formatCNY(order.subtotal)} (全额赠送)`
                        : `原价 ${formatCNY(order.subtotal)} · ${formatDiscountLabel(order.discountPercent)}`}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
