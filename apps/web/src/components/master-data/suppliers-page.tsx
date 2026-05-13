"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit, Loader2, Plus, Search, Trash2, Truck, X } from "lucide-react";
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
import { apiRequest, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatNumber } from "@/lib/format";

type Supplier = {
  id: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  createdAt: string;
  updatedAt: string;
};

type SuppliersResponse = {
  data: Supplier[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const supplierFormSchema = z.object({
  name: z.string().trim().min(1, "Nama supplier wajib diisi.").max(100),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(255).optional(),
});

type SupplierFormValues = z.infer<typeof supplierFormSchema>;

const defaultFormValues: SupplierFormValues = {
  name: "",
  phone: "",
  address: "",
};

export function SuppliersPageClient() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<SuppliersResponse["meta"]>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const canManage = user?.role === "CABANG";

  const form = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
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

  const loadSuppliers = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
    });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    const response = await requestJson<SuppliersResponse>(
      `/suppliers?${params}`,
    );

    setSuppliers(response.data);
    setMeta(response.meta);
  }, [page, requestJson, search]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");

      try {
        await loadSuppliers();
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat supplier.",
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
  }, [loadSuppliers, token]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 3000);

    return () => window.clearTimeout(timeout);
  }, [toast]);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setFormError("");
    form.reset(defaultFormValues);
    setIsModalOpen(true);
  };

  const openEditModal = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setFormError("");
    form.reset({
      name: supplier.name,
      phone: supplier.phone ?? "",
      address: supplier.address ?? "",
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSupplier(null);
    setFormError("");
  };

  const handleSubmit = async (values: SupplierFormValues) => {
    setFormError("");

    try {
      const path = editingSupplier
        ? `/suppliers/${editingSupplier.id}`
        : "/suppliers";
      const method = editingSupplier ? "PATCH" : "POST";

      await requestJson<Supplier>(path, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cleanPayload(values)),
      });

      closeModal();
      setToast(
        editingSupplier
          ? "Supplier berhasil diperbarui."
          : "Supplier berhasil ditambahkan.",
      );
      await loadSuppliers();
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal menyimpan supplier.",
      );
    }
  };

  const handleDelete = async (supplier: Supplier) => {
    const confirmed = window.confirm(`Hapus supplier "${supplier.name}"?`);

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await requestJson<Supplier>(`/suppliers/${supplier.id}`, {
        method: "DELETE",
      });
      setToast("Supplier berhasil dihapus.");
      await loadSuppliers();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Gagal menghapus supplier.",
      );
    }
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const resetSearch = () => {
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {toast ? (
        <div className="fixed right-4 top-20 z-50 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-sm">
          {toast}
        </div>
      ) : null}

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Supplier</CardTitle>
            <CardDescription>
              Kelola data pemasok untuk barang dan transaksi stok masuk.
            </CardDescription>
          </div>
          {canManage ? (
            <Button onClick={openCreateModal} type="button">
              <Plus className="h-4 w-4" />
              Tambah Supplier
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <form className="flex gap-2" onSubmit={handleSearch}>
              <Input
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama, telepon, atau alamat"
                value={searchInput}
              />
              <Button type="submit" variant="outline">
                <Search className="h-4 w-4" />
              </Button>
            </form>
            <Button onClick={resetSearch} type="button" variant="outline">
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
              <span className="text-sm text-slate-500">Memuat supplier...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Supplier</th>
                      <th className="px-5 py-3 font-medium">Telepon</th>
                      <th className="px-5 py-3 font-medium">Alamat</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {suppliers.map((supplier) => (
                      <tr
                        className="border-b border-slate-100 last:border-0"
                        key={supplier.id}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                              <Truck className="h-4 w-4" />
                            </span>
                            <div>
                              <p className="font-medium text-slate-950">
                                {supplier.name}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {supplier.phone || "-"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {supplier.address || "-"}
                        </td>
                        <td className="px-5 py-4">
                          <Badge variant="success">Aktif</Badge>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {canManage ? (
                              <>
                                <Button
                                  onClick={() => openEditModal(supplier)}
                                  size="sm"
                                  type="button"
                                  variant="outline"
                                >
                                  <Edit className="h-4 w-4" />
                                  Edit
                                </Button>
                                <Button
                                  onClick={() => handleDelete(supplier)}
                                  size="sm"
                                  type="button"
                                  variant="outline"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Hapus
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
                    ))}
                  </tbody>
                </table>
              </div>

              {suppliers.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-slate-500">
                  Tidak ada supplier.
                </p>
              ) : null}

              <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Total {formatNumber(meta.total)} supplier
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
          <div className="w-full max-w-lg rounded-md bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold">
                  {editingSupplier ? "Edit Supplier" : "Tambah Supplier"}
                </h2>
                <p className="text-sm text-slate-500">
                  Data supplier dipakai sebagai referensi barang dan stok masuk.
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
              <FormField
                error={form.formState.errors.name?.message}
                label="Nama Supplier"
              >
                <Input autoFocus {...form.register("name")} />
              </FormField>

              <FormField
                error={form.formState.errors.phone?.message}
                label="Telepon"
              >
                <Input placeholder="081234567890" {...form.register("phone")} />
              </FormField>

              <FormField
                error={form.formState.errors.address?.message}
                label="Alamat"
              >
                <textarea
                  className="min-h-24 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-100"
                  placeholder="Alamat supplier"
                  {...form.register("address")}
                />
              </FormField>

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

function cleanPayload(values: SupplierFormValues) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      value === "" || value === undefined ? null : value,
    ]),
  );
}
