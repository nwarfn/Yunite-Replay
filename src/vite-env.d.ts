export {};

type ParsedReplay = {
  header: Record<string, unknown> | null;
  info: Record<string, unknown> | null;
  zones: Array<Record<string, unknown>>;
  players: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
  counts: { zones: number; players: number; events: number };
};

type YuniteTournament = { id: string; name: string; [key: string]: unknown };
type YuniteMatchSummary = { sessionId: string; timestamp: string; players: number; status: string; round?: number };

declare global {
  interface Window {
    yuniteReplay?: {
      parseReplay(bytes: Uint8Array): Promise<ParsedReplay>;
      connectYunite(token: string, guildId: string): Promise<{ tournaments?: YuniteTournament[]; pagination?: unknown }>;
      getYuniteMatches(tournamentId: string): Promise<YuniteMatchSummary[]>;
      getYuniteMatch(tournamentId: string, sessionId: string, round?: number): Promise<{ leaderboard: any[]; analytics: any }>;
    };
  }
}
