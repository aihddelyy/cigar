import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_LEDGER_RECORDS,
  INITIAL_MEMBERS,
  INITIAL_PRODUCTS,
  INITIAL_SALE_ORDERS,
  INITIAL_STAFF,
  INITIAL_STOCKIN_RECORDS,
} from '../data/seed';
import {
  CartItem,
  CigarCategory,
  CigarProduct,
  HeldOrder,
  Member,
  MemberLedgerRecord,
  MemberTier,
  PaymentMethod,
  PokerEntryRecord,
  PokerRankingRecord,
  PokerRewardSettings,
  SaleOrder,
  SaleUnit,
  StaffMember,
  StaffRole,
  StockInRecord,
} from '../types';

const SESSION_KEY = 'lacasa_cigar_session_staff_id';
const LOCAL_FALLBACK_KEY = 'lacasa_cigar_erp_v5';

interface PersistedState {
  products: CigarProduct[];
  members: Member[];
  stockInRecords: StockInRecord[];
  saleOrders: SaleOrder[];
  ledgerRecords: MemberLedgerRecord[];
  heldOrders: HeldOrder[];
  staffList: StaffMember[];
  pokerRankings?: PokerRankingRecord[];
  pokerEntries?: PokerEntryRecord[];
  pokerSettings?: PokerRewardSettings[];
}

