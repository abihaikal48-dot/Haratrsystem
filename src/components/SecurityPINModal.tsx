import React, { useState } from 'react';
import { Shield, Lock, AlertTriangle, Check, X, KeyRound } from 'lucide-react';
import { db } from '../lib/storage';
import { UserRole } from '../types';

interface SecurityPINModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (verifiedUser: string, role: UserRole) => void;
  title?: string;
  description: string;
  targetItemName?: string;
  requiredRoles?: UserRole[];
}

export const SecurityPINModal: React.FC<SecurityPINModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Verifikasi Keamanan & Otoritas',
  description,
  targetItemName,
  requiredRoles = ['Trainer', 'Admin'] as UserRole[],
}) => {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleVerify = (pinToTest?: string) => {
    const candidate = pinToTest !== undefined ? pinToTest : pin;
    if (!candidate || candidate.length < 4) {
      setErrorMsg('Masukkan 4 digit PIN otorisasi');
      return;
    }

    const res = db.verifySecurityPIN(candidate, requiredRoles);
    if (!res.success) {
      setErrorMsg(res.message);
      setSuccessMsg(null);
    } else {
      setErrorMsg(null);
      setSuccessMsg(res.message);
      setTimeout(() => {
        onSuccess(res.verifiedUser || 'Otoritas Resmi', res.role || 'Trainer');
        onClose();
        setPin('');
        setSuccessMsg(null);
      }, 500);
    }
  };

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      const next = pin + num;
      setPin(next);
      setErrorMsg(null);
      if (next.length === 4) {
        handleVerify(next);
      }
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f1a17]/45 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white border border-black/10 rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 bg-[#faf6f1]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#7a2426]/8 border border-[#7a2426]/15 flex items-center justify-center text-[#7a2426]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1f1a17]">{title}</h3>
              <p className="text-xs text-[#5c534c]">Otorisasi Keamanan Ganda</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#837971] hover:text-[#1f1a17] rounded-xl hover:bg-[#f0e9df] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-[#fef3c7]/55 border border-[#b45309]/20 rounded-xl p-3.5 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
            <div className="text-xs text-[#3d3d3d] leading-relaxed">
              <p className="font-semibold text-[#1f1a17] mb-0.5">{description}</p>
              {targetItemName && (
                <p className="text-[#5c534c]">Target: <strong className="text-[#1f1a17]">{targetItemName}</strong></p>
              )}
              <p className="text-[11px] text-[#92400e] mt-1">
                Wewenang resmi: {requiredRoles.join(' / ')}
              </p>
            </div>
          </div>

          {/* PIN Input Display */}
          <div className="text-center py-2">
            <p className="text-xs font-medium text-[#5c534c] mb-3">Masukkan 4-Digit Security PIN</p>
            <div className="flex justify-center gap-3">
              {[0, 1, 2, 3].map(idx => (
                <div
                  key={idx}
                  className={`w-11 h-12 rounded-xl border flex items-center justify-center text-lg font-mono font-bold transition-all ${
                    pin[idx]
                      ? 'border-[#7a2426] bg-[#7a2426]/6 text-[#7a2426]'
                      : 'border-black/10 bg-[#faf6f1] text-transparent'
                  }`}
                >
                  {pin[idx] ? '●' : '—'}
                </div>
              ))}
            </div>
          </div>

          {/* Error / Success message */}
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-[#fee2e2]/70 border border-[#dc2626]/20 text-[#b91c1c] text-xs text-center font-medium">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-2.5 rounded-xl bg-[#d1fae5]/70 border border-[#047857]/20 text-[#047857] text-xs text-center font-medium flex items-center justify-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Quick Numpad */}
          <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(n => (
              <button
                key={n}
                type="button"
                onClick={() => handleKeyPress(n)}
                className="h-11 rounded-xl bg-[#faf6f1] hover:bg-[#f4eee6] border border-black/8 text-sm font-semibold text-[#1f1a17] active:scale-95 transition-all cursor-pointer"
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={handleDelete}
              className="h-11 rounded-xl bg-[#faf6f1] hover:bg-[#f4eee6] border border-black/8 text-xs font-medium text-[#5c534c] active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            >
              Hapus
            </button>
            <button
              type="button"
              onClick={() => handleKeyPress('0')}
              className="h-11 rounded-xl bg-[#faf6f1] hover:bg-[#f4eee6] border border-black/8 text-sm font-semibold text-[#1f1a17] active:scale-95 transition-all cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => handleVerify()}
              className="h-11 rounded-xl bg-[#7a2426] hover:bg-[#d11b20] text-white text-xs font-semibold active:scale-95 transition-all flex items-center justify-center cursor-pointer"
            >
              OK
            </button>
          </div>

          {/* Role PIN Quick Cheat info for prototype demo */}
          <div className="pt-2.5 border-t border-black/8 text-[11px] text-[#5c534c] flex flex-wrap justify-between gap-1">
            <span>PIN Trainer: <strong className="text-[#1f1a17] font-mono">8899</strong></span>
            <span>PIN Store Mgr: <strong className="text-[#1f1a17] font-mono">7788</strong></span>
            <span>PIN Admin HQ: <strong className="text-[#1f1a17] font-mono">9900</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
