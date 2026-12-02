export type NumericField = 'capacity' | 'occupied' | 'free' | 'trend';

export interface DataIssue {
  field: NumericField | 'closed';
  code: 'missing-or-invalid' | 'exceeds-capacity';
}

export interface CarPark {
  id: string;
  name: string;
  capacity: number | null;
  occupied: number | null;
  free: number | null;
  // Zahlenwert des Feeds; Richtung erst nach Klärung der Feed-Semantik benennen.
  trend: number | null;
  status: string | null;
  closed: boolean | null;
  issues: DataIssue[];
}

export interface ParkingSnapshot {
  // Unveränderter Quellzeitstempel, noch keine Aussage über Aktualität.
  sourceTimestamp: string | null;
  carParks: CarPark[];
}
