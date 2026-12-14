/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Team, 
  CalculatedPlayer, 
  CalculatedTeam, 
  AwardRule, 
  NineAwardsResult,
  AwardTeamCategory,
  AwardPlayerCategory,
  AwardWinnerPlace,
  BoobyAwardResult,
  BoobyPlace,
  TopStrikeAwardResult,
  AwardPlacesConfig,
  DEFAULT_AWARD_PLACES,
  BoobyDisplayMode
} from '../types/bowling';

/**
 * Calculates all player stats across all teams.
 */
export function calculateAllPlayers(teams: Team[], gameCount: number): CalculatedPlayer[] {
  const result: CalculatedPlayer[] = [];

  teams.forEach(team => {
    team.players.forEach(player => {
      // Ensure games array matches the gameCount
      const games = [...(player.games || [])].slice(0, gameCount);
      while (games.length < gameCount) {
        games.push(0);
      }

      const totalScore = games.reduce((sum, g) => sum + (Number(g) || 0), 0);
      const validGames = games.filter(g => Number(g) > 0);
      const maxGameScore = games.length > 0 ? Math.max(...games.map(g => Number(g) || 0)) : 0;
      const countForAvg = validGames.length > 0 ? validGames.length : gameCount;
      const avgScore = countForAvg > 0 ? Number((totalScore / countForAvg).toFixed(1)) : 0;
      const strikes = Number(player.strikes) || 0;

      result.push({
        id: player.id,
        name: player.name,
        gender: player.gender,
        teamId: team.id,
        teamName: team.name,
        teamRound: team.round,
        teamLane: team.lane,
        games,
        totalScore,
        maxGameScore,
        avgScore,
        strikes
      });
    });
  });

  return result;
}

/**
 * Calculates team standings and summary stats.
 */
export function calculateTeams(teams: Team[], calculatedPlayers: CalculatedPlayer[]): CalculatedTeam[] {
  const teamList: CalculatedTeam[] = teams.map(team => {
    const teamPlayers = calculatedPlayers.filter(p => p.teamId === team.id);
    const totalScore = teamPlayers.reduce((sum, p) => sum + p.totalScore, 0);
    const totalStrikes = teamPlayers.reduce((sum, p) => sum + (p.strikes || 0), 0);
    const playerCount = teamPlayers.length;
    const avgScore = playerCount > 0 ? Number((totalScore / playerCount).toFixed(1)) : 0;

    return {
      id: team.id,
      name: team.name,
      round: team.round,
      lane: team.lane,
      isFamily: !!team.isFamily,
      genderCategory: team.genderCategory || 'ทั่วไป',
      playerCount,
      totalScore,
      avgScore,
      totalStrikes
    };
  });

  // Sort by totalScore desc, then by avgScore desc, then by totalStrikes desc
  return teamList.sort(
    (a, b) => b.totalScore - a.totalScore || b.avgScore - a.avgScore || b.totalStrikes - a.totalStrikes
  );
}

/**
 * Returns formatted rank place label (supports 1-10 places).
 */
export function getPlaceLabel(place: number): string {
  if (place === 1) {
    return 'ชนะเลิศ (อันดับ 1)';
  }
  if (place >= 2 && place <= 10) {
    return `รองชนะเลิศอันดับ ${place - 1} (อันดับ ${place})`;
  }
  return `อันดับ ${place}`;
}

/**
 * Computes all tournament awards based on explicit tournament exclusivity rules:
 * 1. ทีมที่ได้รางวัลทีมรวมแล้วจะไม่ได้รางวัลอะไรเลย ยกเว้น Top Strike
 * 2. ทีมชาย/หญิงสูงสุด เมื่อได้แล้ว จะไม่ได้รางวัลเดี่ยวใดๆ
 * 3. รางวัลเดี่ยวทั้งหมด จะต้องไม่ได้รางวัลทีมมาก่อน
 * 4. รางวัล Top Strike จะสามารถรับซ้ำได้เพียงรางวัลเดียว (และต้องกรอกเอง ถ้าไม่กรอกจะไม่มีรางวัลนี้)
 * 5. แต่ละรางวัลสามารถกำหนดจำนวนอันดับได้ตาม placesConfig
 */
