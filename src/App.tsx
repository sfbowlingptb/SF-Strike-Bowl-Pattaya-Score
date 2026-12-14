/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Team, 
  CalculatedPlayer, 
  CalculatedTeam, 
  AwardRule, 
  Gender,
  TeamCategory,
  AwardPlacesConfig,
  DEFAULT_AWARD_PLACES,
  BoobyDisplayMode
} from './types/bowling';
import { DEFAULT_TEAMS } from './data/defaultData';
import { 
  calculateAllPlayers, 
  calculateTeams, 
  calculateNineAwards 
} from './utils/bowlingCalculations';
import { Header } from './components/Header';
import { ScoreEntryTab } from './components/ScoreEntryTab';
import { LeaderboardTab } from './components/LeaderboardTab';
import { ScoreSummaryTab } from './components/ScoreSummaryTab';
import { ScoreCalculatorTab } from './components/ScoreCalculatorTab';
import { PresentationMode } from './components/PresentationMode';
import { 
  TeamModal, 
  PlayerModal, 
  ExportImportModal, 
  ShareViewerModal 
} from './components/Modals';
import { TeamScorePrintModal } from './components/TeamScorePrintModal';
import { downloadCSV, downloadJSON, downloadSummaryReportPDF, PrintOrientation, PrintFontSize } from './utils/downloadHelper';

const STORAGE_KEY_TEAMS = 'sf_bowling_teams_v3';
const STORAGE_KEY_GAMES = 'sf_bowling_games_v3';
const STORAGE_KEY_RULE = 'sf_bowling_award_rule_v3';
const STORAGE_KEY_EVENT_NAME = 'sf_bowling_event_name_v3';
const STORAGE_KEY_PLACES = 'sf_bowling_places_v3';
const STORAGE_KEY_BOOBY_MODE = 'sf_bowling_booby_mode_v3';
const STORAGE_KEY_ACTIVE_TAB = 'sf_bowling_active_tab_v3';
const STORAGE_KEY_THEME = 'sf_bowling_theme_v1';

