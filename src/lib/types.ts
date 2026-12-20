export interface SettingsDto {
  businessName: string;
  logoInitial: string;
  description: string;
  address: string;
  whatsapp: string;
  coverImageUrl: string;
  slotIntervalMin: number;
  bufferMin: number;
  minLeadMin: number;
  maxAdvanceDays: number;
  allowCancel: boolean;
}

export interface OpeningHourDto {
  dayOfWeek: number;
  openMin: number;
  closeMin: number;
  closed: boolean;
}

export interface ServiceDto {
  id: number;
  name: string;
  description: string;
  price: number;
  durationMin: number;
  bufferMin: number | null;
  imageUrl: string;
  active: boolean;
}

export interface StaffDto {
  id: number;
  name: string;
  role: string;
  active: boolean;
  hours?: StaffHourDto[];
  daysOff?: string[];
}

export interface StaffHourDto {
  dayOfWeek: number;
  startMin: number;
  endMin: number;
  off: boolean;
}

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface BookingDto {
  id: number;
  code: string;
  serviceId: number;
  staffId: number;
  customerName: string;
  whatsapp: string;
  notes: string;
  date: string;
  startMin: number;
  endMin: number;
  price: number;
  status: BookingStatus;
  source: string;
  service: ServiceDto;
  staff: StaffDto;
}

export const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};
