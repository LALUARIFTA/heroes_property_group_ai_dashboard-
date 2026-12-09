import {
  ArrowRight, Banknote, Bell, Briefcase, Building2, Calendar, ChartPie,
  CheckCheck, ChevronDown, ChevronRight, CircleAlert, CircleCheck, CircleX,
  ClipboardList, Clock, Database, DollarSign, DoorOpen, Download, Ellipsis,
  Eye, FileCheck2, House, Info, KeyRound, LayoutGrid, MailCheck, MapPin,
  Menu, Pencil, Plus, Receipt, RotateCcw, Search, SearchX, Settings,
  ShieldCheck, Sparkles, Table2, Trash2, TriangleAlert, Users, Wrench, X,
  createIcons,
} from 'lucide';

const icons = {
  AlertCircle: CircleAlert,
  AlertTriangle: TriangleAlert,
  ArrowRight, Banknote, Bell, Briefcase, Building2, Calendar, CheckCheck,
  CheckCircle2: CircleCheck,
  ChevronDown, ChevronRight, ClipboardList, Clock, Database, DollarSign,
  DoorOpen, Download, Eye, FileCheck2, Info, KeyRound, LayoutGrid, MailCheck,
  Home: House,
  MapPin, Menu, Pencil, Plus, Receipt, RotateCcw, Search, SearchX, Settings,
  MoreHorizontal: Ellipsis,
  PieChart: ChartPie,
  ShieldCheck, Sparkles, Table2, Trash2, Users, Wrench, X,
  XCircle: CircleX,
};

export function refreshIcons() {
  createIcons({ icons });
}
