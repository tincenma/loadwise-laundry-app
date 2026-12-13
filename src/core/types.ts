export type CareLevel = 'normal' | 'gentle' | 'delicate' | 'wool' | 'hand';

export type ColorGroup = 'white' | 'light' | 'colored' | 'dark';

export type Category =
  | 'tshirt'
  | 'shirt'
  | 'jeans'
  | 'trousers'
  | 'sweater'
  | 'underwear'
  | 'socks'
  | 'towel'
  | 'bedding'
  | 'sportswear'
  | 'outerwear'
  | 'other';

export type GarmentStatus = 'clean' | 'basket' | 'postponed';

export interface Garment {
  id: string;
  name: string;
  category: Category;
  /** Highest allowed wash temperature, °C. null = do not wash (dry clean only). */
  maxTemp: number | null;
  care: CareLevel;
  bleach: boolean;
  tumbleDry: boolean;
  color: ColorGroup;
  bleeds: boolean;
  weightKg: number;
  /** Desired wash temperature, °C (towels, bedding, underwear). null = no preference. */
  prefTemp: number | null;
  status: GarmentStatus;
  urgent: boolean;
}

export interface Program {
  id: string;
  name: string;
  temps: number[];
  maxLoadKg: number;
  care: CareLevel;
  hygieneSteam: boolean;
}

export interface Machine {
  name: string;
  capacityKg: number;
  dryer: 'none' | 'separate' | 'combo';
  dryerMaxKg: number;
  programs: Program[];
}

/** Garment ids split by how they are dried after the wash. */
export interface DryPlan {
  tumble: string[];
  line: string[];
  splitDryer: boolean;
}

export interface Load {
  id: string;
  programId: string;
  programName: string;
  temp: number;
  bleach: boolean;
  garmentIds: string[];
  weightKg: number;
  fill: number;
  tail: boolean;
  urgent: boolean;
  notes: string[];
  steamHint: boolean;
  dry: DryPlan;
}

export interface Excluded {
  garmentId: string;
  reason: string;
}

export interface Plan {
  loads: Load[];
  excluded: Excluded[];
}
