import React from 'react';
import { BrandLogo } from '../BrandLogo';
import { BRAND_DESCRIPTION_15, BRAND_TAGLINE } from '../../styles/tokens';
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
    <footer className="bg-[#0C1420] text-[#F5F6F2] border-t border-[#26313D]/80">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 py-16 grid grid-cols-1 md:grid-cols-12 gap-10 text-left">
        <div className="md:col-span-6 space-y-4">
          <BrandLogo variant="light" size="nav" />
          <p className="text-[16px] font-medium text-[#F5F6F2]">{BRAND_TAGLINE}</p>
          <p className="text-[14px] text-[#A1ACBB] max-w-md leading-[1.6]">
            {BRAND_DESCRIPTION_15}
          </p>
        </div>

        <div className="md:col-span-3 space-y-3.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#929CA5]">
            Product
          </div>
          <ul className="space-y-2.5 text-[14.5px]">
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
                  className="text-[#AEBBC8] hover:text-[#F5F6F2] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#929CA5]">
            Trust &amp; legal
          </div>
          <ul className="space-y-2.5 text-[14.5px]">
            {[
              { label: 'Privacy policy', path: '/privacy', legacy: 'privacy' as AppPage },
              { label: 'Terms of use', path: '/terms', legacy: 'terms' as AppPage },
              { label: 'Contact', path: '/contact', legacy: 'contact' as AppPage },
            ].map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  onClick={() => go(item.path, item.legacy)}
                  className="text-[#AEBBC8] hover:text-[#F5F6F2] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-[#26313D]/70">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px] text-[#A1ACBB]">
          <span>© {new Date().getFullYear()} LocalBiz AI. Built for independent businesses in India.</span>
          <span>Public examples use illustrative figures from a fictional sample shop.</span>
        </div>
      </div>
    </footer>
  );
};
