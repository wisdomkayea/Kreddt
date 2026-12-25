"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import type { SessionUser } from "@/types";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleX,
  Package,
  Plus,
  Search,
  Truck,
  X,
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  price: string;
  imageUrl?: string | null;
  kind?: "STANDARD" | "PACKAGE";
}

interface CustomerOption {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
}

interface PolicyTemplate {
  id: string;
  name: string;
  content: string;
}

interface CreatedPackageResponse {
  productId: string;
}

type RepaymentFrequency = "DAILY" | "WEEKLY" | "MONTHLY";
type DownPaymentType = "PERCENTAGE" | "FIXED";

const STEP_TITLES = [
  "Customer",
  "Product / Package",
  "Payment Plan",
  "Delivery Information",
  "Payment Policy",
] as const;

const STEP_DESCRIPTIONS = [
  "Search for an existing customer or add a new one",
  "Select product or package",
  "Create a payment plan",
  "Select the delivery plan",
  "Select payment agreement",
] as const;

const STEP_HEADINGS = [
  "Select Customer",
  "Select product or package",
  "Payment Plan",
  "Delivery Information",
  "Payment Policy",
] as const;

function naira(n: number | string) {
  return `₦${Number(n).toLocaleString("en-NG")}`;
}

function CreateInstallmentContent() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productTab, setProductTab] = useState<"PRODUCT" | "PACKAGE">("PRODUCT");
  const [releaseOptionsOpen, setReleaseOptionsOpen] = useState(true);
  const [fulfillmentOpen, setFulfillmentOpen] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [createdInstallmentId, setCreatedInstallmentId] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showPackageModal, setShowPackageModal] = useState(false);
  const [packageCreating, setPackageCreating] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerCreating, setCustomerCreating] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [validationMessage, setValidationMessage] = useState("");

  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<PolicyTemplate[]>([]);

  const [customerId, setCustomerId] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [preselectedProductId, setPreselectedProductId] = useState<string | null>(null);
  const preselectionApplied = useRef(false);
  const [packageName, setPackageName] = useState("");
  const [packageDraftName, setPackageDraftName] = useState("");
  const [packageDraftPrice, setPackageDraftPrice] = useState("");

  const [totalAmount, setTotalAmount] = useState("");
  const [downPaymentType, setDownPaymentType] =
    useState<DownPaymentType>("PERCENTAGE");
  const [downPaymentValue, setDownPaymentValue] = useState("");
  const [frequency, setFrequency] = useState<RepaymentFrequency>("MONTHLY");
  const [numberOfInstallments, setNumberOfInstallments] = useState("6");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [deliveryReleaseType, setDeliveryReleaseType] = useState<
    "AFTER_ALL_INSTALLMENTS" | "AFTER_INSTALLMENT_COUNT" | "AFTER_PERCENTAGE" | "AFTER_MONTHS"
  >("AFTER_ALL_INSTALLMENTS");
  const [deliveryReleaseInstallment, setDeliveryReleaseInstallment] = useState("1");
  const [deliveryReleasePercentage, setDeliveryReleasePercentage] = useState("50");
  const [deliveryReleaseMonths, setDeliveryReleaseMonths] = useState("3");
  const [deliveryMethod, setDeliveryMethod] = useState<"PICKUP" | "DELIVERY" | "">("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [recipientIsProxy, setRecipientIsProxy] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");

  const [appliedTemplate, setAppliedTemplate] = useState<PolicyTemplate | null>(
    null,
  );
  const [previewTemplate, setPreviewTemplate] = useState<PolicyTemplate | null>(
    null,
  );

  const { presentError, success } = useNotifier();

  const load = useCallback(() => {
    setLoading(true);
    Promise.allSettled([
      apiFetch<CustomerOption[]>("/api/users?role=CUSTOMER"),
      apiFetch<Product[]>("/api/products"),
      apiFetch<PolicyTemplate[]>("/api/policy-templates"),
    ])
      .then(([customersResult, productsResult, templatesResult]) => {
        if (customersResult.status === "fulfilled") {
          const customersData = customersResult.value;
          setCustomers(customersData);
        } else {
          setCustomers([]);
          presentError(customersResult.reason, "Could not load customers");
        }

        if (productsResult.status === "fulfilled") {
          setProducts(productsResult.value);
        } else {
          setProducts([]);
          presentError(productsResult.reason, "Could not load products");
        }

        if (templatesResult.status === "fulfilled") {
          setTemplates(templatesResult.value);
        } else {
          setTemplates([]);
          presentError(
            templatesResult.reason,
            "Could not load policy templates",
          );
        }
      })
      .finally(() => setLoading(false));
  }, [presentError]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPreselectedProductId(
      new URLSearchParams(window.location.search).get("productId"),
    );
  }, []);

  useEffect(() => {
    if (!preselectedProductId || loading || preselectionApplied.current) return;

    const product = products.find((item) => item.id === preselectedProductId);
    if (!product || product.kind === "PACKAGE") return;

    preselectionApplied.current = true;
    setProductTab("PRODUCT");
    setSelectedProductIds([product.id]);
    setTotalAmount(String(product.price));
  }, [loading, preselectedProductId, products]);

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === customerId) ?? null,
    [customerId, customers],
  );

  const selectedProducts = useMemo(
    () => products.filter((product) => selectedProductIds.includes(product.id)),
    [products, selectedProductIds],
  );

  const selectedProductsBaseTotal = useMemo(
    () =>
      selectedProducts.reduce((sum, product) => sum + Number(product.price), 0),
    [selectedProducts],
  );
  const filteredCustomers = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    return customers.filter(
      (customer) =>
        !query ||
        customer.name.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query),
    );
  }, [customerSearch, customers]);
  const visibleProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    return products.filter((product) => {
      const isPackage = product.kind === "PACKAGE";
      return (
        (productTab === "PACKAGE" ? isPackage : !isPackage) &&
        (!query || product.name.toLowerCase().includes(query))
      );
    });
  }, [productSearch, productTab, products]);

  useEffect(() => {
    if (!totalAmount && selectedProductsBaseTotal > 0) {
      setTotalAmount(String(selectedProductsBaseTotal));
    }
  }, [selectedProductsBaseTotal, totalAmount]);

  const parsedTotalAmount = Number(totalAmount || 0);
  const parsedDownPayment = Number(downPaymentValue || 0);
  const installmentCount = Math.max(1, Number(numberOfInstallments) || 1);

  const computedDownPayment =
    downPaymentType === "PERCENTAGE"
      ? (parsedTotalAmount * parsedDownPayment) / 100
      : parsedDownPayment;

  const sanitizedDownPayment = Math.max(
    0,
    Math.min(parsedTotalAmount, computedDownPayment),
  );
  const financedAmount = Math.max(0, parsedTotalAmount - sanitizedDownPayment);
  const estimatedInstallmentAmount = financedAmount / installmentCount;
  const maximumReleaseMonths = installmentCount;
  const releaseMonthCount = Math.min(
    maximumReleaseMonths,
    Math.max(1, Number(deliveryReleaseMonths) || 1),
  );
  const amountDueByReleaseMonth =
    sanitizedDownPayment +
    financedAmount * (releaseMonthCount / installmentCount);

  function toggleProductSelection(productId: string) {
    const nextSelection = selectedProductIds.includes(productId)
      ? selectedProductIds.filter((id) => id !== productId)
      : productTab === "PACKAGE"
        ? [productId]
        : [...selectedProductIds, productId];
    setSelectedProductIds(nextSelection);
    setTotalAmount(
      String(
        products
          .filter((product) => nextSelection.includes(product.id))
          .reduce((sum, product) => sum + Number(product.price), 0),
      ),
    );
  }

  function removeSelectedProduct(productId: string) {
    const nextSelection = selectedProductIds.filter((id) => id !== productId);
    setSelectedProductIds(nextSelection);
    setTotalAmount(
      String(
        products
          .filter((product) => nextSelection.includes(product.id))
          .reduce((sum, product) => sum + Number(product.price), 0),
      ),
    );
  }

  async function createPackageFromSelection() {
    const price = Number(packageDraftPrice || selectedProductsBaseTotal);
    if (
      selectedProducts.length < 2 ||
      packageDraftName.trim().length < 2 ||
      !Number.isFinite(price) ||
      price <= 0 ||
      packageCreating
    ) {
      return;
    }

    setPackageCreating(true);
    try {
      const created = await apiFetch<CreatedPackageResponse>("/api/packages", {
        method: "POST",
        body: JSON.stringify({
          name: packageDraftName.trim(),
          productIds: selectedProducts.map((product) => product.id),
          pricingMode: price !== selectedProductsBaseTotal ? "MANUAL" : "NO_DISCOUNT",
          finalPrice: price !== selectedProductsBaseTotal ? price : undefined,
        }),
      });
      setProducts((current) => [
        ...current,
        { id: created.productId, name: packageDraftName.trim(), price: String(price), kind: "PACKAGE" },
      ]);
      setSelectedProductIds([created.productId]);
      setPackageName(packageDraftName.trim());
      setTotalAmount(String(price));
      setProductTab("PACKAGE");
      setProductSearch("");
      setShowPackageModal(false);
      success("Package created.");
    } catch (error) {
      presentError(error, "Could not create package");
    } finally {
      setPackageCreating(false);
    }
  }

  async function createCustomer() {
    if (
      newCustomerName.trim().length < 2 ||
      !newCustomerEmail.includes("@") ||
      newCustomerPhone.trim().length < 7 ||
      customerCreating
    ) {
      return;
    }

    setCustomerCreating(true);
    try {
      const customer = await apiFetch<CustomerOption>("/api/vendor/customers", {
        method: "POST",
        body: JSON.stringify({
          name: newCustomerName.trim(),
          email: newCustomerEmail.trim(),
          phone: newCustomerPhone.trim(),
        }),
      });
      setCustomers((current) => [
        ...current,
        { ...customer, role: "CUSTOMER" },
      ]);
      setCustomerId(customer.id);
      setCustomerSearch("");
      setShowCustomerModal(false);
      setNewCustomerName("");
      setNewCustomerEmail("");
      setNewCustomerPhone("");
      success("Customer added.");
    } catch (error) {
      presentError(error, "Could not add customer");
    } finally {
      setCustomerCreating(false);
    }
  }

  function nextStep() {
    setValidationMessage("");
    if (step === 1 && !selectedCustomer) {
      setValidationMessage("Select a customer to continue.");
      return;
    }
    if (step === 2) {
      if (selectedProductIds.length === 0) {
        setValidationMessage("Select a product or package to continue.");
        return;
      }
      if (selectedProductIds.length > 1) {
        setValidationMessage("Create a package from the selected products before continuing.");
        return;
      }
    }
    if (step === 3) {
      if (!Number.isFinite(parsedTotalAmount) || parsedTotalAmount <= 0) {
        setValidationMessage("Enter a total price greater than zero.");
        return;
      }
      if (
        downPaymentType === "PERCENTAGE" &&
        (parsedDownPayment < 0 || parsedDownPayment > 100)
      ) {
        setValidationMessage("Down payment percentage must be between 0 and 100.");
        return;
      }
      if (
        downPaymentType === "FIXED" &&
        (parsedDownPayment < 0 || parsedDownPayment > parsedTotalAmount)
      ) {
        setValidationMessage("Down payment cannot exceed the total price.");
        return;
      }
    }
    if (step === 4) {
      if (
        deliveryReleaseType === "AFTER_INSTALLMENT_COUNT" &&
        (Number(deliveryReleaseInstallment) < 1 ||
          Number(deliveryReleaseInstallment) > installmentCount)
      ) {
        setValidationMessage("Choose a release installment within the plan length.");
        return;
      }
      if (
        deliveryReleaseType === "AFTER_PERCENTAGE" &&
        (Number(deliveryReleasePercentage) < 1 ||
          Number(deliveryReleasePercentage) > 100)
      ) {
        setValidationMessage("The release percentage must be between 1 and 100.");
        return;
      }
      if (
        deliveryReleaseType === "AFTER_MONTHS" &&
        (Number(deliveryReleaseMonths) < 1 ||
          Number(deliveryReleaseMonths) > installmentCount)
      ) {
        setValidationMessage(`Choose a release period between 1 and ${installmentCount} months.`);
        return;
      }
      if (
        !deliveryMethod ||
        (deliveryMethod === "PICKUP" && !pickupLocation.trim()) ||
        (deliveryMethod === "DELIVERY" && !deliveryAddress.trim())
      ) {
        setValidationMessage("Choose a fulfillment method and enter its location.");
        return;
      }
      if (recipientIsProxy && (!recipientName.trim() || !recipientPhone.trim())) {
        setValidationMessage("Enter the authorized recipient's name and phone number.");
        return;
      }
    }

    setStep((current) => Math.min(5, current + 1));
  }

  function previousStep() {
    setStep((current) => Math.max(1, current - 1));
  }

  function reviewInstallment() {
    if (!selectedCustomer || selectedProductIds.length === 0 || submitting) return;
    setShowReviewModal(true);
  }

  async function createInstallment() {
    if (!selectedCustomer || selectedProductIds.length === 0 || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      const productId = selectedProductIds[0];

      const created = await apiFetch<{ id: string }>("/api/installments", {
        method: "POST",
        body: JSON.stringify({
          productId,
          customerId: selectedCustomer.id,
          customerName: selectedCustomer.name,
          customerEmail: selectedCustomer.email,
          totalAmount: parsedTotalAmount,
          downPaymentType,
          downPaymentValue: parsedDownPayment,
          numberOfInstallments: installmentCount,
          repaymentFrequency: frequency,
          startDate: new Date(startDate).toISOString(),
          policyTemplateId: appliedTemplate?.id,
          deliveryReleaseType,
          deliveryReleaseInstallment:
            deliveryReleaseType === "AFTER_INSTALLMENT_COUNT"
              ? Number(deliveryReleaseInstallment)
              : undefined,
          deliveryReleasePercentage:
            deliveryReleaseType === "AFTER_PERCENTAGE"
              ? Number(deliveryReleasePercentage)
              : undefined,
          deliveryReleaseMonths:
            deliveryReleaseType === "AFTER_MONTHS"
              ? Number(deliveryReleaseMonths)
              : undefined,
          deliveryMethod,
          pickupLocation: deliveryMethod === "PICKUP" ? pickupLocation : undefined,
          deliveryAddress: deliveryMethod === "DELIVERY" ? deliveryAddress : undefined,
          expectedDeliveryDate: expectedDeliveryDate
            ? new Date(`${expectedDeliveryDate}T00:00:00`).toISOString()
            : undefined,
          deliveryFee: Number(deliveryFee || 0),
          deliveryInstructions,
          recipientIsProxy,
          recipientName: recipientIsProxy ? recipientName : undefined,
          recipientPhone: recipientIsProxy ? recipientPhone : undefined,
        }),
      });

      setCreatedInstallmentId(created.id);
      setShowReviewModal(false);
      setShowSuccessModal(true);
      success("Installment plan created.");
    } catch (error) {
      presentError(error, "Could not create installment plan");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1080px] space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-4 w-72" />
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)]">
          <Skeleton className="h-64 w-full" />
          <Card className="rounded-none border-0 shadow-none">
            <CardBody className="p-6">
              <SkeletonText lines={8} />
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1080px] space-y-6">
      <header className="flex items-center gap-3">
        {step > 1 ? (
          <button
            type="button"
            onClick={previousStep}
            aria-label="Go to previous step"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ink/70 shadow-sm transition-colors hover:bg-forest-50"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <Link
            href="/dashboards/vendor-dashboard/installments"
            aria-label="Back to installments"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ink/70 shadow-sm transition-colors hover:bg-forest-50"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-semibold leading-6 text-gray-900">
            Create Installment Plan
          </h1>
          <p className="mt-1 text-xs text-ink/55">
            Combine products you normally sell together
          </p>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside aria-label="Installment plan steps" className="hidden lg:block">
          <ol className="space-y-0">
            {STEP_TITLES.map((label, index) => {
              const current = index + 1;
              const done = current < step;
              const active = current === step;
              return (
                <li key={label} className="relative flex min-h-[51px] gap-3 pb-3 last:pb-0">
                  {current < STEP_TITLES.length && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[11px] top-6 h-[calc(100%-5px)] w-px ${
                        done ? "bg-forest-600" : "bg-line"
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      done
                        ? "bg-forest-600 text-white"
                        : active
                          ? "border-[6px] border-forest-600 bg-white"
                          : "bg-white text-ink/30"
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : null}
                    {!done && !active && (
                      <span className="h-2 w-2 rounded-full bg-canvas" />
                    )}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p
                      className={`text-xs font-medium leading-4 ${
                        active ? "text-forest-600" : done ? "text-ink" : "text-ink/70"
                      }`}
                    >
                      {label}
                    </p>
                    <p
                      className={`mt-0.5 max-w-[170px] text-[11px] leading-4 ${
                        active ? "text-forest-600" : "text-ink/50"
                      }`}
                    >
                      {STEP_DESCRIPTIONS[index]}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </aside>

        <div className="lg:hidden">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-forest-700">{STEP_TITLES[step - 1]}</span>
            <span className="text-ink/50">{step} of {STEP_TITLES.length}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white">
            <div className="h-full bg-forest-600" style={{ width: `${(step / STEP_TITLES.length) * 100}%` }} />
          </div>
        </div>

        <Card className="rounded-none border-0 shadow-none">
          <div className="px-4 pt-4 sm:px-5">
            <h2 className="text-base font-semibold leading-5 text-ink">
              {STEP_HEADINGS[step - 1]}
            </h2>
            <div className="mt-3 border-b border-line" />
          </div>
          <CardBody className="space-y-4 p-4 sm:p-5">
            {step === 1 && (
              <div className="space-y-3">
                <label className="relative block">
                  <span className="sr-only">Search customers by name or phone</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                  <Input
                    value={customerSearch}
                    onChange={(event) => setCustomerSearch(event.target.value)}
                    placeholder="Search name or phone"
                    className="h-[42px] rounded-lg bg-[#F4F4F6] pl-9 text-xs"
                  />
                </label>
                <div className="max-h-[390px] space-y-2 overflow-auto">
                  {filteredCustomers.map((customer) => {
                    const selected = customer.id === customerId;
                    const initials = customer.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0] ?? "")
                      .join("")
                      .toUpperCase();
                    return (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() => setCustomerId(customer.id)}
                        className={`flex min-h-[58px] w-full items-center gap-3 rounded-[10px] border px-3 text-left transition-colors ${
                          selected
                            ? "border-forest-500 bg-[#F0FBF4]"
                            : "border-[#E5E7EB] bg-white hover:bg-[#FAFAFB]"
                        }`}
                      >
                        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${selected ? "border-forest-600 bg-forest-600 text-white" : "border-[#BFC5CE] bg-white"}`}>
                          {selected && <CheckCircle2 className="h-3 w-3" />}
                        </span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EBEF] text-[11px] font-semibold text-ink/70">
                          {initials}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-ink">{customer.name}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-ink/50">{customer.email}</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-ink/70" />
                      </button>
                    );
                  })}
                  {filteredCustomers.length === 0 && (
                    <p className="rounded-lg border border-dashed border-line p-6 text-center text-xs text-ink/55">
                      No customers match this search.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomerModal(true)}
                  className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#D5E9DC] bg-[#F0FBF4] px-3 text-xs font-medium text-forest-700"
                >
                  <Plus className="h-4 w-4" />
                  Add New Customer
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div className="flex justify-center gap-2">
                  {(["PRODUCT", "PACKAGE"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setProductTab(tab);
                        setSelectedProductIds([]);
                        setTotalAmount("");
                        setProductSearch("");
                      }}
                      className={`rounded-full border px-4 py-1.5 text-[11px] font-medium ${
                        productTab === tab
                          ? "border-black bg-black text-white"
                          : "border-[#E5E7EB] bg-white text-ink/55"
                      }`}
                    >
                      {tab === "PRODUCT" ? "Products" : "Packages"}
                    </button>
                  ))}
                </div>
                <label className="relative block">
                  <span className="sr-only">Search products and packages</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                  <Input
                    id="product-search"
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder="Search name or phone"
                    className="h-[42px] rounded-lg bg-[#F4F4F6] pl-9 text-xs"
                  />
                </label>
                {productTab === "PRODUCT" && (
                  <p className="rounded-lg bg-[#F0FBF4] px-3 py-2 text-[10px] leading-4 text-ink/70">
                    Selling these products together? You can group them into a package and use one payment plan for the entire purchase. Total amount is <strong className="text-ink">{naira(selectedProductsBaseTotal)}</strong>
                  </p>
                )}
                <div className="max-h-[350px] space-y-2 overflow-auto">
                  {visibleProducts.map((product) => {
                    const selected = selectedProductIds.includes(product.id);
                    return (
                      <label
                        key={product.id}
                        className={`flex min-h-[58px] cursor-pointer items-center justify-between rounded-[10px] border px-3 py-2 text-xs ${
                          selected ? "border-forest-500 bg-[#F0FBF4]" : "border-[#E5E7EB] bg-white hover:bg-[#FAFAFB]"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type={productTab === "PACKAGE" ? "radio" : "checkbox"}
                            name={productTab === "PACKAGE" ? "selected-package" : undefined}
                            checked={selected}
                            onChange={() => toggleProductSelection(product.id)}
                            className="h-3.5 w-3.5 rounded-[4px] border-[#BFC5CE] text-forest-600 focus:ring-forest-300"
                          />
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8EBEF] text-forest-700">
                            {product.imageUrl ? (
                              <img src={product.imageUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Package className="h-4 w-4" />
                            )}
                          </span>
                          <span className="font-medium text-ink">{product.name}<span className="block font-semibold">{naira(product.price)}</span></span>
                        </div>
                      </label>
                    );
                  })}
                  {visibleProducts.length === 0 && (
                    <p className="rounded-lg border border-dashed border-line p-6 text-center text-xs text-ink/55">
                      No {productTab === "PRODUCT" ? "products" : "packages"} found.
                    </p>
                  )}
                </div>

                {selectedProducts.length > 0 && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {selectedProducts.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] text-ink/75"
                          onClick={() => removeSelectedProduct(product.id)}
                        >
                          {product.name}
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                    </div>

                    {selectedProducts.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setPackageDraftName(packageName);
                          setPackageDraftPrice(String(selectedProductsBaseTotal));
                          setShowPackageModal(true);
                        }}
                        className="h-7 rounded-md bg-forest-600 px-2 text-[10px] text-white"
                      >
                        Group as package
                      </Button>
                    )}
                    {productTab === "PRODUCT" && (
                      <button
                        type="button"
                        onClick={() => {
                          setProductTab("PRODUCT");
                          setProductSearch("");
                          document.getElementById("product-search")?.focus();
                        }}
                        className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#D5E9DC] bg-[#F0FBF4] px-3 text-xs font-medium text-forest-700"
                      >
                        <Plus className="h-4 w-4" />
                        Add another product
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2 rounded-lg bg-[#F4F4F6] px-3 py-3">
                  <p className="text-[11px] text-ink/55">Product Total</p>
                  <p className="mt-1 text-xs font-semibold text-ink">{naira(parsedTotalAmount)}</p>
                </div>

                <div className="md:col-span-2">
                  <label
                    className="mb-1.5 block text-[11px] font-medium text-ink"
                    htmlFor="down-type"
                  >
                    Down payment type
                  </label>
                  <select
                    id="down-type"
                    value={downPaymentType}
                    onChange={(event) =>
                      setDownPaymentType(event.target.value as DownPaymentType)
                    }
                    className="h-[42px] w-full rounded-lg border border-[#D5D9E0] bg-white px-3 text-xs text-ink focus:border-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-300"
                  >
                    <option value="PERCENTAGE">Percentage</option>
                    <option value="FIXED">Fixed</option>
                  </select>
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-[11px] font-medium text-ink"
                    htmlFor="down-value"
                  >
                    {downPaymentType === "PERCENTAGE"
                      ? "Down payment percentage"
                      : "Down payment value"}
                  </label>
                  <Input
                    id="down-value"
                    type="number"
                    min="0"
                    max={downPaymentType === "PERCENTAGE" ? "100" : undefined}
                    value={downPaymentValue}
                    onChange={(event) =>
                      setDownPaymentValue(event.target.value)
                    }
                    className="h-[42px] rounded-lg border-[#D5D9E0] text-xs"
                  />
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-[11px] font-medium text-ink"
                    htmlFor="down-payment-summary"
                  >
                    {downPaymentType === "PERCENTAGE"
                      ? "Down payment value"
                      : "Down payment percentage"}
                  </label>
                  <Input
                    id="down-payment-summary"
                    type="text"
                    readOnly
                    value={
                      downPaymentType === "PERCENTAGE"
                        ? naira(sanitizedDownPayment)
                        : `${parsedTotalAmount > 0 ? ((sanitizedDownPayment / parsedTotalAmount) * 100).toFixed(2) : "0"}%`
                    }
                    className="h-[42px] rounded-lg border-[#D5D9E0] bg-[#F4F4F6] text-xs"
                  />
                </div>

                <div>
                  <label
                  className="mb-1.5 block text-[11px] font-medium text-ink"
                  htmlFor="frequency"
                  >
                    Frequency
                  </label>
                  <select
                    id="frequency"
                    value={frequency}
                    onChange={(event) =>
                      setFrequency(event.target.value as RepaymentFrequency)
                    }
                    className="h-[42px] w-full rounded-lg border border-[#D5D9E0] bg-white px-3 text-xs text-ink focus:border-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-300"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-[11px] font-medium text-ink"
                    htmlFor="installment-count"
                  >
                    Number of installments
                  </label>
                  <Input
                    id="installment-count"
                    type="number"
                    min="1"
                    max="60"
                    value={numberOfInstallments}
                    onChange={(event) =>
                      setNumberOfInstallments(event.target.value)
                    }
                    className="h-[42px] rounded-lg border-[#D5D9E0] text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    className="mb-1.5 block text-[11px] font-medium text-ink"
                    htmlFor="start-date"
                  >
                    Payment Start Date
                  </label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    className="h-[42px] rounded-lg border-[#D5D9E0] text-xs"
                  />
                </div>

              </div>
            )}

            {step === 4 && (
              <div className="space-y-3">
                <section className="overflow-hidden border-0">
                  <button
                    type="button"
                    aria-expanded={releaseOptionsOpen}
                    onClick={() => setReleaseOptionsOpen((open) => !open)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 border-b border-line px-0 text-left"
                  >
                    <span>
                      <span className="block text-[11px] font-medium text-ink">Choose when the customer can receive their purchase based on payments made.</span>
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${releaseOptionsOpen ? "rotate-180" : ""}`} />
                  </button>
                  {releaseOptionsOpen && (
                    <div className="space-y-2 py-3">
                      {[
                        ["AFTER_ALL_INSTALLMENTS", "After all installments are paid", `Release after all ${installmentCount} installments are completed`],
                        ["AFTER_INSTALLMENT_COUNT", "After a specific number of installments", "Release the item after the customer has paid a selected number of installments."],
                        ["AFTER_PERCENTAGE", "After a percentage of the purchase price is paid", "Release the item when the customer has paid a specified percentage of the purchase price."],
                        ["AFTER_MONTHS", "After a specific number of months", "Release the item once the customer has made payments for a selected number of months."],
                      ].map(([value, title, description]) => (
                        <div key={value} className={`rounded-[10px] border px-3 py-3 ${deliveryReleaseType === value ? "border-forest-400 bg-[#F0FBF4]" : "border-[#E5E7EB] bg-white"}`}>
                          <span className="flex items-start justify-between gap-3">
                            <input
                              type="radio"
                              name="delivery-release-type"
                              value={value}
                              checked={deliveryReleaseType === value}
                              onChange={() => setDeliveryReleaseType(value as typeof deliveryReleaseType)}
                              className="order-2 mt-0.5 h-3.5 w-3.5 shrink-0 border-[#BFC5CE] text-forest-600 focus:ring-forest-300"
                            />
                            <span>
                              <span className="block text-[11px] font-medium text-ink">{title}</span>
                              <span className="mt-1 block text-[10px] leading-4 text-ink/55">{description}</span>
                            </span>
                          </span>
                          {value === "AFTER_INSTALLMENT_COUNT" && deliveryReleaseType === value && (
                            <div className="ml-7 mt-3 max-w-xs">
                              <label htmlFor="release-installment" className="mb-1 block text-[10px] font-medium text-ink/70">Select number of installment paid for release of item (Max is {installmentCount} for this installment)</label>
                              <select id="release-installment" value={deliveryReleaseInstallment} onChange={(event) => setDeliveryReleaseInstallment(event.target.value)} className="h-[42px] w-full rounded-lg border border-[#D5D9E0] bg-white px-3 text-xs">
                                {Array.from({ length: installmentCount }, (_, index) => index + 1).map((count) => (
                                  <option key={count} value={count}>Installment {count} of {installmentCount}</option>
                                ))}
                              </select>
                            </div>
                          )}
                          {value === "AFTER_PERCENTAGE" && deliveryReleaseType === value && (
                            <div className="ml-7 mt-3 max-w-xs">
                              <label htmlFor="release-percentage" className="mb-1 block text-[10px] font-medium text-ink/70">Purchase price percentage required for release</label>
                              <div className="relative">
                                <Input id="release-percentage" type="number" min="1" max="100" value={deliveryReleasePercentage} onChange={(event) => setDeliveryReleasePercentage(event.target.value)} className="h-[42px] rounded-lg border-[#D5D9E0] pr-8 text-xs" />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink/50">%</span>
                              </div>
                            </div>
                          )}
                          {value === "AFTER_MONTHS" && deliveryReleaseType === value && (
                            <div className="ml-7 mt-3 max-w-xs">
                              <label htmlFor="release-months" className="mb-1 block text-[10px] font-medium text-ink/70">Select the number of months for release of item (Max is {maximumReleaseMonths} months for this item)</label>
                              <select id="release-months" value={String(releaseMonthCount)} onChange={(event) => setDeliveryReleaseMonths(event.target.value)} className="h-[42px] w-full rounded-lg border border-[#D5D9E0] bg-white px-3 text-xs">
                                {Array.from({ length: maximumReleaseMonths }, (_, index) => index + 1).map((months) => (
                                  <option key={months} value={months}>{months} {months === 1 ? "month" : "months"}</option>
                                ))}
                              </select>
                              <div className="mt-2 rounded-md bg-[#F4F4F6] px-3 py-2 text-[10px] leading-4 text-ink/70">
                                <p>Purchase price: <strong className="text-ink">{naira(parsedTotalAmount)}</strong></p>
                                <p>Required amount: <strong className="text-ink">{naira(amountDueByReleaseMonth)}</strong></p>
                                <p>Amount to be paid per {frequency === "MONTHLY" ? "month" : frequency.toLowerCase()}: <strong className="text-ink">{naira(estimatedInstallmentAmount)}</strong></p>
                              </div>
                              <p className="mt-1 text-[10px] leading-4 text-ink/50">
                                The item becomes eligible for delivery once the required payment period has been completed and the required payments have been received.
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="overflow-hidden border-0">
                  <button
                    type="button"
                    aria-expanded={fulfillmentOpen}
                    onClick={() => setFulfillmentOpen((open) => !open)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 border-y border-line px-0 text-left"
                  >
                    <span className="block text-[11px] font-medium text-ink">How will the customer receive the purchase?</span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${fulfillmentOpen ? "rotate-180" : ""}`} />
                  </button>
                  {fulfillmentOpen && (
                    <div className="space-y-3 py-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        {(["PICKUP", "DELIVERY"] as const).map((method) => (
                          <button
                            key={method}
                            type="button"
                            aria-pressed={deliveryMethod === method}
                            onClick={() => setDeliveryMethod(method)}
                            className={`flex min-h-[72px] items-start gap-3 rounded-[10px] border p-3 text-left ${deliveryMethod === method ? "border-forest-400 bg-[#F0FBF4]" : "border-[#E5E7EB] bg-white"}`}
                          >
                            <span className="rounded-full bg-forest-50 p-2 text-forest-700">{method === "PICKUP" ? <Package className="h-5 w-5" /> : <Truck className="h-5 w-5" />}</span>
                            <span>
                              <span className="block text-[11px] font-semibold text-ink">{method === "PICKUP" ? "PickUp" : "Delivery"}</span>
                              <span className="mt-1 block text-[10px] leading-4 text-ink/55">{method === "PICKUP" ? "(The customer will collect the purchase from an agreed location.)" : "(The purchase will be delivered to the customer's specified address.)"}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                      {deliveryMethod === "PICKUP" && (
                        <div>
                          <label htmlFor="pickup-location" className="mb-1 block text-[10px] font-medium text-ink">Pickup location <span className="text-red-600">*</span></label>
                          <Input id="pickup-location" value={pickupLocation} onChange={(event) => setPickupLocation(event.target.value)} className="h-[42px] text-xs" placeholder="Enter pickup address or location" />
                        </div>
                      )}
                      {deliveryMethod === "DELIVERY" && (
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label htmlFor="delivery-address" className="mb-1 block text-[10px] font-medium text-ink">Delivery address <span className="text-red-600">*</span></label>
                            <Input id="delivery-address" value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} className="h-[42px] text-xs" placeholder="Enter delivery address" />
                          </div>
                          <div>
                            <label htmlFor="delivery-fee" className="mb-1 block text-[10px] font-medium text-ink">Delivery fee (₦)</label>
                            <Input id="delivery-fee" type="number" min="0" value={deliveryFee} onChange={(event) => setDeliveryFee(event.target.value)} className="h-[42px] text-xs" placeholder="0" />
                          </div>
                        </div>
                      )}
                      {deliveryMethod && (
                        <>
                          <div>
                            <label htmlFor="expected-delivery-date" className="mb-1 block text-[10px] font-medium text-ink">Expected fulfillment date</label>
                            <Input id="expected-delivery-date" type="date" min={new Date().toISOString().slice(0, 10)} value={expectedDeliveryDate} onChange={(event) => setExpectedDeliveryDate(event.target.value)} className="h-[42px] text-xs" />
                          </div>
                          <div>
                            <label htmlFor="delivery-instructions" className="mb-1 block text-[10px] font-medium text-ink">Instructions (optional)</label>
                            <textarea id="delivery-instructions" value={deliveryInstructions} onChange={(event) => setDeliveryInstructions(event.target.value)} rows={3} maxLength={1000} className="w-full rounded-md border border-line bg-white px-3 py-2 text-xs focus:border-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-300" placeholder="Add any useful fulfillment notes" />
                          </div>
                          <label className="flex items-start gap-3 rounded-lg border border-line bg-white p-3 text-xs">
                            <input type="checkbox" checked={recipientIsProxy} onChange={(event) => setRecipientIsProxy(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-line text-forest-600 focus:ring-forest-300" />
                            <span><span className="block font-medium text-ink">Someone else will receive this purchase</span><span className="mt-1 block text-xs text-ink/55">Add the authorized recipient's details.</span></span>
                          </label>
                          {recipientIsProxy && (
                            <div className="grid gap-4 sm:grid-cols-2">
                              <div><label htmlFor="recipient-name" className="mb-1 block text-[10px] font-medium text-ink">Recipient name *</label><Input id="recipient-name" value={recipientName} onChange={(event) => setRecipientName(event.target.value)} className="h-[42px] text-xs" required /></div>
                              <div><label htmlFor="recipient-phone" className="mb-1 block text-[10px] font-medium text-ink">Recipient phone *</label><Input id="recipient-phone" type="tel" value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value)} className="h-[42px] text-xs" required /></div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <div className="rounded-lg bg-[#F4F4F6] px-3 py-3">
                  <p className="text-[11px] text-ink/55">Product Total</p>
                  <p className="mt-1 text-xs font-semibold text-ink">{naira(parsedTotalAmount)}</p>
                </div>
                <div>
                  <label
                    className="mb-1.5 block text-[11px] font-medium text-ink"
                    htmlFor="policy-template"
                  >
                    Select payment policy
                  </label>
                  <div className="relative">
                    <select
                      id="policy-template"
                      value={appliedTemplate?.id ?? "NONE"}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (value === "NONE") {
                          setAppliedTemplate(null);
                          setPreviewTemplate(null);
                          return;
                        }
                        const selected = templates.find(
                          (template) => template.id === value,
                        );
                        if (!selected) {
                          setAppliedTemplate(null);
                          setPreviewTemplate(null);
                          return;
                        }
                        setAppliedTemplate(selected);
                        setPreviewTemplate(selected);
                      }}
                      className="h-[42px] w-full appearance-none rounded-lg border border-[#D5D9E0] bg-white px-3 pr-9 text-xs text-ink focus:border-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-300"
                    >
                      <option value="NONE">Select a payment policy (optional)</option>
                      {templates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
                  </div>
                  <p aria-live="polite" className="mt-2 text-[10px] text-ink/55">
                    {appliedTemplate
                      ? `${appliedTemplate.name} will be included in this installment plan.`
                      : "No payment policy will be attached to this plan."}
                  </p>
                </div>

              </div>
            )}

          {validationMessage && (
            <p role="alert" className="px-4 pb-2 text-sm text-red-700 sm:px-6">
              {validationMessage}
            </p>
          )}
          <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
            <Link href="/dashboards/vendor-dashboard/installments">
              <Button variant="ghost" size="sm" className="h-8 rounded-md bg-[#EFFAF3] px-3 text-[10px] text-forest-700">
                Cancel
              </Button>
            </Link>
            {step < 5 ? (
              <Button size="sm" onClick={nextStep} className="h-8 rounded-md px-3 text-[10px]">
                Next <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={reviewInstallment}
                disabled={submitting || !selectedCustomer}
                className="h-8 rounded-md px-3 text-[10px]"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
      </div>

      {showCustomerModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-customer-title"
            className="w-full max-w-[440px] rounded-[10px] bg-white p-5 shadow-xl"
          >
            <h2 id="create-customer-title" className="text-base font-semibold text-ink">
              Add New Customer
            </h2>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void createCustomer();
              }}
            >
              <div>
                <label htmlFor="new-customer-name" className="mb-1 block text-[11px] font-medium text-ink">Full name</label>
                <Input id="new-customer-name" required minLength={2} value={newCustomerName} onChange={(event) => setNewCustomerName(event.target.value)} className="h-[42px] rounded-md text-xs" />
              </div>
              <div>
                <label htmlFor="new-customer-email" className="mb-1 block text-[11px] font-medium text-ink">Email address</label>
                <Input id="new-customer-email" type="email" required value={newCustomerEmail} onChange={(event) => setNewCustomerEmail(event.target.value)} className="h-[42px] rounded-md text-xs" />
              </div>
              <div>
                <label htmlFor="new-customer-phone" className="mb-1 block text-[11px] font-medium text-ink">Phone number</label>
                <Input id="new-customer-phone" type="tel" required minLength={7} value={newCustomerPhone} onChange={(event) => setNewCustomerPhone(event.target.value)} className="h-[42px] rounded-md text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowCustomerModal(false)} className="h-8 bg-[#EFFAF3] px-3 text-[10px] text-forest-700">
                  Cancel
                </Button>
                <Button type="submit" disabled={customerCreating} className="h-8 px-3 text-[10px]">
                  {customerCreating ? "Adding..." : "Add Customer"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPackageModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="create-package-title" className="w-full max-w-[404px] rounded-[10px] border border-line bg-white p-4 shadow-xl sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="create-package-title" className="text-base font-semibold text-ink">New package</h2>
                <p className="mt-3 text-[11px] font-medium text-ink">Give this package a name</p>
              </div>
              <button type="button" onClick={() => setShowPackageModal(false)} aria-label="Close create package dialog" className="rounded-full p-1 text-ink/50 hover:bg-canvas">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-1 space-y-3">
              <div>
                <label htmlFor="package-draft-name" className="sr-only">Package name</label>
                <Input id="package-draft-name" value={packageDraftName} onChange={(event) => setPackageDraftName(event.target.value)} className="h-[42px] rounded-md border-[#D5D9E0] text-xs" />
              </div>
              <div>
                <p className="mb-2 text-[11px] font-medium text-ink">Products Included</p>
                <div className="grid max-h-28 grid-cols-2 gap-2 overflow-auto">
                  {selectedProducts.map((product) => (
                    <div key={product.id} className="flex min-w-0 items-center gap-2 rounded-lg border border-[#E5E7EB] p-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0F1F3] text-forest-700">
                        <Package className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[10px] font-medium text-ink">{product.name}</span>
                        <span className="block text-[10px] text-ink/70">{naira(product.price)}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg bg-[#F4F4F6] p-3">
                <div className="flex justify-between text-[10px]">
                  <span className="text-ink/55">Product Total</span>
                  <span className="font-semibold text-ink">{naira(selectedProductsBaseTotal)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-white pt-2 text-[10px] text-forest-700">
                  <span>Customer Saves</span>
                  <span className="font-semibold">{naira(Math.max(0, selectedProductsBaseTotal - Number(packageDraftPrice || selectedProductsBaseTotal)))}</span>
                </div>
              </div>
              <div>
                <label htmlFor="package-draft-price" className="mb-1 block text-[11px] font-medium text-ink">Package Price</label>
                <Input id="package-draft-price" type="number" min="1" value={packageDraftPrice} onChange={(event) => setPackageDraftPrice(event.target.value)} className="h-[42px] rounded-md border-[#D5D9E0] text-xs" />
                <button type="button" onClick={() => setPackageDraftPrice(String(selectedProductsBaseTotal))} className="mt-1 text-[10px] text-forest-700 underline">Use Product Total ({naira(selectedProductsBaseTotal)})</button>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowPackageModal(false)} className="h-9 flex-1 border-[#E7B85B] text-xs text-[#C39335]">Cancel</Button>
              <Button onClick={createPackageFromSelection} disabled={packageCreating || packageDraftName.trim().length < 2 || Number(packageDraftPrice) <= 0} className="h-9 flex-1 text-xs">
                {packageCreating ? "Creating..." : "Create package and continue"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showReviewModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="review-installment-title" className="w-full max-w-[426px] rounded-[12px] border border-line bg-white p-5 shadow-xl">
            <h2 id="review-installment-title" className="text-base font-semibold text-ink">Review</h2>
            <p className="mt-2 text-[11px] leading-4 text-ink/60">Confirm the customer, product, and payment plan details before creating the installment plan.</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[10px]">
              <section className="min-w-0 rounded-lg bg-[#F5F5F6] p-3">
                <h3 className="font-semibold text-ink">Customer</h3>
                <p className="mt-3 truncate font-medium text-ink">{selectedCustomer?.name ?? "-"}</p>
                <p className="mt-1 truncate text-ink/55">{selectedCustomer?.email ?? "-"}</p>
              </section>
              <section className="min-w-0 rounded-lg bg-[#F5F5F6] p-3">
                <h3 className="font-semibold text-ink">Product</h3>
                <p className="mt-3 truncate font-medium text-ink">{selectedProducts.map((product) => product.name).join(", ") || "-"}</p>
                <p className="mt-1 font-semibold text-ink">{naira(parsedTotalAmount)}</p>
              </section>
              <section className="min-w-0 rounded-lg bg-[#F5F5F6] p-3">
                <h3 className="font-semibold text-ink">Agreement</h3>
                <p className="mt-3 text-ink/60">{appliedTemplate?.name ?? "No payment policy"}</p>
                {appliedTemplate && (
                  <button type="button" onClick={() => setPreviewTemplate(appliedTemplate)} className="mt-2 underline text-ink">View</button>
                )}
              </section>
              <section className="min-w-0 rounded-lg bg-[#F5F5F6] p-3">
                <h3 className="font-semibold text-ink">Payment Plan</h3>
                <dl className="mt-2 space-y-1.5 text-ink/60">
                  <div className="flex justify-between gap-2"><dt>Initial payment</dt><dd className="font-semibold text-ink">{naira(sanitizedDownPayment)}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Remaining balance</dt><dd className="font-semibold text-ink">{naira(financedAmount)}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Frequency</dt><dd className="font-semibold capitalize text-ink">{frequency.toLowerCase()}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Installment amount</dt><dd className="font-semibold text-ink">{naira(estimatedInstallmentAmount)}</dd></div>
                  <div className="flex justify-between gap-2"><dt>First payment date</dt><dd className="font-semibold text-ink">{startDate ? new Date(`${startDate}T00:00:00`).toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" }) : "-"}</dd></div>
                </dl>
              </section>
              <section className="col-span-2 rounded-lg bg-[#F5F5F6] p-3">
                <h3 className="font-semibold text-ink">Delivery Information</h3>
                <p className="mt-2 text-ink/60">
                  {deliveryReleaseType === "AFTER_ALL_INSTALLMENTS"
                    ? "After all installments are paid"
                    : deliveryReleaseType === "AFTER_INSTALLMENT_COUNT"
                      ? `After installment ${deliveryReleaseInstallment}`
                      : deliveryReleaseType === "AFTER_PERCENTAGE"
                        ? `After ${deliveryReleasePercentage}% of the purchase price is paid`
                        : `After ${deliveryReleaseMonths} months`}
                  {" · "}
                  {deliveryMethod === "PICKUP" ? `PickUp: ${pickupLocation}` : `Delivery: ${deliveryAddress}`}
                </p>
              </section>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowReviewModal(false)} className="h-8 bg-[#EFFAF3] px-3 text-[10px] text-forest-700">Cancel</Button>
              <Button onClick={createInstallment} disabled={submitting} className="h-8 px-3 text-[10px]">
                {submitting ? "Creating..." : "Create Installment Plan"} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {showSuccessModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="installment-created-title" className="w-full max-w-[354px] rounded-[12px] border border-line bg-white px-6 py-5 text-center shadow-xl">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8FAEF] text-forest-600">
              <CheckCircle2 className="h-7 w-7 fill-forest-600 text-white" />
            </span>
            <h2 id="installment-created-title" className="mt-4 text-base font-semibold text-ink">Plan Created Successfully</h2>
            <p className="mt-1 text-[10px] text-ink/55">Installment plan for {selectedCustomer?.name} created successfully</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link href={`/dashboards/vendor-dashboard/installments/${createdInstallmentId}`}>
                <Button className="h-8 px-3 text-[10px]">View Plan</Button>
              </Link>
              <Button
                variant="ghost"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${window.location.origin}/dashboards/customer-dashboard/installments/${createdInstallmentId}`,
                    );
                    success("Customer portal link copied.");
                  } catch (error) {
                    presentError(error, "Could not copy customer portal link");
                  }
                }}
                className="h-8 bg-[#EFFAF3] px-3 text-[10px] text-forest-700"
              >
                Generate customer portal link
              </Button>
            </div>
          </div>
        </div>
      )}

      {previewTemplate && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xl font-semibold text-ink">
                  {previewTemplate.name}
                </p>
                <p className="mt-1 text-sm text-ink/50">
                  This policy is applied to the installment plan.
                </p>
              </div>
              <button
                type="button"
                className="rounded-full border border-line p-1 text-ink/50 hover:bg-canvas/50"
                onClick={() => setPreviewTemplate(null)}
                aria-label="Close policy preview"
              >
                <CircleX className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-[340px] overflow-auto whitespace-pre-wrap rounded-md border border-line bg-canvas/20 p-4 text-sm text-ink/75">
              {previewTemplate.content}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button
                onClick={() => setPreviewTemplate(null)}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FallbackContent() {
  return (
    <Card className="p-6">
      <p className="text-sm text-ink/50">
        This page is available to vendor accounts.
      </p>
    </Card>
  );
}

export default function VendorHubCreateInstallmentPage() {
  return (
    <DashboardShell>
      {(session: SessionUser) =>
        session.role === "VENDOR" ? (
          <CreateInstallmentContent />
        ) : (
          <FallbackContent />
        )
      }
    </DashboardShell>
  );
}
