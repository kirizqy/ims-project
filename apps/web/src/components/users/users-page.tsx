"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit, Loader2, Plus, Search, UserCog, UserX, X } from "lucide-react";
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

type UserRole = "PUSAT" | "CABANG";
type UserStatus = "ACTIVE" | "INACTIVE";

type Branch = {
  id: string;
  code: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  status: UserStatus;
};

type AppUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  branchId?: string | null;
  branch?: Branch | null;
  createdAt: string;
  updatedAt: string;
};

type UsersResponse = {
  data: AppUser[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const userFormSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(100),
  email: z.string().trim().email("Format email tidak valid.").max(150),
  password: z
    .string()
    .max(72)
    .optional()
    .refine(
      (value) => !value || value.length >= 8,
      "Password minimal 8 karakter.",
    ),
  role: z.enum(["PUSAT", "CABANG"]),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  branchCode: z.string().trim().max(50).optional(),
  branchName: z.string().trim().max(100).optional(),
  branchPhone: z.string().trim().max(30).optional(),
  branchAddress: z.string().trim().max(255).optional(),
});

type UserFormValues = z.infer<typeof userFormSchema>;

const defaultFormValues: UserFormValues = {
  name: "",
  email: "",
  password: "",
  role: "CABANG",
  status: "ACTIVE",
  branchCode: "",
  branchName: "",
  branchPhone: "",
  branchAddress: "",
};

const roleLabels: Record<UserRole, string> = {
  PUSAT: "Pusat",
  CABANG: "Cabang",
};

const statusLabels: Record<UserStatus, string> = {
  ACTIVE: "Aktif",
  INACTIVE: "Nonaktif",
};

