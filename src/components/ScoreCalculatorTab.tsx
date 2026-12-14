/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  Flame, 
  Target, 
  RotateCcw, 
  Sparkles, 
  Shuffle, 
  Printer, 
  Copy, 
  Check, 
  HelpCircle, 
  Sliders,
  Layers,
  Info,
  Keyboard,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronLeft,
  X,
  FileText,
  Loader2,
  Download
} from 'lucide-react';
import { 
  downloadScoreSheetPDF, 
  triggerBrowserPrint, 
  PrintOrientation, 
  PrintFontSize 
} from '../utils/downloadHelper';
import { 
  CalculatorMode, 
  EvenOddRuleBasis, 
  calculateBowlingGame, 
  evaluateEvenOddRoll 
} from '../utils/bowlingEngine';

export const ScoreCalculatorTab: React.FC = () => {
  // Mode: Standard vs Even Strike Odd Spare
  const [mode, setMode] = useState<CalculatorMode>('standard');
  const [evenOddBasis, setEvenOddBasis] = useState<EvenOddRuleBasis>('pins-down'); // Default: พินที่ล้ม (Pins Down)

  // Toggle Pin Keypad visibility (Default: Hidden / false)
  const [showKeypad, setShowKeypad] = useState<boolean>(false);

  // Selected/Expanded Frame for detailed calculation explanation (เมื่อกดช่องเฟรม จะขยายดูคำอธิบายการคำนวนคะแนนได้)
  const [expandedFrameIndex, setExpandedFrameIndex] = useState<number | null>(null);

  // 10 Frames input state: Frames 1-9: max 2 rolls, Frame 10: max 3 rolls
  const [framesInput, setFramesInput] = useState<(number | null)[][]>(() => 
    Array.from({ length: 10 }, (_, i) => i === 9 ? [null, null, null] : [null, null])
  );

  // Active cursor for input focus
  const [activeFrame, setActiveFrame] = useState<number>(0); // 0 to 9
  const [activeRoll, setActiveRoll] = useState<number>(0);   // 0, 1, or 2 (in F10)
  const [copied, setCopied] = useState<boolean>(false);
  const [showRuleInfo, setShowRuleInfo] = useState<boolean>(false);

  // Calculate scores using the engine
  const gameScore = useMemo(() => {
    return calculateBowlingGame(framesInput, mode, evenOddBasis);
  }, [framesInput, mode, evenOddBasis]);

  // Expanded frame details
  const expandedFrame = expandedFrameIndex !== null ? gameScore.frames[expandedFrameIndex] : null;

  const expandedRollDescription = useMemo(() => {
    if (!expandedFrame) return '';
    const fIdx = expandedFrame.frameNumber - 1;
    const isTenth = fIdx === 9;
    const r1 = expandedFrame.rolls[0];
    const r2 = expandedFrame.rolls[1];
    const r3 = isTenth ? expandedFrame.rolls[2] : null;

    if (!isTenth) {
      if (expandedFrame.isStrike) {
        if (mode === 'even-odd') {
          return `โยนลูกแรกได้ ${r1} พิน ➔ ได้ สไตรค์ (X)`;
        }
        return 'โยนลูกแรกล้มหมด 10 พิน (สไตรค์ X)';
      }
      if (expandedFrame.isSpare) {
        if (mode === 'even-odd') {
          return `โยนลูกแรกได้ ${r1} พิน ➔ ได้ สแปร์ (/)`;
        }
        return `ลูกแรก ${r1 ?? 0} พิน + ลูกสอง ${r2 ?? 0} พิน = สแปร์ (/)`;
      }
      if (expandedFrame.isOpen) {
        return `ลูกแรก ${r1 ?? 0} พิน + ลูกสอง ${r2 ?? 0} พิน = ${(r1 ?? 0) + (r2 ?? 0)} พิน`;
      }
      return r1 !== null ? `โยนลูกแรกได้ ${r1} พิน (รอโยนลูกสอง)` : 'ยังไม่มีการกรอกคะแนน';
    } else {
      const r1Str = r1 !== null ? (r1 === 10 ? 'X' : String(r1)) : '-';
      const r2Str = r2 !== null ? (r2 === 10 ? 'X' : (r1 !== 10 && (r1 ?? 0) + r2 === 10 ? '/' : String(r2))) : '-';
      const r3Str = r3 !== null ? (r3 === 10 ? 'X' : (r2 !== 10 && (r2 ?? 0) + r3 === 10 ? '/' : String(r3))) : '-';
      return `ลูก 1: ${r1Str} | ลูก 2: ${r2Str} | ลูก 3: ${r3Str}`;
    }
  }, [expandedFrame, mode]);

  const expandedBonusDescription = useMemo(() => {
    if (!expandedFrame) return '';
    const fIdx = expandedFrame.frameNumber - 1;
    const isTenth = fIdx === 9;

    if (!isTenth) {
      if (expandedFrame.isStrike) {
        if (expandedFrame.frameScore !== null) {
          const bonus = expandedFrame.frameScore - 10;
          return `+ โบนัส 2 ครั้งถัดไป: ${bonus} แต้ม (10 + ${bonus} = ${expandedFrame.frameScore} แต้ม)`;
        }
        return 'รอผลคะแนนโบนัสจากการโยน 2 ครั้งถัดไป';
      }
      if (expandedFrame.isSpare) {
        if (expandedFrame.frameScore !== null) {
          const bonus = expandedFrame.frameScore - 10;
          return `+ โบนัส 1 ครั้งถัดไป: ${bonus} แต้ม (10 + ${bonus} = ${expandedFrame.frameScore} แต้ม)`;
        }
        return 'รอผลคะแนนโบนัสจากการโยน 1 ครั้งถัดไป';
      }
      if (expandedFrame.isOpen) {
        return 'ไม่มีโบนัส (เฟรมเปิด - ได้แต้มตามพินที่ล้มจริง)';
      }
      return '-';
    } else {
      return 'เฟรมที่ 10 โบนัสรวมอยู่ในการโยนภายในเฟรมแล้ว (สูงสุด 3 ลูก)';
    }
  }, [expandedFrame]);

  // Focus helper to select and highlight an input box
  const focusRollInput = (frameIdx: number, rollIdx: number) => {
    const clampedFrame = Math.max(0, Math.min(9, frameIdx));
    const clampedRoll = clampedFrame === 9 ? Math.max(0, Math.min(2, rollIdx)) : Math.max(0, Math.min(1, rollIdx));
    setActiveFrame(clampedFrame);
    setActiveRoll(clampedRoll);

    setTimeout(() => {
      const el = document.getElementById(`roll-input-${clampedFrame}-${clampedRoll}`) as HTMLInputElement | null;
      if (el) {
        el.focus();
        el.select();
      }
    }, 15);
  };

  // Direct In-Table Input Change Handler
  const handleDirectInputChange = (
    frameIdx: number,
    rollIdx: number,
    inputValue: string
  ) => {
    const isTenth = frameIdx === 9;
    const raw = inputValue.trim().toUpperCase();

    const next = framesInput.map(f => [...f]);

    // If user cleared the input
    if (raw === '') {
      next[frameIdx][rollIdx] = null;
      // If cleared roll 1 of standard frame, also reset roll 2
      if (!isTenth && rollIdx === 0) {
        next[frameIdx][1] = null;
      }
      setFramesInput(next);
      return;
    }

    // Parse input character / number
    let pins: number | null = null;
    if (raw === 'X' || raw === '10') {
      pins = 10;
    } else if (raw === '/') {
      if (!isTenth && rollIdx === 1) {
        const r1 = next[frameIdx][0] ?? 0;
        pins = Math.max(0, 10 - r1);
      } else if (isTenth && rollIdx === 1 && (next[9][0] ?? 0) < 10) {
        const r1 = next[9][0] ?? 0;
        pins = Math.max(0, 10 - r1);
      } else if (isTenth && rollIdx === 2 && (next[9][1] ?? 0) < 10 && (next[9][0] === 10 || (next[9][0] ?? 0) + (next[9][1] ?? 0) === 10)) {
        const r2 = next[9][1] ?? 0;
        pins = Math.max(0, 10 - r2);
      } else {
        pins = 10;
      }
    } else if (raw === '-' || raw === 'F' || raw === '0') {
      pins = 0;
    } else {
      // Pick last typed digit
      const lastChar = raw.slice(-1);
      const parsed = parseInt(lastChar, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 9) {
        pins = parsed;
      }
    }

    if (pins === null) return;

    // Apply bowling rules per frame
    if (!isTenth) {
      if (mode === 'even-odd') {
        // Even-Odd mode: entering roll 1 automatically evaluates strike or spare
        next[frameIdx] = [pins, null];
        setFramesInput(next);
        if (frameIdx < 9) {
          focusRollInput(frameIdx + 1, 0);
        }
      } else {
        // Standard Mode
        if (rollIdx === 0) {
          if (pins === 10) {
            // Strike: Roll 1 is 10, roll 2 is empty/null, move to next frame
            next[frameIdx] = [10, null];
            setFramesInput(next);
            if (frameIdx < 9) {
              focusRollInput(frameIdx + 1, 0);
            }
          } else {
            next[frameIdx][0] = pins;
            // Adjust roll 2 if existing sum would exceed 10
            if (next[frameIdx][1] !== null && pins + (next[frameIdx][1] as number) > 10) {
              next[frameIdx][1] = 10 - pins;
            }
            setFramesInput(next);
            focusRollInput(frameIdx, 1);
          }
        } else {
          // Roll 2
          const r1 = next[frameIdx][0] ?? 0;
          const maxAllowed = 10 - r1;
          const validPins = Math.min(maxAllowed, Math.max(0, pins));
          next[frameIdx][1] = validPins;
          setFramesInput(next);
          if (frameIdx < 9) {
            focusRollInput(frameIdx + 1, 0);
          }
        }
      }
    } else {
      // Frame 10 (10th frame)
      if (rollIdx === 0) {
        next[9][0] = pins;
        setFramesInput(next);
        focusRollInput(9, 1);
      } else if (rollIdx === 1) {
        const r1 = next[9][0] ?? 0;
        let validPins = pins;
        if (r1 < 10 && mode !== 'even-odd') {
          validPins = Math.min(10 - r1, Math.max(0, pins));
        }
        next[9][1] = validPins;
        setFramesInput(next);

        // Check if eligible for bonus roll 3
        const isStrike = r1 === 10 || (mode === 'even-odd' && evaluateEvenOddRoll(r1, evenOddBasis).isStrike);
        const isSpare = (!isStrike && r1 + validPins === 10) || (mode === 'even-odd' && evaluateEvenOddRoll(r1, evenOddBasis).isSpare);

        if (isStrike || isSpare) {
          focusRollInput(9, 2);
        }
      } else if (rollIdx === 2) {
        next[9][2] = pins;
        setFramesInput(next);
      }
    }
  };

  // Keyboard navigation & Backspace handler for direct in-table input
  const handleDirectInputKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    frameIdx: number,
    rollIdx: number
  ) => {
    const isTenth = frameIdx === 9;
    const currentVal = (e.target as HTMLInputElement).value;

    if (e.key === 'Backspace' && (currentVal === '' || framesInput[frameIdx][rollIdx] === null)) {
      e.preventDefault();
      // Move backwards to previous roll and clear it
      if (rollIdx > 0) {
        const next = framesInput.map(f => [...f]);
        next[frameIdx][rollIdx - 1] = null;
        setFramesInput(next);
        focusRollInput(frameIdx, rollIdx - 1);
      } else if (frameIdx > 0) {
        const prevFrame = frameIdx - 1;
        const prevRoll = mode === 'even-odd' ? 0 : (framesInput[prevFrame][0] === 10 ? 0 : 1);
        const next = framesInput.map(f => [...f]);
        next[prevFrame][prevRoll] = null;
        setFramesInput(next);
        focusRollInput(prevFrame, prevRoll);
      }
    } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      if (!isTenth) {
        if (rollIdx === 0 && framesInput[frameIdx][0] !== 10 && mode !== 'even-odd') {
          focusRollInput(frameIdx, 1);
        } else if (frameIdx < 9) {
          focusRollInput(frameIdx + 1, 0);
        }
      } else {
        if (rollIdx < 2) {
          focusRollInput(9, rollIdx + 1);
        }
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (rollIdx > 0) {
        focusRollInput(frameIdx, rollIdx - 1);
      } else if (frameIdx > 0) {
        const prevFrame = frameIdx - 1;
        const prevRoll = mode === 'even-odd' ? 0 : (framesInput[prevFrame][0] === 10 ? 0 : 1);
        focusRollInput(prevFrame, prevRoll);
      }
    }
  };

  // Handle entering a pinfall via keypad button
  const handleEnterPin = (pins: number) => {
    const r1 = framesInput[activeFrame]?.[0];
    const isTenth = activeFrame === 9;

    let targetRoll = activeRoll;
    if (!isTenth && r1 === 10 && mode !== 'even-odd') {
      targetRoll = 0;
    }
    handleDirectInputChange(activeFrame, targetRoll, String(pins));
  };

  // Reset entire game
  const handleReset = () => {
    setFramesInput(Array.from({ length: 10 }, (_, i) => i === 9 ? [null, null, null] : [null, null]));
    focusRollInput(0, 0);
  };

  // Presets
  const handlePresetPerfect = () => {
    const perfect: (number | null)[][] = [
      [10, null], [10, null], [10, null], [10, null], [10, null],
      [10, null], [10, null], [10, null], [10, null],
      [10, 10, 10]
    ];
    setFramesInput(perfect);
    focusRollInput(9, 2);
  };

  const handlePresetSpares = () => {
    const spares: (number | null)[][] = [
      [9, 1], [9, 1], [9, 1], [9, 1], [9, 1],
      [9, 1], [9, 1], [9, 1], [9, 1],
      [9, 1, 9]
    ];
    setFramesInput(spares);
    focusRollInput(9, 2);
  };

  const handlePresetDutch = () => {
    const dutch: (number | null)[][] = [
      [10, null], [9, 1], [10, null], [9, 1], [10, null],
      [9, 1], [10, null], [9, 1], [10, null],
      [9, 1, 10]
    ];
    setFramesInput(dutch);
    focusRollInput(9, 2);
  };

  const handlePresetRandom = () => {
    const randomFrames: (number | null)[][] = [];
    for (let f = 0; f < 9; f++) {
      if (mode === 'even-odd') {
        const roll = Math.floor(Math.random() * 11);
        randomFrames.push([roll, null]);
      } else {
        const isStrike = Math.random() < 0.35;
        if (isStrike) {
          randomFrames.push([10, null]);
        } else {
          const r1 = Math.floor(Math.random() * 10);
          const isSpare = Math.random() < 0.45;
          const r2 = isSpare ? (10 - r1) : Math.floor(Math.random() * (10 - r1));
          randomFrames.push([r1, r2]);
        }
      }
    }
    // Frame 10
    const r1 = Math.floor(Math.random() * 11);
    let r2: number | null = null;
    let r3: number | null = null;

    if (r1 === 10) {
      r2 = Math.floor(Math.random() * 11);
      r3 = r2 === 10 ? Math.floor(Math.random() * 11) : Math.floor(Math.random() * (11 - r2));
    } else {
      const isSpare = Math.random() < 0.5;
      r2 = isSpare ? (10 - r1) : Math.floor(Math.random() * (10 - r1));
      if (isSpare) {
        r3 = Math.floor(Math.random() * 11);
      }
    }
    randomFrames.push([r1, r2, r3]);

    setFramesInput(randomFrames);
    focusRollInput(9, 2);
  };

  // Copy summary to clipboard
  const handleCopySummary = () => {
    const lines = [
      `🎳 ผลการจำลองคะแนนโบว์ลิ่ง - SF STRIKE BOWL PATTAYA`,
      `รูปแบบการคิดคะแนน: ${mode === 'standard' ? 'แบบมาตรฐาน (Standard 10-Pin)' : `แบบคู่สไตรค์ คี่สแปร์ (Even Strike / Odd Spare - ${evenOddBasis === 'pins-down' ? 'นับพินล้ม' : 'นับพินเหลือ'})`}`,
      `คะแนนรวม: ${gameScore.currentTotal} แต้ม`,
      `จำนวนสไตรค์ (Strikes): ${gameScore.strikesCount} | สแปร์ (Spares): ${gameScore.sparesCount} | เฟรมเปิด (Open): ${gameScore.openFramesCount}`,
      `คลีนเกม (Clean Frame): ${gameScore.cleanGamePercent}%`,
      ``,
      `ตารางคะแนน 10 เฟรม:`
    ];

    gameScore.frames.forEach(f => {
      lines.push(`• เฟรม ${f.frameNumber}: ${f.explanation} ➔ สะสม ${f.runningTotal ?? '-'} แต้ม`);
    });

    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showSimulatorDownloadMenu, setShowSimulatorDownloadMenu] = useState(false);
  const [orientation, setOrientation] = useState<PrintOrientation>('landscape');
  const [fontSize, setFontSize] = useState<PrintFontSize>('md');

  const handleExportPDF = async () => {
    setIsGeneratingPDF(true);
    try {
      await downloadScoreSheetPDF({
        mode,
        evenOddBasis,
        currentTotal: gameScore.currentTotal,
        strikesCount: gameScore.strikesCount,
        sparesCount: gameScore.sparesCount,
        openFramesCount: gameScore.openFramesCount,
        cleanGamePercent: gameScore.cleanGamePercent,
        frames: gameScore.frames.map(f => ({
          frameNumber: f.frameNumber,
          rolls: f.rolls,
          frameScore: f.frameScore,
          runningTotal: f.runningTotal,
          explanation: f.explanation
        })),
        orientation,
        fontSize
      });
    } catch (err) {
      console.error('Export ScoreSheet PDF error:', err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handlePrint = () => {
    triggerBrowserPrint({ orientation, fontSize });
  };

  // Current Standing Pins Count for Information Display
  const currentStandingPins = useMemo(() => {
    const isTenth = activeFrame === 9;
    const currentFrameRolls = framesInput[activeFrame] || [];
    const r1 = currentFrameRolls[0];

    if (!isTenth) {
      if (r1 === null) return 10;
      if (mode === 'even-odd') {
        const evalResult = evaluateEvenOddRoll(r1, evenOddBasis);
        return evalResult.isStrike ? 0 : (10 - r1);
      }
      return Math.max(0, 10 - r1);
    } else {
      if (activeRoll === 0) return 10;
      if (activeRoll === 1) {
        if (r1 === 10) return 10;
        return Math.max(0, 10 - (r1 ?? 0));
      }
      return 10;
    }
  }, [activeFrame, activeRoll, framesInput, mode, evenOddBasis]);

  return (
    <div className="space-y-6">

      {/* Printable Title Block for Score Calculator PDF */}
      <div className="hidden print:block mb-4 border-b-2 border-black pb-2 text-black">
        <div className="text-xs font-black uppercase tracking-widest text-indigo-900">
          SF STRIKE BOWL PATTAYA
        </div>
        <h1 className="text-xl font-black text-black">
          ใบคะแนนโบว์ลิ่ง 10 เฟรม (10-Pin Bowling Score Sheet)
        </h1>
        <div className="text-xs font-bold text-slate-800">
          รูปแบบการคิดคะแนน: {mode === 'standard' ? 'แบบมาตรฐาน (Standard 10-Pin)' : `แบบคู่สไตรค์ คี่สแปร์ (Even Strike / Odd Spare - ${evenOddBasis === 'pins-down' ? 'นับพินล้ม' : 'นับพินเหลือ'})`}
        </div>
        <div className="text-[10px] text-slate-600 mt-1">
          พิมพ์เมื่อ: {new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })} • คะแนนรวม: {gameScore.currentTotal} แต้ม • สไตรค์: {gameScore.strikesCount} • สแปร์: {gameScore.sparesCount}
        </div>
      </div>
      
      {/* 1. Header Banner & Mode Selector */}
      <div className="sf-faceted-card bg-gradient-to-r from-[#091432] via-[#0d1c44] to-[#091432] border border-blue-900/40 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden backdrop-blur-md no-print">
        <div className="absolute right-0 top-0 w-80 h-full bg-gradient-to-l from-cyan-500/10 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/15 px-2.5 py-0.5 rounded-full border border-cyan-500/30 flex items-center gap-1">
                <Calculator className="w-3.5 h-3.5" />
                <span>Bowling Score Simulator & Calculator</span>
              </span>
              <span className="text-xs text-slate-400">• จำลองและคำนวณคะแนน</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              คำนวณคะแนนและจำลองตารางโบว์ลิ่ง
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              <strong>สามารถพิมพ์ตัวเลขลงในช่องตารางได้โดยตรง</strong> (กดตัวเลข, X สำหรับ Strike, / สำหรับ Spare) ระบบคำนวณคะแนนอัตโนมัติตามกฎโบว์ลิ่งสากลและกติกาพิเศษคู่สไตรค์ คี่สแปร์ (Even Strike / Odd Spare)
            </p>
          </div>
        </div>

        {/* Mode Selector Pill Tabs */}
        <div className="mt-5 pt-4 border-t border-blue-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span>เลือกรูปแบบการกรอก:</span>
            </span>

            <div className="inline-flex p-1 bg-[#070e24] rounded-2xl border border-blue-900/50">
              <button
                type="button"
                onClick={() => setMode('standard')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  mode === 'standard'
                    ? 'bg-gradient-to-r from-blue-700 to-cyan-600 text-white shadow-md shadow-blue-900/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                <span>แบบมาตรฐาน (Standard)</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('even-odd')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  mode === 'even-odd'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md shadow-amber-500/30 font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>แบบคู่สไตรค์ คี่สแปร์ (Even Strike / Odd Spare) ⚡</span>
              </button>
            </div>
          </div>

          {/* Basis Sub-selector for Even-Odd Mode */}
          {mode === 'even-odd' && (
            <div className="flex items-center gap-2 bg-amber-950/30 border border-amber-500/30 px-3 py-1.5 rounded-xl animate-fadeIn">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                <span>เกณฑ์ตัดสิน:</span>
              </span>
              <div className="flex items-center gap-1 text-xs">
                {/* Default: นับพินที่ล้ม (Pins Down) */}
                <button
                  type="button"
                  onClick={() => setEvenOddBasis('pins-down')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${
                    evenOddBasis === 'pins-down'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-amber-300/80 hover:text-amber-200 hover:bg-amber-500/10'
                  }`}
                  title="นับจากจำนวนพินที่ล้ม: ล้มเลขคู่ = สไตรค์ (X), ล้มเลขคี่ = สแปร์ (/)"
                >
                  <span>นับพินที่ล้ม (Pins Down)</span>
                  <span className={`text-[10px] px-1 py-0.2 rounded font-black ${
                    evenOddBasis === 'pins-down' ? 'bg-slate-950/25 text-slate-950' : 'bg-amber-500/20 text-amber-300'
                  }`}>Default</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEvenOddBasis('pins-left')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    evenOddBasis === 'pins-left'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-amber-300/80 hover:text-amber-200 hover:bg-amber-500/10'
                  }`}
                  title="นับจากจำนวนพินที่เหลือ: เหลือเลขคู่ = สไตรค์ (X), เหลือเลขคี่ = สแปร์ (/)"
                >
                  นับพินที่เหลือ (Pins Left)
                </button>
              </div>
            </div>
          )}

          {/* Explanatory Toggle Button */}
          <button
            type="button"
            onClick={() => setShowRuleInfo(!showRuleInfo)}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition self-start sm:self-auto"
          >
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
            <span>{showRuleInfo ? 'ซ่อนคำอธิบายกติกา' : 'ดูกติกาวิธีคิดคะแนน'}</span>
          </button>
        </div>

        {/* Rule Explanation Banner (Collapsible) */}
        {showRuleInfo && (
          <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-300 bg-slate-950/70 p-4 rounded-2xl border border-indigo-500/30 space-y-2 animate-fadeIn">
            <div className="font-bold text-indigo-300 flex items-center gap-1.5 text-sm">
              <Info className="w-4 h-4 text-indigo-400" />
              <span>กฎการคิดคะแนนโบว์ลิ่ง 10-Pin Bowling และ กติกาคู่สไตรค์ คี่สแปร์ (Even Strike / Odd Spare)</span>
            </div>
            {mode === 'standard' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-slate-300">
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                  <strong className="text-amber-400 block mb-1">⚡ สไตรค์ (Strike - X)</strong>
                  <span>โยนลูกแรกล้มหมด 10 พิน ได้ 10 แต้ม + <strong>โบนัสจากคะแนนการโยน 2 ครั้งถัดไป</strong></span>
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                  <strong className="text-cyan-400 block mb-1">🎯 สแปร์ (Spare - /)</strong>
                  <span>โยน 2 ครั้งเก็บพินหมด 10 พิน ได้ 10 แต้ม + <strong>โบนัสจากคะแนนการโยน 1 ครั้งถัดไป</strong></span>
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                  <strong className="text-indigo-400 block mb-1">🎳 เฟรมที่ 10 (10th Frame)</strong>
                  <span>หากทำสไตรค์หรือสแปร์ จะได้สิทธิ์โยนลูกโบนัสเพิ่ม (สูงสุด 3 ครั้ง) คะแนนเต็มทั้งเกมคือ 300 แต้ม</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-slate-300">
                <div className="p-2.5 bg-amber-950/40 rounded-xl border border-amber-500/40">
                  <strong className="text-amber-300 block mb-1">⚡ กติกาคู่สไตรค์ (Even Strike)</strong>
                  {evenOddBasis === 'pins-left' ? (
                    <span>เมื่อโยนลูกแรก หาก<strong>พินที่เหลือเป็นเลขคู่</strong> (เหลือ 0, 2, 4, 6, 8 หรือ 10 พิน) จะถูกแปลงผลเป็น <strong>สไตรค์ (Strike / X)</strong> ทันทีและได้รับโบนัส 2 ครั้งถัดไป</span>
                  ) : (
                    <span>เมื่อโยนลูกแรก หาก<strong>พินที่ล้มเป็นเลขคู่</strong> (ล้ม 2, 4, 6, 8 หรือ 10 พิน) จะถูกแปลงผลเป็น <strong>สไตรค์ (Strike / X)</strong> ทันที</span>
                  )}
                </div>
                <div className="p-2.5 bg-cyan-950/40 rounded-xl border border-cyan-500/40">
                  <strong className="text-cyan-300 block mb-1">🎯 กติกาคี่สแปร์ (Odd Spare)</strong>
                  {evenOddBasis === 'pins-left' ? (
                    <span>เมื่อโยนลูกแรก หาก<strong>พินที่เหลือเป็นเลขคี่</strong> (เหลือ 1, 3, 5, 7, หรือ 9 พิน) จะถูกแปลงผลเป็น <strong>สแปร์ (Spare / /)</strong> ทันทีและได้รับโบนัส 1 ครั้งถัดไป</span>
                  ) : (
                    <span>เมื่อโยนลูกแรก หาก<strong>พินที่ล้มเป็นเลขคี่</strong> (ล้ม 1, 3, 5, 7, หรือ 9 พิน) จะถูกแปลงผลเป็น <strong>สแปร์ (Spare / /)</strong> ทันที</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Interactive Traditional Bowling Score Table (พิมพ์ตัวเลขลงในช่องตารางได้โดยตรง) */}
      <div className="sf-faceted-card bg-[#0b1633]/90 border border-blue-900/40 rounded-3xl p-4 sm:p-6 shadow-2xl backdrop-blur-md">
        
        {/* Table Top Controls & Utilities */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm font-bold text-white">
              ตารางคะแนน 10 เฟรม (กรอกเลขลงตารางได้ทันที)
            </span>
            <span className="text-[11px] font-medium text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              ⌨️ พิมพ์ตัวเลข, X, / ได้เลย
            </span>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            {/* Toggle Pinfall Keypad button (Hidden by Default) */}
            <button
              type="button"
              onClick={() => setShowKeypad(!showKeypad)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border transition shadow-sm active:scale-95 ${
                showKeypad
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-[#070e24] hover:bg-blue-900/40 text-slate-300 border-blue-900/50'
              }`}
              title={showKeypad ? "ซ่อนแผงปุ่มกดจำนวนพิน" : "แสดงแผงปุ่มกดจำนวนพิน (0-10) สำหรับอุปกรณ์จอสัมผัส"}
            >
              {showKeypad ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Keyboard className="w-3.5 h-3.5 text-cyan-400" />}
              <span>{showKeypad ? 'ซ่อนแผงปุ่มกด' : 'เปิดแผงปุ่มกด'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#070e24] hover:bg-blue-900/40 text-slate-300 text-xs font-semibold border border-blue-900/50 transition"
              title="คัดลอกสรุปผลคะแนนทั้งหมด"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
            </button>

            {/* Download / Print Dropdown with Orientation & Font Size Options */}
            <div className="relative inline-block text-left">
              <button
                type="button"
                disabled={isGeneratingPDF}
                onClick={() => setShowSimulatorDownloadMenu(!showSimulatorDownloadMenu)}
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
                    <span>ดาวน์โหลด / พิมพ์</span>
                    <ChevronRight className={`w-3 h-3 opacity-80 transition-transform ${showSimulatorDownloadMenu ? 'rotate-90' : ''}`} />
                  </>
                )}
              </button>

              {showSimulatorDownloadMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowSimulatorDownloadMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-72 bg-[#0b1633] border border-blue-700/80 rounded-2xl shadow-2xl z-50 p-2.5 animate-fadeIn space-y-2">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300 border-b border-blue-900/60">
                      ตั้งค่าการพิมพ์และส่งออก PDF
                    </div>

                    {/* Orientation Selector */}
                    <div className="px-2 py-1 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">แนวกระดาษ (Orientation):</span>
                      <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setOrientation('landscape'); }}
                          className={`py-1 px-2 rounded-lg font-bold transition ${
                            orientation === 'landscape' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          แนวนอน (Default)
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setOrientation('portrait'); }}
                          className={`py-1 px-2 rounded-lg font-bold transition ${
                            orientation === 'portrait' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          แนวตั้ง
                        </button>
                      </div>
                    </div>

                    {/* Font Size Selector */}
                    <div className="px-2 py-1 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">ขนาดตัวอักษร (Font Size):</span>
                      <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-center text-xs">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize('sm'); }}
                          className={`py-1 rounded-lg font-bold transition ${fontSize === 'sm' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                        >
                          เล็ก
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize('md'); }}
                          className={`py-1 rounded-lg font-bold transition ${fontSize === 'md' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                        >
                          ปกติ
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setFontSize('lg'); }}
                          className={`py-1 rounded-lg font-bold transition ${fontSize === 'lg' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                        >
                          ใหญ่
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-1.5 space-y-1">
                      {/* Option 1: PDF */}
                      <button
                        type="button"
                        disabled={isGeneratingPDF}
                        onClick={() => {
                          setShowSimulatorDownloadMenu(false);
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

                      {/* Option 2: Print */}
                      <button
                        type="button"
                        onClick={() => {
                          setShowSimulatorDownloadMenu(false);
                          handlePrint();
                        }}
                        className="w-full text-left p-2 hover:bg-slate-800/80 rounded-xl flex items-center gap-3 transition group pt-1 border-t border-slate-800"
                      >
                        <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                          <Printer className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>สั่งพิมพ์ตาราง (Print)</span>
                          </div>
                          <div className="text-[10px] text-slate-400">A4 {orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'}</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Preset Example Data Buttons Bar (ปุ่มข้อมูลตัวอย่างลงมาอยู่บนตารางคะแนน) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 mb-3 bg-slate-950/80 border border-slate-800 rounded-2xl shadow-inner">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-bold text-slate-200">
              ข้อมูลตัวอย่าง:
            </span>
            <span className="text-[11px] text-slate-400 hidden md:inline">
              คลิกเพื่อใส่คะแนนตัวอย่างลงตาราง
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handlePresetPerfect}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold transition shadow-sm active:scale-95"
              title="ใส่คะแนน Perfect Game (300 แต้ม - 12 Strikes)"
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400/40" />
              <span>Perfect 300</span>
            </button>

            <button
              type="button"
              onClick={handlePresetSpares}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-bold transition shadow-sm active:scale-95"
              title="ใส่คะแนน All Spares 9/ ทุกเฟรม (190 แต้ม)"
            >
              <Target className="w-3.5 h-3.5 text-cyan-400" />
              <span>All Spares (9/)</span>
            </button>

            <button
              type="button"
              onClick={handlePresetDutch}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 rounded-xl text-xs font-bold transition shadow-sm active:scale-95"
              title="ใส่คะแนน Dutch 200 (สลับ Strike / Spare ทุกเฟรม)"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Dutch 200</span>
            </button>

            <button
              type="button"
              onClick={handlePresetRandom}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-bold transition shadow-sm active:scale-95"
              title="สุ่มผลคะแนนการโยนตัวอย่าง"
            >
              <Shuffle className="w-3.5 h-3.5 text-slate-400" />
              <span>สุ่มคะแนน</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold transition shadow-sm active:scale-95"
              title="ล้างข้อมูลคะแนนทั้งหมดในตาราง"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ล้างตาราง</span>
            </button>
          </div>
        </div>

        {/* 10 Frames Grid Container with Direct Inputs */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[760px] grid grid-cols-11 border-2 border-slate-700/80 rounded-2xl overflow-hidden bg-slate-950 shadow-xl">
            
            {/* Frames 1 through 10 */}
            {gameScore.frames.map((frame, fIdx) => {
              const isTenth = fIdx === 9;
              const isActiveFrame = activeFrame === fIdx;
              const r1 = frame.rolls[0];
              const r2 = frame.rolls[1];
              const r3 = isTenth ? frame.rolls[2] : null;

              // Display values inside the inputs
              let r1Value = r1 !== null ? (r1 === 10 ? 'X' : r1 === 0 ? '-' : String(r1)) : '';
              let r2Value = r2 !== null ? (r2 === 0 ? '-' : String(r2)) : '';
              let r3Value = r3 !== null ? (r3 === 10 ? 'X' : r3 === 0 ? '-' : String(r3)) : '';

              if (!isTenth) {
                if (frame.isStrike) {
                  r1Value = '';
                  r2Value = 'X';
                } else if (frame.isSpare) {
                  r2Value = '/';
                }
              } else {
                // Frame 10 symbols
                if (frame.convertedByEvenOdd === 'strike' || r1 === 10) {
                  r1Value = 'X';
                }
                if (frame.convertedByEvenOdd === 'spare' || (r1 !== 10 && r1 !== null && r2 !== null && r1 + r2 === 10)) {
                  r2Value = '/';
                } else if (r2 === 10) {
                  r2Value = 'X';
                }
                if (r3 === 10) {
                  r3Value = 'X';
                } else if (r2 !== 10 && r2 !== null && r3 !== null && r2 + r3 === 10) {
                  r3Value = '/';
                }
              }

              return (
                <div
                  key={frame.frameNumber}
                  className={`border-r border-slate-800 flex flex-col transition select-none ${
                    expandedFrameIndex === fIdx
                      ? 'bg-amber-500/10 ring-2 ring-amber-400 ring-inset'
                      : isActiveFrame
                      ? 'bg-indigo-950/30'
                      : ''
                  }`}
                >
                  {/* Frame Header Number - Click to expand calculation breakdown */}
                  <div
                    onClick={() => setExpandedFrameIndex(prev => prev === fIdx ? null : fIdx)}
                    className={`py-1.5 px-1 sm:px-2 text-center text-xs font-black border-b border-slate-800 cursor-pointer flex items-center justify-center gap-1 transition ${
                      expandedFrameIndex === fIdx
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : isActiveFrame
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800'
                    }`}
                    title={`คลิกเพื่อขยายดูคำอธิบายการคำนวณคะแนนเฟรม ${frame.frameNumber}`}
                  >
                    <span>{frame.frameNumber}</span>
                    <Info className={`w-2.5 h-2.5 ${expandedFrameIndex === fIdx ? 'text-slate-950' : 'text-slate-400 opacity-60'}`} />
                  </div>

                  {/* Rolls Sub-boxes with Direct Editable Inputs */}
                  {!isTenth ? (
                    <div className="grid grid-cols-2 h-11 border-b border-slate-800 font-mono text-sm font-black">
                      {/* Roll 1 Direct Input */}
                      <div className="relative border-r border-slate-800/80 h-full flex items-center justify-center">
                        <input
                          id={`roll-input-${fIdx}-0`}
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={r1Value}
                          onChange={(e) => handleDirectInputChange(fIdx, 0, e.target.value)}
                          onKeyDown={(e) => handleDirectInputKeyDown(e, fIdx, 0)}
                          onFocus={() => {
                            setActiveFrame(fIdx);
                            setActiveRoll(0);
                          }}
                          placeholder={frame.isStrike ? '' : '•'}
                          className={`w-full h-full text-center bg-transparent font-black font-mono text-sm transition focus:outline-none focus:bg-indigo-600/30 ${
                            isActiveFrame && activeRoll === 0 ? 'ring-2 ring-indigo-400 ring-inset' : ''
                          } ${r1Value === 'X' ? 'text-amber-400' : 'text-slate-100'}`}
                          title={`เฟรม ${fIdx + 1} ลูกที่ 1 (กรอก 0-10, X, -)`}
                        />
                      </div>

                      {/* Roll 2 Direct Input */}
                      <div className="relative h-full flex items-center justify-center">
                        <input
                          id={`roll-input-${fIdx}-1`}
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          disabled={mode === 'even-odd' || frame.isStrike}
                          value={r2Value}
                          onChange={(e) => handleDirectInputChange(fIdx, 1, e.target.value)}
                          onKeyDown={(e) => handleDirectInputKeyDown(e, fIdx, 1)}
                          onFocus={() => {
                            setActiveFrame(fIdx);
                            setActiveRoll(1);
                          }}
                          placeholder={frame.isStrike || mode === 'even-odd' ? '' : '•'}
                          className={`w-full h-full text-center bg-transparent font-black font-mono text-sm transition focus:outline-none focus:bg-indigo-600/30 disabled:cursor-not-allowed ${
                            isActiveFrame && activeRoll === 1 ? 'ring-2 ring-indigo-400 ring-inset' : ''
                          } ${
                            r2Value === 'X'
                              ? 'text-amber-400 bg-amber-500/10'
                              : r2Value === '/'
                              ? 'text-cyan-400 bg-cyan-500/10'
                              : 'text-slate-100'
                          }`}
                          title={`เฟรม ${fIdx + 1} ลูกที่ 2 (กรอก 0-9, /, -)`}
                        />
                      </div>
                    </div>
                  ) : (
                    // Frame 10: 3 Direct Editable Inputs
                    <div className="grid grid-cols-3 h-11 border-b border-slate-800 font-mono text-sm font-black">
                      {/* Frame 10 Roll 1 */}
                      <div className="relative border-r border-slate-800 h-full flex items-center justify-center">
                        <input
                          id={`roll-input-9-0`}
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={r1Value}
                          onChange={(e) => handleDirectInputChange(9, 0, e.target.value)}
                          onKeyDown={(e) => handleDirectInputKeyDown(e, 9, 0)}
                          onFocus={() => {
                            setActiveFrame(9);
                            setActiveRoll(0);
                          }}
                          placeholder="•"
                          className={`w-full h-full text-center bg-transparent font-black font-mono text-sm transition focus:outline-none focus:bg-indigo-600/30 ${
                            isActiveFrame && activeRoll === 0 ? 'ring-2 ring-indigo-400 ring-inset' : ''
                          } ${r1Value === 'X' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-100'}`}
                          title="เฟรม 10 ลูกที่ 1 (กรอก 0-10, X, -)"
                        />
                      </div>

                      {/* Frame 10 Roll 2 */}
                      <div className="relative border-r border-slate-800 h-full flex items-center justify-center">
                        <input
                          id={`roll-input-9-1`}
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={r2Value}
                          onChange={(e) => handleDirectInputChange(9, 1, e.target.value)}
                          onKeyDown={(e) => handleDirectInputKeyDown(e, 9, 1)}
                          onFocus={() => {
                            setActiveFrame(9);
                            setActiveRoll(1);
                          }}
                          placeholder="•"
                          className={`w-full h-full text-center bg-transparent font-black font-mono text-sm transition focus:outline-none focus:bg-indigo-600/30 ${
                            isActiveFrame && activeRoll === 1 ? 'ring-2 ring-indigo-400 ring-inset' : ''
                          } ${
                            r2Value === 'X'
                              ? 'text-amber-400 bg-amber-500/10'
                              : r2Value === '/'
                              ? 'text-cyan-400 bg-cyan-500/10'
                              : 'text-slate-100'
                          }`}
                          title="เฟรม 10 ลูกที่ 2 (กรอก 0-10, X, /, -)"
                        />
                      </div>

                      {/* Frame 10 Roll 3 */}
                      <div className="relative h-full flex items-center justify-center">
                        <input
                          id={`roll-input-9-2`}
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          disabled={
                            !(
                              r1 === 10 ||
                              (r1 !== null && r2 !== null && r1 + r2 === 10) ||
                              frame.convertedByEvenOdd === 'strike' ||
                              frame.convertedByEvenOdd === 'spare'
                            )
                          }
                          value={r3Value}
                          onChange={(e) => handleDirectInputChange(9, 2, e.target.value)}
                          onKeyDown={(e) => handleDirectInputKeyDown(e, 9, 2)}
                          onFocus={() => {
                            setActiveFrame(9);
                            setActiveRoll(2);
                          }}
                          placeholder={
                            r1 === 10 || (r1 !== null && r2 !== null && r1 + r2 === 10) || frame.convertedByEvenOdd
                              ? '•'
                              : ''
                          }
                          className={`w-full h-full text-center bg-transparent font-black font-mono text-sm transition focus:outline-none focus:bg-indigo-600/30 disabled:opacity-20 disabled:cursor-not-allowed ${
                            isActiveFrame && activeRoll === 2 ? 'ring-2 ring-indigo-400 ring-inset' : ''
                          } ${
                            r3Value === 'X'
                              ? 'text-amber-400 bg-amber-500/10'
                              : r3Value === '/'
                              ? 'text-cyan-400 bg-cyan-500/10'
                              : 'text-slate-100'
                          }`}
                          title="เฟรม 10 ลูกโบนัสที่ 3 (กรอก 0-10, X, /, -)"
                        />
                      </div>
                    </div>
                  )}

                  {/* Running Total Box - Click to expand calculation breakdown */}
                  <div
                    onClick={() => setExpandedFrameIndex(prev => prev === fIdx ? null : fIdx)}
                    className={`h-11 flex items-center justify-center text-sm font-black font-mono tabular-nums cursor-pointer transition ${
                      expandedFrameIndex === fIdx
                        ? 'bg-amber-500/20 text-amber-300 font-extrabold'
                        : 'text-indigo-300 hover:bg-slate-900/60'
                    }`}
                    title={`คลิกเพื่อขยายดูคำอธิบายการคำนวณคะแนนเฟรม ${frame.frameNumber}`}
                  >
                    {frame.runningTotal !== null ? (
                      <span>{frame.runningTotal}</span>
                    ) : (
                      <span className="text-slate-700 text-xs font-normal">-</span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Column 11: Game Total Summary */}
            <div className="bg-gradient-to-b from-slate-900 to-indigo-950/80 flex flex-col justify-between text-center select-none">
              <div className="py-1.5 px-2 text-xs font-black uppercase text-amber-400 bg-amber-500/10 border-b border-slate-800">
                TOTAL
              </div>
              <div className="flex-1 flex flex-col items-center justify-center py-2 px-1">
                <span className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-indigo-300 tabular-nums">
                  {gameScore.currentTotal}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold mt-0.5">
                  แต้มปัจจุบัน
                </span>
              </div>
              <div className="py-1 px-1 bg-slate-950/80 border-t border-slate-800 text-[10px] text-slate-400">
                Max: <strong className="text-cyan-400 tabular-nums">{gameScore.maxPossibleScore}</strong>
              </div>
            </div>

          </div>
        </div>

        {/* Expanded Frame Calculation Spotlight Card (เมื่อกดช่องเฟรม จะขยายดูคำอธิบายการคำนวนคะแนนได้) */}
        {expandedFrame && expandedFrameIndex !== null && (
          <div className="mt-4 p-4 sm:p-5 bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-950/70 border-2 border-amber-500/50 rounded-3xl shadow-2xl animate-fadeIn relative">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-sm flex items-center gap-1.5 shadow-sm">
                  <Calculator className="w-4 h-4" />
                  <span>เฟรม {expandedFrame.frameNumber}</span>
                </span>
                <span className={`text-xs px-2.5 py-1 rounded-lg font-bold border ${
                  expandedFrame.isStrike
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : expandedFrame.isSpare
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : expandedFrame.isOpen
                    ? 'bg-slate-800 text-slate-300 border-slate-700'
                    : 'bg-indigo-950/50 text-indigo-300 border-indigo-700/50'
                }`}>
                  {expandedFrame.isStrike
                    ? '⚡ สไตรค์ (Strike)'
                    : expandedFrame.isSpare
                    ? '🎯 สแปร์ (Spare)'
                    : expandedFrame.isOpen
                    ? 'เฟรมเปิด (Open Frame)'
                    : 'กำลังแข่งขัน / รอผล'}
                </span>
                {mode === 'even-odd' && expandedFrame.convertedByEvenOdd && (
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-950 text-amber-400 border border-amber-700/50">
                    กติกาคู่สไตรค์ คี่สแปร์ (Even Strike / Odd Spare)
                  </span>
                )}
              </div>

              {/* Navigation & Close Controls */}
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setExpandedFrameIndex(Math.max(0, expandedFrameIndex - 1))}
                  disabled={expandedFrameIndex === 0}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 text-xs font-bold transition flex items-center gap-1"
                  title="ดูเฟรมก่อนหน้า"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>เฟรมก่อน</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedFrameIndex(Math.min(9, expandedFrameIndex + 1))}
                  disabled={expandedFrameIndex === 9}
                  className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 text-xs font-bold transition flex items-center gap-1"
                  title="ดูเฟรมถัดไป"
                >
                  <span>เฟรมถัดไป</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedFrameIndex(null)}
                  className="p-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition ml-1"
                  title="ปิดหน้าต่างขยายคำอธิบาย"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Explanation Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {/* Breakdown Details */}
              <div className="md:col-span-2 space-y-3">
                <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800/80">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                    การโยนในเฟรมนี้ (Rolls in Frame)
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {expandedRollDescription}
                  </div>
                </div>

                <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800/80">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                    คะแนนโบนัสจากการโยนครั้งถัดไป (Bonus from Next Rolls)
                  </div>
                  <div className="text-sm font-semibold text-cyan-300">
                    {expandedBonusDescription}
                  </div>
                </div>

                <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800/80">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                    สรุปวิธีการคิดแต้มตามกฎสากล (Calculation Narrative)
                  </div>
                  <div className="text-xs text-slate-200 leading-relaxed">
                    {expandedFrame.explanation}
                  </div>
                </div>
              </div>

              {/* Score Equation Spotlight Card */}
              <div className="bg-slate-950 rounded-2xl border border-amber-500/30 p-4 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] text-amber-400 font-black uppercase tracking-wider mb-2">
                    สรุปผลคะแนนของเฟรม {expandedFrame.frameNumber}
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">แต้มเฉพาะเฟรมนี้:</span>
                      <span className="font-bold font-mono text-white">
                        {expandedFrame.frameScore !== null ? `${expandedFrame.frameScore} แต้ม` : 'รอผลโบนัส'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
                      <span className="text-slate-400">แต้มสะสมก่อนหน้า:</span>
                      <span className="font-bold font-mono text-slate-300">
                        {expandedFrame.frameNumber > 1 && gameScore.frames[expandedFrame.frameNumber - 2].runningTotal !== null
                          ? `${gameScore.frames[expandedFrame.frameNumber - 2].runningTotal} แต้ม`
                          : '0 แต้ม'}
                      </span>
                    </div>

                    <div className="pt-1">
                      <span className="text-slate-400 block text-[11px]">สมการคิดแต้มสะสม:</span>
                      <span className="text-xs font-mono font-bold text-amber-300 block mt-0.5">
                        {expandedFrame.frameNumber > 1 && gameScore.frames[expandedFrame.frameNumber - 2].runningTotal !== null
                          ? `${gameScore.frames[expandedFrame.frameNumber - 2].runningTotal} + ${expandedFrame.frameScore ?? '?'} = ${expandedFrame.runningTotal ?? '?'}`
                          : `${expandedFrame.frameScore ?? '?'} = ${expandedFrame.runningTotal ?? '?'}`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">คะแนนสะสมสุทธิหลังจบเฟรม</span>
                  <div className="text-3xl font-black text-amber-400 font-mono tabular-nums mt-0.5">
                    {expandedFrame.runningTotal !== null ? expandedFrame.runningTotal : '-'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. Stat Cards Under Table */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-800">
          <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">คะแนนรวมทั้งเกม</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-amber-400 tabular-nums">{gameScore.currentTotal}</span>
              <span className="text-xs text-slate-400">/ 300 แต้ม</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">สไตรค์ (Strikes) ⚡</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-amber-300 tabular-nums">{gameScore.strikesCount}</span>
              <span className="text-xs text-slate-400">ครั้ง</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">สแปร์ (Spares) 🎯</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-cyan-400 tabular-nums">{gameScore.sparesCount}</span>
              <span className="text-xs text-slate-400">ครั้ง</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">คลีนเกม (Clean Frames)</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-emerald-400 tabular-nums">{gameScore.cleanGamePercent}%</span>
              <span className="text-xs text-slate-400">({gameScore.strikesCount + gameScore.sparesCount}/10)</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-slate-400 block font-medium">คะแนนสูงสุดที่ทำได้ (Max)</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-indigo-400 tabular-nums">{gameScore.maxPossibleScore}</span>
              <span className="text-xs text-slate-400">แต้ม</span>
            </div>
          </div>
        </div>

      </div>

      {/* 4. Compact Pinfall Keypad (ย่อขนาดลง และสามารถซ่อนได้ - ซ่อนเป็น Default) */}
      {showKeypad && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 shadow-xl backdrop-blur-md animate-fadeIn">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-white">
                แผงปุ่มกดจำนวนพิน (สำหรับหน้าจอสัมผัส)
              </span>
              <span className="text-[11px] text-slate-400">
                • กำลังกรอก: <strong>เฟรม {activeFrame + 1}</strong> (ลูกที่ {activeRoll + 1})
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowKeypad(false)}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>ซ่อนแผงปุ่ม</span>
            </button>
          </div>

          {/* Compact Pin Buttons (0 to 10) in Single Responsive Row */}
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 sm:gap-2">
            {Array.from({ length: 11 }, (_, pin) => {
              const isStrikeOption = pin === 10;
              const isSpareOption = activeRoll === 1 && (framesInput[activeFrame]?.[0] ?? 0) + pin === 10;

              return (
                <button
                  key={pin}
                  type="button"
                  onClick={() => handleEnterPin(pin)}
                  className={`h-9 rounded-xl border text-center transition flex flex-col items-center justify-center active:scale-95 ${
                    isStrikeOption
                      ? 'bg-amber-500/25 hover:bg-amber-500/40 text-amber-300 border-amber-500/50'
                      : isSpareOption
                      ? 'bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-300 border-cyan-500/50'
                      : 'bg-slate-950 hover:bg-slate-800 text-white border-slate-800 hover:border-slate-700'
                  }`}
                  title={`กรอก ${pin} พิน`}
                >
                  <span className="text-xs font-black font-mono tabular-nums">
                    {pin === 10 ? '10 (X)' : pin === 0 ? '0 (-)' : pin}
                  </span>
                </button>
              );
            })}

            {/* Next Frame Button */}
            <button
              type="button"
              onClick={() => {
                if (activeFrame < 9) {
                  focusRollInput(activeFrame + 1, 0);
                }
              }}
              disabled={activeFrame >= 9}
              className="h-9 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-center transition flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
              title="ข้ามไปเฟรมถัดไป"
            >
              <ChevronRight className="w-4 h-4 text-indigo-400" />
            </button>
          </div>
        </div>
      )}

      {/* 5. Pin Deck (ผังพินแสดงเป็นข้อมูลเท่านั้น - Informational Display Only) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
              <Target className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>ผังตำแหน่งพินมาตรฐาน 10 พิน (10-Pin Bowling Deck)</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  ข้อมูลอ้างอิงเท่านั้น
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                ตำแหน่งมาตรฐานของพินโบว์ลิ่ง 10 พิน เรียง 4 แถวรูปสามเหลี่ยม
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>พินที่ตั้งอยู่ในเฟรมปัจจุบัน: <strong className="text-cyan-400 font-bold">{currentStandingPins}</strong> / 10 พิน</span>
          </div>
        </div>

        {/* Informational Graphic: 10 Pins Pyramid & Labels */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80">
          
          {/* Visual Pins Diagram */}
          <div className="md:col-span-1 flex flex-col items-center gap-2.5 py-2.5 px-3 rounded-2xl bg-slate-900/50 dark:bg-slate-900/80 border border-slate-700/40 dark:border-slate-800">
            {/* Row 4: 7, 8, 9, 10 */}
            <div className="flex items-center gap-3 sm:gap-4">
              {[7, 8, 9, 10].map(pinNum => {
                const isStanding = pinNum <= currentStandingPins;
                return (
                  <div
                    key={pinNum}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-[11px] sm:text-xs font-black shadow-sm transition ${
                      isStanding
                        ? 'pin-node-standing bg-white border-rose-600 ring-2 ring-rose-500/25'
                        : 'pin-node-fallen bg-slate-200 dark:bg-slate-900 border-slate-300 dark:border-slate-800 opacity-40'
                    }`}
                    style={{ color: isStanding ? '#0f172a' : '#64748b' }}
                  >
                    {pinNum}
                  </div>
                );
              })}
            </div>

            {/* Row 3: 4, 5, 6 */}
            <div className="flex items-center gap-4 sm:gap-5">
              {[4, 5, 6].map(pinNum => {
                const isStanding = pinNum <= currentStandingPins;
                return (
                  <div
                    key={pinNum}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-[11px] sm:text-xs font-black shadow-sm transition ${
                      isStanding
                        ? 'pin-node-standing bg-white border-rose-600 ring-2 ring-rose-500/25'
                        : 'pin-node-fallen bg-slate-200 dark:bg-slate-900 border-slate-300 dark:border-slate-800 opacity-40'
                    }`}
                    style={{ color: isStanding ? '#0f172a' : '#64748b' }}
                  >
                    {pinNum}
                  </div>
                );
              })}
            </div>

            {/* Row 2: 2, 3 */}
            <div className="flex items-center gap-5 sm:gap-6">
              {[2, 3].map(pinNum => {
                const isStanding = pinNum <= currentStandingPins;
                return (
                  <div
                    key={pinNum}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-[11px] sm:text-xs font-black shadow-sm transition ${
                      isStanding
                        ? 'pin-node-standing bg-white border-rose-600 ring-2 ring-rose-500/25'
                        : 'pin-node-fallen bg-slate-200 dark:bg-slate-900 border-slate-300 dark:border-slate-800 opacity-40'
                    }`}
                    style={{ color: isStanding ? '#0f172a' : '#64748b' }}
                  >
                    {pinNum}
                  </div>
                );
              })}
            </div>

            {/* Row 1: Headpin 1 */}
            <div>
              <div
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center text-xs font-black shadow-md transition ${
                  1 <= currentStandingPins
                    ? 'pin-node-standing bg-white border-rose-600 ring-4 ring-rose-500/30'
                    : 'pin-node-fallen bg-slate-200 dark:bg-slate-900 border-slate-300 dark:border-slate-800 opacity-40'
                }`}
                style={{ color: 1 <= currentStandingPins ? '#0f172a' : '#64748b' }}
              >
                1
              </div>
            </div>
          </div>

          {/* Informational Pin Descriptions */}
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
            <div className="p-2.5 bg-slate-900/90 rounded-xl border border-slate-800">
              <strong className="text-amber-400 block mb-0.5">พิน 1 (Headpin):</strong>
              <span className="text-slate-400 text-[11px]">พินหัวแถวหน้าสุด เป็นจุดโฟกัสหลักเพื่อสร้างสไตรค์</span>
            </div>

            <div className="p-2.5 bg-slate-900/90 rounded-xl border border-slate-800">
              <strong className="text-indigo-400 block mb-0.5">Pocket 1-3 (ถนัดขวา) / 1-2 (ถนัดซ้าย):</strong>
              <span className="text-slate-400 text-[11px]">ร่องมุมระหว่างพิน 1 กับพินข้างเคียง โอกาสสไตรค์ 80%+</span>
            </div>

            <div className="p-2.5 bg-slate-900/90 rounded-xl border border-slate-800">
              <strong className="text-cyan-400 block mb-0.5">พิน 5 (Kingpin / Sleeper):</strong>
              <span className="text-slate-400 text-[11px]">พินกึ่งกลางหลังพิน 1 มักถูกบังในจังหวะการมอง</span>
            </div>

            <div className="p-2.5 bg-slate-900/90 rounded-xl border border-slate-800">
              <strong className="text-rose-400 block mb-0.5">พิน 7 และ 10 (Corner Pins):</strong>
              <span className="text-slate-400 text-[11px]">พินมุมซ้าย-ขวาสุดหลังสุด เป็นพินที่ต้องใช้สมาธิเก็บสแปร์สูง</span>
            </div>
          </div>

        </div>
      </div>

      {/* 6. Step-by-Step Scoring Explanation Narrative */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              คำอธิบายการคำนวณคะแนนทีละเฟรม (Step-by-step Frame Calculations)
            </h3>
            <p className="text-xs text-slate-400">
              รายละเอียดวิธีบวกแต้มและโบนัส Strike/Spare ตามกฎสากลในแต่ละเฟรม
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {gameScore.frames.map((frame) => {
            const fIdx = frame.frameNumber - 1;
            const isSelected = expandedFrameIndex === fIdx;

            return (
              <div
                key={frame.frameNumber}
                onClick={() => setExpandedFrameIndex(prev => prev === fIdx ? null : fIdx)}
                className={`p-3 rounded-2xl border transition flex items-start justify-between gap-3 cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500/50 ring-2 ring-amber-400 shadow-md'
                    : frame.runningTotal !== null
                    ? 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
                    : 'bg-slate-950/30 border-slate-900/60 opacity-60 hover:opacity-90'
                }`}
                title={`คลิกเพื่อขยายดูคำอธิบายการคำนวณคะแนนเฟรม ${frame.frameNumber}`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                    frame.isStrike
                      ? 'bg-amber-500 text-slate-950'
                      : frame.isSpare
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}>
                    F{frame.frameNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                      <span>
                        {frame.isStrike
                          ? '⚡ สไตรค์ (Strike)'
                          : frame.isSpare
                          ? '🎯 สแปร์ (Spare)'
                          : frame.isOpen
                          ? 'เฟรมเปิด (Open Frame)'
                          : 'กำลังแข่งขัน'}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] text-amber-400 font-normal">
                          (กำลังดูรายละเอียด)
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      {frame.explanation}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] text-slate-400 uppercase block font-medium">คะแนนสะสม</span>
                  <span className={`text-sm font-black font-mono tabular-nums ${
                    isSelected ? 'text-amber-400' : 'text-indigo-300'
                  }`}>
                    {frame.runningTotal !== null ? frame.runningTotal : '-'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
