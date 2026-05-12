"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Loader2, Search } from "lucide-react";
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
type StockTransactionType = "IN" | "OUT" | "ADJUSTMENT";

type StockTransaction = {
  id: string;
  transactionCode: string;
  type: StockTransactionType;
  quantity: DecimalValue;
  stockBefore: DecimalValue;
  stockAfter: DecimalValue;
  transactionDate: string;
  sourceOrDestination?: string | null;
  notes?: string | null;
  item: {
    id: string;
    code: string;
    name: string;
    unit: string;
  };
  createdBy?: {
    name: string;
  };
};

type StockTransactionsResponse = {
  data: StockTransaction[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const typeLabels: Record<StockTransactionType, string> = {
  IN: "Masuk",
  OUT: "Keluar",
  ADJUSTMENT: "Penyesuaian",
};

const typeVariants: Record<
  StockTransactionType,
  "success" | "destructive" | "warning"
> = {
  IN: "success",
  OUT: "destructive",
  ADJUSTMENT: "warning",
};

export function StockHistoryPageClient() {
  const router = useRouter();
  const { logout, token } = useAuth();
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<StockTransactionsResponse["meta"]>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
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

  const loadTransactions = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
    });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (type) {
      params.set("type", type);
    }

    if (dateFrom) {
      params.set("dateFrom", toIsoStartOfDay(dateFrom));
    }

    if (dateTo) {
      params.set("dateTo", toIsoEndOfDay(dateTo));
    }

    const response = await requestJson<StockTransactionsResponse>(
      `/stock/transactions?${params}`,
    );
    setTransactions(response.data);
    setMeta(response.meta);
  }, [dateFrom, dateTo, page, requestJson, search, type]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");

      try {
        await loadTransactions();
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat riwayat stok.",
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
  }, [loadTransactions, token]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setType("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Riwayat Stok</CardTitle>
            <CardDescription>
              Pantau semua transaksi stok masuk, keluar, dan penyesuaian.
            </CardDescription>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-slate-600">
            <ArrowRightLeft className="h-5 w-5" />
          </span>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 xl:grid-cols-[1fr_180px_170px_170px_auto]">
            <form className="flex gap-2" onSubmit={handleSearch}>
              <Input
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari kode transaksi atau nama barang"
                value={searchInput}
              />
              <Button type="submit" variant="outline">
                <Search className="h-4 w-4" />
              </Button>
            </form>
            <select
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
              onChange={(event) => {
                setPage(1);
                setType(event.target.value);
              }}
              value={type}
            >
              <option value="">Semua type</option>
              <option value="IN">IN</option>
              <option value="OUT">OUT</option>
              <option value="ADJUSTMENT">ADJUSTMENT</option>
            </select>
            <Input
              onChange={(event) => {
                setPage(1);
                setDateFrom(event.target.value);
              }}
              type="date"
              value={dateFrom}
            />
            <Input
              onChange={(event) => {
                setPage(1);
                setDateTo(event.target.value);
              }}
              type="date"
              value={dateTo}
            />
            <Button onClick={resetFilters} type="button" variant="outline">
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex min-h-[320px] items-center justify-center">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-slate-500" />
              <span className="text-sm text-slate-500">
                Memuat riwayat stok...
              </span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Transaksi</th>
                      <th className="px-5 py-3 font-medium">Barang</th>
                      <th className="px-5 py-3 font-medium">Type</th>
                      <th className="px-5 py-3 text-right font-medium">
                        Quantity
                      </th>
                      <th className="px-5 py-3 text-right font-medium">
                        Sebelum
                      </th>
                      <th className="px-5 py-3 text-right font-medium">
                        Sesudah
                      </th>
                      <th className="px-5 py-3 font-medium">Tanggal</th>
                      <th className="px-5 py-3 font-medium">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr
                        className="border-b border-slate-100 last:border-0"
                        key={transaction.id}
                      >
                        <td className="px-5 py-4 font-medium">
                          {transaction.transactionCode}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium">{transaction.item.name}</p>
                          <p className="text-xs text-slate-500">
                            {transaction.item.code}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <Badge variant={typeVariants[transaction.type]}>
                            {typeLabels[transaction.type]}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-right font-medium">
                          {formatQuantity(transaction.quantity)}{" "}
                          {transaction.item.unit}
                        </td>
                        <td className="px-5 py-4 text-right text-slate-600">
                          {formatQuantity(transaction.stockBefore)}
                        </td>
                        <td className="px-5 py-4 text-right text-slate-600">
                          {formatQuantity(transaction.stockAfter)}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {formatDate(transaction.transactionDate)}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {transaction.sourceOrDestination ||
                            transaction.notes ||
                            "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {transactions.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-slate-500">
                  Tidak ada transaksi stok.
                </p>
              ) : null}

              <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Total {formatNumber(meta.total)} transaksi
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    disabled={page <= 1}
                    onClick={() => setPage((currentPage) => currentPage - 1)}
                    type="button"
                    variant="outline"
                  >
                    Sebelumnya
                  </Button>
                  <span className="text-sm text-slate-600">
                    Halaman {meta.page} dari {Math.max(meta.totalPages, 1)}
                  </span>
                  <Button
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((currentPage) => currentPage + 1)}
                    type="button"
                    variant="outline"
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function toIsoStartOfDay(value: string) {
  return new Date(`${value}T00:00:00`).toISOString();
}

function toIsoEndOfDay(value: string) {
  return new Date(`${value}T23:59:59.999`).toISOString();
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

