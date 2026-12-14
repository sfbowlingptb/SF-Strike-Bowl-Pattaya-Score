/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CalculatorMode = 'standard' | 'even-odd';
export type EvenOddRuleBasis = 'pins-left' | 'pins-down';

export interface FrameState {
  frameNumber: number; // 1 - 10
  rolls: (number | null)[]; // frames 1-9: length 2, frame 10: length 3
  isStrike: boolean;
  isSpare: boolean;
  isOpen: boolean;
  isComplete: boolean;
  frameScore: number | null; // Score earned strictly in this frame including bonuses
  runningTotal: number | null; // Cumulative score up to this frame
  explanation: string; // Thai explanation of scoring
  convertedByEvenOdd?: 'strike' | 'spare' | null;
}

export interface BowlingGameScore {
  frames: FrameState[];
  currentTotal: number;
  maxPossibleScore: number;
  strikesCount: number;
  sparesCount: number;
  openFramesCount: number;
  isGameComplete: boolean;
  cleanGamePercent: number;
}

/**
 * Helper to determine Even Strike / Odd Spare conversion for a roll 1
 */
export function evaluateEvenOddRoll(
  pinsKnockedDown: number,
  basis: EvenOddRuleBasis = 'pins-down'
): { isStrike: boolean; isSpare: boolean; note: string } {
  // If all 10 pins knocked down, naturally a strike
  if (pinsKnockedDown === 10) {
    return { isStrike: true, isSpare: false, note: 'ล้มหมด 10 พิน = สไตรค์ (Strike)' };
  }

  if (basis === 'pins-left') {
    const pinsLeft = 10 - pinsKnockedDown;
    const isEven = pinsLeft % 2 === 0;
    if (isEven) {
      return {
        isStrike: true,
        isSpare: false,
        note: `ล้ม ${pinsKnockedDown} พิน (เหลือ ${pinsLeft} พิน - เลขคู่) ➔ สไตรค์ (Strike ⚡)`
      };
    } else {
      return {
        isStrike: false,
        isSpare: true,
        note: `ล้ม ${pinsKnockedDown} พิน (เหลือ ${pinsLeft} พิน - เลขคี่) ➔ สแปร์ (Spare 🎯)`
      };
    }
  } else {
    // basis === 'pins-down'
    if (pinsKnockedDown === 0) {
      return { isStrike: false, isSpare: false, note: 'ล้ม 0 พิน = ไม่ได้แต้ม (Open)' };
    }
    const isEven = pinsKnockedDown % 2 === 0;
    if (isEven) {
      return {
        isStrike: true,
        isSpare: false,
        note: `ล้ม ${pinsKnockedDown} พิน (เลขคู่) ➔ สไตรค์ (Strike ⚡)`
      };
    } else {
      return {
        isStrike: false,
        isSpare: true,
        note: `ล้ม ${pinsKnockedDown} พิน (เลขคี่) ➔ สแปร์ (Spare 🎯)`
      };
    }
  }
}

/**
 * Calculates complete 10-frame bowling score
 */
