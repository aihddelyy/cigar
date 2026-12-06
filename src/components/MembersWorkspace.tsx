import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Crown,
  Download,
  Edit3,
  Percent,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { UpdateMemberInput, useCigarStore } from '../store/CigarStore';
import { Member, MemberLedgerRecord, MemberTier } from '../types';
import { downloadCsv } from '../utils/csv';
import { formatCNY, formatCNYDecimal, formatDateTime, formatDiscountLabel } from '../utils/format';

export const MembersWorkspace: React.FC = () => {
  const {
    members,
    ledgerRecords,
    currentStaff,
    createMember,
    updateMember,
    deleteMember,
    topUpMember,
    repayMemberCredit,
    updateMemberDiscount,
    adjustMemberBalance,
    cancelTopUp,
  } = useCigarStore();

  const isAdmin = currentStaff?.role === 'admin';

  const [search, setSearch] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(members[0]?.id ?? '');

  // Modals
  const [newMemberOpen, setNewMemberOpen] = useState(false);
  const [topUpTarget, setTopUpTarget] = useState<Member | null>(null);
  const [topUpAmount, setTopUpAmount] = useState<number>(5000);
  const [topUpAutoDeduct, setTopUpAutoDeduct] = useState<boolean>(true);
  const [repayTarget, setRepayTarget] = useState<Member | null>(null);
  const [repayAmount, setRepayAmount] = useState<number>(0);
  const [repayVia, setRepayVia] = useState<'cash' | 'balance'>('cash');
  const [discountTarget, setDiscountTarget] = useState<Member | null>(null);
  const [discountVal, setDiscountVal] = useState<number>(85);
  const [adjustBalanceTarget, setAdjustBalanceTarget] = useState<Member | null>(null);
  const [newBalanceVal, setNewBalanceVal] = useState<number>(0);
  const [adjustBalanceNote, setAdjustBalanceNote] = useState('');
  const [cancelTopUpTarget, setCancelTopUpTarget] = useState<MemberLedgerRecord | null>(null);
  const [deleteMemberTarget, setDeleteMemberTarget] = useState<Member | null>(null);
  const [editTarget, setEditTarget] = useState<Member | null>(null);
  const [editForm, setEditForm] = useState<UpdateMemberInput>({
    name: '',
    phone: '',
    tier: '黄金会员',
    defaultDiscountPercent: 90,
    creditLimit: 20000,
    lockerNumber: '',
  });
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmittingMemberAction, setIsSubmittingMemberAction] = useState(false);

  const [newMemberForm, setNewMemberForm] = useState({
    name: '',
    phone: '',
    tier: '标准会员' as MemberTier,
    defaultDiscountPercent: 100,
    initialBalance: 0,
    creditLimit: 0,
    lockerNumber: '',
  });

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        (m.lockerNumber?.toLowerCase().includes(q) ?? false),
    );
  }, [members, search]);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) ?? filteredMembers[0] ?? null,
    [members, selectedMemberId, filteredMembers],
  );

  const memberLedger = useMemo(() => {
    if (!selectedMember) return [];
    return ledgerRecords.filter((r) => r.memberId === selectedMember.id);
  }, [ledgerRecords, selectedMember]);

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberForm.name.trim() || !newMemberForm.phone.trim()) return;
    const created = await createMember(newMemberForm);
    setSelectedMemberId(created.id);
    setNewMemberOpen(false);
    setNewMemberForm({
      name: '',
      phone: '',
      tier: '标准会员',
      defaultDiscountPercent: 100,
      initialBalance: 0,
      creditLimit: 0,
      lockerNumber: '',
    });
  };

  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpTarget || isSubmittingMemberAction) return;
    setModalError(null);
    setIsSubmittingMemberAction(true);
    try {
      const res = await topUpMember(
        topUpTarget.id,
        topUpAmount,
        undefined,
        undefined,
        topUpTarget.creditTab > 0 && topUpAutoDeduct,
      );
      if (!res.ok) {
        setModalError(res.error ?? '充值失败');
        return;
      }
      setTopUpTarget(null);
    } finally {
      setIsSubmittingMemberAction(false);
    }
  };

  const handleConfirmCancelTopUp = async () => {
    if (!cancelTopUpTarget || isSubmittingMemberAction) return;
    setModalError(null);
    setIsSubmittingMemberAction(true);
    try {
      const res = await cancelTopUp(cancelTopUpTarget.id);
      if (!res.ok) {
        setModalError(res.error ?? '撤销充值失败');
        return;
      }
      setCancelTopUpTarget(null);
    } finally {
      setIsSubmittingMemberAction(false);
    }
  };

  const handleConfirmDeleteMember = async () => {
    if (!deleteMemberTarget || isSubmittingMemberAction) return;
    setModalError(null);
    setIsSubmittingMemberAction(true);
    try {
      const res = await deleteMember(deleteMemberTarget.id);
      if (!res.ok) {
        setModalError(res.error ?? '删除会员失败');
        return;
      }
      if (selectedMemberId === deleteMemberTarget.id) {
        setSelectedMemberId('');
      }
      setDeleteMemberTarget(null);
    } finally {
      setIsSubmittingMemberAction(false);
    }
  };

  const handleRepaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repayTarget || isSubmittingMemberAction) return;
    setModalError(null);
    setIsSubmittingMemberAction(true);
    try {
      const res = await repayMemberCredit(repayTarget.id, repayAmount, repayVia);
      if (!res.ok) {
        setModalError(res.error ?? '还款失败');
        return;
      }
      setRepayTarget(null);
    } finally {
      setIsSubmittingMemberAction(false);
    }
  };

  const handleDiscountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountTarget) return;
    await updateMemberDiscount(discountTarget.id, discountVal);
    setDiscountTarget(null);
  };

  const openEditMember = (m: Member) => {
    setEditTarget(m);
    setEditForm({
      name: m.name,
      phone: m.phone,
      tier: m.tier,
      defaultDiscountPercent: m.defaultDiscountPercent,
      creditLimit: m.creditLimit,
      lockerNumber: m.lockerNumber ?? '',
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editForm.name.trim()) return;
    await updateMember(editTarget.id, editForm);
    setEditTarget(null);
  };

  const handleAdjustBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustBalanceTarget || isSubmittingMemberAction) return;
    setModalError(null);
    setIsSubmittingMemberAction(true);
    try {
      const res = await adjustMemberBalance(
        adjustBalanceTarget.id,
        newBalanceVal,
        adjustBalanceNote,
      );
      if (!res.ok) {
        setModalError(res.error ?? '余额调整失败');
        return;
      }
      setAdjustBalanceTarget(null);
      setAdjustBalanceNote('');
    } finally {
      setIsSubmittingMemberAction(false);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-ivory">
            会员储值与挂账核销
          </h1>
          <p className="text-sm text-ash mt-0.5">
            管理 VIP 会员等级、专属折扣、储值余额充值及签单挂账还款
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            disabled={filteredMembers.length === 0}
            onClick={() =>
              downloadCsv(
                `会员余额与挂账汇总_${new Date().toISOString().slice(0, 10)}.csv`,
                [
                  '姓名',
                  '手机号',
                  '会员等级',
                  '默认折扣(%)',
                  '储值余额(元)',
                  '已挂账金额(元)',
                  '信用额度(元)',
                  '剩余可用额度(元)',
                  '私藏柜编号',
                ],
                filteredMembers.map((m) => [
                  m.name,
                  m.phone,
                  m.tier,
                  m.defaultDiscountPercent,
                  m.balance,
                  m.creditTab,
                  m.creditLimit,
                  Math.max(0, m.creditLimit - m.creditTab),
                  m.lockerNumber ?? '',
                ]),
              )
            }
            className="px-3.5 py-2.5 rounded-xl bg-cedar hover:bg-brass/15 text-ash hover:text-brass border border-brass/20 text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>导出 CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setNewMemberOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-brass hover:bg-brass-light text-espresso text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>新增 VIP 会员</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Member List */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索会员姓名、手机号或私藏柜号..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cedar border border-brass/20 text-sm text-ivory placeholder:text-ash/70 focus:outline-none focus:border-brass"
            />
          </div>

          <div className="space-y-2.5">
            {filteredMembers.map((m) => {
              const active = selectedMember?.id === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedMemberId(m.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer space-y-3 ${
                    active
                      ? 'bg-mahogany/90 border-brass'
                      : 'bg-cedar border-brass/15 hover:border-brass/35'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-ivory">{m.name}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30 font-medium">
                          {m.tier} · {formatDiscountLabel(m.defaultDiscountPercent)}
                        </span>
                        {m.lockerNumber && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-espresso text-ash font-mono">
                            {m.lockerNumber}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-ash mt-1">{m.phone}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-brass/10 text-xs">
                    <div>
                      <span className="text-ash">储值余额</span>
                      <div className="font-mono text-sm font-bold text-sage mt-0.5">
                        {formatCNYDecimal(m.balance)}
                      </div>
                    </div>
                    <div>
                      <span className="text-ash">已挂账金额</span>
                      <div
                        className={`font-mono text-sm font-bold mt-0.5 ${
                          m.creditTab > 0 ? 'text-amber-aged' : 'text-ash'
                        }`}
                      >
                        {formatCNYDecimal(m.creditTab)}
                      </div>
                    </div>
                    <div>
                      <span className="text-ash">剩余可用额度</span>
                      <div className="font-mono text-sm font-bold text-ivory mt-0.5">
                        {formatCNY(Math.max(0, m.creditLimit - m.creditTab))}
                        <span className="text-[11px] font-normal text-ash">
                          /{formatCNY(m.creditLimit)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setModalError(null);
                        setTopUpAmount(5000);
                        setTopUpAutoDeduct(true);
                        setTopUpTarget(m);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-brass/15 hover:bg-brass text-brass hover:text-espresso border border-brass/30 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      <span>充值</span>
                    </button>
                    <button
                      type="button"
                      disabled={m.creditTab <= 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setModalError(null);
                        setRepayAmount(m.creditTab);
                        setRepayVia('cash');
                        setRepayTarget(m);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-aged/15 hover:bg-amber-aged text-amber-aged hover:text-espresso border border-amber-aged/30 text-xs font-semibold flex items-center gap-1 disabled:opacity-35 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>核销挂账</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDiscountVal(m.defaultDiscountPercent);
                        setDiscountTarget(m);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-mahogany hover:bg-espresso text-ash hover:text-ivory border border-brass/15 text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Percent className="w-3.5 h-3.5" />
                      <span>调整折扣</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditMember(m);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-mahogany hover:bg-espresso text-ash hover:text-brass border border-brass/15 text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>编辑</span>
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModalError(null);
                            setNewBalanceVal(m.balance);
                            setAdjustBalanceNote('');
                            setAdjustBalanceTarget(m);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-mahogany hover:bg-espresso text-ash hover:text-sage border border-brass/15 text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>调整余额</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModalError(null);
                            setDeleteMemberTarget(m);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 hover:border-crimson/40 text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>删除</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Member Ledger */}
        <div className="lg:col-span-5 rounded-xl bg-cedar border border-brass/15 overflow-hidden self-start">
          <div className="p-4 border-b border-brass/15 flex items-center gap-2">
            <Crown className="w-4 h-4 text-brass" />
            <h2 className="text-base font-semibold text-ivory">
              {selectedMember ? `${selectedMember.name} · 资金与挂账明细` : '会员明细'}
            </h2>
          </div>

          <div className="divide-y divide-brass/10 max-h-[520px] overflow-y-auto">
            {memberLedger.length === 0 ? (
              <div className="p-8 text-center text-xs text-ash">暂无资金或挂账流水记录</div>
            ) : (
              memberLedger.map((rec) => {
                const isPositive = rec.type === 'topup' || rec.type === 'repay_cash' || rec.type === 'repay_balance';
                const labelMap = {
                  topup: '储值充值',
                  repay_cash: '现金还挂账',
                  repay_balance: '余额抵挂账',
                  consume_balance: '储值消费',
                  credit_charge: '新增挂账',
                  refund: '订单撤销冲正',
                  adjust_balance: '余额调整',
                } as const;
                return (
                  <div key={rec.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-ivory">{labelMap[rec.type]}</div>
                      <div className="text-[11px] text-ash mt-0.5">
                        {rec.note} · {formatDateTime(rec.createdAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        className={`font-mono text-sm font-bold ${
                          rec.type === 'credit_charge'
                            ? 'text-amber-aged'
                            : isPositive
                              ? 'text-sage'
                              : 'text-ivory'
                        }`}
                      >
                        {rec.type === 'consume_balance' ? '-' : '+'}
                        {formatCNYDecimal(rec.amount)}
                      </div>
                      {rec.type === 'topup' && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalError(null);
                            setCancelTopUpTarget(rec);
                          }}
                          className="px-2 py-1 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 hover:border-crimson/40 text-[11px] font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>撤销</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* New Member Modal */}
      {newMemberOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMember}
            className="w-full max-w-md rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">登记新 VIP 会员</h3>
              <button
                type="button"
                onClick={() => setNewMemberOpen(false)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-ash">会员姓名 *</label>
                <input
                  required
                  value={newMemberForm.name}
                  onChange={(e) => setNewMemberForm({ ...newMemberForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">手机号 *</label>
                <input
                  required
                  value={newMemberForm.phone}
                  onChange={(e) => setNewMemberForm({ ...newMemberForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">会员等级</label>
                <select
                  value={newMemberForm.tier}
                  onChange={(e) =>
                    setNewMemberForm({ ...newMemberForm, tier: e.target.value as MemberTier })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                >
                  <option value="黑金黑卡 VIP">黑金黑卡 VIP</option>
                  <option value="铂金 VIP">铂金 VIP</option>
                  <option value="黄金会员">黄金会员</option>
                  <option value="标准会员">标准会员</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-ash">默认折扣 (%)</label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={newMemberForm.defaultDiscountPercent}
                  onChange={(e) =>
                    setNewMemberForm({
                      ...newMemberForm,
                      defaultDiscountPercent: Number(e.target.value) || 100,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">开卡储值 (¥)</label>
                <input
                  type="number"
                  min={0}
                  value={newMemberForm.initialBalance}
                  onChange={(e) =>
                    setNewMemberForm({
                      ...newMemberForm,
                      initialBalance: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">挂账信用额度 (¥)</label>
                <input
                  type="number"
                  min={0}
                  value={newMemberForm.creditLimit}
                  onChange={(e) =>
                    setNewMemberForm({
                      ...newMemberForm,
                      creditLimit: Number(e.target.value) || 0,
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
              确认开卡
            </button>
          </form>
        </div>
      )}

      {/* Top-up Modal */}
      {topUpTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleTopUpSubmit}
            className="w-full max-w-sm rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">会员储值充值 · {topUpTarget.name}</h3>
              <button
                type="button"
                onClick={() => setTopUpTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">充值金额 (¥)</label>
              <input
                type="number"
                min={1}
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(Number(e.target.value) || 0)}
                className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/25 font-mono text-base text-ivory"
              />
            </div>
            {topUpTarget.creditTab > 0 && (
              <div className="p-3 rounded-xl bg-amber-aged/10 border border-amber-aged/30 space-y-2 text-xs">
                <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                  <span className="text-ivory font-medium">
                    充值后自动优先抵扣挂账（待核销 {formatCNYDecimal(topUpTarget.creditTab)}）
                  </span>
                  <input
                    type="checkbox"
                    checked={topUpAutoDeduct}
                    onChange={(e) => setTopUpAutoDeduct(e.target.checked)}
                    className="rounded border-amber-aged/50 bg-mahogany text-brass w-4 h-4"
                  />
                </label>
                {topUpAutoDeduct && topUpAmount > 0 && (
                  <div className="text-[11px] text-amber-aged font-mono pt-1 border-t border-amber-aged/20">
                    本次抵扣挂账 {formatCNYDecimal(Math.min(topUpAmount, topUpTarget.creditTab))}，剩余{' '}
                    {formatCNYDecimal(Math.max(0, topUpAmount - topUpTarget.creditTab))} 计入储值余额
                  </div>
                )}
              </div>
            )}
            {modalError && <div className="text-xs text-crimson">{modalError}</div>}
            <button
              type="submit"
              disabled={isSubmittingMemberAction}
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer disabled:opacity-45"
            >
              {isSubmittingMemberAction ? '正在充值处理...' : '确认充值'}
            </button>
          </form>
        </div>
      )}

      {/* Repay Credit Modal */}
      {repayTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRepaySubmit}
            className="w-full max-w-sm rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">核销挂账 · {repayTarget.name}</h3>
              <button
                type="button"
                onClick={() => setRepayTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-xs text-ash">
              <span>
                当前待核销挂账：
                <strong className="font-mono text-amber-aged">
                  {formatCNYDecimal(repayTarget.creditTab)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setRepayAmount(repayTarget.creditTab)}
                className="text-brass hover:underline cursor-pointer"
              >
                全部核销
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRepayVia('cash')}
                className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                  repayVia === 'cash'
                    ? 'bg-brass text-espresso border-brass font-semibold'
                    : 'bg-mahogany text-ash border-brass/15'
                }`}
              >
                现金/转账核销
              </button>
              <button
                type="button"
                onClick={() => setRepayVia('balance')}
                className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                  repayVia === 'balance'
                    ? 'bg-brass text-espresso border-brass font-semibold'
                    : 'bg-mahogany text-ash border-brass/15'
                }`}
              >
                储值余额抵扣
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">本次还款金额 (¥)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={repayAmount}
                onChange={(e) => setRepayAmount(Number(e.target.value) || 0)}
                className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/25 font-mono text-base text-ivory"
              />
            </div>
            {modalError && <div className="text-xs text-crimson">{modalError}</div>}
            <button
              type="submit"
              disabled={isSubmittingMemberAction}
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer disabled:opacity-45"
            >
              {isSubmittingMemberAction ? '正在核销处理...' : '确认核销挂账'}
            </button>
          </form>
        </div>
      )}

      {/* Edit Member Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleEditSubmit}
            className="w-full max-w-md rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">编辑会员资料 · {editTarget.name}</h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-ash">会员姓名 *</label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">手机号 *</label>
                <input
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">会员等级</label>
                <select
                  value={editForm.tier}
                  onChange={(e) => setEditForm({ ...editForm, tier: e.target.value as MemberTier })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                >
                  <option value="黑金黑卡 VIP">黑金黑卡 VIP</option>
                  <option value="铂金 VIP">铂金 VIP</option>
                  <option value="黄金会员">黄金会员</option>
                  <option value="标准会员">标准会员</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-ash">默认折扣 (%)</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={editForm.defaultDiscountPercent}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      defaultDiscountPercent: Number(e.target.value) || 100,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">挂账信用额度 (¥)</label>
                <input
                  type="number"
                  min={0}
                  value={editForm.creditLimit}
                  onChange={(e) =>
                    setEditForm({ ...editForm, creditLimit: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">私藏柜编号</label>
                <input
                  value={editForm.lockerNumber ?? ''}
                  onChange={(e) => setEditForm({ ...editForm, lockerNumber: e.target.value })}
                  placeholder="如：私柜 #01"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer"
            >
              保存会员修改
            </button>
          </form>
        </div>
      )}

      {/* Adjust Balance Modal (Admin Only) */}
      {adjustBalanceTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAdjustBalanceSubmit}
            className="w-full max-w-sm rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">
                管理员调整余额 · {adjustBalanceTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setAdjustBalanceTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-ash">
              当前储值余额：
              <strong className="font-mono text-sage">
                {formatCNYDecimal(adjustBalanceTarget.balance)}
              </strong>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">调整后储值余额 (¥)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={newBalanceVal}
                onChange={(e) => setNewBalanceVal(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/25 font-mono text-base text-ivory"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">调整原因 / 备注（可选）</label>
              <input
                type="text"
                value={adjustBalanceNote}
                onChange={(e) => setAdjustBalanceNote(e.target.value)}
                placeholder="例如：误充值修正、账目核对调整"
                className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-xs text-ivory"
              />
            </div>
            {modalError && <div className="text-xs text-crimson">{modalError}</div>}
            <button
              type="submit"
              disabled={isSubmittingMemberAction}
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer disabled:opacity-45"
            >
              {isSubmittingMemberAction ? '正在保存...' : '确认调整余额'}
            </button>
          </form>
        </div>
      )}

      {/* Delete Member Confirmation Modal (Admin Only) */}
      {deleteMemberTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-cedar border border-crimson/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-crimson/15 border border-crimson/35 flex items-center justify-center text-crimson shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-ivory">确认删除此会员？</h3>
                  <p className="text-xs font-mono text-brass mt-0.5">
                    {deleteMemberTarget.name} · {deleteMemberTarget.phone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteMemberTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-ash leading-relaxed">
              删除后该会员将从会员名录中移除（历史消费订单与资金流水仍会保留快照记录）。若会员仍有储值余额或未核销挂账，需先清零后再删除。
            </p>
            {modalError && (
              <div className="p-2.5 rounded-lg bg-crimson/15 border border-crimson/35 text-xs text-crimson">
                {modalError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSubmittingMemberAction}
                onClick={() => setDeleteMemberTarget(null)}
                className="py-2.5 rounded-xl bg-mahogany hover:bg-espresso border border-brass/20 text-xs font-semibold text-ivory cursor-pointer disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                disabled={isSubmittingMemberAction}
                onClick={() => void handleConfirmDeleteMember()}
                className="py-2.5 rounded-xl bg-crimson hover:bg-crimson/90 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isSubmittingMemberAction ? '正在删除...' : '确认删除'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Top-Up Confirmation Modal */}
      {cancelTopUpTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-cedar border border-crimson/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-crimson/15 border border-crimson/35 flex items-center justify-center text-crimson shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-ivory">确认撤销此笔充值？</h3>
                  <p className="text-xs font-mono text-brass mt-0.5">{cancelTopUpTarget.memberName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelTopUpTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash hover:text-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-ash leading-relaxed">
              撤销后将从会员储值余额中扣回{' '}
              <strong className="font-mono text-ivory">
                {formatCNYDecimal(cancelTopUpTarget.amount)}
              </strong>
              ，并移除此条充值记录。
            </p>
            {modalError && <div className="text-xs text-crimson">{modalError}</div>}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSubmittingMemberAction}
                onClick={() => setCancelTopUpTarget(null)}
                className="py-2.5 rounded-xl bg-mahogany hover:bg-espresso border border-brass/20 text-xs font-semibold text-ivory cursor-pointer disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                disabled={isSubmittingMemberAction}
                onClick={() => void handleConfirmCancelTopUp()}
                className="py-2.5 rounded-xl bg-crimson hover:bg-crimson/90 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isSubmittingMemberAction ? '正在撤销...' : '确认撤销'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discount Modal */}
      {discountTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleDiscountSubmit}
            className="w-full max-w-sm rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">
                调整会员折扣 · {discountTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setDiscountTarget(null)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-ash">默认折扣率 (10-100%，如 85 为 8.5折)</label>
              <input
                type="number"
                min={10}
                max={100}
                value={discountVal}
                onChange={(e) => setDiscountVal(Number(e.target.value) || 100)}
                className="w-full px-3 py-2.5 rounded-lg bg-mahogany border border-brass/25 font-mono text-base text-ivory"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer"
            >
              保存折扣设置
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
