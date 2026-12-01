import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { StaffInput, useCigarStore } from '../store/CigarStore';
import { StaffMember, StaffRole } from '../types';

export const StaffWorkspace: React.FC = () => {
  const { staffList, currentStaff, createStaff, updateStaff, deleteStaff } = useCigarStore();

  const isAdmin = currentStaff?.role === 'admin';
  const adminCount = staffList.filter((s) => s.role === 'admin').length;
  const cashierCount = staffList.filter((s) => s.role === 'cashier').length;

  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [formState, setFormState] = useState<StaffInput>({
    name: '',
    phone: '',
    role: 'cashier',
    pin: '1234',
    active: true,
  });

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingStaff(null);
    setModalError(null);
    setFormState({
      name: '',
      phone: '',
      role: 'cashier',
      pin: '1234',
      active: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (s: StaffMember) => {
    setEditingStaff(s);
    setModalError(null);
    setFormState({
      name: s.name,
      phone: s.phone,
      role: s.role,
      pin: s.pin,
      active: s.active,
    });
    setFormOpen(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!formState.name.trim()) return;

    if (editingStaff) {
      const res = await updateStaff(editingStaff.id, formState);
      if (!res.ok) {
        setModalError(res.error ?? '保存失败');
        return;
      }
      setFeedback({ type: 'ok', text: `已更新员工「${formState.name}」的资料与密码` });
    } else {
      const created = await createStaff(formState);
      setFeedback({
        type: 'ok',
        text: `已新增${created.role === 'admin' ? '管理员' : '收银员'}「${created.name}」`,
      });
    }
    setFormOpen(false);
  };

  const handleDelete = async (s: StaffMember) => {
    setFeedback(null);
    if (!window.confirm(`确定要删除「${s.name}」吗？`)) return;
    const res = await deleteStaff(s.id);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error ?? '删除失败' });
      return;
    }
    setFeedback({ type: 'ok', text: `已删除员工「${s.name}」` });
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-ivory">
            管理员与收银员管理
          </h1>
          <p className="text-sm text-ash mt-0.5">
            管理雪茄吧管理员与收银员账号、登录密码及在岗状态
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-brass hover:bg-brass-light text-espresso text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>新增收银员 / 管理员</span>
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4">
        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>当前登录账号</span>
            <UserCog className="w-4 h-4 text-brass" />
          </div>
          <div className="mt-2 text-lg font-bold text-ivory flex items-center gap-2">
            <span>{currentStaff?.name ?? '未登录'}</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded border font-medium ${
                isAdmin
                  ? 'bg-brass/15 text-brass border-brass/30'
                  : 'bg-sage/15 text-sage border-sage/30'
              }`}
            >
              {isAdmin ? '管理员' : '收银员'}
            </span>
          </div>
          <div className="mt-1 text-xs text-ash font-mono">
            {isAdmin ? '拥有全部管理与增删改收银员权限' : '收银与日常进销存操作权限'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>管理员账号</span>
            <ShieldCheck className="w-4 h-4 text-brass" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-brass">{adminCount}</div>
          <div className="mt-1 text-xs text-ash">可新增、编辑、删除收银员及管理配置</div>
        </div>

        <div className="p-4 rounded-xl bg-cedar border border-brass/15">
          <div className="flex items-center justify-between text-xs text-ash">
            <span>收银员账号</span>
            <Users className="w-4 h-4 text-sage" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-ivory">{cashierCount}</div>
          <div className="mt-1 text-xs text-ash">负责日常收银、入库登记与会员核销</div>
        </div>
      </div>

      {!isAdmin && (
        <div className="p-3.5 rounded-xl bg-amber-aged/10 border border-amber-aged/30 text-xs text-amber-aged">
          当前以「收银员」身份登录，仅可查看员工列表；如需新增、编辑或删除收银员，请点击「退出登录」后使用管理员账号密码登录。
        </div>
      )}

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs border flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-sage/15 border-sage/35 text-sage'
              : 'bg-crimson/15 border-crimson/35 text-crimson'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Staff List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {staffList.map((s) => {
          const isCurrent = s.id === currentStaff?.id;
          return (
            <div
              key={s.id}
              className={`p-4 rounded-xl border space-y-3 transition-colors ${
                isCurrent
                  ? 'bg-mahogany/85 border-brass'
                  : 'bg-cedar border-brass/15 hover:border-brass/35'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-semibold text-ivory">{s.name}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded border font-medium ${
                        s.role === 'admin'
                          ? 'bg-brass/15 text-brass border-brass/30'
                          : 'bg-sage/15 text-sage border-sage/30'
                      }`}
                    >
                      {s.role === 'admin' ? '管理员' : '收银员'}
                    </span>
                    {!s.active && (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-crimson/15 text-crimson border border-crimson/30">
                        已停用
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-ash mt-1">
                    手机/工号：{s.phone} · 密码：{isAdmin ? s.pin : '••••'}
                  </div>
                </div>

                {isCurrent && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-brass text-espresso shrink-0">
                    当前账号
                  </span>
                )}
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-brass/10">
                  <button
                    type="button"
                    onClick={() => openEditModal(s)}
                    className="px-3 py-1.5 rounded-lg bg-mahogany hover:bg-espresso text-ash hover:text-ivory border border-brass/15 text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>编辑</span>
                  </button>
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => handleDelete(s)}
                    className="px-3 py-1.5 rounded-lg bg-mahogany hover:bg-crimson/20 text-ash hover:text-crimson border border-brass/15 text-xs font-medium flex items-center gap-1 disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>删除</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Staff Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveStaff}
            className="w-full max-w-md rounded-2xl bg-cedar border border-brass/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ivory">
                {editingStaff ? `编辑员工 · ${editingStaff.name}` : '新增收银员 / 管理员'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg bg-mahogany text-ash cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-ash">姓名 *</label>
                <input
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="例如：张经理 / 小王"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">手机号 / 工号 *</label>
                <input
                  required
                  value={formState.phone}
                  onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  placeholder="139..."
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="space-y-1">
                <label className="text-ash">系统角色</label>
                <select
                  value={formState.role}
                  onChange={(e) => setFormState({ ...formState, role: e.target.value as StaffRole })}
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 text-ivory"
                >
                  <option value="cashier">收银员</option>
                  <option value="admin">管理员</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-ash">登录密码 *</label>
                <input
                  required
                  value={formState.pin}
                  onChange={(e) => setFormState({ ...formState, pin: e.target.value })}
                  placeholder="设置登录密码"
                  className="w-full px-3 py-2 rounded-lg bg-mahogany border border-brass/20 font-mono text-ivory"
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-between pt-1">
                <span className="text-ash">账号状态</span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.active}
                    onChange={(e) => setFormState({ ...formState, active: e.target.checked })}
                    className="rounded border-brass/30 bg-mahogany text-brass"
                  />
                  <span className="text-ivory">{formState.active ? '在岗启用' : '暂停停用'}</span>
                </label>
              </div>
            </div>

            {modalError && <div className="text-xs text-crimson">{modalError}</div>}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brass text-espresso text-sm font-bold cursor-pointer"
            >
              {editingStaff ? '保存员工修改' : '确认添加'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
