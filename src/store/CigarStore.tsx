import React, { createContext, useContext, useEffect, useState } from 'react';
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
  SaleOrder,
  SaleOrderItem,
  SaleUnit,
  StaffMember,
  StaffRole,
  StockInRecord,
} from '../types';

const STORAGE_KEY = 'lacasa_cigar_erp_v5';

interface PersistedState {
  products: CigarProduct[];
  members: Member[];
  stockInRecords: StockInRecord[];
  saleOrders: SaleOrder[];
  ledgerRecords: MemberLedgerRecord[];
  heldOrders: HeldOrder[];
  staffList: StaffMember[];
  currentStaffId: string | null;
}

export interface CheckoutInput {
  items: CartItem[];
  memberId: string | null;
  discountPercent: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

export interface StockInInput {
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
  operatorName: string;
  currentStaff: StaffMember | null;
  checkoutOrder: (input: CheckoutInput) => { ok: true; order: SaleOrder } | { ok: false; error: string };
  submitStockIn: (input: StockInInput) => { ok: true; record: StockInRecord } | { ok: false; error: string };
  createProduct: (input: NewProductInput) => CigarProduct;
  updateProduct: (productId: string, input: NewProductInput) => void;
  adjustProductStock: (productId: string, newStockSticks: number) => void;
  createMember: (input: NewMemberInput) => Member;
  updateMember: (memberId: string, input: UpdateMemberInput) => void;
  topUpMember: (memberId: string, amount: number, note?: string) => { ok: boolean; error?: string };
  repayMemberCredit: (
    memberId: string,
    amount: number,
    via: 'cash' | 'balance',
    note?: string,
  ) => { ok: boolean; error?: string };
  updateMemberDiscount: (memberId: string, discountPercent: number) => void;
  createStaff: (input: StaffInput) => StaffMember;
  updateStaff: (staffId: string, input: StaffInput) => { ok: boolean; error?: string };
  deleteStaff: (staffId: string) => { ok: boolean; error?: string };
  switchCurrentStaff: (staffId: string, pin?: string) => { ok: boolean; error?: string };
  loginWithPassword: (identifier: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  holdOrder: (order: Omit<HeldOrder, 'id' | 'createdAt'>) => void;
  removeHeldOrder: (heldId: string) => void;
  resetDemoData: () => void;
}

const CigarStoreContext = createContext<CigarStoreContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.products && parsed.members && parsed.stockInRecords && parsed.saleOrders) {
        const defaultImgById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p.imageUrl]));
        const products = parsed.products.map((p) => ({
          ...p,
          imageUrl: p.imageUrl ?? defaultImgById.get(p.id),
        }));
        const staffList = parsed.staffList && parsed.staffList.length > 0 ? parsed.staffList : INITIAL_STAFF;
        const currentStaffId =
          parsed.currentStaffId === null
            ? null
            : parsed.currentStaffId && staffList.some((s) => s.id === parsed.currentStaffId)
              ? parsed.currentStaffId
              : null;
        return {
          products,
          members: parsed.members,
          stockInRecords: parsed.stockInRecords,
          saleOrders: parsed.saleOrders,
          ledgerRecords: parsed.ledgerRecords ?? INITIAL_LEDGER_RECORDS,
          heldOrders: parsed.heldOrders ?? [],
          staffList,
          currentStaffId,
        };
      }
    }
  } catch {
    // Fallback to seed data if localStorage is unavailable or corrupted
  }
  return {
    products: INITIAL_PRODUCTS,
    members: INITIAL_MEMBERS,
    stockInRecords: INITIAL_STOCKIN_RECORDS,
    saleOrders: INITIAL_SALE_ORDERS,
    ledgerRecords: INITIAL_LEDGER_RECORDS,
    heldOrders: [],
    staffList: INITIAL_STAFF,
    currentStaffId: null,
  };
}

function generateSeqNo(prefix: string, count: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(count + 1).padStart(3, '0');
  return `${prefix}-${y}${m}${d}-${seq}`;
}

