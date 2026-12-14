/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Team, 
  CalculatedPlayer, 
  CalculatedTeam 
} from '../types/bowling';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  UserPlus, 
  Shield, 
  Sparkles, 
  Minus, 
  AlertCircle,
  Hash,
  Users,
  Target,
  Flame,
  Info,
  ArrowUpDown,
  Layers,
  Printer
} from 'lucide-react';

interface ScoreEntryTabProps {
  teams: Team[];
  calculatedPlayers: CalculatedPlayer[];
  calculatedTeams: CalculatedTeam[];
  gameCount: number;
  tournamentName?: string;
  onChangeGameCount: (delta: number) => void;
  onUpdateScore: (teamId: string, playerId: string, gameIndex: number, score: number) => void;
  onUpdatePlayerStrikes?: (teamId: string, playerId: string, strikes: number) => void;
  onOpenAddTeam: () => void;
  onOpenEditTeam: (team: Team) => void;
  onDeleteTeam: (teamId: string) => void;
  onOpenAddPlayer: (teamId: string) => void;
  onOpenEditPlayer: (teamId: string, player: CalculatedPlayer) => void;
  onDeletePlayer: (teamId: string, playerId: string) => void;
  onClearAll: () => void;
  isViewerMode?: boolean;
  onPrintTeam?: (teamId: string | 'all') => void;
}

const STORAGE_KEY_TEAM_SORT = 'sf_bowling_team_sort_v3';

