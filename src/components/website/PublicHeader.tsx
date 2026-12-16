import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppPage } from '../../types/business';
import { BrandLogo } from '../BrandLogo';

interface PublicHeaderProps {
  activePage: AppPage;
  surface?: 'dark' | 'light';
  onNavigate: (page: AppPage) => void;
  isAuthenticated: boolean;
  hasSavedProfile: boolean;
  onOpenWorkspace: () => void;
}

const NAV_ITEMS: Array<{ page: AppPage; label: string }> = [
  { page: 'product', label: 'What You Get' },
  { page: 'how-it-works', label: 'How It Works' },
  { page: 'solutions', label: 'Industries' },
  { page: 'pricing', label: 'Pricing' },
];

export const PublicHeader: React.FC<PublicHeaderProps> = ({
  activePage,
  surface = 'light',
  onNavigate,
  isAuthenticated,
  hasSavedProfile,
  onOpenWorkspace,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDark = surface === 'dark';

  const handleNav = (page: AppPage) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header
      className={`sticky top-0 z-30 backdrop-blur-md border-b transition-colors duration-200 ${
        isDark
          ? 'bg-[#10131B]/90 border-white/10 text-white'
          : 'bg-white/90 border-[#E7E9EE] text-[#171B24]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Mark & Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="text-left cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13B8A6] rounded-[8px]"
        >
          <BrandLogo variant={isDark ? 'light' : 'dark'} />
        </button>

        {/* Zone 2: Minimal Single-Line Navigation */}
        <nav
          className={`hidden md:flex items-center gap-7 text-[14px] font-medium ${
            isDark ? 'text-slate-300' : 'text-[#727987]'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13B8A6] rounded ${
                  active
                    ? isDark
                      ? 'text-white font-semibold'
                      : 'text-[#10131B] font-semibold'
                    : isDark
                      ? 'hover:text-white'
                      : 'hover:text-[#10131B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Sign In + Primary CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenWorkspace}
              className={`h-9 px-4 text-xs sm:text-sm font-semibold rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be]'
                  : 'bg-[#10131B] text-white hover:bg-[#18243A]'
              }`}
            >
              {hasSavedProfile ? 'Open My Business' : 'Analyse My Business'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleNav('signin')}
                className={`h-9 px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-[#727987] hover:text-[#10131B]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleNav('get-started')}
                className={`h-9 px-4 text-xs sm:text-sm font-semibold rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDark
                    ? 'bg-[#13B8A6] text-[#10131B] hover:bg-[#22d3be]'
                    : 'bg-[#10131B] text-white hover:bg-[#18243A]'
                }`}
              >
                Analyse My Business
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`md:hidden p-2 rounded-[8px] cursor-pointer ${
            isDark
              ? 'text-white hover:bg-white/10'
              : 'text-[#10131B] hover:bg-[#F5F6F8]'
          }`}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          className={`md:hidden border-t px-4 py-4 space-y-2 ${
            isDark
              ? 'bg-[#10131B] border-white/10 text-white'
              : 'bg-white border-[#E7E9EE] text-[#171B24]'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNav('landing')}
            className="block w-full text-left py-2 text-sm font-medium"
          >
            Home
          </button>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => handleNav(item.page)}
              className={`block w-full text-left py-2 text-sm ${
                activePage === item.page ? 'font-semibold text-[#13B8A6]' : 'font-medium'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div
            className={`pt-3 border-t flex flex-col gap-2 ${
              isDark ? 'border-white/10' : 'border-[#E7E9EE]'
            }`}
          >
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenWorkspace();
                }}
                className="w-full h-11 px-4 text-sm font-semibold bg-[#13B8A6] text-[#10131B] rounded-[8px]"
              >
                {hasSavedProfile ? 'Open My Business' : 'Analyse My Business'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('signin')}
                  className={`w-full h-11 px-4 text-sm font-semibold border rounded-[8px] ${
                    isDark
                      ? 'border-white/20 text-white'
                      : 'border-[#E7E9EE] text-[#171B24]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('get-started')}
                  className="w-full h-11 px-4 text-sm font-semibold bg-[#13B8A6] text-[#10131B] rounded-[8px]"
                >
                  Analyse My Business
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
