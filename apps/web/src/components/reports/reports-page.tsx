"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
} from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type DecimalValue = number | string;
type ReportType = "current-stock" | "stock-transactions";
type ItemStatus = "ACTIVE" | "INACTIVE";
type TransactionType = "IN" | "OUT" | "ADJUSTMENT";

type CurrentStockRow = {
  id: string;
  code: string;
  name: string;
  unit: string;
  currentStock: DecimalValue;
  minimumStock: DecimalValue;
  status: ItemStatus;
  category?: {
    name: string;
  } | null;
  supplier?: {
    name: string;
  } | null;
};

type StockTransactionRow = {
  id: string;
  transactionCode: string;
  type: TransactionType;
  quantity: DecimalValue;
  stockBefore: DecimalValue;
  stockAfter: DecimalValue;
  transactionDate: string;
  sourceOrDestination?: string | null;
  notes?: string | null;
  item: {
    code: string;
    name: string;
    unit: string;
  };
  createdBy?: {
    name: string;
  } | null;
};

const reportOptions: Array<{ label: string; value: ReportType }> = [
  {
    label: "Stok Saat Ini",
    value: "current-stock",
  },
  {
    label: "Transaksi Stok",
    value: "stock-transactions",
  },
];

const transactionLabels: Record<TransactionType, string> = {
  IN: "Masuk",
  OUT: "Keluar",
  ADJUSTMENT: "Penyesuaian",
};

const transactionVariants: Record<
  TransactionType,
  "success" | "destructive" | "warning"
> = {
  IN: "success",
  OUT: "destructive",
  ADJUSTMENT: "warning",
};

