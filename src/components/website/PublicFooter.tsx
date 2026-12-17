import React from 'react';
import { BrandLogo } from '../BrandLogo';
import type { AppPage } from '../../types/business';

interface PublicFooterProps {
  onNavigate?: (page: AppPage) => void;
  onNavigatePath?: (path: string) => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ onNavigate, onNavigatePath }) => {
  const go = (path: string, legacy: AppPage) => {
    if (onNavigatePath) onNavigatePath(path);
    else if (onNavigate) onNavigate(legacy);
  };

  return (
    <footer className="bg-[#10131B] text-white border-t border-[#242A35]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-left">
        <div className="md:col-span-2 space-y-3">
          <BrandLogo variant="light" size="sm" />
          <p className="text-[14px] text-[#A8B0BE] max-w-sm">
            Know why your shop&apos;s profit moved—and what to fix next. Plain-English advisor for
            independent Indian businesses.
          </p>
          <p className="text-[12px] text-[#A8B0BE]">
            © {new Date().getFullYear()} LocalBiz AI. Figures shown on public pages are sample data
            from a fictional shop.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="ds-label text-[#A8B0BE]">Product</div>
          <ul className="space-y-2 text-[14px]">
            {[
              { label: 'Pricing', path: '/pricing', legacy: 'pricing' as AppPage },
              { label: 'Data sources', path: '/data-sources', legacy: 'data-sources' as AppPage },
              { label: 'Design system', path: '/design', legacy: 'design' as AppPage },
              { label: 'Sign in', path: '/signin', legacy: 'signin' as AppPage },
            ].map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  onClick={() => go(item.path, item.legacy)}
                  className="text-[#A8B0BE] hover:text-white transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="ds-label text-[#A8B0BE]">Trust &amp; legal</div>
          <ul className="space-y-2 text-[14px]">
            {[
              { label: 'Privacy policy', path: '/privacy', legacy: 'privacy' as AppPage },
              { label: 'Terms of use', path: '/terms', legacy: 'terms' as AppPage },
              { label: 'Contact', path: '/contact', legacy: 'contact' as AppPage },
            ].map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  onClick={() => go(item.path, item.legacy)}
                  className="text-[#A8B0BE] hover:text-white transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
};
