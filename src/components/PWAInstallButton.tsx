import React, { useState, useEffect } from 'react';
import { Download, Share, X, ExternalLink } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  useEffect(() => {
    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }
  }, []);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="ติดตั้งแอปลงเครื่อง (Chrome / Desktop / Mobile)"
        className={`flex items-center justify-center gap-2 rounded-xl bg-indigo-600 text-white font-semibold shadow-sm hover:bg-indigo-700 active:scale-[0.98] transition-all cursor-pointer ${
          compact ? 'p-2.5 text-xs' : 'w-full px-3.5 py-2.5 text-xs'
        } ${className}`}
      >
        <Download className="h-4 w-4 shrink-0" />
        {!compact && <span className="truncate">ติดตั้งแอปลงเครื่อง</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="ติดตั้งลงหน้าจอโฮม iOS"
          className={`flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 transition-all cursor-pointer ${
            compact ? 'p-2.5 text-xs' : 'w-full px-3.5 py-2.5 text-xs'
          } ${className}`}
        >
          <Download className="h-4 w-4 shrink-0" />
          {!compact && <span className="truncate">ติดตั้งแอป (iOS)</span>}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">ติดตั้งแอปบน iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
                <p className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold shrink-0">1</span>
                  <span>แตะปุ่ม <strong className="text-slate-900 inline-flex items-center gap-1">แชร์ <Share className="h-3.5 w-3.5 inline text-indigo-600" /></strong> ในแถบเครื่องมือ Safari</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold shrink-0">2</span>
                  <span>เลื่อนลงแล้วเลือก <strong className="text-slate-900">เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong></span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (isInIframe) {
    return (
      <a
        href={window.location.href}
        target="_blank"
        rel="noopener noreferrer"
        title="เปิดหน้าต่างเต็มใน Chrome เพื่อติดตั้งแอป (PWA)"
        className={`flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 transition-all cursor-pointer ${
          compact ? 'p-2.5 text-xs' : 'w-full px-3.5 py-2.5 text-xs'
        } ${className}`}
      >
        <ExternalLink className="h-4 w-4 shrink-0" />
        {!compact && <span className="truncate">เปิดแท็บใหม่เพื่อติดตั้งแอป</span>}
      </a>
    );
  }

  return null;
};