export function calculateBowlingGame(
  framesInput: (number | null)[][],
  mode: CalculatorMode = 'standard',
  evenOddBasis: EvenOddRuleBasis = 'pins-down',
  skipSimulation = false
): BowlingGameScore {
  const frames: FrameState[] = [];
  
  // 1. First Pass: Identify frame status & rolls
  for (let f = 0; f < 10; f++) {
    const rawRolls = framesInput[f] || [];
    const isTenth = f === 9;
    const rollCount = isTenth ? 3 : 2;
    const rolls: (number | null)[] = [
      rawRolls[0] !== undefined ? rawRolls[0] : null,
      rawRolls[1] !== undefined ? rawRolls[1] : null,
    ];
    if (isTenth) {
      rolls.push(rawRolls[2] !== undefined ? rawRolls[2] : null);
    }

    let isStrike = false;
    let isSpare = false;
    let isOpen = false;
    let isComplete = false;
    let convertedByEvenOdd: 'strike' | 'spare' | null = null;

    const r1 = rolls[0];
    const r2 = rolls[1];
    const r3 = isTenth ? rolls[2] : null;

    if (!isTenth) {
      // Frames 1 - 9
      if (r1 !== null) {
        if (mode === 'even-odd') {
          const evalResult = evaluateEvenOddRoll(r1, evenOddBasis);
          if (evalResult.isStrike) {
            isStrike = true;
            isComplete = true;
            convertedByEvenOdd = 'strike';
          } else if (evalResult.isSpare) {
            isSpare = true;
            isComplete = true;
            convertedByEvenOdd = 'spare';
          } else {
            // Open (e.g. 0 pins down in pins-down mode)
            if (r2 !== null) {
              isComplete = true;
              isOpen = true;
            }
          }
        } else {
          // Standard mode
          if (r1 === 10) {
            isStrike = true;
            isComplete = true;
          } else if (r2 !== null) {
            isComplete = true;
            if (r1 + r2 === 10) {
              isSpare = true;
            } else {
              isOpen = true;
            }
          }
        }
      }
    } else {
      // Frame 10
      if (r1 !== null) {
        if (mode === 'even-odd') {
          const eval1 = evaluateEvenOddRoll(r1, evenOddBasis);
          if (eval1.isStrike) {
            isStrike = true;
            convertedByEvenOdd = 'strike';
            // Bonus rolls 2 and 3
            if (r2 !== null && r3 !== null) {
              isComplete = true;
            }
          } else if (eval1.isSpare) {
            isSpare = true;
            convertedByEvenOdd = 'spare';
            // Bonus roll 3
            if (r3 !== null) {
              isComplete = true;
            }
          } else {
            if (r2 !== null) {
              isComplete = true;
              isOpen = true;
            }
          }
        } else {
          // Standard Mode Frame 10
          if (r1 === 10) {
            isStrike = true;
            if (r2 !== null && r3 !== null) {
              isComplete = true;
            }
          } else if (r2 !== null) {
            if (r1 + r2 === 10) {
              isSpare = true;
              if (r3 !== null) {
                isComplete = true;
              }
            } else {
              isOpen = true;
              isComplete = true;
            }
          }
        }
      }
    }

    frames.push({
      frameNumber: f + 1,
      rolls,
      isStrike,
      isSpare,
      isOpen,
      isComplete,
      frameScore: null,
      runningTotal: null,
      explanation: '',
      convertedByEvenOdd
    });
  }

  // 2. Linearize rolls for forward bonus lookahead
  // We need to know the effective pinfall for each roll
  interface FlatRoll {
    frameIndex: number;
    rollIndex: number;
    pins: number;
    isStrike: boolean;
    isSpare: boolean;
  }

  const flatRolls: FlatRoll[] = [];
  for (let f = 0; f < 10; f++) {
    const frame = frames[f];
    const isTenth = f === 9;
    const r1 = frame.rolls[0];
    const r2 = frame.rolls[1];
    const r3 = isTenth ? frame.rolls[2] : null;

    if (r1 !== null) {
      if (!isTenth) {
        if (frame.isStrike) {
          flatRolls.push({ frameIndex: f, rollIndex: 0, pins: 10, isStrike: true, isSpare: false });
        } else if (frame.isSpare) {
          flatRolls.push({ frameIndex: f, rollIndex: 0, pins: r1, isStrike: false, isSpare: false });
          flatRolls.push({ frameIndex: f, rollIndex: 1, pins: 10 - r1, isStrike: false, isSpare: true });
        } else {
          flatRolls.push({ frameIndex: f, rollIndex: 0, pins: r1, isStrike: false, isSpare: false });
          if (r2 !== null) {
            flatRolls.push({ frameIndex: f, rollIndex: 1, pins: r2, isStrike: false, isSpare: false });
          }
        }
      } else {
        // Frame 10 flat rolls
        if (frame.convertedByEvenOdd === 'strike') {
          flatRolls.push({ frameIndex: f, rollIndex: 0, pins: 10, isStrike: true, isSpare: false });
        } else {
          flatRolls.push({ frameIndex: f, rollIndex: 0, pins: r1, isStrike: r1 === 10, isSpare: false });
        }

        if (r2 !== null) {
          const isF10R2Strike = r2 === 10;
          const isF10Spare = !frame.isStrike && (r1 + r2 === 10 || frame.convertedByEvenOdd === 'spare');
          flatRolls.push({
            frameIndex: f,
            rollIndex: 1,
            pins: frame.convertedByEvenOdd === 'spare' ? (10 - r1) : r2,
            isStrike: isF10R2Strike,
            isSpare: isF10Spare
          });
        }

        if (r3 !== null) {
          flatRolls.push({
            frameIndex: f,
            rollIndex: 2,
            pins: r3,
            isStrike: r3 === 10,
            isSpare: false
          });
        }
      }
    }
  }

  // 3. Second Pass: Calculate Frame Scores & Explanations
  let running = 0;
  let canContinueRunning = true;

  for (let f = 0; f < 10; f++) {
    const frame = frames[f];
    const isTenth = f === 9;

    if (!isTenth) {
      if (frame.isStrike) {
        // Find index of this strike in flatRolls
        const myIdx = flatRolls.findIndex(r => r.frameIndex === f && r.rollIndex === 0);
        const next1 = flatRolls[myIdx + 1];
        const next2 = flatRolls[myIdx + 2];

        if (next1 && next2) {
          frame.frameScore = 10 + next1.pins + next2.pins;
          if (canContinueRunning) {
            running += frame.frameScore;
            frame.runningTotal = running;
          }
          const ruleTag = frame.convertedByEvenOdd ? ' (แปลงจากคู่สไตรค์)' : '';
          frame.explanation = `สไตรค์${ruleTag}: 10 + โบนัส 2 ลูกถัดไป (${next1.pins} + ${next2.pins}) = ${frame.frameScore} แต้ม`;
        } else {
          canContinueRunning = false;
          const ruleTag = frame.convertedByEvenOdd ? ' (แปลงจากคู่สไตรค์)' : '';
          frame.explanation = `สไตรค์${ruleTag}: รอคะแนนโบนัสจากการโยน 2 ครั้งถัดไป`;
        }
      } else if (frame.isSpare) {
        const myIdx = flatRolls.findIndex(r => r.frameIndex === f && r.rollIndex === 1);
        const next1 = flatRolls[myIdx + 1];

        if (next1) {
          frame.frameScore = 10 + next1.pins;
          if (canContinueRunning) {
            running += frame.frameScore;
            frame.runningTotal = running;
          }
          const ruleTag = frame.convertedByEvenOdd ? ' (แปลงจากคี่สแปร์)' : '';
          frame.explanation = `สแปร์${ruleTag}: 10 + โบนัส 1 ลูกถัดไป (${next1.pins}) = ${frame.frameScore} แต้ม`;
        } else {
          canContinueRunning = false;
          const ruleTag = frame.convertedByEvenOdd ? ' (แปลงจากคี่สแปร์)' : '';
          frame.explanation = `สแปร์${ruleTag}: รอคะแนนโบนัสจากการโยน 1 ครั้งถัดไป`;
        }
      } else if (frame.isOpen) {
        const r1 = frame.rolls[0] || 0;
        const r2 = frame.rolls[1] || 0;
        frame.frameScore = r1 + r2;
        if (canContinueRunning) {
          running += frame.frameScore;
          frame.runningTotal = running;
        }
        frame.explanation = `เฟรมเปิด (Open): โยนลูกแรก ${r1} + ลูกสอง ${r2} = ${frame.frameScore} แต้ม`;
      } else {
        // Incomplete frame
        canContinueRunning = false;
        if (frame.rolls[0] !== null) {
          frame.explanation = `โยนลูกแรกได้ ${frame.rolls[0]} แต้ม (รอโยนลูกที่สอง)`;
        } else {
          frame.explanation = 'ยังไม่ได้โยนในเฟรมนี้';
        }
      }
    } else {
      // Frame 10
      const r1 = frame.rolls[0];
      const r2 = frame.rolls[1];
      const r3 = frame.rolls[2];

      if (r1 !== null) {
        const p1 = frame.convertedByEvenOdd === 'strike' ? 10 : r1;
        const p2 = frame.convertedByEvenOdd === 'spare' ? (10 - r1) : (r2 || 0);
        const p3 = r3 || 0;

        if (frame.isStrike) {
          if (r2 !== null && r3 !== null) {
            frame.frameScore = p1 + p2 + p3;
            if (canContinueRunning) {
              running += frame.frameScore;
              frame.runningTotal = running;
            }
            frame.explanation = `เฟรม 10 สไตรค์: ${p1} + โบนัส (${p2} + ${p3}) = ${frame.frameScore} แต้ม`;
          } else {
            canContinueRunning = false;
            frame.explanation = 'เฟรม 10: ได้สไตรค์ รอโยนลูกโบนัสเพิ่ม';
          }
        } else if (frame.isSpare) {
          if (r3 !== null) {
            frame.frameScore = 10 + p3;
            if (canContinueRunning) {
              running += frame.frameScore;
              frame.runningTotal = running;
            }
            frame.explanation = `เฟรม 10 สแปร์: 10 + โบนัสลูกที่ 3 (${p3}) = ${frame.frameScore} แต้ม`;
          } else {
            canContinueRunning = false;
            frame.explanation = 'เฟรม 10: ได้สแปร์ รอโยนลูกโบนัสลูกที่ 3';
          }
        } else if (r2 !== null) {
          // Open in frame 10
          frame.frameScore = p1 + p2;
          if (canContinueRunning) {
            running += frame.frameScore;
            frame.runningTotal = running;
          }
          frame.explanation = `เฟรม 10 (Open): ${p1} + ${p2} = ${frame.frameScore} แต้ม`;
        }
      }
    }
  }

  // Calculate current score (sum of all completed frameScores, or current running total if available)
  let currentTotal = 0;
  for (let f = 9; f >= 0; f--) {
    if (frames[f].runningTotal !== null) {
      currentTotal = frames[f].runningTotal as number;
      break;
    }
  }

  // 4. Calculate Max Possible Score Remaining
  // If every future unbowled roll were a Strike (10 pins)
  const maxPossibleScore = skipSimulation
    ? currentTotal
    : calculateMaxPossibleScore(frames, mode);

  // Statistics
  const strikesCount = frames.filter(f => f.isStrike).length;
  const sparesCount = frames.filter(f => f.isSpare).length;
  const openFramesCount = frames.filter(f => f.isOpen).length;
  const isGameComplete = frames.every(f => f.isComplete);
  const cleanFrames = strikesCount + sparesCount;
  const cleanGamePercent = Math.round((cleanFrames / 10) * 100);

  return {
    frames,
    currentTotal,
    maxPossibleScore,
    strikesCount,
    sparesCount,
    openFramesCount,
    isGameComplete,
    cleanGamePercent
  };
}

