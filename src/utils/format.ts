import { CigarCategory, PaymentMethod } from '../types';

export function formatCNY(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCNYDecimal(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDiscountLabel(percent: number): string {
  if (percent >= 100) return '原价';
  const zhe = percent / 10;
  return `${Number.isInteger(zhe) ? zhe : zhe.toFixed(1)}折`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${min}`;
}

export const CATEGORY_LABELS: Record<'all' | CigarCategory, string> = {
  all: '全部雪茄',
  classic_habano: '经典 Habano',
  hunter_series: '猎人系列',
  regional_select: '地区特选',
  domestic_select: '国烟精选',
  spirits: '配套饮品',
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  cash: {
    label: '现金结账',
    shortLabel: '现金/刷卡',
    badgeClass: 'bg-sage/15 text-sage border-sage/30',
  },
  member_balance: {
    label: '会员扣款',
    shortLabel: '会员储值扣款',
    badgeClass: 'bg-brass/15 text-brass border-brass/30',
  },
  member_credit: {
    label: '会员挂账',
    shortLabel: '会员签单挂账',
    badgeClass: 'bg-amber-aged/15 text-amber-aged border-amber-aged/30',
  },
  gift: {
    label: '赠送',
    shortLabel: '贵宾赠送/招待',
    badgeClass: 'bg-ivory/10 text-ivory/80 border-ivory/20',
  },
};
