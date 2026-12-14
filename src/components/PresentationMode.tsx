/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { 
  Team,
  CalculatedPlayer, 
  CalculatedTeam, 
  AwardRule,
  NineAwardsResult,
  AwardWinnerPlace,
  AwardPlacesConfig,
  BoobyDisplayMode
} from '../types/bowling';
import { 
  Trophy, 
  Crown, 
  Flame, 
  Shield, 
  Play, 
  Pause, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Clock, 
  Gift,
  Users,
  Sliders,
  Grid,
  Tv,
  ListFilter,
  Table2,
  Timer,
  QrCode,
  Smartphone,
  ExternalLink,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Layers,
  Sun,
  Moon
} from 'lucide-react';
import { SfStrikeBowlLogo } from './SfStrikeBowlLogo';

interface PresentationModeProps {
  isOpen: boolean;
  onClose: () => void;
  calculatedPlayers: CalculatedPlayer[];
  calculatedTeams: CalculatedTeam[];
  awardWinners: NineAwardsResult;
  awardRule: AwardRule;
  gameCount: number;
  tournamentName: string;
  onUpdateTournamentName?: (name: string) => void;
  boobyDisplayMode?: BoobyDisplayMode;
  onUpdateBoobyDisplayMode?: (mode: BoobyDisplayMode) => void;
  isViewerMode?: boolean;
  isStandalone?: boolean;
  teams?: Team[];
  placesConfig?: AwardPlacesConfig;
}

export interface TvDisplayPreferences {
  teamOverall: boolean;
  teamMale: boolean;
  teamFemale: boolean;
  seriesMale: boolean;
  seriesFemale: boolean;
  gameMale: boolean;
  gameFemale: boolean;
  familyTeam: boolean;
  booby: boolean;
  topStrike: boolean;
  teamTable: boolean;
  playerTable: boolean;
  allPlayersSummary: boolean;
  displayLayout: 'slideshow' | 'grid' | 'table';
  slideDurationSec: number; // 1 - 600 วินาที
  showQrCornerBadge?: boolean;
  showRoundLane?: boolean; // เปิด/ปิดข้อมูลรอบและเลน (ค่าเริ่มต้น: ปิด)
}

const DEFAULT_TV_PREFS: TvDisplayPreferences = {
  teamOverall: true,
  teamMale: true,
  teamFemale: true,
  seriesMale: true,
  seriesFemale: true,
  gameMale: true,
  gameFemale: true,
  familyTeam: true,
  booby: true,
  topStrike: true,
  teamTable: true,
  playerTable: true,
  allPlayersSummary: true,
  displayLayout: 'slideshow',
  slideDurationSec: 10,
  showQrCornerBadge: true,
  showRoundLane: false // ปิดเป็นค่าเริ่มต้น
};

const STORAGE_KEY_TV_PREFS = 'sf_bowling_tv_prefs_v3';
const STORAGE_KEY_THEME = 'sf_bowling_theme_v1';

