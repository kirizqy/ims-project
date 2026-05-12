"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Edit,
  Loader2,
  PackagePlus,
  Power,
  Search,
  X,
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

type DecimalValue = string | number;
type ItemStatus = "ACTIVE" | "INACTIVE";

type Category = {
  id: string;
  name: string;
};

type Supplier = {
  id: string;
  name: string;
};

type Item = {
  id: string;
  code: string;
  name: string;
  categoryId?: string | null;
  supplierId?: string | null;
  unit: string;
  currentStock: DecimalValue;
  minimumStock: DecimalValue;
  targetStockDays?: number | null;
  leadTimeDays?: number | null;
  purchasePrice?: DecimalValue | null;
  sellingPrice?: DecimalValue | null;
  status: ItemStatus;
  category?: Category | null;
  supplier?: Supplier | null;
};

type ItemsResponse = {
  data: Item[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const itemFormSchema = z.object({
  code: z.string().trim().min(1, "Kode wajib diisi.").max(50),
  name: z.string().trim().min(1, "Nama wajib diisi.").max(150),
  categoryId: z.string().optional(),
  supplierId: z.string().optional(),
  unit: z.string().trim().min(1, "Unit wajib diisi.").max(30),
  currentStock: z.number().min(0).optional(),
  minimumStock: z.number().min(0).optional(),
  targetStockDays: z.number().int().min(0).optional(),
  leadTimeDays: z.number().int().min(0).optional(),
  purchasePrice: z.number().min(0).optional(),
  sellingPrice: z.number().min(0).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

type ItemFormValues = z.infer<typeof itemFormSchema>;

const unitOptions = [
  "pcs",
  "box",
  "pack",
  "dus",
  "karton",
  "kg",
  "gram",
  "liter",
  "ml",
  "meter",
  "roll",
  "botol",
  "kaleng",
  "sachet",
  "set",
];

const defaultFormValues: ItemFormValues = {
  code: "",
  name: "",
  categoryId: undefined,
  supplierId: undefined,
  unit: "pcs",
  currentStock: 0,
  minimumStock: 0,
  targetStockDays: undefined,
  leadTimeDays: undefined,
  purchasePrice: undefined,
  sellingPrice: undefined,
  status: "ACTIVE",
};

export function ItemsPageClient() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<ItemsResponse["meta"]>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const canManage = user?.role === "CABANG";

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: defaultFormValues,
  });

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

  const loadOptions = useCallback(async () => {
    const [categoryData, supplierData] = await Promise.all([
      requestJson<Category[]>("/categories"),
      requestJson<Supplier[]>("/suppliers"),
    ]);

    setCategories(categoryData);
    setSuppliers(supplierData);
  }, [requestJson]);

  const loadItems = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
    });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (categoryId) {
      params.set("categoryId", categoryId);
    }

    if (status) {
      params.set("status", status);
    }

    const response = await requestJson<ItemsResponse>(`/items?${params}`);
    setItems(response.data);
    setMeta(response.meta);
  }, [categoryId, page, requestJson, search, status]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");

      try {
        await loadOptions();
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
  }, [loadItems, loadOptions, token]);

  const title = useMemo(
    () => (editingItem ? "Edit Barang" : "Tambah Barang"),
    [editingItem],
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setFormError("");
    form.reset(defaultFormValues);
    setIsModalOpen(true);
  };

  const openEditModal = (item: Item) => {
    setEditingItem(item);
    setFormError("");
    form.reset({
      code: item.code,
      name: item.name,
      categoryId: item.categoryId ?? undefined,
      supplierId: item.supplierId ?? undefined,
      unit: item.unit,
      currentStock: toNumber(item.currentStock),
      minimumStock: toNumber(item.minimumStock),
      targetStockDays: item.targetStockDays ?? undefined,
      leadTimeDays: item.leadTimeDays ?? undefined,
      purchasePrice:
        item.purchasePrice === null || item.purchasePrice === undefined
          ? undefined
          : toNumber(item.purchasePrice),
      sellingPrice:
        item.sellingPrice === null || item.sellingPrice === undefined
          ? undefined
          : toNumber(item.sellingPrice),
      status: item.status,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setFormError("");
  };

  const handleSubmit = async (values: ItemFormValues) => {
    setFormError("");

    try {
      const payload = cleanPayload(values);
      const path = editingItem ? `/items/${editingItem.id}` : "/items";
      const method = editingItem ? "PATCH" : "POST";

      await requestJson<Item>(path, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      closeModal();
      await loadItems();
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal menyimpan barang.",
      );
    }
  };

  const handleDeactivate = async (item: Item) => {
    const confirmed = window.confirm(
      `Nonaktifkan barang "${item.name}"?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      await requestJson<Item>(`/items/${item.id}`, {
        method: "DELETE",
      });
      await loadItems();
    } catch (deactivateError) {
      setError(
        deactivateError instanceof Error
          ? deactivateError.message
          : "Gagal menonaktifkan barang.",
      );
    }
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleCategoryChange = (nextCategoryId: string) => {
    setPage(1);
    setCategoryId(nextCategoryId);
  };

  const handleStatusChange = (nextStatus: string) => {
    setPage(1);
    setStatus(nextStatus);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategoryId("");
    setStatus("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Barang</CardTitle>
            <CardDescription>
              Kelola data barang, stok minimum, kategori, dan supplier.
            </CardDescription>
          </div>
          {canManage ? (
            <Button onClick={openCreateModal}>
              <PackagePlus className="h-4 w-4" />
              Tambah Barang
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 lg:grid-cols-[1fr_220px_180px_auto]">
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
            <select
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
              onChange={(event) => handleCategoryChange(event.target.value)}
              value={categoryId}
            >
              <option value="">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
              onChange={(event) => handleStatusChange(event.target.value)}
              value={status}
            >
              <option value="">Semua status</option>
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Nonaktif</option>
            </select>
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
            <div className="flex min-h-[300px] items-center justify-center">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-slate-500" />
              <span className="text-sm text-slate-500">Memuat barang...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Barang</th>
                      <th className="px-5 py-3 font-medium">Kategori</th>
                      <th className="px-5 py-3 font-medium">Supplier</th>
                      <th className="px-5 py-3 text-right font-medium">Stok</th>
                      <th className="px-5 py-3 text-right font-medium">
                        Minimum
                      </th>
                      <th className="px-5 py-3 font-medium">Status Stok</th>
                      <th className="px-5 py-3 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const stockStatus = getStockStatus(item);

                      return (
                        <tr
                          className="border-b border-slate-100 last:border-0"
                          key={item.id}
                        >
                          <td className="px-5 py-4">
                            <p className="font-medium text-slate-950">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.code} - {item.unit}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {item.category?.name ?? "-"}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {item.supplier?.name ?? "-"}
                          </td>
                          <td className="px-5 py-4 text-right font-medium">
                            {formatQuantity(item.currentStock)}
                          </td>
                          <td className="px-5 py-4 text-right text-slate-600">
                            {formatQuantity(item.minimumStock)}
                          </td>
                          <td className="px-5 py-4">
                            <Badge variant={stockStatus.variant}>
                              {stockStatus.label}
                            </Badge>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              {canManage ? (
                                <>
                                  <Button
                                    onClick={() => openEditModal(item)}
                                    size="sm"
                                    type="button"
                                    variant="outline"
                                  >
                                    <Edit className="h-4 w-4" />
                                    Edit
                                  </Button>
                                  <Button
                                    disabled={item.status === "INACTIVE"}
                                    onClick={() => handleDeactivate(item)}
                                    size="sm"
                                    type="button"
                                    variant="outline"
                                  >
                                    <Power className="h-4 w-4" />
                                    Nonaktifkan
                                  </Button>
                                </>
                              ) : (
                                <span className="text-xs text-slate-500">
                                  Read only
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {items.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-slate-500">
                  Tidak ada barang.
                </p>
              ) : null}

              <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Total {formatNumber(meta.total)} barang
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

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold">{title}</h2>
                <p className="text-sm text-slate-500">
                  Lengkapi data master barang.
                </p>
              </div>
              <Button onClick={closeModal} size="icon" type="button" variant="ghost">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form
              className="space-y-5 p-5"
              onSubmit={form.handleSubmit(handleSubmit)}
            >
              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="Kode" error={form.formState.errors.code?.message}>
                  <Input {...form.register("code")} />
                </FormField>
                <FormField label="Nama" error={form.formState.errors.name?.message}>
                  <Input {...form.register("name")} />
                </FormField>
                <FormField label="Kategori">
                  <select
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
                    {...form.register("categoryId", {
                      setValueAs: emptyToUndefined,
                    })}
                  >
                    <option value="">Tanpa kategori</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Supplier">
                  <select
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
                    {...form.register("supplierId", {
                      setValueAs: emptyToUndefined,
                    })}
                  >
                    <option value="">Tanpa supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Unit" error={form.formState.errors.unit?.message}>
                  <select
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
                    {...form.register("unit")}
                  >
                    {unitOptions.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Status">
                  <select
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
                    {...form.register("status")}
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="INACTIVE">Nonaktif</option>
                  </select>
                </FormField>
                <FormField
                  label="Stok Saat Ini"
                  error={form.formState.errors.currentStock?.message}
                >
                  <Input
                    min={0}
                    step="0.01"
                    type="number"
                    {...form.register("currentStock", {
                      setValueAs: emptyToOptionalNumber,
                    })}
                  />
                </FormField>
                <FormField
                  label="Minimum Stock"
                  error={form.formState.errors.minimumStock?.message}
                >
                  <Input
                    min={0}
                    step="0.01"
                    type="number"
                    {...form.register("minimumStock", {
                      setValueAs: emptyToOptionalNumber,
                    })}
                  />
                </FormField>
                <FormField
                  description="Jumlah hari stok aman yang ingin disiapkan untuk barang ini."
                  label="Target Hari Stok"
                  error={form.formState.errors.targetStockDays?.message}
                >
                  <Input
                    min={0}
                    step="1"
                    type="number"
                    {...form.register("targetStockDays", {
                      setValueAs: emptyToOptionalNumber,
                    })}
                  />
                </FormField>
                <FormField
                  description="Estimasi lama barang datang setelah cabang order ke supplier/gudang."
                  label="Lead Time Restock (hari)"
                  error={form.formState.errors.leadTimeDays?.message}
                >
                  <Input
                    min={0}
                    step="1"
                    type="number"
                    {...form.register("leadTimeDays", {
                      setValueAs: emptyToOptionalNumber,
                    })}
                  />
                </FormField>
                <FormField
                  description="Opsional. Dipakai untuk menghitung nilai stok/modal gudang."
                  label="Harga Beli/Modal"
                  error={form.formState.errors.purchasePrice?.message}
                >
                  <Input
                    min={0}
                    step="0.01"
                    type="number"
                    {...form.register("purchasePrice", {
                      setValueAs: emptyToOptionalNumber,
                    })}
                  />
                </FormField>
                <FormField
                  description="Opsional. Kosongkan jika gudang internal tidak memakai harga jual."
                  label="Harga Jual"
                  error={form.formState.errors.sellingPrice?.message}
                >
                  <Input
                    min={0}
                    step="0.01"
                    type="number"
                    {...form.register("sellingPrice", {
                      setValueAs: emptyToOptionalNumber,
                    })}
                  />
                </FormField>
              </div>

              {formError ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </div>
              ) : null}

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <Button onClick={closeModal} type="button" variant="outline">
                  Batal
                </Button>
                <Button disabled={form.formState.isSubmitting} type="submit">
                  {form.formState.isSubmitting ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FormField({
  children,
  description,
  error,
  label,
}: {
  children: React.ReactNode;
  description?: string;
  error?: string;
  label: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {description ? <p className="text-xs text-slate-500">{description}</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

function getStockStatus(item: Item): {
  label: string;
  variant: "success" | "warning" | "destructive" | "muted";
} {
  const currentStock = toNumber(item.currentStock);
  const minimumStock = toNumber(item.minimumStock);

  if (item.status === "INACTIVE") {
    return {
      label: "Nonaktif",
      variant: "muted",
    };
  }

  if (currentStock === 0) {
    return {
      label: "Kosong",
      variant: "destructive",
    };
  }

  if (currentStock <= minimumStock) {
    return {
      label: "Rendah",
      variant: "warning",
    };
  }

  return {
    label: "Aman",
    variant: "success",
  };
}

function cleanPayload(values: ItemFormValues) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  );
}

function emptyToUndefined(value: unknown) {
  return value === "" ? undefined : value;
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
