import { parsePlsXml } from '../parking/parsePls.ts';
import type { ParkingSnapshot } from '../parking/types.ts';

export const SNAPSHOT_URL = 'https://parken.amberg.de/wp-content/uploads/pls/pls.xml';
export const MAX_SNAPSHOT_BYTES = 262144;
export interface FetchSnapshotOptions { fetcher?: typeof fetch; timeoutMs?: number; signal?: AbortSignal }

async function readLimited(response: Response, signal: AbortSignal): Promise<string> {
  const declared = response.headers.get('content-length');
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > MAX_SNAPSHOT_BYTES)) {
    throw new Error('PLS: Antwort zu groß oder ungültige Inhaltslänge');
  }
  if (!response.body?.getReader) {
    // React Native may not expose streaming responses. Bound before parsing;
    // only the native fetch implementation can cap allocation in that case.
    const text = await response.text();
    let bytes = 0;
    for (const char of text) {
      const point = char.codePointAt(0)!;
      bytes += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
      if (bytes > MAX_SNAPSHOT_BYTES) throw new Error('PLS: Antwort zu groß');
    }
    return text;
  }
  const reader = response.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  if (signal.aborted) cancel();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > MAX_SNAPSHOT_BYTES) throw new Error('PLS: Antwort zu groß');
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    // Cancellation must not delay rejecting a failed/malicious stream.
    signal.removeEventListener('abort', cancel);
    cancel();
    reader.releaseLock();
  }
}

export async function fetchSnapshot(options: FetchSnapshotOptions = {}): Promise<ParkingSnapshot> {
  const timeoutMs = options.timeoutMs ?? 10000;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2147483647) {
    throw new RangeError('timeoutMs muss positiv und endlich sein');
  }
  if (options.signal?.aborted) throw new Error('PLS: Abgebrochen');
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort = () => {};
  const interrupted = new Promise<never>((_, reject) => {
    abort = () => { reject(new Error('PLS: Abgebrochen')); controller.abort(); };
    options.signal?.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => { reject(new Error('PLS: Zeitüberschreitung')); controller.abort(); }, timeoutMs);
  });
  const request = async () => {
    const response = await (options.fetcher ?? fetch)(SNAPSHOT_URL, {
      redirect: 'error', signal: controller.signal, headers: { Accept: 'application/xml, text/xml' },
    });
    if (!response.ok || response.status !== 200) throw new Error(`PLS: HTTP ${response.status}`);
    if (response.redirected || (response.url && response.url !== SNAPSHOT_URL)) throw new Error('PLS: Unerwartete Weiterleitung');
    const mime = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
    if (mime !== 'application/xml' && mime !== 'text/xml') throw new Error('PLS: XML-Inhaltstyp erwartet');
    return parsePlsXml(await readLimited(response, controller.signal));
  };
  try { return await Promise.race([request(), interrupted]); }
  finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
    controller.abort();
  }
}