export const ScoreEntryTab: React.FC<ScoreEntryTabProps> = ({
  teams,
  calculatedPlayers,
  calculatedTeams,
  gameCount,
  tournamentName = 'SF STRIKE BOWL PATTAYA',
  onChangeGameCount,
  onUpdateScore,
  onUpdatePlayerStrikes,
  onOpenAddTeam,
  onOpenEditTeam,
  onDeleteTeam,
  onOpenAddPlayer,
  onOpenEditPlayer,
  onDeletePlayer,
  onClearAll,
  isViewerMode = false,
  onPrintTeam
}) => {
  // Per-team Strike column toggle (divided per team, default hidden)
  const [teamStrikeToggles, setTeamStrikeToggles] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('sf_bowling_team_strike_toggles_v3');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleTeamStrike = (teamId: string) => {
    setTeamStrikeToggles(prev => {
      const updated = { ...prev, [teamId]: !prev[teamId] };
      try {
        localStorage.setItem('sf_bowling_team_strike_toggles_v3', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  // Team sort mode: 'order' (ตามลำดับ) | 'round' (ตามรอบ)
  const [sortBy, setSortBy] = useState<'order' | 'round'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TEAM_SORT);
      return saved === 'round' ? 'round' : 'order';
    } catch {
      return 'order';
    }
  });

  // Selected Round Tab: 'all' | number | 'unassigned'
  const [selectedRoundTab, setSelectedRoundTab] = useState<'all' | number | 'unassigned'>('all');

  // Custom rounds added by user (e.g., if user clicks + เพิ่มรอบ)
  const [customRounds, setCustomRounds] = useState<number[]>([]);

  const handleSortChange = (mode: 'order' | 'round') => {
    setSortBy(mode);
    try {
      localStorage.setItem(STORAGE_KEY_TEAM_SORT, mode);
    } catch {
      // ignore
    }
  };

  // Distinct existing rounds from teams
  const availableRounds = useMemo(() => {
    const set = new Set<number>();
    teams.forEach(t => {
      if (t.round !== undefined && t.round > 0) {
        set.add(t.round);
      }
    });
    customRounds.forEach(r => set.add(r));
    return Array.from(set).sort((a, b) => a - b);
  }, [teams, customRounds]);

  // Round tabs list to display: if no rounds exist, show [1, 2, 3] by default
  const roundTabsList = useMemo(() => {
    if (availableRounds.length === 0) {
      return [1, 2, 3];
    }
    const max = Math.max(...availableRounds);
    const list = [...availableRounds];
    if (max < 10 && !list.includes(max + 1)) {
      list.push(max + 1);
    }
    return list;
  }, [availableRounds]);

  // Team counts per round
  const roundCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    let unassigned = 0;
    teams.forEach(t => {
      if (t.round !== undefined && t.round > 0) {
        counts[t.round] = (counts[t.round] || 0) + 1;
      } else {
        unassigned++;
      }
    });
    return { counts, unassigned };
  }, [teams]);

  const handleAddNewRoundTab = () => {
    const currentMax = roundTabsList.length > 0 ? Math.max(...roundTabsList) : 1;
    const nextRound = currentMax + 1;
    if (!customRounds.includes(nextRound)) {
      setCustomRounds(prev => [...prev, nextRound]);
    }
    setSelectedRoundTab(nextRound);
  };

  // Sorted teams with original index preserved
  const displayedTeams = useMemo(() => {
    const indexed = teams.map((team, originalIndex) => ({ team, originalIndex }));
    if (sortBy === 'round') {
      return [...indexed].sort((a, b) => {
        const roundA = a.team.round && a.team.round > 0 ? a.team.round : Number.MAX_SAFE_INTEGER;
        const roundB = b.team.round && b.team.round > 0 ? b.team.round : Number.MAX_SAFE_INTEGER;
        if (roundA !== roundB) return roundA - roundB;

        const laneA = a.team.lane && a.team.lane > 0 ? a.team.lane : Number.MAX_SAFE_INTEGER;
        const laneB = b.team.lane && b.team.lane > 0 ? b.team.lane : Number.MAX_SAFE_INTEGER;
        if (laneA !== laneB) return laneA - laneB;

        return a.originalIndex - b.originalIndex;
      });
    }
    return indexed;
  }, [teams, sortBy]);

  // Filter displayed teams by selectedRoundTab
  const filteredDisplayedTeams = useMemo(() => {
    if (selectedRoundTab === 'all') return displayedTeams;
    if (selectedRoundTab === 'unassigned') {
      return displayedTeams.filter(({ team }) => team.round === undefined || team.round <= 0);
    }
    return displayedTeams.filter(({ team }) => team.round === selectedRoundTab);
  }, [displayedTeams, selectedRoundTab]);

  // Overall quick statistics
  const totalPins = calculatedPlayers.reduce((sum, p) => sum + p.totalScore, 0);
  const highestGame = calculatedPlayers.length > 0 
    ? Math.max(...calculatedPlayers.map(p => p.maxGameScore), 0)
    : 0;

  // Strike statistics
  const totalStrikes = calculatedPlayers.reduce((sum, p) => sum + (p.strikes || 0), 0);
  const topStriker = calculatedPlayers.length > 0
    ? [...calculatedPlayers].sort((a, b) => (b.strikes || 0) - (a.strikes || 0))[0]
    : null;
  const hasStrikesEntered = totalStrikes > 0;

  return (
    <div className="space-y-6">
      
      {/* Top Controls & Tournament Settings */}
      <div className="bg-[#0b1633]/90 border border-blue-900/40 rounded-2xl p-4 sm:p-5 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Game Count Stepper & Sort Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Game Count Stepper */}
            <div className="flex items-center gap-2 bg-[#070e24] px-3 py-2 rounded-xl border border-blue-900/50">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Hash className="w-4 h-4 text-cyan-400" />
                จำนวนเกมต่อคน:
              </span>
              <div className="flex items-center gap-1.5">
                {!isViewerMode && (
                  <button
                    type="button"
                    onClick={() => onChangeGameCount(-1)}
                    disabled={gameCount <= 1}
                    className="w-7 h-7 rounded-lg bg-blue-950 hover:bg-blue-900 text-cyan-300 border border-blue-800/60 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition text-xs font-bold"
                    title="ลดจำนวนเกม"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                )}
                <span className="w-8 text-center font-black text-cyan-300 text-base tabular-nums">
                  {gameCount}
                </span>
                {!isViewerMode && (
                  <button
                    type="button"
                    onClick={() => onChangeGameCount(1)}
                    disabled={gameCount >= 10}
                    className="w-7 h-7 rounded-lg bg-blue-950 hover:bg-blue-900 text-cyan-300 border border-blue-800/60 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition text-xs font-bold"
                    title="เพิ่มจำนวนเกม"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Sort By Selector: ตามลำดับ / ตามรอบ */}
            <div className="flex items-center gap-1 bg-[#070e24] p-1 rounded-xl border border-blue-900/50 text-xs">
              <span className="px-2 py-1 text-slate-400 font-semibold flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
                <span>เรียงทีม:</span>
              </span>
              <button
                type="button"
                onClick={() => handleSortChange('order')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  sortBy === 'order'
                    ? 'bg-gradient-to-r from-blue-700 to-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ตามลำดับ
              </button>
              <button
                type="button"
                onClick={() => handleSortChange('round')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  sortBy === 'round'
                    ? 'bg-gradient-to-r from-blue-700 to-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ตามรอบ
              </button>
            </div>
          </div>

          {/* Quick Summary Stats Pills */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-[#070e24]/80 border border-blue-900/50 flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-400">ทีมทั้งหมด:</span>
              <span className="font-bold text-white tabular-nums">{teams.length}</span>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#070e24]/80 border border-blue-900/50 flex items-center gap-2">
              <Target className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-slate-400">ผู้เล่น:</span>
              <span className="font-bold text-white tabular-nums">{calculatedPlayers.length} คน</span>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#070e24]/80 border border-blue-900/50 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span className="text-slate-400">แต้มรวมทัวร์นาเมนต์:</span>
              <span className="font-bold text-cyan-200 tabular-nums">{totalPins.toLocaleString()}</span>
            </div>

            {highestGame > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-950/30 border border-amber-500/30 flex items-center gap-2 text-amber-300">
                <span className="font-medium text-[11px]">Best Single:</span>
                <span className="font-black text-amber-400 tabular-nums">{highestGame}</span>
              </div>
            )}

            {hasStrikesEntered && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-950/40 border border-amber-500/40 flex items-center gap-2 text-amber-300 shadow-sm shadow-amber-500/20">
                <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400/30" />
                <span className="text-slate-400">Top Strike:</span>
                <span className="font-black text-amber-300">
                  {topStriker?.name} ({topStriker?.strikes} ครั้ง)
                </span>
              </div>
            )}
          </div>

        </div>

        {/* Top Strike Hint Banner */}
        <div className="mt-3 pt-3 border-t border-blue-900/40 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-400 gap-2">
          <div className="flex items-center gap-2 text-amber-300/90">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>รางวัล Top Strike:</strong> คลิกปุ่ม "เปิดช่องกรอก Strike" ที่หัวการ์ดของแต่ละทีม เพื่อเปิด/ปิดช่องกรอก Strike แยกอิสระตามต้องการ
            </span>
          </div>
          {hasStrikesEntered ? (
            <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-500/30 self-start sm:self-auto">
              ✓ เปิดใช้งานรางวัล Top Strike แล้ว (สะสมรวม {totalStrikes} Strike)
            </span>
          ) : (
            <span className="text-[11px] text-slate-500 self-start sm:self-auto">
              ยังไม่มีการกรอก Strike (รางวัลนี้จะยังไม่แสดง)
            </span>
          )}
        </div>
      </div>

      {/* Action Bar (Add Team / Print Team Sheets / Clear All) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!isViewerMode && (
            <button
              onClick={onOpenAddTeam}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-900/30 transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มทีมใหม่ (Add Team)</span>
            </button>
          )}

          {teams.length > 0 && onPrintTeam && (
            <button
              onClick={() => onPrintTeam('all')}
              className="px-3.5 py-2.5 bg-[#0b1633] hover:bg-blue-900/50 text-cyan-300 hover:text-white border border-blue-900/60 rounded-xl transition shadow-md active:scale-95 flex items-center gap-1.5 text-xs font-semibold"
              title="พิมพ์ / ดาวน์โหลดใบคะแนน PDF ทุกทีม (Print / Export All Team Score Sheets)"
              aria-label="พิมพ์หรือดาวน์โหลดใบคะแนนทุกทีม"
            >
              <Printer className="w-4 h-4" />
              <span>พิมพ์ / โหลด PDF ใบคะแนนทีม</span>
            </button>
          )}
        </div>

        {!isViewerMode && teams.length > 0 && (
          <button
            onClick={onClearAll}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 border border-rose-500/20 rounded-xl transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ล้างข้อมูลทั้งหมด</span>
          </button>
        )}
      </div>

      {/* Round Tabs Navigation (แท็บรอบการแข่งขัน) */}
      <div className="bg-[#0b1633]/90 border border-blue-900/40 rounded-2xl p-2.5 shadow-lg backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 px-2 shrink-0">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>เลือกรอบ:</span>
            </div>

            {/* All Rounds Tab */}
            <button
              type="button"
              onClick={() => setSelectedRoundTab('all')}
              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 shrink-0 ${
                selectedRoundTab === 'all'
                  ? 'bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 text-white shadow-md shadow-blue-900/40'
                  : 'bg-[#070e24]/80 text-slate-300 hover:text-white border border-blue-900/50 hover:border-cyan-500/50'
              }`}
            >
              <span>ทุกรอบ</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-black ${
                selectedRoundTab === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-blue-950/80 text-cyan-300 border border-cyan-500/30'
              }`}>
                {teams.length}
              </span>
            </button>

            {/* Individual Round Tabs */}
            {roundTabsList.map((r) => {
              const count = roundCounts.counts[r] || 0;
              const isActive = selectedRoundTab === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRoundTab(r)}
                  className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 text-white shadow-md shadow-blue-900/40'
                      : 'bg-[#070e24]/80 text-slate-300 hover:text-white border border-blue-900/50 hover:border-cyan-500/50'
                  }`}
                >
                  <span>รอบ {r}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-black ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : count > 0 ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/30' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}

            {/* Unassigned Round Tab (if any) */}
            {roundCounts.unassigned > 0 && (
              <button
                type="button"
                onClick={() => setSelectedRoundTab('unassigned')}
                className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 shrink-0 ${
                  selectedRoundTab === 'unassigned'
                    ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-md shadow-amber-600/30'
                    : 'bg-[#070e24]/80 text-amber-400/80 hover:text-amber-300 border border-amber-500/20 hover:border-amber-500/40'
                }`}
              >
                <span>ไม่ระบุรอบ</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-black ${
                  selectedRoundTab === 'unassigned'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-950 text-amber-300'
                }`}>
                  {roundCounts.unassigned}
                </span>
              </button>
            )}

            {/* Add New Round Tab Button */}
            {!isViewerMode && (
              <button
                type="button"
                onClick={handleAddNewRoundTab}
                className="p-1.5 text-xs text-slate-400 hover:text-indigo-300 hover:bg-slate-800/80 rounded-xl border border-dashed border-slate-700 hover:border-indigo-500/50 transition shrink-0 flex items-center gap-1"
                title="เพิ่มแท็บรอบใหม่"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="text-[11px] font-semibold pr-1">เพิ่มแท็บรอบ</span>
              </button>
            )}
          </div>

          {/* Quick Filter Info */}
          <div className="text-xs text-slate-400 px-2 shrink-0">
            {selectedRoundTab === 'all' ? (
              <span>แสดงทั้งหมด <strong>{teams.length}</strong> ทีม</span>
            ) : selectedRoundTab === 'unassigned' ? (
              <span>ทีมที่ยังไม่ระบุรอบ: <strong>{filteredDisplayedTeams.length}</strong> ทีม</span>
            ) : (
              <span>กำลังดู: <strong>รอบที่ {selectedRoundTab}</strong> ({filteredDisplayedTeams.length} ทีม)</span>
            )}
          </div>
        </div>
      </div>

      {/* Teams and Scores Listing */}
      {teams.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center backdrop-blur-md">
          <div className="w-16 h-16 rounded-2xl bg-indigo-950/80 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">ยังไม่มีทีมในระบบ</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">
            เริ่มต้นการแข่งขันด้วยการเพิ่มทีมและรายชื่อนักกีฬาเพื่อเริ่มบันทึกคะแนน
          </p>
          {!isViewerMode && (
            <button
              onClick={onOpenAddTeam}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/30 transition"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มทีมแรกตอนนี้</span>
            </button>
          )}
        </div>
      ) : filteredDisplayedTeams.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 text-center backdrop-blur-md">
          <div className="w-12 h-12 rounded-2xl bg-indigo-950/80 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto mb-3">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">
            {typeof selectedRoundTab === 'number'
              ? `ยังไม่มีทีมที่ลงทะเบียนในรอบที่ ${selectedRoundTab}`
              : 'ไม่พบทีมในหมวดนี้'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
            คุณสามารถแก้ไขข้อมูลทีมเพื่อกำหนดรอบที่ {typeof selectedRoundTab === 'number' ? selectedRoundTab : ''} หรือเพิ่มทีมใหม่ได้
          </p>
          <div className="flex items-center justify-center gap-3">
            {!isViewerMode && (
              <button
                type="button"
                onClick={onOpenAddTeam}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มทีมในรอบนี้</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedRoundTab('all')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition"
            >
              แสดงทีมทุกรอบทั้งหมด
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredDisplayedTeams.map(({ team, originalIndex }) => {
            const teamPlayers = calculatedPlayers.filter(p => p.teamId === team.id);
            const teamTotalScore = teamPlayers.reduce((sum, p) => sum + p.totalScore, 0);
            const teamAvg = teamPlayers.length > 0 
              ? Number((teamTotalScore / teamPlayers.length).toFixed(1))
              : 0;
            const teamStrikes = teamPlayers.reduce((sum, p) => sum + (p.strikes || 0), 0);
            const isTeamStrikeOpen = !!teamStrikeToggles[team.id];

            return (
              <div 
                key={team.id}
                className="sf-faceted-card bg-[#0b1633]/90 border border-blue-900/40 rounded-3xl overflow-hidden shadow-xl backdrop-blur-md transition hover:border-blue-700/60"
              >
                {/* Team Card Header */}
                <div className="px-5 sm:px-6 py-4 bg-[#0e1c42]/60 border-b border-blue-900/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  
                  {/* Left: Team Info */}
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-blue-950/80 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold shrink-0">
                      <Shield className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span 
                          className="text-[11px] font-bold px-2 py-0.5 rounded-lg border tabular-nums shadow-sm"
                          style={{ color: '#ffffff', backgroundColor: '#0f172a', borderColor: '#334155' }}
                        >
                          #{originalIndex + 1}
                        </span>

                        {/* Round & Lane Badges in front of team name */}
                        {team.round !== undefined && team.round > 0 && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-blue-500/20 text-cyan-300 border border-blue-500/40 font-mono tabular-nums">
                            รอบที่ {team.round}
                          </span>
                        )}
                        {team.lane !== undefined && team.lane > 0 && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono tabular-nums">
                            เลน {team.lane}
                          </span>
                        )}

                        <h3 
                          className="font-bold text-base sm:text-lg"
                          style={{ color: '#ffffff' }}
                        >
                          {team.name}
                        </h3>

                        {team.genderCategory && team.genderCategory !== 'ทั่วไป' && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            team.genderCategory === 'ชาย'
                              ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/40'
                              : 'bg-pink-950/70 text-pink-300 border-pink-500/40'
                          }`}>
                            {team.genderCategory === 'ชาย' ? 'ทีมชาย ♂' : 'ทีมหญิง ♀'}
                          </span>
                        )}
                        {team.isFamily && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 flex items-center gap-1 shadow-sm">
                            <span>👨‍👩‍👧‍👦</span>
                            <span>ทีมครอบครัว</span>
                          </span>
                        )}
                        {teamStrikes > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <Flame className="w-3 h-3 text-amber-400" />
                            <span>{teamStrikes} Strikes</span>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs mt-1">
                        <span 
                          className="px-2.5 py-0.5 rounded-lg border font-medium shadow-sm"
                          style={{ color: '#ffffff', backgroundColor: '#0f172a', borderColor: '#334155' }}
                        >
                          สมาชิก {team.players.length} คน
                        </span>
                        <span className="text-slate-500">•</span>
                        <span 
                          className="px-2.5 py-0.5 rounded-lg border font-medium shadow-sm"
                          style={{ color: '#ffffff', backgroundColor: '#0f172a', borderColor: '#334155' }}
                        >
                          AVG ทีม: <strong className="text-cyan-300 tabular-nums font-bold">{teamAvg}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Team Total Score & Actions */}
                  <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4 border-t sm:border-0 border-blue-900/40 pt-3 sm:pt-0">
                    <div 
                      className="px-3.5 py-1.5 rounded-2xl border shadow-sm text-left sm:text-right"
                      style={{ backgroundColor: '#091536', borderColor: 'rgba(59, 130, 246, 0.5)' }}
                    >
                      <span 
                        className="text-[10px] uppercase tracking-wider block font-bold"
                        style={{ color: '#ffffff' }}
                      >
                        คะแนนรวมทีม
                      </span>
                      <span 
                        className="text-2xl font-black tabular-nums block drop-shadow-sm"
                        style={{ color: '#fce100' }}
                      >
                        {teamTotalScore.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 border-l border-blue-900/40 pl-3">
                      {/* Per-team Strike toggle button */}
                      {!isViewerMode && (
                        <button
                          type="button"
                          onClick={() => toggleTeamStrike(team.id)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 active:scale-95 ${
                            isTeamStrikeOpen
                              ? 'bg-amber-500/25 text-amber-300 border-amber-500/50 shadow-sm shadow-amber-500/20'
                              : 'bg-[#070e24] hover:bg-blue-900/40 text-slate-300 hover:text-white border-blue-900/50'
                          }`}
                          title={isTeamStrikeOpen ? "ซ่อนช่องกรอก Strike ของทีมนี้" : "เปิดช่องกรอก Strike ของทีมนี้"}
                        >
                          <Flame className={`w-3.5 h-3.5 ${isTeamStrikeOpen ? 'text-amber-400 fill-amber-400' : 'text-slate-400'}`} />
                          <span>{isTeamStrikeOpen ? 'ซ่อน Strike' : 'กรอก Strike'}</span>
                          {teamStrikes > 0 && !isTeamStrikeOpen && (
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" title="มีบันทึกคะแนน Strike อยู่" />
                          )}
                        </button>
                      )}

                      {/* Unified Print & PDF Export Button for Team */}
                      {onPrintTeam && (
                        <button
                          type="button"
                          onClick={() => onPrintTeam(team.id)}
                          className="px-2.5 py-1.5 bg-[#070e24] hover:bg-blue-900/40 text-cyan-300 hover:text-white border border-blue-900/50 rounded-xl transition flex items-center gap-1.5 shadow-sm active:scale-95 text-xs font-semibold"
                          title="พิมพ์ / ดาวน์โหลดใบคะแนนทีมนี้ (เลือก A4 แนวนอน/แนวตั้ง และปรับขนาดอักษรได้)"
                          aria-label="พิมพ์หรือดาวน์โหลดใบคะแนนทีม"
                        >
                          <Printer className="w-3.5 h-3.5 text-cyan-400" />
                          <span>พิมพ์ / โหลด PDF</span>
                        </button>
                      )}

                      {!isViewerMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenAddPlayer(team.id)}
                            className="btn-add-player-team px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/40 text-cyan-300 border border-cyan-500/30 rounded-xl text-xs font-semibold transition flex items-center gap-1 active:scale-95 shadow-sm"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>เพิ่มผู้เล่น</span>
                          </button>

                          <button
                            onClick={() => onOpenEditTeam(team)}
                            className="p-2 text-slate-400 hover:text-white hover:bg-blue-900/40 rounded-xl transition"
                            title="แก้ไขชื่อทีม"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onDeleteTeam(team.id)}
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 rounded-xl transition"
                            title="ลบทีมนี้"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                </div>

                {/* Team Players Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[620px]">
                    <thead>
                      <tr className="bg-[#070e24]/80 text-slate-300 text-[11px] uppercase tracking-wider border-b border-blue-900/60">
                        <th className="py-3 px-4 font-semibold">ชื่อผู้เล่น</th>
                        <th className="py-3 px-2 text-center font-semibold">เพศ</th>
                        {Array.from({ length: gameCount }).map((_, idx) => (
                          <th key={idx} className="py-3 px-2 text-center font-semibold">
                            เกม {idx + 1}
                          </th>
                        ))}
                        {isTeamStrikeOpen && (
                          <th className="py-3 px-2 text-center font-bold text-amber-400" title="กรอกจำนวน Strike สะสม เพื่อชิงรางวัล Top Strike">
                            ⚡ Strike
                          </th>
                        )}
                        <th className="py-3 px-3 text-center font-semibold">AVG</th>
                        <th className="py-3 px-3 text-center font-semibold">รวม (Total)</th>
                        {!isViewerMode && (
                          <th className="py-3 px-4 text-right font-semibold">จัดการ</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-900/30 text-sm">
                      {team.players.length === 0 ? (
                        <tr>
                          <td 
                            colSpan={(isViewerMode ? 4 : 5) + gameCount + (isTeamStrikeOpen ? 1 : 0)} 
                            className="text-center py-6 text-slate-400 text-xs"
                          >
                            {isViewerMode ? 'ยังไม่มีผู้เล่นในทีมนี้' : 'ยังไม่มีผู้เล่นในทีมนี้ คลิกที่ปุ่ม "+ เพิ่มผู้เล่น" ด้านบนเพื่อเริ่มบันทึกคะแนน'}
                          </td>
                        </tr>
                      ) : (
                        teamPlayers.map((player) => {
                          const isHighPlayer = player.totalScore >= 600;

                          return (
                            <tr key={player.id} className="hover:bg-blue-950/20 transition">
                              
                              {/* Player Name */}
                              <td className="py-3 px-4">
                                <div className="font-medium text-white flex items-center gap-2">
                                  <span>{player.name}</span>
                                  {isHighPlayer && (
                                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" title="High Performer" />
                                  )}
                                </div>
                              </td>

                              {/* Gender Badge */}
                              <td className="py-3 px-2 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                    player.gender === 'ชาย'
                                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                                      : player.gender === 'หญิง'
                                      ? 'bg-pink-500/10 text-pink-400 border border-pink-500/30'
                                      : 'bg-purple-500/10 text-purple-300 border border-purple-500/30'
                                  }`}
                                >
                                  {player.gender}
                                </span>
                              </td>

                              {/* Game Score Inputs */}
                              {Array.from({ length: gameCount }).map((_, gIdx) => {
                                const currentScore = player.games[gIdx] ?? 0;
                                
                                // Color score feedback
                                let scoreColorClass = 'text-slate-100';
                                if (currentScore >= 200) scoreColorClass = 'text-amber-400 font-bold bg-amber-500/10 border-amber-500/40';
                                if (currentScore >= 250) scoreColorClass = 'text-cyan-300 font-black bg-cyan-500/15 border-cyan-400/50';

                                return (
                                  <td key={gIdx} className="py-2.5 px-2 text-center">
                                    <input
                                      type="number"
                                      min={0}
                                      max={300}
                                      disabled={isViewerMode}
                                      readOnly={isViewerMode}
                                      value={currentScore === 0 ? '' : currentScore}
                                      placeholder="0"
                                      onFocus={(e) => !isViewerMode && e.target.select()}
                                      onChange={(e) => {
                                        if (isViewerMode) return;
                                        const raw = e.target.value;
                                        const val = raw === '' ? 0 : parseInt(raw, 10);
                                        const cleanVal = isNaN(val) ? 0 : Math.min(300, Math.max(0, val));
                                        onUpdateScore(team.id, player.id, gIdx, cleanVal);
                                      }}
                                      className={`w-16 h-9 text-center rounded-xl text-sm font-semibold transition ${scoreColorClass} ${
                                        isViewerMode
                                          ? 'bg-[#070e24]/60 border border-blue-900/50 text-slate-300 cursor-default select-none'
                                          : 'bg-[#070e24] border border-blue-900/60 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/40'
                                      }`}
                                    />
                                  </td>
                                );
                              })}

                              {/* Top Strike Input (Only visible when toggled for this team) */}
                              {isTeamStrikeOpen && (
                                <td className="py-2.5 px-2 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    max={120}
                                    disabled={isViewerMode}
                                    readOnly={isViewerMode}
                                    value={player.strikes > 0 ? player.strikes : ''}
                                    placeholder="-"
                                    title="จำนวน Strike สะสม (กรอกเพื่อชิงรางวัล Top Strike)"
                                    onFocus={(e) => !isViewerMode && e.target.select()}
                                    onChange={(e) => {
                                      if (isViewerMode) return;
                                      const raw = e.target.value;
                                      const val = raw === '' ? 0 : parseInt(raw, 10);
                                      const cleanVal = isNaN(val) ? 0 : Math.max(0, val);
                                      onUpdatePlayerStrikes?.(team.id, player.id, cleanVal);
                                    }}
                                    className={`w-14 h-9 text-center rounded-xl text-sm font-black transition ${
                                      player.strikes > 0
                                        ? 'text-amber-400 bg-amber-950/50 border border-amber-500/50 shadow-sm shadow-amber-500/20'
                                        : isViewerMode
                                        ? 'bg-[#070e24]/60 border border-blue-900/50 text-slate-500'
                                        : 'bg-[#070e24] border border-blue-900/60 text-slate-400 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
                                    }`}
                                  />
                                </td>
                              )}

                              {/* Average (AVG) */}
                              <td className="py-3 px-3 text-center">
                                <span className="text-xs font-semibold text-slate-300">
                                  {player.avgScore}
                                </span>
                              </td>

                              {/* Total Score */}
                              <td className="py-3 px-3 text-center">
                                <span className="text-sm font-black text-cyan-300 bg-cyan-950/50 px-2.5 py-1 rounded-lg border border-cyan-500/30">
                                  {player.totalScore.toLocaleString()}
                                </span>
                              </td>

                              {/* Actions (Admin only) */}
                              {!isViewerMode && (
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      onClick={() => onOpenEditPlayer(team.id, player)}
                                      className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
                                      title="แก้ไขผู้เล่น"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => onDeletePlayer(team.id, player.id)}
                                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
                                      title="ลบผู้เล่น"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              )}

                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
