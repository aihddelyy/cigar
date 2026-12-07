export type CigarCategory =
  | 'classic_habano'
  | 'hunter_series'
  | 'regional_select'
  | 'domestic_select'
  | 'spirits';

export type PaymentMethod = 'cash' | 'member_balance' | 'member_credit' | 'gift';

export type SaleUnit = 'stick' | 'box';

export type NavTab = 'overview' | 'pos' | 'stockin' | 'inventory' | 'members' | 'poker' | 'staff';

export interface PokerRankingRecord {
  id: string;
  month: string; // YYYY-MM
  playerName: string;
  points: number;
  gamesPlayed: number;
  note?: string;
  updatedAt: string;
}

export interface PokerEntryRecord {
  id: string;
  month: string; // YYYY-MM
  sessionCode: string; // e.g. 2026120701
  playerName: string;
  rankLabel?: string;
  points: number;
  mode: 'add' | 'set';
  note?: string;
  createdAt: string;
}

export interface PokerRewardSettings {
  month: string;
  reward1: string;
  reward2: string;
  reward3: string;
  tickerDirection: 'left' | 'right';
  tickerEnabled: boolean;
  updatedAt: string;
}

export type StaffRole = 'admin' | 'cashier';

export interface StaffMember {
  id: string;
  name: string;
  phone: string;
  role: StaffRole;
  pin: string;
  active: boolean;
  createdAt: string;
}

export interface CigarProduct {
  id: string;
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
  /** Total remaining stock in single sticks (or bottles/servings for spirits) */
  stockSticks: number;
  lowStockThreshold: number;
  /** Cost per single stick */
  costPrice: number;
  /** Retail price per single stick */
  stickPrice: number;
  /** Number of sticks in one full box (1 if sold singly only, e.g. spirits) */
  boxSize: number;
  /** Retail price per full box */
  boxPrice: number;
  unitLabel: string; // e.g., "支" or "杯"
}

export type MemberTier = '黑金黑卡 VIP' | '铂金 VIP' | '黄金会员' | '标准会员';

export interface Member {
  id: string;
  name: string;
  phone: string;
  tier: MemberTier;
  /** Default discount percentage, e.g. 85 means 8.5折 (85%) */
  defaultDiscountPercent: number;
  /** Stored prepaid balance in CNY */
  balance: number;
  /** Current outstanding credit tab (挂账金额) in CNY */
  creditTab: number;
  /** Maximum credit limit in CNY */
  creditLimit: number;
  lockerNumber?: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  unit: SaleUnit;
  quantity: number;
}

export interface HeldOrder {
  id: string;
  label: string;
  memberId: string | null;
  discountPercent: number;
  discountMode?: 'percent' | 'amount';
  discountDeductionAmount?: number;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  createdAt: string;
}

export interface SaleOrderItem {
  productId: string;
  productName: string;
  unit: SaleUnit;
  quantity: number;
  sticksDeducted: number;
  unitPrice: number;
  lineSubtotal: number;
}

export interface SaleOrder {
  id: string;
  orderNo: string;
  memberId: string | null;
  memberName: string;
  items: SaleOrderItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  paymentMethod: PaymentMethod;
  note?: string;
  operator: string;
  createdAt: string;
}

export interface StockInRecord {
  id: string;
  batchNo: string;
  productId: string;
  productName: string;
  unit: SaleUnit;
  quantityInput: number;
  sticksAdded: number;
  unitCost: number;
  totalCost: number;
  humidorLocation: string;
  operator: string;
  note?: string;
  createdAt: string;
}

export interface MemberLedgerRecord {
  id: string;
  memberId: string;
  memberName: string;
  type:
    | 'topup'
    | 'repay_cash'
    | 'repay_balance'
    | 'consume_balance'
    | 'credit_charge'
    | 'refund'
    | 'adjust_balance';
  amount: number;
  note?: string;
  operator: string;
  createdAt: string;
}
