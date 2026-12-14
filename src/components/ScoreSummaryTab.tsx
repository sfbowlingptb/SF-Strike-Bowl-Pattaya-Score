/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  CalculatedPlayer, 
  CalculatedTeam, 
  Gender,
  NineAwardsResult,
  BoobyDisplayMode
} from '../types/bowling';
import { 
  Search, 
  Printer, 
  Download, 
  Trophy, 
  Crown, 
  Flame, 
  Users, 
  Filter, 
  ArrowUpDown,
  Gift,
  Shield,
  Medal,
  Sparkles,
  FileText,
  Layers,
  FileSpreadsheet,
  ChevronDown,
  Loader2
} from 'lucide-react';
import { 
  downloadCSV, 
  downloadSummaryReportPDF, 
  triggerBrowserPrint, 
  PrintOrientation, 
  PrintFontSize 
} from '../utils/downloadHelper';

interface ScoreSummaryTabProps {
  calculatedPlayers: CalculatedPlayer[];
  calculatedTeams: CalculatedTeam[];
  gameCount: number;
  tournamentName: string;
  awardWinners: NineAwardsResult;
  boobyDisplayMode?: BoobyDisplayMode;
  onOpenTeamScorePrint?: (teamId?: string | 'all') => void;
}

export const ScoreSummaryTab: React.FC<ScoreSummaryTabProps> = ({
  calculatedPlayers,
  calculatedTeams,
  gameCount,
  tournamentName,
  awardWinners,
  boobyDisplayMode = 'both',
  onOpenTeamScorePrint
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | Gender>('all');
  const [selectedTeamFilter, setSelectedTeamFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'total-desc' | 'total-asc' | 'max-desc' | 'avg-desc' | 'strikes-desc' | 'name'>('total-desc');
  const [orientation, setOrientation] = useState<PrintOrientation>('landscape');
  const [fontSize, setFontSize] = useState<PrintFontSize>('md');

  // Toggle show/hide Round and Lane (Default: false as requested)
  const [showRoundLane, setShowRoundLane] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sf_bowling_summary_show_round_lane') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleRoundLane = () => {
    setShowRoundLane(prev => {
      const next = !prev;
      try {
        localStorage.setItem('sf_bowling_summary_show_round_lane', String(next));
      } catch {}
      return next;
    });
  };

  // Overall tournament stats
  const totalPlayersCount = calculatedPlayers.length;
  const grandTotalScore = useMemo(() => {
    return calculatedPlayers.reduce((sum, p) => sum + p.totalScore, 0);
  }, [calculatedPlayers]);

  const grandTotalStrikes = useMemo(() => {
    return calculatedPlayers.reduce((sum, p) => sum + (p.strikes || 0), 0);
  }, [calculatedPlayers]);

  // Total tournament games: จำนวนเกมทั้งหมดของทั้งทัวร์นาเมนต์ (ผู้เข้าแข่งขันทั้งหมด × จำนวนเกม)
  const totalTournamentGames = useMemo(() => {
    return totalPlayersCount * (gameCount || 1);
  }, [totalPlayersCount, gameCount]);

  const overallAvg = useMemo(() => {
    if (totalTournamentGames === 0) return 0;
    const avg = grandTotalScore / totalTournamentGames;
    return Number(avg.toFixed(1));
  }, [grandTotalScore, totalTournamentGames]);

  const maxSeriesPlayer = useMemo(() => {
    if (calculatedPlayers.length === 0) return null;
    return [...calculatedPlayers].sort((a, b) => b.totalScore - a.totalScore)[0];
  }, [calculatedPlayers]);

  const maxGamePlayer = useMemo(() => {
    if (calculatedPlayers.length === 0) return null;
    return [...calculatedPlayers].sort((a, b) => b.maxGameScore - a.maxGameScore)[0];
  }, [calculatedPlayers]);

  // Helper to determine badges for individual player (No number prefixes!)
  const getPlayerAwardBadges = (player: CalculatedPlayer) => {
    const badges: { text: string; color: string; icon: string }[] = [];

    const seriesMalePlace = awardWinners.seriesMale.places.find(p => p.item.id === player.id);
    if (seriesMalePlace) {
      badges.push({ text: `เกมรวมชายสูงสุด (${seriesMalePlace.placeLabel}) 🏆`, color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30', icon: '🏆' });
    }

    const seriesFemalePlace = awardWinners.seriesFemale.places.find(p => p.item.id === player.id);
    if (seriesFemalePlace) {
      badges.push({ text: `เกมรวมหญิงสูงสุด (${seriesFemalePlace.placeLabel}) 🏆`, color: 'bg-pink-500/20 text-pink-300 border-pink-500/30', icon: '🏆' });
    }

    const gameMalePlace = awardWinners.gameMale.places.find(p => p.item.id === player.id);
    if (gameMalePlace) {
      badges.push({ text: `เกมเดี่ยวชายสูงสุด (${gameMalePlace.placeLabel}) ⚡`, color: 'bg-amber-500/20 text-amber-300 border-amber-500/30', icon: '⚡' });
    }

    const gameFemalePlace = awardWinners.gameFemale.places.find(p => p.item.id === player.id);
    if (gameFemalePlace) {
      badges.push({ text: `เกมเดี่ยวหญิงสูงสุด (${gameFemalePlace.placeLabel}) ⚡`, color: 'bg-rose-500/20 text-rose-300 border-rose-500/30', icon: '⚡' });
    }

    const boobyPlayerPlace =
      boobyDisplayMode !== 'team'
        ? awardWinners.booby.playerPlaces.find(p => p.item.id === player.id)
        : undefined;
    if (boobyPlayerPlace) {
      const boobyText =
        awardWinners.booby.playerPlaces.length > 1
          ? `รางวัลบู้บี้บุคคล อันดับ ${boobyPlayerPlace.place} 🎁`
          : 'รางวัลบู้บี้บุคคล (รองสุดท้าย) 🎁';
      badges.push({ text: boobyText, color: 'bg-purple-500/20 text-purple-300 border-purple-500/30', icon: '🎁' });
    }

    const topStrikePlace = awardWinners.topStrike?.places.find(p => p.item.id === player.id);
    if (topStrikePlace) {
      badges.push({ text: `รางวัล Top Strike (${topStrikePlace.placeLabel}) 🔥`, color: 'bg-amber-500/20 text-amber-300 border-amber-500/40', icon: '🔥' });
    }

    return badges;
  };

  // Filtered and sorted players
  const processedPlayers = useMemo(() => {
    return calculatedPlayers
      .filter(p => {
        if (genderFilter !== 'all' && p.gender !== genderFilter) return false;
        if (selectedTeamFilter !== 'all' && p.teamId !== selectedTeamFilter) return false;
        if (searchQuery.trim() !== '') {
          const q = searchQuery.toLowerCase();
          return p.name.toLowerCase().includes(q) || p.teamName.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'total-desc') return b.totalScore - a.totalScore || b.maxGameScore - a.maxGameScore;
        if (sortBy === 'total-asc') return a.totalScore - b.totalScore || a.maxGameScore - b.maxGameScore;
        if (sortBy === 'max-desc') return b.maxGameScore - a.maxGameScore || b.totalScore - a.totalScore;
        if (sortBy === 'avg-desc') return b.avgScore - a.avgScore || b.totalScore - a.totalScore;
        if (sortBy === 'strikes-desc') return (b.strikes || 0) - (a.strikes || 0) || b.totalScore - a.totalScore;
        if (sortBy === 'name') return a.name.localeCompare(b.name, 'th');
        return 0;
      });
  }, [calculatedPlayers, genderFilter, selectedTeamFilter, searchQuery, sortBy]);

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);

  const handleToggleDownloadMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!showDownloadMenu && buttonRef.current) {
      setButtonRect(buttonRef.current.getBoundingClientRect());
    }
    setShowDownloadMenu(!showDownloadMenu);
  };

  // Export CSV of this summary table
  const handleExportSummaryCSV = () => {
    const headers = [
      'อันดับ (Rank)',
      'ชื่อผู้เล่น (Name)',
      'เพศ (Gender)',
      'ทีม (Team)',
      ...Array.from({ length: gameCount }, (_, i) => `เกม ${i + 1} (Game ${i + 1})`),
      'จำนวน Strike',
      'คะแนนรวม (Total)',
      'เกมสูงสุด (High Game)',
      'ค่าเฉลี่ย (AVG)',
      'รางวัลที่ได้รับ (Awards)'
    ];

    const rows = processedPlayers.map((p, idx) => {
      const awards = getPlayerAwardBadges(p).map(b => b.text).join(' | ');
      return [
        idx + 1,
        `"${p.name.replace(/"/g, '""')}"`,
        p.gender,
        `"${p.teamName.replace(/"/g, '""')}"`,
        ...Array.from({ length: gameCount }, (_, i) => p.games[i] ?? 0),
        p.strikes || 0,
        p.totalScore,
        p.maxGameScore,
        p.avgScore,
        `"${awards.replace(/"/g, '""')}"`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadCSV(
      csvContent, 
      `${tournamentName ? tournamentName.replace(/\s+/g, '_') : 'SF_Strike_Bowl'}_All_Players_Summary_${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const handleExportPDF = async () => {
    setIsGeneratingPDF(true);
    try {
      await downloadSummaryReportPDF({
        tournamentName,
        gameCount,
        teamsCount: calculatedTeams.length,
        players: processedPlayers.map(p => ({
          name: p.name,
          teamName: p.teamName,
          gender: p.gender,
          games: Array.from({ length: gameCount }, (_, i) => p.games[i] ?? 0),
          strikes: p.strikes || 0,
          totalScore: p.totalScore,
          maxGameScore: p.maxGameScore,
          avgScore: p.avgScore,
          awards: getPlayerAwardBadges(p).map(b => b.text).join(' | ')
        })),
        orientation,
        fontSize
      });
    } catch (err) {
      console.error('Export PDF error:', err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handlePrint = () => {
    triggerBrowserPrint({ orientation, fontSize });
  };

  return (
    <div className="space-y-6">
      
      {/* Printable Title Block: Shown only when printed */}
      <div className="hidden print:block mb-4 border-b-2 border-black pb-2 text-black">
        <div className="text-xs font-black uppercase tracking-widest text-indigo-900">
          SF STRIKE BOWL PATTAYA
        </div>
        <h1 className="text-xl font-black text-black">
          {tournamentName || 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'}
        </h1>
        <div className="text-xs font-bold text-slate-800">
          รายงานสรุปคะแนนผู้เข้าแข่งขันทุกคน (All Players Tournament Score Summary)
        </div>
        <div className="text-[10px] text-slate-600 mt-1">
          พิมพ์เมื่อ: {new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })} • ผู้เข้าแข่งขันทั้งหมด {processedPlayers.length} คน • จำนวนเกมทั้งหมด {processedPlayers.length * (gameCount || 1)} เกม (คนละ {gameCount} เกม) • จำนวนทีมทั้งหมด {calculatedTeams.length} ทีม
        </div>
      </div>

      {/* Top Banner & Quick Highlights */}
      <div className="sf-faceted-card bg-gradient-to-r from-[#091432] via-[#0d1c44] to-[#091432] border border-blue-900/40 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden backdrop-blur-md no-print">
        <div className="absolute right-0 top-0 w-80 h-full bg-gradient-to-l from-cyan-500/10 to-transparent pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/15 px-2.5 py-0.5 rounded-full border border-cyan-500/30">
                Tournament All Players Score Summary
              </span>
              <span className="text-xs text-slate-400">• สรุปคะแนนทุกคน</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {tournamentName}
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              รายงานผลคะแนนของผู้เข้าแข่งขันทุกคน ทุกเกม พร้อมอันดับและรางวัลเกียรติยศ สามารถค้นหา กรอง และดาวน์โหลดเป็น PDF หรือ CSV ได้ทันที
            </p>
          </div>

          {/* Action Buttons: Print, Print Team Sheets & Download (PDF/CSV) */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenTeamScorePrint && (
              <button
                onClick={() => onOpenTeamScorePrint(selectedTeamFilter !== 'all' ? selectedTeamFilter : 'all')}
                className="p-2.5 bg-blue-600/20 hover:bg-blue-600/35 text-cyan-300 hover:text-white border border-cyan-500/40 rounded-xl transition shadow-md active:scale-95 flex items-center justify-center"
                title="พิมพ์ใบคะแนนประจำทีม (Print Team Score Sheet)"
                aria-label="พิมพ์ใบคะแนน"
              >
                <FileText className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#070e24] hover:bg-blue-900/40 text-cyan-300 hover:text-white border border-blue-900/60 text-xs font-bold rounded-xl transition shadow-md active:scale-95"
              title="พิมพ์ตารางรวมทางเครื่องพิมพ์"
            >
              <Printer className="w-4 h-4 text-cyan-400" />
              <span>พิมพ์ตารางรวม</span>
            </button>

            {/* Download Dropdown with PDF and CSV Options */}
            <div className="relative inline-block text-left">
              <button
                ref={buttonRef}
                type="button"
                disabled={isGeneratingPDF}
                onClick={handleToggleDownloadMenu}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-blue-900/40 active:scale-95 disabled:opacity-60"
              >
                {isGeneratingPDF ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                    <span>กำลังสร้าง PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>ดาวน์โหลด / ส่งออก</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                  </>
                )}
              </button>

              {showDownloadMenu && buttonRect && typeof document !== 'undefined' && createPortal(
                <>
                  <div 
                    className="fixed inset-0 z-[998]" 
                    onClick={() => setShowDownloadMenu(false)}
                  />
                  <div 
                    style={{
                      position: 'fixed',
                      top: `${buttonRect.bottom + 6}px`,
                      right: `${window.innerWidth - buttonRect.right}px`,
                      width: '320px',
                      zIndex: 99999
                    }}
                    className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-3 animate-fadeIn space-y-2.5"
                  >
                    <div className="px-1 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-400 border-b border-slate-800 flex items-center justify-between">
                      <span>ตั้งค่าการพิมพ์และส่งออก PDF</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300">Summary</span>
                    </div>

                    {/* Orientation Selector */}
                    <div className="px-1 py-1 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">แนวกระดาษ (Orientation):</span>
                      <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setOrientation('landscape'); }}
                          className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1 ${
                            orientation === 'landscape' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>แนวนอน</span>
                          <span className={`text-[9px] px-1 rounded ${orientation === 'landscape' ? 'bg-indigo-950/60 text-indigo-200 font-bold' : 'bg-slate-800 text-slate-400'}`}>หลัก</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setOrientation('portrait'); }}
                          className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1 ${
                            orientation === 'portrait' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>แนวตั้ง</span>
                        </button>
                      </div>
                    </div>

                    {/* Font Size Selector */}
                    <div className="px-1 py-1 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">ขนาดตัวอักษร (Font Size):</span>
                      <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-center text-xs">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize(50); }}
                          className={`py-1.5 rounded-lg font-bold transition ${fontSize === 50 || fontSize === 'sm' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                        >
                          เล็ก (50%)
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize(100); }}
                          className={`py-1.5 rounded-lg font-bold transition ${fontSize === 100 || fontSize === 'md' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                        >
                          ปกติ
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize(200); }}
                          className={`py-1.5 rounded-lg font-bold transition ${fontSize === 200 || fontSize === 'lg' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                        >
                          ใหญ่ (200%)
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-1.5 space-y-1">
                      {/* Option 1: PDF */}
                      <button
                        type="button"
                        disabled={isGeneratingPDF}
                        onClick={() => {
                          setShowDownloadMenu(false);
                          handleExportPDF();
                        }}
                        className="w-full text-left p-2 hover:bg-slate-800/80 rounded-xl flex items-center gap-3 transition group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                          <FileText className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>ดาวน์โหลดเป็นไฟล์ PDF</span>
                            <span className="text-[10px] px-1 rounded bg-rose-500/20 text-rose-300 font-black">.pdf</span>
                          </div>
                          <div className="text-[10px] text-slate-400">A4 {orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'}</div>
                        </div>
                      </button>

                      {/* Option 2: CSV */}
                      <button
                        type="button"
                        onClick={() => {
                          setShowDownloadMenu(false);
                          handleExportSummaryCSV();
                        }}
                        className="w-full text-left p-2 hover:bg-slate-800/80 rounded-xl flex items-center gap-3 transition group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>ดาวน์โหลดเป็นไฟล์ CSV</span>
                            <span className="text-[10px] px-1 rounded bg-emerald-500/20 text-emerald-300 font-black">.csv</span>
                          </div>
                          <div className="text-[10px] text-slate-400">สำหรับ Excel / Google Sheets</div>
                        </div>
                      </button>

                      {/* Option 3: Print */}
                      <button
                        type="button"
                        onClick={() => {
                          setShowDownloadMenu(false);
                          handlePrint();
                        }}
                        className="w-full text-left p-2 hover:bg-slate-800/80 rounded-xl flex items-center gap-3 transition group pt-1 border-t border-slate-800"
                      >
                        <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                          <Printer className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>สั่งพิมพ์รายงาน (Print)</span>
                          </div>
                          <div className="text-[10px] text-slate-400">A4 {orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'}</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </>,
                document.body
              )}
            </div>
          </div>
        </div>

        {/* 6 Stat Cards: ผู้เข้าแข่งขันทั้งหมด -> จำนวนเกมทั้งหมด -> จำนวนทีมทั้งหมด -> คะแนนรวมทัวร์นาเมนต์ -> คะแนนเฉลี่ยรวม -> โยนสไตรค์รวม */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5 pt-5 border-t border-blue-900/40">
          <div className="p-3 bg-[#070e24]/80 rounded-2xl border border-blue-900/50">
            <span className="text-[11px] text-slate-400 block font-medium">ผู้เข้าแข่งขันทั้งหมด</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-white">{totalPlayersCount}</span>
              <span className="text-xs text-slate-400">คน</span>
            </div>
          </div>

          <div className="p-3 bg-[#070e24]/80 rounded-2xl border border-blue-900/50">
            <span className="text-[11px] text-slate-400 block font-medium">จำนวนเกมทั้งหมด</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-cyan-300">{totalTournamentGames}</span>
              <span className="text-xs text-slate-400">เกม (คนละ {gameCount} เกม)</span>
            </div>
          </div>

          <div className="p-3 bg-[#070e24]/80 rounded-2xl border border-blue-900/50">
            <span className="text-[11px] text-slate-400 block font-medium">จำนวนทีมทั้งหมด</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-emerald-400">{calculatedTeams.length}</span>
              <span className="text-xs text-slate-400">ทีม</span>
            </div>
          </div>

          <div className="p-3 bg-[#070e24]/80 rounded-2xl border border-blue-900/50">
            <span className="text-[11px] text-slate-400 block font-medium">คะแนนรวมทัวร์นาเมนต์</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-cyan-200">{grandTotalScore.toLocaleString()}</span>
              <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>

          <div className="p-3 bg-[#070e24]/80 rounded-2xl border border-blue-900/50">
            <span className="text-[11px] text-slate-400 block font-medium">คะแนนเฉลี่ยรวม (AVG)</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-amber-400">{overallAvg}</span>
              <span className="text-xs text-slate-400">ต่อเกม</span>
            </div>
          </div>

          <div className="p-3 bg-[#070e24]/80 rounded-2xl border border-blue-900/50">
            <span className="text-[11px] text-slate-400 block font-medium">โยนสไตรค์รวม (Strikes)</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-amber-300">{grandTotalStrikes}</span>
              <span className="text-xs text-slate-400">ครั้ง</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0b1633]/90 border border-blue-900/40 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="ค้นหาชื่อผู้เล่น หรือ สังกัดทีม..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#070e24] border border-blue-900/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/40"
          />
        </div>

        {/* Filters and Sorting */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Gender Filter */}
          <div className="flex items-center bg-[#070e24] p-1 rounded-xl border border-blue-900/60 text-xs">
            <button
              onClick={() => setGenderFilter('all')}
              className={`px-3 py-1 rounded-lg font-bold transition ${
                genderFilter === 'all' ? 'bg-gradient-to-r from-blue-700 to-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              ทุกเพศ
            </button>
            <button
              onClick={() => setGenderFilter('ชาย')}
              className={`px-3 py-1 rounded-lg font-bold transition ${
                genderFilter === 'ชาย' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              ชาย ♂
            </button>
            <button
              onClick={() => setGenderFilter('หญิง')}
              className={`px-3 py-1 rounded-lg font-bold transition ${
                genderFilter === 'หญิง' ? 'bg-pink-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              หญิง ♀
            </button>
          </div>

          {/* Team Filter */}
          <select
            value={selectedTeamFilter}
            onChange={(e) => setSelectedTeamFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-indigo-500"
          >
            <option value="all">ทุกทีม ({calculatedTeams.length} ทีม)</option>
            {calculatedTeams.map(t => {
              const prefix = (t.round !== undefined && t.round > 0 || t.lane !== undefined && t.lane > 0)
                ? `[${t.round ? `รอบ ${t.round}` : ''}${t.round && t.lane ? ' ' : ''}${t.lane ? `เลน ${t.lane}` : ''}] `
                : '';
              return (
                <option key={t.id} value={t.id}>
                  {prefix}{t.name}
                </option>
              );
            })}
          </select>

          {/* Sort By */}
          <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent border-none text-slate-200 text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="total-desc">เรียง: คะแนนรวม (มาก → น้อย)</option>
              <option value="total-asc">เรียง: คะแนนรวม (น้อย → มาก)</option>
              <option value="max-desc">เรียง: เกมสูงสุด (High Game)</option>
              <option value="avg-desc">เรียง: AVG เฉลี่ย</option>
              <option value="strikes-desc">เรียง: จำนวน Strike</option>
              <option value="name">เรียง: ชื่อ ก-ฮ</option>
            </select>
          </div>

          {/* Show / Hide Round & Lane Toggle */}
          <button
            type="button"
            onClick={handleToggleRoundLane}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition active:scale-95 ${
              showRoundLane
                ? 'bg-indigo-600/25 text-indigo-300 border-indigo-500/50 shadow-sm'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
            }`}
            title="เปิด/ปิดการแสดงข้อมูลรอบและเลนในตารางสรุปคะแนน (ค่าเริ่มต้น: ปิด)"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>รอบ/เลน: <strong className={showRoundLane ? 'text-indigo-300' : 'text-slate-500'}>{showRoundLane ? 'เปิด' : 'ปิด'}</strong></span>
          </button>
        </div>

      </div>

      {/* Table Quick Info Bar */}
      <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 px-2 no-print gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span>ผู้เข้าแข่งขันทั้งหมด: <strong className="text-white font-bold">{processedPlayers.length}</strong> คน</span>
          <span>•</span>
          <span>จำนวนเกมทั้งหมด: <strong className="text-cyan-400 font-bold">{processedPlayers.length * (gameCount || 1)}</strong> เกม (คนละ {gameCount} เกม)</span>
          <span>•</span>
          <span>จำนวนทีมทั้งหมด: <strong className="text-emerald-400 font-bold">{calculatedTeams.length}</strong> ทีม</span>
        </div>
        {searchQuery.trim() !== '' && (
          <span className="text-indigo-400 font-semibold text-[11px]">
            พบ {processedPlayers.length} คน จากคำค้นหา "{searchQuery}"
          </span>
        )}
      </div>

      {/* Main Players Score Table */}
      <div className="sf-faceted-card bg-[#0b1633]/90 border border-blue-900/40 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md print-summary-table-container">
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-blue-900/60 bg-[#070e24]/80 text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                <th className="py-3.5 px-3 text-center w-14">อันดับ</th>
                <th className="py-3.5 px-4 min-w-[180px]">ชื่อผู้เล่น</th>
                <th className="py-3.5 px-4 min-w-[150px]">สังกัดทีม</th>
                <th className="py-3.5 px-3 text-center w-20">เพศ</th>
                {Array.from({ length: gameCount }).map((_, i) => (
                  <th key={i} className="py-3.5 px-3 text-center font-black text-slate-300 w-16">
                    G{i + 1}
                  </th>
                ))}
                <th className="py-3.5 px-2 text-center font-black text-amber-400 w-16">⚡ Strike</th>
                <th className="py-3.5 px-3 text-center font-black text-amber-400 w-20">รวม</th>
                <th className="py-3.5 px-3 text-center font-black text-cyan-400 w-16">MAX</th>
                <th className="py-3.5 px-3 text-center font-black text-cyan-300 w-16">AVG</th>
                <th className="py-3.5 px-4 min-w-[200px]">รางวัลเกียรติยศ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300">
              {processedPlayers.length === 0 ? (
                <tr>
                  <td colSpan={9 + gameCount} className="py-12 text-center text-slate-500">
                    ไม่พบข้อมูลผู้เล่นที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                processedPlayers.map((player, idx) => {
                  const badges = getPlayerAwardBadges(player);
                  const isTop3 = idx < 3;
                  return (
                    <tr 
                       key={player.id}
                      className={`hover:bg-slate-800/40 transition ${
                        isTop3 ? 'bg-amber-500/[0.03]' : ''
                      }`}
                    >
                      {/* Rank */}
                      <td className="py-3 px-3 text-center font-bold">
                        {idx === 0 ? (
                          <div className="w-7 h-7 mx-auto rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center text-xs shadow-md shadow-amber-500/30">
                            1
                          </div>
                        ) : idx === 1 ? (
                          <div className="w-7 h-7 mx-auto rounded-full bg-slate-300 text-slate-950 font-black flex items-center justify-center text-xs shadow-md shadow-slate-300/30">
                            2
                          </div>
                        ) : idx === 2 ? (
                          <div className="w-7 h-7 mx-auto rounded-full bg-amber-700 text-white font-black flex items-center justify-center text-xs shadow-md shadow-amber-700/30">
                            3
                          </div>
                        ) : (
                          <span className="text-slate-400 font-semibold">{idx + 1}</span>
                        )}
                      </td>

                      {/* Name */}
                      <td className="py-3 px-4 font-bold text-white text-sm">
                        <div className="flex items-center gap-1.5">
                          <span>{player.name}</span>
                          {idx === 0 && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
                        </div>
                      </td>

                      {/* Team */}
                      <td className="py-3 px-4 font-semibold text-slate-300">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {showRoundLane && player.teamRound !== undefined && player.teamRound > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                              รอบ {player.teamRound}
                            </span>
                          )}
                          {showRoundLane && player.teamLane !== undefined && player.teamLane > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                              เลน {player.teamLane}
                            </span>
                          )}
                          <span>{player.teamName}</span>
                        </div>
                      </td>

                      {/* Gender */}
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          player.gender === 'ชาย'
                            ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                            : player.gender === 'หญิง'
                            ? 'bg-pink-500/10 text-pink-300 border-pink-500/30'
                            : 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                        }`}>
                          {player.gender}
                        </span>
                      </td>

                      {/* Individual Games */}
                      {Array.from({ length: gameCount }).map((_, gIdx) => {
                        const score = player.games[gIdx] ?? 0;
                        const isMaxGame = score === player.maxGameScore && score > 0;
                        
                        let highlightClass = 'text-slate-300 font-semibold';
                        if (isMaxGame) {
                          highlightClass = 'bg-cyan-500/25 text-cyan-200 font-black px-2 py-0.5 rounded-lg border border-cyan-400/50 shadow-sm shadow-cyan-500/20';
                        } else if (score >= 200) {
                          highlightClass = 'text-amber-400 font-bold';
                        }

                        return (
                          <td key={gIdx} className="py-3 px-3 text-center">
                            <span className={`inline-block text-xs transition ${highlightClass}`}>
                              {score > 0 ? score : '-'}
                            </span>
                          </td>
                        );
                      })}

                      {/* Strike */}
                      <td className="py-3 px-2 text-center font-black text-amber-400">
                        {player.strikes > 0 ? player.strikes : '-'}
                      </td>

                      {/* Total Score */}
                      <td className="py-3 px-3 text-center font-black text-sm text-cyan-300 bg-cyan-950/40">
                        {player.totalScore.toLocaleString()}
                      </td>

                      {/* High Game */}
                      <td className="py-3 px-3 text-center font-bold text-cyan-400">
                        {player.maxGameScore}
                      </td>

                      {/* AVG */}
                      <td className="py-3 px-3 text-center font-semibold text-slate-300">
                        {player.avgScore}
                      </td>

                      {/* Awards badges */}
                      <td className="py-3 px-4">
                        {badges.length === 0 ? (
                          <span className="text-slate-600 text-[11px]">-</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {badges.map((b, bIdx) => (
                              <span
                                key={bIdx}
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${b.color}`}
                              >
                                <span>{b.text}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
