/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  AwardRule, 
  CalculatedPlayer, 
  CalculatedTeam, 
  NineAwardsResult,
  AwardTeamCategory,
  AwardPlayerCategory,
  AwardPlacesConfig,
  BoobyDisplayMode
} from '../types/bowling';
import { 
  Trophy, 
  Crown, 
  Flame, 
  Shield, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  HelpCircle,
  Users,
  User,
  ArrowUpDown,
  Gift,
  Sliders,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Layers,
  Download,
  FileText,
  FileSpreadsheet,
  Printer,
  Loader2
} from 'lucide-react';
import { 
  downloadCSV, 
  downloadLeaderboardReportPDF, 
  triggerBrowserPrint, 
  PrintOrientation, 
  PrintFontSize 
} from '../utils/downloadHelper';

export interface VisibleAwardsSelection {
  [key: string]: boolean;
  teamOverall: boolean;
  teamMale: boolean;
  teamFemale: boolean;
  seriesMale: boolean;
  seriesFemale: boolean;
  gameMale: boolean;
  gameFemale: boolean;
  familyTeam: boolean;
  topStrike: boolean;
  booby: boolean;
}

export const DEFAULT_VISIBLE_AWARDS: VisibleAwardsSelection = {
  teamOverall: true,
  teamMale: true,
  teamFemale: true,
  seriesMale: true,
  seriesFemale: true,
  gameMale: true,
  gameFemale: true,
  familyTeam: true,
  topStrike: true,
  booby: true,
};

interface LeaderboardTabProps {
  calculatedPlayers: CalculatedPlayer[];
  calculatedTeams: CalculatedTeam[];
  awardRule: AwardRule;
  onUpdateAwardRule: (rule: AwardRule) => void;
  awardWinners: NineAwardsResult;
  gameCount: number;
  placesConfig: AwardPlacesConfig;
  onUpdatePlaceConfig: (key: keyof AwardPlacesConfig, count: number) => void;
  onResetPlacesConfig: (count?: number) => void;
  boobyDisplayMode?: BoobyDisplayMode;
  onUpdateBoobyDisplayMode?: (mode: BoobyDisplayMode) => void;
  isViewerMode?: boolean;
  tournamentName?: string;
}

