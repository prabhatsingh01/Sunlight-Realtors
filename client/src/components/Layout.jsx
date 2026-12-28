import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Phone,
  ChevronDown,
  Menu,
  X,
  MapPin,
  Facebook,
  Instagram,
  Youtube,
  Linkedin,
  ShieldCheck,
  MessageCircle,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { DEFAULT_LOGO, getLogoUrl } from '../utils/brand';
import { getMediaUrl, trackEvent, TOKEN_KEY } from '../utils/api';

export const Layout = ({ children }) => {
  const { siteContent } = useSite();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [projectsDrop, setProjectsDrop] = useState(false);
  const [buildersDrop, setBuildersDrop] = useState(false);

  const brand = siteContent?.brand || {
    name: 'Sunlight Realtors',
    logoUrl: DEFAULT_LOGO,
    topEmail: 'sunlightrealtors@gmail.com',
    topPhone: '+91 821 0025 303',
    address: 'Address -1214 Sec 52 Gurugram',
    facebookUrl: 'https://www.facebook.com/share/1Dp5iRdyax/',
    instagramUrl: 'https://www.instagram.com/sunlightrealtors?knvt=czRueWd3eTZ5d2N5',
    youtubeUrl: 'https://youtube.com/@sunlightrealtors006?si=YJzN3duAcsbu7_uV',
    linkedinUrl: 'https://linkedin.com',
  };

  const categories = siteContent?.categories || [];
  const builders = siteContent?.builders || [];
  const footer = siteContent?.footer || {};
  const signedIn = Boolean(localStorage.getItem(TOKEN_KEY));
  const { pathname } = useLocation();
  const logo = getMediaUrl(getLogoUrl(brand.logoUrl));
  const whatsapp = String(brand.whatsappNumber || '918210025303').replace(/\D/g, '');

  // A new page starts at the top, with the mobile menu closed.
  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileOpen(false);
  }, [pathname]);

  const navLinkClass = ({ isActive }) =>
    `text-[15px] font-medium transition-colors px-1 py-2 ${
      isActive ? 'text-[#F39C12]' : 'text-[#0B1E4B] hover:text-[#F39C12]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1E293B] overflow-x-hidden">
      {/* Top Navy Utility Bar */}
      <div className="bg-[#0B1E4B] text-white text-xs sm:text-[13px] py-1.5 sm:py-2 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-center sm:justify-between gap-1.5 sm:gap-2">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:gap-6">
            <a
              href={`mailto:${brand.topEmail}`}
              className="inline-flex items-center gap-2 hover:text-[#F39C12] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#F39C12]" />
              <span>{brand.topEmail}</span>
            </a>
            <a
              href={`tel:${brand.topPhone.replace(/[^+\d]/g, '')}`}
              className="inline-flex items-center gap-2 hover:text-[#F39C12] transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#F39C12]" />
              <span>{brand.topPhone}</span>
            </a>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={brand.facebookUrl || '#'}
              target="_blank"
              rel="noreferrer"
              aria-label="Sunlight Realtors Facebook"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-[#F39C12] flex items-center justify-center transition-colors"
            >
              <Facebook className="w-3.5 h-3.5" />
            </a>
            <a
              href={brand.instagramUrl || '#'}
              target="_blank"
              rel="noreferrer"
              aria-label="Sunlight Realtors Instagram"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-[#F39C12] flex items-center justify-center transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
            </a>
            <a
              href={brand.youtubeUrl || 'https://youtube.com/@sunlightrealtors006?si=YJzN3duAcsbu7_uV'}
              target="_blank"
              rel="noreferrer"
              aria-label="Sunlight Realtors YouTube"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-[#F39C12] flex items-center justify-center transition-colors"
            >
              <Youtube className="w-3.5 h-3.5" />
            </a>
            <Link
              to="/admin"
              className="ml-2 text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 hover:bg-[#F39C12] text-white/90 hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <ShieldCheck className="w-3 h-3" />
              {signedIn ? 'Dashboard' : 'Admin'}
            </Link>
          </div>
        </div>
      </div>

      {/* Main White Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-24 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center shrink-0">
            <img
              src={logo}
              alt="Sunlight Realtors - We Deliver Promises"
              className="h-14 sm:h-20 w-auto object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7">
            <NavLink to="/" className={navLinkClass} end>
              Home
            </NavLink>
            <NavLink to="/about-us" className={navLinkClass}>
              About Us
            </NavLink>
            <NavLink to="/feature-projects" className={navLinkClass}>
              Feature Projects
            </NavLink>

            {/* Projects Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setProjectsDrop(true)}
              onMouseLeave={() => setProjectsDrop(false)}
            >
              <button
                type="button"
                onClick={() => navigate('/projects')}
                className="text-[15px] font-medium text-[#0B1E4B] hover:text-[#F39C12] transition-colors inline-flex items-center gap-1 py-2"
              >
                <span>Projects</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {projectsDrop && (
                <div className="absolute left-0 top-full w-60 bg-white rounded-md shadow-xl border border-slate-100 py-2 z-50">
                  <Link
                    to="/projects"
                    className="block px-4 py-2 text-sm font-semibold text-[#0B1E4B] hover:bg-[#FDF6EB] hover:text-[#F39C12]"
                  >
                    All Project Categories
                  </Link>
                  <div className="border-t border-slate-100 my-1" />
                  {categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      to={`/feature-projects?category=${encodeURIComponent(cat.name)}`}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-[#FDF6EB] hover:text-[#F39C12]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Builders Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setBuildersDrop(true)}
              onMouseLeave={() => setBuildersDrop(false)}
            >
              <button
                type="button"
                onClick={() => navigate('/builders')}
                className="text-[15px] font-medium text-[#0B1E4B] hover:text-[#F39C12] transition-colors inline-flex items-center gap-1 py-2"
              >
                <span>Builders</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {buildersDrop && (
                <div className="absolute left-0 top-full w-64 bg-white rounded-md shadow-xl border border-slate-100 py-2 z-50">
                  <Link
                    to="/builders"
                    className="block px-4 py-2 text-sm font-semibold text-[#0B1E4B] hover:bg-[#FDF6EB] hover:text-[#F39C12]"
                  >
                    All Partner Builders
                  </Link>
                  <div className="border-t border-slate-100 my-1" />
                  {builders.map((b) => (
                    <Link
                      key={b.slug}
                      to={`/feature-projects?builder=${encodeURIComponent(b.name)}`}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-[#FDF6EB] hover:text-[#F39C12]"
                    >
                      {b.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <NavLink to="/contact-us" className={navLinkClass}>
              Contact Us
            </NavLink>
          </nav>

          {/* Desktop Right CTA */}
          <div className="hidden lg:flex items-center">
            <Link
              to="/contact-us"
              className="bg-[#F39C12] hover:bg-[#D9820B] text-white font-semibold text-sm px-6 py-3 rounded shadow-sm transition-all"
            >
              Contact Us
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="lg:hidden p-2 rounded-md text-[#0B1E4B] hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-lg">
            {[
              { to: '/', label: 'Home' },
              { to: '/about-us', label: 'About Us' },
              { to: '/feature-projects', label: 'Feature Projects' },
              { to: '/projects', label: 'Projects (Categories)' },
              { to: '/builders', label: 'Builders' },
              { to: '/contact-us', label: 'Contact Us' },
              { to: '/admin', label: 'Admin Dashboard' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-md text-sm font-medium text-[#0B1E4B] hover:bg-[#FDF6EB] hover:text-[#F39C12]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Deep Navy Skyline Footer */}
      <footer className="bg-footer-skyline text-white pt-16 pb-8 border-t-4 border-[#F39C12]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10 lg:gap-10 pb-12 border-b border-white/10">
            {/* Brand Card Column */}
            <div className="col-span-2 lg:col-span-1">
              <div className="inline-block bg-white rounded-md p-3 mb-4 shadow-md">
                <img
                  src={logo}
                  alt="Sunlight Realtors"
                  className="h-20 sm:h-24 w-auto object-contain"
                />
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-5">
                {footer.aboutText ||
                  'Sunlight Realtors – Your trusted partner in finding the perfect property. We deliver on our promise with integrity and excellence.'}
              </p>
              <div className="flex items-center gap-3">
                <a
                  href={brand.facebookUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 rounded-full bg-[#162F6A] hover:bg-[#F39C12] flex items-center justify-center transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href={brand.instagramUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-full bg-[#162F6A] hover:bg-[#F39C12] flex items-center justify-center transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href={brand.youtubeUrl || 'https://youtube.com/@sunlightrealtors006?si=YJzN3duAcsbu7_uV'}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="w-9 h-9 rounded-full bg-[#162F6A] hover:bg-[#F39C12] flex items-center justify-center transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
                <a
                  href={brand.linkedinUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 rounded-full bg-[#162F6A] hover:bg-[#F39C12] flex items-center justify-center transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* General Info */}
            <div>
              <h3 className="text-lg font-bold text-white mb-4 font-heading">General Info</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/" className="hover:text-[#F39C12] transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/about-us" className="hover:text-[#F39C12] transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/feature-projects" className="hover:text-[#F39C12] transition-colors">
                    Feature Projects
                  </Link>
                </li>
                <li>
                  <Link to="/contact-us" className="hover:text-[#F39C12] transition-colors">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            {/* Projects */}
            <div>
              <h3 className="text-lg font-bold text-white mb-4 font-heading">Projects</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                {categories.slice(0, 6).map(({ name: catName }) => (
                  <li key={catName}>
                    <Link
                      to={`/feature-projects?category=${encodeURIComponent(catName)}`}
                      className="hover:text-[#F39C12] transition-colors"
                    >
                      {catName}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contacts */}
            <div className="col-span-2 lg:col-span-1">
              <h3 className="text-lg font-bold text-white mb-4 font-heading">Contacts</h3>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#F39C12] mt-0.5 shrink-0" />
                  <div>
                    <a
                      href={`tel:${brand.topPhone.replace(/[^+\d]/g, '')}`}
                      className="block hover:text-[#F39C12]"
                    >
                      {brand.topPhone}
                    </a>
                    {brand.secondaryPhone && (
                      <a
                        href={`tel:${brand.secondaryPhone.replace(/[^+\d]/g, '')}`}
                        className="block hover:text-[#F39C12] mt-1"
                      >
                        {brand.secondaryPhone}
                      </a>
                    )}
                  </div>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#F39C12] shrink-0" />
                  <a href={`mailto:${brand.topEmail}`} className="hover:text-[#F39C12]">
                    {brand.topEmail}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#F39C12] mt-0.5 shrink-0" />
                  <span>{brand.address}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Legal RERA Disclaimer */}
          <div className="py-6 border-b border-white/10">
            <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed text-justify">
              {footer.disclaimerText}
            </p>
          </div>

          {/* Copyright Row */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>{footer.copyrightText || '© 2024 Sunlightrealtors. All Rights Reserved'}</p>
            <div className="flex items-center gap-4">
              <Link to="/terms-and-conditions" className="hover:text-[#F39C12] transition-colors">
                Terms &amp; Condition
              </Link>
              <span>|</span>
              <Link to="/privacy-policy" className="hover:text-[#F39C12] transition-colors">
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Quick contact buttons */}
      <div className="fixed right-4 bottom-4 z-30 flex flex-col gap-3">
        <a
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackEvent('whatsapp_click')}
          aria-label="Chat on WhatsApp"
          className="w-12 h-12 rounded-full bg-[#25D366] text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
        >
          <MessageCircle className="w-6 h-6" />
        </a>
        <a
          href={`tel:${brand.topPhone.replace(/[^+\d]/g, '')}`}
          aria-label="Call us"
          className="w-12 h-12 rounded-full bg-[#F39C12] text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
        >
          <Phone className="w-5 h-5" />
        </a>
      </div>
    </div>
  );
};
