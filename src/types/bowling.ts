/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Gender = 'ชาย' | 'หญิง' | 'ไม่ระบุ';

export type TeamCategory = 'ทั่วไป' | 'ชาย' | 'หญิง';

export type BoobyDisplayMode = 'both' | 'team' | 'player';

export type ActiveTab = 'score' | 'leaderboard' | 'summary' | 'calculator';

export interface Player {
  id: string;
  name: string;
  gender: Gender;
  games: number[]; // Game 1, Game 2, Game 3...
  strikes?: number; // จำนวน Strike สะสม (กรอกเองในหน้าบันทึกคะแนน)
}

export interface Team {
  id: string;
  name: string;
  round?: number; // รอบการแข่งขัน (ตัวเลข)
  lane?: number;  // หมายเลขเลน (ตัวเลข)
  isFamily?: boolean;
  genderCategory?: TeamCategory;
  players: Player[];
}

export type AwardRule = 'allow-multiple' | 'strict-one';

export interface CalculatedPlayer {
  id: string;
  name: string;
  gender: Gender;
  teamId: string;
  teamName: string;
  teamRound?: number;
  teamLane?: number;
  games: number[];
  totalScore: number;
  maxGameScore: number;
  avgScore: number;
  strikes: number;
}

export interface CalculatedTeam {
  id: string;
  name: string;
  round?: number;
  lane?: number;
  isFamily?: boolean;
  genderCategory?: TeamCategory;
  playerCount: number;
  totalScore: number;
  avgScore: number;
  totalStrikes: number;
}

/**
 * กำหนดจำนวนอันดับรางวัลที่ต้องการแจกในแต่ละหมวด (เช่น 1 อันดับ, 2 อันดับ, 3 อันดับ)
 */
export interface AwardPlacesConfig {
  teamOverall: number;    // ทีมรวมสูงสุด (default: 1)
  teamMale: number;       // ทีมชายสูงสุด (default: 1)
  teamFemale: number;     // ทีมหญิงสูงสุด (default: 1)
  seriesMale: number;     // เกมรวมชายสูงสุด (default: 1)
  seriesFemale: number;   // เกมรวมหญิงสูงสุด (default: 1)
  gameMale: number;       // เกมเดี่ยวชายสูงสุด (default: 1)
  gameFemale: number;     // เกมเดี่ยวหญิงสูงสุด (default: 1)
  familyTeam: number;     // ทีมครอบครัว (default: 1)
  booby: number;          // รางวัลบู้บี้ (default: 1)
  topStrike: number;      // รางวัล Top Strike (default: 1)
}

export const DEFAULT_AWARD_PLACES: AwardPlacesConfig = {
  teamOverall: 1,
  teamMale: 1,
  teamFemale: 1,
  seriesMale: 1,
  seriesFemale: 1,
  gameMale: 1,
  gameFemale: 1,
  familyTeam: 1,
  booby: 1,
  topStrike: 1,
};

export interface AwardWinnerPlace<T> {
  place: number;
  placeLabel: string;
  item: T;
  score: number;
}

export interface AwardTeamCategory {
  categoryKey: string;
  categoryTitle: string; // เช่น "ทีมรวมสูงสุด" (ไม่มีตัวเลขกำกับ)
  subTitle: string;
  places: AwardWinnerPlace<CalculatedTeam>[];
  winner: CalculatedTeam | null;
  score: number;
  unitLabel: string;
  trophyType: 'gold' | 'cyan' | 'pink' | 'emerald';
  rankText?: string;
}

export interface AwardPlayerCategory {
  categoryKey: string;
  categoryTitle: string; // เช่น "เกมรวมชายสูงสุด" (ไม่มีตัวเลขกำกับ)
  subTitle: string;
  places: AwardWinnerPlace<CalculatedPlayer>[];
  winner: CalculatedPlayer | null;
  score: number;
  unitLabel: string;
  trophyType: 'gold' | 'cyan' | 'pink' | 'indigo' | 'purple' | 'amber';
  awardType: 'series' | 'game' | 'strike';
  rankText?: string;
}

export interface BoobyPlace<T> {
  place: number;
  placeLabel: string;
  item: T;
  score: number;
  rankText: string;
}

export interface BoobyAwardResult {
  categoryKey: string;
  categoryTitle: string; // "รางวัลบู้บี้ (รองสุดท้าย)" (ไม่มีตัวเลขกำกับ)
  subTitle: string;
  teamPlaces: BoobyPlace<CalculatedTeam>[];
  playerPlaces: BoobyPlace<CalculatedPlayer>[];
  teamWinner: CalculatedTeam | null;
  teamRankText: string;
  playerWinner: CalculatedPlayer | null;
  playerRankText: string;
}

export interface TopStrikeAwardResult {
  categoryKey: string;
  categoryTitle: string; // "รางวัล Top Strike"
  subTitle: string;
  places: AwardWinnerPlace<CalculatedPlayer>[];
  winner: CalculatedPlayer | null;
  score: number;
  unitLabel: string;
  trophyType: 'amber';
  isActive: boolean; // มีผลเฉพาะเมื่อมีการกรอก Strike ในหน้าบันทึกคะแนน
}

export interface NineAwardsResult {
  // 1. ทีมรวมสูงสุด
  teamOverall: AwardTeamCategory;
  // 2. ทีมชายสูงสุด
  teamMale: AwardTeamCategory;
  // 3. ทีมหญิงสูงสุด
  teamFemale: AwardTeamCategory;
  // 4. เกมรวมชายสูงสุด
  seriesMale: AwardPlayerCategory;
  // 5. เกมรวมหญิงสูงสุด
  seriesFemale: AwardPlayerCategory;
  // 6. เกมเดี่ยวชายสูงสุด
  gameMale: AwardPlayerCategory;
  // 7. เกมเดี่ยวหญิงสูงสุด
  gameFemale: AwardPlayerCategory;
  // 8. ทีมครอบครัว (แสดงผลเฉพาะมีทีมครอบครัว)
  familyTeam: AwardTeamCategory | null;
  hasFamilyTeams: boolean;
  // 9. รางวัลบู้บี้
  booby: BoobyAwardResult;
  // 10. รางวัล Top Strike (แสดงผลเฉพาะเมื่อมีการกรอกคะแนน Strike)
  topStrike: TopStrikeAwardResult | null;
  hasTopStrike: boolean;
  // Metadata
  awardedPlayerIds: Set<string>;
  awardedTeamIds: Set<string>;
}

// Backward-compatibility aliases
export type AwardTeamWinner = AwardTeamCategory;
export type AwardPlayerWinner = AwardPlayerCategory;
