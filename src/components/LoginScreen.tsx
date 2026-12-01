import React, { useState } from 'react';
import { Eye, EyeOff, Flame, Lock, User } from 'lucide-react';
import { useCigarStore } from '../store/CigarStore';

export const LoginScreen: React.FC = () => {
  const { loginWithPassword } = useCigarStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginWithPassword(identifier, password);
    if (!res.ok) {
      setError(res.error ?? '登录失败');
    }
  };

  return (
    <div className="min-h-[100dvh] bg-espresso text-ivory flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-cedar border border-brass/25 p-6 sm:p-8 space-y-6 shadow-2xl">
        {/* Brand */}
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="w-12 h-12 rounded-xl bg-brass/15 border border-brass/35 flex items-center justify-center text-brass">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-[0.18em] text-brass uppercase">LA CASA</h1>
            <p className="text-sm text-ash mt-0.5">雪茄吧进销存与收银系统 · 员工登录</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs text-ash">管理员 / 收银员账号（姓名或手机号）</label>
            <div className="relative">
              <User className="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="输入姓名或手机号"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-mahogany border border-brass/20 text-sm text-ivory placeholder:text-ash/60 focus:outline-none focus:border-brass"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-ash">登录密码</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="输入登录密码"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-mahogany border border-brass/20 text-sm font-mono text-ivory placeholder:text-ash/60 focus:outline-none focus:border-brass"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ash hover:text-ivory cursor-pointer"
                aria-label="显示或隐藏密码"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-crimson/15 border border-crimson/35 text-xs text-crimson">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-brass hover:bg-brass-light text-espresso text-sm font-bold transition-colors cursor-pointer"
          >
            登录系统
          </button>
        </form>
      </div>
    </div>
  );
};
