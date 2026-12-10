import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Joins class names and lets later ones win over earlier ones
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}