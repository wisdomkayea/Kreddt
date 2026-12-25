"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";

interface Product {
  id: string;
  name: string;
  price: string;
  description?: string | null;
  imageUrl?: string | null;
}

function EditProductContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { presentError, success } = useNotifier();
  const [product, setProduct] = useState<Product | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [clearImage, setClearImage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<Product[]>("/api/products")
      .then((products) => {
        const found = products.find((item) => item.id === id);
        if (!found) return;
        setProduct(found);
        setName(found.name);
        setDescription(found.description ?? "");
        setPrice(String(found.price));
      })
      .catch((error) => presentError(error, "Could not load product"))
      .finally(() => setLoading(false));
  }, [id, presentError]);

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      presentError(new Error("Please select an image file"), "Invalid product image");
      event.target.value = "";
      return;
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") resolve(reader.result);
          else reject(new Error("Could not read the selected image"));
        };
        reader.onerror = () => reject(new Error("Could not read the selected image"));
        reader.readAsDataURL(file);
      });
      setImageDataUrl(dataUrl);
      setClearImage(false);
    } catch (error) {
      presentError(error, "Could not load product image");
    }
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || saving) return;

    setSaving(true);
    try {
      await apiFetch<Product>(`/api/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          price: Number(price),
          imageDataUrl: imageDataUrl ?? undefined,
          clearImage: clearImage || undefined,
        }),
      });
      success("Product updated successfully.");
      router.push(`/dashboards/vendor-dashboard/products/${encodeURIComponent(product.id)}`);
      router.refresh();
    } catch (error) {
      presentError(error, "Could not update product");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!product) {
    return <p className="text-sm text-gray-500">Product not found.</p>;
  }

  const previewImage = imageDataUrl ?? (!clearImage ? product.imageUrl : null);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Link
          href={`/dashboards/vendor-dashboard/products/${encodeURIComponent(product.id)}`}
          className="mt-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-500 shadow-sm"
          aria-label="Back to product"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-[28px] font-bold leading-9 text-gray-900">Edit Product</h1>
          <p className="text-sm text-gray-500">Update the product name, description, price, or image.</p>
        </div>
      </div>

      <Card className="max-w-2xl rounded-2xl border border-gray-200 p-5 shadow-sm">
        <form onSubmit={saveProduct} className="space-y-5">
          <div>
            <label htmlFor="product-name" className="mb-1.5 block text-sm font-medium text-gray-700">
              Product name
            </label>
            <input
              id="product-name"
              required
              maxLength={160}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-gray-200 px-3 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div>
            <label htmlFor="product-description" className="mb-1.5 block text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              id="product-description"
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="h-28 w-full rounded-[10px] border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div>
            <label htmlFor="product-price" className="mb-1.5 block text-sm font-medium text-gray-700">
              Price
            </label>
            <input
              id="product-price"
              required
              min="0.01"
              step="0.01"
              type="number"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="h-11 w-full rounded-[10px] border border-gray-200 px-3 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium text-gray-700">Product image</p>
            {previewImage && (
              <div className="mb-3 flex items-center gap-3">
                <img src={previewImage} alt="Product preview" className="h-16 w-16 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(null);
                    setClearImage(true);
                  }}
                  className="text-sm font-medium text-red-700 hover:underline"
                >
                  Remove image
                </button>
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-3 rounded-[10px] border border-dashed border-gray-300 px-3 py-4">
              <span className="rounded-full bg-gray-100 p-2 text-gray-500">
                <ImagePlus className="h-4 w-4" />
              </span>
              <span className="text-sm text-gray-600">
                {previewImage ? "Choose a replacement image" : "Upload an image"}
              </span>
              <input type="file" accept="image/*" className="sr-only" onChange={handleImageChange} />
            </label>
            <p className="mt-1 text-xs text-gray-500">Image files only; maximum 2 MB.</p>
          </div>

          <div className="flex justify-end gap-2">
            <Link
              href={`/dashboards/vendor-dashboard/products/${encodeURIComponent(product.id)}`}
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

export default function EditVendorProductPage() {
  return <DashboardShell>{() => <EditProductContent />}</DashboardShell>;
}
