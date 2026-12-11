import { Building2, Code, Cpu, FileText, MonitorCog, Sparkles, type LucideIcon } from "lucide-react";
import type { MilestoneKind } from "@/lib/milestones";

export const MILESTONE_ICONS: Record<MilestoneKind, LucideIcon> = {
  machine: Cpu,
  paper: FileText,
  language: Code,
  software: MonitorCog,
  company: Building2,
  moment: Sparkles,
};
