/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Team, 
  CalculatedPlayer, 
  Gender,
  TeamCategory 
} from '../types/bowling';
import { 
  X, 
  Shield, 
  User, 
  Download, 
  Upload, 
  FileSpreadsheet, 
  FileCode, 
  FileText,
  AlertTriangle,
  Link2,
  Check,
  ExternalLink,
  Loader2
} from 'lucide-react';

import { PrintOrientation, PrintFontSize, triggerBrowserPrint } from '../utils/downloadHelper';

/* --- TEAM MODAL --- */
interface TeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    name: string,
    teamId?: string,
    isFamily?: boolean,
    genderCategory?: TeamCategory,
    round?: number,
    lane?: number
  ) => void;
  teamToEdit: Team | null;
}

export const TeamModal: React.FC<TeamModalProps> = ({
  isOpen,
  onClose,
  onSave,
  teamToEdit
}) => {
  const [name, setName] = useState('');
  const [roundStr, setRoundStr] = useState('');
  const [laneStr, setLaneStr] = useState('');
  const [isFamily, setIsFamily] = useState(false);
  const [genderCategory, setGenderCategory] = useState<TeamCategory>('ทั่วไป');

  useEffect(() => {
    if (teamToEdit) {
      setName(teamToEdit.name);
      setRoundStr(teamToEdit.round !== undefined && teamToEdit.round > 0 ? String(teamToEdit.round) : '');
      setLaneStr(teamToEdit.lane !== undefined && teamToEdit.lane > 0 ? String(teamToEdit.lane) : '');
      setIsFamily(!!teamToEdit.isFamily);
      setGenderCategory(teamToEdit.genderCategory || 'ทั่วไป');
    } else {
      setName('');
      setRoundStr('');
      setLaneStr('');
      setIsFamily(false);
      setGenderCategory('ทั่วไป');
    }
  }, [teamToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedRound = roundStr.trim() !== '' ? parseInt(roundStr, 10) : undefined;
    const parsedLane = laneStr.trim() !== '' ? parseInt(laneStr, 10) : undefined;
    const validRound = parsedRound !== undefined && !isNaN(parsedRound) && parsedRound > 0 ? parsedRound : undefined;
    const validLane = parsedLane !== undefined && !isNaN(parsedLane) && parsedLane > 0 ? parsedLane : undefined;

    onSave(name.trim(), teamToEdit?.id, isFamily, genderCategory, validRound, validLane);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#070d1e]/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="sf-faceted-card bg-[#0b1633] border border-blue-900/60 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-blue-900/40 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-blue-950 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">
              {teamToEdit ? 'แก้ไขข้อมูลทีม' : 'เพิ่มทีมใหม่'}
            </h3>
            <p className="text-xs text-slate-400">กรอกชื่อทีม รอบแข่งขัน เลน และประเภททีม</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              ชื่อทีม (Team Name)
            </label>
            <input
              type="text"
              autoFocus
              required
              placeholder="เช่น ทีม พินพิฆาต (Strike Kings)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                รอบที่ (Round)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="เช่น 1"
                value={roundStr}
                onChange={(e) => setRoundStr(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                เลนที่ (Lane)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="เช่น 5"
                value={laneStr}
                onChange={(e) => setLaneStr(e.target.value.replace(/[^0-9]/g, ''))}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              ประเภททีม (Team Category สำหรับรางวัลทีมชาย/ทีมหญิง)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setGenderCategory('ทั่วไป')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  genderCategory === 'ทั่วไป'
                    ? 'border-indigo-500 bg-indigo-600/30 text-indigo-300 shadow-md shadow-indigo-500/20'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>ทั่วไป/ผสม</span>
              </button>
              <button
                type="button"
                onClick={() => setGenderCategory('ชาย')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  genderCategory === 'ชาย'
                    ? 'border-cyan-500 bg-cyan-600/30 text-cyan-300 shadow-md shadow-cyan-500/20'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>ทีมชาย ♂</span>
              </button>
              <button
                type="button"
                onClick={() => setGenderCategory('หญิง')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  genderCategory === 'หญิง'
                    ? 'border-pink-500 bg-pink-600/30 text-pink-300 shadow-md shadow-pink-500/20'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>ทีมหญิง ♀</span>
              </button>
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-pink-500/30 bg-pink-950/20 hover:bg-pink-950/30 cursor-pointer transition select-none group">
            <input
              type="checkbox"
              checked={isFamily}
              onChange={(e) => setIsFamily(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-pink-400 text-pink-600 focus:ring-pink-500 bg-slate-950 cursor-pointer"
            />
            <div className="flex-1">
              <div className="text-white text-xs font-bold flex items-center gap-2">
                <span className="text-sm">👨‍👩‍👧‍👦</span>
                <span>ทีมครอบครัว (Family Team)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                ติ๊กเลือกหากเป็นทีมประเภทครอบครัว เพื่อร่วมจัดอันดับและชิงรางวัล <strong className="text-pink-300">"ทีมครอบครัว"</strong>
              </p>
            </div>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-900/40 transition"
            >
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* --- PLAYER MODAL --- */
interface PlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (teamId: string, name: string, gender: Gender, playerId?: string, strikes?: number) => void;
  teamId: string;
  playerToEdit: CalculatedPlayer | null;
}

export const PlayerModal: React.FC<PlayerModalProps> = ({
  isOpen,
  onClose,
  onSave,
  teamId,
  playerToEdit
}) => {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('ชาย');
  const [strikes, setStrikes] = useState<number>(0);

  useEffect(() => {
    if (playerToEdit) {
      setName(playerToEdit.name);
      setGender(playerToEdit.gender);
      setStrikes(playerToEdit.strikes || 0);
    } else {
      setName('');
      setGender('ชาย');
      setStrikes(0);
    }
  }, [playerToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(teamId, name.trim(), gender, playerToEdit?.id, strikes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#070d1e]/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="sf-faceted-card bg-[#0b1633] border border-blue-900/60 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-blue-900/40 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-blue-950 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">
              {playerToEdit ? 'แก้ไขข้อมูลผู้เล่น' : 'เพิ่มผู้เล่นใหม่'}
            </h3>
            <p className="text-xs text-slate-400">กรอกชื่อและเลือกเพศของนักกีฬา</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              ชื่อผู้เล่น (Player Name)
            </label>
            <input
              type="text"
              autoFocus
              required
              placeholder="เช่น สมชาย นักโยนสายฟ้า"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              เพศ (Gender)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setGender('ชาย')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  gender === 'ชาย'
                    ? 'border-cyan-500 bg-cyan-950/50 text-cyan-300 shadow-md shadow-cyan-500/10'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>👨</span>
                <span>ชาย</span>
              </button>

              <button
                type="button"
                onClick={() => setGender('หญิง')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  gender === 'หญิง'
                    ? 'border-pink-500 bg-pink-950/50 text-pink-300 shadow-md shadow-pink-500/10'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>👩</span>
                <span>หญิง</span>
              </button>

              <button
                type="button"
                onClick={() => setGender('ไม่ระบุ')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  gender === 'ไม่ระบุ'
                    ? 'border-purple-500 bg-purple-950/50 text-purple-300 shadow-md shadow-purple-500/10'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>👤</span>
                <span>ไม่ระบุ</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="text-amber-400 font-bold">⚡</span>
                <span>จำนวน Strike สะสม</span>
              </span>
            </label>
            <input
              type="number"
              min={0}
              max={150}
              placeholder="0"
              value={strikes > 0 ? strikes : ''}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                setStrikes(isNaN(val) ? 0 : Math.max(0, val));
              }}
              className="w-full px-4 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-sm text-amber-400 placeholder-slate-500 focus:outline-none focus:border-amber-500 font-bold"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-900/40 transition"
            >
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* --- EXPORT / IMPORT MODAL --- */
interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onExportPDF?: (orientation: PrintOrientation, fontSize: PrintFontSize) => void;
  onImportJSON: (jsonStr: string) => void;
  isViewerMode?: boolean;
}

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  isOpen,
  onClose,
  onExportCSV,
  onExportJSON,
  onExportPDF,
  onImportJSON,
  isViewerMode = false
}) => {
  const [importText, setImportText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [orientation, setOrientation] = useState<PrintOrientation>('landscape');
  const [fontSize, setFontSize] = useState<PrintFontSize>('md');

  if (!isOpen) return null;

  const handleExportPDFClick = async () => {
    if (onExportPDF) {
      setIsExportingPDF(true);
      try {
        await onExportPDF(orientation, fontSize);
      } catch (err) {
        console.error('PDF export error:', err);
      } finally {
        setIsExportingPDF(false);
      }
    } else {
      onClose();
      try {
        triggerBrowserPrint({ orientation, fontSize });
      } catch (e) {
        console.warn('Print error:', e);
      }
    }
  };

  const handleImportSubmit = () => {
    try {
      if (!importText.trim()) return;
      onImportJSON(importText.trim());
      onClose();
    } catch (err) {
      setErrorMsg('รูปแบบ JSON ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setImportText(text);
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="font-bold text-white text-lg mb-1">
          {isViewerMode ? 'บันทึก & ส่งออกไฟล์คะแนน' : 'นำเข้า & ส่งออกข้อมูลการแข่งขัน'}
        </h3>
        <p className="text-xs text-slate-400 mb-5">
          {isViewerMode 
            ? 'บันทึกไฟล์คะแนนการแข่งขันเป็น PDF, CSV หรือ JSON เก็บไว้ในเครื่อง'
            : 'สำรองข้อมูลทัวร์นาเมนต์หรือส่งออกเป็นไฟล์ PDF / CSV สำหรับนำไปใช้งาน'}
        </p>

        <div className="space-y-4">
          
          {/* PDF Options: Orientation and Font Size */}
          <div className="bg-slate-950 border border-slate-800 p-3 rounded-2xl space-y-2.5">
            <div className="text-[11px] font-bold text-slate-300 flex items-center justify-between">
              <span>ตั้งค่า PDF (แนวกระดาษและขนาดตัวอักษร):</span>
              <span className="text-[10px] text-indigo-400 font-normal">มีผลเมื่อดาวน์โหลด PDF</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {/* Orientation */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 block font-semibold">แนวกระดาษ (Orientation):</span>
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setOrientation('landscape')}
                    className={`py-1.5 px-2 rounded-lg font-bold transition text-center ${
                      orientation === 'landscape' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    แนวนอน
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrientation('portrait')}
                    className={`py-1.5 px-2 rounded-lg font-bold transition text-center ${
                      orientation === 'portrait' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    แนวตั้ง
                  </button>
                </div>
              </div>

              {/* Font Size */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 block font-semibold">ขนาดตัวอักษร (Font Size):</span>
                <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-center">
                  <button
                    type="button"
                    onClick={() => setFontSize('sm')}
                    className={`py-1.5 rounded-lg font-bold transition ${
                      fontSize === 'sm' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    เล็ก (90%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontSize('md')}
                    className={`py-1.5 rounded-lg font-bold transition ${
                      fontSize === 'md' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ปกติ
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontSize('lg')}
                    className={`py-1.5 rounded-lg font-bold transition ${
                      fontSize === 'lg' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ใหญ่ (115%)
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Export Buttons */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              บันทึก / ส่งออกข้อมูล (เลือกรูปแบบไฟล์ดาวน์โหลด)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Export as PDF */}
              <button
                type="button"
                disabled={isExportingPDF}
                onClick={handleExportPDFClick}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-rose-500/50 rounded-2xl flex flex-col justify-between gap-2 transition text-left group disabled:opacity-60"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    {isExportingPDF ? <Loader2 className="w-4 h-4 animate-spin text-rose-400" /> : <FileText className="w-4 h-4" />}
                  </div>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    PDF
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-white">
                    {isExportingPDF ? 'กำลังสร้าง PDF...' : 'ส่งออกเป็น PDF'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">รายงานสรุปคะแนนทัวร์นาเมนต์</div>
                </div>
              </button>

              {/* Export as CSV */}
              <button
                onClick={onExportCSV}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-2xl flex flex-col justify-between gap-2 transition text-left group"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    CSV
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-white">ส่งออกเป็น CSV</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">สำหรับ Excel / Sheets</div>
                </div>
              </button>

              {/* Export as JSON */}
              <button
                onClick={onExportJSON}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 rounded-2xl flex flex-col justify-between gap-2 transition text-left group"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    <FileCode className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    JSON
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-white">ส่งออกเป็น JSON</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">สำรองข้อมูลทั้งหมด</div>
                </div>
              </button>
            </div>
          </div>

          {/* Import JSON - Only in Admin Mode */}
          {!isViewerMode ? (
            <div className="pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-300">
                  นำเข้าข้อมูล JSON (Import Backup)
                </label>
                <label className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  <span>เลือกไฟล์ .json</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={4}
                placeholder="วางโค้ด JSON ที่ได้จากการสำรองข้อมูลที่นี่..."
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setErrorMsg('');
                }}
                className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
              />

              {errorMsg && (
                <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{errorMsg}</span>
                </p>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
              <Shield className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>ในโหมดสำหรับผู้ชม ปิดการนำเข้าข้อมูลเพื่อป้องกันการเขียนทับ</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl"
            >
              ปิด
            </button>
            {!isViewerMode && (
              <button
                onClick={handleImportSubmit}
                disabled={!importText.trim()}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30 transition"
              >
                นำเข้าข้อมูล
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

/* --- SHARE VIEWER LINK MODAL --- */
interface ShareViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentName: string;
  teams: Team[];
  gameCount: number;
  awardRule: string;
}

export const ShareViewerModal: React.FC<ShareViewerModalProps> = ({
  isOpen,
  onClose,
  tournamentName,
  teams,
  gameCount,
  awardRule
}) => {
  const [copied, setCopied] = useState<string | null>(null);

  if (!isOpen) return null;

  const origin = window.location.origin;
  const pathname = window.location.pathname;
  const liveViewerUrl = `${origin}${pathname}?mode=view`;

  const createSnapshotUrl = () => {
    try {
      const payload = {
        name: tournamentName,
        teams,
        gameCount,
        awardRule,
        ts: Date.now()
      };
      const jsonStr = JSON.stringify(payload);
      const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
      return `${origin}${pathname}?mode=view#data=${b64}`;
    } catch {
      return liveViewerUrl;
    }
  };

  const snapshotUrl = createSnapshotUrl();

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 p-[2px] shadow-lg shadow-indigo-500/20 shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-blue-400">
              <Link2 className="w-6 h-6" />
            </div>
          </div>
          <div>
            <h3 className="font-bold text-white text-lg flex items-center gap-2">
              <span>สร้างลิงก์สำหรับผู้ชม (Viewer Link)</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                ดูอย่างเดียว
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              แชร์ลิงก์ให้ผู้ร่วมงานหรือกองเชียร์ดูผลคะแนนแบบเรียลไทม์ โดยไม่สามารถแก้ไขข้อมูลได้
            </p>
          </div>
        </div>

        {/* Permissions Summary Card */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 mb-5">
          <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-blue-400" />
            <span>สิทธิ์ของผู้ถือลิงก์นี้:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-center gap-2 text-emerald-400">
              <span>✓</span>
              <span className="text-slate-300">ดูคะแนนและอันดับแบบสด</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span>✓</span>
              <span className="text-slate-300">เปิดโหมดจอทีวี (TV Presentation)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span>✓</span>
              <span className="text-slate-300">พิมพ์รายงานใบคะแนน (Print)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span>✓</span>
              <span className="text-slate-300">บันทึกไฟล์ (Export PDF / CSV / JSON)</span>
            </div>
            <div className="flex items-center gap-2 text-rose-400 sm:col-span-2 pt-1 border-t border-slate-800/80">
              <span>✕</span>
              <span className="text-rose-300 font-medium">ล็อคห้ามแก้ไขคะแนน ลบ หรือเพิ่มทีม/ผู้เล่นโดยเด็ดขาด</span>
            </div>
          </div>
        </div>

        {/* Link 1: Standard Live Viewer Link */}
        <div className="space-y-4 mb-6">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                1. ลิงก์สำหรับผู้ชม (Live Sync Link)
              </label>
              <span className="text-[10px] text-slate-400">เหมาะสำหรับเปิดในเครื่องหรือเครือข่ายเดียวกัน</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-700/80 rounded-xl p-1.5 pl-3">
              <input
                type="text"
                readOnly
                value={liveViewerUrl}
                className="bg-transparent text-xs text-blue-300 font-mono w-full focus:outline-none select-all"
              />
              <button
                type="button"
                onClick={() => handleCopy(liveViewerUrl, 'live')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition flex items-center gap-1.5 ${
                  copied === 'live'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <span>{copied === 'live' ? '✓ คัดลอกแล้ว!' : 'คัดลอกลิงก์'}</span>
              </button>
            </div>
          </div>

          {/* Link 2: Snapshot Link with Embedded Data */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                2. ลิงก์พร้อมข้อมูลล่าสุด (Snapshot Link)
              </label>
              <span className="text-[10px] text-amber-400 font-medium">เปิดดูได้ทุกมือถือ/คอมฯ นอกเครือข่าย</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-700/80 rounded-xl p-1.5 pl-3">
              <input
                type="text"
                readOnly
                value={snapshotUrl}
                className="bg-transparent text-xs text-amber-300 font-mono w-full focus:outline-none select-all truncate"
              />
              <button
                type="button"
                onClick={() => handleCopy(snapshotUrl, 'snapshot')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition flex items-center gap-1.5 ${
                  copied === 'snapshot'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-600 hover:bg-amber-500 text-slate-950 font-black'
                }`}
              >
                <span>{copied === 'snapshot' ? '✓ คัดลอกแล้ว!' : 'คัดลอกลิงก์'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <a
            href={liveViewerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-400 hover:text-blue-300 font-medium underline flex items-center gap-1"
          >
            <span>เปิดทดสอบดูมุมมองผู้ชม (แท็บใหม่) ↗</span>
          </a>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition"
          >
            ปิด
          </button>
        </div>

      </div>
    </div>
  );
};