export const CigarStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const currentStaff = state.currentStaffId
    ? state.staffList.find((s) => s.id === state.currentStaffId) ?? null
    : null;
  const operatorName = currentStaff
    ? `${currentStaff.name} (${currentStaff.role === 'admin' ? '管理员' : '收银员'})`
    : '未登录';

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const checkoutOrder = (input: CheckoutInput): { ok: true; order: SaleOrder } | { ok: false; error: string } => {
    if (input.items.length === 0) {
      return { ok: false, error: '购物车为空，请先选择雪茄或饮品' };
    }

    const member = input.memberId ? state.members.find((m) => m.id === input.memberId) ?? null : null;

    if ((input.paymentMethod === 'member_balance' || input.paymentMethod === 'member_credit') && !member) {
      return { ok: false, error: '会员扣款或会员挂账需先绑定一位会员' };
    }

    // Validate stock availability per product
    const sticksNeededByProduct = new Map<string, number>();
    const orderItems: SaleOrderItem[] = [];

    for (const item of input.items) {
      const prod = state.products.find((p) => p.id === item.productId);
      if (!prod) {
        return { ok: false, error: '部分商品已不存在，请刷新购物车' };
      }
      const sticksPerUnit = item.unit === 'box' ? prod.boxSize : 1;
      const sticksDeducted = sticksPerUnit * item.quantity;
      const prevNeeded = sticksNeededByProduct.get(prod.id) ?? 0;
      const totalNeeded = prevNeeded + sticksDeducted;
      if (totalNeeded > prod.stockSticks) {
        return {
          ok: false,
          error: `「${prod.name}」库存不足（当前余 ${prod.stockSticks} ${prod.unitLabel}，需出库 ${totalNeeded} ${prod.unitLabel}）`,
        };
      }
      sticksNeededByProduct.set(prod.id, totalNeeded);

      const unitPrice = item.unit === 'box' ? prod.boxPrice : prod.stickPrice;
      orderItems.push({
        productId: prod.id,
        productName: prod.name,
        unit: item.unit,
        quantity: item.quantity,
        sticksDeducted,
        unitPrice,
        lineSubtotal: unitPrice * item.quantity,
      });
    }

    const subtotal = orderItems.reduce((sum, i) => sum + i.lineSubtotal, 0);
    const clampedDiscount = Math.min(100, Math.max(10, input.discountPercent));
    const discountedTotal = Number(((subtotal * clampedDiscount) / 100).toFixed(2));
    const isGift = input.paymentMethod === 'gift';
    const finalAmount = isGift ? 0 : discountedTotal;
    const discountAmount = isGift ? subtotal : Number((subtotal - finalAmount).toFixed(2));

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
      const availableCredit = Math.max(0, member.creditLimit - member.creditTab);
      return {
        ok: false,
        error: `超出会员可用挂账额度（剩余可用额度 ¥${availableCredit.toFixed(2)}）`,
      };
    }

    const nowIso = new Date().toISOString();
    const newOrder: SaleOrder = {
      id: `so-${Date.now()}`,
      orderNo: generateSeqNo('CS', state.saleOrders.length),
      memberId: member?.id ?? null,
      memberName: member ? member.name : '散客',
      items: orderItems,
      subtotal,
      discountPercent: isGift ? 0 : clampedDiscount,
      discountAmount,
      finalAmount,
      paymentMethod: input.paymentMethod,
      note: input.note?.trim() || undefined,
      operator: operatorName,
      createdAt: nowIso,
    };

    const nextProducts = state.products.map((p) => {
      const deduct = sticksNeededByProduct.get(p.id);
      return deduct ? { ...p, stockSticks: p.stockSticks - deduct } : p;
    });

    let nextMembers = state.members;
    let nextLedger = state.ledgerRecords;

    if (member && (input.paymentMethod === 'member_balance' || input.paymentMethod === 'member_credit')) {
      nextMembers = state.members.map((m) => {
        if (m.id !== member.id) return m;
        if (input.paymentMethod === 'member_balance') {
          return { ...m, balance: Number((m.balance - finalAmount).toFixed(2)) };
        }
        return { ...m, creditTab: Number((m.creditTab + finalAmount).toFixed(2)) };
      });

      const ledgerEntry: MemberLedgerRecord = {
        id: `ml-${Date.now()}`,
        memberId: member.id,
        memberName: member.name,
        type: input.paymentMethod === 'member_balance' ? 'consume_balance' : 'credit_charge',
        amount: finalAmount,
        note: `订单 ${newOrder.orderNo} ${input.paymentMethod === 'member_balance' ? '会员扣款' : '会员挂账'}`,
        operator: operatorName,
        createdAt: nowIso,
      };
      nextLedger = [ledgerEntry, ...state.ledgerRecords];
    }

    setState((prev) => ({
      ...prev,
      products: nextProducts,
      members: nextMembers,
      saleOrders: [newOrder, ...prev.saleOrders],
      ledgerRecords: nextLedger,
    }));

    return { ok: true, order: newOrder };
  };

  const submitStockIn = (
    input: StockInInput,
  ): { ok: true; record: StockInRecord } | { ok: false; error: string } => {
    const prod = state.products.find((p) => p.id === input.productId);
    if (!prod) {
      return { ok: false, error: '请选择有效的雪茄商品' };
    }
    if (input.quantity <= 0) {
      return { ok: false, error: '入库数量必须大于 0' };
    }
    if (input.unitCost < 0) {
      return { ok: false, error: '进货单价不能为负数' };
    }

    const sticksAdded = input.unit === 'box' ? input.quantity * prod.boxSize : input.quantity;
    const totalCost = Number((input.quantity * input.unitCost).toFixed(2));
    const unitCostPerStick = sticksAdded > 0 ? Number((totalCost / sticksAdded).toFixed(2)) : prod.costPrice;

    const record: StockInRecord = {
      id: `si-${Date.now()}`,
      batchNo: generateSeqNo('IN', state.stockInRecords.length),
      productId: prod.id,
      productName: prod.name,
      unit: input.unit,
      quantityInput: input.quantity,
      sticksAdded,
      unitCost: input.unitCost,
      totalCost,
      humidorLocation: input.humidorLocation.trim() || prod.humidorLocation,
      operator: operatorName,
      note: input.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === prod.id
          ? {
              ...p,
              stockSticks: p.stockSticks + sticksAdded,
              humidorLocation: record.humidorLocation,
              costPrice: unitCostPerStick > 0 ? unitCostPerStick : p.costPrice,
            }
          : p,
      ),
      stockInRecords: [record, ...prev.stockInRecords],
    }));

    return { ok: true, record };
  };

  const createProduct = (input: NewProductInput): CigarProduct => {
    const prod: CigarProduct = {
      id: `p-${Date.now()}`,
      sku: input.sku.trim() || `CG-${Date.now().toString().slice(-5)}`,
      name: input.name.trim(),
      englishName: input.englishName.trim() || input.name.trim(),
      origin: input.origin.trim() || '古巴',
      category: input.category,
      ringGauge: input.ringGauge,
      lengthMm: input.lengthMm,
      strength: input.strength,
      imageUrl: input.imageUrl?.trim() || undefined,
      humidorLocation: input.humidorLocation.trim() || 'A-01',
      stockSticks: 0,
      lowStockThreshold: input.lowStockThreshold,
      costPrice: input.costPrice,
      stickPrice: input.stickPrice,
      boxSize: input.boxSize,
      boxPrice: input.boxPrice,
      unitLabel: input.category === 'spirits' ? '杯' : '支',
    };
    setState((prev) => ({ ...prev, products: [prod, ...prev.products] }));
    return prod;
  };

  const adjustProductStock = (productId: string, newStockSticks: number) => {
    const safeStock = Math.max(0, Math.floor(newStockSticks));
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? { ...p, stockSticks: safeStock } : p)),
    }));
  };

  const updateProduct = (productId: string, input: NewProductInput) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId
          ? {
              ...p,
              sku: input.sku.trim() || p.sku,
              name: input.name.trim() || p.name,
              englishName: input.englishName.trim() || input.name.trim() || p.englishName,
              origin: input.origin.trim() || p.origin,
              category: input.category,
              ringGauge: input.ringGauge,
              lengthMm: input.lengthMm,
              strength: input.strength,
              imageUrl: input.imageUrl?.trim() || undefined,
              humidorLocation: input.humidorLocation.trim() || p.humidorLocation,
              costPrice: input.costPrice,
              stickPrice: input.stickPrice,
              boxSize: Math.max(1, input.boxSize),
              boxPrice: input.boxPrice,
              lowStockThreshold: input.lowStockThreshold,
              unitLabel: input.category === 'spirits' ? '杯' : '支',
            }
          : p,
      ),
    }));
  };

  const createMember = (input: NewMemberInput): Member => {
    const member: Member = {
      id: `m-${Date.now()}`,
      name: input.name.trim(),
      phone: input.phone.trim(),
      tier: input.tier,
      defaultDiscountPercent: input.defaultDiscountPercent,
      balance: Math.max(0, input.initialBalance),
      creditTab: 0,
      creditLimit: Math.max(0, input.creditLimit),
      lockerNumber: input.lockerNumber?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const nextLedger =
      member.balance > 0
        ? [
            {
              id: `ml-${Date.now()}`,
              memberId: member.id,
              memberName: member.name,
              type: 'topup' as const,
              amount: member.balance,
              note: '开卡初始储值',
              operator: operatorName,
              createdAt: new Date().toISOString(),
            },
            ...state.ledgerRecords,
          ]
        : state.ledgerRecords;

    setState((prev) => ({
      ...prev,
      members: [member, ...prev.members],
      ledgerRecords: nextLedger,
    }));
    return member;
  };

  const topUpMember = (memberId: string, amount: number, note?: string) => {
    if (amount <= 0) return { ok: false, error: '充值金额必须大于 0' };
    const member = state.members.find((m) => m.id === memberId);
    if (!member) return { ok: false, error: '未找到该会员' };

    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, balance: Number((m.balance + amount).toFixed(2)) } : m,
      ),
      ledgerRecords: [
        {
          id: `ml-${Date.now()}`,
          memberId,
          memberName: member.name,
          type: 'topup',
          amount,
          note: note?.trim() || '会员储值充值',
          operator: operatorName,
          createdAt: nowIso,
        },
        ...prev.ledgerRecords,
      ],
    }));
    return { ok: true };
  };

  const repayMemberCredit = (
    memberId: string,
    amount: number,
    via: 'cash' | 'balance',
    note?: string,
  ) => {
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
      members: prev.members.map((m) => {
        if (m.id !== memberId) return m;
        return {
          ...m,
          creditTab: Number((m.creditTab - amount).toFixed(2)),
          balance: via === 'balance' ? Number((m.balance - amount).toFixed(2)) : m.balance,
        };
      }),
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
  };

  const updateMemberDiscount = (memberId: string, discountPercent: number) => {
    const safe = Math.min(100, Math.max(10, Math.round(discountPercent)));
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, defaultDiscountPercent: safe } : m,
      ),
    }));
  };

  const updateMember = (memberId: string, input: UpdateMemberInput) => {
    const safeDiscount = Math.min(100, Math.max(10, Math.round(input.defaultDiscountPercent)));
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              name: input.name.trim() || m.name,
              phone: input.phone.trim() || m.phone,
              tier: input.tier,
              defaultDiscountPercent: safeDiscount,
              creditLimit: Math.max(0, input.creditLimit),
              lockerNumber: input.lockerNumber?.trim() || undefined,
            }
          : m,
      ),
    }));
  };

  const createStaff = (input: StaffInput): StaffMember => {
    const staff: StaffMember = {
      id: `st-${Date.now()}`,
      name: input.name.trim(),
      phone: input.phone.trim(),
      role: input.role,
      pin: input.pin.trim() || '1234',
      active: input.active,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, staffList: [...prev.staffList, staff] }));
    return staff;
  };

  const updateStaff = (staffId: string, input: StaffInput): { ok: boolean; error?: string } => {
    const target = state.staffList.find((s) => s.id === staffId);
    if (!target) return { ok: false, error: '未找到该员工' };
    const adminCount = state.staffList.filter((s) => s.role === 'admin' && s.active).length;
    if (
      target.role === 'admin' &&
      target.active &&
      (input.role !== 'admin' || !input.active) &&
      adminCount <= 1
    ) {
      return { ok: false, error: '系统至少需要保留 1 名在岗管理员' };
    }
    setState((prev) => ({
      ...prev,
      staffList: prev.staffList.map((s) =>
        s.id === staffId
          ? {
              ...s,
              name: input.name.trim() || s.name,
              phone: input.phone.trim() || s.phone,
              role: input.role,
              pin: input.pin.trim() || s.pin,
              active: input.active,
            }
          : s,
      ),
    }));
    return { ok: true };
  };

  const deleteStaff = (staffId: string): { ok: boolean; error?: string } => {
    if (staffId === state.currentStaffId) {
      return { ok: false, error: '不能删除当前正在当班的账号，请先切换当班人员' };
    }
    const target = state.staffList.find((s) => s.id === staffId);
    if (!target) return { ok: false, error: '未找到该员工' };
    const adminCount = state.staffList.filter((s) => s.role === 'admin').length;
    if (target.role === 'admin' && adminCount <= 1) {
      return { ok: false, error: '系统至少需要保留 1 名管理员账号' };
    }
    setState((prev) => ({
      ...prev,
      staffList: prev.staffList.filter((s) => s.id !== staffId),
    }));
    return { ok: true };
  };

  const switchCurrentStaff = (staffId: string, pin?: string): { ok: boolean; error?: string } => {
    const target = state.staffList.find((s) => s.id === staffId);
    if (!target) return { ok: false, error: '未找到该员工' };
    if (!target.active) return { ok: false, error: '该账号已停用，无法切换上岗' };
    if (pin !== undefined && pin !== target.pin) {
      return { ok: false, error: '登录密码不正确' };
    }
    setState((prev) => ({ ...prev, currentStaffId: target.id }));
    return { ok: true };
  };

  const loginWithPassword = (
    identifier: string,
    password: string,
  ): { ok: boolean; error?: string } => {
    const q = identifier.trim();
    if (!q || !password.trim()) {
      return { ok: false, error: '请输入账号和密码' };
    }
    const target = state.staffList.find((s) => s.name === q || s.phone === q);
    if (!target) {
      return { ok: false, error: '未找到该管理员或收银员账号' };
    }
    if (!target.active) {
      return { ok: false, error: '该账号已被停用，请联系管理员' };
    }
    if (target.pin !== password) {
      return { ok: false, error: '密码错误，请重试' };
    }
    setState((prev) => ({ ...prev, currentStaffId: target.id }));
    return { ok: true };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentStaffId: null }));
  };

  const holdOrder = (order: Omit<HeldOrder, 'id' | 'createdAt'>) => {
    const held: HeldOrder = {
      ...order,
      id: `hold-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, heldOrders: [held, ...prev.heldOrders] }));
  };

  const removeHeldOrder = (heldId: string) => {
    setState((prev) => ({
      ...prev,
      heldOrders: prev.heldOrders.filter((h) => h.id !== heldId),
    }));
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      products: INITIAL_PRODUCTS,
      members: INITIAL_MEMBERS,
      stockInRecords: INITIAL_STOCKIN_RECORDS,
      saleOrders: INITIAL_SALE_ORDERS,
      ledgerRecords: INITIAL_LEDGER_RECORDS,
      heldOrders: [],
      staffList: INITIAL_STAFF,
      currentStaffId: INITIAL_STAFF[0].id,
    };
    setState(fresh);
  };

  return (
    <CigarStoreContext.Provider
      value={{
        ...state,
        operatorName,
        currentStaff,
        checkoutOrder,
        submitStockIn,
        createProduct,
        updateProduct,
        adjustProductStock,
        createMember,
        updateMember,
        topUpMember,
        repayMemberCredit,
        updateMemberDiscount,
        createStaff,
        updateStaff,
        deleteStaff,
        switchCurrentStaff,
        loginWithPassword,
        logout,
        holdOrder,
        removeHeldOrder,
        resetDemoData,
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
