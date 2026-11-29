'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';

const CATEGORIES = [
  { name: 'Bengals Jungle', href: '/?category=Bengals%20Jungle#latest-takes', desc: 'Deep dives, previews & roster moves' },
  { name: 'AFC North', href: '/?category=AFC%20North#latest-takes', desc: 'Rivalry coverage across the division' },
  { name: 'Around the NFL', href: '/?category=Around%20the%20NFL#latest-takes', desc: 'League-wide storylines & reactions' },
  { name: 'Fan Gear', href: '/?category=Fan%20Gear#latest-takes', desc: 'Buying guides & cold-weather stadium tips' },
  { name: 'The Fan Lounge', href: '/?category=The%20Fan%20Lounge#latest-takes', desc: 'Unfiltered takes & tailgate debates' },
];

export default function Navbar() {
  const [openDropdown, setOpenDropdown] = useState<'categories' | 'policies' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = (menu: 'categories' | 'policies') => {
    setOpenDropdown((prev) => (prev === menu ? null : menu));
  };

  return (
    <header ref={navRef} className="bg-[#0b0f19] border-b border-slate-800 text-white sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={() => {
            setOpenDropdown(null);
            setMobileOpen(false);
          }}
          className="text-xl font-black tracking-tight flex items-center gap-1.5"
        >
          <span className="text-[#FB4F14]">Havoc</span>
          <span className="text-white">Shift</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-7">
          <Link
            href="/"
            className="text-sm font-bold text-slate-200 hover:text-[#FB4F14] transition-colors"
          >
            Home
          </Link>

          {/* Categories Hover + Click Dropdown */}
          <div
            className="relative group"
            onMouseEnter={() => setOpenDropdown('categories')}
            onMouseLeave={() => setOpenDropdown((prev) => (prev === 'categories' ? null : prev))}
          >
            <button
              type="button"
              onClick={() => toggleDropdown('categories')}
              aria-expanded={openDropdown === 'categories'}
              className="flex items-center gap-1.5 py-2 text-sm font-bold text-slate-200 group-hover:text-[#FB4F14] hover:text-[#FB4F14] transition-colors cursor-pointer"
            >
              <span>Articles &amp; Beats</span>
              <span
                className={`text-[10px] transition-transform duration-150 ${
                  openDropdown === 'categories'
                    ? 'rotate-180 text-[#FB4F14]'
                    : 'group-hover:rotate-180 group-hover:text-[#FB4F14]'
                }`}
              >
                ▼
              </span>
            </button>

            <div
              className={`absolute left-0 top-full pt-1 w-72 z-50 transition-all duration-150 ${
                openDropdown === 'categories'
                  ? 'opacity-100 visible translate-y-0'
                  : 'opacity-0 invisible -translate-y-1 md:group-hover:opacity-100 md:group-hover:visible md:group-hover:translate-y-0'
              }`}
            >
              <div className="bg-[#111827] border border-slate-700/80 rounded-xl shadow-2xl py-2">
                <div className="px-4 py-1.5 border-b border-slate-800">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Coverage Sections
                  </span>
                </div>

                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat.name}
                    href={cat.href}
                    onClick={() => setOpenDropdown(null)}
                    className="block px-4 py-2.5 hover:bg-slate-800/80 transition-colors group/item"
                  >
                    <p className="text-xs font-bold text-white group-hover/item:text-[#FB4F14] transition-colors">
                      {cat.name}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{cat.desc}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <Link
            href="/about"
            className="text-sm font-bold text-slate-200 hover:text-[#FB4F14] transition-colors"
          >
            About
          </Link>

          <Link
            href="/contact"
            className="text-sm font-bold text-slate-200 hover:text-[#FB4F14] transition-colors"
          >
            Contact
          </Link>

          {/* Policies & Info Hover + Click Dropdown */}
          <div
            className="relative group"
            onMouseEnter={() => setOpenDropdown('policies')}
            onMouseLeave={() => setOpenDropdown((prev) => (prev === 'policies' ? null : prev))}
          >
            <button
              type="button"
              onClick={() => toggleDropdown('policies')}
              aria-expanded={openDropdown === 'policies'}
              className="flex items-center gap-1.5 py-2 text-sm font-bold text-slate-200 group-hover:text-[#FB4F14] hover:text-[#FB4F14] transition-colors cursor-pointer"
            >
              <span>Policies</span>
              <span
                className={`text-[10px] transition-transform duration-150 ${
                  openDropdown === 'policies'
                    ? 'rotate-180 text-[#FB4F14]'
                    : 'group-hover:rotate-180 group-hover:text-[#FB4F14]'
                }`}
              >
                ▼
              </span>
            </button>

            <div
              className={`absolute right-0 top-full pt-1 w-56 z-50 transition-all duration-150 ${
                openDropdown === 'policies'
                  ? 'opacity-100 visible translate-y-0'
                  : 'opacity-0 invisible -translate-y-1 md:group-hover:opacity-100 md:group-hover:visible md:group-hover:translate-y-0'
              }`}
            >
              <div className="bg-[#111827] border border-slate-700/80 rounded-xl shadow-2xl py-2">
                <div className="px-3.5 py-1.5 border-b border-slate-800">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Transparency &amp; Legal
                  </span>
                </div>

                <Link
                  href="/affiliate-disclosure"
                  onClick={() => setOpenDropdown(null)}
                  className="block px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-[#FB4F14] transition-colors"
                >
                  Affiliate Disclosure
                </Link>

                <Link
                  href="/privacy"
                  onClick={() => setOpenDropdown(null)}
                  className="block px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-[#FB4F14] transition-colors"
                >
                  Privacy Policy
                </Link>

                <Link
                  href="/terms"
                  onClick={() => setOpenDropdown(null)}
                  className="block px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-[#FB4F14] transition-colors"
                >
                  Terms of Service
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="md:hidden text-slate-200 hover:text-[#FB4F14] p-2 text-sm font-bold"
        >
          {mobileOpen ? '✕ Close' : '☰ Menu'}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#111827] border-t border-slate-800 px-4 py-4 space-y-4">
          <div className="space-y-2">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-bold text-white hover:text-[#FB4F14]"
            >
              Home
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-bold text-white hover:text-[#FB4F14]"
            >
              About
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-bold text-white hover:text-[#FB4F14]"
            >
              Contact
            </Link>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Articles &amp; Beats
            </p>
            <div className="grid grid-cols-1 gap-2">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.name}
                  href={cat.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-bold text-slate-200 hover:text-[#FB4F14]"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Transparency &amp; Legal
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-300">
              <Link href="/affiliate-disclosure" onClick={() => setMobileOpen(false)}>
                Affiliate Disclosure
              </Link>
              <Link href="/privacy" onClick={() => setMobileOpen(false)}>
                Privacy Policy
              </Link>
              <Link href="/terms" onClick={() => setMobileOpen(false)}>
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}