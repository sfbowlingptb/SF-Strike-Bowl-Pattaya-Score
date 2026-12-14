/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Team, 
  CalculatedTeam, 
  CalculatedPlayer 
} from '../types/bowling';
import { 
  Printer, 
  X, 
  Shield, 
  CheckSquare, 
  Square, 
  FileText,
  Flame,
  Award,
  ChevronDown,
  Download,
  Loader2,
  Maximize2
} from 'lucide-react';
import { 
  downloadTeamScoreSheetsPDF, 
  triggerBrowserPrint, 
  PrintOrientation, 
  PrintFontSize 
} from '../utils/downloadHelper';

interface TeamScorePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: Team[];
  calculatedTeams: CalculatedTeam[];
  calculatedPlayers: CalculatedPlayer[];
  gameCount: number;
  tournamentName: string;
  initialTeamId?: string | 'all';
}

export const TeamScorePrintModal: React.FC<TeamScorePrintModalProps> = ({
  isOpen,
  onClose,
  teams,
  calculatedTeams,
  calculatedPlayers,
  gameCount,
  tournamentName,
  initialTeamId = 'all'
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<string | 'all'>(initialTeamId);
  const [includeSignatures, setIncludeSignatures] = useState<boolean>(false);
  const [includeStrikes, setIncludeStrikes] = useState<boolean>(false);
  const [includeRank, setIncludeRank] = useState<boolean>(false);
  const [includeTournamentName, setIncludeTournamentName] = useState<boolean>(true);
  const [orientation, setOrientation] = useState<PrintOrientation>('landscape');
  const [fontSize, setFontSize] = useState<PrintFontSize>('md');
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);

  // Sync initialTeamId and manage print class on body
  React.useEffect(() => {
    if (isOpen) {
      setSelectedTeamId(initialTeamId || 'all');
      document.body.classList.add('print-team-sheets-active');
      return () => {
        document.body.classList.remove('print-team-sheets-active');
      };
    }
  }, [isOpen, initialTeamId]);

  if (!isOpen) return null;

  // Filter which teams to print/preview
  const teamsToPrint = selectedTeamId === 'all'
    ? calculatedTeams
    : calculatedTeams.filter(t => t.id === selectedTeamId);

  // Trigger browser print with orientation & fontSize
  const handlePrint = () => {
    triggerBrowserPrint({ orientation, fontSize });
  };

  // Direct PDF Download
  const handleDownloadPDF = async () => {
    if (teamsToPrint.length === 0) return;
    setIsGeneratingPDF(true);
    try {
      const teamLabel = selectedTeamId === 'all' 
        ? 'All_Teams' 
        : (teamsToPrint[0]?.name.replace(/\s+/g, '_') || 'Team');
      const filename = `${tournamentName ? tournamentName.replace(/\s+/g, '_') : 'SF_Strike_Bowl'}_Team_Scores_${teamLabel}_${orientation}_${new Date().toISOString().slice(0, 10)}.pdf`;

      const teamsData = teamsToPrint.map(t => {
        const teamRank = calculatedTeams.findIndex(ct => ct.id === t.id) + 1;
        const teamPlayers = calculatedPlayers.filter(p => p.teamId === t.id);
        return {
          team: {
            id: t.id,
            name: t.name,
            round: t.round,
            lane: t.lane,
            genderCategory: t.genderCategory,
            isFamily: t.isFamily,
            totalScore: t.totalScore,
            avgScore: t.avgScore
          },
          teamRank,
          totalTeamsCount: calculatedTeams.length,
          players: teamPlayers.map(p => ({
            id: p.id,
            name: p.name,
            gender: p.gender,
            games: p.games,
            strikes: p.strikes,
            maxGameScore: p.maxGameScore,
            avgScore: p.avgScore,
            totalScore: p.totalScore
          }))
        };
      });

      await downloadTeamScoreSheetsPDF({
        tournamentName,
        gameCount,
        teams: teamsData,
        includeRank,
        includeSignatures,
        includeStrikes,
        includeTournamentName,
        orientation,
        fontSize,
        filename
      });
    } catch (err) {
      console.error('Download team PDF error:', err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const currentDateStr = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <>
      <div className="fixed inset-0 z-50 bg-[#070d1e]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto no-print">
        <div className={`sf-faceted-card bg-[#0b1633] border border-blue-900/60 rounded-3xl ${orientation === 'landscape' ? 'max-w-5xl' : 'max-w-4xl'} w-full p-5 sm:p-6 shadow-2xl relative my-auto flex flex-col max-h-[92vh] transition-all`}>
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-blue-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-950 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Printer className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base sm:text-lg flex items-center gap-2">
                <span>พิมพ์ใบคะแนนและรายงานสรุปคะแนนประจำทีม</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  Team Score Sheet
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                เอกสารใบคะแนนมาตรฐานสำหรับแต่ละทีม พร้อมรายละเอียดคะแนนทุกเกม สถิติ และช่องลงนามกรรมการ
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-blue-900/40 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Print Configuration Controls */}
        <div className="py-3 border-b border-slate-800/80 space-y-3 shrink-0 text-xs">
          
          {/* Row 1: Team Select, Orientation, and Font Size */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            
            {/* Team Select */}
            <div className="space-y-1">
              <label className="font-bold text-slate-300 block">
                เลือกทีมที่ต้องการพิมพ์:
              </label>
              <div className="relative">
                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 appearance-none pr-8"
                >
                  <option value="all">พิมพ์ทุกทีมทั้งหมด ({calculatedTeams.length} ทีม)</option>
                  {calculatedTeams.map((t, idx) => {
                    const prefix = (t.round || t.lane)
                      ? `[${t.round ? `รอบ ${t.round}` : ''}${t.round && t.lane ? ' ' : ''}${t.lane ? `เลน ${t.lane}` : ''}] `
                      : '';
                    return (
                      <option key={t.id} value={t.id}>
                        #{idx + 1} {prefix}{t.name} ({t.totalScore.toLocaleString()} แต้ม)
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              </div>
            </div>

            {/* Paper Orientation Selector: A4 Landscape (Default) vs A4 Portrait */}
            <div className="space-y-1">
              <label className="font-bold text-slate-300 block flex items-center justify-between">
                <span>แนวกระดาษ (Orientation):</span>
                <span className="text-[10px] text-indigo-400 font-normal">A4 มาตรฐาน</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`py-1.5 px-2 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5 ${
                    orientation === 'landscape'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="A4 แนวนอน (Landscape) - เหมาะสำหรับตารางคะแนนหลายเกม"
                >
                  <span>แนวนอน</span>
                  <span className={`text-[9px] px-1 py-0.2 rounded font-black ${
                    orientation === 'landscape' ? 'bg-indigo-900/60 text-indigo-200' : 'bg-slate-800 text-slate-400'
                  }`}>Default</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`py-1.5 px-2 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5 ${
                    orientation === 'portrait'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="A4 แนวตั้ง (Portrait)"
                >
                  <span>แนวตั้ง</span>
                </button>
              </div>
            </div>

            {/* Font Size Selector: เล็ก (90%) / ปกติ (100%) / ใหญ่ (115%) / Custom 1-300% */}
            <div className="space-y-1">
              <label className="font-bold text-slate-300 block flex items-center justify-between">
                <span>ขนาดตัวอักษร (Font Size):</span>
                <span className="text-[10px] text-indigo-400 font-mono font-bold">
                  {typeof fontSize === 'number' ? `${fontSize}%` : fontSize === 'sm' ? 'เล็ก (90%)' : fontSize === 'lg' ? 'ใหญ่ (115%)' : 'ปกติ (100%)'}
                </span>
              </label>
              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-center">
                  <button
                    type="button"
                    onClick={() => setFontSize(50)}
                    className={`py-1 px-1 rounded-lg font-bold text-[11px] transition ${
                      fontSize === 50 || fontSize === 'sm'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    เล็ก (50%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontSize(100)}
                    className={`py-1 px-1 rounded-lg font-bold text-[11px] transition ${
                      fontSize === 100 || fontSize === 'md'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ปกติ (100%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontSize(200)}
                    className={`py-1 px-1 rounded-lg font-bold text-[11px] transition ${
                      fontSize === 200 || fontSize === 'lg'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ใหญ่ (200%)
                  </button>
                </div>
                
                {/* Custom Number Input & Slider (1% to 300%) */}
                <div className="flex items-center gap-2 px-1">
                  <input
                    type="range"
                    min="1"
                    max="300"
                    value={typeof fontSize === 'number' ? fontSize : (fontSize === 'sm' ? 90 : fontSize === 'lg' ? 115 : 100)}
                    onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-500 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
                    title="ปรับขนาดตัวอักษร 1% - 300%"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min="1"
                      max="300"
                      value={typeof fontSize === 'number' ? fontSize : (fontSize === 'sm' ? 90 : fontSize === 'lg' ? 115 : 100)}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val)) {
                          setFontSize(Math.max(1, Math.min(300, val)));
                        }
                      }}
                      className="w-14 bg-slate-950 border border-slate-700 text-indigo-300 font-bold text-xs rounded-lg px-1.5 py-0.5 text-center focus:outline-none focus:border-indigo-500"
                    />
                    <span className="text-[10px] text-slate-400 font-bold">%</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Row 2: Checkboxes */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-1 text-xs">
            <button
              type="button"
              onClick={() => setIncludeTournamentName(!includeTournamentName)}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white transition font-medium"
            >
              {includeTournamentName ? (
                <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span>แสดงชื่องาน / รายการแข่งขัน</span>
            </button>

            <button
              type="button"
              onClick={() => setIncludeRank(!includeRank)}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white transition font-medium"
            >
              {includeRank ? (
                <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span>แสดงลำดับทีม (ลำดับที่ ...)</span>
            </button>

            <button
              type="button"
              onClick={() => setIncludeSignatures(!includeSignatures)}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white transition font-medium"
            >
              {includeSignatures ? (
                <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span>รวมช่องลงนามกัปตันและกรรมการ</span>
            </button>

            <button
              type="button"
              onClick={() => setIncludeStrikes(!includeStrikes)}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white transition font-medium"
            >
              {includeStrikes ? (
                <CheckSquare className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span>แสดงคะแนน Strike / สไตรค์รวม</span>
            </button>
          </div>

        </div>

        {/* Live Document Preview Area */}
        <div className="flex-1 overflow-y-auto py-3 pr-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>ตัวอย่างเอกสารก่อนพิมพ์ (Preview - {teamsToPrint.length} ใบคะแนน • A4 {orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'}):</span>
            <span className="text-indigo-400 font-normal lowercase">จัดหน้ากระดาษ A4 สวยงามพร้อมพิมพ์</span>
          </div>

          {teamsToPrint.length === 0 ? (
            <div className="p-8 text-center bg-slate-950/60 rounded-2xl border border-slate-800 text-slate-400 text-sm">
              ไม่พบข้อมูลทีมที่เลือก
            </div>
          ) : (
            <div className="space-y-6">
              {teamsToPrint.map((team) => {
                const teamRank = calculatedTeams.findIndex(t => t.id === team.id) + 1;
                const teamPlayers = calculatedPlayers.filter(p => p.teamId === team.id);
                const teamStrikes = teamPlayers.reduce((sum, p) => sum + (p.strikes || 0), 0);

                return (
                  <div 
                    key={team.id}
                    style={{
                      fontSize: `${typeof fontSize === 'number' ? fontSize : fontSize === 'sm' ? 90 : fontSize === 'lg' ? 115 : 100}%`
                    }}
                    className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-200 select-text font-sans transition-all"
                  >
                    {/* Header */}
                    <div className="border-b-2 border-slate-900 pb-4 mb-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-[11px] font-black uppercase tracking-widest text-indigo-700">
                            SF STRIKE BOWL PATTAYA
                          </div>
                          {includeTournamentName && (
                            <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
                              {tournamentName || 'การแข่งขันโบว์ลิ่งกระชับมิตร'}
                            </h1>
                          )}
                          <div className="text-xs font-bold text-slate-600 mt-0.5">
                            ใบบันทึกคะแนนและสรุปผลการแข่งขันประจำทีม (Official Team Score Sheet)
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {includeRank && (
                            <div className="inline-block bg-slate-900 text-white font-black text-xs px-3 py-1 rounded-md mb-1">
                              ลำดับที่ {teamRank} จาก {calculatedTeams.length} ทีม
                            </div>
                          )}
                          <div className="text-[10px] text-slate-500">
                            พิมพ์เมื่อ: {currentDateStr}
                          </div>
                        </div>
                      </div>

                      {/* Team Details Strip */}
                      <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">ชื่อทีม (Team Name):</span>
                          <span className="font-black text-slate-900 text-sm truncate block">
                            {team.name}
                          </span>
                        </div>

                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">รอบ / เลน (Round / Lane):</span>
                          <span className="font-bold text-slate-900">
                            {team.round ? `รอบที่ ${team.round}` : '-'} / {team.lane ? `เลนที่ ${team.lane}` : '-'}
                          </span>
                        </div>

                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">ประเภททีม (Category):</span>
                          <span className="font-bold text-slate-900">
                            {team.genderCategory || 'ทั่วไป'} {team.isFamily ? '(ครอบครัว 👨‍👩‍👧‍👦)' : ''}
                          </span>
                        </div>

                        <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">จำนวนนักกีฬา (Players):</span>
                          <span className="font-bold text-slate-900">
                            {teamPlayers.length} คน
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Players Score Table */}
                    <div className="overflow-x-auto mb-4">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 border-y-2 border-slate-900 text-slate-800 font-bold uppercase text-[11px]">
                            <th className="py-2 px-2 text-center w-8">#</th>
                            <th className="py-2 px-3">ชื่อนักกีฬา (Player Name)</th>
                            <th className="py-2 px-2 text-center w-12">เพศ</th>
                            {Array.from({ length: gameCount }).map((_, gIdx) => (
                              <th key={gIdx} className="py-2 px-2 text-center w-16">
                                เกม {gIdx + 1}
                              </th>
                            ))}
                            {includeStrikes && (
                              <th className="py-2 px-2 text-center w-14 text-amber-700">
                                Strike
                              </th>
                            )}
                            <th className="py-2 px-2 text-center w-14">สูงสุด</th>
                            <th className="py-2 px-2 text-center w-14">AVG</th>
                            <th className="py-2 px-3 text-right w-20 font-black">รวม</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {teamPlayers.length === 0 ? (
                            <tr>
                              <td colSpan={6 + gameCount + (includeStrikes ? 1 : 0)} className="py-4 text-center text-slate-500 italic">
                                ยังไม่มีรายชื่อผู้เล่นในทีมนี้
                              </td>
                            </tr>
                          ) : (
                            teamPlayers.map((player, pIdx) => (
                              <tr key={player.id} className="hover:bg-slate-50">
                                <td className="py-2 px-2 text-center font-bold text-slate-500">
                                  {pIdx + 1}
                                </td>
                                <td className="py-2 px-3 font-bold text-slate-900">
                                  {player.name}
                                </td>
                                <td className="py-2 px-2 text-center text-slate-600">
                                  {player.gender}
                                </td>
                                {Array.from({ length: gameCount }).map((_, gIdx) => {
                                  const score = player.games[gIdx] ?? 0;
                                  return (
                                    <td key={gIdx} className="py-2 px-2 text-center font-mono font-bold text-slate-800 tabular-nums">
                                      {score > 0 ? score : '-'}
                                    </td>
                                  );
                                })}
                                {includeStrikes && (
                                  <td className="py-2 px-2 text-center font-mono font-bold text-amber-700 tabular-nums">
                                    {player.strikes || 0}
                                  </td>
                                )}
                                <td className="py-2 px-2 text-center font-mono text-slate-600 tabular-nums">
                                  {player.maxGameScore || '-'}
                                </td>
                                <td className="py-2 px-2 text-center font-mono text-slate-600 tabular-nums">
                                  {player.avgScore}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-black text-slate-950 text-sm tabular-nums">
                                  {player.totalScore.toLocaleString()}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                        {/* Table Summary Footer */}
                        <tfoot>
                          <tr className="border-t-2 border-b-2 border-slate-900 bg-slate-50 font-black">
                            <td colSpan={3} className="py-2.5 px-3 text-right font-black uppercase">
                              คะแนนรวมของทีม (Team Total):
                            </td>
                            {Array.from({ length: gameCount }).map((_, gIdx) => {
                              const colSum = teamPlayers.reduce((s, p) => s + (p.games[gIdx] || 0), 0);
                              return (
                                <td key={gIdx} className="py-2.5 px-2 text-center font-mono text-slate-900 tabular-nums">
                                  {colSum > 0 ? colSum : '-'}
                                </td>
                              );
                            })}
                            {includeStrikes && (
                              <td className="py-2.5 px-2 text-center font-mono text-amber-800 tabular-nums">
                                {teamStrikes}
                              </td>
                            )}
                            <td className="py-2.5 px-2 text-center font-mono text-slate-700 text-[11px]">
                              -
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono text-slate-800 tabular-nums">
                              {team.avgScore}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-900 tabular-nums font-black">
                              {team.totalScore.toLocaleString()}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* Bottom Section: Summary Callout and Signatures */}
                    {orientation === 'landscape' ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start mb-3">
                        <div className={`grid ${includeStrikes ? 'grid-cols-3' : 'grid-cols-2'} gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-center`}>
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold block">คะแนนรวมทั้งทีม</span>
                            <span className="text-xs font-bold text-slate-950 tabular-nums">{team.totalScore.toLocaleString()}</span>
                            <span className="text-[9px] text-slate-500 ml-1">แต้ม</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold block">ค่าเฉลี่ยทีม (AVG)</span>
                            <span className="text-xs font-bold text-slate-950 tabular-nums">{team.avgScore}</span>
                            <span className="text-[9px] text-slate-500 ml-1">/ คน</span>
                          </div>
                          {includeStrikes && (
                            <div>
                              <span className="text-[9px] text-slate-500 uppercase font-bold block">สไตรค์รวม</span>
                              <span className="text-xs font-bold text-amber-700 tabular-nums">{teamStrikes}</span>
                              <span className="text-[9px] text-slate-500 ml-1">ครั้ง</span>
                            </div>
                          )}
                        </div>

                        {includeSignatures && (
                          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                            <div className="grid grid-cols-2 gap-4 text-xs text-slate-700">
                              <div className="text-center pt-4 border-t border-slate-400">
                                <div className="font-bold text-[10px]">ลงชื่อ ......................................</div>
                                <div className="text-[9px] text-slate-600 mt-0.5">( กัปตันทีม / ตัวแทน )</div>
                              </div>
                              <div className="text-center pt-4 border-t border-slate-400">
                                <div className="font-bold text-[10px]">ลงชื่อ ......................................</div>
                                <div className="text-[9px] text-slate-600 mt-0.5">( กรรมการผู้ตัดสิน )</div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* Team Summary Callout */}
                        <div className={`grid ${includeStrikes ? 'grid-cols-3' : 'grid-cols-2'} gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-center mb-5`}>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-bold block">คะแนนรวมทั้งทีม</span>
                            <span className="text-xl font-black text-slate-950 tabular-nums">{team.totalScore.toLocaleString()}</span>
                            <span className="text-[10px] text-slate-500 ml-1">แต้ม</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase font-bold block">ค่าเฉลี่ยทีม (AVG)</span>
                            <span className="text-xl font-black text-slate-950 tabular-nums">{team.avgScore}</span>
                            <span className="text-[10px] text-slate-500 ml-1">/ ผู้เล่น</span>
                          </div>
                          {includeStrikes && (
                            <div>
                              <span className="text-[10px] text-slate-500 uppercase font-bold block">สไตรค์รวม (Strikes)</span>
                              <span className="text-xl font-black text-amber-700 tabular-nums">{teamStrikes}</span>
                              <span className="text-[10px] text-slate-500 ml-1">ครั้ง</span>
                            </div>
                          )}
                        </div>

                        {/* Signature Blocks */}
                        {includeSignatures && (
                          <div className="pt-4 border-t border-dashed border-slate-300 grid grid-cols-2 gap-8 text-xs text-slate-700">
                            <div className="text-center pt-8 border-t border-slate-400">
                              <div className="font-bold">ลงชื่อ ...........................................................</div>
                              <div className="text-[11px] text-slate-600 mt-1">( กัปตันทีม / ตัวแทนทีม )</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">วันที่ ........ / ........ / ................</div>
                            </div>

                            <div className="text-center pt-8 border-t border-slate-400">
                              <div className="font-bold">ลงชื่อ ...........................................................</div>
                              <div className="text-[11px] text-slate-600 mt-1">( กรรมการ / เจ้าหน้าที่บันทึกคะแนน )</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">วันที่ ........ / ........ / ................</div>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Action Bar */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-400 hidden sm:block">
            <span>ส่งออกกระดาษ <strong>A4 {orientation === 'landscape' ? 'แนวนอน (Landscape)' : 'แนวตั้ง (Portrait)'}</strong> • ขนาดอักษร: {fontSize === 'sm' ? 'เล็ก' : fontSize === 'lg' ? 'ใหญ่' : 'ปกติ'}</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold"
            >
              ยกเลิก
            </button>

            <button
              type="button"
              disabled={teamsToPrint.length === 0 || isGeneratingPDF}
              onClick={handleDownloadPDF}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-600/20 transition active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
              title="ดาวน์โหลดใบคะแนนเป็นไฟล์ PDF (.pdf) บันทึกลงเครื่อง"
            >
              {isGeneratingPDF ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>กำลังสร้าง PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>ดาวน์โหลด PDF ({orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'})</span>
                </>
              )}
            </button>

            <button
              onClick={handlePrint}
              disabled={teamsToPrint.length === 0}
              className="flex items-center justify-center gap-2 px-4.5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
            >
              <Printer className="w-4 h-4" />
              <span>สั่งพิมพ์ ({teamsToPrint.length} ใบ • {orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'})</span>
            </button>
          </div>
        </div>

      </div>
    </div>

    {/* Dedicated Container for Native Print Styling mounted directly to document.body */}
    {typeof document !== 'undefined' && createPortal(
      <div id="team-scores-print-container" className="print-team-sheets-container">
        {teamsToPrint.map((team) => {
          const teamRank = calculatedTeams.findIndex(t => t.id === team.id) + 1;
          const teamPlayers = calculatedPlayers.filter(p => p.teamId === team.id);
          const teamStrikes = teamPlayers.reduce((sum, p) => sum + (p.strikes || 0), 0);

          return (
            <div 
              key={team.id}
              className="team-sheet-page bg-white text-slate-950 font-sans"
            >
              {/* Header */}
              <div className="border-b-2 border-black pb-3 mb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-black uppercase tracking-widest text-indigo-800">
                      SF STRIKE BOWL PATTAYA
                    </div>
                    {includeTournamentName && (
                      <h1 className="text-xl font-black text-black">
                        {tournamentName || 'การแข่งขันโบว์ลิ่งกระชับมิตร'}
                      </h1>
                    )}
                    <div className="text-xs font-bold text-slate-700">
                      ใบบันทึกคะแนนและสรุปผลการแข่งขันประจำทีม (Official Team Score Sheet)
                    </div>
                  </div>

                  <div className="text-right">
                    {includeRank && (
                      <div className="border border-black font-black text-xs px-2.5 py-1 mb-1 inline-block">
                        ลำดับที่ {teamRank} จาก {calculatedTeams.length} ทีม
                      </div>
                    )}
                    <div className="text-[10px] text-slate-600">
                      พิมพ์เมื่อ: {currentDateStr}
                    </div>
                  </div>
                </div>

                {/* Team Info Strip */}
                <div className="mt-3 pt-2 border-t border-slate-300 grid grid-cols-4 gap-2 text-xs">
                  <div className="p-1.5 border border-slate-300 rounded">
                    <span className="text-[10px] text-slate-600 block">ชื่อทีม:</span>
                    <span className="font-black text-black text-sm block">
                      {team.name}
                    </span>
                  </div>

                  <div className="p-1.5 border border-slate-300 rounded">
                    <span className="text-[10px] text-slate-600 block">รอบ / เลน:</span>
                    <span className="font-bold text-black">
                      {team.round ? `รอบที่ ${team.round}` : '-'} / {team.lane ? `เลนที่ ${team.lane}` : '-'}
                    </span>
                  </div>

                  <div className="p-1.5 border border-slate-300 rounded">
                    <span className="text-[10px] text-slate-600 block">ประเภททีม:</span>
                    <span className="font-bold text-black">
                      {team.genderCategory || 'ทั่วไป'} {team.isFamily ? '(ครอบครัว)' : ''}
                    </span>
                  </div>

                  <div className="p-1.5 border border-slate-300 rounded">
                    <span className="text-[10px] text-slate-600 block">จำนวนนักกีฬา:</span>
                    <span className="font-bold text-black">
                      {teamPlayers.length} คน
                    </span>
                  </div>
                </div>
              </div>

              {/* Player Score Table */}
              <table className="w-full text-left border-collapse text-xs mb-3">
                <thead>
                  <tr className="border-y-2 border-black bg-slate-100 font-bold uppercase text-[11px]">
                    <th className="py-1.5 px-2 text-center w-8 border border-slate-400">#</th>
                    <th className="py-1.5 px-3 border border-slate-400">ชื่อนักกีฬา (Player Name)</th>
                    <th className="py-1.5 px-2 text-center w-12 border border-slate-400">เพศ</th>
                    {Array.from({ length: gameCount }).map((_, gIdx) => (
                      <th key={gIdx} className="py-1.5 px-2 text-center w-16 border border-slate-400">
                        เกม {gIdx + 1}
                      </th>
                    ))}
                    {includeStrikes && (
                      <th className="py-1.5 px-2 text-center w-14 border border-slate-400">
                        Strike
                      </th>
                    )}
                    <th className="py-1.5 px-2 text-center w-14 border border-slate-400">สูงสุด</th>
                    <th className="py-1.5 px-2 text-center w-14 border border-slate-400">AVG</th>
                    <th className="py-1.5 px-3 text-right w-20 border border-slate-400 font-black">รวม</th>
                  </tr>
                </thead>
                <tbody>
                  {teamPlayers.length === 0 ? (
                    <tr>
                      <td colSpan={6 + gameCount + (includeStrikes ? 1 : 0)} className="py-4 text-center border border-slate-300 text-slate-500 italic">
                        ยังไม่มีรายชื่อผู้เล่นในทีมนี้
                      </td>
                    </tr>
                  ) : (
                    teamPlayers.map((player, pIdx) => (
                      <tr key={player.id}>
                        <td className="py-1.5 px-2 text-center font-bold border border-slate-300">
                          {pIdx + 1}
                        </td>
                        <td className="py-1.5 px-3 font-bold border border-slate-300">
                          {player.name}
                        </td>
                        <td className="py-1.5 px-2 text-center border border-slate-300">
                          {player.gender}
                        </td>
                        {Array.from({ length: gameCount }).map((_, gIdx) => {
                          const score = player.games[gIdx] ?? 0;
                          return (
                            <td key={gIdx} className="py-1.5 px-2 text-center font-bold border border-slate-300">
                              {score > 0 ? score : '-'}
                            </td>
                          );
                        })}
                        {includeStrikes && (
                          <td className="py-1.5 px-2 text-center font-bold border border-slate-300">
                            {player.strikes || 0}
                          </td>
                        )}
                        <td className="py-1.5 px-2 text-center border border-slate-300">
                          {player.maxGameScore || '-'}
                        </td>
                        <td className="py-1.5 px-2 text-center border border-slate-300">
                          {player.avgScore}
                        </td>
                        <td className="py-1.5 px-3 text-right font-black border border-slate-300">
                          {player.totalScore.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-b-2 border-black bg-slate-100 font-black">
                    <td colSpan={3} className="py-2 px-3 text-right uppercase border border-slate-400">
                      คะแนนรวมของทีม:
                    </td>
                    {Array.from({ length: gameCount }).map((_, gIdx) => {
                      const colSum = teamPlayers.reduce((s, p) => s + (p.games[gIdx] || 0), 0);
                      return (
                        <td key={gIdx} className="py-2 px-2 text-center border border-slate-400 font-black">
                          {colSum > 0 ? colSum : '-'}
                        </td>
                      );
                    })}
                    {includeStrikes && (
                      <td className="py-2 px-2 text-center border border-slate-400 font-black">
                        {teamStrikes}
                      </td>
                    )}
                    <td className="py-2 px-2 text-center border border-slate-400">-</td>
                    <td className="py-2 px-2 text-center border border-slate-400 font-black">{team.avgScore}</td>
                    <td className="py-2 px-3 text-right border border-slate-400 font-black text-xs">
                      {team.totalScore.toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>

              {/* Team Summary Callout */}
              <div className={`grid ${includeStrikes ? 'grid-cols-3' : 'grid-cols-2'} gap-2 p-2 border border-slate-300 rounded text-center mb-6 bg-slate-50`}>
                <div>
                  <span className="text-[10px] text-slate-600 uppercase font-bold block">คะแนนรวมทั้งทีม</span>
                  <span className="text-xs font-bold text-black">{team.totalScore.toLocaleString()} แต้ม</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-600 uppercase font-bold block">ค่าเฉลี่ยทีม (AVG)</span>
                  <span className="text-xs font-bold text-black">{team.avgScore} / คน</span>
                </div>
                {includeStrikes && (
                  <div>
                    <span className="text-[10px] text-slate-600 uppercase font-bold block">สไตรค์รวม</span>
                    <span className="text-xs font-bold text-black">{teamStrikes} ครั้ง</span>
                  </div>
                )}
              </div>

              {/* Signatures */}
              {includeSignatures && (
                <div className="pt-6 mt-6 border-t border-dashed border-slate-400 grid grid-cols-2 gap-8 text-xs text-slate-800">
                  <div className="text-center pt-8 border-t border-slate-400">
                    <div className="font-bold">ลงชื่อ ...........................................................</div>
                    <div className="text-[11px] text-slate-700 mt-1">( กัปตันทีม / ตัวแทนทีม )</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">วันที่ ........ / ........ / ................</div>
                  </div>

                  <div className="text-center pt-8 border-t border-slate-400">
                    <div className="font-bold">ลงชื่อ ...........................................................</div>
                    <div className="text-[11px] text-slate-700 mt-1">( กรรมการ / เจ้าหน้าที่บันทึกคะแนน )</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">วันที่ ........ / ........ / ................</div>
                  </div>
                </div>
              )}

            </div>
          );
        })}
      </div>,
      document.body
    )}
  </>
  );
};
