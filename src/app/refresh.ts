import { fetchSnapshot } from '../services/fetchSnapshot.ts';
import { getFreshness } from '../services/freshness.ts';
import type { ParkingSnapshot } from '../parking/types.ts';
interface SnapshotStore {
  getSnapshot(): Promise<ParkingSnapshot | null>;
  saveSnapshot(snapshot: ParkingSnapshot): Promise<void>;
}
interface Options {download?: (options?: {signal?:AbortSignal}) => Promise<ParkingSnapshot>;now?:()=>Date;}
export interface RefreshState {mode:'online'|'cached'|'empty';snapshot:ParkingSnapshot|null;error:string|null;}
export function createRefreshCoordinator(store:SnapshotStore,options:Options={}) {
  let inFlight: Promise<RefreshState> | null = null;
  async function perform(signal?:AbortSignal):Promise<RefreshState>{
    const cached=await store.getSnapshot();
    try {
      const snapshot=await (options.download??fetchSnapshot)({signal});
      const now=(options.now??(()=>new Date()))();
      const incoming=getFreshness(snapshot,now);
      if (!incoming.usable) throw new Error(incoming.label);
      if (cached) {
        const previous=getFreshness(cached,now);
        if (previous.sourceMs !== null && incoming.sourceMs! < previous.sourceMs) throw new Error('PLS: älterer Stand als der gespeicherte Cache');
      }
      await store.saveSnapshot(snapshot);
      return {mode:'online',snapshot,error:null};
    } catch (error) {
      return {mode:cached?'cached':'empty',snapshot:cached,error:error instanceof Error?error.message:'Abruf fehlgeschlagen'};
    }
  }
  return {refresh(signal?:AbortSignal):Promise<RefreshState>{
    if (!inFlight) inFlight=perform(signal).finally(()=>{inFlight=null;});
    return inFlight;
  }};
}
