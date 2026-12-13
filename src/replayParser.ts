let parserPromise: Promise<(data: Uint8Array) => string> | undefined;

export async function parseReplayInBrowser(bytes: Uint8Array): Promise<any> {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 64) {
    throw new Error('This file is too small to be a Fortnite replay.');
  }
  if (bytes.byteLength > 512 * 1024 * 1024) {
    throw new Error('Replay files larger than 512 MB are not supported.');
  }

  if (!parserPromise) {
    parserPromise = (async () => {
      const candidates = [
        '/replay-parser/dotnet.js',
        '/replay-parser/_framework/dotnet.js'
      ];
      let dotnet: any;
      let lastError: unknown;
      for (const runtimePath of candidates) {
        try {
          const module = await import(/* @vite-ignore */ runtimePath);
          dotnet = module.dotnet;
          if (dotnet) break;
        } catch (error) {
          lastError = error;
        }
      }
      if (!dotnet) {
        throw new Error('WebAssembly runtime file was not found in the app bundle. ' + String(lastError || ''));
      }
      const runtime = await dotnet.create();
      const exports = await runtime.getAssemblyExports(runtime.getConfig().mainAssemblyName);
      const parse = exports.ReplayWasm?.ReplayExports?.ParseReplay;
      if (typeof parse !== 'function') {
        throw new Error('The on-device replay parser could not be initialized.');
      }
      return parse as (data: Uint8Array) => string;
    })().catch(error => {
      parserPromise = undefined;
      throw error;
    });
  }

  const parse = await parserPromise;
  return JSON.parse(parse(bytes));
}