export function calculateNineAwards(
  teams: Team[],
  calculatedPlayers: CalculatedPlayer[],
  calculatedTeams: CalculatedTeam[],
  awardRule: AwardRule = 'strict-one',
  placesConfig: AwardPlacesConfig = DEFAULT_AWARD_PLACES,
  boobyDisplayMode: BoobyDisplayMode = 'both'
): NineAwardsResult {
  // Tracking sets for mutual exclusion
  const overallWinningTeamIds = new Set<string>();
  const genderWinningTeamIds = new Set<string>();
  const awardedTeamIds = new Set<string>();

  const overallTeamPlayerIds = new Set<string>();
  const genderTeamPlayerIds = new Set<string>();
  const allTeamWinnerPlayerIds = new Set<string>();
  const awardedPlayerIds = new Set<string>();

  // Helper to test if a team is a Men's team
  const isMenTeam = (t: CalculatedTeam): boolean => {
    const rawTeam = teams.find(rt => rt.id === t.id);
    if (!rawTeam) return false;
    if (rawTeam.genderCategory === 'ชาย') return true;
    const playersInTeam = calculatedPlayers.filter(p => p.teamId === t.id);
    return playersInTeam.length > 0 && playersInTeam.every(p => p.gender === 'ชาย');
  };

  // Helper to test if a team is a Women's team
  const isWomenTeam = (t: CalculatedTeam): boolean => {
    const rawTeam = teams.find(rt => rt.id === t.id);
    if (!rawTeam) return false;
    if (rawTeam.genderCategory === 'หญิง') return true;
    const playersInTeam = calculatedPlayers.filter(p => p.teamId === t.id);
    return playersInTeam.length > 0 && playersInTeam.every(p => p.gender === 'หญิง');
  };

  // -------------------------------------------------------------
  // 1. ทีมรวมสูงสุด (Overall Team High Total)
  // Rule: ทีมที่ได้รางวัลทีมรวมแล้ว จะไม่ได้รางวัลอะไรเลย ยกเว้น Top Strike
  // -------------------------------------------------------------
  const overallTeamCandidates = calculatedTeams.filter(t => t.totalScore > 0);
  const overallPlacesCount = Math.max(1, placesConfig.teamOverall || 1);
  const teamOverallPlaces: AwardWinnerPlace<CalculatedTeam>[] = [];

  for (let i = 0; i < overallPlacesCount && i < overallTeamCandidates.length; i++) {
    const winnerTeam = overallTeamCandidates[i];
    teamOverallPlaces.push({
      place: i + 1,
      placeLabel: getPlaceLabel(i + 1),
      item: winnerTeam,
      score: winnerTeam.totalScore
    });

    // Mark as overall team winner
    overallWinningTeamIds.add(winnerTeam.id);
    awardedTeamIds.add(winnerTeam.id);

    // Mark all players in this team
    const members = calculatedPlayers.filter(p => p.teamId === winnerTeam.id);
    members.forEach(p => {
      overallTeamPlayerIds.add(p.id);
      allTeamWinnerPlayerIds.add(p.id);
    });
  }

  const teamOverallAward: AwardTeamCategory = {
    categoryKey: 'team-overall',
    categoryTitle: 'ทีมรวมสูงสุด',
    subTitle: 'คะแนนรวมทีมสูงสุดตลอดทัวร์นาเมนต์ (Overall Team High Total)',
    places: teamOverallPlaces,
    winner: teamOverallPlaces[0]?.item || null,
    score: teamOverallPlaces[0]?.score || 0,
    unitLabel: 'แต้มรวมทีม',
    trophyType: 'gold',
    rankText: teamOverallPlaces[0] ? 'คะแนนรวมสูงสุดทุกประเภททีม' : undefined
  };

  // -------------------------------------------------------------
  // 2. ทีมชายสูงสุด (Men's Team High Total)
  // Rule: ไม่รวมทีมที่ได้รางวัลทีมรวมสูงสุด, และสมาชิกจะไม่ได้รางวัลเดี่ยวใดๆ
  // -------------------------------------------------------------
  const menCandidates = calculatedTeams.filter(
    t => isMenTeam(t) && !overallWinningTeamIds.has(t.id) && t.totalScore > 0
  );
  const menPlacesCount = Math.max(1, placesConfig.teamMale || 1);
  const teamMalePlaces: AwardWinnerPlace<CalculatedTeam>[] = [];

  for (let i = 0; i < menPlacesCount && i < menCandidates.length; i++) {
    const winnerTeam = menCandidates[i];
    teamMalePlaces.push({
      place: i + 1,
      placeLabel: getPlaceLabel(i + 1),
      item: winnerTeam,
      score: winnerTeam.totalScore
    });

    genderWinningTeamIds.add(winnerTeam.id);
    awardedTeamIds.add(winnerTeam.id);

    const members = calculatedPlayers.filter(p => p.teamId === winnerTeam.id);
    members.forEach(p => {
      genderTeamPlayerIds.add(p.id);
      allTeamWinnerPlayerIds.add(p.id);
    });
  }

  const teamMaleAward: AwardTeamCategory = {
    categoryKey: 'team-male',
    categoryTitle: 'ทีมชายสูงสุด',
    subTitle: "คะแนนรวมทีมชายสูงสุด (Men's Team High Total)",
    places: teamMalePlaces,
    winner: teamMalePlaces[0]?.item || null,
    score: teamMalePlaces[0]?.score || 0,
    unitLabel: 'แต้มรวมทีม',
    trophyType: 'cyan',
    rankText: teamMalePlaces[0] ? `คะแนนรวมสูงสุดในประเภททีมชาย` : undefined
  };

  // -------------------------------------------------------------
  // 3. ทีมหญิงสูงสุด (Women's Team High Total)
  // Rule: ไม่รวมทีมที่ได้รางวัลทีมรวมสูงสุด, และสมาชิกจะไม่ได้รางวัลเดี่ยวใดๆ
  // -------------------------------------------------------------
  const womenCandidates = calculatedTeams.filter(
    t => isWomenTeam(t) && !overallWinningTeamIds.has(t.id) && t.totalScore > 0
  );
  const womenPlacesCount = Math.max(1, placesConfig.teamFemale || 1);
  const teamFemalePlaces: AwardWinnerPlace<CalculatedTeam>[] = [];

  for (let i = 0; i < womenPlacesCount && i < womenCandidates.length; i++) {
    const winnerTeam = womenCandidates[i];
    teamFemalePlaces.push({
      place: i + 1,
      placeLabel: getPlaceLabel(i + 1),
      item: winnerTeam,
      score: winnerTeam.totalScore
    });

    genderWinningTeamIds.add(winnerTeam.id);
    awardedTeamIds.add(winnerTeam.id);

    const members = calculatedPlayers.filter(p => p.teamId === winnerTeam.id);
    members.forEach(p => {
      genderTeamPlayerIds.add(p.id);
      allTeamWinnerPlayerIds.add(p.id);
    });
  }

  const teamFemaleAward: AwardTeamCategory = {
    categoryKey: 'team-female',
    categoryTitle: 'ทีมหญิงสูงสุด',
    subTitle: "คะแนนรวมทีมหญิงสูงสุด (Women's Team High Total)",
    places: teamFemalePlaces,
    winner: teamFemalePlaces[0]?.item || null,
    score: teamFemalePlaces[0]?.score || 0,
    unitLabel: 'แต้มรวมทีม',
    trophyType: 'pink',
    rankText: teamFemalePlaces[0] ? `คะแนนรวมสูงสุดในประเภททีมหญิง` : undefined
  };

  // -------------------------------------------------------------
  // 4. ทีมครอบครัว (Family Team - แสดงผลเฉพาะมีทีมครอบครัว)
  // Rule: ไม่รวมทีมที่ได้รางวัลทีมรวมสูงสุด
  // -------------------------------------------------------------
  const rawFamilyTeams = calculatedTeams.filter(t => t.isFamily);
  const hasFamilyTeams = rawFamilyTeams.length > 0;
  let familyAward: AwardTeamCategory | null = null;

  if (hasFamilyTeams) {
    const familyCandidates = rawFamilyTeams.filter(
      t => !overallWinningTeamIds.has(t.id) && t.totalScore > 0
    );
    const familyPlacesCount = Math.max(1, placesConfig.familyTeam || 1);
    const teamFamilyPlaces: AwardWinnerPlace<CalculatedTeam>[] = [];

    for (let i = 0; i < familyPlacesCount && i < familyCandidates.length; i++) {
      const winnerTeam = familyCandidates[i];
      teamFamilyPlaces.push({
        place: i + 1,
        placeLabel: getPlaceLabel(i + 1),
        item: winnerTeam,
        score: winnerTeam.totalScore
      });

      awardedTeamIds.add(winnerTeam.id);
      if (awardRule === 'strict-one') {
        const members = calculatedPlayers.filter(p => p.teamId === winnerTeam.id);
        members.forEach(p => allTeamWinnerPlayerIds.add(p.id));
      }
    }

    familyAward = {
      categoryKey: 'team-family',
      categoryTitle: 'ทีมครอบครัว',
      subTitle: 'คะแนนรวมทีมครอบครัวสูงสุด (Best Family Team)',
      places: teamFamilyPlaces,
      winner: teamFamilyPlaces[0]?.item || null,
      score: teamFamilyPlaces[0]?.score || 0,
      unitLabel: 'แต้มรวมทีม',
      trophyType: 'pink',
      rankText: teamFamilyPlaces[0] ? 'คะแนนรวมสูงสุดในประเภททีมครอบครัว' : undefined
    };
  }

  // -------------------------------------------------------------
  // กฎรางวัลเดี่ยว (Individual Awards):
  // Rule: "รางวัลเดี่ยวทั้งหมด จะต้องไม่ได้รางวัลทีมมาก่อน"
  // ผู้เล่นที่ทีมได้รางวัลทีมรวม, ทีมชาย, หรือทีมหญิง จะไม่มีสิทธิ์ได้รางวัลเดี่ยว
  // -------------------------------------------------------------
  const isEligibleForIndividual = (p: CalculatedPlayer): boolean => {
    // If strict-one or user requested rule: team winners cannot get individual awards
    if (overallTeamPlayerIds.has(p.id)) return false;
    if (genderTeamPlayerIds.has(p.id)) return false;
    if (awardRule === 'strict-one' && allTeamWinnerPlayerIds.has(p.id)) return false;
    return true;
  };

  // Helper to pick individual winners
  const pickIndividualWinners = (
    candidates: CalculatedPlayer[],
    placesCount: number,
    scoreFn: (p: CalculatedPlayer) => number
  ): AwardWinnerPlace<CalculatedPlayer>[] => {
    const places: AwardWinnerPlace<CalculatedPlayer>[] = [];
    const needed = Math.max(1, placesCount || 1);

    for (const p of candidates) {
      if (places.length >= needed) break;
      if (scoreFn(p) <= 0) continue;

      // Check team exclusivity
      if (!isEligibleForIndividual(p)) continue;

      // Check already awarded individual award (if strict-one)
      if (awardRule === 'strict-one' && awardedPlayerIds.has(p.id)) continue;

      places.push({
        place: places.length + 1,
        placeLabel: getPlaceLabel(places.length + 1),
        item: p,
        score: scoreFn(p)
      });

      awardedPlayerIds.add(p.id);
    }

    // Fallback if strict filter had no candidates and candidates exist
    if (places.length === 0 && candidates.length > 0) {
      const eligibleFallback = candidates.filter(p => !overallTeamPlayerIds.has(p.id) && scoreFn(p) > 0);
      if (eligibleFallback.length > 0) {
        places.push({
          place: 1,
          placeLabel: getPlaceLabel(1),
          item: eligibleFallback[0],
          score: scoreFn(eligibleFallback[0])
        });
        awardedPlayerIds.add(eligibleFallback[0].id);
      }
    }

    return places;
  };

  const malePlayers = calculatedPlayers.filter(p => p.gender === 'ชาย');
  const femalePlayers = calculatedPlayers.filter(p => p.gender === 'หญิง');

  const sortedMaleSeries = [...malePlayers].sort(
    (a, b) => b.totalScore - a.totalScore || b.maxGameScore - a.maxGameScore
  );
  const sortedFemaleSeries = [...femalePlayers].sort(
    (a, b) => b.totalScore - a.totalScore || b.maxGameScore - a.maxGameScore
  );

  const sortedMaleGames = [...malePlayers].sort(
    (a, b) => b.maxGameScore - a.maxGameScore || b.totalScore - a.totalScore
  );
  const sortedFemaleGames = [...femalePlayers].sort(
    (a, b) => b.maxGameScore - a.maxGameScore || b.totalScore - a.totalScore
  );

  // 5. เกมรวมชายสูงสุด (High Series Men)
  const seriesMalePlaces = pickIndividualWinners(
    sortedMaleSeries,
    placesConfig.seriesMale,
    p => p.totalScore
  );
  const seriesMaleAward: AwardPlayerCategory = {
    categoryKey: 'series-male',
    categoryTitle: 'เกมรวมชายสูงสุด',
    subTitle: 'คะแนนรวมบุคคลชายสูงสุด (Men High Series)',
    places: seriesMalePlaces,
    winner: seriesMalePlaces[0]?.item || null,
    score: seriesMalePlaces[0]?.score || 0,
    unitLabel: 'แต้มรวมบุคคล',
    trophyType: 'cyan',
    awardType: 'series',
    rankText: seriesMalePlaces[0] ? 'คะแนนรวมสูงสุดในกลุ่มบุคคลชาย' : undefined
  };

  // 6. เกมรวมหญิงสูงสุด (High Series Women)
  const seriesFemalePlaces = pickIndividualWinners(
    sortedFemaleSeries,
    placesConfig.seriesFemale,
    p => p.totalScore
  );
  const seriesFemaleAward: AwardPlayerCategory = {
    categoryKey: 'series-female',
    categoryTitle: 'เกมรวมหญิงสูงสุด',
    subTitle: 'คะแนนรวมบุคคลหญิงสูงสุด (Women High Series)',
    places: seriesFemalePlaces,
    winner: seriesFemalePlaces[0]?.item || null,
    score: seriesFemalePlaces[0]?.score || 0,
    unitLabel: 'แต้มรวมบุคคล',
    trophyType: 'pink',
    awardType: 'series',
    rankText: seriesFemalePlaces[0] ? 'คะแนนรวมสูงสุดในกลุ่มบุคคลหญิง' : undefined
  };

  // 7. เกมเดี่ยวชายสูงสุด (High Game Men)
  const gameMalePlaces = pickIndividualWinners(
    sortedMaleGames,
    placesConfig.gameMale,
    p => p.maxGameScore
  );
  const gameMaleAward: AwardPlayerCategory = {
    categoryKey: 'game-male',
    categoryTitle: 'เกมเดี่ยวชายสูงสุด',
    subTitle: 'คะแนนเกมเดี่ยวบุคคลชายสูงสุด (Men High Game)',
    places: gameMalePlaces,
    winner: gameMalePlaces[0]?.item || null,
    score: gameMalePlaces[0]?.score || 0,
    unitLabel: 'แต้มเกมเดียว',
    trophyType: 'cyan',
    awardType: 'game',
    rankText: gameMalePlaces[0] ? 'คะแนนเกมเดี่ยวสูงสุด บุคคลชาย' : undefined
  };

  // 8. เกมเดี่ยวหญิงสูงสุด (High Game Women)
  const gameFemalePlaces = pickIndividualWinners(
    sortedFemaleGames,
    placesConfig.gameFemale,
    p => p.maxGameScore
  );
  const gameFemaleAward: AwardPlayerCategory = {
    categoryKey: 'game-female',
    categoryTitle: 'เกมเดี่ยวหญิงสูงสุด',
    subTitle: 'คะแนนเกมเดี่ยวบุคคลหญิงสูงสุด (Women High Game)',
    places: gameFemalePlaces,
    winner: gameFemalePlaces[0]?.item || null,
    score: gameFemalePlaces[0]?.score || 0,
    unitLabel: 'แต้มเกมเดียว',
    trophyType: 'pink',
    awardType: 'game',
    rankText: gameFemalePlaces[0] ? 'คะแนนเกมเดี่ยวสูงสุด บุคคลหญิง' : undefined
  };

  // -------------------------------------------------------------
  // 9. รางวัลบู้บี้ (Booby Prize - รองสุดท้าย)
  // กฎการคำนวณ:
  // - พิจารณาเฉพาะทีม/บุคคลที่มีคะแนนรวม > 0 (ลงแข่งขันจริง)
  // - อ้างอิงอันดับจริงจากตารางคะแนนรวมทั้งหมด:
  //   * ตัดอันดับสุดท้าย (บ๊วย: idx = total - 1) ออกเสมอ
  //   * ตัดอันดับ 1 ของการแข่งขัน (idx = 0) ออกเสมอ (อันดับ 1 ไม่มีทางได้รางวัลบู้บี้)
  //   * จึงต้องมีอย่างน้อย 3 ทีม/คน ที่มีคะแนน > 0 เพื่อหาอันดับรองสุดท้ายไล่ขึ้นไป
  // - โหมด strict-one: เคารพกฎไม่รับรางวัลซ้ำ (ทั้งรางวัลทีมและรางวัลเดี่ยว)
  //   และหากเปิดแสดงบู้บี้ทั้งคู่ ('both') สมาชิกของทีมที่ได้บู้บี้ทีมจะไม่รับบู้บี้บุคคลซ้ำ
  // - โหมด allow-multiple: ไม่ตัดสิทธิ์ข้ามหมวด (ให้ผู้ที่ได้อันดับรองสุดท้ายจริงๆ)
  // - ใช้เกณฑ์ tie-breaker เดียวกับตารางอันดับ
  // -------------------------------------------------------------
  const boobyTeamPlaces: BoobyPlace<CalculatedTeam>[] = [];
  const boobyWinningTeamIds = new Set<string>();
  const scoredTeams = calculatedTeams.filter(t => t.totalScore > 0);
  const boobyPlacesCount = Math.max(1, placesConfig.booby || 1);

  const isEligibleForBoobyTeam = (t: CalculatedTeam): boolean => {
    if (awardRule === 'allow-multiple') return true;
    if (overallWinningTeamIds.has(t.id)) return false;
    if (awardedTeamIds.has(t.id)) return false;
    return true;
  };

  if (scoredTeams.length >= 3) {
    const totalScoredTeams = scoredTeams.length;
    // Start from actual 2nd-to-last (total - 2) and stop before 1st place overall (idx >= 1)
    for (let idx = totalScoredTeams - 2; idx >= 1 && boobyTeamPlaces.length < boobyPlacesCount; idx--) {
      const team = scoredTeams[idx];
      if (!isEligibleForBoobyTeam(team)) continue;

      const actualRank = idx + 1;
      const fromBottom = totalScoredTeams - idx; // 2 = รองสุดท้าย, 3 = อันดับ 3 จากท้าย
      const placeIndex = boobyTeamPlaces.length;
      const isTrueSecondToLast = fromBottom === 2;

      boobyTeamPlaces.push({
        place: placeIndex + 1,
        placeLabel:
          placeIndex === 0
            ? 'รองชนะเลิศอันดับสุดท้าย (บู้บี้ทีม)'
            : `บู้บี้ทีม อันดับ ${placeIndex + 1} (อันดับ ${fromBottom} จากท้าย)`,
        item: team,
        score: team.totalScore,
        rankText: isTrueSecondToLast
          ? `อันดับ ${actualRank} จาก ${totalScoredTeams} ทีม (รองสุดท้าย)`
          : placeIndex === 0
            ? `อันดับ ${actualRank} จาก ${totalScoredTeams} ทีม (เลื่อนจากรองสุดท้าย • ไม่ซ้ำรางวัล)`
            : `อันดับ ${actualRank} จาก ${totalScoredTeams} ทีม (อันดับ ${fromBottom} จากท้าย)`
      });

      if (boobyDisplayMode !== 'player') {
        boobyWinningTeamIds.add(team.id);
      }
    }
  }

  const boobyPlayerPlaces: BoobyPlace<CalculatedPlayer>[] = [];
  const scoredPlayers = [...calculatedPlayers]
    .filter(p => p.totalScore > 0)
    .sort(
      (a, b) =>
        b.totalScore - a.totalScore ||
        b.maxGameScore - a.maxGameScore ||
        b.avgScore - a.avgScore ||
        (b.strikes || 0) - (a.strikes || 0)
    );

  const isEligibleForBoobyPlayer = (p: CalculatedPlayer): boolean => {
    if (awardRule === 'allow-multiple') return true;
    if (!isEligibleForIndividual(p)) return false;
    if (awardedPlayerIds.has(p.id)) return false;
    // In strict-one mode when both Team & Player Booby are active, don't double-award a Booby Team member
    if (boobyDisplayMode === 'both' && boobyWinningTeamIds.has(p.teamId)) return false;
    return true;
  };

  if (scoredPlayers.length >= 3) {
    const totalScoredPlayers = scoredPlayers.length;
    // Start from actual 2nd-to-last (total - 2) and stop before 1st place overall (idx >= 1)
    for (let idx = totalScoredPlayers - 2; idx >= 1 && boobyPlayerPlaces.length < boobyPlacesCount; idx--) {
      const player = scoredPlayers[idx];
      if (!isEligibleForBoobyPlayer(player)) continue;

      const actualRank = idx + 1;
      const fromBottom = totalScoredPlayers - idx; // 2 = รองสุดท้าย, 3 = อันดับ 3 จากท้าย
      const placeIndex = boobyPlayerPlaces.length;
      const isTrueSecondToLast = fromBottom === 2;

      boobyPlayerPlaces.push({
        place: placeIndex + 1,
        placeLabel:
          placeIndex === 0
            ? 'รองชนะเลิศอันดับสุดท้าย (บู้บี้บุคคล)'
            : `บู้บี้บุคคล อันดับ ${placeIndex + 1} (อันดับ ${fromBottom} จากท้าย)`,
        item: player,
        score: player.totalScore,
        rankText: isTrueSecondToLast
          ? `อันดับ ${actualRank} จาก ${totalScoredPlayers} คน (รองสุดท้าย)`
          : placeIndex === 0
            ? `อันดับ ${actualRank} จาก ${totalScoredPlayers} คน (เลื่อนจากรองสุดท้าย • ไม่ซ้ำรางวัล)`
            : `อันดับ ${actualRank} จาก ${totalScoredPlayers} คน (อันดับ ${fromBottom} จากท้าย)`
      });
    }
  }

  // Record active Booby winners in awarded sets for accurate metadata
  if (boobyDisplayMode !== 'player') {
    boobyTeamPlaces.forEach(p => awardedTeamIds.add(p.item.id));
  }
  if (boobyDisplayMode !== 'team') {
    boobyPlayerPlaces.forEach(p => awardedPlayerIds.add(p.item.id));
  }

  const boobyAward: BoobyAwardResult = {
    categoryKey: 'booby',
    categoryTitle: 'รางวัลบู้บี้ (รองสุดท้าย)',
    subTitle: 'รางวัลอันดับรองสุดท้าย ทั้งประเภททีมและประเภทบุคคล (Second-to-last Place)',
    teamPlaces: boobyTeamPlaces,
    playerPlaces: boobyPlayerPlaces,
    teamWinner: boobyTeamPlaces[0]?.item || null,
    teamRankText: boobyTeamPlaces[0]?.rankText || '',
    playerWinner: boobyPlayerPlaces[0]?.item || null,
    playerRankText: boobyPlayerPlaces[0]?.rankText || ''
  };

  // -------------------------------------------------------------
  // 10. รางวัล Top Strike
  // Rule:
  // - "ส่วนนี้จะต้องกรอกเองในหน้าใส่คะแนน ถ้าไม่กรอกจะไม่มีรางวัลนี้"
  // - "รางวัล Top Strike จะสามารถรับซ้ำได้เพียงรางวัลเดียว"
  // -------------------------------------------------------------
  const playersWithStrikes = calculatedPlayers.filter(p => (p.strikes || 0) > 0);
  const hasTopStrike = playersWithStrikes.length > 0;
  let topStrikeAward: TopStrikeAwardResult | null = null;

  if (hasTopStrike) {
    const sortedStrikes = [...playersWithStrikes].sort(
      (a, b) => (b.strikes || 0) - (a.strikes || 0) || b.totalScore - a.totalScore
    );
    const strikePlacesCount = Math.max(1, placesConfig.topStrike || 1);
    const strikePlaces: AwardWinnerPlace<CalculatedPlayer>[] = [];

    for (let i = 0; i < strikePlacesCount && i < sortedStrikes.length; i++) {
      const player = sortedStrikes[i];
      strikePlaces.push({
        place: i + 1,
        placeLabel: getPlaceLabel(i + 1),
        item: player,
        score: player.strikes || 0
      });
      // Note: Top Strike is exempt from mutual exclusion ("จะสามารถรับซ้ำได้เพียงรางวัลเดียว")
    }

    topStrikeAward = {
      categoryKey: 'top-strike',
      categoryTitle: 'รางวัล Top Strike',
      subTitle: 'ผู้ที่โยนสไตรค์ได้มากที่สุดตลอดการแข่งขัน (Highest Strikes Count)',
      places: strikePlaces,
      winner: strikePlaces[0]?.item || null,
      score: strikePlaces[0]?.score || 0,
      unitLabel: 'Strike',
      trophyType: 'amber',
      isActive: true
    };
  }

  return {
    teamOverall: teamOverallAward,
    teamMale: teamMaleAward,
    teamFemale: teamFemaleAward,
    seriesMale: seriesMaleAward,
    seriesFemale: seriesFemaleAward,
    gameMale: gameMaleAward,
    gameFemale: gameFemaleAward,
    familyTeam: familyAward,
    hasFamilyTeams,
    booby: boobyAward,
    topStrike: topStrikeAward,
    hasTopStrike,
    awardedPlayerIds,
    awardedTeamIds
  };
}

export { calculateNineAwards as calculateAwardWinners };
