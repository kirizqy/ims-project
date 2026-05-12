"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRightLeft,
  Boxes,
  Loader2,
  PackageX,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type DecimalValue = number | string;

type DashboardItem = {
  id: string;
  code: string;
  name: string;
  unit: string;
  currentStock: DecimalValue;
  minimumStock: DecimalValue;
  category?: {
    name: string;
  } | null;
};

type StockTransaction = {
  id: string;
  transactionCode: string;
  type: "IN" | "OUT" | "ADJUSTMENT";
  quantity: DecimalValue;
  transactionDate: string;
  item: DashboardItem;
};

type DashboardSummary = {
  totalItems: number;
  lowStockItems: number;
  emptyStockItems: number;
  transactionsToday: number;
  recentTransactions: StockTransaction[];
  lowStockList: DashboardItem[];
};

const transactionLabels: Record<StockTransaction["type"], string> = {
  IN: "Masuk",
  OUT: "Keluar",
  ADJUSTMENT: "Penyesuaian",
};

export default function DashboardPage() {
  const router = useRouter();
  const { logout, token } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;
    const activeToken = token;

    async function loadSummary() {
      try {
        const response = await apiRequest("/dashboard/summary", activeToken);

        if (response.status === 401) {
          logout();
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Gagal memuat dashboard.");
        }

        const payload = (await response.json()) as DashboardSummary;

        if (isMounted) {
          setSummary(payload);
        }
      } catch (dashboardError) {
        if (isMounted) {
          setError(
            dashboardError instanceof Error
              ? dashboardError.message
              : "Gagal memuat dashboard.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadSummary();

    return () => {
      isMounted = false;
    };
  }, [logout, router, token]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {["Total Barang", "Stok Rendah", "Barang Kosong", "Transaksi Hari Ini"].map(
            (title) => (
              <Card key={title}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-slate-500">
                    {title}
                  </CardTitle>
                  <div className="h-4 w-4 rounded bg-slate-100" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-16 animate-pulse rounded bg-slate-100" />
                </CardContent>
              </Card>
            ),
          )}
        </section>
        <div className="flex min-h-[260px] items-center justify-center rounded-md border border-slate-200 bg-white">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-slate-500" />
          <span className="text-sm text-slate-500">Memuat dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="text-red-800">Dashboard gagal dimuat</CardTitle>
          <CardDescription className="text-red-700">{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const metrics = [
    {
      title: "Total Barang",
      value: summary?.totalItems ?? 0,
      icon: Boxes,
    },
    {
      title: "Stok Rendah",
      value: summary?.lowStockItems ?? 0,
      icon: AlertTriangle,
    },
    {
      title: "Barang Kosong",
      value: summary?.emptyStockItems ?? 0,
      icon: PackageX,
    },
    {
      title: "Transaksi Hari Ini",
      value: summary?.transactionsToday ?? 0,
      icon: ArrowRightLeft,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <Card key={metric.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">
                  {metric.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">
                  {formatNumber(metric.value)}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Stok Perlu Perhatian</CardTitle>
            <CardDescription>
              10 item aktif dengan stok rendah berdasarkan minimum stock.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Barang</th>
                    <th className="py-3 pr-4 font-medium">Kategori</th>
                    <th className="py-3 pr-4 font-medium text-right">
                      Stok Saat Ini
                    </th>
                    <th className="py-3 pr-4 font-medium text-right">
                      Minimum
                    </th>
                    <th className="py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary?.lowStockList ?? []).map((item) => (
                    <tr
                      className="border-b border-slate-100 last:border-0"
                      key={item.id}
                    >
                      <td className="py-3 pr-4">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-slate-500">{item.code}</p>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {item.category?.name ?? "-"}
                      </td>
                      <td className="py-3 pr-4 text-right font-medium">
                        {formatQuantity(item.currentStock)} {item.unit}
                      </td>
                      <td className="py-3 pr-4 text-right text-slate-600">
                        {formatQuantity(item.minimumStock)} {item.unit}
                      </td>
                      <td className="py-3">
                        <Badge variant="warning">Perlu perhatian</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {summary?.lowStockList.length === 0 ? (
              <EmptyState message="Tidak ada barang yang perlu perhatian." />
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transaksi Terbaru</CardTitle>
            <CardDescription>10 transaksi stok terakhir.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Transaksi</th>
                    <th className="py-3 pr-4 font-medium">Barang</th>
                    <th className="py-3 pr-4 font-medium">Tipe</th>
                    <th className="py-3 pr-4 text-right font-medium">
                      Jumlah
                    </th>
                    <th className="py-3 font-medium">Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary?.recentTransactions ?? []).map((transaction) => (
                    <tr
                      className="border-b border-slate-100 last:border-0"
                      key={transaction.id}
                    >
                      <td className="py-3 pr-4 font-medium">
                        {transaction.transactionCode}
                      </td>
                      <td className="py-3 pr-4">
                        <div>
                          <p className="font-medium">{transaction.item.name}</p>
                          <p className="text-xs text-slate-500">
                            {transaction.item.code}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">
                          {transactionLabels[transaction.type]}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-right font-medium">
                        {formatQuantity(transaction.quantity)}{" "}
                        {transaction.item.unit}
                      </td>
                      <td className="py-3">
                        {formatDate(transaction.transactionDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {summary?.recentTransactions.length === 0 ? (
              <EmptyState message="Belum ada transaksi." />
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <p className="py-8 text-center text-sm text-slate-500">{message}</p>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function formatQuantity(value: DecimalValue) {
  const numberValue = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(numberValue)) {
    return String(value);
  }

  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(numberValue);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
