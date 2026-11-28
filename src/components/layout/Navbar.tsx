import React from 'react';
import { Menu } from 'lucide-react';

interface NavbarProps {
  onToggleMobile: () => void;
  onOpenSettings: () => void;
  title: string;
}

// Breadcrumb, title, Live Sheet status, sync button and user chip are hidden on all pages.
// Only the mobile menu toggle remains (mobile only) so the sidebar can still be opened.
export const Navbar: React.FC<NavbarProps> = ({ onToggleMobile }) => {
  return (
    <header className="h-12 bg-white border-b border-slate-200 px-4 flex items-center shrink-0 z-30 lg:hidden">
      <button
        onClick={onToggleMobile}
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
        title="Toggle Navigation"
      >
        <Menu className="w-5 h-5" />
      </button>
    </header>
  );
};