export const LeaderboardTab: React.FC<LeaderboardTabProps> = ({
  calculatedPlayers,
  calculatedTeams,
  awardRule,
  onUpdateAwardRule,
  awardWinners,
  gameCount,
  placesConfig,
  onUpdatePlaceConfig,
  onResetPlacesConfig,
  boobyDisplayMode = 'both',
  onUpdateBoobyDisplayMode,
  isViewerMode = false,
  tournamentName = 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'
}) => {
  const [indivFilter, setIndivFilter] = useState<'all' | 'ชาย' | 'หญิง' | 'ไม่ระบุ'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showRuleInfo, setShowRuleInfo] = useState(false);
  const [showPlacesConfig, setShowPlacesConfig] = useState(false);
  const [showAwardsFilter, setShowAwardsFilter] = useState(false);

  // Visible Awards Selection state (saved in localStorage)
  const [visibleAwards, setVisibleAwards] = useState<VisibleAwardsSelection>(() => {
    try {
      const saved = localStorage.getItem('sf_bowling_visible_awards_v2');
      if (saved) {
        return { ...DEFAULT_VISIBLE_AWARDS, ...JSON.parse(saved) };
      }
    } catch {
      // fallback
    }
    return DEFAULT_VISIBLE_AWARDS;
  });

  const updateVisibleAwards = (newVal: VisibleAwardsSelection) => {
    setVisibleAwards(newVal);
    try {
      localStorage.setItem('sf_bowling_visible_awards_v2', JSON.stringify(newVal));
    } catch {
      // ignore
    }
  };

  const toggleAward = (key: keyof VisibleAwardsSelection) => {
    updateVisibleAwards({
      ...visibleAwards,
      [key]: !visibleAwards[key]
    });
  };

  const selectAllAwards = (val: boolean) => {
    updateVisibleAwards({
      teamOverall: val,
      teamMale: val,
      teamFemale: val,
      seriesMale: val,
      seriesFemale: val,
      gameMale: val,
      gameFemale: val,
      familyTeam: val,
      topStrike: val,
      booby: val,
    });
  };

  const selectMainAwardsOnly = () => {
    updateVisibleAwards({
      teamOverall: true,
      teamMale: false,
      teamFemale: false,
      seriesMale: true,
      seriesFemale: true,
      gameMale: true,
      gameFemale: true,
      familyTeam: false,
      topStrike: false,
      booby: false,
    });
  };

  const selectTeamAwardsOnly = () => {
    updateVisibleAwards({
      teamOverall: true,
      teamMale: true,
      teamFemale: true,
      seriesMale: false,
      seriesFemale: false,
      gameMale: false,
      gameFemale: false,
      familyTeam: true,
      topStrike: false,
      booby: false,
    });
  };

  const selectIndividualAwardsOnly = () => {
    updateVisibleAwards({
      teamOverall: false,
      teamMale: false,
      teamFemale: false,
      seriesMale: true,
      seriesFemale: true,
      gameMale: true,
      gameFemale: true,
      familyTeam: false,
      topStrike: true,
      booby: true,
    });
  };

  const awardCategoriesConfig: {
    key: keyof VisibleAwardsSelection;
    label: string;
    subLabel: string;
    badge: string;
    badgeColor: string;
    borderActiveClass: string;
  }[] = [
    { key: 'teamOverall', label: 'ทีมรวมสูงสุด', subLabel: 'Team High Series', badge: 'รางวัลใหญ่สุด 🏆', badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30', borderActiveClass: 'border-amber-500/60 bg-amber-950/20' },
    { key: 'teamMale', label: 'ทีมชายสูงสุด', subLabel: 'Men Team High Series', badge: 'ทีมชาย ♂', badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30', borderActiveClass: 'border-cyan-500/60 bg-cyan-950/20' },
    { key: 'teamFemale', label: 'ทีมหญิงสูงสุด', subLabel: 'Women Team High Series', badge: 'ทีมหญิง ♀', badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/30', borderActiveClass: 'border-pink-500/60 bg-pink-950/20' },
    { key: 'seriesMale', label: 'เกมรวมชายสูงสุด', subLabel: 'High Series Men', badge: 'High Series ชาย ♂', badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30', borderActiveClass: 'border-cyan-500/60 bg-cyan-950/20' },
    { key: 'seriesFemale', label: 'เกมรวมหญิงสูงสุด', subLabel: 'High Series Women', badge: 'High Series หญิง ♀', badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/30', borderActiveClass: 'border-pink-500/60 bg-pink-950/20' },
    { key: 'gameMale', label: 'เกมเดี่ยวชายสูงสุด', subLabel: 'High Single Game Men', badge: 'High Game ชาย ⚡', badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30', borderActiveClass: 'border-cyan-500/60 bg-cyan-950/20' },
    { key: 'gameFemale', label: 'เกมเดี่ยวหญิงสูงสุด', subLabel: 'High Single Game Women', badge: 'High Game หญิง ⚡', badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/30', borderActiveClass: 'border-pink-500/60 bg-pink-950/20' },
    { key: 'familyTeam', label: 'ทีมครอบครัว', subLabel: 'Family Team Champion', badge: 'Family 👨‍👩‍👧‍👦', badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/30', borderActiveClass: 'border-pink-500/60 bg-pink-950/20' },
    { key: 'topStrike', label: 'รางวัล Top Strike', subLabel: 'Most Strikes in Tournament', badge: 'Top Strike 🔥', badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30', borderActiveClass: 'border-amber-500/60 bg-amber-950/20' },
    { key: 'booby', label: 'รางวัลบู้บี้ (รองสุดท้าย)', subLabel: '2nd Place from Bottom', badge: 'Booby Prize 🎁', badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30', borderActiveClass: 'border-purple-500/60 bg-purple-950/20' },
  ];

  const activeAwardCount = Object.values(visibleAwards).filter(Boolean).length;

  // Toggle show/hide Round and Lane (Default: false as requested)
  const [showRoundLane, setShowRoundLane] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sf_bowling_leaderboard_show_round_lane') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleRoundLane = () => {
    setShowRoundLane(prev => {
      const next = !prev;
      try {
        localStorage.setItem('sf_bowling_leaderboard_show_round_lane', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Filter individual players
  const filteredPlayers = calculatedPlayers
    .filter(p => {
      if (indivFilter !== 'all' && p.gender !== indivFilter) return false;
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(query) ||
          p.teamName.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .sort((a, b) => b.totalScore - a.totalScore || b.maxGameScore - a.maxGameScore);

  // Helper to check if a player won any award (without number prefix!)
  const getPlayerAwards = (playerId: string) => {
    const awards: string[] = [];
    if (awardWinners.seriesMale.places.some(pl => pl.item.id === playerId)) {
      const pl = awardWinners.seriesMale.places.find(p => p.item.id === playerId);
      awards.push(`เกมรวมชายสูงสุด (${pl?.placeLabel}) 🏆`);
    }
    if (awardWinners.seriesFemale.places.some(pl => pl.item.id === playerId)) {
      const pl = awardWinners.seriesFemale.places.find(p => p.item.id === playerId);
      awards.push(`เกมรวมหญิงสูงสุด (${pl?.placeLabel}) 🏆`);
    }
    if (awardWinners.gameMale.places.some(pl => pl.item.id === playerId)) {
      const pl = awardWinners.gameMale.places.find(p => p.item.id === playerId);
      awards.push(`เกมเดี่ยวชายสูงสุด (${pl?.placeLabel}) ⚡`);
    }
    if (awardWinners.gameFemale.places.some(pl => pl.item.id === playerId)) {
      const pl = awardWinners.gameFemale.places.find(p => p.item.id === playerId);
      awards.push(`เกมเดี่ยวหญิงสูงสุด (${pl?.placeLabel}) ⚡`);
    }
    if (visibleAwards.booby && boobyDisplayMode !== 'team') {
      const boobyPl = awardWinners.booby.playerPlaces.find(pl => pl.item.id === playerId);
      if (boobyPl) {
        awards.push(
          awardWinners.booby.playerPlaces.length > 1
            ? `รางวัลบู้บี้บุคคล อันดับ ${boobyPl.place} 🎁`
            : 'รางวัลบู้บี้บุคคล (รองสุดท้าย) 🎁'
        );
      }
    }
    if (awardWinners.topStrike?.places.some(pl => pl.item.id === playerId)) {
      const pl = awardWinners.topStrike.places.find(p => p.item.id === playerId);
      awards.push(`รางวัล Top Strike (${pl?.placeLabel}) 🔥`);
    }
    return awards;
  };

  // Helper to render multiple places in team card
  const renderTeamPlaces = (award: AwardTeamCategory, themeColor: 'amber' | 'cyan' | 'pink') => {
    if (award.places.length === 0) {
      return <div className="text-xs text-slate-500 italic p-3">ยังไม่มีข้อมูลทีมที่ผ่านเกณฑ์</div>;
    }

    return (
      <div className="space-y-2 mt-3">
        {award.places.map((place, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition ${
              idx === 0
                ? 'bg-[#070e24] border-amber-500/40 shadow-sm'
                : 'bg-[#070e24]/70 border-blue-900/40'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 tabular-nums ${
                idx === 0
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : idx === 1
                  ? 'bg-slate-300/20 text-slate-200 border border-slate-300/30'
                  : idx === 2
                  ? 'bg-amber-700/20 text-amber-400 border border-amber-700/30'
                  : 'bg-blue-950/80 text-cyan-300 border border-blue-900/50'
              }`}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-400 block truncate">
                  {place.placeLabel}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {showRoundLane && place.item.round !== undefined && place.item.round > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-500/20 text-cyan-300 border border-blue-500/40 font-mono tabular-nums shrink-0">
                      รอบ {place.item.round}
                    </span>
                  )}
                  {showRoundLane && place.item.lane !== undefined && place.item.lane > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono tabular-nums shrink-0">
                      เลน {place.item.lane}
                    </span>
                  )}
                  <span className="text-sm sm:text-base font-bold text-white truncate block">
                    {place.item.name}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  สมาชิก {place.item.playerCount} คน • AVG {place.item.avgScore}
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className={`text-xl sm:text-2xl font-black block tabular-nums ${
                themeColor === 'amber' ? 'text-amber-400' : themeColor === 'cyan' ? 'text-cyan-300' : 'text-pink-400'
              }`}>
                {place.score.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">
                {award.unitLabel}
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Helper to render multiple places in player card
  const renderPlayerPlaces = (award: AwardPlayerCategory, themeColor: 'amber' | 'cyan' | 'pink') => {
    if (award.places.length === 0) {
      return <div className="text-xs text-slate-500 italic p-3">ยังไม่มีข้อมูลผู้เล่นที่ผ่านเกณฑ์</div>;
    }

    return (
      <div className="space-y-2 mt-3">
        {award.places.map((place, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition ${
              idx === 0
                ? 'bg-[#070e24] border-amber-500/40 shadow-sm'
                : 'bg-[#070e24]/70 border-blue-900/40'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 tabular-nums ${
                idx === 0
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : idx === 1
                  ? 'bg-slate-300/20 text-slate-200 border border-slate-300/30'
                  : idx === 2
                  ? 'bg-amber-700/20 text-amber-400 border border-amber-700/30'
                  : 'bg-blue-950/80 text-cyan-300 border border-blue-900/50'
              }`}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-400 block truncate">
                  {place.placeLabel}
                </span>
                <span className="text-sm sm:text-base font-bold text-white truncate block">
                  {place.item.name}
                </span>
                <span className="text-[11px] text-slate-400 truncate block">
                  ทีม {place.item.teamName} (เพศ: {place.item.gender})
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className={`text-xl sm:text-2xl font-black block tabular-nums ${
                themeColor === 'amber' ? 'text-amber-400' : themeColor === 'cyan' ? 'text-cyan-300' : 'text-pink-400'
              }`}>
                {place.score.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">
                {award.unitLabel}
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);
  const [orientation, setOrientation] = useState<PrintOrientation>('portrait');
  const [fontSize, setFontSize] = useState<PrintFontSize>('md');

  const handleToggleDownloadMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!showDownloadMenu && buttonRef.current) {
      setButtonRect(buttonRef.current.getBoundingClientRect());
    }
    setShowDownloadMenu(!showDownloadMenu);
  };

  const handleExportLeaderboardPDF = async () => {
    setIsGeneratingPDF(true);
    try {
      await downloadLeaderboardReportPDF({
        tournamentName,
        awardRule,
        gameCount,
        awardWinners,
        orientation,
        fontSize,
        visibleAwards,
        boobyDisplayMode
      });
    } catch (err) {
      console.error('Export Leaderboard PDF error:', err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handlePrint = () => {
    triggerBrowserPrint({ orientation, fontSize });
  };

  const handleExportLeaderboardCSV = () => {
    const headers = ['ประเภทรางวัล (Award Category)', 'อันดับ (Place)', 'ชื่อผู้ได้รับรางวัล (Winner Name)', 'ทีม (Team)', 'เพศ (Gender)', 'คะแนน (Score)', 'หน่วย (Unit)'];
    const rows: string[][] = [headers];

    const addPlaces = (catName: string, places: { placeLabel: string; item: any; score: number }[], unit: string, isTeam: boolean) => {
      places.forEach(p => {
        rows.push([
          `"${catName}"`,
          p.placeLabel,
          `"${(isTeam ? p.item.name : p.item.name).replace(/"/g, '""')}"`,
          `"${(isTeam ? p.item.name : p.item.teamName).replace(/"/g, '""')}"`,
          isTeam ? (p.item.genderCategory || 'ทั่วไป') : p.item.gender,
          p.score.toString(),
          unit
        ]);
      });
    };

    if (visibleAwards.teamOverall && awardWinners.teamOverall?.places) {
      addPlaces('ทีมคะแนนรวมสูงสุด (Team Series)', awardWinners.teamOverall.places, 'แต้มรวม', true);
    }
    if (visibleAwards.teamMale && awardWinners.teamMale?.places) {
      addPlaces('ทีมชายคะแนนรวมสูงสุด (Men Team Series)', awardWinners.teamMale.places, 'แต้มรวม', true);
    }
    if (visibleAwards.teamFemale && awardWinners.teamFemale?.places) {
      addPlaces('ทีมหญิงคะแนนรวมสูงสุด (Women Team Series)', awardWinners.teamFemale.places, 'แต้มรวม', true);
    }
    if (visibleAwards.seriesMale && awardWinners.seriesMale?.places) {
      addPlaces('บุคคลเกมรวมชายสูงสุด (Men Series)', awardWinners.seriesMale.places, 'แต้มรวม', false);
    }
    if (visibleAwards.seriesFemale && awardWinners.seriesFemale?.places) {
      addPlaces('บุคคลเกมรวมหญิงสูงสุด (Women Series)', awardWinners.seriesFemale.places, 'แต้มรวม', false);
    }
    if (visibleAwards.gameMale && awardWinners.gameMale?.places) {
      addPlaces('บุคคลเกมเดี่ยวชายสูงสุด (Men High Game)', awardWinners.gameMale.places, 'แต้มเดี่ยว', false);
    }
    if (visibleAwards.gameFemale && awardWinners.gameFemale?.places) {
      addPlaces('บุคคลเกมเดี่ยวหญิงสูงสุด (Women High Game)', awardWinners.gameFemale.places, 'แต้มเดี่ยว', false);
    }
    if (visibleAwards.familyTeam && awardWinners.familyTeam?.places) {
      addPlaces('ทีมครอบครัวคะแนนรวมสูงสุด (Family Team)', awardWinners.familyTeam.places, 'แต้มรวม', true);
    }
    if (visibleAwards.booby) {
      if ((boobyDisplayMode === 'both' || boobyDisplayMode === 'team') && awardWinners.booby?.teamPlaces) {
        addPlaces('รางวัลบู้บี้ทีม (Booby Team)', awardWinners.booby.teamPlaces, 'แต้มรวม', true);
      }
      if ((boobyDisplayMode === 'both' || boobyDisplayMode === 'player') && awardWinners.booby?.playerPlaces) {
        addPlaces('รางวัลบู้บี้บุคคล (Booby Individual)', awardWinners.booby.playerPlaces, 'แต้มรวม', false);
      }
    }
    if (visibleAwards.topStrike && awardWinners.topStrike?.places) {
      addPlaces('รางวัลสไตรค์สูงสุด (Top Strike)', awardWinners.topStrike.places, 'ครั้ง', false);
    }

    const csvContent = rows.map(r => r.join(',')).join('\n');
    downloadCSV(
      csvContent, 
      `${tournamentName ? tournamentName.replace(/\s+/g, '_') : 'SF_Strike_Bowl'}_Awards_Leaderboard_${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  return (
    <div className="space-y-8">

      {/* Printable Title Block for Leaderboard PDF */}
      <div className="hidden print:block mb-4 border-b-2 border-black pb-2 text-black">
        <div className="text-xs font-black uppercase tracking-widest text-indigo-900">
          SF STRIKE BOWL PATTAYA
        </div>
        <h1 className="text-xl font-black text-black">
          {tournamentName || 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'}
        </h1>
        <div className="text-xs font-bold text-slate-800">
          รายงานสรุปอันดับและผลรางวัลชนะเลิศ (Tournament Awards & Standings Report)
        </div>
        <div className="text-[10px] text-slate-600 mt-1">
          พิมพ์เมื่อ: {new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })} • กติกาการรับรางวัล: {awardRule === 'strict-one' ? 'รับได้คนละ 1 รางวัลสูงสุด' : 'รับได้หลายรางวัล'} • แข่งขันคนละ {gameCount} เกม
        </div>
      </div>
      
      {/* 1. Award Places & Distribution Configuration Box */}
      <div className="sf-faceted-card bg-[#0b1633]/90 border border-blue-900/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
        
        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Crown className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base sm:text-lg">
                กติกาและจำนวนอันดับรางวัล (Award Rules & Places)
              </h2>
              <p className="text-xs text-slate-400">
                กำหนดจำนวนอันดับที่ต้องการมอบในแต่ละรางวัล (1–10 อันดับ) และเงื่อนไขการรับรางวัลสูงสุด
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            {/* Show / Hide Round & Lane Toggle Button */}
            <button
              type="button"
              onClick={handleToggleRoundLane}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 ${
                showRoundLane
                  ? 'bg-blue-600/25 text-cyan-300 border-cyan-500/50 shadow-sm'
                  : 'bg-[#070e24] text-slate-400 border-blue-900/50 hover:text-white hover:border-cyan-500/40'
              }`}
              title="เปิด/ปิดการแสดงข้อมูลรอบและเลนในผลการแข่งขัน (ค่าเริ่มต้น: ปิด)"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>รอบ/เลน: <strong className={showRoundLane ? 'text-cyan-300' : 'text-slate-500'}>{showRoundLane ? 'เปิด' : 'ปิด'}</strong></span>
            </button>

            <button
              onClick={() => setShowPlacesConfig(!showPlacesConfig)}
              className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{showPlacesConfig ? 'ซ่อนการตั้งค่าอันดับ' : 'กำหนดจำนวนอันดับรางวัล (1-10)'}</span>
              {showPlacesConfig ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {/* Award Category Filter Button */}
            <button
              type="button"
              onClick={() => setShowAwardsFilter(!showAwardsFilter)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 ${
                showAwardsFilter
                  ? 'bg-amber-500/25 text-amber-300 border-amber-500/50 shadow-sm'
                  : 'bg-[#070e24] text-slate-400 border-blue-900/50 hover:text-white hover:border-cyan-500/40'
              }`}
              title="เลือกหมวดรางวัลที่ต้องการแสดงผลในหน้าจัดอันดับและรายงาน"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>หมวดรางวัล (<strong className={activeAwardCount === 0 ? 'text-rose-400' : 'text-amber-300'}>{activeAwardCount}/{awardCategoriesConfig.length}</strong>)</span>
              {showAwardsFilter ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {/* Download Dropdown with PDF and CSV Options for Leaderboard */}
            <div className="relative inline-block text-left">
              <button
                ref={buttonRef}
                type="button"
                disabled={isGeneratingPDF}
                onClick={handleToggleDownloadMenu}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl transition shadow-md shadow-amber-500/20 active:scale-95 disabled:opacity-60"
              >
                {isGeneratingPDF ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-950" />
                    <span>กำลังสร้าง PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>ดาวน์โหลด / ส่งออก</span>
                    <ChevronDown className="w-3 h-3 opacity-80" />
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
                    className="bg-[#0b1633] border border-blue-800/80 rounded-2xl shadow-2xl p-3 animate-fadeIn space-y-2.5"
                  >
                    <div className="px-1 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-400 border-b border-blue-900/60 flex items-center justify-between">
                      <span>ตั้งค่าการพิมพ์และส่งออก PDF</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300">Leaderboard</span>
                    </div>

                    {/* Orientation Selector */}
                    <div className="px-1 py-1 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">แนวกระดาษ (Orientation):</span>
                      <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setOrientation('portrait'); }}
                          className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1 ${
                            orientation === 'portrait' ? 'bg-amber-600 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>แนวตั้ง</span>
                          <span className={`text-[9px] px-1 rounded ${orientation === 'portrait' ? 'bg-amber-950/40 text-amber-950' : 'bg-slate-800 text-slate-400'}`}>หลัก</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setOrientation('landscape'); }}
                          className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1 ${
                            orientation === 'landscape' ? 'bg-amber-600 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>แนวนอน</span>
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
                          className={`py-1.5 rounded-lg font-bold transition ${fontSize === 50 || fontSize === 'sm' ? 'bg-amber-600 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}`}
                        >
                          เล็ก (50%)
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize(100); }}
                          className={`py-1.5 rounded-lg font-bold transition ${fontSize === 100 || fontSize === 'md' ? 'bg-amber-600 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}`}
                        >
                          ปกติ
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize(200); }}
                          className={`py-1.5 rounded-lg font-bold transition ${fontSize === 200 || fontSize === 'lg' ? 'bg-amber-600 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-white'}`}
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
                          handleExportLeaderboardPDF();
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
                          handleExportLeaderboardCSV();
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
                            <span>สั่งพิมพ์ผลรางวัล (Print)</span>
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

            <button
              onClick={() => setShowRuleInfo(!showRuleInfo)}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 p-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showRuleInfo ? 'ซ่อนกติกา' : 'ดูกติกา'}</span>
            </button>
          </div>
        </div>

        {/* Places Configuration Panel */}
        {showPlacesConfig && (
          <div className="mb-6 p-4 rounded-2xl bg-slate-950/70 border border-indigo-500/30 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
              <div>
                <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  เลือกจำนวนอันดับที่ต้องการแจกในแต่ละรางวัล (เลือกได้ 1–10 อันดับ)
                </h4>
                <p className="text-[11px] text-slate-400">
                  ปรับจำนวนอันดับแยกตามแต่ละประเภทได้ตั้งแต่ 1 อันดับ ถึง 10 อันดับแรก
                </p>
              </div>

              {!isViewerMode && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onResetPlacesConfig(1)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                  >
                    1 อันดับเท่านั้น
                  </button>
                  <button
                    onClick={() => onResetPlacesConfig(3)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 rounded-lg transition"
                  >
                    3 อันดับแรก (Top 3)
                  </button>
                  <button
                    onClick={() => onResetPlacesConfig(5)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 rounded-lg transition"
                  >
                    5 อันดับแรก (Top 5)
                  </button>
                  <button
                    onClick={() => onResetPlacesConfig(10)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 border border-amber-500/40 rounded-lg transition"
                  >
                    10 อันดับแรก (Top 10)
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { key: 'teamOverall' as keyof AwardPlacesConfig, label: 'ทีมรวมสูงสุด', max: 10 },
                { key: 'teamMale' as keyof AwardPlacesConfig, label: 'ทีมชายสูงสุด', max: 10 },
                { key: 'teamFemale' as keyof AwardPlacesConfig, label: 'ทีมหญิงสูงสุด', max: 10 },
                { key: 'seriesMale' as keyof AwardPlacesConfig, label: 'เกมรวมชายสูงสุด', max: 10 },
                { key: 'seriesFemale' as keyof AwardPlacesConfig, label: 'เกมรวมหญิงสูงสุด', max: 10 },
                { key: 'gameMale' as keyof AwardPlacesConfig, label: 'เกมเดี่ยวชายสูงสุด', max: 10 },
                { key: 'gameFemale' as keyof AwardPlacesConfig, label: 'เกมเดี่ยวหญิงสูงสุด', max: 10 },
                { key: 'familyTeam' as keyof AwardPlacesConfig, label: 'ทีมครอบครัว', max: 10 },
                { key: 'booby' as keyof AwardPlacesConfig, label: 'รางวัลบู้บี้', max: 10 },
                { key: 'topStrike' as keyof AwardPlacesConfig, label: 'รางวัล Top Strike', max: 10 },
              ].map(item => {
                const currentVal = placesConfig[item.key] || 1;
                return (
                  <div key={item.key} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] font-semibold text-slate-300 truncate" title={item.label}>
                      {item.label}
                    </span>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] text-slate-500">จำนวน:</span>
                      <select
                        disabled={isViewerMode}
                        value={currentVal}
                        onChange={(e) => onUpdatePlaceConfig(item.key, parseInt(e.target.value, 10))}
                        className="bg-slate-950 text-amber-400 font-bold text-xs px-2 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-500 tabular-nums"
                      >
                        {Array.from({ length: item.max }).map((_, idx) => (
                          <option key={idx + 1} value={idx + 1}>
                            {idx + 1} อันดับ
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Booby Display Mode inside Config */}
            <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-bold text-purple-300">รูปแบบการแสดงผลรางวัลบู้บี้ (Booby Prize):</span>
              </div>
              <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  disabled={isViewerMode}
                  onClick={() => onUpdateBoobyDisplayMode && onUpdateBoobyDisplayMode('both')}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    boobyDisplayMode === 'both'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  แสดงทั้งคู่ (ทีม & บุคคล)
                </button>
                <button
                  type="button"
                  disabled={isViewerMode}
                  onClick={() => onUpdateBoobyDisplayMode && onUpdateBoobyDisplayMode('team')}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    boobyDisplayMode === 'team'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  เฉพาะประเภททีม
                </button>
                <button
                  type="button"
                  disabled={isViewerMode}
                  onClick={() => onUpdateBoobyDisplayMode && onUpdateBoobyDisplayMode('player')}
                  className={`px-3 py-1 rounded-lg font-bold transition ${
                    boobyDisplayMode === 'player'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  เฉพาะประเภทบุคคล
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Award Categories Selection Panel */}
        {showAwardsFilter && (
          <div className="mb-6 p-4 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
              <div>
                <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  เลือกหมวดรางวัลที่จะแสดงผล (Visible Award Categories)
                </h4>
                <p className="text-[11px] text-slate-400">
                  เปิด/ปิดหมวดรางวัลที่ต้องการให้แสดงผลในหน้าสรุปอันดับ รวมถึงการพิมพ์และส่งออกเอกสาร
                </p>
              </div>

              {!isViewerMode && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectAllAwards(true)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg transition"
                  >
                    เลือกทั้งหมด
                  </button>
                  <button
                    type="button"
                    onClick={selectMainAwardsOnly}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 rounded-lg transition"
                  >
                    เฉพาะรางวัลหลัก
                  </button>
                  <button
                    type="button"
                    onClick={selectTeamAwardsOnly}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 rounded-lg transition"
                  >
                    เฉพาะประเภททีม
                  </button>
                  <button
                    type="button"
                    onClick={selectIndividualAwardsOnly}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-pink-600/30 hover:bg-pink-600/50 text-pink-300 border border-pink-500/40 rounded-lg transition"
                  >
                    เฉพาะบุคคล
                  </button>
                  <button
                    type="button"
                    onClick={() => selectAllAwards(false)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg transition"
                  >
                    ล้างทั้งหมด
                  </button>
                </div>
              )}
            </div>

            {/* Award Category Checkbox Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {awardCategoriesConfig.map(cat => {
                const isSelected = !!visibleAwards[cat.key];
                return (
                  <label
                    key={cat.key}
                    onClick={() => !isViewerMode && toggleAward(cat.key)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none ${
                      isSelected
                        ? `${cat.borderActiveClass} border shadow-sm`
                        : 'border-slate-800/80 bg-slate-900/40 opacity-60 hover:opacity-100 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition ${
                        isSelected ? 'bg-amber-500 border-amber-400 text-slate-950 font-black' : 'border-slate-600 bg-slate-950'
                      }`}>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{cat.label}</div>
                        <div className="text-[10px] text-slate-400 truncate">{cat.subLabel}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold shrink-0 border ${cat.badgeColor}`}>
                      {cat.badge}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Rule Selector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Option A: Strict One (Official) */}
          <div
            onClick={() => !isViewerMode && onUpdateAwardRule('strict-one')}
            className={`p-4 rounded-2xl border-2 transition-all relative ${
              isViewerMode ? 'cursor-default' : 'cursor-pointer'
            } ${
              awardRule === 'strict-one'
                ? 'border-amber-500 bg-amber-950/20 shadow-lg shadow-amber-500/10'
                : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                awardRule === 'strict-one'
                  ? 'border-amber-400 bg-amber-500'
                  : 'border-slate-600'
              }`}>
                {awardRule === 'strict-one' && (
                  <div className="w-2 h-2 rounded-full bg-slate-950" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-white text-sm">
                    กติกาทางการ: รับรางวัลสูงสุดรายการเดียว (Official Tournament Rule)
                  </h4>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30 font-bold">
                    แนะนำ
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  ทีมรวมสูงสุดจะไม่ได้รับรางวัลอื่น ยกเว้น Top Strike, ทีมชาย/หญิงจะไม่ได้รับรางวัลเดี่ยว, รางวัลเดี่ยวต้องไม่ได้รางวัลทีมมาก่อน
                </p>
              </div>
            </div>
          </div>

          {/* Option B: Allow Multiple */}
          <div
            onClick={() => !isViewerMode && onUpdateAwardRule('allow-multiple')}
            className={`p-4 rounded-2xl border-2 transition-all relative ${
              isViewerMode ? 'cursor-default' : 'cursor-pointer'
            } ${
              awardRule === 'allow-multiple'
                ? 'border-indigo-500 bg-indigo-950/20 shadow-lg shadow-indigo-500/10'
                : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                awardRule === 'allow-multiple'
                  ? 'border-indigo-400 bg-indigo-600'
                  : 'border-slate-600'
              }`}>
                {awardRule === 'allow-multiple' && (
                  <div className="w-2 h-2 rounded-full bg-white" />
                )}
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">
                  ให้รับได้หลายรางวัล (Allow Multiple Awards)
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  ผู้เล่นหรือทีมที่มีคะแนนสูงสุดในแต่ละหมวดจะได้รับรางวัลตามความสามารถ โดยไม่ตัดสิทธิ์ข้ามหมวด
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Detailed Tournament Rule Explanation Box (Hidden by default) */}
        {showRuleInfo && (
          <div className="mt-4 p-4 rounded-2xl bg-slate-950/80 border border-amber-500/20 text-xs text-slate-300 space-y-2">
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-amber-400" />
              <span>ข้อกำหนดและลำดับความสำคัญของรางวัล (Tournament Rule Specification):</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-2">
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold">•</span>
                <span><strong>ทีมรวมสูงสุด:</strong> เมื่อได้รางวัลนี้แล้ว จะไม่ได้รางวัลทีมหรือเดี่ยวใดๆ อีก <em>(ยกเว้น Top Strike)</em></span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span><strong>ทีมชาย/หญิงสูงสุด:</strong> เมื่อได้แล้ว สมาชิกในทีมจะไม่ได้รางวัลบุคคลเดี่ยวใดๆ</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-indigo-400 font-bold">•</span>
                <span><strong>รางวัลเดี่ยวทั้งหมด:</strong> ผู้เล่นจะต้องไม่เคยได้รับรางวัลประเภททีมมาก่อน</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold">•</span>
                <span><strong>รางวัล Top Strike:</strong> เป็นรางวัลเดียวที่สามารถรับซ้ำกับรางวัลอื่นได้ (กรอกคะแนนในหน้าบันทึก)</span>
              </li>
            </ul>
          </div>
        )}

      </div>

      {/* 2. Awards Showcase Cards Grid (NO "1. ", "2. " prefixes!) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black text-white">
              สรุปผลรางวัลเกียรติยศประจำการแข่งขัน
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            ระบบคำนวณอัตโนมัติตามกติกาและจำนวนอันดับที่เลือก
          </span>
        </div>

        {/* 2-Column Responsive Cards Grid */}
        {activeAwardCount === 0 ? (
          <div className="p-10 rounded-3xl bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-3">
            <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
            <div className="text-white font-bold text-base">ไม่มีหมวดรางวัลที่ถูกเลือกแสดงผล</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              ขณะนี้คุณได้ปิดการแสดงผลหมวดรางวัลทั้งหมดไว้ สามารถกดปุ่มด้านล่างเพื่อเลือกแสดงรางวัลทั้งหมด หรือเปิดแผงเลือกหมวดรางวัลด้านบนเพื่อเลือกเฉพาะรางวัลที่ต้องการ
            </p>
            <button
              type="button"
              onClick={() => selectAllAwards(true)}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-md transition active:scale-95"
            >
              แสดงรางวัลทั้งหมด
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* ทีมรวมสูงสุด */}
            {visibleAwards.teamOverall && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-amber-500/50 rounded-3xl p-5 sm:p-6 shadow-xl sf-gold-glow backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-amber-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold shrink-0">
                      <Crown className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-amber-300 text-base sm:text-lg">
                        ทีมรวมสูงสุด
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.teamOverall.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-amber-300 font-bold bg-amber-950/70 border border-amber-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    รางวัลใหญ่สุด 🏆
                  </span>
                </div>
                {renderTeamPlaces(awardWinners.teamOverall, 'amber')}
              </div>
            )}

            {/* ทีมชายสูงสุด */}
            {visibleAwards.teamMale && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-cyan-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-cyan-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold shrink-0">
                      <Shield className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-cyan-300 text-base sm:text-lg">
                        ทีมชายสูงสุด
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.teamMale.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-cyan-300 font-bold bg-cyan-950/70 border border-cyan-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    ทีมชาย ♂
                  </span>
                </div>
                {renderTeamPlaces(awardWinners.teamMale, 'cyan')}
              </div>
            )}

            {/* ทีมหญิงสูงสุด */}
            {visibleAwards.teamFemale && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-pink-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-pink-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 font-bold shrink-0">
                      <Shield className="w-5 h-5 text-pink-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-pink-300 text-base sm:text-lg">
                        ทีมหญิงสูงสุด
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.teamFemale.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-pink-300 font-bold bg-pink-950/70 border border-pink-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    ทีมหญิง ♀
                  </span>
                </div>
                {renderTeamPlaces(awardWinners.teamFemale, 'pink')}
              </div>
            )}

            {/* เกมรวมชายสูงสุด (High Series Men) */}
            {visibleAwards.seriesMale && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-cyan-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-cyan-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold shrink-0">
                      <Trophy className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-cyan-300 text-base sm:text-lg">
                        เกมรวมชายสูงสุด
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.seriesMale.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-cyan-300 font-bold bg-cyan-950/70 border border-cyan-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    High Series ชาย ♂
                  </span>
                </div>
                {renderPlayerPlaces(awardWinners.seriesMale, 'cyan')}
              </div>
            )}

            {/* เกมรวมหญิงสูงสุด (High Series Women) */}
            {visibleAwards.seriesFemale && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-pink-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-pink-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 font-bold shrink-0">
                      <Trophy className="w-5 h-5 text-pink-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-pink-300 text-base sm:text-lg">
                        เกมรวมหญิงสูงสุด
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.seriesFemale.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-pink-300 font-bold bg-pink-950/70 border border-pink-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    High Series หญิง ♀
                  </span>
                </div>
                {renderPlayerPlaces(awardWinners.seriesFemale, 'pink')}
              </div>
            )}

            {/* เกมเดี่ยวชายสูงสุด (High Game Men) */}
            {visibleAwards.gameMale && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-cyan-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-cyan-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold shrink-0">
                      <Flame className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-cyan-300 text-base sm:text-lg">
                        เกมเดี่ยวชายสูงสุด
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.gameMale.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-cyan-300 font-bold bg-cyan-950/70 border border-cyan-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    High Game ชาย ⚡
                  </span>
                </div>
                {renderPlayerPlaces(awardWinners.gameMale, 'cyan')}
              </div>
            )}

            {/* เกมเดี่ยวหญิงสูงสุด (High Game Women) */}
            {visibleAwards.gameFemale && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-pink-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-pink-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 font-bold shrink-0">
                      <Flame className="w-5 h-5 text-pink-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-pink-300 text-base sm:text-lg">
                        เกมเดี่ยวหญิงสูงสุด
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.gameFemale.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-pink-300 font-bold bg-pink-950/70 border border-pink-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    High Game หญิง ⚡
                  </span>
                </div>
                {renderPlayerPlaces(awardWinners.gameFemale, 'pink')}
              </div>
            )}

            {/* ทีมครอบครัว (ถ้ามี) */}
            {visibleAwards.familyTeam && awardWinners.hasFamilyTeams && awardWinners.familyTeam && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-pink-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-pink-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 font-bold shrink-0">
                      <span className="text-lg">👨‍👩‍👧‍👦</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-pink-300 text-base sm:text-lg">
                        ทีมครอบครัว
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.familyTeam.subTitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-pink-300 font-bold bg-pink-950/70 border border-pink-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    Family Team 👨‍👩‍👧‍👦
                  </span>
                </div>
                {renderTeamPlaces(awardWinners.familyTeam, 'pink')}
              </div>
            )}

            {/* รางวัล Top Strike (แสดงผลเฉพาะเมื่อมีการกรอกคะแนน) */}
            {visibleAwards.topStrike && awardWinners.hasTopStrike && awardWinners.topStrike && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-amber-500/60 rounded-3xl p-5 sm:p-6 shadow-xl sf-gold-glow backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-amber-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold shrink-0">
                      <Flame className="w-5 h-5 text-amber-400 fill-amber-400/30" />
                    </div>
                    <div>
                      <h3 className="font-bold text-amber-300 text-base sm:text-lg">
                        รางวัล Top Strike
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.topStrike.subTitle} (รับซ้ำได้กับทุกรางวัล)
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-amber-300 font-bold bg-amber-950/70 border border-amber-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    สไตรค์มากที่สุด 🔥
                  </span>
                </div>
                {renderPlayerPlaces(awardWinners.topStrike as any, 'amber')}
              </div>
            )}

            {/* รางวัลบู้บี้ (รองสุดท้าย) - เลือกแสดง ทีม / บุคคล / ทั้งคู่ */}
            {visibleAwards.booby && (
              <div className="sf-faceted-card bg-[#0b1633]/90 border-2 border-purple-500/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-purple-500/20 pb-3 mb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 font-bold shrink-0">
                      <Gift className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-purple-300 text-base sm:text-lg">
                        รางวัลบู้บี้ (รองสุดท้าย)
                      </h3>
                      <p className="text-xs text-slate-400">
                        {awardWinners.booby.subTitle}
                      </p>
                    </div>
                  </div>

                  {/* Booby Mode Quick Selector */}
                  <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-purple-500/30 text-[11px] self-start sm:self-auto">
                    <button
                      type="button"
                      disabled={isViewerMode}
                      onClick={() => onUpdateBoobyDisplayMode && onUpdateBoobyDisplayMode('both')}
                      className={`px-2 py-0.5 rounded-lg font-bold transition ${
                        boobyDisplayMode === 'both'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ทั้งคู่
                    </button>
                    <button
                      type="button"
                      disabled={isViewerMode}
                      onClick={() => onUpdateBoobyDisplayMode && onUpdateBoobyDisplayMode('team')}
                      className={`px-2 py-0.5 rounded-lg font-bold transition ${
                        boobyDisplayMode === 'team'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ทีม
                    </button>
                    <button
                      type="button"
                      disabled={isViewerMode}
                      onClick={() => onUpdateBoobyDisplayMode && onUpdateBoobyDisplayMode('player')}
                      className={`px-2 py-0.5 rounded-lg font-bold transition ${
                        boobyDisplayMode === 'player'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      บุคคล
                    </button>
                  </div>
                </div>

                <div className={`grid grid-cols-1 ${boobyDisplayMode === 'both' ? 'md:grid-cols-2' : ''} gap-3`}>
                  {/* Team Booby */}
                  {(boobyDisplayMode === 'both' || boobyDisplayMode === 'team') && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider block">
                        บู้บี้ประเภททีม ({awardWinners.booby.teamPlaces.length} อันดับ)
                      </span>
                      {awardWinners.booby.teamPlaces.length > 0 ? (
                        awardWinners.booby.teamPlaces.map((pl, idx) => (
                          <div key={idx} className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold text-slate-400 block truncate">{pl.placeLabel}</span>
                              <div className="text-sm font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                                {showRoundLane && pl.item.round !== undefined && pl.item.round > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                                    รอบ {pl.item.round}
                                  </span>
                                )}
                                {showRoundLane && pl.item.lane !== undefined && pl.item.lane > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                                    เลน {pl.item.lane}
                                  </span>
                                )}
                                <span className="truncate">{pl.item.name}</span>
                              </div>
                              <div className="text-[11px] text-purple-400 font-medium truncate">
                                {pl.rankText}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xl font-black text-purple-400 block tabular-nums">
                                {pl.score.toLocaleString()}
                              </span>
                              <span className="text-[9px] text-slate-400 uppercase">แต้มรวมทีม</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-500 italic">
                          ยังไม่มีทีมที่ผ่านเกณฑ์ (ต้องมีอย่างน้อย 3 ทีมที่มีคะแนนและยังไม่ซ้ำรางวัล ไม่นับอันดับ 1 และอันดับสุดท้าย)
                        </div>
                      )}
                    </div>
                  )}

                  {/* Player Booby */}
                  {(boobyDisplayMode === 'both' || boobyDisplayMode === 'player') && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider block">
                        บู้บี้ประเภทบุคคล ({awardWinners.booby.playerPlaces.length} อันดับ)
                      </span>
                      {awardWinners.booby.playerPlaces.length > 0 ? (
                        awardWinners.booby.playerPlaces.map((pl, idx) => (
                          <div key={idx} className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold text-slate-400 block truncate">{pl.placeLabel}</span>
                              <div className="text-sm font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                                {showRoundLane && pl.item.teamRound !== undefined && pl.item.teamRound > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                                    รอบ {pl.item.teamRound}
                                  </span>
                                )}
                                {showRoundLane && pl.item.teamLane !== undefined && pl.item.teamLane > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                                    เลน {pl.item.teamLane}
                                  </span>
                                )}
                                <span className="truncate">{pl.item.name}</span>
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                ทีม {pl.item.teamName} (เพศ: {pl.item.gender})
                              </div>
                              <div className="text-[11px] text-purple-400 font-medium truncate">
                                {pl.rankText}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xl font-black text-purple-400 block tabular-nums">
                                {pl.score.toLocaleString()}
                              </span>
                              <span className="text-[9px] text-slate-400 uppercase">แต้มรวมบุคคล</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-500 italic">
                          ยังไม่มีผู้เล่นที่ผ่านเกณฑ์ (ต้องมีอย่างน้อย 3 คนที่มีคะแนนและยังไม่ซ้ำรางวัล ไม่นับอันดับ 1 และอันดับสุดท้าย)
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        )}
      </div>

      {/* 3. Team Standings Table */}
      <div className="sf-faceted-card bg-[#0b1633]/90 border border-blue-900/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-cyan-400" />
          <h2 className="text-base sm:text-lg font-bold text-white">
            ตารางจัดอันดับประเภททีม (Team Standings)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="bg-[#070e24]/80 text-slate-300 text-[11px] uppercase tracking-wider border-b border-blue-900/60">
                <th className="py-3 px-4 text-center font-bold">อันดับ</th>
                <th className="py-3 px-4 font-semibold">ชื่อทีม</th>
                {showRoundLane && (
                  <th className="py-3 px-3 text-center font-semibold">รอบ / เลน</th>
                )}
                <th className="py-3 px-3 text-center font-semibold">ประเภททีม</th>
                <th className="py-3 px-3 text-center font-semibold">สมาชิก</th>
                <th className="py-3 px-3 text-center font-semibold">AVG</th>
                <th className="py-3 px-4 text-right font-semibold">คะแนนรวมทีม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-900/30 text-sm">
              {calculatedTeams.map((team, idx) => (
                <tr key={team.id} className="hover:bg-blue-950/20 transition">
                  <td className="py-3.5 px-4 text-center font-bold">
                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-xl text-xs font-black tabular-nums ${
                      idx === 0
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/20'
                        : idx === 1
                        ? 'bg-slate-300/20 text-slate-300 border border-slate-400/30'
                        : idx === 2
                        ? 'bg-amber-700/20 text-amber-400 border border-amber-700/30'
                        : 'text-slate-400'
                    }`}>
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-white">
                    <div className="flex items-center gap-2 flex-wrap">
                      {showRoundLane && team.round !== undefined && team.round > 0 && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-blue-500/20 text-cyan-300 border border-blue-500/30 shrink-0">
                          รอบ {team.round}
                        </span>
                      )}
                      {showRoundLane && team.lane !== undefined && team.lane > 0 && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                          เลน {team.lane}
                        </span>
                      )}
                      <span>{team.name}</span>
                      {team.isFamily && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30">
                          ครอบครัว 👨‍👩‍👧‍👦
                        </span>
                      )}
                    </div>
                  </td>
                  {showRoundLane && (
                    <td className="py-3.5 px-3 text-center text-xs font-mono tabular-nums">
                      {team.round || team.lane ? (
                        <div className="inline-flex items-center gap-1.5">
                          {team.round ? (
                            <span className="px-2 py-0.5 rounded-lg bg-blue-500/15 text-cyan-300 border border-blue-500/30 font-bold">
                              รอบ {team.round}
                            </span>
                          ) : null}
                          {team.lane ? (
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                              เลน {team.lane}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>
                  )}
                  <td className="py-3.5 px-3 text-center text-xs">
                    <span className={`inline-block px-2.5 py-1 rounded-full font-bold text-[10px] border ${
                      team.genderCategory === 'ชาย'
                        ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/30'
                        : team.genderCategory === 'หญิง'
                        ? 'bg-pink-950/70 text-pink-300 border-pink-500/30'
                        : 'bg-[#070e24] text-slate-300 border-blue-900/50'
                    }`}>
                      {team.genderCategory === 'ชาย' ? 'ทีมชาย ♂' : team.genderCategory === 'หญิง' ? 'ทีมหญิง ♀' : 'ทั่วไป'}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center text-xs text-slate-300 font-semibold tabular-nums">
                    {team.playerCount} คน
                  </td>
                  <td className="py-3.5 px-3 text-center text-xs font-semibold text-slate-300 tabular-nums">
                    {team.avgScore}
                  </td>
                  <td className="py-3.5 px-4 text-right font-black text-base text-amber-400 tabular-nums">
                    {team.totalScore.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Individual Players Standings Table */}
      <div className="sf-faceted-card bg-[#0b1633]/90 border border-blue-900/40 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base sm:text-lg font-bold text-white">
              ตารางจัดอันดับบุคคลเดี่ยว (Individual Standings)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="ค้นหาชื่อผู้เล่น หรือ ทีม..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 bg-[#070e24] border border-blue-900/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/40 w-44 sm:w-56"
              />
            </div>

            {/* Filter buttons */}
            <div className="flex items-center bg-[#070e24] p-1 rounded-xl border border-blue-900/60 text-xs">
              <button
                onClick={() => setIndivFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  indivFilter === 'all' ? 'bg-gradient-to-r from-blue-700 to-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                ทั้งหมด
              </button>
              <button
                onClick={() => setIndivFilter('ชาย')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  indivFilter === 'ชาย' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                ชาย ♂
              </button>
              <button
                onClick={() => setIndivFilter('หญิง')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  indivFilter === 'หญิง' ? 'bg-pink-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                หญิง ♀
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#070e24]/80 text-slate-300 text-[11px] uppercase tracking-wider border-b border-blue-900/60">
                <th className="py-3 px-4 text-center font-bold">อันดับ</th>
                <th className="py-3 px-4 font-semibold">ชื่อนักกีฬา</th>
                <th className="py-3 px-3 text-center font-semibold">เพศ</th>
                <th className="py-3 px-4 font-semibold">สังกัดทีม</th>
                <th className="py-3 px-3 text-center font-semibold">เกมเดี่ยวสูงสุด</th>
                <th className="py-3 px-2 text-center font-semibold text-amber-400">⚡ Strike</th>
                <th className="py-3 px-3 text-center font-semibold">AVG</th>
                <th className="py-3 px-4 text-right font-semibold">คะแนนรวมบุคคล</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {filteredPlayers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-500 text-xs">
                    ไม่พบข้อมูลผู้เล่นตามเงื่อนไขที่ค้นหา
                  </td>
                </tr>
              ) : (
                filteredPlayers.map((player, idx) => {
                  const awardsWon = getPlayerAwards(player.id);

                  return (
                    <tr key={player.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3.5 px-4 text-center font-bold">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-xl text-xs font-black ${
                          idx === 0
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : idx === 1
                            ? 'bg-slate-300/20 text-slate-300 border border-slate-400/30'
                            : idx === 2
                            ? 'bg-amber-700/20 text-amber-400 border border-amber-700/30'
                            : 'text-slate-400'
                        }`}>
                          {idx + 1}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-white">
                        <div className="flex flex-col">
                          <span>{player.name}</span>
                          {awardsWon.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {awardsWon.map((aw, aIdx) => (
                                <span 
                                  key={aIdx} 
                                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                >
                                  {aw}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center">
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

                      <td className="py-3.5 px-4 text-slate-300 text-xs">
                        {player.teamName}
                      </td>

                      <td className="py-3.5 px-3 text-center text-xs font-bold text-slate-200">
                        {player.maxGameScore}
                      </td>

                      <td className="py-3.5 px-2 text-center text-xs font-black text-amber-400">
                        {player.strikes > 0 ? player.strikes : '-'}
                      </td>

                      <td className="py-3.5 px-3 text-center text-xs font-semibold text-slate-300">
                        {player.avgScore}
                      </td>

                      <td className="py-3.5 px-4 text-right font-black text-base text-indigo-400">
                        {player.totalScore.toLocaleString()}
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
