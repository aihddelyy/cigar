import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArchiveRestore,
  Calendar,
  CheckCircle2,
  Crown,
  Download,
  Gift,
  ReceiptText,
  RotateCcw,
  Search,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';
import { MemberLedgerRecord, NavTab, PaymentMethod, SaleOrder } from '../types';
import { downloadCsv } from '../utils/csv';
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
type QueryTab = 'orders' | 'recharges';
type LedgerTypeFilter = 'all' | MemberLedgerRecord['type'];

const LEDGER_TYPE_META: Record<
  MemberLedgerRecord['type'],
  { label: string; badgeClass: string; sign: '+' | '-' }
> = {
  topup: {
    label: '会员充值',
    badgeClass: 'bg-sage/15 text-sage border-sage/30',
    sign: '+',
  },
  repay_cash: {
    label: '现金还挂账',
    badgeClass: 'bg-brass/15 text-brass border-brass/30',
    sign: '+',
  },
  repay_balance: {
    label: '余额抵挂账',
    badgeClass: 'bg-brass/15 text-brass border-brass/30',
    sign: '+',
  },
  consume_balance: {
    label: '储值消费',
    badgeClass: 'bg-ivory/10 text-ivory/80 border-ivory/20',
    sign: '-',
  },
  credit_charge: {
    label: '新增挂账',
    badgeClass: 'bg-amber-aged/15 text-amber-aged border-amber-aged/30',
    sign: '+',
  },
  refund: {
    label: '撤销冲正',
    badgeClass: 'bg-crimson/15 text-crimson border-crimson/30',
    sign: '+',
  },
  adjust_balance: {
    label: '余额调整',
    badgeClass: 'bg-brass/15 text-brass border-brass/30',
    sign: '+',
  },
};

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
  const { products, members, saleOrders, stockInRecords, ledgerRecords, cancelOrder, cancelTopUp } =
    useCigarStore();

  const todayStr = getLocalDateStr(new Date().toISOString());
  const thisMonthStr = todayStr.slice(0, 7);

  const [dateMode, setDateMode] = useState<DateFilterMode>('day');
  const [selectedDay, setSelectedDay] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(thisMonthStr);

  const [queryTab, setQueryTab] = useState<QueryTab>('orders');
  const [orderSearch, setOrderSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [selectedOrder, setSelectedOrder] = useState<SaleOrder | null>(null);
  const [cancelTargetOrder, setCancelTargetOrder] = useState<SaleOrder | null>(null);
  const [cancelTargetTopUp, setCancelTargetTopUp] = useState<MemberLedgerRecord | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const confirmCancelTopUp = async () => {
    if (!cancelTargetTopUp || isCancelling) return;
    setCancelFeedback(null);
    setIsCancelling(true);
    const res = await cancelTopUp(cancelTargetTopUp.id);
    setIsCancelling(false);
    if (!res.ok) {
      setCancelFeedback({ type: 'err', text: res.error ?? '撤销充值失败' });
      setCancelTargetTopUp(null);
      return;
    }
    setCancelFeedback({
      type: 'ok',
      text: `已撤销「${cancelTargetTopUp.memberName}」的充值记录（${formatCNYDecimal(cancelTargetTopUp.amount)}），储值余额已扣回`,
    });
    setCancelTargetTopUp(null);
  };

  const confirmCancelOrder = async () => {
    if (!cancelTargetOrder || isCancelling) return;
    setCancelFeedback(null);
    setIsCancelling(true);
    const res = await cancelOrder(cancelTargetOrder.id);
    setIsCancelling(false);
    if (!res.ok) {
      setCancelFeedback({ type: 'err', text: res.error ?? '撤销失败' });
      setCancelTargetOrder(null);
      return;
    }
    if (selectedOrder?.id === cancelTargetOrder.id) {
      setSelectedOrder(null);
    }
    setCancelFeedback({
      type: 'ok',
      text: `订单 ${cancelTargetOrder.orderNo} 已撤销，库存与会员账务已自动冲正退回`,
    });
    setCancelTargetOrder(null);
  };

  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<LedgerTypeFilter>('all');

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

  const timeScopedLedger = useMemo(
    () => ledgerRecords.filter((r) => matchesTimeFilter(r.createdAt)),
    [ledgerRecords, dateMode, selectedDay, selectedMonth],
  );

  const totalSticks = products.reduce((sum, p) => sum + p.stockSticks, 0);
  const totalInventoryValue = products.reduce((sum, p) => sum + p.stockSticks * p.costPrice, 0);

  const cashOrders = timeScopedOrders.filter((o) => o.paymentMethod === 'cash');
  const balanceOrders = timeScopedOrders.filter((o) => o.paymentMethod === 'member_balance');
  const creditOrders = timeScopedOrders.filter((o) => o.paymentMethod === 'member_credit');
  const giftOrders = timeScopedOrders.filter((o) => o.paymentMethod === 'gift');

  const cashRevenue = cashOrders.reduce((sum, o) => sum + o.finalAmount, 0);
  const repayCashRecords = timeScopedLedger.filter((r) => r.type === 'repay_cash');
  const repayCashRevenue = repayCashRecords.reduce((sum, r) => sum + r.amount, 0);
  const totalCashInflow = cashRevenue + repayCashRevenue;

  const balanceDeductRevenue = balanceOrders.reduce((sum, o) => sum + o.finalAmount, 0);
  const creditChargeRevenue = creditOrders.reduce((sum, o) => sum + o.finalAmount, 0);
  const totalSalesRevenue = cashRevenue + balanceDeductRevenue + creditChargeRevenue;

  const totalCreditOutstanding = members.reduce((sum, m) => sum + m.creditTab, 0);
  const giftOriginalValue = giftOrders.reduce((sum, o) => sum + o.subtotal, 0);
  const totalTopUpInPeriod = timeScopedLedger
    .filter((r) => r.type === 'topup')
    .reduce((sum, r) => sum + r.amount, 0);
  const lowStockProducts = products.filter((p) => p.stockSticks <= p.lowStockThreshold);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return timeScopedOrders.filter((o) => {
      if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
      if (!q) return true;
      return (
        o.orderNo.toLowerCase().includes(q) ||
        o.memberName.toLowerCase().includes(q) ||
        o.operator.toLowerCase().includes(q) ||
        (o.note?.toLowerCase().includes(q) ?? false) ||
        o.items.some((it) => it.productName.toLowerCase().includes(q))
      );
    });
  }, [timeScopedOrders, paymentFilter, orderSearch]);

  const filteredLedger = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return timeScopedLedger.filter((r) => {
      if (ledgerTypeFilter !== 'all' && r.type !== ledgerTypeFilter) return false;
      if (!q) return true;
      return (
        r.memberName.toLowerCase().includes(q) ||
        r.operator.toLowerCase().includes(q) ||
        (r.note?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [timeScopedLedger, ledgerTypeFilter, ledgerSearch]);

  const periodLabel =
    dateMode === 'all'
      ? '全部时间'
      : dateMode === 'day'
        ? selectedDay
        : `${selectedMonth} 月`;

  return (
    <div className="p-4 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-ivory">
          经营概览与记录查询
        </h1>
        <p className="text-sm text-ash mt-0.5">
          实时汇总雪茄吧库存资产、会员挂账，并支持按日期/月份查询销售订单与会员充值记录
        </p>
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

      {/* Channel Revenue Breakdown (Cash / Balance / Credit) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4">
        <div className="p-4 rounded-xl bg-cedar border border-sage/25">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>现金实收 ({periodLabel})</span>
            <span className="px-2 py-0.5 rounded bg-sage/15 text-sage border border-sage/30 text-[11px]">
              含核销收现
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-sage">
            {formatCNYDecimal(totalCashInflow)}
          </div>
          <div className="mt-1 text-xs text-ash">
            销售现金 {formatCNY(cashRevenue)} ({cashOrders.length}笔) + 核销挂账收现{' '}
            {formatCNY(repayCashRevenue)} ({repayCashRecords.length}笔)
          </div>
        </div>

        <div className="p-4 rounded-xl bg-cedar border border-brass/25">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>会员余额扣减 ({periodLabel})</span>
            <span className="px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30 text-[11px]">
              储值扣款
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-brass">
            {formatCNYDecimal(balanceDeductRevenue)}
          </div>
          <div className="mt-1 text-xs text-ash">共 {balanceOrders.length} 笔会员扣款</div>
        </div>

        <div className="p-4 rounded-xl bg-cedar border border-amber-aged/25">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>会员挂账 ({periodLabel})</span>
            <span className="px-2 py-0.5 rounded bg-amber-aged/15 text-amber-aged border border-amber-aged/30 text-[11px]">
              签单挂账
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-aged">
            {formatCNYDecimal(creditChargeRevenue)}
          </div>
          <div className="mt-1 text-xs text-ash">共 {creditOrders.length} 笔会员挂账</div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>销售合计 ({periodLabel})</span>
            <TrendingUp className="w-4 h-4 text-brass" />
          </div>
          <div className="mt-2 text-xl lg:text-2xl font-bold font-mono tabular-nums text-ivory">
            {formatCNYDecimal(totalSalesRevenue)}
          </div>
          <div className="mt-1 text-xs text-ash">
            共 {timeScopedOrders.length} 笔 · 会员充值 {formatCNY(totalTopUpInPeriod)}
          </div>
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

      {/* Query Switcher + Records Section */}
      <div className="rounded-xl bg-cedar border border-brass/15 overflow-hidden">
        {/* Query Tabs */}
        <div className="p-4 border-b border-brass/15 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQueryTab('orders')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                queryTab === 'orders'
                  ? 'bg-brass text-espresso border-brass'
                  : 'bg-mahogany text-ash border-brass/15 hover:text-ivory'
              }`}
            >
              <ReceiptText className="w-4 h-4" />
              <span>销售订单查询 ({filteredOrders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setQueryTab('recharges')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                queryTab === 'recharges'
                  ? 'bg-brass text-espresso border-brass'
                  : 'bg-mahogany text-ash border-brass/15 hover:text-ivory'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>会员充值与资金记录 ({filteredLedger.length})</span>
            </button>
            <button
              type="button"
              disabled={queryTab === 'orders' ? filteredOrders.length === 0 : filteredLedger.length === 0}
              onClick={() => {
                if (queryTab === 'orders') {
                  downloadCsv(
                    `销售订单明细_${periodLabel}.csv`,
                    [
                      '订单号',
                      '消费时间',
                      '客户',
                      '结算方式',
                      '商品明细',
                      '原价(元)',
                      '优惠/扣减(元)',
                      '实收金额(元)',
                      '备注',
                      '操作员',
                    ],
                    filteredOrders.map((o) => [
                      o.orderNo,
                      formatDateTime(o.createdAt),
                      o.memberName,
                      PAYMENT_METHOD_META[o.paymentMethod].label,
                      o.items
                        .map(
                          (it) =>
                            `${it.productName}(${it.unit === 'box' ? '整盒' : '单支'}x${it.quantity})`,
                        )
                        .join(' ; '),
                      o.subtotal,
                      o.discountAmount,
                      o.finalAmount,
                      o.note ?? '',
                      o.operator,
                    ]),
                  );
                } else {
                  downloadCsv(
                    `会员资金流水_${periodLabel}.csv`,
                    ['会员姓名', '记录类型', '金额(元)', '备注', '操作员', '时间'],
                    filteredLedger.map((r) => [
                      r.memberName,
                      LEDGER_TYPE_META[r.type].label,
                      `${LEDGER_TYPE_META[r.type].sign}${r.amount}`,
                      r.note ?? '',
                      r.operator,
                      formatDateTime(r.createdAt),
                    ]),
                  );
                }
              }}
              className="px-3 py-2 rounded-xl bg-mahogany hover:bg-brass/15 text-ash hover:text-brass border border-brass/20 text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出 CSV</span>
            </button>
          </div>

          {queryTab === 'orders' ? (
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ash absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="搜单号、会员名、雪茄、操作员..."
                  className="w-full sm:w-56 pl-8 pr-3 py-1.5 rounded-lg bg-mahogany border border-brass/20 text-xs text-ivory placeholder:text-ash/70 focus:outline-none focus:border-brass"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['all', '全部'],
                    ['cash', '现金'],
                    ['member_balance', '扣款'],
                    ['member_credit', '挂账'],
                    ['gift', '赠送'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPaymentFilter(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      paymentFilter === key
                        ? 'bg-brass/20 text-brass border border-brass/40'
                        : 'bg-mahogany text-ash hover:text-ivory'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ash absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="搜会员姓名、操作员或备注..."
                  className="w-full sm:w-56 pl-8 pr-3 py-1.5 rounded-lg bg-mahogany border border-brass/20 text-xs text-ivory placeholder:text-ash/70 focus:outline-none focus:border-brass"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['topup', '会员充值'],
                    ['all', '全部资金'],
                    ['repay_cash', '现金还款'],
                    ['repay_balance', '余额还款'],
                    ['consume_balance', '储值消费'],
                    ['credit_charge', '新增挂账'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLedgerTypeFilter(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      ledgerTypeFilter === key
                        ? 'bg-brass/20 text-brass border border-brass/40'
                        : 'bg-mahogany text-ash hover:text-ivory'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* List Body */}
        {cancelFeedback && (
          <div
            className={`mx-4 mt-4 p-3 rounded-xl text-xs border flex items-center gap-2 ${
              cancelFeedback.type === 'ok'
                ? 'bg-sage/15 border-sage/35 text-sage'
                : 'bg-crimson/15 border-crimson/35 text-crimson'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{cancelFeedback.text}</span>
          </div>
        )}
        {queryTab === 'orders' ? (
          <div className="divide-y divide-brass/10">
            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-sm text-ash">
                该周期内暂无符合条件的销售订单
              </div>
            ) : (
              filteredOrders.map((order) => {
                const meta = PAYMENT_METHOD_META[order.paymentMethod];
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-mahogany/40 transition-colors cursor-pointer"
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
                          {formatDateTime(order.createdAt)} · {order.operator}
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

                    <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                      <div className="text-left md:text-right">
                        <div className="font-mono tabular-nums text-base font-bold text-ivory">
                          {formatCNYDecimal(order.finalAmount)}
                        </div>
                        <div className="text-[11px] font-mono text-ash">
                          {order.paymentMethod === 'gift'
                            ? `原值 ${formatCNY(order.subtotal)} (全额赠送)`
                            : `原价 ${formatCNY(order.subtotal)} · 优惠 ${formatCNY(order.discountAmount)}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCancelTargetOrder(order);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 hover:border-crimson/40 text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>撤销</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="divide-y divide-brass/10">
            {filteredLedger.length === 0 ? (
              <div className="p-8 text-center text-sm text-ash">
                该周期内暂无符合条件的会员充值或资金记录
              </div>
            ) : (
              filteredLedger.map((rec) => {
                const meta = LEDGER_TYPE_META[rec.type];
                return (
                  <div
                    key={rec.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-mahogany/40 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ivory">{rec.memberName}</span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded border font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-xs font-mono text-ash">
                          {formatDateTime(rec.createdAt)} · {rec.operator}
                        </span>
                      </div>
                      {rec.note && <div className="text-xs text-ash">{rec.note}</div>}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div
                        className={`font-mono tabular-nums text-base font-bold ${
                          rec.type === 'topup'
                            ? 'text-sage'
                            : rec.type === 'credit_charge'
                              ? 'text-amber-aged'
                              : 'text-ivory'
                        }`}
                      >
                        {meta.sign}
                        {formatCNYDecimal(rec.amount)}
                      </div>
                      {rec.type === 'topup' && (
                        <button
                          type="button"
                          onClick={() => setCancelTargetTopUp(rec)}
                          className="px-2.5 py-1.5 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 hover:border-crimson/40 text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>撤销</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-ivory">销售订单详情</h3>
                <p className="text-xs font-mono text-brass mt-0.5">{selectedOrder.orderNo}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-mahogany/70 border border-brass/15 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ash">客户</span>
                <span className="text-ivory font-medium">{selectedOrder.memberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">结算方式</span>
                <span className="text-brass font-medium">
                  {PAYMENT_METHOD_META[selectedOrder.paymentMethod].label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">操作人 / 时间</span>
                <span className="text-ivory font-mono">
                  {selectedOrder.operator} · {formatDateTime(selectedOrder.createdAt)}
                </span>
              </div>
              {selectedOrder.note && (
                <div className="flex justify-between">
                  <span className="text-ash">备注</span>
                  <span className="text-ivory">{selectedOrder.note}</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {selectedOrder.items.map((it, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-mahogany/50 border border-brass/10 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="text-ivory font-medium">{it.productName}</div>
                    <div className="text-ash font-mono">
                      {it.unit === 'box' ? '整盒' : '单支'} × {it.quantity}（出库 {it.sticksDeducted}）
                    </div>
                  </div>
                  <div className="font-mono text-ivory font-semibold">
                    {formatCNYDecimal(it.lineSubtotal)}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-brass/15 space-y-1 text-xs">
              <div className="flex justify-between text-ash">
                <span>原价小计</span>
                <span className="font-mono text-ivory">{formatCNYDecimal(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-ash">
                <span>
                  优惠 ({selectedOrder.paymentMethod === 'gift' ? '赠送' : formatDiscountLabel(selectedOrder.discountPercent)})
                </span>
                <span className="font-mono text-sage">
                  -{formatCNYDecimal(selectedOrder.discountAmount)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1">
                <span className="text-sm font-semibold text-ivory">实收总额</span>
                <span className="text-xl font-bold font-mono text-brass">
                  {formatCNYDecimal(selectedOrder.finalAmount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCancelTargetOrder(selectedOrder)}
              className="w-full py-2.5 rounded-xl bg-crimson/15 hover:bg-crimson/25 text-crimson border border-crimson/35 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>撤销此订单（退回库存并冲正账务）</span>
            </button>
          </div>
        </div>
      )}

      {/* Custom In-App Cancel Top-Up Confirmation Modal */}
      {cancelTargetTopUp && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-cedar border border-crimson/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-crimson/15 border border-crimson/35 flex items-center justify-center text-crimson shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-ivory">确认撤销此笔充值？</h3>
                  <p className="text-xs font-mono text-brass mt-0.5">{cancelTargetTopUp.memberName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelTargetTopUp(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-mahogany/70 border border-brass/15 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ash">会员姓名</span>
                <span className="text-ivory font-medium">{cancelTargetTopUp.memberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">充值时间</span>
                <span className="text-ivory font-mono">
                  {formatDateTime(cancelTargetTopUp.createdAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">充值金额</span>
                <span className="font-mono font-bold text-sage">
                  +{formatCNYDecimal(cancelTargetTopUp.amount)}
                </span>
              </div>
            </div>

            <p className="text-xs text-ash leading-relaxed">
              撤销后将从会员储值余额中扣回 {formatCNYDecimal(cancelTargetTopUp.amount)}
              ，并移除此条充值记录。此操作不可恢复。
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelTargetTopUp(null)}
                className="py-2.5 rounded-xl bg-mahogany hover:bg-espresso border border-brass/20 text-xs font-semibold text-ivory cursor-pointer disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void confirmCancelTopUp()}
                className="py-2.5 rounded-xl bg-crimson hover:bg-crimson/90 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? '正在撤销...' : '确认撤销'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom In-App Cancel Order Confirmation Modal */}
      {cancelTargetOrder && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-cedar border border-crimson/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-crimson/15 border border-crimson/35 flex items-center justify-center text-crimson shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-ivory">确认撤销此订单？</h3>
                  <p className="text-xs font-mono text-brass mt-0.5">{cancelTargetOrder.orderNo}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelTargetOrder(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-mahogany/70 border border-brass/15 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-ash">消费客户</span>
                <span className="text-ivory font-medium">{cancelTargetOrder.memberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">结算方式</span>
                <span className="text-brass">
                  {PAYMENT_METHOD_META[cancelTargetOrder.paymentMethod].label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">实付金额</span>
                <span className="font-mono font-bold text-ivory">
                  {formatCNYDecimal(cancelTargetOrder.finalAmount)}
                </span>
              </div>
            </div>

            <p className="text-xs text-ash leading-relaxed">
              撤销后将自动把订单内全部商品退回养护柜库存
              {cancelTargetOrder.paymentMethod === 'member_balance'
                ? '，并将实付金额全额退回会员储值余额'
                : cancelTargetOrder.paymentMethod === 'member_credit'
                  ? '，并冲正对应的会员挂账金额'
                  : ''}
              。此操作不可恢复。
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelTargetOrder(null)}
                className="py-2.5 rounded-xl bg-mahogany hover:bg-espresso border border-brass/20 text-xs font-semibold text-ivory cursor-pointer disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void confirmCancelOrder()}
                className="py-2.5 rounded-xl bg-crimson hover:bg-crimson/90 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? '正在撤销...' : '确认撤销'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
