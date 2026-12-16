import React from 'react';
import { AppPage } from '../../types/business';
import { BrandLogo } from '../BrandLogo';

interface PublicFooterProps {
  onNavigate: (page: AppPage) => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#10131B] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-3.5">
          <BrandLogo variant="light" size="sm" />
          <p className="text-sm font-medium text-white max-w-sm leading-relaxed">
            Understand Your Business. Discover Your Market. Grow Smarter.
          </p>
          <p className="text-xs text-[#727987] leading-relaxed max-w-sm">
            Structured financial diagnostics, geospatial competitor intelligence, and practical
            growth execution built for retail stores, restaurants, salons, and local service
            businesses.
          </p>
        </div>

        <div className="md:col-span-2 space-y-3 text-xs">
          <div className="font-semibold text-white">Platform</div>
          <ul className="space-y-2.5 text-slate-400">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('product')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Product Tour
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('solutions')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Solutions
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('industries')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Industries Served
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('how-it-works')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                How It Works
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Pricing
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3 text-xs">
          <div className="font-semibold text-white">Company</div>
          <ul className="space-y-2.5 text-slate-400">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                About LocalBiz AI
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Contact
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('signin')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('get-started')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Get Started Free
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3 text-xs">
          <div className="font-semibold text-white">Data Transparency &amp; Advisory Notice</div>
          <p className="text-slate-400 leading-relaxed">
            Financial metrics, health scores, and strategic recommendations combine deterministic
            business formulas, verified Google Maps listings, and AI synthesis. LocalBiz AI is a
            decision-support platform and does not replace a licensed chartered accountant or legal
            counsel.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} LocalBiz AI. All rights reserved.</span>
          <span>Tenant-isolated cloud workspaces · Export or delete your data anytime</span>
        </div>
      </div>
    </footer>
  );
};
