"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BarChart3, Loader2, Search, TrendingDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type DecimalValue = string | number;
type AnalyticsStatus = "EMPTY" | "CRITICAL" | "LOW" | "SAFE" | "SLOW_MOVING";

type StockAnalyticsItem = {
  id: string;
  code: string;
  name: string;
  unit: string;
  currentStock: DecimalValue;
  minimumStock: DecimalValue;
  totalOut: DecimalValue;
  averageDailyUsage: number;
  estimatedDaysUntilEmpty: number | null;
  restockRecommendation: number;
  status: AnalyticsStatus;
  category?: {
    name: string;
  } | null;
};

type StockAnalyticsResponse = {
  periodDays: number;
  data: StockAnalyticsItem[];
};

const statusLabels: Record<AnalyticsStatus, string> = {
  EMPTY: "Kosong",
  CRITICAL: "Kritis",
  LOW: "Rendah",
  SAFE: "Aman",
  SLOW_MOVING: "Slow Moving",
};

const statusVariants: Record<
  AnalyticsStatus,
  "destructive" | "warning" | "success" | "muted"
> = {
  EMPTY: "destructive",
  CRITICAL: "destructive",
  LOW: "warning",
  SAFE: "success",
  SLOW_MOVING: "muted",
};

const periodOptions = [7, 30, 90];

export function StockAnalyticsPageClient() {
  const router = useRouter();
  const { logout, token } = useAuth();
  const [items, setItems] = useState<StockAnalyticsItem[]>([]);
  const [periodDays, setPeriodDays] = useState(30);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const handleUnauthorized = useCallback(() => {
    logout();
    router.replace("/login");
  }, [logout, router]);

  const requestJson = useCallback(
    async <T,>(path: string) => {
      if (!token) {
        throw new Error("Token tidak tersedia.");
      }

      const response = await apiRequest(path, token);

      if (response.status === 401) {
        handleUnauthorized();
        throw new Error("Sesi berakhir.");
      }

      const payload = (await response.json().catch(() => null)) as T | {
        message?: string | string[];
      } | null;

      if (!response.ok) {
        throw new Error(getApiErrorMessage(payload));
      }

      return payload as T;
    },
    [handleUnauthorized, token],
  );

  const loadAnalytics = useCallback(async () => {
    const params = new URLSearchParams({
      periodDays: String(periodDays),
    });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    const response = await requestJson<StockAnalyticsResponse>(
      `/analytics/stock?${params}`,
    );
    setItems(response.data);
  }, [periodDays, requestJson, search]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");

      try {
        await loadAnalytics();
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat analisis stok.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadPage();

    return () => {
      isMounted = false;
    };
  }, [loadAnalytics, token]);

  const insights = useMemo(() => {
    return {
      critical: items.filter((item) => item.status === "CRITICAL").length,
      slowMoving: items.filter((item) => item.status === "SLOW_MOVING").length,
      needRestock: items.filter((item) => toNumber(item.restockRecommendation) > 0)
        .length,
    };
  }, [items]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Analisis Stok</CardTitle>
            <CardDescription>
              Rekomendasi memakai minimum stock dan rata-rata OUT x target hari stok + lead time.
            </CardDescription>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-slate-600">
            <BarChart3 className="h-5 w-5" />
          </span>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 lg:grid-cols-[auto_1fr]">
            <div className="flex rounded-md border border-slate-200 bg-white p-1">
              {periodOptions.map((period) => (
                <button
                  className={`h-8 rounded px-3 text-sm font-medium transition-colors ${
                    periodDays === period
                      ? "bg-slate-950 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                  key={period}
                  onClick={() => setPeriodDays(period)}
                  type="button"
                >
                  {period} hari
                </button>
              ))}
            </div>
            <form className="flex gap-2" onSubmit={handleSearch}>
              <Input
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari kode atau nama barang"
                value={searchInput}
              />
              <Button type="submit" variant="outline">
                <Search className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <InsightCard
          description="Estimasi habis dalam 3 hari atau kurang."
          icon={AlertTriangle}
          title="Item Kritis"
          value={insights.critical}
        />
        <InsightCard
          description="Pemakaian sangat kecil atau tidak bergerak."
          icon={TrendingDown}
          title="Slow Moving"
          value={insights.slowMoving}
        />
        <InsightCard
          description="Rekomendasi restock lebih dari 0."
          icon={BarChart3}
          title="Perlu Restock"
          value={insights.needRestock}
        />
      </section>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex min-h-[320px] items-center justify-center">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-slate-500" />
              <span className="text-sm text-slate-500">
                Memuat analisis stok...
              </span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1040px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Barang</th>
                      <th className="px-5 py-3 text-right font-medium">Stok</th>
                      <th className="px-5 py-3 text-right font-medium">
                        Minimum
                      </th>
                      <th className="px-5 py-3 text-right font-medium">
                        Avg/Hari
                      </th>
                      <th className="px-5 py-3 text-right font-medium">
                        Estimasi Habis
                      </th>
                      <th className="px-5 py-3 text-right font-medium">
                        Rekomendasi Restock
                      </th>
                      <th className="px-5 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr
                        className="border-b border-slate-100 last:border-0"
                        key={item.id}
                      >
                        <td className="px-5 py-4">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-slate-500">
                            {item.code}
                            {item.category?.name ? ` - ${item.category.name}` : ""}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-right font-medium">
                          {formatQuantity(item.currentStock)} {item.unit}
                        </td>
                        <td className="px-5 py-4 text-right text-slate-600">
                          {formatQuantity(item.minimumStock)} {item.unit}
                        </td>
                        <td className="px-5 py-4 text-right text-slate-600">
                          {formatQuantity(item.averageDailyUsage)}
                        </td>
                        <td className="px-5 py-4 text-right text-slate-600">
                          {item.estimatedDaysUntilEmpty === null
                            ? "-"
                            : `${formatQuantity(
                                item.estimatedDaysUntilEmpty,
                              )} hari`}
                        </td>
                        <td className="px-5 py-4 text-right text-slate-600">
                          {formatQuantity(item.restockRecommendation)} {item.unit}
                        </td>
                        <td className="px-5 py-4">
                          <Badge variant={statusVariants[item.status]}>
                            {statusLabels[item.status]}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {items.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-slate-500">
                  Tidak ada data analisis stok.
                </p>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InsightCard({
  description,
  icon: Icon,
  title,
  value,
}: {
  description: string;
  icon: typeof AlertTriangle;
  title: string;
  value: number;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">
            {formatNumber(value)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
          <Icon className="h-5 w-5" />
        </span>
      </CardContent>
    </Card>
  );
}

function toNumber(value: DecimalValue) {
  const numberValue = typeof value === "number" ? value : Number(value);

  return Number.isFinite(numberValue) ? numberValue : 0;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function formatQuantity(value: DecimalValue) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

function getApiErrorMessage(payload: unknown) {
  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string"
  ) {
    return payload.message;
  }

  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    Array.isArray(payload.message)
  ) {
    return payload.message.join(", ");
  }

  return "Request gagal. Coba lagi.";
}
