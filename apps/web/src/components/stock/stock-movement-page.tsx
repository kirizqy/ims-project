"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Loader2,
  PackageMinus,
  PackagePlus,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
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

type MovementMode = "in" | "out";
type DecimalValue = string | number;

type Item = {
  id: string;
  code: string;
  name: string;
  unit: string;
  currentStock: DecimalValue;
  minimumStock: DecimalValue;
  supplier?: {
    name: string;
  } | null;
};

type ItemsResponse = {
  data: Item[];
};

const movementSchema = z.object({
  itemId: z.string().min(1, "Barang wajib dipilih."),
  quantity: z.number().min(0.01, "Quantity harus lebih dari 0."),
  transactionDate: z.string().optional(),
  sourceOrDestination: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

type MovementFormValues = z.infer<typeof movementSchema>;

const today = new Date().toISOString().slice(0, 10);

const configByMode = {
  in: {
    title: "Stok Masuk",
    description: "Catat penambahan stok barang.",
    endpoint: "/stock/in",
    icon: PackagePlus,
    sourceLabel: "Source / Supplier",
    sourcePlaceholder: "Contoh: PT Sumber Makmur",
    submitLabel: "Simpan Stok Masuk",
    successMessage: "Stok masuk berhasil dicatat.",
  },
  out: {
    title: "Stok Keluar",
    description: "Catat pengurangan stok barang.",
    endpoint: "/stock/out",
    icon: PackageMinus,
    sourceLabel: "Tujuan",
    sourcePlaceholder: "Contoh: Gudang produksi",
    submitLabel: "Simpan Stok Keluar",
    successMessage: "Stok keluar berhasil dicatat.",
  },
} satisfies Record<MovementMode, Record<string, unknown>>;

export function StockMovementPage({ mode }: { mode: MovementMode }) {
  const router = useRouter();
  const { logout, token } = useAuth();
  const config = configByMode[mode];
  const Icon = config.icon as typeof PackagePlus;
  const [items, setItems] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");

  const form = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      itemId: "",
      quantity: undefined,
      transactionDate: today,
      sourceOrDestination: "",
      notes: "",
    },
  });

  const selectedItemId = form.watch("itemId");
  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? null,
    [items, selectedItemId],
  );

  const handleUnauthorized = useCallback(() => {
    logout();
    router.replace("/login");
  }, [logout, router]);

  const requestJson = useCallback(
    async <T,>(path: string, init?: RequestInit) => {
      if (!token) {
        throw new Error("Token tidak tersedia.");
      }

      const response = await apiRequest(path, token, init);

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

  const loadItems = useCallback(async () => {
    const response = await requestJson<ItemsResponse>(
      "/items?status=ACTIVE&limit=100",
    );
    setItems(response.data);
  }, [requestJson]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");

      try {
        await loadItems();
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat data barang.",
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
  }, [loadItems, token]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 3000);

    return () => window.clearTimeout(timeout);
  }, [toast]);

  const handleSubmit = async (values: MovementFormValues) => {
    setFormError("");
    setToast("");

    if (!selectedItem) {
      setFormError("Barang wajib dipilih.");
      return;
    }

    if (mode === "out" && values.quantity > toNumber(selectedItem.currentStock)) {
      setFormError("Quantity tidak boleh lebih besar dari stok saat ini.");
      return;
    }

    try {
      await requestJson(config.endpoint as string, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cleanPayload(values)),
      });

      setToast(config.successMessage as string);
      form.reset({
        itemId: "",
        quantity: undefined,
        transactionDate: today,
        sourceOrDestination: "",
        notes: "",
      });
      await loadItems();
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "Transaksi stok gagal disimpan.",
      );
    }
  };

  return (
    <div className="space-y-5">
      {toast ? (
        <div className="fixed right-4 top-20 z-50 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-sm">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      ) : null}

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{config.title as string}</CardTitle>
            <CardDescription>{config.description as string}</CardDescription>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-slate-600">
            <Icon className="h-5 w-5" />
          </span>
        </CardHeader>
      </Card>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle>Form Transaksi</CardTitle>
            <CardDescription>
              Pilih barang, isi quantity, tanggal, dan keterangan transaksi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex min-h-[300px] items-center justify-center">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-slate-500" />
                <span className="text-sm text-slate-500">Memuat barang...</span>
              </div>
            ) : (
              <form
                className="space-y-5"
                onSubmit={form.handleSubmit(handleSubmit)}
              >
                <FormField
                  error={form.formState.errors.itemId?.message}
                  label="Barang"
                >
                  <select
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
                    {...form.register("itemId")}
                  >
                    <option value="">Pilih barang</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.code} - {item.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    error={form.formState.errors.quantity?.message}
                    label="Quantity"
                  >
                    <Input
                      min={0.01}
                      step="0.01"
                      type="number"
                      {...form.register("quantity", {
                        setValueAs: emptyToOptionalNumber,
                      })}
                    />
                  </FormField>

                  <FormField
                    error={form.formState.errors.transactionDate?.message}
                    label="Tanggal"
                  >
                    <Input type="date" {...form.register("transactionDate")} />
                  </FormField>
                </div>

                <FormField label={config.sourceLabel as string}>
                  <Input
                    placeholder={config.sourcePlaceholder as string}
                    {...form.register("sourceOrDestination")}
                  />
                </FormField>

                <FormField label="Keterangan">
                  <textarea
                    className="min-h-28 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-100"
                    placeholder="Catatan tambahan"
                    {...form.register("notes")}
                  />
                </FormField>

                {formError ? (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {formError}
                  </div>
                ) : null}

                <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                  <Button
                    onClick={() =>
                      form.reset({
                        itemId: "",
                        quantity: undefined,
                        transactionDate: today,
                        sourceOrDestination: "",
                        notes: "",
                      })
                    }
                    type="button"
                    variant="outline"
                  >
                    Reset
                  </Button>
                  <Button disabled={form.formState.isSubmitting} type="submit">
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Menyimpan
                      </>
                    ) : (
                      config.submitLabel as string
                    )}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stok Saat Ini</CardTitle>
            <CardDescription>Informasi barang yang dipilih.</CardDescription>
          </CardHeader>
          <CardContent>
            {selectedItem ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-slate-500">Barang</p>
                  <p className="mt-1 font-medium">{selectedItem.name}</p>
                  <p className="text-xs text-slate-500">{selectedItem.code}</p>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Stok saat ini</p>
                  <p className="mt-2 text-3xl font-semibold text-slate-950">
                    {formatQuantity(selectedItem.currentStock)}
                  </p>
                  <p className="text-sm text-slate-500">{selectedItem.unit}</p>
                </div>
                <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
                  <span className="text-sm text-slate-500">Minimum</span>
                  <span className="text-sm font-medium">
                    {formatQuantity(selectedItem.minimumStock)}{" "}
                    {selectedItem.unit}
                  </span>
                </div>
                <Badge variant={getStockBadgeVariant(selectedItem)}>
                  {getStockLabel(selectedItem)}
                </Badge>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Pilih barang untuk melihat stok saat ini.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function FormField({
  children,
  error,
  label,
}: {
  children: React.ReactNode;
  error?: string;
  label: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

function cleanPayload(values: MovementFormValues) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== "" && value !== undefined),
  );
}

function emptyToOptionalNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  const numberValue = Number(value);

  return Number.isNaN(numberValue) ? undefined : numberValue;
}

function toNumber(value: DecimalValue) {
  const numberValue = typeof value === "number" ? value : Number(value);

  return Number.isFinite(numberValue) ? numberValue : 0;
}

function formatQuantity(value: DecimalValue) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

function getStockLabel(item: Item) {
  const currentStock = toNumber(item.currentStock);
  const minimumStock = toNumber(item.minimumStock);

  if (currentStock === 0) {
    return "Kosong";
  }

  if (currentStock <= minimumStock) {
    return "Rendah";
  }

  return "Aman";
}

function getStockBadgeVariant(item: Item) {
  const label = getStockLabel(item);

  if (label === "Kosong") {
    return "destructive";
  }

  if (label === "Rendah") {
    return "warning";
  }

  return "success";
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
