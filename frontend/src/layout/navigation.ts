import {
  Activity,
  Bot,
  Boxes,
  Building2,
  ClipboardList,
  Cpu,
  DoorOpen,
  FileText,
  FolderKanban,
  Gauge,
  GitBranch,
  HardDrive,
  LayoutDashboard,
  LayoutGrid,
  Network,
  Plug,
  Server,
  ShieldCheck,
  TerminalSquare,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@/types/common';

export interface NavItem {
  id: string;
  path: string;
  label: string;
  heading: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Operasyon',
    items: [
      { id: 'office', path: '/office', label: 'Canlı ofis', heading: 'Canlı ofis', icon: Building2 },
      { id: 'organizations', path: '/organizations', label: 'Şirketlerim', heading: 'Şirketlerim', icon: Network },
      { id: 'tasks', path: '/tasks', label: 'Görevler', heading: 'Görevler', icon: ClipboardList },
      { id: 'projects', path: '/projects', label: 'Proje Çalışma Alanı', heading: 'Proje Çalışma Alanı', icon: FolderKanban },
      { id: 'workspace', path: '/workspace', label: 'Dosya çalışma alanı', heading: 'Dosya çalışma alanı', icon: HardDrive },
      { id: 'workflows', path: '/workflows', label: 'İş Akışı Stüdyosu', heading: 'İş Akışı Stüdyosu', icon: GitBranch },
    ],
  },
  {
    title: 'Organizasyon',
    items: [
      { id: 'company', path: '/company', label: 'Şirket Kurulumu', heading: 'Şirket Kurulumu', icon: Boxes, adminOnly: true },
      { id: 'agents', path: '/agents', label: 'Ajan yönetimi', heading: 'Ajan yönetimi', icon: Bot, adminOnly: true },
      { id: 'layout', path: '/layout', label: 'Ofis tasarımı', heading: 'Ofis tasarımı', icon: LayoutGrid, adminOnly: true },
      { id: 'rooms', path: '/rooms', label: 'Odalar & Departmanlar', heading: 'Odalar & Departmanlar', icon: DoorOpen, adminOnly: true },
    ],
  },
  {
    title: 'Entegrasyon',
    items: [
      { id: 'integrations', path: '/integrations', label: 'Entegrasyon Merkezi', heading: 'Entegrasyon Merkezi', icon: Plug, adminOnly: true },
      { id: 'modelhub', path: '/modelhub', label: 'Model Hub', heading: 'Model Hub', icon: Cpu, adminOnly: true },
      { id: 'providers', path: '/providers', label: 'Model sağlayıcıları', heading: 'Model sağlayıcıları', icon: Server, adminOnly: true },
      { id: 'memory', path: '/memory', label: 'Ajan Hafızası', heading: 'Ajan Hafızası', icon: Activity, adminOnly: true },
      { id: 'mcp', path: '/mcp', label: 'MCP Araçları', heading: 'MCP Araçları', icon: ShieldCheck, adminOnly: true },
      { id: 'execution', path: '/execution', label: 'Güvenli Kod Yürütme', heading: 'Güvenli Kod Yürütme', icon: TerminalSquare, adminOnly: true },
    ],
  },
  {
    title: 'Yönetim',
    items: [
      { id: 'dashboard', path: '/dashboard', label: 'Yönetici paneli', heading: 'Yönetici kontrol paneli', icon: LayoutDashboard, adminOnly: true },
      { id: 'usage', path: '/usage', label: 'Kullanım & limitler', heading: 'Kullanım ve limitler', icon: Gauge, adminOnly: true },
      { id: 'users', path: '/users', label: 'Kullanıcılar', heading: 'Kullanıcılar', icon: Users, adminOnly: true },
      { id: 'audit', path: '/audit', label: 'Denetim kayıtları', heading: 'Denetim kayıtları', icon: FileText, adminOnly: true },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export function canAccessNavItem(role: UserRole | undefined, item: NavItem): boolean {
  if (!role) return false;
  if (item.adminOnly && role !== 'ADMIN') return false;
  return true;
}
