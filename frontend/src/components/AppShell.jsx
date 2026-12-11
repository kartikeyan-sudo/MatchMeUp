import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Flame, MessageCircleHeart, ShieldAlert, User } from 'lucide-react';
import { BrandLogo } from '../assets/brandLogo';
import { useAuth } from '../hooks/useAuth';

export const AppShell = ({ children, hideBottomNav = false, headerRight = null }) => {
  const { isAdmin } = useAuth();
  const location = useLocation();

  const navItems = [
    { to: '/discover', label: 'Discover', icon: Flame },
    { to: '/matches', label: 'Matches', icon: MessageCircleHeart },
    { to: '/profile', label: 'Profile', icon: User }
  ];

  if (isAdmin) {
    navItems.push({ to: '/admin', label: 'Moderation', icon: ShieldAlert });
  }

  return (
    <div className="min-h-screen bg-[#101014] text-white relative flex justify-center">
      {/* Ambient background gradients */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[320px] bg-[#FF4D79]/15 blur-[130px] rounded-full" />
        <div className="absolute bottom-0 right-1/4 w-[420px] h-[280px] bg-[#A855F7]/15 blur-[130px] rounded-full" />
      </div>

      {/* Mobile-first app frame */}
      <div className="relative z-10 w-full max-w-[440px] min-h-screen flex flex-col bg-[#101014]/80 sm:border-x sm:border-white/5">
        <header className="sticky top-0 z-30 px-4 py-3.5 flex items-center justify-between bg-[#101014]/90 backdrop-blur-md border-b border-white/5">
          <BrandLogo />
          {headerRight}
        </header>

        <main className={`flex-1 flex flex-col ${hideBottomNav ? '' : 'pb-20'}`}>
          {children}
        </main>

        {!hideBottomNav && (
          <nav
            aria-label="Primary navigation"
            className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-[440px] glass-surface border-t border-white/10 px-4 py-2"
          >
            <div className="flex items-center justify-around">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname.startsWith(item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-2xl transition-all ${
                      active
                        ? 'text-[#FF4D79]'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-xl transition-all ${
                        active ? 'bg-[#FF4D79]/15' : 'bg-transparent'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold tracking-wide">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
};
