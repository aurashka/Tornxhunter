import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Key, ShieldCheck, ExternalLink, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import { tornService } from '../services/tornService';

interface LoginProps {
  onLogin: (key: string, remember: boolean) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [key, setKey] = useState('');
  const [remember, setRemember] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(false);

  const handleValidate = async () => {
    if (key.length < 16) {
      setValidationError("API key must be at least 16 characters.");
      return;
    }

    setIsValidating(true);
    setValidationError(null);
    setIsValid(false);

    try {
      // Use items selection as a lightweight check for key validity
      const data = await tornService.getItems(key);
      if (data.error) {
        setValidationError(`API Error: ${data.error.error} (Code: ${data.error.code})`);
      } else {
        setIsValid(true);
      }
    } catch (err) {
      setValidationError("Connection failed. Check your network or proxy.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.trim()) {
      onLogin(key.trim(), remember);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#050506]">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full m3-card bg-surface-variant border border-outline shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-secondary to-primary opacity-50" />
        
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(59,130,246,0.15)]">
            <Key className="text-primary w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-on-surface uppercase tracking-tight">Torn Market Hub</h1>
          <p className="text-on-surface-variant text-center mt-2 text-xs font-medium opacity-70">
            Professional Bazaar Tracker & Price Analyzer
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-col">
            <div className="flex items-center justify-between mb-2 px-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">API Authentication</label>
              <a 
                href="https://www.torn.com/preferences.php#tab=api" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[10px] font-bold text-primary hover:underline flex items-center gap-1"
              >
                Create API Key <ExternalLink className="w-2 h-2" />
              </a>
            </div>
            
            <div className="relative">
              <input
                type="password"
                value={key}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setKey(e.target.value);
                  setIsValid(false);
                  setValidationError(null);
                }}
                placeholder="Paste your Torn API key here..."
                className={`m3-input font-mono text-sm pr-12 ${isValid ? 'border-success/50 bg-success/5' : validationError ? 'border-error/50 bg-error/5' : ''}`}
                required
              />
              <button 
                type="button"
                onClick={handleValidate}
                disabled={isValidating || key.length < 16}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase px-2 py-1 bg-surface rounded border border-outline hover:bg-surface-variant transition-colors disabled:opacity-50"
              >
                {isValidating ? '...' : isValid ? 'OK' : 'Check'}
              </button>
            </div>
            
            <AnimatePresence>
              {validationError && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-2 flex items-center gap-2 text-error text-[10px] font-bold bg-error/10 p-2 rounded border border-error/20"
                >
                  <AlertCircle className="w-3 h-3" />
                  {validationError}
                </motion.div>
              )}
              {isValid && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-2 flex items-center gap-2 text-success text-[10px] font-bold bg-success/10 p-2 rounded border border-success/20"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Key Verified Successfully
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <label className="flex items-center gap-3 cursor-pointer group select-none">
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${remember ? 'bg-primary border-primary rotate-0' : 'border-outline group-hover:border-primary -rotate-90'}`}>
              {remember && <div className="w-2 h-2 bg-white rounded-sm" />}
            </div>
            <input
              type="checkbox"
              className="hidden"
              checked={remember}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRemember(e.target.checked)}
            />
            <span className="text-xs font-bold text-on-surface uppercase tracking-wider opacity-80">Remember this session</span>
          </label>

          <button 
            type="submit" 
            disabled={!isValid && !validationError}
            className="m3-button-filled w-full flex items-center justify-center gap-2 py-4 bg-primary text-white shadow-[0_4px_15px_rgba(59,130,246,0.25)] hover:shadow-[0_6px_20px_rgba(59,130,246,0.35)] transition-all active:scale-[0.98]"
          >
            <ShieldCheck className="w-5 h-5" />
            INITIALIZE TRACKER
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-outline flex flex-col gap-4">
          <div className="flex items-start gap-3 p-3 bg-surface rounded-xl border border-outline/50">
            <Info className="w-4 h-4 text-secondary flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-secondary mb-1">Technical Specifications</p>
              <p className="text-[10px] leading-relaxed text-on-surface-variant italic">
                This hub utilizes the <strong>Torn API Public & Market selections</strong> to synchronize data every 45 seconds. Optimized to pull top listings first to ensure <strong>Rate Limit Safety</strong>. Your key is stored locally and never transmitted to external 3rd party servers.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
