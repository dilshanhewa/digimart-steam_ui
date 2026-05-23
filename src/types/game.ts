export interface GameItem {
  id: number;
  name: string;
  image?: string;        // direct API URL (hashed) — reliable for all item types including DLC
  price?: { initial: number; final: number };
  metascore?: string;
  source?: "DB" | "API";
}
