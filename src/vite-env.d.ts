export {};

type ParsedReplay = {
  header: Record<string, unknown> | null;
  info: Record<string, unknown> | null;
  zones: Array<Record<string, unknown>>;
  players: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
  counts: { zones: number; players: number; events: number };
};

declare global {
  interface Window {
    yuniteReplay?: {
      parseReplay(bytes: Uint8Array): Promise<ParsedReplay>;
    };
  }
}
