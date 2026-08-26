export type ParkingLot = {
  id: number;
  name: string;
  capacity: number;
  current_count: number;
  system_count: number;
  has_device: boolean;
  // Campus-map pin position (0-100 percent of the image's width/height),
  // set from admin-web's map editor. null until placed.
  x_percent: number | null;
  y_percent: number | null;
  created_at: string;
};
