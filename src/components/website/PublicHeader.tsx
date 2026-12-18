import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandLogo } from '../BrandLogo';
import { MOTION_EASE } from '../motion';
import type { AppPage } from '../../types/business';

interface PublicHeaderProps {
  activePage?: AppPage;
  surface?: 'light' | 'dark';
  isAuthenticated?: boolean;
  hasSavedProfile?: boolean;
  onNavigate?: (page: AppPage) => void;
  onNavigatePath?: (path: string) => void;
  onStart?: () => void;
  onOpenWorkspace?: () => void;
}

export const PublicHeader: React.FC<PublicHeaderProps> = ({
  surface = 'dark',
  isAuthenticated = false,
  hasSavedProfile = false,
  onNavigate,
  onNavigatePath,
  onStart,
  onOpenWorkspace,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDark = surface === 'dark';

  const go = (path: string, legacy: AppPage) => {
    setMobileOpen(false);
    if (onNavigatePath) onNavigatePath(path);
    else if (onNavigate) onNavigate(legacy);
  };

  const handlePrimary = () => {
    setMobileOpen(false);
    if ((isAuthenticated || hasSavedProfile) && onOpenWorkspace) {
      onOpenWorkspace();
    } else if (onStart) {
      onStart();
    } else {
      go('/onboarding', 'onboarding');
    }
  };

  const links: Array<{ label: string; href?: string; path: string; legacy: AppPage }> = [
    { label: 'How it works', href: '#how-it-works', path: '/', legacy: 'landing' },
    { label: 'Example', href: '#example', path: '/', legacy: 'landing' },
    { label: 'Pricing', href: '#pricing', path: '/pricing', legacy: 'pricing' },
    { label: 'Data sources', href: '#data-sources', path: '/data-sources', legacy: 'data-sources' },
  ];

  const handleLinkClick = (item: (typeof links)[number]) => {
    setMobileOpen(false);
    if (item.href && window.location.pathname === '/') {
      const el = document.querySelector(item.href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    go(item.path, item.legacy);
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b ${
        isDark
          ? 'bg-[#0C1420]/[0.96] border-[#26313D]/80 text-[#F5F6F2]'
          : 'bg-white border-[#E2E5DF] text-[#17222D]'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-7 lg:px-9 h-[72px] flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => go('/', 'landing')}
          className="cursor-pointer rounded-[10px] whitespace-nowrap shrink-0"
          aria-label="LocalBiz AI home"
        >
          <BrandLogo variant={isDark ? 'light' : 'dark'} size="nav" />
        </button>

        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-8">
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item)}
              className={`nav-link-underline text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                isDark ? 'text-[#A1ACBB] hover:text-[#F5F6F2]' : 'text-[#545F6C] hover:text-[#17222D]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-5 shrink-0">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => go('/signin', 'signin')}
              className={`text-[14px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                isDark ? 'text-[#A1ACBB] hover:text-[#F5F6F2]' : 'text-[#545F6C] hover:text-[#17222D]'
              }`}
            >
              Sign in
            </button>
          )}
          <button
            type="button"
            onClick={handlePrimary}
            className={`h-10 px-4.5 rounded-[8px] text-[14px] font-semibold whitespace-nowrap cursor-pointer transition-[transform,background-color,box-shadow] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[2px] active:scale-[0.98] ${
              isDark
                ? 'bg-[#16B8A6] text-[#00201C] hover:bg-[#1BC4B1] hover:shadow-[0_8px_22px_rgba(22,184,166,0.28)]'
                : 'bg-[#006B5F] text-white hover:bg-[#00584E]'
            }`}
          >
            Open workspace
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className={`lg:hidden w-11 h-11 rounded-[10px] inline-flex items-center justify-center cursor-pointer ${
            isDark ? 'text-[#F5F6F2] hover:bg-white/10' : 'text-[#17222D] hover:bg-[#EEF1EE]'
          }`}
        >
          {mobileOpen ? (
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className={`lg:hidden overflow-hidden border-t ${
              isDark ? 'border-white/[0.08] bg-[#0C1420]' : 'border-[#E3E8E3] bg-white'
            }`}
          >
            <div className="px-5 py-4 space-y-1.5">
              {links.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleLinkClick(item)}
                  className={`block w-full text-left px-3 py-3 rounded-[10px] text-[15.5px] font-medium cursor-pointer ${
                    isDark ? 'text-[#F5F6F2] hover:bg-white/[0.07]' : 'text-[#17222D] hover:bg-[#F5F6F2]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <div
                className={`pt-3 mt-2 border-t flex flex-col gap-2.5 ${
                  isDark ? 'border-white/[0.08]' : 'border-[#E3E8E3]'
                }`}
              >
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => go('/signin', 'signin')}
                    className={`h-11 w-full rounded-[10px] border text-[15px] font-medium cursor-pointer ${
                      isDark
                        ? 'border-[#3A4654] text-[#F5F6F2] hover:bg-white/[0.06]'
                        : 'border-[#E3E8E3] text-[#17222D] hover:bg-[#EEF1EE]'
                    }`}
                  >
                    Sign in
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrimary}
                  className={`h-11 w-full rounded-[8px] text-[14.5px] font-semibold cursor-pointer ${
                    isDark ? 'bg-[#16B8A6] text-[#00201C]' : 'bg-[#006B5F] text-white'
                  }`}
                >
                  Open workspace
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
