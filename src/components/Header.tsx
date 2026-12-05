import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Bell, 
  User, 
  Globe, 
  CheckCircle2, 
  Sparkles, 
  X,
  Menu,
  Mic,
  ChevronDown,
  Layers,
  FileText,
  ShieldCheck,
  Bot,
  MapPin,
  Database,
  LogOut,
  CreditCard,
  Building,
  Briefcase,
  GraduationCap,
  Award,
  Wallet,
  Bookmark,
  Edit3,
  BadgeCheck,
  Check,
  Languages,
  Mail
} from 'lucide-react';
import { LanguageOption, UserProfile } from '../types';
import {
  ALL_INDIAN_LANGUAGES,
  SCHEDULED_INDIAN_LANGUAGES,
  REGIONAL_INDIAN_LANGUAGES,
  getLanguageByCode,
} from '../data/languages';
import { t } from '../utils/i18n';
import { applyPageTranslation } from '../utils/translator';
import { useToast } from '../context/ToastContext';
import { JanAiLogo } from './JanAiLogo';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedLang: string;
  setSelectedLang: (lang: string) => void;
  onOpenAiChat: () => void;
  savedCount: number;
  userProfile?: UserProfile;
  onSignOut?: () => void;
  onSwitchToAdminPortal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  searchQuery,
  setSearchQuery,
  selectedLang,
  setSelectedLang,
  onOpenAiChat,
  savedCount,
  userProfile,
  onSignOut,
  onSwitchToAdminPortal,
}) => {
  const { showToast } = useToast();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [langCategory, setLangCategory] = useState<'all' | 'scheduled' | 'regional'>('all');
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const langDropdownRef = useRef<HTMLDivElement>(null);

  // Close floating language dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setShowLangMenu(false);
      }
    };
    if (showLangMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [showLangMenu]);

  // Quick-access languages for instant single-click switching
  const QUICK_BHASHINI_LANGUAGES = [
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
    { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
    { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
    { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
    { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
    { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
    { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  ];

  // Handler to switch language and trigger Bhashini localization across interface
  const handleSelectLanguage = (langCode: string) => {
    setSelectedLang(langCode);
    setShowLangMenu(false);
    setLangSearch('');
    const langInfo = getLanguageByCode(langCode);
    showToast({
      title: langCode === 'en' ? '🌐 English Default Restored' : '🇮🇳 Bhashini (भाषिणी) Activated',
      description: langCode === 'en'
        ? 'Viewing application portal in original English.'
        : `Localized entire application interface to ${langInfo?.nativeName || langCode} (${langInfo?.name || langCode}) via Digital India NLTM.`,
      type: langCode === 'en' ? 'info' : 'success',
    });
    applyPageTranslation(langCode);
  };

  const baseLanguages =
    langCategory === 'scheduled'
      ? SCHEDULED_INDIAN_LANGUAGES
      : langCategory === 'regional'
      ? REGIONAL_INDIAN_LANGUAGES
      : ALL_INDIAN_LANGUAGES;

  const filteredLanguages = baseLanguages.filter(
    (l) =>
      l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
      l.nativeName.toLowerCase().includes(langSearch.toLowerCase()) ||
      l.code.toLowerCase().includes(langSearch.toLowerCase())
  );

  const notifications = [
    { id: 1, title: '🎂 Turned 18 Milestone Detected!', desc: 'JanAI unlocked 5 new adult citizen schemes for you.', time: '8:48 PM' },
    { id: 2, title: '⚠️ Income Cert Expiry Alert', desc: 'Expires in 16 days. Click to initiate renewal.', time: '8:43 PM' },
    { id: 3, title: 'PM Kisan Installment Due', desc: '17th installment release scheduled for August.', time: '8:23 PM' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => setCurrentTab('overview')}>
          <JanAiLogo variant="horizontal" iconSize={36} showAbout={true} />
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden xl:flex items-center gap-1 font-bold text-xs">
          <button
            onClick={() => setCurrentTab('overview')}
            className={`px-3 py-2 rounded-xl transition-colors ${
              currentTab === 'overview'
                ? 'bg-[#00003c] text-white font-extrabold'
                : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
            }`}
          >
            {t('dashboard', selectedLang)}
          </button>

          <button
            onClick={() => setCurrentTab('recommender')}
            className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 ${
              currentTab === 'recommender'
                ? 'bg-[#00003c] text-white font-extrabold shadow-xs ring-2 ring-amber-400'
                : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
            }`}
            title="AI Scheme Recommender"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('recommender', selectedLang)}</span>
          </button>

          <button
            onClick={() => setCurrentTab('formguide')}
            className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 ${
              currentTab === 'formguide'
                ? 'bg-[#00003c] text-white font-extrabold shadow-xs'
                : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
            }`}
          >
            <span>{t('formguide', selectedLang)}</span>
          </button>

          {/* AI Tools Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowToolsMenu(!showToolsMenu)}
              className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1 ${
                ['translator', 'copilot', 'wallet'].includes(currentTab)
                  ? 'bg-[#00003c] text-white font-extrabold'
                  : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
              }`}
            >
              <span>{t('tools', selectedLang)}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showToolsMenu && (
              <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in">
                <button
                  onClick={() => { setCurrentTab('translator'); setShowToolsMenu(false); }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-2"
                >
                  <Globe className="w-4 h-4 text-amber-600" />
                  <span>{t('translatorTitle', selectedLang)}</span>
                </button>
                <button
                  onClick={() => { setCurrentTab('copilot'); setShowToolsMenu(false); }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-2"
                >
                  <Bot className="w-4 h-4 text-indigo-600" />
                  <span>{t('copilotTitle', selectedLang)}</span>
                </button>
                <button
                  onClick={() => { setCurrentTab('wallet'); setShowToolsMenu(false); }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>{t('walletTitle', selectedLang)}</span>
                </button>
                <button
                  onClick={() => { setCurrentTab('database'); setShowToolsMenu(false); }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-2 border-t border-slate-100 mt-1 pt-2 text-emerald-800"
                >
                  <Database className="w-4 h-4 text-emerald-600" />
                  <span>{t('database', selectedLang)}</span>
                </button>
                <button
                  onClick={() => { setCurrentTab('gmail'); setShowToolsMenu(false); }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-2 text-rose-700"
                >
                  <Mail className="w-4 h-4 text-rose-600" />
                  <span>Gmail Inbox & Alerts</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setCurrentTab('gmail')}
            className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 ${
              currentTab === 'gmail'
                ? 'bg-[#00003c] text-white font-extrabold shadow-xs ring-2 ring-rose-400'
                : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
            }`}
            title="Google Workspace Gmail Inbox & Scheme Alerts"
          >
            <Mail className="w-3.5 h-3.5 text-rose-500" />
            <span>Gmail</span>
          </button>

          <button
            onClick={() => setCurrentTab('database')}
            className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 ${
              currentTab === 'database'
                ? 'bg-[#00003c] text-white font-extrabold shadow-xs'
                : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
            }`}
            title="Cloud Firestore Eligibility Analysis Database"
          >
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('database', selectedLang)}</span>
          </button>

          <button
            onClick={() => setCurrentTab('checker')}
            className={`px-3 py-2 rounded-xl transition-colors ${
              currentTab === 'checker'
                ? 'bg-[#00003c] text-white font-extrabold'
                : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
            }`}
          >
            {t('checker', selectedLang)}
          </button>

          <button
            onClick={() => setCurrentTab('catalog')}
            className={`px-3 py-2 rounded-xl transition-colors ${
              currentTab === 'catalog'
                ? 'bg-[#00003c] text-white font-extrabold'
                : 'text-slate-700 hover:text-[#00003c] hover:bg-slate-100'
            }`}
          >
            {t('catalog', selectedLang)}
          </button>
        </nav>

        {/* Right Section: Language, Notifications, Sign Out */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">

          {/* Digital India Bhashini Floating Language Selector */}
          <div className="relative" ref={langDropdownRef}>
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="group relative flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-50/90 via-white to-green-50/90 hover:from-orange-100/90 hover:to-green-100/90 border border-amber-300/90 hover:border-amber-400 shadow-sm hover:shadow-md transition-all text-xs font-bold text-slate-800 cursor-pointer"
              title="Digital India Bhashini (भाषिणी) - Floating Language Switcher"
              aria-label="Select application language via Digital India Bhashini"
              aria-expanded={showLangMenu}
            >
              {/* Animated Tricolor Emblem */}
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-tr from-[#FF9933] via-white to-[#138808] border border-slate-300 shadow-2xs text-[10px]">
                🇮🇳
              </span>

              <div className="flex flex-col text-left leading-none">
                <span className="text-[9px] text-amber-900 font-black uppercase tracking-wider flex items-center gap-1">
                  भाषिणी
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                </span>
                <span className="font-extrabold text-slate-900 text-xs">
                  {selectedLang === 'en' ? 'English' : (getLanguageByCode(selectedLang)?.nativeName || selectedLang)}
                </span>
              </div>

              <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${showLangMenu ? 'rotate-180 text-[#00003c]' : ''}`} />
            </button>

            {/* Elevated Floating Language Selection Dropdown Modal */}
            {showLangMenu && (
              <div 
                className="fixed sm:absolute right-2 sm:right-0 top-18 sm:top-full mt-2 w-[94vw] sm:w-[420px] max-h-[85vh] bg-white/98 backdrop-blur-xl border border-amber-200/90 rounded-3xl shadow-2xl z-50 overflow-hidden flex flex-col ring-1 ring-black/5 animate-in fade-in slide-in-from-top-2 duration-200"
              >
                {/* Header: Digital India Bhashini Mission */}
                <div className="p-3.5 bg-gradient-to-r from-[#00003c] via-[#000055] to-[#000077] text-white">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-[#FF9933] via-white to-[#138808] text-slate-950 flex items-center justify-center font-black text-xs shadow-md">
                        भा
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black tracking-wide text-white">
                            Digital India Bhashini (भाषिणी)
                          </span>
                          <span className="text-[9px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-md">
                            NLTM
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-300">
                          National Language Translation Mission • MeitY
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowLangMenu(false)}
                      className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                      title="Close Language Selector"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Active Status Ribbon */}
                  <div className="flex items-center justify-between text-[11px] pt-2 text-slate-200">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Current: <strong>{getLanguageByCode(selectedLang)?.nativeName || 'English'}</strong> ({getLanguageByCode(selectedLang)?.name || 'English'})</span>
                    </div>
                    <span className="text-[10px] text-amber-300 font-semibold">100% UI Localized</span>
                  </div>
                </div>

                <div className="p-3 space-y-2.5 overflow-hidden flex flex-col flex-1">
                  
                  {/* Quick-Access Single-Click Floating Switcher Pills */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                      <span>⚡ Quick Switch</span>
                      <span className="text-[9px] text-slate-400">1-Tap Switch</span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
                      {QUICK_BHASHINI_LANGUAGES.map((ql) => (
                        <button
                          key={ql.code}
                          onClick={() => handleSelectLanguage(ql.code)}
                          className={`shrink-0 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            selectedLang === ql.code
                              ? 'bg-[#00003c] text-white shadow-xs ring-2 ring-amber-400'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                          }`}
                        >
                          <span>{ql.nativeName}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reset to English (Original Default) */}
                  <button
                    onClick={() => handleSelectLanguage('en')}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      selectedLang === 'en'
                        ? 'font-extrabold text-[#00003c] bg-amber-50 border border-amber-300 shadow-2xs'
                        : 'text-slate-700 hover:bg-slate-50 border border-dashed border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-blue-600" />
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900">Reset to English (Original)</span>
                        <span className="text-[10px] text-slate-500">Default constitutional language view</span>
                      </div>
                    </div>
                    {selectedLang === 'en' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>

                  {/* Category Filter Tabs */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      onClick={() => setLangCategory('all')}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                        langCategory === 'all'
                          ? 'bg-white text-[#00003c] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All ({ALL_INDIAN_LANGUAGES.length})
                    </button>
                    <button
                      onClick={() => setLangCategory('scheduled')}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                        langCategory === 'scheduled'
                          ? 'bg-white text-[#00003c] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      22 Scheduled
                    </button>
                    <button
                      onClick={() => setLangCategory('regional')}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                        langCategory === 'regional'
                          ? 'bg-white text-[#00003c] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Regional & Tribal
                    </button>
                  </div>

                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={langSearch}
                      onChange={(e) => setLangSearch(e.target.value)}
                      placeholder="Search across 46+ Indian languages..."
                      className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00003c] placeholder:text-slate-400"
                    />
                    {langSearch && (
                      <button 
                        onClick={() => setLangSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Scrollable Indian Languages List */}
                  <div className="max-h-56 sm:max-h-64 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                    {filteredLanguages.length === 0 ? (
                      <div className="p-4 text-center space-y-1">
                        <p className="text-xs text-slate-500 font-medium">No Indian language found matching "{langSearch}"</p>
                        <p className="text-[10px] text-slate-400">Try searching Hindi, Kannada, Tamil, or Telugu</p>
                      </div>
                    ) : (
                      filteredLanguages.map((lang) => {
                        const isSelected = selectedLang === lang.code;
                        const isScheduled = SCHEDULED_INDIAN_LANGUAGES.some((s) => s.code === lang.code);
                        return (
                          <button
                            key={lang.code}
                            onClick={() => handleSelectLanguage(lang.code)}
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected 
                                ? 'font-extrabold text-[#00003c] bg-amber-50 border border-amber-300 shadow-2xs' 
                                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className="text-base font-extrabold text-[#00003c] leading-none min-w-[55px]">
                                {lang.nativeName}
                              </span>
                              <div className="flex flex-col truncate">
                                <span className="text-xs text-slate-800 font-semibold">{lang.name}</span>
                                <span className="text-[9px] text-slate-400 font-normal">
                                  {isScheduled ? '8th Schedule Official' : 'Regional / Indigenous'}
                                </span>
                              </div>
                            </div>
                            {isSelected ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-1" />
                            ) : (
                              <span className="text-[9px] text-slate-400 font-mono">
                                {lang.code.toUpperCase()}
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Footer Badge */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 px-1">
                    <span className="flex items-center gap-1 font-medium text-slate-600">
                      🇮🇳 Powered by Digital India Bhashini AI
                    </span>
                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      Govt. of India
                    </span>
                  </div>

                </div>
              </div>
            )}
          </div>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-700 relative border border-slate-200"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-amber-500 rounded-full animate-ping" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-amber-500 rounded-full" />
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-50 animate-in fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
                  <h4 className="font-bold text-sm text-[#00003c]">JanAI Proactive Alerts</h4>
                  <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-xs text-slate-800">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{n.time}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-snug">{n.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Admin Portal Switch Button */}
          {onSwitchToAdminPortal && (
            <button
              onClick={onSwitchToAdminPortal}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-purple-200 text-xs font-bold border border-purple-500/40 shadow-xs transition-colors cursor-pointer"
              title="Switch to Government Officer / Super Admin Portal"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>Admin Portal</span>
            </button>
          )}

          {/* Logged in Citizen Account Section Dropdown & Sign Out */}
          {userProfile && (
            <div className="relative">
              <button
                onClick={() => setShowAccountMenu(!showAccountMenu)}
                className="hidden md:flex items-center gap-2 pl-2 pr-2.5 py-1 bg-amber-50/80 hover:bg-amber-100/90 border border-amber-200/80 rounded-full text-slate-900 cursor-pointer transition-all shadow-xs group"
                title="Open Citizen Account Details"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 text-slate-950 font-black text-xs flex items-center justify-center shadow-xs">
                  {userProfile.fullName.charAt(0)}
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[100px]">
                    {userProfile.fullName.split(' ')[0]}
                  </div>
                  <div className="text-[9px] text-amber-800 font-semibold leading-tight">
                    Account
                  </div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${showAccountMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* Citizen Account Dropdown Modal / Card */}
              {showAccountMenu && (
                <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-white border border-slate-200 rounded-3xl shadow-2xl p-4 sm:p-5 z-50 animate-in fade-in slide-in-from-top-2 text-slate-800 space-y-4">
                  
                  {/* Header: Citizen Identity & UIDAI Badge */}
                  <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#00003c] to-[#000060] text-amber-300 font-black text-base flex items-center justify-center shadow-md">
                        {userProfile.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-sm text-slate-900 leading-tight">
                            {userProfile.fullName}
                          </h4>
                          <span title="JanAI Verified Citizen">
                            <BadgeCheck className="w-4 h-4 text-emerald-600 fill-emerald-100 shrink-0" />
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          Aadhaar: XXXX-XXXX-{(userProfile.aadhaarNumber || '4921').slice(-4)}
                        </div>
                        <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          UIDAI e-KYC Verified Citizen
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowAccountMenu(false)}
                      className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Basic Demographics & Profile Details */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                      <span>Basic Citizen Details</span>
                      <span className="text-amber-700 normal-case font-semibold">
                        {userProfile.district}, {userProfile.state}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-500" />
                          <span>Age & Gender</span>
                        </div>
                        <div className="font-semibold text-slate-800">
                          {userProfile.age} yrs • {userProfile.gender}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Award className="w-3 h-3 text-slate-500" />
                          <span>Category & Status</span>
                        </div>
                        <div className="font-semibold text-slate-800 truncate">
                          {userProfile.socialCategory} • {userProfile.maritalStatus || 'Single'}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-slate-500" />
                          <span>Occupation</span>
                        </div>
                        <div className="font-semibold text-slate-800 truncate">
                          {userProfile.occupation || 'Self-Employed'}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-0.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <CreditCard className="w-3 h-3 text-slate-500" />
                          <span>Annual Income</span>
                        </div>
                        <div className="font-semibold text-emerald-700">
                          ₹{(userProfile.annualFamilyIncome || 240000).toLocaleString('en-IN')}/yr
                        </div>
                      </div>
                    </div>

                    {/* Eligibility Badges */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {userProfile.isActiveStudent && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                          🎓 Student
                        </span>
                      )}
                      {userProfile.isFarmer && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                          🌾 Farmer ({userProfile.landholdingAcres || 0} Acres)
                        </span>
                      )}
                      {userProfile.hasBplRationCard && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                          🏷️ BPL Ration Card
                        </span>
                      )}
                      {userProfile.isDisabilityPwD && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold">
                          ♿ PwD
                        </span>
                      )}
                      {userProfile.isSeniorCitizen && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold">
                          🧓 Senior Citizen
                        </span>
                      )}
                      {userProfile.isMinority && (
                        <span className="px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 border border-cyan-200 text-[10px] font-semibold">
                          ⭐ Minority Community
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Linked Direct Government Services */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Linked Services & Accounts
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Building className="w-3.5 h-3.5 text-blue-600" />
                        <span>DBT Bank Account:</span>
                      </div>
                      <span className="font-semibold text-emerald-700 flex items-center gap-1 text-[11px]">
                        <Check className="w-3 h-3" /> Aadhaar Seeded
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Wallet className="w-3.5 h-3.5 text-purple-600" />
                        <span>DigiLocker Vault:</span>
                      </div>
                      <span className="font-semibold text-emerald-700 flex items-center gap-1 text-[11px]">
                        <Check className="w-3 h-3" /> Synced (4 Docs)
                      </span>
                    </div>
                  </div>

                  {/* Quick Action Navigation */}
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setCurrentTab('checker');
                        setShowAccountMenu(false);
                      }}
                      className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                      <span>Edit Details</span>
                    </button>

                    <button
                      onClick={() => {
                        setCurrentTab('wallet');
                        setShowAccountMenu(false);
                      }}
                      className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5 text-slate-600" />
                      <span>Documents</span>
                    </button>

                    <button
                      onClick={() => {
                        setCurrentTab('saved');
                        setShowAccountMenu(false);
                      }}
                      className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-amber-600" />
                      <span>Saved ({savedCount})</span>
                    </button>

                    {onSignOut && (
                      <button
                        onClick={() => {
                          setShowAccountMenu(false);
                          onSignOut();
                        }}
                        className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-rose-200"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        <span>Sign Out</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile Hamburger Menu */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 animate-in slide-in-from-top-2">
          
          {/* Mobile Bhashini Language Switcher */}
          <div className="p-3 bg-gradient-to-r from-orange-50/70 via-white to-green-50/70 rounded-2xl border border-amber-200/90 mb-3 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#00003c]">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-gradient-to-tr from-[#FF9933] via-white to-[#138808] text-[8px] shadow-2xs">
                  🇮🇳
                </span>
                <span>Digital India Bhashini (भाषिणी)</span>
              </div>
              <span className="text-[10px] text-amber-900 font-extrabold bg-amber-100 px-2 py-0.5 rounded-full">
                {selectedLang === 'en' ? 'English' : `${getLanguageByCode(selectedLang)?.nativeName || selectedLang}`}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
              {QUICK_BHASHINI_LANGUAGES.map((ql) => (
                <button
                  key={ql.code}
                  onClick={() => {
                    handleSelectLanguage(ql.code);
                    setMobileMenuOpen(false);
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedLang === ql.code
                      ? 'bg-[#00003c] text-white shadow-xs ring-1 ring-amber-400'
                      : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200'
                  }`}
                >
                  {ql.nativeName}
                </button>
              ))}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLangMenu(true);
                }}
                className="shrink-0 px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                All 46+ 🌐
              </button>
            </div>
          </div>

          {/* Mobile Citizen Account Summary Card */}
          {userProfile && (
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl mb-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">
                    {userProfile.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{userProfile.fullName}</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {userProfile.district}, {userProfile.state} • Aadhaar: XXXX-{(userProfile.aadhaarNumber || '4921').slice(-4)}
                    </div>
                  </div>
                </div>
                {onSignOut && (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignOut();
                    }}
                    className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-100 text-xs font-bold"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-600 pt-1 border-t border-amber-200/50">
                <div>Income: <span className="font-semibold text-emerald-800">₹{(userProfile.annualFamilyIncome || 240000).toLocaleString('en-IN')}/yr</span></div>
                <div>Category: <span className="font-semibold text-slate-800">{userProfile.socialCategory}</span></div>
              </div>
            </div>
          )}
          <button
            onClick={() => { setCurrentTab('recommender'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              currentTab === 'recommender' ? 'bg-[#00003c] text-white' : 'text-amber-700 bg-amber-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>AI Scheme Recommender</span>
          </button>
          <button
            onClick={() => { setCurrentTab('overview'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold ${
              currentTab === 'overview' ? 'bg-[#00003c] text-white' : 'text-slate-700'
            }`}
          >
            {t('dashboard', selectedLang)}
          </button>
          <button
            onClick={() => { setCurrentTab('translator'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold ${
              currentTab === 'translator' ? 'bg-[#00003c] text-white' : 'text-slate-700'
            }`}
          >
            {t('translatorTitle', selectedLang)}
          </button>
          <button
            onClick={() => { setCurrentTab('copilot'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold ${
              currentTab === 'copilot' ? 'bg-[#00003c] text-white' : 'text-slate-700'
            }`}
          >
            {t('copilotTitle', selectedLang)}
          </button>
          <button
            onClick={() => { setCurrentTab('wallet'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold ${
              currentTab === 'wallet' ? 'bg-[#00003c] text-white' : 'text-slate-700'
            }`}
          >
            {t('walletTitle', selectedLang)}
          </button>
          <button
            onClick={() => { setCurrentTab('gmail'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 ${
              currentTab === 'gmail' ? 'bg-[#00003c] text-white' : 'text-rose-700 bg-rose-50/70'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-rose-500" />
            <span>Gmail Inbox & Scheme Alerts</span>
          </button>
          <button
            onClick={() => { setCurrentTab('database'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 ${
              currentTab === 'database' ? 'bg-[#00003c] text-white' : 'text-emerald-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Eligibility Database</span>
          </button>
          <button
            onClick={() => { setCurrentTab('checker'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold ${
              currentTab === 'checker' ? 'bg-[#00003c] text-white' : 'text-slate-700'
            }`}
          >
            {t('checker', selectedLang)}
          </button>
          <button
            onClick={() => { setCurrentTab('catalog'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold ${
              currentTab === 'catalog' ? 'bg-[#00003c] text-white' : 'text-slate-700'
            }`}
          >
            {t('catalog', selectedLang)}
          </button>
          <button
            onClick={() => { setCurrentTab('saved'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold ${
              currentTab === 'saved' ? 'bg-[#00003c] text-white' : 'text-slate-700'
            }`}
          >
            {t('savedTab', selectedLang)} ({savedCount})
          </button>

          {onSwitchToAdminPortal && (
            <button
              onClick={() => { onSwitchToAdminPortal(); setMobileMenuOpen(false); }}
              className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold bg-slate-900 text-purple-200 border border-purple-500/40 flex items-center gap-1.5 mt-2"
            >
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              <span>Government Officer / Super Admin Portal</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
