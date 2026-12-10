import {
  CalendarDays,
  Palette,
  Cpu,
  Trophy,
  Laptop,
  Wrench,
  GraduationCap,
  BriefcaseBusiness,
  Sparkles,
} from 'lucide-react'

export const ALL_ICON = CalendarDays

const CATEGORY_ICONS = {
  Cultural: Palette,
  Technical: Cpu,
  Sports: Trophy,
  Hackathons: Laptop,
  Workshops: Wrench,
  Academic: GraduationCap,
  Career: BriefcaseBusiness,
  Other: Sparkles,
}

export const getCategoryIcon = (name) => CATEGORY_ICONS[name] || Sparkles