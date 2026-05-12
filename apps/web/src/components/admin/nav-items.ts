import {
  BarChart3,
  Boxes,
  ClipboardList,
  FileBarChart,
  Gauge,
  History,
  Package,
  PackageMinus,
  PackagePlus,
  RefreshCcw,
  Tags,
  Truck,
  Users,
} from "lucide-react";

export const navItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: Gauge,
  },
  {
    title: "Barang",
    href: "/barang",
    icon: Package,
  },
  {
    title: "Kategori",
    href: "/kategori",
    icon: Tags,
  },
  {
    title: "Supplier",
    href: "/supplier",
    icon: Truck,
  },
  {
    title: "Stok Masuk",
    href: "/stok-masuk",
    icon: PackagePlus,
  },
  {
    title: "Stok Keluar",
    href: "/stok-keluar",
    icon: PackageMinus,
  },
  {
    title: "Penyesuaian Stok",
    href: "/penyesuaian-stok",
    icon: RefreshCcw,
  },
  {
    title: "Riwayat Stok",
    href: "/riwayat-stok",
    icon: History,
  },
  {
    title: "Analisis Stok",
    href: "/analisis-stok",
    icon: BarChart3,
  },
  {
    title: "Laporan",
    href: "/laporan",
    icon: FileBarChart,
  },
  {
    title: "User",
    href: "/user",
    icon: Users,
  },
];

export const appIcon = Boxes;
export const fallbackPageIcon = ClipboardList;
