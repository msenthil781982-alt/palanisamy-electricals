import React, { useState } from 'react';
import { Sun, Moon, Save, Lock, UserCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';
import StatusBadge from '../components/StatusBadge';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { isDark, setTheme } = useTheme();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name, phone };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      const res = await api.put('/auth/profile', payload);
      refreshUser(res.data.user);
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Profile settings saved.');
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5 animate-fade-in">
      {/* Display Theme */}
      <div className="energy-card p-6">
        <h3 className="font-display font-bold text-base mb-1">Appearance Theme</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Choose between the deep navy electrical dark cockpit and clean light mode.
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
              isDark
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 shadow-glow-cyan'
                : 'border-slate-200 dark:border-navy-700 text-slate-500'
            }`}
          >
            <Moon className="w-4 h-4" /> Dark Navy
          </button>
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
              !isDark
                ? 'border-amber-400 bg-amber-500/15 text-amber-700'
                : 'border-slate-200 dark:border-navy-700 text-slate-400'
            }`}
          >
            <Sun className="w-4 h-4" /> Light Mode
          </button>
        </div>
      </div>

      {/* Account Profile */}
      <form onSubmit={handleSave} className="energy-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <UserCheck className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="font-display font-bold text-base">Account Profile</h3>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <StatusBadge status={user?.role} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="field-input" required />
          </div>
          <div>
            <label className="field-label">Phone Number</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="field-input" />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-navy-700 space-y-4">
          <h4 className="font-display font-bold text-sm flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400" />
            Change Password (Optional)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="field-input"
              />
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}

export default SettingsPage;

