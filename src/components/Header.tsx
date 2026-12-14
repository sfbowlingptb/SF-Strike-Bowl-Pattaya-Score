/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Trophy, 
  Tv, 
  Printer, 
  Download, 
  RotateCcw, 
  TableProperties, 
  Flame, 
  Plus,
  Link2,
  Eye,
  Lock,
  ListOrdered,
  Users,
  Sun,
  Moon,
  Calculator
} from 'lucide-react';
import { SfStrikeBowlLogo } from './SfStrikeBowlLogo';

interface HeaderProps {
  activeTab: 'score' | 'leaderboard' | 'summary' | 'calculator';
  setActiveTab: (tab: 'score' | 'leaderboard' | 'summary' | 'calculator') => void;
  onOpenPresentation: () => void;
  onOpenAddTeam: () => void;
  onOpenExportImport: () => void;
  onResetDefault: () => void;
  onPrint: () => void;
  teamCount: number;
  playerCount: number;
  tournamentName: string;
  onUpdateTournamentName: (name: string) => void;
  isViewerMode?: boolean;
  isSingleSummaryOnly?: boolean;
  onOpenShareViewer?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenPresentation,
  onOpenAddTeam,
  onOpenExportImport,
  onResetDefault,
  onPrint,
  teamCount,
  playerCount,
  tournamentName,
  onUpdateTournamentName,
  isViewerMode = false,
  isSingleSummaryOnly = false,
  onOpenShareViewer,
  theme = 'dark',
  onToggleTheme
}) => {

  return (
    <header className="border-b border-blue-950/60 bg-[#070d1e]/90 backdrop-blur-md sticky top-0 z-30 no-print transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-2.5 sm:py-3 gap-3.5">
          
          {/* Logo, Venue Name & Tournament Event Title */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Authentic SF Strike Bowl Logo Graphic Lockup */}
              <div className="shrink-0">
                <SfStrikeBowlLogo 
                  variant={theme === 'light' ? 'light' : 'box'} 
                  theme={theme}
                  size="md" 
                  showSubtitle={false} 
                />
              </div>

              <div className="space-y-1 min-w-0">
                {/* Brand Venue Title & Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-blue-900/30 text-cyan-300 border border-cyan-500/30 uppercase tracking-widest">
                    PATTAYA • TOURNAMENT
                  </span>
                  {isViewerMode && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>โหมดผู้ชม (View Only)</span>
                    </span>
                  )}
                </div>

                {/* Tournament Event Name Input & Info */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-[#0c1630] border border-blue-900/40 hover:border-blue-700/60 transition-colors rounded-xl px-2.5 py-1 text-xs">
                    <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-slate-400 text-[11px] font-medium shrink-0">ชื่องาน:</span>
                    {isViewerMode ? (
                      <span className="text-white font-bold text-xs truncate max-w-[200px] sm:max-w-xs flex items-center gap-1">
                        {tournamentName || 'SF Strike Bowl Pattaya Championship'}
                        <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                      </span>
                    ) : (
                      <input
                        type="text"
                        value={tournamentName}
                        onChange={(e) => onUpdateTournamentName(e.target.value)}
                        placeholder="คลิกเพื่อพิมพ์ชื่องานการแข่งขัน..."
                        className="bg-transparent text-white font-bold focus:outline-none focus:text-cyan-300 text-xs w-48 sm:w-64 md:w-80 truncate"
                        title="แก้ไขชื่องานการแข่งขัน (มีผลในโหมดจอทีวีและรายงานสรุปผล)"
                      />
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 hidden lg:inline">
                    • <strong className="text-cyan-300">{teamCount}</strong> ทีม / <strong className="text-cyan-300">{playerCount}</strong> ผู้เล่น
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile Actions Button */}
            {!isSingleSummaryOnly && (
              <div className="flex md:hidden items-center gap-1.5">
                {onToggleTheme && (
                  <button
                    onClick={onToggleTheme}
                    className="p-2 rounded-xl bg-slate-900 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold flex items-center justify-center transition"
                    title={theme === 'dark' ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด (ค่าเริ่มต้น)"}
                    aria-label="Toggle theme"
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-indigo-400" />
                    )}
                  </button>
                )}
                {!isViewerMode && onOpenShareViewer && (
                  <button
                    onClick={onOpenShareViewer}
                    className="p-2 rounded-xl bg-blue-500/10 text-blue-300 border border-blue-500/30 text-xs font-semibold"
                    title="สร้างลิงก์สำหรับผู้ชม"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                )}
                <a
                  href="?mode=tv"
                  onClick={(e) => {
                    if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      onOpenPresentation();
                    }
                  }}
                  className="p-2 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center justify-center transition active:scale-95"
                  title="โหมดจอทีวี (TV Mode - คลิกเปิดในหน้านี้ หรือคลิกขวาเปิดในแท็บ/หน้าต่างใหม่)"
                  aria-label="โหมดจอทีวี"
                >
                  <Tv className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>

          {/* Tab Navigation & Action Buttons */}
          {isSingleSummaryOnly ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 bg-gradient-to-r from-cyan-950/80 to-blue-950/80 border border-cyan-500/40 text-cyan-200 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-md">
                <Users className="w-4 h-4 text-cyan-400" />
                <span>สรุปคะแนนทุกคน (โหมดผู้ชม - หน้าเดียว)</span>
              </div>
              {onToggleTheme && (
                <button
                  onClick={onToggleTheme}
                  className="p-2 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl transition flex items-center justify-center"
                  title={theme === 'dark' ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด (ค่าเริ่มต้น)"}
                  aria-label="Toggle theme"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-indigo-400" />
                  )}
                </button>
              )}
              <button
                onClick={onPrint}
                className="p-2 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl transition"
                title="พิมพ์หน้ารายงาน (Print)"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 sm:gap-2.5">
              
              {/* Main Tabs (บันทึกคะแนน | จัดอันดับ & รางวัล | สรุปคะแนนทุกคน | คำนวณคะแนน) */}
              <div className="flex items-center bg-[#09132b] p-1 rounded-xl border border-blue-900/40 overflow-x-auto max-w-full shadow-inner">
                <button
                  onClick={() => setActiveTab('score')}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    activeTab === 'score'
                      ? 'bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-white shadow-md shadow-blue-900/40'
                      : 'text-slate-400 hover:text-white hover:bg-blue-950/40'
                  }`}
                >
                  <TableProperties className="w-3.5 h-3.5" />
                  <span>บันทึกคะแนน</span>
                </button>

                <button
                  onClick={() => setActiveTab('leaderboard')}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    activeTab === 'leaderboard'
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md shadow-amber-500/30 font-black'
                      : 'text-slate-400 hover:text-white hover:bg-blue-950/40'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>จัดอันดับ&รางวัล</span>
                </button>

                <button
                  onClick={() => setActiveTab('summary')}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    activeTab === 'summary'
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-600/30 font-black'
                      : 'text-slate-400 hover:text-white hover:bg-blue-950/40'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>สรุปคะแนนทุกคน</span>
                </button>

                <button
                  onClick={() => setActiveTab('calculator')}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    activeTab === 'calculator'
                      ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-600/30 font-black'
                      : 'text-slate-400 hover:text-white hover:bg-blue-950/40'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>คำนวณคะแนน</span>
                </button>
              </div>

              {/* Secondary Action Buttons */}
              <div className="hidden sm:flex items-center gap-1.5">
                {/* Add Team Button (Admin only) */}
                {activeTab === 'score' && !isViewerMode && (
                  <button
                    onClick={onOpenAddTeam}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 transition active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มทีมใหม่</span>
                  </button>
                )}

                {/* Generate Viewer Link Button (Icon only) */}
                {!isViewerMode && onOpenShareViewer && (
                  <button
                    onClick={onOpenShareViewer}
                    className="p-2 bg-[#0c1630] hover:bg-[#122247] text-cyan-400 hover:text-cyan-300 border border-blue-900/40 rounded-xl transition shadow-sm flex items-center justify-center active:scale-95"
                    title="สร้างลิงก์สำหรับผู้ชม (Viewer Link)"
                    aria-label="สร้างลิงก์ผู้ชม"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                )}

                {/* Theme Toggle Button (Icon only: โหมดมืด / โหมดสว่าง) */}
                {onToggleTheme && (
                  <button
                    onClick={onToggleTheme}
                    className="p-2 text-slate-400 hover:text-white bg-[#0c1630] hover:bg-[#122247] border border-blue-900/40 rounded-xl transition shadow-sm flex items-center justify-center active:scale-95"
                    title={theme === 'dark' ? "สลับเป็นโหมดสว่าง (Light Mode)" : "สลับเป็นโหมดมืด (Dark Mode - ค่าเริ่มต้น)"}
                    aria-label="Toggle theme"
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
                    ) : (
                      <Moon className="w-4 h-4 text-cyan-400 hover:-rotate-12 transition-transform" />
                    )}
                  </button>
                )}

                {/* Open TV presentation mode (Click opens in current view, right-click opens in new tab/window) */}
                <a
                  href="?mode=tv"
                  onClick={(e) => {
                    if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      onOpenPresentation();
                    }
                  }}
                  className="p-2 bg-[#0c1630] hover:bg-[#122247] text-cyan-400 hover:text-cyan-300 border border-blue-900/40 rounded-xl transition shadow-sm flex items-center justify-center active:scale-95"
                  title="โหมดจอทีวี / โปรเจกเตอร์ (TV Mode - คลิกเปิดในหน้านี้ หรือคลิกขวาเปิดในแท็บ/หน้าต่างใหม่)"
                  aria-label="โหมดจอทีวี"
                >
                  <Tv className="w-4 h-4" />
                </a>

                <button
                  onClick={onPrint}
                  className="p-2 text-slate-400 hover:text-white bg-[#0c1630] hover:bg-[#122247] border border-blue-900/40 rounded-xl transition active:scale-95"
                  title="พิมพ์หน้ารายงาน (Print)"
                >
                  <Printer className="w-4 h-4" />
                </button>

                <button
                  onClick={onOpenExportImport}
                  className="p-2 text-slate-400 hover:text-white bg-[#0c1630] hover:bg-[#122247] border border-blue-900/40 rounded-xl transition active:scale-95"
                  title={isViewerMode ? "บันทึกไฟล์ (Export JSON / CSV)" : "ส่งออก / นำเข้าข้อมูล (Export / Import)"}
                >
                  <Download className="w-4 h-4" />
                </button>

                {!isViewerMode && (
                  <button
                    onClick={onResetDefault}
                    className="p-2 text-slate-400 hover:text-rose-400 bg-[#0c1630] hover:bg-[#122247] border border-blue-900/40 rounded-xl transition active:scale-95"
                    title="รีเซ็ตกลับเป็นข้อมูลตัวอย่าง (Reset Sample Data)"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
