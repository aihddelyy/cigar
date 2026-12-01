import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  ChevronUp,
  CreditCard,
  Crown,
  Gift,
  Minus,
  PauseCircle,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';
import { CartItem, CigarCategory, PaymentMethod, SaleOrder, SaleUnit } from '../types';
import {
  CATEGORY_LABELS,
  formatCNY,
  formatCNYDecimal,
  formatDateTime,
  formatDiscountLabel,
  PAYMENT_METHOD_META,
} from '../utils/format';
import { DEFAULT_CIGAR_IMAGE, getProductImageUrl } from '../utils/imageHelper';

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  title: string;
  subtitle: (opts: { balance?: number; availCredit?: number; hasMember: boolean }) => string;
  icon: React.ComponentType<{ className?: string }>;
  requiresMember?: boolean;
}[] = [
  {
    id: 'cash',
    title: '现金结账',
    subtitle: () => '现金 / 扫码 / 刷卡',
    icon: Banknote,
  },
  {
    id: 'member_balance',
    title: '会员扣款',
    subtitle: ({ balance, hasMember }) =>
      hasMember ? `储值余额 ${formatCNY(balance ?? 0)}` : '需先绑定会员',
    icon: Wallet,
    requiresMember: true,
  },
  {
    id: 'member_credit',
    title: '会员挂账',
    subtitle: ({ availCredit, hasMember }) =>
      hasMember ? `可用额度 ${formatCNY(availCredit ?? 0)}` : '需先绑定会员',
    icon: CreditCard,
    requiresMember: true,
  },
  {
    id: 'gift',
    title: '赠送',
    subtitle: () => '贵宾招待 / 领班签免',
    icon: Gift,
  },
];

const DISCOUNT_PRESETS = [100, 95, 90, 85, 80];

