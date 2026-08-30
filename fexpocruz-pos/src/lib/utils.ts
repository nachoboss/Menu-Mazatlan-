import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `Bs. ${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), "dd MMM yyyy, HH:mm", { locale: es });
}

export function formatTime(date: Date | string): string {
  return format(new Date(date), "HH:mm", { locale: es });
}