export function ReportsPageClient() {
  const router = useRouter();
  const { logout, token } = useAuth();
  const [reportType, setReportType] = useState<ReportType>("current-stock");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentStockRows, setCurrentStockRows] = useState<CurrentStockRow[]>(
    [],
  );
  const [transactionRows, setTransactionRows] = useState<
    StockTransactionRow[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");
  const [exportMessage, setExportMessage] = useState("");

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

      const payload = (await response.json().catch(() => null)) as
        | T
        | { message?: string | string[] }
        | null;

      if (!response.ok) {
        throw new Error(getApiErrorMessage(payload));
      }

      return payload as T;
    },
    [handleUnauthorized, token],
  );

  const transactionQuery = useMemo(() => {
    const params = new URLSearchParams();

    if (dateFrom) {
      params.set("dateFrom", toIsoStartOfDay(dateFrom));
    }

    if (dateTo) {
      params.set("dateTo", toIsoEndOfDay(dateTo));
    }

    const query = params.toString();

    return query ? `?${query}` : "";
  }, [dateFrom, dateTo]);

  const loadReport = useCallback(async () => {
    if (reportType === "current-stock") {
      const rows = await requestJson<CurrentStockRow[]>(
        "/reports/current-stock",
      );
      setCurrentStockRows(rows);
      return;
    }

    const rows = await requestJson<StockTransactionRow[]>(
      `/reports/stock-transactions${transactionQuery}`,
    );
    setTransactionRows(rows);
  }, [reportType, requestJson, transactionQuery]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");
      setExportMessage("");

      try {
        await loadReport();
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat laporan.",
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
  }, [loadReport, token]);

  const activeRows =
    reportType === "current-stock" ? currentStockRows : transactionRows;

  const handleExport = async () => {
    if (!token) {
      return;
    }

    setIsExporting(true);
    setError("");
    setExportMessage("");

    const exportPath =
      reportType === "current-stock"
        ? "/reports/current-stock/export-excel"
        : `/reports/stock-transactions/export-excel${transactionQuery}`;
    const filename =
      reportType === "current-stock"
        ? "laporan-stok-saat-ini.xlsx"
        : "laporan-transaksi-stok.xlsx";

    try {
      const response = await apiRequest(exportPath, token);

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          message?: string | string[];
        } | null;
        throw new Error(getApiErrorMessage(payload));
      }

      const blob = await response.blob();
      downloadBlob(blob, filename);
      setExportMessage("File Excel berhasil dibuat.");
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "Export Excel gagal.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    setError("");
    setExportMessage("");

    try {
      await loadReport();
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : "Gagal memuat laporan.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resetFilters = () => {
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Laporan</CardTitle>
            <CardDescription>
              Preview laporan inventory dan export ke Excel.
            </CardDescription>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-slate-600">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 xl:grid-cols-[240px_180px_180px_auto_auto]">
            <div className="space-y-2">
              <Label>Jenis laporan</Label>
              <select
                className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
                onChange={(event) =>
                  setReportType(event.target.value as ReportType)
                }
                value={reportType}
              >
                {reportOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Dari tanggal</Label>
              <Input
                disabled={reportType !== "stock-transactions"}
                onChange={(event) => setDateFrom(event.target.value)}
                type="date"
                value={dateFrom}
              />
            </div>

            <div className="space-y-2">
              <Label>Sampai tanggal</Label>
              <Input
                disabled={reportType !== "stock-transactions"}
                onChange={(event) => setDateTo(event.target.value)}
                type="date"
                value={dateTo}
              />
            </div>

            <div className="flex items-end">
              <Button
                className="w-full xl:w-auto"
                onClick={resetFilters}
                type="button"
                variant="outline"
              >
                Reset
              </Button>
            </div>

            <div className="flex items-end">
              <Button
                className="w-full xl:w-auto"
                disabled={isExporting || isLoading}
                onClick={handleExport}
                type="button"
              >
                {isExporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Export Excel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {exportMessage ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {exportMessage}
        </div>
      ) : null}

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Preview</CardTitle>
            <CardDescription>
              {formatNumber(activeRows.length)} baris data
            </CardDescription>
          </div>
          <Button
            disabled={isLoading}
            onClick={handleRefresh}
            type="button"
            variant="outline"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex min-h-[320px] items-center justify-center">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-slate-500" />
              <span className="text-sm text-slate-500">
                Memuat laporan...
              </span>
            </div>
          ) : reportType === "current-stock" ? (
            <CurrentStockTable rows={currentStockRows} />
          ) : (
            <StockTransactionsTable rows={transactionRows} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CurrentStockTable({ rows }: { rows: CurrentStockRow[] }) {
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Barang</th>
              <th className="px-5 py-3 font-medium">Kategori</th>
              <th className="px-5 py-3 font-medium">Supplier</th>
              <th className="px-5 py-3 text-right font-medium">Stok</th>
              <th className="px-5 py-3 text-right font-medium">Minimum</th>
              <th className="px-5 py-3 font-medium">Status Stok</th>
              <th className="px-5 py-3 font-medium">Status Item</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-b border-slate-100 last:border-0" key={row.id}>
                <td className="px-5 py-4">
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-slate-500">
                    {row.code} - {row.unit}
                  </p>
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {row.category?.name ?? "-"}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {row.supplier?.name ?? "-"}
                </td>
                <td className="px-5 py-4 text-right font-medium">
                  {formatQuantity(row.currentStock)}
                </td>
                <td className="px-5 py-4 text-right text-slate-600">
                  {formatQuantity(row.minimumStock)}
                </td>
                <td className="px-5 py-4">
                  <Badge variant={getStockBadgeVariant(row)}>
                    {getStockLabel(row)}
                  </Badge>
                </td>
                <td className="px-5 py-4">
                  <Badge
                    variant={row.status === "ACTIVE" ? "success" : "muted"}
                  >
                    {row.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 ? <EmptyState message="Tidak ada data stok." /> : null}
    </>
  );
}

function StockTransactionsTable({
  rows,
}: {
  rows: StockTransactionRow[];
}) {
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1080px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Transaksi</th>
              <th className="px-5 py-3 font-medium">Tanggal</th>
              <th className="px-5 py-3 font-medium">Type</th>
              <th className="px-5 py-3 font-medium">Barang</th>
              <th className="px-5 py-3 text-right font-medium">Quantity</th>
              <th className="px-5 py-3 text-right font-medium">Sebelum</th>
              <th className="px-5 py-3 text-right font-medium">Sesudah</th>
              <th className="px-5 py-3 font-medium">Keterangan</th>
              <th className="px-5 py-3 font-medium">User</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-b border-slate-100 last:border-0" key={row.id}>
                <td className="px-5 py-4 font-medium">
                  {row.transactionCode}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {formatDate(row.transactionDate)}
                </td>
                <td className="px-5 py-4">
                  <Badge variant={transactionVariants[row.type]}>
                    {transactionLabels[row.type]}
                  </Badge>
                </td>
                <td className="px-5 py-4">
                  <p className="font-medium">{row.item.name}</p>
                  <p className="text-xs text-slate-500">{row.item.code}</p>
                </td>
                <td className="px-5 py-4 text-right font-medium">
                  {formatQuantity(row.quantity)} {row.item.unit}
                </td>
                <td className="px-5 py-4 text-right text-slate-600">
                  {formatQuantity(row.stockBefore)}
                </td>
                <td className="px-5 py-4 text-right text-slate-600">
                  {formatQuantity(row.stockAfter)}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {row.sourceOrDestination || row.notes || "-"}
                </td>
                <td className="px-5 py-4 text-slate-600">
                  {row.createdBy?.name ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 ? (
        <EmptyState message="Tidak ada data transaksi stok." />
      ) : null}
    </>
  );
}

function EmptyState({ message }: { message: string }) {
  return <p className="px-5 py-12 text-center text-sm text-slate-500">{message}</p>;
}

function toIsoStartOfDay(value: string) {
  return new Date(`${value}T00:00:00`).toISOString();
}

function toIsoEndOfDay(value: string) {
  return new Date(`${value}T23:59:59.999`).toISOString();
}

function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

function getStockLabel(row: CurrentStockRow) {
  const currentStock = toNumber(row.currentStock);
  const minimumStock = toNumber(row.minimumStock);

  if (row.status === "INACTIVE") {
    return "Nonaktif";
  }

  if (currentStock === 0) {
    return "Kosong";
  }

  if (currentStock <= minimumStock) {
    return "Rendah";
  }

  return "Aman";
}

function getStockBadgeVariant(row: CurrentStockRow) {
  const label = getStockLabel(row);

  if (label === "Kosong") {
    return "destructive";
  }

  if (label === "Rendah") {
    return "warning";
  }

  if (label === "Nonaktif") {
    return "muted";
  }

  return "success";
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

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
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