export const PosWorkspace: React.FC = () => {
  const { products, members, heldOrders, checkoutOrder, holdOrder, removeHeldOrder } =
    useCigarStore();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | CigarCategory>('all');
  const [unitByProduct, setUnitByProduct] = useState<Record<string, SaleUnit>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [discountPercent, setDiscountPercent] = useState<number>(100);
  const [discountMode, setDiscountMode] = useState<'percent' | 'amount'>('percent');
  const [discountDeductionAmount, setDiscountDeductionAmount] = useState<number>(0);
  const [customDiscountOpen, setCustomDiscountOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [orderNote, setOrderNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<SaleOrder | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [heldDrawerOpen, setHeldDrawerOpen] = useState(false);

  const selectedMember = useMemo(
    () => (selectedMemberId ? members.find((m) => m.id === selectedMemberId) ?? null : null),
    [members, selectedMemberId],
  );

  const filteredPickerMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        (m.lockerNumber?.toLowerCase().includes(q) ?? false),
    );
  }, [members, memberSearch]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.englishName.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        String(p.ringGauge).includes(q)
      );
    });
  }, [products, category, search]);

  const getProductUnit = (productId: string): SaleUnit => unitByProduct[productId] ?? 'stick';

  const setProductUnit = (productId: string, unit: SaleUnit) => {
    setUnitByProduct((prev) => ({ ...prev, [productId]: unit }));
  };

  const getCartQuantity = (productId: string, unit: SaleUnit): number => {
    return cart.find((c) => c.productId === productId && c.unit === unit)?.quantity ?? 0;
  };

  const getReservedSticksForProduct = (productId: string): number => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return 0;
    return cart
      .filter((c) => c.productId === productId)
      .reduce((sum, c) => sum + c.quantity * (c.unit === 'box' ? prod.boxSize : 1), 0);
  };

  const addToCart = (productId: string, unit: SaleUnit) => {
    setErrorMsg(null);
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const sticksPerUnit = unit === 'box' ? prod.boxSize : 1;
    const alreadyReserved = getReservedSticksForProduct(productId);
    if (alreadyReserved + sticksPerUnit > prod.stockSticks) {
      setErrorMsg(`「${prod.name}」库存不足，当前剩余 ${prod.stockSticks} ${prod.unitLabel}`);
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.productId === productId && c.unit === unit);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { productId, unit, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, unit: SaleUnit, delta: number) => {
    setErrorMsg(null);
    if (delta > 0) {
      addToCart(productId, unit);
      return;
    }
    setCart((prev) =>
      prev
        .map((c) =>
          c.productId === productId && c.unit === unit
            ? { ...c, quantity: c.quantity + delta }
            : c,
        )
        .filter((c) => c.quantity > 0),
    );
  };

  const removeFromCart = (productId: string, unit: SaleUnit) => {
    setCart((prev) => prev.filter((c) => !(c.productId === productId && c.unit === unit)));
  };

  const selectMember = (memberId: string | null) => {
    setSelectedMemberId(memberId);
    setMemberModalOpen(false);
    setMemberSearch('');
    setErrorMsg(null);
    setDiscountMode('percent');
    setDiscountDeductionAmount(0);
    if (memberId) {
      const m = members.find((x) => x.id === memberId);
      if (m) {
        setDiscountPercent(m.defaultDiscountPercent);
      }
    } else {
      setDiscountPercent(100);
      if (paymentMethod === 'member_balance' || paymentMethod === 'member_credit') {
        setPaymentMethod('cash');
      }
    }
  };

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod) return sum;
      const price = item.unit === 'box' ? prod.boxPrice : prod.stickPrice;
      return sum + price * item.quantity;
    }, 0);
  }, [cart, products]);

  const totalItemsCount = cart.reduce((sum, c) => sum + c.quantity, 0);
  const isGift = paymentMethod === 'gift';
  const clampedDeduction = Math.min(subtotal, Math.max(0, discountDeductionAmount));
  const finalAmount = isGift
    ? 0
    : discountMode === 'amount'
      ? Number((subtotal - clampedDeduction).toFixed(2))
      : Number(((subtotal * discountPercent) / 100).toFixed(2));
  const discountSaved = Number((subtotal - finalAmount).toFixed(2));

  const handleCheckout = async () => {
    if (isCheckingOut) return;
    setErrorMsg(null);
    setIsCheckingOut(true);
    try {
      const res = await checkoutOrder({
        items: cart,
        memberId: selectedMemberId,
        discountPercent,
        discountMode,
        discountDeductionAmount: clampedDeduction,
        paymentMethod,
        note: orderNote,
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setCart([]);
      setOrderNote('');
      setDiscountMode('percent');
      setDiscountDeductionAmount(0);
      setMobileSheetOpen(false);
      setCompletedOrder(res.order);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleHoldBill = async () => {
    if (cart.length === 0 || isCheckingOut) return;
    setIsCheckingOut(true);
    try {
      await holdOrder({
        label: selectedMember ? `${selectedMember.name} 的挂单` : '散客挂单',
        memberId: selectedMemberId,
        discountPercent,
        discountMode,
        discountDeductionAmount: clampedDeduction,
        paymentMethod,
        items: cart,
      });
      setCart([]);
      setOrderNote('');
      setDiscountMode('percent');
      setDiscountDeductionAmount(0);
      setMobileSheetOpen(false);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const resumeHeldBill = async (heldId: string) => {
    const h = heldOrders.find((x) => x.id === heldId);
    if (!h) return;
    setCart(h.items);
    setSelectedMemberId(h.memberId);
    setDiscountPercent(h.discountPercent);
    setDiscountMode(h.discountMode ?? 'percent');
    setDiscountDeductionAmount(h.discountDeductionAmount ?? 0);
    setPaymentMethod(h.paymentMethod);
    await removeHeldOrder(heldId);
    setHeldDrawerOpen(false);
  };

  const settlementPanelContent = (
    <div className="flex flex-col h-full justify-between gap-4">
      <div className="space-y-4 overflow-y-auto pr-0.5">
        {/* Member Selector Card (entire card is a single native button) */}
        <button
          type="button"
          onClick={() => setMemberModalOpen(true)}
          className="w-full text-left p-3.5 rounded-xl bg-mahogany/80 hover:bg-mahogany border border-brass/20 hover:border-brass/50 space-y-2.5 select-none cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-brass/15 border border-brass/30 flex items-center justify-center text-brass shrink-0">
                <Crown className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                {selectedMember ? (
                  <>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-ivory truncate">
                        {selectedMember.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brass/15 text-brass border border-brass/30 shrink-0">
                        {selectedMember.tier}
                      </span>
                    </div>
                    <div className="text-[11px] text-ash font-mono">
                      {selectedMember.phone} · 默认 {formatDiscountLabel(selectedMember.defaultDiscountPercent)}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-semibold text-ivory">散客消费</div>
                    <div className="text-[11px] text-ash">未绑定会员，仅支持现金/赠送</div>
                  </>
                )}
              </div>
            </div>
            <span className="px-4 py-2 min-h-[38px] rounded-lg bg-brass/15 group-hover:bg-brass text-brass group-hover:text-espresso border border-brass/40 group-hover:border-brass text-xs font-semibold shrink-0 inline-flex items-center justify-center transition-colors">
              {selectedMember ? '切换会员' : '绑定会员'}
            </span>
          </div>

          {selectedMember && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-brass/10 text-xs pointer-events-none">
              <div>
                <span className="text-ash">储值余额</span>
                <div className="font-mono tabular-nums font-semibold text-sage mt-0.5">
                  {formatCNYDecimal(selectedMember.balance)}
                </div>
              </div>
              <div>
                <span className="text-ash">当前挂账 / 额度</span>
                <div className="font-mono tabular-nums font-semibold text-amber-aged mt-0.5">
                  {formatCNY(selectedMember.creditTab)}{' '}
                  <span className="text-ash font-normal">/ {formatCNY(selectedMember.creditLimit)}</span>
                </div>
              </div>
            </div>
          )}
        </button>

        {/* Cart Items */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-ash px-0.5">
            <span>已选清单 ({totalItemsCount} 件)</span>
            {heldOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setHeldDrawerOpen(true)}
                className="text-brass hover:underline cursor-pointer"
              >
                查看挂单 ({heldOrders.length})
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="p-6 rounded-xl bg-mahogany/40 border border-dashed border-brass/15 text-center text-xs text-ash">
              请从左侧目录点击「+ 加购」添加雪茄或配套饮品
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {cart.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                if (!prod) return null;
                const unitPrice = item.unit === 'box' ? prod.boxPrice : prod.stickPrice;
                const lineTotal = unitPrice * item.quantity;
                return (
                  <div
                    key={`${item.productId}-${item.unit}`}
                    className="p-2.5 rounded-lg bg-mahogany/60 border border-brass/10 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-ivory truncate">{prod.name}</div>
                      <div className="text-[11px] text-ash font-mono mt-0.5">
                        {item.unit === 'box' ? `整盒(${prod.boxSize}${prod.unitLabel})` : `单${prod.unitLabel}`} ·{' '}
                        {formatCNY(unitPrice)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.unit, -1)}
                        className="w-7 h-7 rounded bg-cedar border border-brass/20 flex items-center justify-center text-ivory hover:border-brass cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.unit, 1)}
                        className="w-7 h-7 rounded bg-cedar border border-brass/20 flex items-center justify-center text-ivory hover:border-brass cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="w-16 text-right font-mono text-xs font-semibold text-ivory shrink-0">
                      {formatCNY(lineTotal)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.unit)}
                      className="text-ash hover:text-crimson p-1 cursor-pointer"
                      aria-label="移除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Discount Control */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-ash px-0.5">
            <span>折扣 / 扣减设置</span>
            <span className="font-mono text-brass">
              当前：
              {isGift
                ? '赠送免单'
                : discountMode === 'amount'
                  ? `立减 ${formatCNYDecimal(clampedDeduction)}`
                  : formatDiscountLabel(discountPercent)}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DISCOUNT_PRESETS.map((pct) => {
              const active =
                !isGift && discountMode === 'percent' && discountPercent === pct && !customDiscountOpen;
              return (
                <button
                  key={pct}
                  type="button"
                  disabled={isGift}
                  onClick={() => {
                    setDiscountMode('percent');
                    setCustomDiscountOpen(false);
                    setDiscountPercent(pct);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                    active
                      ? 'bg-brass text-espresso border-brass font-semibold'
                      : 'bg-mahogany text-ash border-brass/15 hover:text-ivory'
                  }`}
                >
                  {formatDiscountLabel(pct)}
                </button>
              );
            })}
            <button
              type="button"
              disabled={isGift}
              onClick={() => {
                setDiscountMode('percent');
                setCustomDiscountOpen((v) => !v);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                discountMode === 'percent' && customDiscountOpen
                  ? 'bg-brass/20 text-brass border-brass'
                  : 'bg-mahogany text-ash border-brass/15 hover:text-ivory'
              }`}
            >
              自定义 %
            </button>
            <button
              type="button"
              disabled={isGift}
              onClick={() => {
                setCustomDiscountOpen(false);
                setDiscountMode((m) => (m === 'amount' ? 'percent' : 'amount'));
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                discountMode === 'amount' && !isGift
                  ? 'bg-brass text-espresso border-brass font-semibold'
                  : 'bg-mahogany text-ash border-brass/15 hover:text-ivory'
              }`}
            >
              扣减金额 ¥
            </button>
          </div>
          {discountMode === 'percent' && customDiscountOpen && !isGift && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={10}
                max={100}
                value={discountPercent}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    setDiscountPercent(Math.min(100, Math.max(10, val)));
                  }
                }}
                className="w-24 px-3 py-1.5 rounded-lg bg-mahogany border border-brass/30 text-sm font-mono text-ivory focus:outline-none focus:border-brass"
              />
              <span className="text-xs text-ash">%（输入 85 即为 8.5折）</span>
            </div>
          )}
          {discountMode === 'amount' && !isGift && (
            <div className="flex items-center gap-2 pt-1">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-brass">
                  ¥
                </span>
                <input
                  type="number"
                  min={0}
                  max={subtotal}
                  step="0.01"
                  value={discountDeductionAmount || ''}
                  placeholder="0"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDiscountDeductionAmount(Number.isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  className="w-32 pl-6 pr-3 py-1.5 rounded-lg bg-mahogany border border-brass/30 text-sm font-mono text-ivory focus:outline-none focus:border-brass"
                />
              </div>
              <span className="text-xs text-ash">
                直接减免金额（最高 {formatCNYDecimal(subtotal)}）
              </span>
            </div>
          )}
        </div>

        {/* 4 Payment Methods */}
        <div className="space-y-2">
          <div className="text-xs text-ash px-0.5">选择结账方式</div>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const disabled = Boolean(opt.requiresMember && !selectedMember);
              const active = paymentMethod === opt.id;
              const availCredit = selectedMember
                ? Math.max(0, selectedMember.creditLimit - selectedMember.creditTab)
                : 0;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setErrorMsg(null);
                    setPaymentMethod(opt.id);
                  }}
                  className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-brass/15 border-brass text-ivory'
                      : 'bg-mahogany/70 border-brass/15 text-ash hover:border-brass/40 hover:text-ivory'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-brass' : 'text-ash'}`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ivory">{opt.title}</div>
                    <div className="text-[10px] font-mono text-ash truncate mt-0.5">
                      {opt.subtitle({
                        balance: selectedMember?.balance,
                        availCredit,
                        hasMember: Boolean(selectedMember),
                      })}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <input
            type="text"
            value={orderNote}
            onChange={(e) => setOrderNote(e.target.value)}
            placeholder={
              paymentMethod === 'gift' ? '填写赠送原因或审批人（如：VIP生日招待）' : '订单备注（可选）'
            }
            className="w-full px-3 py-2 rounded-lg bg-mahogany/70 border border-brass/15 text-xs text-ivory placeholder:text-ash/70 focus:outline-none focus:border-brass"
          />
        </div>
      </div>

      {/* Bottom Summary & CTA */}
      <div className="pt-3 border-t border-brass/15 space-y-3 shrink-0">
        {errorMsg && (
          <div className="p-2.5 rounded-lg bg-crimson/15 border border-crimson/40 text-xs text-crimson">
            {errorMsg}
          </div>
        )}

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-ash">
            <span>原价小计</span>
            <span className="font-mono tabular-nums text-ivory">{formatCNYDecimal(subtotal)}</span>
          </div>
          <div className="flex justify-between text-ash">
            <span>
              {isGift
                ? '赠送减免'
                : discountMode === 'amount'
                  ? '直接扣减优惠'
                  : `折扣优惠 (${formatDiscountLabel(discountPercent)})`}
            </span>
            <span className="font-mono tabular-nums text-sage">
              -{formatCNYDecimal(discountSaved)}
            </span>
          </div>
          <div className="flex justify-between items-baseline pt-1.5 border-t border-brass/10">
            <span className="text-sm font-semibold text-ivory">应付总额</span>
            <span className="text-2xl font-bold font-mono tabular-nums text-brass">
              {formatCNYDecimal(finalAmount)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={cart.length === 0 || isCheckingOut}
            onClick={handleHoldBill}
            className="w-1/3 py-3 rounded-xl bg-mahogany hover:bg-mahogany/80 border border-brass/20 text-xs font-semibold text-ivory flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <PauseCircle className="w-4 h-4" />
            <span>挂单</span>
          </button>
          <button
            type="button"
            disabled={cart.length === 0 || isCheckingOut}
            onClick={handleCheckout}
            className="w-2/3 py-3 rounded-xl bg-brass hover:bg-brass-light text-espresso text-sm font-bold flex items-center justify-center gap-1.5 transition-all active:translate-y-[1px] disabled:opacity-40 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isCheckingOut ? '正在结账处理...' : `确认${PAYMENT_METHOD_META[paymentMethod].label}`}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="lg:h-[100dvh] flex flex-col lg:flex-row overflow-hidden">
      {/* Left 65% Catalog */}
      <div className="flex-1 flex flex-col min-w-0 lg:overflow-hidden p-4 lg:p-6 space-y-4">
        {/* Search & Top Actions */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索雪茄品名、英文名、产地、环径或 SKU..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cedar border border-brass/20 text-sm text-ivory placeholder:text-ash/70 focus:outline-none focus:border-brass"
            />
          </div>

          {heldOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setHeldDrawerOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-mahogany border border-brass/25 text-xs font-medium text-brass flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <PauseCircle className="w-4 h-4" />
              <span>待恢复挂单 ({heldOrders.length})</span>
            </button>
          )}
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
          {(Object.keys(CATEGORY_LABELS) as ('all' | CigarCategory)[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-brass text-espresso border-brass font-semibold'
                  : 'bg-cedar text-ash border-brass/15 hover:text-ivory'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto pr-0.5 pb-24 lg:pb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredProducts.map((p) => {
              const activeUnit = getProductUnit(p.id);
              const isOut = p.stockSticks <= 0;
              const isLow = p.stockSticks > 0 && p.stockSticks <= p.lowStockThreshold;
              const qtyInCart = getCartQuantity(p.id, activeUnit);
              const activePrice = activeUnit === 'box' ? p.boxPrice : p.stickPrice;

              return (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-cedar border border-brass/15 hover:border-brass/35 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-lg bg-espresso border border-brass/20 overflow-hidden shrink-0 flex items-center justify-center">
                        <img
                          src={getProductImageUrl(p.imageUrl)}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_CIGAR_IMAGE;
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-ivory leading-snug">
                            {p.name}
                          </h3>
                          <p className="text-[11px] text-ash truncate mt-0.5">{p.englishName}</p>
                        </div>
                        <span
                          className={`text-[11px] font-mono px-2 py-0.5 rounded border shrink-0 ${
                            isOut
                              ? 'bg-crimson/15 text-crimson border-crimson/30'
                              : isLow
                                ? 'bg-amber-aged/15 text-amber-aged border-amber-aged/30'
                                : 'bg-sage/15 text-sage border-sage/30'
                          }`}
                        >
                          {isOut ? '售罄' : `存 ${p.stockSticks}${p.unitLabel}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ash">
                      <span className="px-2 py-0.5 rounded bg-mahogany">{p.origin}</span>
                      <span className="px-2 py-0.5 rounded bg-mahogany">{p.strength}</span>
                      {p.flavorNotes && (
                        <span className="px-2 py-0.5 rounded bg-mahogany text-brass/90">
                          {p.flavorNotes}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-mahogany font-mono">
                        柜位 {p.humidorLocation}
                      </span>
                    </div>
                  </div>

                  {/* Unit Toggle + Add Button */}
                  <div className="pt-2 border-t border-brass/10 space-y-2.5">
                    {p.boxSize > 1 ? (
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-espresso border border-brass/10">
                        <button
                          type="button"
                          onClick={() => setProductUnit(p.id, 'stick')}
                          className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                            activeUnit === 'stick'
                              ? 'bg-mahogany text-brass border border-brass/30'
                              : 'text-ash hover:text-ivory'
                          }`}
                        >
                          单支 {formatCNY(p.stickPrice)}
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductUnit(p.id, 'box')}
                          className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                            activeUnit === 'box'
                              ? 'bg-mahogany text-brass border border-brass/30'
                              : 'text-ash hover:text-ivory'
                          }`}
                        >
                          整盒({p.boxSize}支) {formatCNY(p.boxPrice)}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs px-1">
                        <span className="text-ash">单{p.unitLabel}售价</span>
                        <span className="font-mono font-semibold text-brass">
                          {formatCNY(p.stickPrice)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <div className="font-mono text-base font-bold text-ivory">
                        {formatCNY(activePrice)}
                      </div>
                      {qtyInCart > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(p.id, activeUnit, -1)}
                            className="w-9 h-9 rounded-lg bg-mahogany border border-brass/25 flex items-center justify-center text-ivory cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono text-sm font-bold text-brass">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(p.id, activeUnit, 1)}
                            className="w-9 h-9 rounded-lg bg-brass text-espresso flex items-center justify-center font-bold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isOut || (activeUnit === 'box' && p.stockSticks < p.boxSize)}
                          onClick={() => addToCart(p.id, activeUnit)}
                          className="px-4 py-2 min-h-[38px] rounded-lg bg-brass/15 hover:bg-brass text-brass hover:text-espresso border border-brass/35 text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>加购</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Right 35% Settlement Panel */}
      <aside className="hidden lg:flex lg:w-[390px] xl:w-[420px] bg-cedar border-l border-brass/15 p-5 flex-col shrink-0 h-[100dvh]">
        {settlementPanelContent}
      </aside>

      {/* Mobile Sticky Bottom Checkout Bar */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 px-3 pb-2 pointer-events-none">
        <div className="pointer-events-auto rounded-xl bg-cedar/95 backdrop-blur-md border border-brass/35 shadow-xl p-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="flex items-center gap-2.5 text-left min-w-0 flex-1"
          >
            <div className="w-10 h-10 rounded-lg bg-brass/15 border border-brass/30 flex items-center justify-center text-brass shrink-0 relative">
              <ReceiptText className="w-5 h-5" />
              {totalItemsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-brass text-espresso text-[10px] font-bold flex items-center justify-center font-mono">
                  {totalItemsCount}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold font-mono text-brass">
                {formatCNYDecimal(finalAmount)}
              </div>
              <div className="text-[11px] text-ash truncate">
                {selectedMember ? `${selectedMember.name} · ` : '散客 · '}
                {PAYMENT_METHOD_META[paymentMethod].label}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="px-4 py-2.5 min-h-[42px] rounded-lg bg-brass text-espresso text-xs font-bold flex items-center gap-1 shrink-0"
          >
            <span>去结账</span>
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Settlement Sheet */}
      {mobileSheetOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex flex-col justify-end">
          <div className="bg-cedar border-t border-brass/25 rounded-t-2xl max-h-[88dvh] flex flex-col p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-brass/15">
              <span className="text-sm font-semibold text-ivory">账单结算台</span>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="p-1.5 rounded-lg bg-mahogany text-ash"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{settlementPanelContent}</div>
          </div>
        </div>
      )}

      {/* Member Picker Modal */}
      {memberModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-cedar border border-brass/25 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">选择结账会员</h3>
              <button
                type="button"
                onClick={() => {
                  setMemberModalOpen(false);
                  setMemberSearch('');
                }}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-ash absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="输入会员姓名或手机号快速筛选..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-mahogany border border-brass/25 text-sm text-ivory placeholder:text-ash/70 focus:outline-none focus:border-brass"
              />
            </div>

            <button
              type="button"
              onClick={() => selectMember(null)}
              className={`w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                selectedMemberId === null
                  ? 'bg-brass/15 border-brass'
                  : 'bg-mahogany/60 border-brass/15 hover:border-brass/35'
              }`}
            >
              <div>
                <div className="text-sm font-medium text-ivory">散客（不绑定会员）</div>
                <div className="text-xs text-ash">默认原价，支持现金结账或赠送</div>
              </div>
              {selectedMemberId === null && <UserCheck className="w-4 h-4 text-brass" />}
            </button>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {filteredPickerMembers.length === 0 ? (
                <div className="py-6 text-center text-xs text-ash">未找到匹配的会员</div>
              ) : (
                filteredPickerMembers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectMember(m.id)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                      selectedMemberId === m.id
                        ? 'bg-brass/15 border-brass'
                        : 'bg-mahogany/60 border-brass/15 hover:border-brass/35'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-ivory">{m.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-brass/15 text-brass">
                          {m.tier} · {formatDiscountLabel(m.defaultDiscountPercent)}
                        </span>
                      </div>
                      <div className="text-xs text-ash font-mono mt-1">
                        {m.phone} · 余额 {formatCNY(m.balance)} · 挂账 {formatCNY(m.creditTab)}/{formatCNY(m.creditLimit)}
                      </div>
                    </div>
                    {selectedMemberId === m.id && <UserCheck className="w-4 h-4 text-brass shrink-0" />}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Held Orders Modal */}
      {heldDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-cedar border border-brass/25 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">暂存挂单列表</h3>
              <button
                type="button"
                onClick={() => setHeldDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {heldOrders.map((h) => (
                <div
                  key={h.id}
                  className="p-3 rounded-xl bg-mahogany/70 border border-brass/15 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium text-ivory">{h.label}</div>
                    <div className="text-xs text-ash font-mono mt-0.5">
                      {h.items.length} 项商品 · {formatDateTime(h.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => resumeHeldBill(h.id)}
                      className="px-3 py-1.5 rounded-lg bg-brass text-espresso text-xs font-semibold cursor-pointer"
                    >
                      恢复
                    </button>
                    <button
                      type="button"
                      onClick={() => removeHeldOrder(h.id)}
                      className="p-1.5 text-ash hover:text-crimson cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Completed Order Receipt Modal */}
      {completedOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-cedar border border-brass/35 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-sage/20 border border-sage/40 flex items-center justify-center text-sage">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ivory">结账完成 · 库存已扣减</h3>
                <p className="text-xs font-mono text-brass">{completedOrder.orderNo}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-mahogany/70 border border-brass/15 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ash">消费客户</span>
                <span className="text-ivory font-medium">{completedOrder.memberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">结算方式</span>
                <span className="text-brass font-medium">
                  {PAYMENT_METHOD_META[completedOrder.paymentMethod].label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ash">实收金额</span>
                <span className="font-mono font-bold text-ivory text-sm">
                  {formatCNYDecimal(completedOrder.finalAmount)}
                </span>
              </div>
              <div className="pt-2 border-t border-brass/10 space-y-1">
                {completedOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-ash">
                    <span>
                      {it.productName} ({it.unit === 'box' ? '整盒' : '单支'}×{it.quantity})
                    </span>
                    <span className="font-mono">{formatCNY(it.lineSubtotal)}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCompletedOrder(null)}
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer"
            >
              继续收银
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