export interface CheckoutInput {
  requestId?: string;
  items: CartItem[];
  memberId: string | null;
  discountPercent: number;
  discountMode?: 'percent' | 'amount';
  discountDeductionAmount?: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

export interface StockInInput {
  requestId?: string;
  productId: string;
  unit: SaleUnit;
  quantity: number;
  unitCost: number;
  humidorLocation: string;
  note?: string;
}

export interface NewProductInput {
  sku: string;
  name: string;
  englishName: string;
  origin: string;
  category: CigarCategory;
  ringGauge: number;
  lengthMm: number;
  strength: string;
  flavorNotes?: string;
  imageUrl?: string;
  humidorLocation: string;
  costPrice: number;
  stickPrice: number;
  boxSize: number;
  boxPrice: number;
  lowStockThreshold: number;
}

export interface NewMemberInput {
  name: string;
  phone: string;
  tier: MemberTier;
  defaultDiscountPercent: number;
  initialBalance: number;
  creditLimit: number;
  lockerNumber?: string;
}

export interface UpdateMemberInput {
  name: string;
  phone: string;
  tier: MemberTier;
  defaultDiscountPercent: number;
  creditLimit: number;
  lockerNumber?: string;
}

export interface StaffInput {
  name: string;
  phone: string;
  role: StaffRole;
  pin: string;
  active: boolean;
}

interface CigarStoreContextValue extends PersistedState {
  isLoading: boolean;
  storageMode: 'd1' | 'local';
  currentStaffId: string | null;
  currentStaff: StaffMember | null;
  operatorName: string;
  checkoutOrder: (
    input: CheckoutInput,
  ) => Promise<{ ok: true; order: SaleOrder } | { ok: false; error: string }>;
  cancelOrder: (orderId: string) => Promise<{ ok: boolean; error?: string }>;
  submitStockIn: (
    input: StockInInput,
  ) => Promise<{ ok: true; record: StockInRecord } | { ok: false; error: string }>;
  cancelStockIn: (recordId: string) => Promise<{ ok: boolean; error?: string }>;
  createProduct: (input: NewProductInput) => Promise<CigarProduct>;
  updateProduct: (productId: string, input: NewProductInput) => Promise<void>;
  adjustProductStock: (productId: string, newStockSticks: number) => Promise<void>;
  createMember: (input: NewMemberInput) => Promise<Member>;
  updateMember: (memberId: string, input: UpdateMemberInput) => Promise<void>;
  deleteMember: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
  topUpMember: (
    memberId: string,
    amount: number,
    note?: string,
    requestId?: string,
    autoDeductCredit?: boolean,
  ) => Promise<{ ok: boolean; error?: string }>;
  repayMemberCredit: (
    memberId: string,
    amount: number,
    via: 'cash' | 'balance',
    note?: string,
    requestId?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  updateMemberDiscount: (memberId: string, discountPercent: number) => Promise<void>;
  adjustMemberBalance: (
    memberId: string,
    newBalance: number,
    note?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  cancelTopUp: (ledgerId: string) => Promise<{ ok: boolean; error?: string }>;
  createStaff: (input: StaffInput) => Promise<StaffMember>;
  updateStaff: (staffId: string, input: StaffInput) => Promise<{ ok: boolean; error?: string }>;
  deleteStaff: (staffId: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithPassword: (
    identifier: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  holdOrder: (order: Omit<HeldOrder, 'id' | 'createdAt'>) => Promise<void>;
  removeHeldOrder: (heldId: string) => Promise<void>;
  refreshPokerRankings: () => Promise<void>;
  upsertPokerRanking: (input: {
    month: string;
    sessionCode?: string;
    playerName: string;
    rankLabel?: string;
    points: number;
    mode: 'add' | 'set';
    gamesDelta?: number;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updatePokerRanking: (
    id: string,
    input: { playerName: string; points: number; gamesPlayed: number; note?: string },
  ) => Promise<{ ok: boolean; error?: string }>;
  deletePokerRanking: (id: string) => Promise<{ ok: boolean; error?: string }>;
  deletePokerEntry: (entryId: string) => Promise<{ ok: boolean; error?: string }>;
  savePokerSettings: (input: {
    month: string;
    reward1: string;
    reward2: string;
    reward3: string;
    tickerDirection: 'left' | 'right';
    tickerEnabled: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const CigarStoreContext = createContext<CigarStoreContextValue | null>(null);

function loadLocalFallback(): PersistedState {
  try {
    const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.products && parsed.members) {
        return {
          products: parsed.products,
          members: parsed.members,
          stockInRecords: parsed.stockInRecords ?? INITIAL_STOCKIN_RECORDS,
          saleOrders: parsed.saleOrders ?? INITIAL_SALE_ORDERS,
          ledgerRecords: parsed.ledgerRecords ?? INITIAL_LEDGER_RECORDS,
          heldOrders: parsed.heldOrders ?? [],
          staffList: parsed.staffList ?? INITIAL_STAFF,
          pokerRankings: parsed.pokerRankings ?? [],
          pokerEntries: parsed.pokerEntries ?? [],
          pokerSettings: parsed.pokerSettings ?? [],
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    products: INITIAL_PRODUCTS,
    members: INITIAL_MEMBERS,
    stockInRecords: INITIAL_STOCKIN_RECORDS,
    saleOrders: INITIAL_SALE_ORDERS,
    ledgerRecords: INITIAL_LEDGER_RECORDS,
    heldOrders: [],
    staffList: INITIAL_STAFF,
    pokerRankings: [],
    pokerEntries: [],
    pokerSettings: [],
  };
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data;
}

export const CigarStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadLocalFallback);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [storageMode, setStorageMode] = useState<'d1' | 'local'>('d1');
  const inFlightRef = useRef<Set<string>>(new Set());
  const [currentStaffId, setCurrentStaffId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });

  const currentStaff = currentStaffId
    ? state.staffList.find((s) => s.id === currentStaffId) ?? null
    : null;
  const operatorName = currentStaff
    ? `${currentStaff.name} (${currentStaff.role === 'admin' ? '管理员' : '收银员'})`
    : '未登录';

  const refreshFromD1 = useCallback(async () => {
    const data = await apiJson<PersistedState>('/api/bootstrap');
    setState(data);
    setStorageMode('d1');
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const path = window.location.pathname.replace(/\/+$/, '');
        const isStandaloneBoard =
          path === '/tv' || path === '/top' || new URLSearchParams(window.location.search).get('tv') === '1';

        if (isStandaloneBoard) {
          const res = await apiJson<{
            rankings: PokerRankingRecord[];
            entries?: PokerEntryRecord[];
            settings?: PokerRewardSettings[];
          }>('/api/poker');
          if (!active) return;
          setState((prev) => ({
            ...prev,
            pokerRankings: res.rankings,
            pokerEntries: res.entries ?? prev.pokerEntries ?? [],
            pokerSettings: res.settings ?? prev.pokerSettings ?? [],
          }));
          setStorageMode('d1');
        } else {
          await refreshFromD1();
        }
      } catch {
        // If API is not running (e.g. plain Vite dev without wrangler), stay on local fallback
        if (active) setStorageMode('local');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshFromD1]);

  useEffect(() => {
    try {
      if (currentStaffId) {
        localStorage.setItem(SESSION_KEY, currentStaffId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [currentStaffId]);

  useEffect(() => {
    if (storageMode === 'local') {
      try {
        localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(state));
      } catch {
        // ignore
      }
    }
  }, [state, storageMode]);

  const checkoutOrder = async (
    input: CheckoutInput,
  ): Promise<{ ok: true; order: SaleOrder } | { ok: false; error: string }> => {
    if (inFlightRef.current.has('checkout')) {
      return { ok: false, error: '正在处理结账请求，请勿重复点击' };
    }
    inFlightRef.current.add('checkout');
    try {
      const requestId = input.requestId ?? `so-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (storageMode === 'd1') {
        try {
          const res = await apiJson<{ order: SaleOrder }>('/api/checkout', {
            method: 'POST',
            body: JSON.stringify({ ...input, requestId, operator: operatorName }),
          });
          await refreshFromD1();
          return { ok: true, order: res.order };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '结账失败' };
        }
      }

    // Local fallback
    const member = input.memberId ? state.members.find((m) => m.id === input.memberId) ?? null : null;
    if ((input.paymentMethod === 'member_balance' || input.paymentMethod === 'member_credit') && !member) {
      return { ok: false, error: '会员扣款或会员挂账需先绑定一位会员' };
    }

    const sticksNeededByProduct = new Map<string, number>();
    const orderItems = input.items.map((item) => {
      const prod = state.products.find((p) => p.id === item.productId)!;
      const sticksPerUnit = item.unit === 'box' ? prod.boxSize : 1;
      const sticksDeducted = sticksPerUnit * item.quantity;
      sticksNeededByProduct.set(prod.id, (sticksNeededByProduct.get(prod.id) ?? 0) + sticksDeducted);
      const unitPrice = item.unit === 'box' ? prod.boxPrice : prod.stickPrice;
      return {
        productId: prod.id,
        productName: prod.name,
        unit: item.unit,
        quantity: item.quantity,
        sticksDeducted,
        unitPrice,
        lineSubtotal: unitPrice * item.quantity,
      };
    });

    for (const [pid, needed] of sticksNeededByProduct.entries()) {
      const prod = state.products.find((p) => p.id === pid);
      if (!prod || needed > prod.stockSticks) {
        return {
          ok: false,
          error: `「${prod?.name ?? '商品'}」库存不足（当前余 ${prod?.stockSticks ?? 0}）`,
        };
      }
    }

    const subtotal = orderItems.reduce((s, i) => s + i.lineSubtotal, 0);
    const isGift = input.paymentMethod === 'gift';
    let finalAmount = subtotal;
    let effectivePercent = input.discountPercent;
    if (isGift) {
      finalAmount = 0;
      effectivePercent = 0;
    } else if (input.discountMode === 'amount') {
      const deduct = Math.min(subtotal, Math.max(0, input.discountDeductionAmount ?? 0));
      finalAmount = Number((subtotal - deduct).toFixed(2));
      effectivePercent = subtotal > 0 ? Math.round((finalAmount / subtotal) * 100) : 100;
    } else {
      finalAmount = Number(((subtotal * input.discountPercent) / 100).toFixed(2));
    }

    if (member && input.paymentMethod === 'member_balance' && member.balance < finalAmount) {
      return {
        ok: false,
        error: `会员储值余额不足（当前余额 ¥${member.balance.toFixed(2)}，应付 ¥${finalAmount.toFixed(2)}）`,
      };
    }

    if (
      member &&
      input.paymentMethod === 'member_credit' &&
      member.creditTab + finalAmount > member.creditLimit
    ) {
      const avail = Math.max(0, member.creditLimit - member.creditTab);
      return {
        ok: false,
        error: `超出会员可用挂账额度（剩余可用额度 ¥${avail.toFixed(2)}）`,
      };
    }

    const nowIso = new Date().toISOString();
    const order: SaleOrder = {
      id: `so-${Date.now()}`,
      orderNo: `CS-${Date.now().toString().slice(-6)}`,
      memberId: member?.id ?? null,
      memberName: member?.name ?? '散客',
      items: orderItems,
      subtotal,
      discountPercent: effectivePercent,
      discountAmount: Number((subtotal - finalAmount).toFixed(2)),
      finalAmount,
      paymentMethod: input.paymentMethod,
      note: input.note,
      operator: operatorName,
      createdAt: nowIso,
    };

    setState((prev) => {
      const nextProducts = prev.products.map((p) => {
        const deduct = sticksNeededByProduct.get(p.id);
        return deduct ? { ...p, stockSticks: p.stockSticks - deduct } : p;
      });
      let nextMembers = prev.members;
      let nextLedger = prev.ledgerRecords;

      if (member && (input.paymentMethod === 'member_balance' || input.paymentMethod === 'member_credit')) {
        nextMembers = prev.members.map((m) => {
          if (m.id !== member.id) return m;
          if (input.paymentMethod === 'member_balance') {
            return { ...m, balance: Number((m.balance - finalAmount).toFixed(2)) };
          }
          return { ...m, creditTab: Number((m.creditTab + finalAmount).toFixed(2)) };
        });
        nextLedger = [
          {
            id: `ml-${Date.now()}`,
            memberId: member.id,
            memberName: member.name,
            type: input.paymentMethod === 'member_balance' ? 'consume_balance' : 'credit_charge',
            amount: finalAmount,
            note: `订单 ${order.orderNo} ${input.paymentMethod === 'member_balance' ? '会员扣款' : '会员挂账'}`,
            operator: operatorName,
            createdAt: nowIso,
          },
          ...prev.ledgerRecords,
        ];
      }

      return {
        ...prev,
        products: nextProducts,
        members: nextMembers,
        saleOrders: [order, ...prev.saleOrders],
        ledgerRecords: nextLedger,
      };
    });
    return { ok: true, order };
    } finally {
      inFlightRef.current.delete('checkout');
    }
  };

  const submitStockIn = async (
    input: StockInInput,
  ): Promise<{ ok: true; record: StockInRecord } | { ok: false; error: string }> => {
    if (inFlightRef.current.has('stockin')) {
      return { ok: false, error: '正在处理入库请求，请勿重复点击' };
    }
    inFlightRef.current.add('stockin');
    try {
      const requestId = input.requestId ?? `si-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (storageMode === 'd1') {
        try {
          const res = await apiJson<{ record: StockInRecord }>('/api/stockin', {
            method: 'POST',
            body: JSON.stringify({ ...input, requestId, operator: operatorName }),
          });
          await refreshFromD1();
          return { ok: true, record: res.record };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '入库失败' };
        }
      }
    const prod = state.products.find((p) => p.id === input.productId)!;
    const sticksAdded = input.unit === 'box' ? input.quantity * prod.boxSize : input.quantity;
    const record: StockInRecord = {
      id: `si-${Date.now()}`,
      batchNo: `IN-${Date.now().toString().slice(-6)}`,
      productId: prod.id,
      productName: prod.name,
      unit: input.unit,
      quantityInput: input.quantity,
      sticksAdded,
      unitCost: input.unitCost,
      totalCost: input.quantity * input.unitCost,
      humidorLocation: input.humidorLocation || prod.humidorLocation,
      operator: operatorName,
      note: input.note,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === prod.id ? { ...p, stockSticks: p.stockSticks + sticksAdded } : p,
      ),
      stockInRecords: [record, ...prev.stockInRecords],
    }));
    return { ok: true, record };
    } finally {
      inFlightRef.current.delete('stockin');
    }
  };

  const cancelStockIn = async (recordId: string): Promise<{ ok: boolean; error?: string }> => {
    if (inFlightRef.current.has('cancel_stockin')) {
      return { ok: false, error: '正在处理撤销入库请求，请勿重复点击' };
    }
    inFlightRef.current.add('cancel_stockin');
    try {
      if (storageMode === 'd1') {
        try {
          await apiJson(`/api/stockin?id=${encodeURIComponent(recordId)}`, { method: 'DELETE' });
          await refreshFromD1();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '撤销入库批次失败' };
        }
      }

      const rec = state.stockInRecords.find((r) => r.id === recordId);
      if (!rec) return { ok: false, error: '未找到该入库批次' };

      const prod = state.products.find((p) => p.id === rec.productId);
      if (prod && prod.stockSticks < rec.sticksAdded) {
        return {
          ok: false,
          error: `「${prod.name}」当前库存（${prod.stockSticks} ${prod.unitLabel}）不足以撤销该入库批次（${rec.sticksAdded} ${prod.unitLabel}）`,
        };
      }

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === rec.productId
            ? { ...p, stockSticks: Math.max(0, p.stockSticks - rec.sticksAdded) }
            : p,
        ),
        stockInRecords: prev.stockInRecords.filter((r) => r.id !== recordId),
      }));
      return { ok: true };
    } finally {
      inFlightRef.current.delete('cancel_stockin');
    }
  };

  const createProduct = async (input: NewProductInput): Promise<CigarProduct> => {
    if (storageMode === 'd1') {
      const res = await apiJson<{ product: CigarProduct }>('/api/products', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      await refreshFromD1();
      return res.product;
    }
    const prod: CigarProduct = {
      id: `p-${Date.now()}`,
      ...input,
      stockSticks: 0,
      unitLabel: input.category === 'spirits' ? '杯' : '支',
    };
    setState((prev) => ({ ...prev, products: [prod, ...prev.products] }));
    return prod;
  };

  const updateProduct = async (productId: string, input: NewProductInput): Promise<void> => {
    if (storageMode === 'd1') {
      await apiJson('/api/products', {
        method: 'PUT',
        body: JSON.stringify({ id: productId, ...input }),
      });
      await refreshFromD1();
      return;
    }
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, ...input, unitLabel: input.category === 'spirits' ? '杯' : '支' } : p,
      ),
    }));
  };

  const adjustProductStock = async (productId: string, newStockSticks: number): Promise<void> => {
    if (storageMode === 'd1') {
      await apiJson('/api/products', {
        method: 'PUT',
        body: JSON.stringify({ id: productId, action: 'adjust_stock', stockSticks: newStockSticks }),
      });
      await refreshFromD1();
      return;
    }
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stockSticks: Math.max(0, Math.floor(newStockSticks)) } : p,
      ),
    }));
  };

  const createMember = async (input: NewMemberInput): Promise<Member> => {
    if (storageMode === 'd1') {
      const res = await apiJson<{ member: Member }>('/api/members', {
        method: 'POST',
        body: JSON.stringify({ ...input, operator: operatorName }),
      });
      await refreshFromD1();
      return res.member;
    }
    const member: Member = {
      id: `m-${Date.now()}`,
      name: input.name,
      phone: input.phone,
      tier: input.tier,
      defaultDiscountPercent: input.defaultDiscountPercent,
      balance: input.initialBalance,
      creditTab: 0,
      creditLimit: input.creditLimit,
      lockerNumber: input.lockerNumber,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, members: [member, ...prev.members] }));
    return member;
  };

  const updateMember = async (memberId: string, input: UpdateMemberInput): Promise<void> => {
    if (storageMode === 'd1') {
      await apiJson('/api/members', {
        method: 'PUT',
        body: JSON.stringify({ action: 'update', id: memberId, ...input }),
      });
      await refreshFromD1();
      return;
    }
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? { ...m, ...input } : m)),
    }));
  };

  const deleteMember = async (memberId: string): Promise<{ ok: boolean; error?: string }> => {
    if (inFlightRef.current.has('delete_member')) {
      return { ok: false, error: '正在处理删除会员请求，请勿重复点击' };
    }
    inFlightRef.current.add('delete_member');
    try {
      if (storageMode === 'd1') {
        try {
          await apiJson(`/api/members?id=${encodeURIComponent(memberId)}`, { method: 'DELETE' });
          await refreshFromD1();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '删除会员失败' };
        }
      }

      const member = state.members.find((m) => m.id === memberId);
      if (!member) return { ok: false, error: '未找到该会员' };
      if (member.creditTab > 0) {
        return {
          ok: false,
          error: `会员「${member.name}」仍有待核销挂账（¥${member.creditTab.toFixed(2)}），请先核销挂账后再删除`,
        };
      }
      if (member.balance > 0) {
        return {
          ok: false,
          error: `会员「${member.name}」仍有储值余额（¥${member.balance.toFixed(2)}），请先调整余额清零后再删除`,
        };
      }

      setState((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== memberId),
      }));
      return { ok: true };
    } finally {
      inFlightRef.current.delete('delete_member');
    }
  };

  const topUpMember = async (
    memberId: string,
    amount: number,
    note?: string,
    requestId?: string,
    autoDeductCredit?: boolean,
  ) => {
    if (inFlightRef.current.has('topup')) {
      return { ok: false, error: '正在处理充值请求，请勿重复点击' };
    }
    inFlightRef.current.add('topup');
    try {
      const reqId = requestId ?? `ml-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (storageMode === 'd1') {
        try {
          await apiJson('/api/members', {
            method: 'PUT',
            body: JSON.stringify({
              action: 'topup',
              requestId: reqId,
              id: memberId,
              amount,
              autoDeductCredit: Boolean(autoDeductCredit),
              note,
              operator: operatorName,
            }),
          });
          await refreshFromD1();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '充值失败' };
        }
      }
      if (amount <= 0) return { ok: false, error: '充值金额必须大于 0' };
      const member = state.members.find((m) => m.id === memberId);
      if (!member) return { ok: false, error: '未找到该会员' };
      const offsetAmount =
        autoDeductCredit && member.creditTab > 0
          ? Number(Math.min(amount, member.creditTab).toFixed(2))
          : 0;
      const balanceAdd = Number((amount - offsetAmount).toFixed(2));
      const nowIso = new Date().toISOString();

      const newLedgers: MemberLedgerRecord[] = [
        {
          id: reqId,
          memberId,
          memberName: member.name,
          type: 'topup',
          amount,
          note:
            note?.trim() ||
            (offsetAmount > 0
              ? `会员储值充值（自动抵扣挂账 ¥${offsetAmount.toFixed(2)}，余 ¥${balanceAdd.toFixed(2)} 入余额）`
              : '会员储值充值'),
          operator: operatorName,
          createdAt: nowIso,
        },
      ];
      if (offsetAmount > 0) {
        newLedgers.unshift({
          id: `${reqId}-offset`,
          memberId,
          memberName: member.name,
          type: 'repay_balance',
          amount: offsetAmount,
          note: '充值后自动抵扣挂账金额',
          operator: operatorName,
          createdAt: nowIso,
        });
      }

      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId
            ? {
                ...m,
                balance: Number((m.balance + balanceAdd).toFixed(2)),
                creditTab: Math.max(0, Number((m.creditTab - offsetAmount).toFixed(2))),
              }
            : m,
        ),
        ledgerRecords: [...newLedgers, ...prev.ledgerRecords],
      }));
      return { ok: true };
    } finally {
      inFlightRef.current.delete('topup');
    }
  };

  const repayMemberCredit = async (
    memberId: string,
    amount: number,
    via: 'cash' | 'balance',
    note?: string,
    requestId?: string,
  ) => {
    if (inFlightRef.current.has('repay')) {
      return { ok: false, error: '正在处理还款请求，请勿重复点击' };
    }
    inFlightRef.current.add('repay');
    try {
      const reqId = requestId ?? `ml-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (storageMode === 'd1') {
        try {
          await apiJson('/api/members', {
            method: 'PUT',
            body: JSON.stringify({
              action: 'repay',
              requestId: reqId,
              id: memberId,
              amount,
              via,
              note,
              operator: operatorName,
            }),
          });
          await refreshFromD1();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '还款失败' };
        }
      }
    if (amount <= 0) return { ok: false, error: '还款金额必须大于 0' };
    const member = state.members.find((m) => m.id === memberId);
    if (!member) return { ok: false, error: '未找到该会员' };
    if (amount > member.creditTab) {
      return { ok: false, error: `还款金额不能超过当前挂账总额 (¥${member.creditTab.toFixed(2)})` };
    }
    if (via === 'balance' && amount > member.balance) {
      return { ok: false, error: `储值余额不足 (当前余额 ¥${member.balance.toFixed(2)})` };
    }
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              creditTab: Number((m.creditTab - amount).toFixed(2)),
              balance: via === 'balance' ? Number((m.balance - amount).toFixed(2)) : m.balance,
            }
          : m,
      ),
      ledgerRecords: [
        {
          id: `ml-${Date.now()}`,
          memberId,
          memberName: member.name,
          type: via === 'balance' ? 'repay_balance' : 'repay_cash',
          amount,
          note: note?.trim() || (via === 'balance' ? '储值余额抵扣挂账' : '现金/转账核销挂账'),
          operator: operatorName,
          createdAt: nowIso,
        },
        ...prev.ledgerRecords,
      ],
    }));
    return { ok: true };
    } finally {
      inFlightRef.current.delete('repay');
    }
  };

  const updateMemberDiscount = async (memberId: string, discountPercent: number) => {
    if (storageMode === 'd1') {
      await apiJson('/api/members', {
        method: 'PUT',
        body: JSON.stringify({ action: 'discount', id: memberId, discountPercent }),
      });
      await refreshFromD1();
      return;
    }
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, defaultDiscountPercent: discountPercent } : m,
      ),
    }));
  };

  const adjustMemberBalance = async (
    memberId: string,
    newBalance: number,
    note?: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (inFlightRef.current.has('adjust_balance')) {
      return { ok: false, error: '正在处理余额调整请求，请勿重复点击' };
    }
    inFlightRef.current.add('adjust_balance');
    try {
      if (Number.isNaN(newBalance) || newBalance < 0) {
        return { ok: false, error: '调整后的余额不能为负数' };
      }
      const roundedNext = Number(newBalance.toFixed(2));
      const requestId = `ml-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (storageMode === 'd1') {
        try {
          await apiJson('/api/members', {
            method: 'PUT',
            body: JSON.stringify({
              action: 'adjust_balance',
              requestId,
              id: memberId,
              newBalance: roundedNext,
              note,
              operator: operatorName,
            }),
          });
          await refreshFromD1();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '余额调整失败' };
        }
      }

      const member = state.members.find((m) => m.id === memberId);
      if (!member) return { ok: false, error: '未找到该会员' };
      const diff = Number((roundedNext - member.balance).toFixed(2));
      const nowIso = new Date().toISOString();

      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, balance: roundedNext } : m)),
        ledgerRecords: [
          {
            id: requestId,
            memberId,
            memberName: member.name,
            type: 'adjust_balance',
            amount: Math.abs(diff),
            note: `${note?.trim() ? `${note.trim()} · ` : ''}管理员调账：¥${member.balance.toFixed(2)} → ¥${roundedNext.toFixed(2)}`,
            operator: operatorName,
            createdAt: nowIso,
          },
          ...prev.ledgerRecords,
        ],
      }));
      return { ok: true };
    } finally {
      inFlightRef.current.delete('adjust_balance');
    }
  };

  const cancelTopUp = async (ledgerId: string): Promise<{ ok: boolean; error?: string }> => {
    if (inFlightRef.current.has('cancel_topup')) {
      return { ok: false, error: '正在处理撤销充值请求，请勿重复点击' };
    }
    inFlightRef.current.add('cancel_topup');
    try {
      if (storageMode === 'd1') {
        try {
          await apiJson(`/api/ledger?id=${encodeURIComponent(ledgerId)}`, { method: 'DELETE' });
          await refreshFromD1();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '撤销充值失败' };
        }
      }

      const rec = state.ledgerRecords.find((r) => r.id === ledgerId);
      if (!rec) return { ok: false, error: '未找到该充值记录' };
      if (rec.type !== 'topup') return { ok: false, error: '仅支持撤销会员充值记录' };

      const member = state.members.find((m) => m.id === rec.memberId);
      if (!member) return { ok: false, error: '未找到对应的会员' };
      if (member.balance < rec.amount) {
        return {
          ok: false,
          error: `会员「${member.name}」当前余额（¥${member.balance.toFixed(2)}）不足以撤销此笔充值（¥${rec.amount.toFixed(2)}）`,
        };
      }

      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === rec.memberId
            ? { ...m, balance: Number((m.balance - rec.amount).toFixed(2)) }
            : m,
        ),
        ledgerRecords: prev.ledgerRecords.filter((r) => r.id !== ledgerId),
      }));
      return { ok: true };
    } finally {
      inFlightRef.current.delete('cancel_topup');
    }
  };

  const createStaff = async (input: StaffInput): Promise<StaffMember> => {
    if (storageMode === 'd1') {
      const res = await apiJson<{ staff: StaffMember }>('/api/staff', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      await refreshFromD1();
      return res.staff;
    }
    const staff: StaffMember = {
      id: `st-${Date.now()}`,
      ...input,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, staffList: [...prev.staffList, staff] }));
    return staff;
  };

  const updateStaff = async (staffId: string, input: StaffInput) => {
    if (storageMode === 'd1') {
      try {
        await apiJson('/api/staff', {
          method: 'PUT',
          body: JSON.stringify({ id: staffId, ...input }),
        });
        await refreshFromD1();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '更新失败' };
      }
    }
    setState((prev) => ({
      ...prev,
      staffList: prev.staffList.map((s) => (s.id === staffId ? { ...s, ...input } : s)),
    }));
    return { ok: true };
  };

  const deleteStaff = async (staffId: string) => {
    if (staffId === currentStaffId) {
      return { ok: false, error: '不能删除当前正在登录的账号' };
    }
    if (storageMode === 'd1') {
      try {
        await apiJson(`/api/staff?id=${encodeURIComponent(staffId)}`, { method: 'DELETE' });
        await refreshFromD1();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '删除失败' };
      }
    }
    setState((prev) => ({
      ...prev,
      staffList: prev.staffList.filter((s) => s.id !== staffId),
    }));
    return { ok: true };
  };

  const loginWithPassword = async (identifier: string, password: string) => {
    if (storageMode === 'd1') {
      try {
        const res = await apiJson<{ staff: StaffMember }>('/api/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        });
        setCurrentStaffId(res.staff.id);
        await refreshFromD1();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '登录失败' };
      }
    }
    const q = identifier.trim();
    const target = state.staffList.find((s) => s.name === q || s.phone === q);
    if (!target) return { ok: false, error: '未找到该管理员或收银员账号' };
    if (!target.active) return { ok: false, error: '该账号已被停用' };
    if (target.pin !== password) return { ok: false, error: '密码错误，请重试' };
    setCurrentStaffId(target.id);
    return { ok: true };
  };

  const logout = () => {
    setCurrentStaffId(null);
  };

  const holdOrder = async (order: Omit<HeldOrder, 'id' | 'createdAt'>) => {
    if (storageMode === 'd1') {
      await apiJson('/api/held', { method: 'POST', body: JSON.stringify(order) });
      await refreshFromD1();
      return;
    }
    const held: HeldOrder = {
      ...order,
      id: `hold-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, heldOrders: [held, ...prev.heldOrders] }));
  };

  const removeHeldOrder = async (heldId: string) => {
    if (storageMode === 'd1') {
      await apiJson(`/api/held?id=${encodeURIComponent(heldId)}`, { method: 'DELETE' });
      await refreshFromD1();
      return;
    }
    setState((prev) => ({
      ...prev,
      heldOrders: prev.heldOrders.filter((h) => h.id !== heldId),
    }));
  };

  const cancelOrder = async (orderId: string): Promise<{ ok: boolean; error?: string }> => {
    if (storageMode === 'd1') {
      try {
        await apiJson(
          `/api/orders?id=${encodeURIComponent(orderId)}&operator=${encodeURIComponent(operatorName)}`,
          { method: 'DELETE' },
        );
        await refreshFromD1();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '撤销订单失败' };
      }
    }

    const order = state.saleOrders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: '未找到该销售订单' };

    const returnByProduct = new Map<string, number>();
    for (const item of order.items) {
      returnByProduct.set(
        item.productId,
        (returnByProduct.get(item.productId) ?? 0) + item.sticksDeducted,
      );
    }

    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextProducts = prev.products.map((p) => {
        const ret = returnByProduct.get(p.id);
        return ret ? { ...p, stockSticks: p.stockSticks + ret } : p;
      });
      let nextMembers = prev.members;
      let nextLedger = prev.ledgerRecords;

      if (
        order.memberId &&
        (order.paymentMethod === 'member_balance' || order.paymentMethod === 'member_credit')
      ) {
        nextMembers = prev.members.map((m) => {
          if (m.id !== order.memberId) return m;
          if (order.paymentMethod === 'member_balance') {
            return { ...m, balance: Number((m.balance + order.finalAmount).toFixed(2)) };
          }
          return {
            ...m,
            creditTab: Math.max(0, Number((m.creditTab - order.finalAmount).toFixed(2))),
          };
        });
        nextLedger = [
          {
            id: `ml-${Date.now()}`,
            memberId: order.memberId,
            memberName: order.memberName,
            type: 'refund',
            amount: order.finalAmount,
            note: `撤销订单 ${order.orderNo}（${
              order.paymentMethod === 'member_balance' ? '退回储值余额' : '冲正挂账额度'
            }）`,
            operator: operatorName,
            createdAt: nowIso,
          },
          ...prev.ledgerRecords,
        ];
      }

      return {
        ...prev,
        products: nextProducts,
        members: nextMembers,
        saleOrders: prev.saleOrders.filter((o) => o.id !== orderId),
        ledgerRecords: nextLedger,
      };
    });
    return { ok: true };
  };

  const refreshPokerRankings = useCallback(async () => {
    if (storageMode !== 'd1') return;
    try {
      const res = await apiJson<{
        rankings: PokerRankingRecord[];
        entries?: PokerEntryRecord[];
        settings?: PokerRewardSettings[];
      }>('/api/poker');
      setState((prev) => ({
        ...prev,
        pokerRankings: res.rankings,
        pokerEntries: res.entries ?? prev.pokerEntries ?? [],
        pokerSettings: res.settings ?? prev.pokerSettings ?? [],
      }));
    } catch {
      // ignore transient TV polling error
    }
  }, [storageMode]);

  const upsertPokerRanking = async (input: {
    month: string;
    sessionCode?: string;
    playerName: string;
    rankLabel?: string;
    points: number;
    mode: 'add' | 'set';
    gamesDelta?: number;
    note?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (inFlightRef.current.has('poker_upsert')) {
      return { ok: false, error: '正在保存积分，请勿重复点击' };
    }
    inFlightRef.current.add('poker_upsert');
    try {
      if (storageMode === 'd1') {
        try {
          await apiJson('/api/poker', {
            method: 'POST',
            body: JSON.stringify(input),
          });
          await refreshPokerRankings();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : '保存玩家积分失败' };
        }
      }

      const month = input.month.trim();
      const playerName = input.playerName.trim();
      if (!month || !playerName) return { ok: false, error: '请填写月份和玩家姓名' };
      const nowIso = new Date().toISOString();
      const now = new Date();
      const defaultCode = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}01`;
      const sessionCode = input.sessionCode?.trim() || defaultCode;
      const gamesDelta = input.gamesDelta ?? 1;

      setState((prev) => {
        const list = prev.pokerRankings ?? [];
        const entry: PokerEntryRecord = {
          id: `pke-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          month,
          sessionCode,
          playerName,
          rankLabel: input.rankLabel?.trim() || undefined,
          points: Number(input.points.toFixed(2)),
          mode: input.mode,
          note: input.note?.trim() || undefined,
          createdAt: nowIso,
        };
        const nextEntries = [entry, ...(prev.pokerEntries ?? [])];
        const idx = list.findIndex((r) => r.month === month && r.playerName === playerName);
        if (idx >= 0) {
          const existing = list[idx];
          const updated: PokerRankingRecord = {
            ...existing,
            points:
              input.mode === 'add'
                ? Number((existing.points + input.points).toFixed(2))
                : Number(input.points.toFixed(2)),
            gamesPlayed:
              input.mode === 'add'
                ? Math.max(1, existing.gamesPlayed + gamesDelta)
                : Math.max(1, existing.gamesPlayed),
            note: input.note?.trim() || existing.note,
            updatedAt: nowIso,
          };
          return {
            ...prev,
            pokerRankings: list.map((r, i) => (i === idx ? updated : r)),
            pokerEntries: nextEntries,
          };
        }
        const created: PokerRankingRecord = {
          id: `pk-${Date.now()}`,
          month,
          playerName,
          points: Number(input.points.toFixed(2)),
          gamesPlayed: Math.max(1, gamesDelta),
          note: input.note?.trim() || undefined,
          updatedAt: nowIso,
        };
        return { ...prev, pokerRankings: [created, ...list], pokerEntries: nextEntries };
      });
      return { ok: true };
    } finally {
      inFlightRef.current.delete('poker_upsert');
    }
  };

  const updatePokerRanking = async (
    id: string,
    input: { playerName: string; points: number; gamesPlayed: number; note?: string },
  ): Promise<{ ok: boolean; error?: string }> => {
    if (storageMode === 'd1') {
      try {
        await apiJson('/api/poker', {
          method: 'PUT',
          body: JSON.stringify({ id, ...input }),
        });
        await refreshPokerRankings();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '更新排名失败' };
      }
    }
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      pokerRankings: (prev.pokerRankings ?? []).map((r) =>
        r.id === id
          ? {
              ...r,
              playerName: input.playerName.trim(),
              points: Number(input.points.toFixed(2)),
              gamesPlayed: Math.max(1, Math.floor(input.gamesPlayed)),
              note: input.note?.trim() || undefined,
              updatedAt: nowIso,
            }
          : r,
      ),
    }));
    return { ok: true };
  };

  const deletePokerRanking = async (id: string): Promise<{ ok: boolean; error?: string }> => {
    if (storageMode === 'd1') {
      try {
        await apiJson(`/api/poker?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshPokerRankings();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '删除排名失败' };
      }
    }
    setState((prev) => ({
      ...prev,
      pokerRankings: (prev.pokerRankings ?? []).filter((r) => r.id !== id),
    }));
    return { ok: true };
  };

  const deletePokerEntry = async (entryId: string): Promise<{ ok: boolean; error?: string }> => {
    if (storageMode === 'd1') {
      try {
        await apiJson(`/api/poker?entryId=${encodeURIComponent(entryId)}`, { method: 'DELETE' });
        await refreshPokerRankings();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '撤销录入记录失败' };
      }
    }
    setState((prev) => {
      const entries = prev.pokerEntries ?? [];
      const target = entries.find((e) => e.id === entryId);
      let nextRankings = prev.pokerRankings ?? [];
      if (target && target.mode !== 'set') {
        nextRankings = nextRankings
          .map((r) => {
            if (r.month !== target.month || r.playerName !== target.playerName) return r;
            const nextPoints = Number((r.points - target.points).toFixed(2));
            const nextGames = r.gamesPlayed - 1;
            if (nextGames <= 0 && nextPoints <= 0) return null;
            return {
              ...r,
              points: nextPoints,
              gamesPlayed: Math.max(1, nextGames),
              updatedAt: new Date().toISOString(),
            };
          })
          .filter((r): r is PokerRankingRecord => r !== null);
      }
      return {
        ...prev,
        pokerRankings: nextRankings,
        pokerEntries: entries.filter((e) => e.id !== entryId),
      };
    });
    return { ok: true };
  };

  const savePokerSettings = async (input: {
    month: string;
    reward1: string;
    reward2: string;
    reward3: string;
    tickerDirection: 'left' | 'right';
    tickerEnabled: boolean;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (storageMode === 'd1') {
      try {
        await apiJson('/api/poker', {
          method: 'POST',
          body: JSON.stringify({ type: 'settings', ...input }),
        });
        await refreshPokerRankings();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '保存奖励设置失败' };
      }
    }

    const nowIso = new Date().toISOString();
    const record: PokerRewardSettings = {
      ...input,
      updatedAt: nowIso,
    };
    setState((prev) => {
      const list = prev.pokerSettings ?? [];
      const exists = list.some((s) => s.month === input.month);
      return {
        ...prev,
        pokerSettings: exists
          ? list.map((s) => (s.month === input.month ? record : s))
          : [record, ...list],
      };
    });
    return { ok: true };
  };

  return (
    <CigarStoreContext.Provider
      value={{
        ...state,
        pokerRankings: state.pokerRankings ?? [],
        pokerEntries: state.pokerEntries ?? [],
        pokerSettings: state.pokerSettings ?? [],
        isLoading,
        storageMode,
        currentStaffId,
        currentStaff,
        operatorName,
        checkoutOrder,
        cancelOrder,
        submitStockIn,
        cancelStockIn,
        createProduct,
        updateProduct,
        adjustProductStock,
        createMember,
        updateMember,
        deleteMember,
        topUpMember,
        repayMemberCredit,
        updateMemberDiscount,
        adjustMemberBalance,
        cancelTopUp,
        createStaff,
        updateStaff,
        deleteStaff,
        loginWithPassword,
        logout,
        holdOrder,
        removeHeldOrder,
        refreshPokerRankings,
        upsertPokerRanking,
        updatePokerRanking,
        deletePokerRanking,
        deletePokerEntry,
        savePokerSettings,
      }}
    >
      {children}
    </CigarStoreContext.Provider>
  );
};

export function useCigarStore(): CigarStoreContextValue {
  const ctx = useContext(CigarStoreContext);
  if (!ctx) {
    throw new Error('useCigarStore must be used inside CigarStoreProvider');
  }
  return ctx;
}
