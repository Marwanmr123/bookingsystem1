import {
  Activity,
  Baby,
  Bone,
  Brain,
  ClipboardCheck,
  Eye,
  FileText,
  HeartPulse,
  Microscope,
  Pill,
  Stethoscope,
  Syringe,
  type LucideIcon,
} from "lucide-react";

export const SERVICE_ICONS: Record<string, LucideIcon> = {
  stethoscope: Stethoscope,
  "clipboard-check": ClipboardCheck,
  activity: Activity,
  pill: Pill,
  "heart-pulse": HeartPulse,
  "file-text": FileText,
  syringe: Syringe,
  microscope: Microscope,
  baby: Baby,
  brain: Brain,
  bone: Bone,
  eye: Eye,
};

export const SERVICE_ICON_NAMES = Object.keys(SERVICE_ICONS);

export function serviceIcon(name: string): LucideIcon {
  return SERVICE_ICONS[name] ?? Stethoscope;
}