export default function App() {
  // Check if opened directly as TV mode (e.g. ?mode=tv in new window)
  const isTvMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('mode') === 'tv' || window.location.hash.includes('mode=tv');
  }, []);

  // Check if opened strictly as single-summary viewer (e.g. from QR Code scan)
  const isSingleSummaryOnly = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const urlParams = new URLSearchParams(window.location.search);
    return (
      urlParams.get('single') === 'summary' ||
      urlParams.get('single') === 'true' ||
      urlParams.get('view') === 'summary' ||
      window.location.hash.includes('single=summary') ||
      window.location.hash.includes('single=true')
    );
  }, []);

  // Check viewer mode from URL params or hash
  const [isViewerMode, setIsViewerMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const urlParams = new URLSearchParams(window.location.search);
    return (
      urlParams.get('single') === 'summary' ||
      urlParams.get('single') === 'true' ||
      urlParams.get('mode') === 'view' ||
      urlParams.get('mode') === 'viewer' ||
      urlParams.get('readonly') === 'true' ||
      urlParams.get('view') === '1' ||
      urlParams.get('view') === 'summary' ||
      window.location.hash.includes('single=summary') ||
      window.location.hash.includes('mode=view') ||
      window.location.hash.includes('mode=viewer')
    );
  });

  // State: Theme mode (ตั้งโหมดมืดเป็น Default เสมอ)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // fallback
    }
    return 'dark'; // ตั้งโหมดมืดเป็น Default
  });

  // Sync theme with document class and localStorage
  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (theme === 'light') {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
        document.body.classList.add('light-theme');
      } else {
        document.documentElement.classList.remove('light');
        document.documentElement.classList.add('dark');
        document.body.classList.remove('light-theme');
      }
      try {
        localStorage.setItem(STORAGE_KEY_THEME, theme);
      } catch {
        // ignore
      }
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // State: Tournament Event Name
  const [tournamentName, setTournamentName] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_EVENT_NAME);
      return saved !== null ? saved : 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP 2026';
    } catch {
      return 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP 2026';
    }
  });

  // State: Teams and Players (Strict persistence: never reset if saved exists in localStorage)
  const [teams, setTeams] = useState<Team[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TEAMS);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } else {
        // Initialize localStorage once so data never changes unless user edits
        localStorage.setItem(STORAGE_KEY_TEAMS, JSON.stringify(DEFAULT_TEAMS));
      }
    } catch (e) {
      console.error('Failed to load teams from localStorage', e);
    }
    return DEFAULT_TEAMS;
  });

  // State: Tournament Game Count
  const [gameCount, setGameCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_GAMES);
      return saved ? parseInt(saved, 10) || 3 : 3;
    } catch {
      return 3;
    }
  });

  // State: Award Rule (Default: strict-one)
  const [awardRule, setAwardRule] = useState<AwardRule>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RULE);
      return saved === 'allow-multiple' ? 'allow-multiple' : 'strict-one';
    } catch {
      return 'strict-one';
    }
  });

  // State: Award Places Configuration (แต่ละรางวัลเอากี่อันดับ 1-10)
  const [placesConfig, setPlacesConfig] = useState<AwardPlacesConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PLACES);
      if (saved) {
        return { ...DEFAULT_AWARD_PLACES, ...JSON.parse(saved) };
      }
    } catch {
      // fallback
    }
    return DEFAULT_AWARD_PLACES;
  });

  // State: Booby Display Mode ('both' | 'team' | 'player')
  const [boobyDisplayMode, setBoobyDisplayMode] = useState<BoobyDisplayMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BOOBY_MODE);
      if (saved === 'team' || saved === 'player' || saved === 'both') {
        return saved;
      }
    } catch {
      // fallback
    }
    return 'both';
  });

  // Navigation and Modals: หน้าบันทึกคะแนน ('score') เป็นหน้าแรกเสมอในทุกครั้งที่เปิด
  const [activeTab, setActiveTabState] = useState<'score' | 'leaderboard' | 'summary' | 'calculator'>(() => {
    try {
      if (typeof window !== 'undefined') {
        // Clean up any previously persisted tab so it always defaults to 'score'
        localStorage.removeItem(STORAGE_KEY_ACTIVE_TAB);

        const urlParams = new URLSearchParams(window.location.search);
        // Only override if explicitly instructed via QR code / URL params (e.g. spectator view)
        if (
          urlParams.get('single') === 'summary' ||
          urlParams.get('single') === 'true' ||
          urlParams.get('view') === 'summary' ||
          window.location.hash.includes('single=summary') ||
          window.location.hash.includes('single=true')
        ) {
          return 'summary';
        }
        const tabParam = urlParams.get('tab');
        if (tabParam === 'summary' || tabParam === 'leaderboard' || tabParam === 'calculator') {
          return tabParam;
        }
      }
    } catch {
      // ignore
    }
    // ค่าเริ่มต้นเป็นหน้าบันทึกคะแนนเสมอ
    return 'score';
  });

  const setActiveTab = (tab: 'score' | 'leaderboard' | 'summary' | 'calculator') => {
    setActiveTabState(tab);
  };

  const [isPresentationOpen, setIsPresentationOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [teamToEdit, setTeamToEdit] = useState<Team | null>(null);
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [playerModalTeamId, setPlayerModalTeamId] = useState<string>('');
  const [playerToEdit, setPlayerToEdit] = useState<CalculatedPlayer | null>(null);
  const [isExportImportOpen, setIsExportImportOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isTeamScorePrintOpen, setIsTeamScorePrintOpen] = useState(false);
  const [printTeamModalInitialId, setPrintTeamModalInitialId] = useState<string | 'all'>('all');

  const handleOpenTeamScorePrint = (teamId?: string | 'all') => {
    setPrintTeamModalInitialId(teamId || 'all');
    setIsTeamScorePrintOpen(true);
  };

  // Broadcast Channel for live multi-tab & TV window sync
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  // Parse snapshot from URL hash if provided
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const hash = window.location.hash;
      if (hash.includes('#data=')) {
        const base64Data = hash.split('#data=')[1];
        if (base64Data) {
          const jsonStr = decodeURIComponent(escape(atob(decodeURIComponent(base64Data))));
          const parsed = JSON.parse(jsonStr);
          if (parsed && Array.isArray(parsed.teams)) {
            setTeams(parsed.teams);
            if (parsed.gameCount) setGameCount(parsed.gameCount);
            if (parsed.awardRule) setAwardRule(parsed.awardRule);
            if (parsed.name) setTournamentName(parsed.name);
            if (parsed.placesConfig) setPlacesConfig(parsed.placesConfig);
            if (parsed.boobyDisplayMode) setBoobyDisplayMode(parsed.boobyDisplayMode);
            if (parsed.tab === 'summary' || window.location.search.includes('tab=summary') || hash.includes('tab=summary')) {
              setActiveTabState('summary');
            }
            setIsViewerMode(true);
          }
        }
      }
    } catch (err) {
      console.warn('Could not unpack URL snapshot data:', err);
    }
  }, []);

  // Listen to cross-window sync channel
  useEffect(() => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel('bowling_sync_channel');
      broadcastChannelRef.current = channel;

      channel.onmessage = (event) => {
        const data = event.data;
        if (!data) return;
        if (data.type === 'SYNC_ALL') {
          if (data.teams) setTeams(data.teams);
          if (data.gameCount) setGameCount(data.gameCount);
          if (data.awardRule) setAwardRule(data.awardRule);
          if (data.tournamentName !== undefined) setTournamentName(data.tournamentName);
          if (data.placesConfig) setPlacesConfig(data.placesConfig);
          if (data.boobyDisplayMode) setBoobyDisplayMode(data.boobyDisplayMode);
        } else if (data.type === 'SYNC_EVENT_NAME') {
          if (data.tournamentName !== undefined) setTournamentName(data.tournamentName);
        }
      };

      return () => {
        channel.close();
      };
    }
  }, []);

  // Save to localStorage & broadcast to TV and other open tabs
  const broadcastAndSave = (
    newTeams: Team[], 
    newGameCount: number, 
    newRule: AwardRule,
    newEventName?: string,
    newPlaces?: AwardPlacesConfig,
    newBoobyMode?: BoobyDisplayMode
  ) => {
    if (isViewerMode) return;
    const placesToSave = newPlaces || placesConfig;
    const boobyToSave = newBoobyMode || boobyDisplayMode;
    try {
      localStorage.setItem(STORAGE_KEY_TEAMS, JSON.stringify(newTeams));
      localStorage.setItem(STORAGE_KEY_GAMES, newGameCount.toString());
      localStorage.setItem(STORAGE_KEY_RULE, newRule);
      localStorage.setItem(STORAGE_KEY_PLACES, JSON.stringify(placesToSave));
      localStorage.setItem(STORAGE_KEY_BOOBY_MODE, boobyToSave);
      if (newEventName !== undefined) {
        localStorage.setItem(STORAGE_KEY_EVENT_NAME, newEventName);
      }
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }

    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'SYNC_ALL',
        teams: newTeams,
        gameCount: newGameCount,
        awardRule: newRule,
        tournamentName: newEventName !== undefined ? newEventName : tournamentName,
        placesConfig: placesToSave,
        boobyDisplayMode: boobyToSave
      });
    }
  };

  const handleUpdateTournamentName = (name: string) => {
    if (isViewerMode) return;
    setTournamentName(name);
    try {
      localStorage.setItem(STORAGE_KEY_EVENT_NAME, name);
    } catch (e) {
      console.error(e);
    }
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'SYNC_EVENT_NAME',
        tournamentName: name
      });
    }
  };

  // Calculations
  const calculatedPlayers = useMemo(() => {
    return calculateAllPlayers(teams, gameCount);
  }, [teams, gameCount]);

  const calculatedTeams = useMemo(() => {
    return calculateTeams(teams, calculatedPlayers);
  }, [teams, calculatedPlayers]);

  const awardWinners = useMemo(() => {
    return calculateNineAwards(teams, calculatedPlayers, calculatedTeams, awardRule, placesConfig, boobyDisplayMode);
  }, [teams, calculatedPlayers, calculatedTeams, awardRule, placesConfig, boobyDisplayMode]);

  // Actions: Update Game Score
  const handleUpdateScore = (
    teamId: string, 
    playerId: string, 
    gameIndex: number, 
    score: number
  ) => {
    if (isViewerMode) return;
    setTeams(prevTeams => {
      const updated = prevTeams.map(team => {
        if (team.id !== teamId) return team;
        return {
          ...team,
          players: team.players.map(player => {
            if (player.id !== playerId) return player;
            const newGames = [...(player.games || [])];
            while (newGames.length <= gameIndex) {
              newGames.push(0);
            }
            newGames[gameIndex] = score;
            return { ...player, games: newGames };
          })
        };
      });

      broadcastAndSave(updated, gameCount, awardRule);
      return updated;
    });
  };

  // Action: Update Player Strikes (Top Strike)
  const handleUpdatePlayerStrikes = (teamId: string, playerId: string, strikes: number) => {
    if (isViewerMode) return;
    setTeams(prevTeams => {
      const updated = prevTeams.map(team => {
        if (team.id !== teamId) return team;
        return {
          ...team,
          players: team.players.map(player => {
            if (player.id !== playerId) return player;
            return { ...player, strikes };
          })
        };
      });

      broadcastAndSave(updated, gameCount, awardRule);
      return updated;
    });
  };

  // Action: Update Places Config (1-10)
  const handleUpdatePlaceConfig = (key: keyof AwardPlacesConfig, count: number) => {
    if (isViewerMode) return;
    const clampedCount = Math.min(10, Math.max(1, count));
    const updated = { ...placesConfig, [key]: clampedCount };
    setPlacesConfig(updated);
    broadcastAndSave(teams, gameCount, awardRule, undefined, updated);
  };

  const handleResetPlacesConfig = (count: number = 1) => {
    if (isViewerMode) return;
    const clamped = Math.min(10, Math.max(1, count));
    const updated: AwardPlacesConfig = {
      teamOverall: clamped,
      teamMale: clamped,
      teamFemale: clamped,
      seriesMale: clamped,
      seriesFemale: clamped,
      gameMale: clamped,
      gameFemale: clamped,
      familyTeam: clamped,
      booby: clamped,
      topStrike: clamped,
    };
    setPlacesConfig(updated);
    broadcastAndSave(teams, gameCount, awardRule, undefined, updated);
  };

  const handleUpdateBoobyDisplayMode = (mode: BoobyDisplayMode) => {
    if (isViewerMode) return;
    setBoobyDisplayMode(mode);
    broadcastAndSave(teams, gameCount, awardRule, undefined, undefined, mode);
  };

  const handleChangeGameCount = (delta: number) => {
    if (isViewerMode) return;
    const newCount = Math.max(1, Math.min(10, gameCount + delta));
    setGameCount(newCount);
    broadcastAndSave(teams, newCount, awardRule);
  };

  const handleUpdateAwardRule = (rule: AwardRule) => {
    if (isViewerMode) return;
    setAwardRule(rule);
    broadcastAndSave(teams, gameCount, rule);
  };

  const handleSaveTeam = (
    name: string, 
    teamId?: string, 
    isFamily?: boolean, 
    genderCategory?: TeamCategory,
    round?: number,
    lane?: number
  ) => {
    if (isViewerMode) return;
    setTeams(prev => {
      let updated: Team[];
      if (teamId) {
        updated = prev.map(t => t.id === teamId ? { 
          ...t, 
          name, 
          round,
          lane,
          isFamily: !!isFamily,
          genderCategory: genderCategory || 'ทั่วไป'
        } : t);
      } else {
        const newTeam: Team = {
          id: 'team-' + Date.now(),
          name,
          round,
          lane,
          isFamily: !!isFamily,
          genderCategory: genderCategory || 'ทั่วไป',
          players: []
        };
        updated = [...prev, newTeam];
      }
      broadcastAndSave(updated, gameCount, awardRule);
      return updated;
    });
  };

  const handleDeleteTeam = (teamId: string) => {
    if (isViewerMode) return;
    if (window.confirm('คุณต้องการลบทีมนี้พร้อมผู้เล่นและคะแนนทั้งหมดใช่หรือไม่?')) {
      setTeams(prev => {
        const updated = prev.filter(t => t.id !== teamId);
        broadcastAndSave(updated, gameCount, awardRule);
        return updated;
      });
    }
  };

  const handleSavePlayer = (
    teamId: string, 
    name: string, 
    gender: Gender, 
    playerId?: string,
    strikes?: number
  ) => {
    if (isViewerMode) return;
    setTeams(prev => {
      const updated = prev.map(team => {
        if (team.id !== teamId) return team;
        let newPlayers: typeof team.players;
        if (playerId) {
          newPlayers = team.players.map(p => 
            p.id === playerId ? { 
              ...p, 
              name, 
              gender, 
              strikes: strikes !== undefined ? strikes : p.strikes 
            } : p
          );
        } else {
          const newPlayer = {
            id: 'player-' + Date.now(),
            name,
            gender,
            games: Array(gameCount).fill(0),
            strikes: strikes || 0
          };
          newPlayers = [...team.players, newPlayer];
        }
        return { ...team, players: newPlayers };
      });
      broadcastAndSave(updated, gameCount, awardRule);
      return updated;
    });
  };

  const handleDeletePlayer = (teamId: string, playerId: string) => {
    if (isViewerMode) return;
    if (window.confirm('คุณต้องการลบผู้เล่นคนนี้ใช่หรือไม่?')) {
      setTeams(prev => {
        const updated = prev.map(team => {
          if (team.id !== teamId) return team;
          return {
            ...team,
            players: team.players.filter(p => p.id !== playerId)
          };
        });
        broadcastAndSave(updated, gameCount, awardRule);
        return updated;
      });
    }
  };

  const handleClearAll = () => {
    if (isViewerMode) return;
    if (window.confirm('คำเตือน: คุณต้องการล้างคะแนนและข้อมูลทั้งหมดเริ่มต้นใหม่ใช่หรือไม่?')) {
      const emptyTeams: Team[] = [];
      setTeams(emptyTeams);
      broadcastAndSave(emptyTeams, gameCount, awardRule);
    }
  };

  const handleResetDefault = () => {
    if (isViewerMode) return;
    if (window.confirm('คุณต้องการรีเซ็ตข้อมูลกลับไปใช้ข้อมูลตัวอย่าง (Default Sample Data) ใช่หรือไม่?')) {
      setTeams(DEFAULT_TEAMS);
      setGameCount(3);
      setAwardRule('strict-one');
      setPlacesConfig(DEFAULT_AWARD_PLACES);
      setBoobyDisplayMode('both');
      broadcastAndSave(DEFAULT_TEAMS, 3, 'strict-one', undefined, DEFAULT_AWARD_PLACES, 'both');
    }
  };

  const handleImportJSON = (jsonStr: string) => {
    if (isViewerMode) return;
    try {
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed)) {
        setTeams(parsed);
        broadcastAndSave(parsed, gameCount, awardRule);
      } else if (parsed && Array.isArray(parsed.teams)) {
        setTeams(parsed.teams);
        const count = parsed.gameCount || gameCount;
        if (parsed.gameCount) setGameCount(parsed.gameCount);
        if (parsed.awardRule) setAwardRule(parsed.awardRule);
        if (parsed.placesConfig) setPlacesConfig(parsed.placesConfig);
        if (parsed.boobyDisplayMode) setBoobyDisplayMode(parsed.boobyDisplayMode);
        if (parsed.name) setTournamentName(parsed.name);
        broadcastAndSave(
          parsed.teams,
          count,
          parsed.awardRule || awardRule,
          parsed.name,
          parsed.placesConfig,
          parsed.boobyDisplayMode
        );
      }
    } catch (e) {
      console.error('Invalid JSON imported', e);
    }
  };

  const handleExportJSON = () => {
    const exportData = {
      name: tournamentName,
      version: '3.1',
      exportDate: new Date().toISOString(),
      gameCount,
      awardRule,
      placesConfig,
      boobyDisplayMode,
      teams
    };
    downloadJSON(exportData, `SF_Strike_Bowl_Backup_${new Date().toISOString().slice(0, 10)}.json`);
  };

  const handleExportCSV = () => {
    const headers = [
      'Team Name',
      'Round',
      'Lane',
      'Team Category',
      'Player Name',
      'Gender',
      'Strikes',
      ...Array.from({ length: gameCount }, (_, i) => `Game ${i + 1}`),
      'Total Score',
      'AVG'
    ];

    const rows: string[][] = [headers];

    teams.forEach(team => {
      team.players.forEach(p => {
        const calcPlayer = calculatedPlayers.find(cp => cp.id === p.id);
        const games = Array.from({ length: gameCount }, (_, i) => p.games[i] ?? 0);
        const total = calcPlayer ? calcPlayer.totalScore : games.reduce((s, g) => s + g, 0);
        const avg = calcPlayer ? calcPlayer.avgScore.toString() : '0';

        rows.push([
          `"${team.name.replace(/"/g, '""')}"`,
          team.round ? team.round.toString() : '',
          team.lane ? team.lane.toString() : '',
          team.genderCategory || 'ทั่วไป',
          `"${p.name.replace(/"/g, '""')}"`,
          p.gender,
          (p.strikes || 0).toString(),
          ...games.map(g => g.toString()),
          total.toString(),
          avg
        ]);
      });
    });

    const csvContent = rows.map(e => e.join(',')).join('\n');
    downloadCSV(csvContent, `SF_Strike_Bowl_Scores_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleExportPDF = async (orientation: PrintOrientation = 'landscape', fontSize: PrintFontSize = 'md') => {
    setIsExportImportOpen(false);
    try {
      await downloadSummaryReportPDF({
        tournamentName,
        gameCount,
        teamsCount: calculatedTeams.length,
        players: calculatedPlayers.map(p => ({
          name: p.name,
          teamName: p.teamName,
          gender: p.gender,
          games: Array.from({ length: gameCount }, (_, i) => p.games[i] ?? 0),
          strikes: p.strikes || 0,
          totalScore: p.totalScore,
          maxGameScore: p.maxGameScore,
          avgScore: p.avgScore
        })),
        orientation,
        fontSize
      });
    } catch (e) {
      console.error('PDF export error:', e);
    }
  };

  // If this window is opened with ?mode=tv, render full-screen standalone Presentation Mode
  if (isTvMode) {
    return (
      <PresentationMode
        isOpen={true}
        onClose={() => {
          if (window.opener) {
            window.close();
          } else {
            window.location.href = '/';
          }
        }}
        calculatedPlayers={calculatedPlayers}
        calculatedTeams={calculatedTeams}
        awardWinners={awardWinners}
        awardRule={awardRule}
        gameCount={gameCount}
        tournamentName={tournamentName}
        onUpdateTournamentName={handleUpdateTournamentName}
        boobyDisplayMode={boobyDisplayMode}
        onUpdateBoobyDisplayMode={handleUpdateBoobyDisplayMode}
        isViewerMode={isViewerMode}
        isStandalone={true}
        teams={teams}
        placesConfig={placesConfig}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#070d1e] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      
      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenPresentation={() => {
          setIsPresentationOpen(true);
        }}
        onOpenAddTeam={() => {
          setTeamToEdit(null);
          setIsTeamModalOpen(true);
        }}
        onOpenExportImport={() => setIsExportImportOpen(true)}
        onResetDefault={handleResetDefault}
        onPrint={() => window.print()}
        teamCount={teams.length}
        playerCount={calculatedPlayers.length}
        tournamentName={tournamentName}
        onUpdateTournamentName={handleUpdateTournamentName}
        isViewerMode={isViewerMode}
        onOpenShareViewer={() => setIsShareModalOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        {activeTab === 'score' ? (
          <ScoreEntryTab
            teams={teams}
            calculatedPlayers={calculatedPlayers}
            calculatedTeams={calculatedTeams}
            gameCount={gameCount}
            tournamentName={tournamentName}
            onChangeGameCount={handleChangeGameCount}
            onUpdateScore={handleUpdateScore}
            onUpdatePlayerStrikes={handleUpdatePlayerStrikes}
            onOpenAddTeam={() => {
              setTeamToEdit(null);
              setIsTeamModalOpen(true);
            }}
            onOpenEditTeam={(team) => {
              setTeamToEdit(team);
              setIsTeamModalOpen(true);
            }}
            onDeleteTeam={handleDeleteTeam}
            onOpenAddPlayer={(teamId) => {
              setPlayerModalTeamId(teamId);
              setPlayerToEdit(null);
              setIsPlayerModalOpen(true);
            }}
            onOpenEditPlayer={(teamId, player) => {
              setPlayerModalTeamId(teamId);
              setPlayerToEdit(player);
              setIsPlayerModalOpen(true);
            }}
            onDeletePlayer={handleDeletePlayer}
            onClearAll={handleClearAll}
            isViewerMode={isViewerMode}
            onPrintTeam={handleOpenTeamScorePrint}
          />
        ) : activeTab === 'leaderboard' ? (
          <LeaderboardTab
            calculatedPlayers={calculatedPlayers}
            calculatedTeams={calculatedTeams}
            awardRule={awardRule}
            onUpdateAwardRule={handleUpdateAwardRule}
            awardWinners={awardWinners}
            gameCount={gameCount}
            placesConfig={placesConfig}
            onUpdatePlaceConfig={handleUpdatePlaceConfig}
            onResetPlacesConfig={handleResetPlacesConfig}
            boobyDisplayMode={boobyDisplayMode}
            onUpdateBoobyDisplayMode={handleUpdateBoobyDisplayMode}
            isViewerMode={isViewerMode}
            tournamentName={tournamentName}
          />
        ) : activeTab === 'summary' ? (
          <ScoreSummaryTab
            calculatedPlayers={calculatedPlayers}
            calculatedTeams={calculatedTeams}
            gameCount={gameCount}
            tournamentName={tournamentName}
            awardWinners={awardWinners}
            boobyDisplayMode={boobyDisplayMode}
            onOpenTeamScorePrint={handleOpenTeamScorePrint}
          />
        ) : (
          <ScoreCalculatorTab />
        )}
      </main>

      {/* TV Presentation Mode Fullscreen Modal */}
      {isPresentationOpen && (
        <PresentationMode
          isOpen={true}
          onClose={() => setIsPresentationOpen(false)}
          calculatedPlayers={calculatedPlayers}
          calculatedTeams={calculatedTeams}
          awardWinners={awardWinners}
          awardRule={awardRule}
          gameCount={gameCount}
          tournamentName={tournamentName}
          onUpdateTournamentName={handleUpdateTournamentName}
          boobyDisplayMode={boobyDisplayMode}
          onUpdateBoobyDisplayMode={handleUpdateBoobyDisplayMode}
          isViewerMode={isViewerMode}
          isStandalone={false}
          teams={teams}
          placesConfig={placesConfig}
        />
      )}

      {/* Add / Edit Team Modal */}
      <TeamModal
        isOpen={isTeamModalOpen}
        onClose={() => {
          setIsTeamModalOpen(false);
          setTeamToEdit(null);
        }}
        onSave={handleSaveTeam}
        teamToEdit={teamToEdit}
      />

      {/* Add / Edit Player Modal */}
      <PlayerModal
        isOpen={isPlayerModalOpen}
        onClose={() => {
          setIsPlayerModalOpen(false);
          setPlayerToEdit(null);
        }}
        onSave={handleSavePlayer}
        teamId={playerModalTeamId}
        playerToEdit={playerToEdit}
      />

      {/* Export / Import Data Modal */}
      <ExportImportModal
        isOpen={isExportImportOpen}
        onClose={() => setIsExportImportOpen(false)}
        onExportPDF={handleExportPDF}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        isViewerMode={isViewerMode}
      />

      {/* Share Viewer Link Modal */}
      <ShareViewerModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        tournamentName={tournamentName}
        teams={teams}
        gameCount={gameCount}
        awardRule={awardRule}
      />

      {/* Team Score Print Modal */}
      <TeamScorePrintModal
        isOpen={isTeamScorePrintOpen}
        onClose={() => setIsTeamScorePrintOpen(false)}
        teams={teams}
        calculatedTeams={calculatedTeams}
        calculatedPlayers={calculatedPlayers}
        gameCount={gameCount}
        tournamentName={tournamentName}
        initialTeamId={printTeamModalInitialId}
      />

      {/* Footer */}
      <footer className="border-t border-blue-900/40 bg-[#060b19] py-6 text-center text-xs text-slate-400 no-print">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 SF STRIKE BOWL PATTAYA. Leaderboard & Tournament Score Management System.</p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>มาตรฐานสากล 10-Pin Bowling</span>
            <span>•</span>
            <span>ระบบจัดอันดับและรางวัลทัวร์นาเมนต์</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
