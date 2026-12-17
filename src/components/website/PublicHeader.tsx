import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { Button } from '../ds';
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
  surface = 'light',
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
    { label: 'Pricing', path: '/pricing', legacy: 'pricing' },
    { label: 'Data sources', path: '/data-sources', legacy: 'data-sources' },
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
          ? 'bg-[#10131B]/[0.98] border-white/10 text-white'
          : 'ds-glass-bar border-[#E7E9EE] text-[#171B24]'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => go('/', 'landing')}
          className="cursor-pointer rounded-[8px] whitespace-nowrap shrink-0"
          aria-label="LocalBiz AI home"
        >
          <BrandLogo variant={isDark ? 'light' : 'dark'} size="sm" />
        </button>

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item)}
              className={`type-nav whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                isDark ? 'text-[#A8B0BE] hover:text-white' : 'text-[#575E6B] hover:text-[#10131B]'
              }`}
            >
              {item.label}
            </button>
          ))}
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => go('/signin', 'signin')}
              className={`type-nav whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                isDark ? 'text-[#A8B0BE] hover:text-white' : 'text-[#575E6B] hover:text-[#10131B]'
              }`}
            >
              Sign in
            </button>
          )}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <Button variant={isDark ? 'secondary' : 'dark'} size="sm" onClick={handlePrimary}>
            {isAuthenticated || hasSavedProfile ? 'Open workspace' : 'Check your shop'}
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className={`md:hidden w-10 h-10 rounded-[8px] inline-flex items-center justify-center cursor-pointer ${
            isDark ? 'text-white hover:bg-white/10' : 'text-[#10131B] hover:bg-[#F0F2F5]'
          }`}
        >
          {mobileOpen ? (
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          className={`md:hidden border-t px-4 py-4 space-y-2 ${
            isDark ? 'border-white/10 bg-[#10131B]' : 'border-[#E7E9EE] bg-white'
          }`}
        >
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item)}
              className={`block w-full text-left px-3 py-2.5 rounded-[8px] type-nav cursor-pointer ${
                isDark ? 'text-white hover:bg-white/10' : 'text-[#171B24] hover:bg-[#F5F6F8]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className={`pt-2 border-t flex flex-col gap-2 ${isDark ? 'border-white/10' : 'border-[#E7E9EE]'}`}>
            {!isAuthenticated && (
              <Button
                variant={isDark ? 'outline-light' : 'secondary'}
                fullWidth
                onClick={() => go('/signin', 'signin')}
              >
                Sign in
              </Button>
            )}
            <Button variant={isDark ? 'secondary' : 'dark'} fullWidth onClick={handlePrimary}>
              {isAuthenticated || hasSavedProfile ? 'Open workspace' : 'Check your shop'}
            </Button>
          </div>
        </div>
      )}
    </header>
  );
};
