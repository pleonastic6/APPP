import type { CarPark } from '../parking/types.ts';
export interface ParkDisplay { value: string; tone: 'good' | 'bad' | 'unknown'; label: string; }
export function getParkDisplay(park: CarPark | undefined, usable: boolean): ParkDisplay {
  if (!usable || !park || park.closed === null || park.status?.toUpperCase() !== 'OK' || park.issues.length || park.free === null) {
    return {value:'—',tone:'unknown',label:'Keine verlässliche Verfügbarkeit'};
  }
  if (park.closed) return {value:'×',tone:'bad',label:'Geschlossen gemeldet'};
  if (park.free === 0) return {value:'0',tone:'bad',label:'Keine freien Plätze gemeldet'};
  return {value:String(park.free),tone:'good',label:`${park.free} freie Plätze gemeldet`};
}
