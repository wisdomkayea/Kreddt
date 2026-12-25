"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";

interface PackageDetails {
  id: string;
  name: string;
  description?: string | null;
}

function EditPackageContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { presentError, success } = useNotifier();
  const [pkg, setPackage] = useState<PackageDetails | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<PackageDetails>(`/api/packages/${encodeURIComponent(id)}`)
      .then((result) => {
        setPackage(result);
        setName(result.name);
        setDescription(result.description ?? "");
      })
      .catch((error) => presentError(error, "Could not load package"))
      .finally(() => setLoading(false));
  }, [id, presentError]);

  async function savePackage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pkg || saving) return;

    setSaving(true);
    try {
      await apiFetch<PackageDetails>(`/api/packages/${encodeURIComponent(pkg.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
        }),
      });
      success("Package updated successfully.");
      router.push(`/dashboards/vendor-dashboard/products/packages/${encodeURIComponent(pkg.id)}`);
      router.refresh();
    } catch (error) {
      presentError(error, "Could not update package");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!pkg) {
    return <p className="text-sm text-gray-500">Package not found.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Link
          href={`/dashboards/vendor-dashboard/products/packages/${encodeURIComponent(pkg.id)}`}
          className="mt-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-500 shadow-sm"
          aria-label="Back to package"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-[28px] font-bold leading-9 text-gray-900">Edit Package</h1>
          <p className="text-sm text-gray-500">Update the package name and description.</p>
        </div>
      </div>

      <Card className="max-w-2xl rounded-2xl border border-gray-200 p-5 shadow-sm">
        <form onSubmit={savePackage} className="space-y-5">
          <div>
            <label htmlFor="package-name" className="mb-1.5 block text-sm font-medium text-gray-700">
              Package name
            </label>
            <input
              id="package-name"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-gray-200 px-3 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div>
            <label htmlFor="package-description" className="mb-1.5 block text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              id="package-description"
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="h-28 w-full rounded-[10px] border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <p className="text-xs text-gray-500">
            If no description is entered, the package will display “No description”.
          </p>

          <div className="flex justify-end gap-2">
            <Link
              href={`/dashboards/vendor-dashboard/products/packages/${encodeURIComponent(pkg.id)}`}
              className="inline-flex h-10 items-center rounded-[10px] bg-green-100 px-4 text-sm font-semibold text-primary-700"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-[10px] bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function EditVendorPackagePage() {
  return <DashboardShell>{() => <EditPackageContent />}</DashboardShell>;
}
