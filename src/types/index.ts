export interface GameConfig {
  homeName: string;
  guestName: string;
  periodCount: number;
  periodDurationMinutes: number; // 分単位 (1〜20)
  shotClockEnabled: boolean;
  overtimeEnabled: boolean;
}

export interface QuarterScore {
  periodLabel: string; // "1Q", "2Q", "OT" など
  homeScore: number;
  guestScore: number;
}

export interface TeamState {
  score: number;
  fouls: number;
  timeouts: number;
}

export interface GameState {
  config: GameConfig;
  currentPeriod: number; // 1 から config.periodCount、またはそれ以上(OT)
  isOvertime: boolean;
  overtimeCount: number; // OT1, OT2 などのカウント用
  possession: 'home' | 'guest' | 'none';
  home: TeamState;
  guest: TeamState;
  periodScores: QuarterScore[];
  isGameOver: boolean;
  isConfigSaved: boolean;
}