export function UsersPageClient() {
  const router = useRouter();
  const { logout, token, user } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<UsersResponse["meta"]>({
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
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const isPusat = user?.role === "PUSAT";

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: defaultFormValues,
  });

  const modalTitle = useMemo(
    () => (editingUser ? "Edit User Cabang" : "Tambah User Cabang"),
    [editingUser],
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

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
    });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (role) {
      params.set("role", role);
    }

    if (status) {
      params.set("status", status);
    }

    const response = await requestJson<UsersResponse>(`/users?${params}`);
    setUsers(response.data);
    setMeta(response.meta);
  }, [page, requestJson, role, search, status]);

  useEffect(() => {
    if (!token || !isPusat) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setError("");

      try {
        await loadUsers();
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Gagal memuat user.",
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
  }, [isPusat, loadUsers, token]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 3000);

    return () => window.clearTimeout(timeout);
  }, [toast]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormError("");
    form.reset(defaultFormValues);
    setIsModalOpen(true);
  };

  const openEditModal = (appUser: AppUser) => {
    setEditingUser(appUser);
    setFormError("");
    form.reset({
      name: appUser.name,
      email: appUser.email,
      password: "",
      role: appUser.role,
      status: appUser.status,
      branchCode: appUser.branch?.code ?? "",
      branchName: appUser.branch?.name ?? "",
      branchPhone: appUser.branch?.phone ?? "",
      branchAddress: appUser.branch?.address ?? "",
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setFormError("");
  };

  const handleSubmit = async (values: UserFormValues) => {
    setFormError("");

    if (!editingUser && !values.password) {
      setFormError("Password wajib diisi untuk user baru.");
      return;
    }

    if (values.role === "CABANG" && (!values.branchCode || !values.branchName)) {
      setFormError("Kode dan nama cabang wajib diisi.");
      return;
    }

    try {
      const path = editingUser ? `/users/${editingUser.id}` : "/users";
      const method = editingUser ? "PATCH" : "POST";

      await requestJson<AppUser>(path, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cleanPayload(values)),
      });

      closeModal();
      setToast(
        editingUser ? "User berhasil diperbarui." : "User berhasil dibuat.",
      );
      await loadUsers();
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal menyimpan user.",
      );
    }
  };

  const handleDeactivate = async (appUser: AppUser) => {
    const confirmed = window.confirm(`Nonaktifkan user "${appUser.name}"?`);

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      await requestJson<AppUser>(`/users/${appUser.id}`, {
        method: "DELETE",
      });
      setToast("User berhasil dinonaktifkan.");
      await loadUsers();
    } catch (deactivateError) {
      setError(
        deactivateError instanceof Error
          ? deactivateError.message
          : "Gagal menonaktifkan user.",
      );
    }
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setRole("");
    setStatus("");
    setPage(1);
  };

  if (!isPusat) {
    return <BranchInfoCard branch={user?.branch ?? null} />;
  }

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
            <CardTitle>User Cabang</CardTitle>
            <CardDescription>
              Pusat membuat akun cabang dan mengelola informasi cabangnya.
            </CardDescription>
          </div>
          <Button onClick={openCreateModal} type="button">
            <Plus className="h-4 w-4" />
            Tambah User Cabang
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px_auto]">
            <form className="flex gap-2" onSubmit={handleSearch}>
              <Input
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama atau email"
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
                setRole(event.target.value);
              }}
              value={role}
            >
              <option value="">Semua role</option>
              <option value="PUSAT">Pusat</option>
              <option value="CABANG">Cabang</option>
            </select>
            <select
              className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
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
              <span className="text-sm text-slate-500">Memuat user...</span>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1040px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">User</th>
                      <th className="px-5 py-3 font-medium">Cabang</th>
                      <th className="px-5 py-3 font-medium">Role</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Dibuat</th>
                      <th className="px-5 py-3 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((appUser) => (
                      <tr
                        className="border-b border-slate-100 last:border-0"
                        key={appUser.id}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                              <UserCog className="h-4 w-4" />
                            </span>
                            <div>
                              <p className="font-medium text-slate-950">
                                {appUser.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {appUser.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium">
                            {appUser.branch?.name ?? "-"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {appUser.branch?.code ?? "-"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            variant={
                              appUser.role === "PUSAT" ? "default" : "secondary"
                            }
                          >
                            {roleLabels[appUser.role]}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            variant={
                              appUser.status === "ACTIVE" ? "success" : "muted"
                            }
                          >
                            {statusLabels[appUser.status]}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {formatDate(appUser.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <Button
                              onClick={() => openEditModal(appUser)}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              <Edit className="h-4 w-4" />
                              Edit
                            </Button>
                            <Button
                              disabled={
                                appUser.status === "INACTIVE" ||
                                appUser.id === user?.id
                              }
                              onClick={() => handleDeactivate(appUser)}
                              size="sm"
                              type="button"
                              variant="outline"
                            >
                              <UserX className="h-4 w-4" />
                              Nonaktifkan
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {users.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-slate-500">
                  Tidak ada user.
                </p>
              ) : null}

              <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Total {formatNumber(meta.total)} user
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
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-md bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold">{modalTitle}</h2>
                <p className="text-sm text-slate-500">
                  Role CABANG dipakai untuk operasional cabang.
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
                label="Nama"
              >
                <Input autoFocus {...form.register("name")} />
              </FormField>

              <FormField
                error={form.formState.errors.email?.message}
                label="Email"
              >
                <Input type="email" {...form.register("email")} />
              </FormField>

              <FormField
                error={form.formState.errors.password?.message}
                label={editingUser ? "Password Baru" : "Password"}
              >
                <Input
                  placeholder={
                    editingUser
                      ? "Kosongkan jika tidak diubah"
                      : "Minimal 8 karakter"
                  }
                  type="password"
                  {...form.register("password", {
                    setValueAs: emptyToUndefined,
                  })}
                />
              </FormField>

              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="Role">
                  <select
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none"
                    {...form.register("role")}
                  >
                    <option value="CABANG">Cabang</option>
                    <option value="PUSAT">Pusat</option>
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
              </div>

              <div className="grid gap-4 border-t border-slate-200 pt-5 md:grid-cols-2">
                <FormField
                  error={form.formState.errors.branchCode?.message}
                  label="Kode Cabang"
                >
                  <Input placeholder="BDG-01" {...form.register("branchCode")} />
                </FormField>

                <FormField
                  error={form.formState.errors.branchName?.message}
                  label="Nama Cabang"
                >
                  <Input
                    placeholder="Cabang Bandung"
                    {...form.register("branchName")}
                  />
                </FormField>

                <FormField
                  error={form.formState.errors.branchPhone?.message}
                  label="Telepon Cabang"
                >
                  <Input
                    placeholder="081234567890"
                    {...form.register("branchPhone")}
                  />
                </FormField>

                <FormField
                  error={form.formState.errors.branchAddress?.message}
                  label="Alamat Cabang"
                >
                  <Input
                    placeholder="Alamat cabang"
                    {...form.register("branchAddress")}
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

function BranchInfoCard({ branch }: { branch: Branch | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Informasi Cabang</CardTitle>
        <CardDescription>
          Detail cabang yang sedang digunakan oleh akun ini.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          <InfoItem label="Kode Cabang" value={branch?.code ?? "-"} />
          <InfoItem label="Nama Cabang" value={branch?.name ?? "-"} />
          <InfoItem label="Telepon" value={branch?.phone ?? "-"} />
          <InfoItem label="Alamat" value={branch?.address ?? "-"} />
        </div>
      </CardContent>
    </Card>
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

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
      <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-950">{value}</p>
    </div>
  );
}

function cleanPayload(values: UserFormValues) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  );
}

function emptyToUndefined(value: unknown) {
  return value === "" ? undefined : value;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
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