export const PresentationMode: React.FC<PresentationModeProps> = ({
  isOpen,
  onClose,
  calculatedPlayers,
  calculatedTeams,
  awardWinners,
  awardRule = 'strict-one',
  gameCount,
  tournamentName,
  onUpdateTournamentName,
  boobyDisplayMode = 'both',
  onUpdateBoobyDisplayMode,
  isViewerMode = false,
  isStandalone = false,
  teams = [],
  placesConfig
}) => {
  // Theme state for TV Mode (โหมดมืด / โหมดสว่าง - Dark Mode is Default)
  const [tvTheme, setTvTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // fallback
    }
    return 'dark'; // Default is Dark Mode
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (tvTheme === 'light') {
        document.body.classList.add('light-theme');
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      } else {
        document.body.classList.remove('light-theme');
        document.documentElement.classList.remove('light');
        document.documentElement.classList.add('dark');
      }
      try {
        localStorage.setItem(STORAGE_KEY_THEME, tvTheme);
      } catch {
        // ignore
      }
    }
  }, [tvTheme]);

  const handleToggleTvTheme = () => {
    setTvTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Load saved preferences from localStorage (persisted until user changes)
  const [prefs, setPrefs] = useState<TvDisplayPreferences>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TV_PREFS);
      if (saved) {
        const parsed = JSON.parse(saved);
        const clampedSec = Math.min(600, Math.max(1, Number(parsed.slideDurationSec) || 10));
        return { ...DEFAULT_TV_PREFS, ...parsed, slideDurationSec: clampedSec };
      }
    } catch {
      // fallback
    }
    return DEFAULT_TV_PREFS;
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  // QR Code States (โหมดสแกนดูข้อมูลและคะแนนผู้เล่นทุกคนบนมือถือ)
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isCornerBadgeMinimized, setIsCornerBadgeMinimized] = useState(false);
  const [qrMode, setQrMode] = useState<'live' | 'snapshot'>('live');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // Target Viewer URLs (Strictly single-summary viewer mode)
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const liveViewerUrl = `${origin}${pathname}?mode=view&tab=summary&single=summary`;

  const snapshotUrl = useMemo(() => {
    try {
      const payload = {
        name: tournamentName,
        teams: teams || [],
        gameCount,
        awardRule,
        placesConfig,
        boobyDisplayMode,
        tab: 'summary',
        single: 'summary',
        ts: Date.now()
      };
      const jsonStr = JSON.stringify(payload);
      const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
      return `${origin}${pathname}?mode=view&tab=summary&single=summary#data=${b64}`;
    } catch {
      return liveViewerUrl;
    }
  }, [origin, pathname, tournamentName, teams, gameCount, awardRule, placesConfig, boobyDisplayMode, liveViewerUrl]);

  const activeTargetUrl = qrMode === 'snapshot' ? snapshotUrl : liveViewerUrl;

  // Generate QR Code data URL using QRCode library
  useEffect(() => {
    let isMounted = true;
    QRCode.toDataURL(activeTargetUrl, {
      width: 480,
      margin: 2,
      color: {
        dark: '#020617',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'M'
    }).then(url => {
      if (isMounted) {
        setQrDataUrl(url);
      }
    }).catch(err => {
      console.error('Failed to generate QR Code:', err);
    });
    return () => {
      isMounted = false;
    };
  }, [activeTargetUrl]);

  // Save prefs when modified
  const updatePrefs = (newPrefs: Partial<TvDisplayPreferences>) => {
    setPrefs(prev => {
      const updated = { ...prev, ...newPrefs };
      if (updated.slideDurationSec !== undefined) {
        updated.slideDurationSec = Math.min(600, Math.max(1, Math.round(Number(updated.slideDurationSec) || 10)));
      }
      try {
        localStorage.setItem(STORAGE_KEY_TV_PREFS, JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const durationMs = Math.min(600, Math.max(1, prefs.slideDurationSec || 10)) * 1000;

  // Build active slide list dynamically based on user's selection
  const SLIDES = useMemo(() => {
    const list: { id: string; title: string }[] = [];

    const hasAnyAwardSelected = 
      prefs.teamOverall || prefs.teamMale || prefs.teamFemale ||
      prefs.seriesMale || prefs.seriesFemale || prefs.gameMale || prefs.gameFemale ||
      (prefs.familyTeam && awardWinners.hasFamilyTeams) ||
      prefs.booby ||
      (prefs.topStrike && awardWinners.hasTopStrike);

    if (hasAnyAwardSelected) {
      list.push({ id: 'awards-overview', title: 'TOURNAMENT AWARDS (สรุปผลรางวัลเกียรติยศทั้งหมด)' });
    }

    if (prefs.teamOverall || prefs.teamMale || prefs.teamFemale) {
      list.push({ id: 'team-awards', title: 'TEAM CHAMPIONS (รางวัลประเภททีมสูงสุด)' });
    }

    if (prefs.seriesMale || prefs.seriesFemale) {
      list.push({ id: 'series-awards', title: 'HIGH SERIES CHAMPIONS (รางวัลเกมรวมบุคคลสูงสุด)' });
    }

    if (prefs.gameMale || prefs.gameFemale) {
      list.push({ id: 'game-awards', title: 'HIGH SINGLE GAME (รางวัลเกมเดี่ยวบุคคลสูงสุด)' });
    }

    if (prefs.familyTeam && awardWinners.hasFamilyTeams && awardWinners.familyTeam) {
      list.push({ id: 'family-award', title: 'FAMILY TEAM CHAMPION (รางวัลทีมครอบครัว)' });
    }

    if (prefs.topStrike && awardWinners.hasTopStrike && awardWinners.topStrike) {
      list.push({ id: 'top-strike-award', title: 'TOP STRIKE CHAMPION (รางวัล Top Strike)' });
    }

    if (prefs.booby) {
      list.push({ id: 'booby-award', title: 'BOOBY PRIZE (รางวัลบู้บี้ - รองสุดท้าย)' });
    }

    if (prefs.teamTable) {
      list.push({ id: 'teams', title: 'TEAM STANDINGS (ตารางอันดับประเภททีม)' });
    }

    if (prefs.playerTable) {
      list.push({ id: 'players', title: 'INDIVIDUAL STANDINGS (ตารางอันดับประเภทบุคคล)' });
    }

    if (prefs.allPlayersSummary) {
      list.push({ id: 'all-players-summary', title: 'ALL PLAYERS SCORE SUMMARY (สรุปคะแนนทุกคนรายเกม)' });
    }

    if (list.length === 0) {
      list.push({ id: 'awards-overview', title: 'SF STRIKE BOWL PATTAYA' });
    }

    return list;
  }, [prefs, awardWinners.hasFamilyTeams, awardWinners.familyTeam, awardWinners.hasTopStrike, awardWinners.topStrike]);

  // Ensure currentSlide is within bounds when SLIDES change
  useEffect(() => {
    if (currentSlide >= SLIDES.length) {
      setCurrentSlide(0);
      setProgress(0);
    }
  }, [SLIDES.length, currentSlide]);

  // Real-time clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Slide autoplay progress timer
  useEffect(() => {
    if (!isOpen || !isPlaying || prefs.displayLayout !== 'slideshow') return;

    const intervalStep = 100;
    const totalSteps = Math.max(1, durationMs / intervalStep);
    let stepCount = 0;

    const timer = setInterval(() => {
      stepCount++;
      const currentPct = Math.min(100, (stepCount / totalSteps) * 100);
      setProgress(currentPct);

      if (stepCount >= totalSteps) {
        stepCount = 0;
        setProgress(0);
        setCurrentSlide(prev => (prev + 1) % SLIDES.length);
      }
    }, intervalStep);

    return () => clearInterval(timer);
  }, [isOpen, isPlaying, durationMs, currentSlide, SLIDES.length, prefs.displayLayout]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditingTitle || isSettingsOpen) return;
      if (e.key === 'Escape') {
        if (isQrModalOpen) {
          setIsQrModalOpen(false);
          return;
        }
        onClose();
      }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setProgress(0);
        setCurrentSlide(prev => (prev + 1) % SLIDES.length);
      }
      if (e.key === 'ArrowLeft') {
        setProgress(0);
        setCurrentSlide(prev => (prev - 1 + SLIDES.length) % SLIDES.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, SLIDES.length, onClose, isEditingTitle, isSettingsOpen, isQrModalOpen]);

  // Sorted players list for tables
  const sortedPlayers = useMemo(() => {
    return [...calculatedPlayers].sort(
      (a, b) => b.totalScore - a.totalScore || b.maxGameScore - a.maxGameScore
    );
  }, [calculatedPlayers]);

  // Dynamic columns helper: Starts with 1 column. When data reaches the screen limit (>11 rows),
  // starts a new column, capped at a maximum of 3 columns on a single screen.
  const splitIntoDynamicColumns = <T,>(
    items: T[],
    maxRowsPerColumn: number = 11,
    maxColumns: number = 3
  ): { columns: { items: T[]; startRank: number }[]; columnCount: 1 | 2 | 3 } => {
    const total = items.length;
    if (total === 0) {
      return { columns: [{ items: [], startRank: 1 }], columnCount: 1 };
    }

    let colCount = Math.ceil(total / maxRowsPerColumn);
    colCount = Math.min(maxColumns, Math.max(1, colCount));

    const itemsPerCol = Math.ceil(total / colCount);
    const columns: { items: T[]; startRank: number }[] = [];
    let currentRank = 1;

    for (let i = 0; i < colCount; i++) {
      const startIdx = i * itemsPerCol;
      const endIdx = Math.min(startIdx + itemsPerCol, total);
      const chunk = items.slice(startIdx, endIdx);
      if (chunk.length > 0 || i === 0) {
        columns.push({
          items: chunk,
          startRank: currentRank
        });
        currentRank += chunk.length;
      }
    }

    return {
      columns,
      columnCount: (columns.length as 1 | 2 | 3) || 1
    };
  };

  // Determine symmetrical grid class based on visible card count
  const getSymmetricalGridClass = (count: number): string => {
    if (count <= 1) return 'grid-cols-1 max-w-2xl mx-auto';
    if (count === 2) return 'grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto';
    if (count === 3) return 'grid-cols-1 md:grid-cols-3';
    if (count === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    if (count === 5 || count === 6) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    if (count === 7 || count === 8) return 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-4';
    if (count === 9) return 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-3';
    return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
  };

  const nextSlide = () => {
    setProgress(0);
    setCurrentSlide((currentSlide + 1) % SLIDES.length);
  };

  const prevSlide = () => {
    setProgress(0);
    setCurrentSlide((currentSlide - 1 + SLIDES.length) % SLIDES.length);
  };

  const jumpToSlide = (index: number) => {
    setProgress(0);
    setCurrentSlide(index);
  };

  const activeSlide = SLIDES[currentSlide] || SLIDES[0];

  // Helper to render places inside an award card symmetrically
  const renderPlacesList = <T extends { name: string; teamName?: string; playerCount?: number; avgScore?: number; round?: number; lane?: number }>(
    places: AwardWinnerPlace<T>[],
    accentClass: string,
    showTeamSub?: boolean
  ) => {
    if (places.length === 0) {
      return <div className="text-xs text-slate-500 italic py-2">ยังไม่มีข้อมูลที่ผ่านเกณฑ์</div>;
    }
    const isMultiCol = places.length > 4;
    return (
      <div className={`grid ${isMultiCol ? 'grid-cols-1 sm:grid-cols-2 gap-2' : 'grid-cols-1 gap-2'}`}>
        {places.map((pl, idx) => (
          <div
            key={idx}
            className="px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/90 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-slate-400 block truncate">
                {idx === 0 ? '🥇 ' : idx === 1 ? '🥈 ' : idx === 2 ? '🥉 ' : `#${idx + 1} `}
                {pl.placeLabel}
              </span>
              <span className="text-sm sm:text-base font-black text-white flex items-center gap-1.5 truncate">
                {prefs.showRoundLane && pl.item.round !== undefined && pl.item.round > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                    รอบ {pl.item.round}
                  </span>
                )}
                {prefs.showRoundLane && pl.item.lane !== undefined && pl.item.lane > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                    เลน {pl.item.lane}
                  </span>
                )}
                <span className="truncate">{pl.item.name}</span>
              </span>
              {showTeamSub && pl.item.teamName && (
                <span className="text-[10px] text-slate-400 block truncate">ทีม {pl.item.teamName}</span>
              )}
            </div>
            <span className={`text-lg sm:text-xl font-black shrink-0 tabular-nums ${accentClass}`}>
              {pl.score.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    );
  };

  // Render Dynamic 1 to 3 Column Team Standings Table
  // Starts with 1 column, adds columns as data reaches screen height limit (>11 rows), capped at max 3 columns
  const renderDynamicTeamTable = (teamsToShow: CalculatedTeam[]) => {
    const { columns, columnCount } = splitIntoDynamicColumns(teamsToShow, 11, 3);

    const renderColumnTable = (list: CalculatedTeam[], startRank: number) => (
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/90 text-slate-400 text-[11px] font-bold uppercase border-b border-slate-800">
              <th className="py-2.5 px-2.5 text-center w-12">อันดับ</th>
              <th className="py-2.5 px-2.5">ชื่อทีม</th>
              {prefs.showRoundLane && (
                <th className="py-2.5 px-1.5 text-center">รอบ/เลน</th>
              )}
              <th className="py-2.5 px-1.5 text-center">ประเภท</th>
              <th className="py-2.5 px-1.5 text-center">AVG</th>
              <th className="py-2.5 px-2.5 text-right">คะแนนรวม</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs sm:text-sm">
            {list.length === 0 ? (
              <tr>
                <td colSpan={prefs.showRoundLane ? 6 : 5} className="py-6 text-center text-slate-600 text-xs">-</td>
              </tr>
            ) : (
              list.map((t, i) => {
                const rank = startRank + i;
                return (
                  <tr key={t.id} className="hover:bg-slate-800/30">
                    <td className="py-2 px-2.5 text-center font-bold">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-black tabular-nums ${
                        rank === 1
                          ? 'bg-amber-500 text-slate-950'
                          : rank === 2
                          ? 'bg-slate-300 text-slate-950'
                          : rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-800/80 text-slate-300'
                      }`}>
                        {rank}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 font-bold text-white truncate max-w-[170px]">
                      <div className="flex items-center gap-1.5 truncate">
                        {prefs.showRoundLane && t.round !== undefined && t.round > 0 && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                            R{t.round}
                          </span>
                        )}
                        {prefs.showRoundLane && t.lane !== undefined && t.lane > 0 && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                            L{t.lane}
                          </span>
                        )}
                        <span className="truncate">{t.name}</span>
                        {t.isFamily && <span className="text-[10px] shrink-0">👨‍👩‍👧‍👦</span>}
                      </div>
                    </td>
                    {prefs.showRoundLane && (
                      <td className="py-2 px-1.5 text-center text-[11px] text-indigo-300 font-mono tabular-nums">
                        {t.round || t.lane ? (
                          <span>
                            {t.round ? `R${t.round}` : ''}
                            {t.round && t.lane ? '/' : ''}
                            {t.lane ? `L${t.lane}` : ''}
                          </span>
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>
                    )}
                    <td className="py-2 px-1.5 text-center text-[11px] text-slate-300">
                      {t.genderCategory || 'ทั่วไป'}
                    </td>
                    <td className="py-2 px-1.5 text-center text-xs text-slate-300 tabular-nums">
                      {t.avgScore}
                    </td>
                    <td className="py-2 px-2.5 text-right font-black text-sm sm:text-base text-amber-400 tabular-nums">
                      {t.totalScore.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    );

    const containerClass = 
      columnCount === 1 
        ? 'max-w-4xl mx-auto w-full' 
        : columnCount === 2 
        ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-start w-full' 
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start w-full';

    return (
      <div className={containerClass}>
        {columns.map((col, cIdx) => (
          <React.Fragment key={cIdx}>
            {renderColumnTable(col.items, col.startRank)}
          </React.Fragment>
        ))}
      </div>
    );
  };

  // Render Dynamic 1 to 3 Column Individual Standings Table
  const renderDynamicPlayerTable = (playersToShow: CalculatedPlayer[]) => {
    const { columns, columnCount } = splitIntoDynamicColumns(playersToShow, 11, 3);

    const renderColumnPlayers = (list: CalculatedPlayer[], startRank: number) => (
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/90 text-slate-400 text-[11px] font-bold uppercase border-b border-slate-800">
              <th className="py-2.5 px-2 text-center w-10">อันดับ</th>
              <th className="py-2.5 px-2">ชื่อนักกีฬา</th>
              <th className="py-2.5 px-2">ทีม</th>
              <th className="py-2.5 px-1.5 text-center">เพศ</th>
              <th className="py-2.5 px-1.5 text-center text-cyan-400">MAX</th>
              <th className="py-2.5 px-1.5 text-center text-amber-400">⚡</th>
              <th className="py-2.5 px-1.5 text-center">AVG</th>
              <th className="py-2.5 px-2 text-right">รวม</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs sm:text-sm">
            {list.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-6 text-center text-slate-600 text-xs">-</td>
              </tr>
            ) : (
              list.map((p, i) => {
                const rank = startRank + i;
                return (
                  <tr key={p.id} className="hover:bg-slate-800/30">
                    <td className="py-2 px-2 text-center font-bold">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-black tabular-nums ${
                        rank === 1
                          ? 'bg-amber-500 text-slate-950'
                          : rank === 2
                          ? 'bg-slate-300 text-slate-950'
                          : rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-800/80 text-slate-300'
                      }`}>
                        {rank}
                      </span>
                    </td>
                    <td className="py-2 px-2 font-bold text-white truncate max-w-[125px]">{p.name}</td>
                    <td className="py-2 px-2 text-xs text-slate-400 truncate max-w-[105px]">{p.teamName}</td>
                    <td className="py-2 px-1.5 text-center text-[11px] text-slate-300">{p.gender}</td>
                    <td className="py-2 px-1.5 text-center font-bold text-cyan-400 tabular-nums">{p.maxGameScore}</td>
                    <td className="py-2 px-1.5 text-center font-bold text-amber-400 tabular-nums">
                      {p.strikes > 0 ? p.strikes : '-'}
                    </td>
                    <td className="py-2 px-1.5 text-center text-xs text-slate-300 tabular-nums">{p.avgScore}</td>
                    <td className="py-2 px-2 text-right font-black text-sm sm:text-base text-indigo-400 tabular-nums">
                      {p.totalScore.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    );

    const containerClass = 
      columnCount === 1 
        ? 'max-w-4xl mx-auto w-full' 
        : columnCount === 2 
        ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-start w-full' 
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start w-full';

    return (
      <div className={containerClass}>
        {columns.map((col, cIdx) => (
          <React.Fragment key={cIdx}>
            {renderColumnPlayers(col.items, col.startRank)}
          </React.Fragment>
        ))}
      </div>
    );
  };

  // Render Dynamic 1 to 3 Column All Players Score Summary (Game-by-Game)
  const renderDynamicAllPlayersSummary = (playersToShow: CalculatedPlayer[]) => {
    const { columns, columnCount } = splitIntoDynamicColumns(playersToShow, 11, 3);

    const renderColumnSummary = (list: CalculatedPlayer[], startRank: number) => (
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/90 text-slate-400 text-[11px] font-bold uppercase border-b border-slate-800">
              <th className="py-2 px-1.5 text-center w-8">#</th>
              <th className="py-2 px-2">ชื่อนักกีฬา / ทีม</th>
              {Array.from({ length: gameCount }).map((_, gIdx) => (
                <th key={gIdx} className="py-2 px-1 text-center">
                  G{gIdx + 1}
                </th>
              ))}
              <th className="py-2 px-1.5 text-center text-cyan-400">MAX</th>
              <th className="py-2 px-1.5 text-center">AVG</th>
              <th className="py-2 px-2 text-right">รวม</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs">
            {list.length === 0 ? (
              <tr>
                <td colSpan={5 + gameCount} className="py-6 text-center text-slate-600 text-xs">-</td>
              </tr>
            ) : (
              list.map((p, i) => {
                const rank = startRank + i;
                return (
                  <tr key={p.id} className="hover:bg-slate-800/30">
                    <td className="py-1.5 px-1.5 text-center font-bold">
                      <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[11px] font-black tabular-nums ${
                        rank === 1
                          ? 'bg-amber-500 text-slate-950'
                          : rank === 2
                          ? 'bg-slate-300 text-slate-950'
                          : rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'text-slate-400'
                      }`}>
                        {rank}
                      </span>
                    </td>
                    <td className="py-1.5 px-2">
                      <div className="font-bold text-white truncate max-w-[120px]">{p.name}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[120px] flex items-center gap-1">
                        {prefs.showRoundLane && p.teamRound !== undefined && p.teamRound > 0 && (
                          <span className="font-mono text-indigo-300">R{p.teamRound}</span>
                        )}
                        {prefs.showRoundLane && p.teamLane !== undefined && p.teamLane > 0 && (
                          <span className="font-mono text-emerald-300">L{p.teamLane}</span>
                        )}
                        <span className="truncate">{p.teamName}</span>
                      </div>
                    </td>
                    {Array.from({ length: gameCount }).map((_, gIdx) => {
                      const gScore = p.games[gIdx] ?? 0;
                      const isMaxGame = gScore > 0 && gScore === p.maxGameScore;
                      return (
                        <td key={gIdx} className="py-1.5 px-1 text-center tabular-nums">
                          <span
                            className={`inline-block px-1 py-0.5 rounded text-[11px] font-bold ${
                              isMaxGame
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-black'
                                : gScore >= 200
                                ? 'text-amber-300'
                                : 'text-slate-300'
                            }`}
                          >
                            {gScore}
                          </span>
                        </td>
                      );
                    })}
                    <td className="py-1.5 px-1.5 text-center font-black text-cyan-400 tabular-nums">
                      {p.maxGameScore}
                    </td>
                    <td className="py-1.5 px-1.5 text-center text-slate-300 font-semibold tabular-nums">
                      {p.avgScore}
                    </td>
                    <td className="py-1.5 px-2 text-right font-black text-sm text-indigo-400 tabular-nums">
                      {p.totalScore.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    );

    const containerClass = 
      columnCount === 1 
        ? 'max-w-5xl mx-auto w-full' 
        : columnCount === 2 
        ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-start w-full' 
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start w-full';

    return (
      <div className={containerClass}>
        {columns.map((col, cIdx) => (
          <React.Fragment key={cIdx}>
            {renderColumnSummary(col.items, col.startRank)}
          </React.Fragment>
        ))}
      </div>
    );
  };

  // Build active overview cards array for symmetrical layout
  const overviewCards = useMemo(() => {
    const cards: React.ReactNode[] = [];

    if (prefs.teamOverall) {
      cards.push(
        <div key="teamOverall" className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">ทีมรวม 🏆</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">ทีมรวมสูงสุด</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-amber-300 truncate flex items-center gap-1.5">
              {prefs.showRoundLane && awardWinners.teamOverall.winner?.round !== undefined && awardWinners.teamOverall.winner.round > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                  R{awardWinners.teamOverall.winner.round}
                </span>
              )}
              {prefs.showRoundLane && awardWinners.teamOverall.winner?.lane !== undefined && awardWinners.teamOverall.winner.lane > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  L{awardWinners.teamOverall.winner.lane}
                </span>
              )}
              <span className="truncate">{awardWinners.teamOverall.winner?.name || '-'}</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-400 tabular-nums">
              {awardWinners.teamOverall.score.toLocaleString()} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.teamMale) {
      cards.push(
        <div key="teamMale" className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider">ทีมชาย ♂</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">ทีมชายสูงสุด</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-cyan-300 truncate flex items-center gap-1.5">
              {prefs.showRoundLane && awardWinners.teamMale.winner?.round !== undefined && awardWinners.teamMale.winner.round > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                  R{awardWinners.teamMale.winner.round}
                </span>
              )}
              {prefs.showRoundLane && awardWinners.teamMale.winner?.lane !== undefined && awardWinners.teamMale.winner.lane > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  L{awardWinners.teamMale.winner.lane}
                </span>
              )}
              <span className="truncate">{awardWinners.teamMale.winner?.name || '-'}</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-cyan-400 tabular-nums">
              {awardWinners.teamMale.score.toLocaleString()} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.teamFemale) {
      cards.push(
        <div key="teamFemale" className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-pink-400 tracking-wider">ทีมหญิง ♀</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">ทีมหญิงสูงสุด</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-pink-300 truncate flex items-center gap-1.5">
              {prefs.showRoundLane && awardWinners.teamFemale.winner?.round !== undefined && awardWinners.teamFemale.winner.round > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                  R{awardWinners.teamFemale.winner.round}
                </span>
              )}
              {prefs.showRoundLane && awardWinners.teamFemale.winner?.lane !== undefined && awardWinners.teamFemale.winner.lane > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  L{awardWinners.teamFemale.winner.lane}
                </span>
              )}
              <span className="truncate">{awardWinners.teamFemale.winner?.name || '-'}</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-pink-400 tabular-nums">
              {awardWinners.teamFemale.score.toLocaleString()} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.seriesMale) {
      cards.push(
        <div key="seriesMale" className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider">High Series ♂</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">เกมรวมชายสูงสุด</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-cyan-300 truncate">
              {awardWinners.seriesMale.winner?.name || '-'}
            </div>
            <div className="text-xl sm:text-2xl font-black text-cyan-400 tabular-nums">
              {awardWinners.seriesMale.score.toLocaleString()} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.seriesFemale) {
      cards.push(
        <div key="seriesFemale" className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-pink-400 tracking-wider">High Series ♀</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">เกมรวมหญิงสูงสุด</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-pink-300 truncate">
              {awardWinners.seriesFemale.winner?.name || '-'}
            </div>
            <div className="text-xl sm:text-2xl font-black text-pink-400 tabular-nums">
              {awardWinners.seriesFemale.score.toLocaleString()} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.gameMale) {
      cards.push(
        <div key="gameMale" className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-cyan-400 tracking-wider">High Game ♂</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">เกมเดี่ยวชายสูงสุด</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-cyan-300 truncate">
              {awardWinners.gameMale.winner?.name || '-'}
            </div>
            <div className="text-xl sm:text-2xl font-black text-cyan-400 tabular-nums">
              {awardWinners.gameMale.score} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.gameFemale) {
      cards.push(
        <div key="gameFemale" className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-pink-400 tracking-wider">High Game ♀</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">เกมเดี่ยวหญิงสูงสุด</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-pink-300 truncate">
              {awardWinners.gameFemale.winner?.name || '-'}
            </div>
            <div className="text-xl sm:text-2xl font-black text-pink-400 tabular-nums">
              {awardWinners.gameFemale.score} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.familyTeam && awardWinners.hasFamilyTeams && awardWinners.familyTeam) {
      cards.push(
        <div key="familyTeam" className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-pink-400 tracking-wider">Family Team 👨‍👩‍👧‍👦</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">ทีมครอบครัว</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-pink-300 truncate flex items-center gap-1.5">
              {prefs.showRoundLane && awardWinners.familyTeam.winner?.round !== undefined && awardWinners.familyTeam.winner.round > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                  R{awardWinners.familyTeam.winner.round}
                </span>
              )}
              {prefs.showRoundLane && awardWinners.familyTeam.winner?.lane !== undefined && awardWinners.familyTeam.winner.lane > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  L{awardWinners.familyTeam.winner.lane}
                </span>
              )}
              <span className="truncate">{awardWinners.familyTeam.winner?.name || '-'}</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-pink-400 tabular-nums">
              {awardWinners.familyTeam.score.toLocaleString()} <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.topStrike && awardWinners.hasTopStrike && awardWinners.topStrike) {
      cards.push(
        <div key="topStrike" className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/50 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">Top Strike 🔥</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">รางวัล Top Strike</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800">
            <div className="text-sm sm:text-base font-bold text-amber-300 truncate">
              {awardWinners.topStrike.winner?.name || '-'}
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-400 tabular-nums">
              {awardWinners.topStrike.score} <span className="text-xs text-slate-400">Strikes</span>
            </div>
          </div>
        </div>
      );
    }

    if (prefs.booby) {
      cards.push(
        <div key="booby" className="p-4 rounded-2xl bg-slate-900/90 border border-purple-500/40 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-purple-400 tracking-wider">Booby Prize 🎁</span>
            <h4 className="text-sm sm:text-base font-black text-white mt-0.5">รางวัลบู้บี้ (รองสุดท้าย)</h4>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-1.5">
            {(boobyDisplayMode === 'both' || boobyDisplayMode === 'team') && (
              <div className="text-xs text-slate-400 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="shrink-0">ทีม:</span>
                  {prefs.showRoundLane && awardWinners.booby.teamWinner?.round !== undefined && awardWinners.booby.teamWinner.round > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                      R{awardWinners.booby.teamWinner.round}
                    </span>
                  )}
                  {prefs.showRoundLane && awardWinners.booby.teamWinner?.lane !== undefined && awardWinners.booby.teamWinner.lane > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                      L{awardWinners.booby.teamWinner.lane}
                    </span>
                  )}
                  <strong className="text-purple-300 truncate">{awardWinners.booby.teamWinner?.name || '-'}</strong>
                </div>
                {awardWinners.booby.teamWinner && (
                  <span className="font-black text-purple-300 tabular-nums shrink-0">
                    {awardWinners.booby.teamWinner.totalScore.toLocaleString()}
                  </span>
                )}
              </div>
            )}
            {(boobyDisplayMode === 'both' || boobyDisplayMode === 'player') && (
              <div className="text-xs text-slate-400 flex items-center justify-between gap-2">
                <div className="truncate min-w-0">
                  บุคคล: <strong className="text-purple-300">{awardWinners.booby.playerWinner?.name || '-'}</strong>
                </div>
                {awardWinners.booby.playerWinner && (
                  <span className="font-black text-purple-300 tabular-nums shrink-0">
                    {awardWinners.booby.playerWinner.totalScore.toLocaleString()}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return cards;
  }, [prefs, awardWinners, boobyDisplayMode]);

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none transition-colors ${
      tvTheme === 'light' ? 'bg-slate-100 text-slate-900 light-theme' : 'bg-[#070d1e] text-white'
    }`}>
      
      {/* Persistent Top Header Container (Top Bar + Slide Title Bar) */}
      <header className={`sticky top-0 z-30 shrink-0 border-b shadow-xl transition-colors ${
        tvTheme === 'light' ? 'bg-white border-slate-200' : 'bg-[#0b1633] border-blue-900/50'
      }`}>
        {/* Top Bar: Venue Branding, Tournament Name & Controls */}
        <div className="px-5 py-2.5 flex items-center justify-between gap-4">
        
        {/* Left: Official SF Strike Bowl Branding & Event Name */}
        <div className="flex items-center gap-3 min-w-0">
          <SfStrikeBowlLogo variant={tvTheme === 'light' ? 'light' : 'box'} theme={tvTheme} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                TV LIVE
              </span>
            </div>

            {/* Editable Tournament Event Name */}
            <div>
              {isEditingTitle && !isViewerMode ? (
                <input
                  type="text"
                  autoFocus
                  value={tournamentName}
                  onChange={(e) => onUpdateTournamentName && onUpdateTournamentName(e.target.value)}
                  onBlur={() => setIsEditingTitle(false)}
                  onKeyDown={(e) => e.key === 'Enter' && setIsEditingTitle(false)}
                  className={`border px-2 py-0.5 rounded text-base font-black focus:outline-none ${
                    tvTheme === 'light' 
                      ? 'bg-white border-blue-500 text-slate-900' 
                      : 'bg-[#070e24] border-cyan-400 text-cyan-300'
                  }`}
                />
              ) : (
                <h2 
                  onClick={() => !isViewerMode && setIsEditingTitle(true)}
                  className={`text-base sm:text-lg font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r ${
                    tvTheme === 'light'
                      ? 'from-slate-950 via-blue-900 to-cyan-700'
                      : 'from-white via-cyan-100 to-amber-300'
                  } flex items-center gap-2 truncate ${
                    !isViewerMode ? 'cursor-pointer hover:opacity-90' : ''
                  }`}
                  title={!isViewerMode ? "คลิกเพื่อแก้ไขชื่องาน" : undefined}
                >
                  <span className="truncate">{tournamentName || 'SF Strike Bowl Pattaya Championship'}</span>
                </h2>
              )}
            </div>
          </div>
        </div>

        {/* Center: Slide Indicators (if in slideshow mode) */}
        {prefs.displayLayout === 'slideshow' && (
          <div className={`hidden xl:flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border ${
            tvTheme === 'light' ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/80 border-slate-800'
          }`}>
            {SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => jumpToSlide(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === currentSlide
                    ? 'w-7 bg-amber-400 shadow-md shadow-amber-400/50'
                    : tvTheme === 'light' ? 'w-2 bg-slate-300 hover:bg-slate-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                }`}
                title={slide.title}
              />
            ))}
          </div>
        )}

        {/* Right: Controls, Custom Duration Input (1-600s), Settings & Clock */}
        <div className="flex items-center gap-2 shrink-0">
          
          {/* Theme Toggle Button (Icon only: โหมดมืด / โหมดสว่าง) */}
          <button
            type="button"
            onClick={handleToggleTvTheme}
            className={`p-2 rounded-xl text-xs font-bold transition flex items-center justify-center border shadow-sm ${
              tvTheme === 'light'
                ? 'bg-white hover:bg-slate-100 text-amber-600 border-slate-300'
                : 'bg-slate-900 hover:bg-slate-800 text-amber-400 border-slate-700'
            }`}
            title={tvTheme === 'dark' ? "สลับเป็นโหมดสว่าง (Light Mode)" : "สลับเป็นโหมดมืด (Dark Mode - ค่าเริ่มต้น)"}
            aria-label="Toggle theme"
          >
            {tvTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-400 hover:-rotate-12 transition-transform" />
            )}
          </button>

          {/* Mobile QR Code Button for Viewers */}
          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-400 border border-emerald-500/40 text-xs font-bold transition shadow-md shadow-emerald-600/20"
            title="เปิด QR Code สแกนดูข้อมูลและคะแนนผู้เล่นทุกคนบนมือถือ"
          >
            <QrCode className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">QR ดูคะแนน</span>
          </button>

          {/* TV Display Settings Selector Button */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-400 border border-indigo-500/40 text-xs font-bold transition shadow-md shadow-indigo-600/20"
            title="เลือกรายการที่ต้องการแสดงบนจอทีวี"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">ตั้งค่าแสดงผล</span>
          </button>

          {/* Custom Slide Duration Input (1 - 600 seconds) */}
          {prefs.displayLayout === 'slideshow' && (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-xs"
              title="กำหนดเวลาแสดงผลแต่ละสไลด์ (1 - 600 วินาที)"
            >
              <Timer className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <input
                type="number"
                min={1}
                max={600}
                value={prefs.slideDurationSec}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) {
                    updatePrefs({ slideDurationSec: Math.min(600, Math.max(1, val)) });
                  }
                }}
                className="w-12 bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-0.5 text-center font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-400 tabular-nums"
              />
              <span className="text-[11px] text-slate-400">วินาที</span>
            </div>
          )}

          {/* Play/Pause */}
          {prefs.displayLayout === 'slideshow' && (
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`p-2 rounded-xl text-xs font-bold transition flex items-center justify-center ${
                isPlaying
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
              }`}
              title={isPlaying ? 'หยุดชั่วคราว (Pause)' : 'เล่นต่อ (Play)'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}

          {/* Clock */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-amber-300 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{currentTime}</span>
          </div>

          {/* Exit Button */}
          {isStandalone ? (
            <a
              href="/"
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 transition"
              title="กลับสู่หน้าหลักสำหรับจัดการคะแนน"
            >
              <span>กลับหน้าหลัก</span>
            </a>
          ) : (
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
              title="ออกจากโหมดจอทีวี (ESC)"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

      </div>

        {/* Slide Title Bar & Progress Line (When in slideshow mode) */}
        {prefs.displayLayout === 'slideshow' && (
          <div className="relative bg-slate-950/80 border-t border-slate-800/80 px-5 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-widest tabular-nums">
                SLIDE {currentSlide + 1}/{SLIDES.length}:
              </span>
              <h3 className="text-xs sm:text-sm font-bold text-white">
                {activeSlide.title}
              </h3>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={prevSlide}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                title="สไลด์ก่อนหน้า"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={nextSlide}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                title="สไลด์ถัดไป"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Progress Bar */}
            <div 
              className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-indigo-500 via-cyan-400 to-amber-400 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </header>

      {/* Main TV Content Area - Guaranteed to start cleanly below top bar and never overlap */}
      <main className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden p-4 sm:p-5 flex flex-col justify-start">
        
        {/* MODE A: SLIDESHOW */}
        {prefs.displayLayout === 'slideshow' && (
          <div className="w-full max-w-[1600px] mx-auto pt-1 pb-24 flex-1 flex flex-col justify-start">
            
            {/* Slide 1: Symmetrical Overview of All Selected Awards */}
            {activeSlide.id === 'awards-overview' && (
              <div className={`grid ${getSymmetricalGridClass(overviewCards.length)} gap-3.5 animate-fadeIn`}>
                {overviewCards}
              </div>
            )}

            {/* Slide 2: Team Champions */}
            {activeSlide.id === 'team-awards' && (
              <div className={`grid ${getSymmetricalGridClass(
                (prefs.teamOverall ? 1 : 0) + (prefs.teamMale ? 1 : 0) + (prefs.teamFemale ? 1 : 0)
              )} gap-5 animate-fadeIn`}>
                {prefs.teamOverall && (
                  <div className="p-5 rounded-3xl bg-slate-900/90 border-2 border-amber-500/50 shadow-2xl flex flex-col justify-between">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold shrink-0">
                        <Crown className="w-6 h-6 text-amber-400" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">CHAMPION</span>
                        <h3 className="text-xl font-black text-white">ทีมรวมสูงสุด</h3>
                      </div>
                    </div>
                    {renderPlacesList(awardWinners.teamOverall.places, 'text-amber-400')}
                  </div>
                )}

                {prefs.teamMale && (
                  <div className="p-5 rounded-3xl bg-slate-900/90 border-2 border-cyan-500/50 shadow-2xl flex flex-col justify-between">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold shrink-0">
                        <Shield className="w-6 h-6 text-cyan-400" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">MEN TEAM ♂</span>
                        <h3 className="text-xl font-black text-white">ทีมชายสูงสุด</h3>
                      </div>
                    </div>
                    {renderPlacesList(awardWinners.teamMale.places, 'text-cyan-400')}
                  </div>
                )}

                {prefs.teamFemale && (
                  <div className="p-5 rounded-3xl bg-slate-900/90 border-2 border-pink-500/50 shadow-2xl flex flex-col justify-between">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-2xl bg-pink-500/20 text-pink-400 flex items-center justify-center font-bold shrink-0">
                        <Shield className="w-6 h-6 text-pink-400" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-pink-400 uppercase tracking-widest">WOMEN TEAM ♀</span>
                        <h3 className="text-xl font-black text-white">ทีมหญิงสูงสุด</h3>
                      </div>
                    </div>
                    {renderPlacesList(awardWinners.teamFemale.places, 'text-pink-400')}
                  </div>
                )}
              </div>
            )}

            {/* Slide 3: High Series */}
            {activeSlide.id === 'series-awards' && (
              <div className={`grid ${getSymmetricalGridClass((prefs.seriesMale ? 1 : 0) + (prefs.seriesFemale ? 1 : 0))} gap-5 animate-fadeIn`}>
                {prefs.seriesMale && (
                  <div className="p-5 rounded-3xl bg-slate-900/90 border-2 border-cyan-500/50 shadow-2xl">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
                        <Trophy className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-cyan-400 uppercase">HIGH SERIES MEN ♂</span>
                        <h3 className="text-xl font-black text-white">เกมรวมชายสูงสุด</h3>
                      </div>
                    </div>
                    {renderPlacesList(awardWinners.seriesMale.places, 'text-cyan-400', true)}
                  </div>
                )}

                {prefs.seriesFemale && (
                  <div className="p-5 rounded-3xl bg-slate-900/90 border-2 border-pink-500/50 shadow-2xl">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-2xl bg-pink-500/20 text-pink-400 flex items-center justify-center font-bold">
                        <Trophy className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-pink-400 uppercase">HIGH SERIES WOMEN ♀</span>
                        <h3 className="text-xl font-black text-white">เกมรวมหญิงสูงสุด</h3>
                      </div>
                    </div>
                    {renderPlacesList(awardWinners.seriesFemale.places, 'text-pink-400', true)}
                  </div>
                )}
              </div>
            )}

            {/* Slide 4: High Game */}
            {activeSlide.id === 'game-awards' && (
              <div className={`grid ${getSymmetricalGridClass((prefs.gameMale ? 1 : 0) + (prefs.gameFemale ? 1 : 0))} gap-5 animate-fadeIn`}>
                {prefs.gameMale && (
                  <div className="p-5 rounded-3xl bg-slate-900/90 border-2 border-cyan-500/50 shadow-2xl">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
                        <Flame className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-cyan-400 uppercase">HIGH GAME MEN ♂</span>
                        <h3 className="text-xl font-black text-white">เกมเดี่ยวชายสูงสุด</h3>
                      </div>
                    </div>
                    {renderPlacesList(awardWinners.gameMale.places, 'text-cyan-400', true)}
                  </div>
                )}

                {prefs.gameFemale && (
                  <div className="p-5 rounded-3xl bg-slate-900/90 border-2 border-pink-500/50 shadow-2xl">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 rounded-2xl bg-pink-500/20 text-pink-400 flex items-center justify-center font-bold">
                        <Flame className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-pink-400 uppercase">HIGH GAME WOMEN ♀</span>
                        <h3 className="text-xl font-black text-white">เกมเดี่ยวหญิงสูงสุด</h3>
                      </div>
                    </div>
                    {renderPlacesList(awardWinners.gameFemale.places, 'text-pink-400', true)}
                  </div>
                )}
              </div>
            )}

            {/* Slide 5: Top Strike */}
            {activeSlide.id === 'top-strike-award' && awardWinners.topStrike && (
              <div className="max-w-4xl mx-auto w-full p-6 rounded-3xl bg-slate-900/90 border-2 border-amber-500/60 shadow-2xl shadow-amber-500/10 animate-fadeIn">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center font-bold">
                    <Flame className="w-6 h-6 fill-amber-400/30" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-amber-400 tracking-widest">TOP STRIKE AWARD</span>
                    <h3 className="text-2xl font-black text-white">รางวัล Top Strike</h3>
                    <p className="text-xs text-slate-400">{awardWinners.topStrike.subTitle}</p>
                  </div>
                </div>
                {renderPlacesList(awardWinners.topStrike.places, 'text-amber-400', true)}
              </div>
            )}

            {/* Slide 6: Family Award */}
            {activeSlide.id === 'family-award' && awardWinners.familyTeam && (
              <div className="max-w-4xl mx-auto w-full p-6 rounded-3xl bg-slate-900/90 border-2 border-pink-500/50 shadow-2xl animate-fadeIn">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-pink-500/20 text-pink-400 border border-pink-500/40 flex items-center justify-center font-bold text-xl">
                    👨‍👩‍👧‍👦
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-pink-400 tracking-widest">FAMILY CHAMPION</span>
                    <h3 className="text-2xl font-black text-white">ทีมครอบครัว</h3>
                    <p className="text-xs text-slate-400">{awardWinners.familyTeam.subTitle}</p>
                  </div>
                </div>
                {renderPlacesList(awardWinners.familyTeam.places, 'text-pink-400')}
              </div>
            )}

            {/* Slide 7: Booby Award (respecting boobyDisplayMode) */}
            {activeSlide.id === 'booby-award' && (
              <div className="max-w-5xl mx-auto w-full p-6 rounded-3xl bg-slate-900/90 border-2 border-purple-500/50 shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/40 flex items-center justify-center font-bold">
                      <Gift className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-purple-400 tracking-widest">BOOBY PRIZE (รองบ๊วย)</span>
                      <h3 className="text-2xl font-black text-white">รางวัลบู้บี้ (รองสุดท้าย)</h3>
                      <p className="text-xs text-slate-400">{awardWinners.booby.subTitle}</p>
                    </div>
                  </div>
                </div>

                <div className={`grid grid-cols-1 ${boobyDisplayMode === 'both' ? 'md:grid-cols-2' : ''} gap-4`}>
                  {(boobyDisplayMode === 'both' || boobyDisplayMode === 'team') && (
                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                      <span className="text-xs font-bold text-purple-300 block">บู้บี้ประเภททีม</span>
                      {awardWinners.booby.teamPlaces.length > 0 ? (
                        awardWinners.booby.teamPlaces.map((pl, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-[10px] text-slate-400 block truncate">{pl.placeLabel}</span>
                              <div className="text-base font-black text-white flex items-center gap-1.5 flex-wrap">
                                {prefs.showRoundLane && pl.item.round !== undefined && pl.item.round > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                                    R{pl.item.round}
                                  </span>
                                )}
                                {prefs.showRoundLane && pl.item.lane !== undefined && pl.item.lane > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                                    L{pl.item.lane}
                                  </span>
                                )}
                                <span className="truncate">{pl.item.name}</span>
                              </div>
                              <span className="text-[11px] text-purple-400 block truncate">{pl.rankText}</span>
                            </div>
                            <span className="text-xl font-black text-purple-300 tabular-nums shrink-0">{pl.score.toLocaleString()}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-slate-500 italic">ต้องมีอย่างน้อย 3 ทีมที่ผ่านเกณฑ์</div>
                      )}
                    </div>
                  )}

                  {(boobyDisplayMode === 'both' || boobyDisplayMode === 'player') && (
                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
                      <span className="text-xs font-bold text-purple-300 block">บู้บี้ประเภทบุคคล</span>
                      {awardWinners.booby.playerPlaces.length > 0 ? (
                        awardWinners.booby.playerPlaces.map((pl, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-[10px] text-slate-400 block truncate">{pl.placeLabel}</span>
                              <div className="text-base font-black text-white flex items-center gap-1.5 flex-wrap">
                                {prefs.showRoundLane && pl.item.teamRound !== undefined && pl.item.teamRound > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                                    R{pl.item.teamRound}
                                  </span>
                                )}
                                {prefs.showRoundLane && pl.item.teamLane !== undefined && pl.item.teamLane > 0 && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                                    L{pl.item.teamLane}
                                  </span>
                                )}
                                <span className="truncate">{pl.item.name}</span>
                              </div>
                              <span className="text-[11px] text-slate-400 block truncate">ทีม {pl.item.teamName}</span>
                              <span className="text-[11px] text-purple-400 block truncate">{pl.rankText}</span>
                            </div>
                            <span className="text-xl font-black text-purple-300 tabular-nums shrink-0">{pl.score.toLocaleString()}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-slate-500 italic">ต้องมีอย่างน้อย 3 คนที่ผ่านเกณฑ์</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Slide 8: Team Standings Table (Dynamic 1-3 Columns) */}
            {activeSlide.id === 'teams' && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-indigo-400" />
                    <span>ตารางอันดับประเภททีม</span>
                  </h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    แสดง {Math.min(33, calculatedTeams.length)} จาก {calculatedTeams.length} ทีม
                  </span>
                </div>
                {renderDynamicTeamTable(calculatedTeams.slice(0, 33))}
              </div>
            )}

            {/* Slide 9: Individual Standings Table (Dynamic 1-3 Columns) */}
            {activeSlide.id === 'players' && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-400" />
                    <span>ตารางอันดับประเภทบุคคล</span>
                  </h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    แสดง {Math.min(33, sortedPlayers.length)} จาก {sortedPlayers.length} คน
                  </span>
                </div>
                {renderDynamicPlayerTable(sortedPlayers.slice(0, 33))}
              </div>
            )}

            {/* Slide 10: All Players Score Summary (Dynamic 1-3 Columns) */}
            {activeSlide.id === 'all-players-summary' && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Table2 className="w-5 h-5 text-cyan-400" />
                    <span>สรุปคะแนนทุกคนรายเกม</span>
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded bg-cyan-500/30 border border-cyan-500/50 inline-block" />
                      <span>ไฮไลท์สีฟ้า = เกมสูงสุดของแต่ละคน</span>
                    </span>
                    <span className="tabular-nums">
                      แสดง {Math.min(33, sortedPlayers.length)} จาก {sortedPlayers.length} คน
                    </span>
                  </div>
                </div>
                {renderDynamicAllPlayersSummary(sortedPlayers.slice(0, 33))}
              </div>
            )}

          </div>
        )}

        {/* MODE B: ALL-IN-ONE GRID DASHBOARD (Symmetrical Single-Screen) */}
        {prefs.displayLayout === 'grid' && (
          <div className="w-full max-w-[1600px] mx-auto space-y-4 animate-fadeIn pt-1 pb-24">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Grid className="w-5 h-5 text-indigo-400" />
                <span>แดชบอร์ดสรุปผลรางวัลทั้งหมด</span>
              </h3>
              <span className="text-xs text-slate-400">จัดเรียงสมมาตรในหน้าเดียว</span>
            </div>

            <div className={`grid ${getSymmetricalGridClass(overviewCards.length)} gap-4`}>
              {prefs.teamOverall && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-amber-400 block">ทีมรวม 🏆</span>
                  <h4 className="text-base font-black text-white mb-2">ทีมรวมสูงสุด</h4>
                  {renderPlacesList(awardWinners.teamOverall.places, 'text-amber-400')}
                </div>
              )}

              {prefs.teamMale && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-cyan-400 block">ทีมชาย ♂</span>
                  <h4 className="text-base font-black text-white mb-2">ทีมชายสูงสุด</h4>
                  {renderPlacesList(awardWinners.teamMale.places, 'text-cyan-400')}
                </div>
              )}

              {prefs.teamFemale && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-pink-400 block">ทีมหญิง ♀</span>
                  <h4 className="text-base font-black text-white mb-2">ทีมหญิงสูงสุด</h4>
                  {renderPlacesList(awardWinners.teamFemale.places, 'text-pink-400')}
                </div>
              )}

              {prefs.seriesMale && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-cyan-400 block">High Series ♂</span>
                  <h4 className="text-base font-black text-white mb-2">เกมรวมชายสูงสุด</h4>
                  {renderPlacesList(awardWinners.seriesMale.places, 'text-cyan-400', true)}
                </div>
              )}

              {prefs.seriesFemale && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-pink-400 block">High Series ♀</span>
                  <h4 className="text-base font-black text-white mb-2">เกมรวมหญิงสูงสุด</h4>
                  {renderPlacesList(awardWinners.seriesFemale.places, 'text-pink-400', true)}
                </div>
              )}

              {prefs.gameMale && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-cyan-400 block">High Game ♂</span>
                  <h4 className="text-base font-black text-white mb-2">เกมเดี่ยวชายสูงสุด</h4>
                  {renderPlacesList(awardWinners.gameMale.places, 'text-cyan-400', true)}
                </div>
              )}

              {prefs.gameFemale && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-pink-400 block">High Game ♀</span>
                  <h4 className="text-base font-black text-white mb-2">เกมเดี่ยวหญิงสูงสุด</h4>
                  {renderPlacesList(awardWinners.gameFemale.places, 'text-pink-400', true)}
                </div>
              )}

              {prefs.familyTeam && awardWinners.hasFamilyTeams && awardWinners.familyTeam && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-pink-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-pink-400 block">Family Team 👨‍👩‍👧‍👦</span>
                  <h4 className="text-base font-black text-white mb-2">ทีมครอบครัว</h4>
                  {renderPlacesList(awardWinners.familyTeam.places, 'text-pink-400')}
                </div>
              )}

              {prefs.topStrike && awardWinners.hasTopStrike && awardWinners.topStrike && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/50 shadow-xl">
                  <span className="text-[10px] font-bold text-amber-400 block">Top Strike 🔥</span>
                  <h4 className="text-base font-black text-white mb-2">รางวัล Top Strike</h4>
                  {renderPlacesList(awardWinners.topStrike.places, 'text-amber-400', true)}
                </div>
              )}

              {prefs.booby && (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-purple-500/40 shadow-xl">
                  <span className="text-[10px] font-bold text-purple-400 block">Booby Prize 🎁</span>
                  <h4 className="text-base font-black text-white mb-2">รางวัลบู้บี้ (รองสุดท้าย)</h4>
                  <div className="space-y-2">
                    {(boobyDisplayMode === 'both' || boobyDisplayMode === 'team') && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] text-purple-400 font-semibold">บู้บี้ประเภททีม</div>
                        {awardWinners.booby.teamPlaces.length > 0 ? (
                          awardWinners.booby.teamPlaces.map((pl, idx) => (
                            <div key={idx} className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between items-center gap-2">
                              <div className="min-w-0">
                                {awardWinners.booby.teamPlaces.length > 1 && (
                                  <div className="text-[9px] text-slate-400 truncate">{pl.placeLabel}</div>
                                )}
                                <div className="text-sm font-bold text-white flex items-center gap-1.5 min-w-0">
                                  {prefs.showRoundLane && pl.item.round !== undefined && pl.item.round > 0 && (
                                    <span className="px-1 py-0.5 rounded text-[9px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                                      R{pl.item.round}
                                    </span>
                                  )}
                                  {prefs.showRoundLane && pl.item.lane !== undefined && pl.item.lane > 0 && (
                                    <span className="px-1 py-0.5 rounded text-[9px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                                      L{pl.item.lane}
                                    </span>
                                  )}
                                  <span className="truncate">{pl.item.name}</span>
                                </div>
                                <div className="text-[10px] text-purple-400/90 truncate">{pl.rankText}</div>
                              </div>
                              <span className="text-base font-black text-purple-300 tabular-nums shrink-0">
                                {pl.score.toLocaleString()}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-500 italic">-</div>
                        )}
                      </div>
                    )}
                    {(boobyDisplayMode === 'both' || boobyDisplayMode === 'player') && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] text-purple-400 font-semibold">บู้บี้ประเภทบุคคล</div>
                        {awardWinners.booby.playerPlaces.length > 0 ? (
                          awardWinners.booby.playerPlaces.map((pl, idx) => (
                            <div key={idx} className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between items-center gap-2">
                              <div className="min-w-0">
                                {awardWinners.booby.playerPlaces.length > 1 && (
                                  <div className="text-[9px] text-slate-400 truncate">{pl.placeLabel}</div>
                                )}
                                <div className="text-sm font-bold text-white truncate">{pl.item.name}</div>
                                <div className="text-[10px] text-slate-400 truncate">ทีม {pl.item.teamName}</div>
                                <div className="text-[10px] text-purple-400/90 truncate">{pl.rankText}</div>
                              </div>
                              <span className="text-base font-black text-purple-300 tabular-nums shrink-0">
                                {pl.score.toLocaleString()}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-500 italic">-</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE C: DYNAMIC 1 TO 3 COLUMN TABLES */}
        {prefs.displayLayout === 'table' && (
          <div className="w-full max-w-[1600px] mx-auto space-y-5 animate-fadeIn pt-1 pb-24">
            {prefs.teamTable && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl">
                <h3 className="text-base sm:text-lg font-black text-white mb-3 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-indigo-400" />
                  <span>ตารางอันดับประเภททีม</span>
                </h3>
                {renderDynamicTeamTable(calculatedTeams)}
              </div>
            )}

            {prefs.playerTable && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl">
                <h3 className="text-base sm:text-lg font-black text-white mb-3 flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-400" />
                  <span>ตารางอันดับประเภทบุคคล</span>
                </h3>
                {renderDynamicPlayerTable(sortedPlayers)}
              </div>
            )}

            {prefs.allPlayersSummary && (
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl">
                <h3 className="text-base sm:text-lg font-black text-white mb-3 flex items-center gap-2">
                  <Table2 className="w-5 h-5 text-cyan-400" />
                  <span>สรุปคะแนนทุกคนรายเกม</span>
                </h3>
                {renderDynamicAllPlayersSummary(sortedPlayers)}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Floating QR Code Badge on TV Screen (Corner Widget) */}
      {prefs.showQrCornerBadge !== false && (
        <div className="absolute bottom-12 right-4 z-40">
          {!isCornerBadgeMinimized ? (
            <div className="bg-slate-900/95 border border-indigo-500/40 hover:border-amber-400/80 p-2.5 rounded-2xl shadow-2xl backdrop-blur-md transition-all group flex items-center gap-3 max-w-xs">
              {/* QR Image preview (clickable) */}
              <div
                onClick={() => setIsQrModalOpen(true)}
                className="w-16 h-16 bg-white p-1 rounded-xl shadow cursor-pointer hover:scale-105 transition-transform flex items-center justify-center shrink-0 border border-slate-700"
                title="คลิกเพื่อขยาย QR Code เต็มจอ"
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="QR Code สแกนดูคะแนน" className="w-full h-full object-contain" />
                ) : (
                  <QrCode className="w-8 h-8 text-slate-800 animate-pulse" />
                )}
              </div>

              {/* Text & Action */}
              <div className="min-w-0 pr-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider flex items-center gap-1">
                    <Smartphone className="w-3 h-3 text-emerald-400" />
                    <span>สแกนดูคะแนนสด</span>
                  </span>
                </div>
                <div
                  onClick={() => setIsQrModalOpen(true)}
                  className="text-xs font-bold text-white hover:text-amber-300 cursor-pointer truncate mt-0.5"
                  title="สรุปคะแนนผู้เล่นทุกคนบนมือถือ"
                >
                  สรุปคะแนนทุกคน
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setIsQrModalOpen(true)}
                    className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 underline flex items-center gap-0.5"
                  >
                    <Maximize2 className="w-2.5 h-2.5" />
                    <span>ขยาย QR</span>
                  </button>
                  <span className="text-slate-600">•</span>
                  <button
                    type="button"
                    onClick={() => setIsCornerBadgeMinimized(true)}
                    className="text-[10px] text-slate-400 hover:text-rose-400"
                    title="ย่อแถบ QR Code ไว้ชั่วคราว"
                  >
                    ย่อเก็บ
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsCornerBadgeMinimized(false)}
              className="bg-slate-900/95 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/50 px-3 py-1.5 rounded-xl shadow-xl backdrop-blur-md flex items-center gap-1.5 text-xs font-bold text-emerald-300 transition"
              title="แสดง QR Code สแกนดูคะแนนทุกคน"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-400" />
              <span>📱 QR สแกนดูคะแนน</span>
            </button>
          )}
        </div>
      )}

      {/* Bottom Bar: Live status */}
      <div className="px-5 py-2 bg-slate-900 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="font-semibold text-slate-300">
            ซิงค์ข้อมูลสดอัตโนมัติ (Live Sync)
          </span>
          <span>•</span>
          <span className="tabular-nums">ผู้เล่น {calculatedPlayers.length} คน ({calculatedTeams.length} ทีม)</span>
          <span className="hidden lg:inline">•</span>
          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="hidden lg:flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-bold transition"
            title="คลิกเพื่อเปิด QR Code สแกนดูคะแนนทุกคนบนมือถือ"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>สแกน QR Code ดูคะแนนทุกคนบนมือถือ</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-slate-500">
          <span>เวลาแสดงผลต่อสไลด์: <strong className="text-amber-400 tabular-nums">{prefs.slideDurationSec} วินาที</strong></span>
          <span>•</span>
          <span>กด <strong>ลูกศรซ้าย/ขวา</strong> เพื่อเปลี่ยนสไลด์</span>
        </div>
      </div>

      {/* TV Display Preferences Modal Dialog */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsSettingsOpen(false)}
              className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base sm:text-lg">
                  ตั้งค่าการแสดงผลโหมดจอทีวี (TV Presentation Settings)
                </h3>
                <p className="text-xs text-slate-400">
                  กำหนดเวลาแต่ละสไลด์ (สูงสุด 600 วินาที) รูปแบบการแสดงผล และรายการที่ต้องการแสดง
                </p>
              </div>
            </div>

            {/* Theme Selector: Dark Mode (Default) vs Light Mode */}
            <div className="mb-5 pb-4 border-b border-slate-800">
              <label className="block text-xs font-bold text-slate-300 mb-2">
                ธีมการแสดงผลจอทีวี (TV Display Theme)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTvTheme('dark');
                    localStorage.setItem(STORAGE_KEY_THEME, 'dark');
                    document.documentElement.classList.remove('light-theme');
                    document.body.classList.remove('light-theme');
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                    tvTheme === 'dark'
                      ? 'border-indigo-500 bg-indigo-600/30 text-white shadow-md'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Moon className="w-4 h-4 text-indigo-400" />
                  <span>โหมดมืด (Dark Mode - ค่าเริ่มต้น)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTvTheme('light');
                    localStorage.setItem(STORAGE_KEY_THEME, 'light');
                    document.documentElement.classList.add('light-theme');
                    document.body.classList.add('light-theme');
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                    tvTheme === 'light'
                      ? 'border-amber-500 bg-amber-500/25 text-amber-300 shadow-md'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>โหมดสว่าง (Light Mode)</span>
                </button>
              </div>
            </div>

            {/* 1. Custom Slide Duration (1 - 600 seconds) */}
            <div className="mb-5 pb-4 border-b border-slate-800">
              <label className="block text-xs font-bold text-slate-300 mb-2">
                เวลาแสดงผลแต่ละสไลด์ (กำหนดเองได้ 1 – 600 วินาที)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
                  <Timer className="w-4 h-4 text-amber-400" />
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={prefs.slideDurationSec}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val)) {
                        updatePrefs({ slideDurationSec: Math.min(600, Math.max(1, val)) });
                      }
                    }}
                    className="w-16 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center font-mono font-bold text-amber-400 text-sm focus:outline-none focus:border-amber-400 tabular-nums"
                  />
                  <span className="text-xs text-slate-400">วินาที (สูงสุด 600s)</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[5, 10, 15, 30, 60, 120, 300, 600].map(sec => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => updatePrefs({ slideDurationSec: sec })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition tabular-nums ${
                        prefs.slideDurationSec === sec
                          ? 'bg-amber-500/25 text-amber-300 border-amber-500/50'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Display Mode Selector */}
            <div className="mb-5 pb-4 border-b border-slate-800">
              <label className="block text-xs font-bold text-slate-300 mb-2">
                รูปแบบการแสดงผลหลัก (Display Layout)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => updatePrefs({ displayLayout: 'slideshow' })}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1 ${
                    prefs.displayLayout === 'slideshow'
                      ? 'border-indigo-500 bg-indigo-600/30 text-white shadow-md'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Tv className="w-4 h-4 text-indigo-400" />
                  <span>สไลด์อัตโนมัติ</span>
                </button>
                <button
                  type="button"
                  onClick={() => updatePrefs({ displayLayout: 'grid' })}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1 ${
                    prefs.displayLayout === 'grid'
                      ? 'border-amber-500 bg-amber-600/30 text-white shadow-md'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Grid className="w-4 h-4 text-amber-400" />
                  <span>การ์ดทุกรางวัล (หน้าเดียว)</span>
                </button>
                <button
                  type="button"
                  onClick={() => updatePrefs({ displayLayout: 'table' })}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex flex-col items-center gap-1 ${
                    prefs.displayLayout === 'table'
                      ? 'border-cyan-500 bg-cyan-600/30 text-white shadow-md'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <ListFilter className="w-4 h-4 text-cyan-400" />
                  <span>ตารางคะแนน (ซ้าย-ขวา)</span>
                </button>
              </div>
            </div>

            {/* 3. Booby Prize Display Option */}
            {onUpdateBoobyDisplayMode && (
              <div className="mb-5 pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-purple-300">ตัวเลือกการแสดงรางวัลบู้บี้:</span>
                <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => onUpdateBoobyDisplayMode('both')}
                    className={`px-3 py-1 rounded-lg font-bold transition ${
                      boobyDisplayMode === 'both' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ทั้งคู่ (ทีม & บุคคล)
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateBoobyDisplayMode('team')}
                    className={`px-3 py-1 rounded-lg font-bold transition ${
                      boobyDisplayMode === 'team' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    เฉพาะประเภททีม
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateBoobyDisplayMode('player')}
                    className={`px-3 py-1 rounded-lg font-bold transition ${
                      boobyDisplayMode === 'player' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    เฉพาะประเภทบุคคล
                  </button>
                </div>
              </div>
            )}

            {/* 4. Items Checklist */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">เลือกรายการที่ต้องการให้แสดง:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updatePrefs({
                      teamOverall: true,
                      teamMale: true,
                      teamFemale: true,
                      seriesMale: true,
                      seriesFemale: true,
                      gameMale: true,
                      gameFemale: true,
                      familyTeam: true,
                      booby: true,
                      topStrike: true,
                      teamTable: true,
                      playerTable: true,
                      allPlayersSummary: true
                    })}
                    className="text-[11px] text-indigo-400 hover:underline"
                  >
                    เลือกทั้งหมด
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => updatePrefs({
                      teamOverall: true,
                      teamMale: true,
                      teamFemale: true,
                      seriesMale: true,
                      seriesFemale: true,
                      gameMale: true,
                      gameFemale: true,
                      familyTeam: true,
                      booby: true,
                      topStrike: true,
                      teamTable: false,
                      playerTable: false,
                      allPlayersSummary: false
                    })}
                    className="text-[11px] text-amber-400 hover:underline"
                  >
                    เฉพาะรางวัล
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => updatePrefs({
                      teamOverall: false,
                      teamMale: false,
                      teamFemale: false,
                      seriesMale: false,
                      seriesFemale: false,
                      gameMale: false,
                      gameFemale: false,
                      familyTeam: false,
                      booby: false,
                      topStrike: false,
                      teamTable: true,
                      playerTable: true,
                      allPlayersSummary: true
                    })}
                    className="text-[11px] text-cyan-400 hover:underline"
                  >
                    เฉพาะตารางคะแนน
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { key: 'teamOverall' as keyof TvDisplayPreferences, label: 'ทีมรวมสูงสุด 🏆' },
                  { key: 'teamMale' as keyof TvDisplayPreferences, label: 'ทีมชายสูงสุด ♂' },
                  { key: 'teamFemale' as keyof TvDisplayPreferences, label: 'ทีมหญิงสูงสุด ♀' },
                  { key: 'seriesMale' as keyof TvDisplayPreferences, label: 'เกมรวมชายสูงสุด (Series)' },
                  { key: 'seriesFemale' as keyof TvDisplayPreferences, label: 'เกมรวมหญิงสูงสุด (Series)' },
                  { key: 'gameMale' as keyof TvDisplayPreferences, label: 'เกมเดี่ยวชายสูงสุด (Game)' },
                  { key: 'gameFemale' as keyof TvDisplayPreferences, label: 'เกมเดี่ยวหญิงสูงสุด (Game)' },
                  { key: 'familyTeam' as keyof TvDisplayPreferences, label: 'ทีมครอบครัว 👨‍👩‍👧‍👦' },
                  { key: 'topStrike' as keyof TvDisplayPreferences, label: 'รางวัล Top Strike 🔥' },
                  { key: 'booby' as keyof TvDisplayPreferences, label: 'รางวัลบู้บี้ (รองสุดท้าย) 🎁' },
                  { key: 'teamTable' as keyof TvDisplayPreferences, label: 'ตารางอันดับประเภททีม (แบ่งซ้าย-ขวา)' },
                  { key: 'playerTable' as keyof TvDisplayPreferences, label: 'ตารางอันดับประเภทบุคคล (แบ่งซ้าย-ขวา)' },
                  { key: 'allPlayersSummary' as keyof TvDisplayPreferences, label: 'สรุปคะแนนทุกคนรายเกม (All Players Summary)' },
                ].map(item => {
                  const checked = !!prefs[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                        checked
                          ? 'bg-indigo-950/30 border-indigo-500/40 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      <span className="font-semibold">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => updatePrefs({ [item.key]: e.target.checked })}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                      />
                    </label>
                  );
                })}

                {/* Round & Lane Toggle Setting */}
                <label
                  className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition sm:col-span-2 ${
                    prefs.showRoundLane
                      ? 'bg-indigo-950/40 border-indigo-500/50 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="font-semibold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-400" />
                    <span>แสดงข้อมูล รอบ และ เลน (Round & Lane) (ค่าเริ่มต้น: ปิด)</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={!!prefs.showRoundLane}
                    onChange={(e) => updatePrefs({ showRoundLane: e.target.checked })}
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                  />
                </label>

                {/* QR Code Corner Badge Toggle */}
                <label
                  className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition sm:col-span-2 ${
                    prefs.showQrCornerBadge !== false
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="font-semibold flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-emerald-400" />
                    <span>แสดงแถบ QR Code สแกนดูคะแนนบนมุมจอ 📱 (สำหรับผู้เล่นสแกนดูบนมือถือ)</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={prefs.showQrCornerBadge !== false}
                    onChange={(e) => updatePrefs({ showQrCornerBadge: e.target.checked })}
                    className="rounded border-slate-700 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-indigo-600/30"
              >
                เสร็จสิ้น (บันทึกการตั้งค่า)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Visibility Fullscreen / Center-Stage QR Code Modal */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative">
            <button
              onClick={() => setIsQrModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              title="ปิดหน้าต่าง (ESC)"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-indigo-600 p-[2px] shadow-lg shadow-emerald-500/20 shrink-0">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-emerald-400">
                  <QrCode className="w-6 h-6" />
                </div>
              </div>
              <div>
                <h3 className="font-bold text-white text-base sm:text-lg flex items-center gap-2">
                  <span>สแกน QR Code ดูคะแนนทุกคน</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Live Score
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  เปิดดูสรุปคะแนนผู้เล่นทุกคน สถิติเดี่ยวรายเกม และอันดับบนมือถือ
                </p>
              </div>
            </div>

            {/* URL Mode Toggle: Live URL vs Snapshot with Data */}
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 mb-4 grid grid-cols-2 gap-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setQrMode('live')}
                className={`py-1.5 px-3 rounded-lg transition flex items-center justify-center gap-1.5 ${
                  qrMode === 'live'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>⚡ ลิงก์สด (Live Web)</span>
              </button>
              <button
                type="button"
                onClick={() => setQrMode('snapshot')}
                className={`py-1.5 px-3 rounded-lg transition flex items-center justify-center gap-1.5 ${
                  qrMode === 'snapshot'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>📦 ฝังข้อมูลล่าสุด (Snapshot)</span>
              </button>
            </div>

            {/* Large Scannable QR Code Image */}
            <div className="flex flex-col items-center justify-center py-2">
              <div className="bg-white p-4 rounded-3xl shadow-2xl border-4 border-slate-800 relative group">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code สำหรับดูคะแนนทุกคน"
                    className="w-56 h-56 sm:w-64 sm:h-64 object-contain"
                  />
                ) : (
                  <div className="w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center text-slate-400">
                    กำลังสร้าง QR Code...
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-3 text-center">
                ใช้กล้องถ่ายรูปของสมาร์ทโฟน (iOS / Android) ส่องที่ QR Code เพื่อเปิดดูคะแนน
              </p>
            </div>

            {/* Link & Copy / Open Controls */}
            <div className="mt-4 bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-2">
              <div className="text-[11px] font-mono text-slate-400 truncate select-all px-1">
                {activeTargetUrl}
              </div>
              <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800/60">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(activeTargetUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2500);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                    copied
                      ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'คัดลอกเรียบร้อย!' : 'คัดลอกลิงก์'}</span>
                </button>
                <a
                  href={activeTargetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>ทดลองเปิดดู</span>
                </a>
              </div>
            </div>

            {/* Features Info */}
            <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800 text-slate-300 flex items-center gap-1.5">
                <span className="text-emerald-400">✓</span>
                <span>เปิดเข้าหน้าสรุปคะแนนทันที</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800 text-slate-300 flex items-center gap-1.5">
                <span className="text-emerald-400">✓</span>
                <span>ดูแต้มรายเกม & ไฮไลท์สูงสุด</span>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setIsQrModalOpen(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