/**
 * Calculates theoretical maximum possible score if all remaining rolls are strikes (300 scale)
 */
function calculateMaxPossibleScore(
  frames: FrameState[],
  mode: CalculatorMode
): number {
  // Construct a hypothetical full game filling remaining rolls with 10s
  const filledFrames: (number | null)[][] = [];

  for (let f = 0; f < 10; f++) {
    const isTenth = f === 9;
    const original = frames[f].rolls;

    if (!isTenth) {
      if (frames[f].isStrike) {
        filledFrames.push([10, null]);
      } else if (frames[f].isSpare) {
        filledFrames.push([original[0] ?? 9, 10 - (original[0] ?? 9)]);
      } else if (frames[f].isOpen) {
        filledFrames.push([original[0] ?? 0, original[1] ?? 0]);
      } else if (original[0] !== null) {
        // Bowled roll 1 only
        filledFrames.push([original[0], 10 - original[0]]); // Hypothetical spare
      } else {
        // Not bowled yet
        filledFrames.push([10, null]); // Strike
      }
    } else {
      // Frame 10
      const r1 = original[0] !== null ? original[0] : 10;
      let r2 = original[1] !== null ? original[1] : 10;
      let r3 = original[2] !== null ? original[2] : 10;

      if (original[0] !== null && original[0] < 10 && original[1] === null) {
        r2 = 10 - original[0]; // Spare
        r3 = 10;
      }
      filledFrames.push([r1, r2, r3]);
    }
  }

  const simulated = calculateBowlingGame(filledFrames, 'standard', 'pins-left', true);
  return Math.min(300, Math.max(0, simulated.currentTotal));
}
