"use client";

import Link from "next/link";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Check, LoaderCircle, Mail, Phone } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { cacheSession } from "@/lib/session-cache";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type CustomerProfile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
  passwordChangedAt: string | null;
};

type ProfileResponse = { profile: CustomerProfile };
type UpdateResponse = {
  profile: CustomerProfile;
  session: { sub: string; email: string; role: "CUSTOMER"; name: string };
};

function splitName(name: string) {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function PersonalInformationPage() {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    avatarUrl: null as string | null,
  });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiFetch<ProfileResponse>("/api/customer/settings/profile")
      .then(({ profile: loaded }) => {
        setProfile(loaded);
        setForm({
          ...splitName(loaded.name),
          phone: loaded.phone ?? "",
          avatarUrl: loaded.avatarUrl,
        });
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "Could not load your profile.");
      })
      .finally(() => setLoading(false));
  }, []);

  function startEditing() {
    if (!profile) return;
    setError("");
    setSuccess("");
    setForm({
      ...splitName(profile.name),
      phone: profile.phone ?? "",
      avatarUrl: profile.avatarUrl,
    });
    setEditing(true);
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPEG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photos must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setError("");
        setForm((current) => ({ ...current, avatarUrl: reader.result as string }));
      } else {
        setError("Could not read the selected photo.");
      }
    };
    reader.onerror = () => setError("Could not read the selected photo.");
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const result = await apiFetch<UpdateResponse>("/api/customer/settings/profile", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setProfile(result.profile);
      setForm({
        ...splitName(result.profile.name),
        phone: result.profile.phone ?? "",
        avatarUrl: result.profile.avatarUrl,
      });
      cacheSession(result.session);
      setEditing(false);
      setSuccess("Your personal information has been saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  const displayedAvatar = editing ? form.avatarUrl : profile?.avatarUrl;
  const displayedName = profile?.name ?? "";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/dashboards/vendor-customer/settings"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink/60 hover:text-forest-700"
      >
        <ArrowLeft size={17} />
        Settings
      </Link>

      <header>
        <h1 className="text-2xl font-semibold text-ink">Personal Information</h1>
        <p className="mt-2 text-sm text-ink/60">
          Keep your account details current.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <Check size={17} />
          {success}
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        {loading ? (
          <div className="flex min-h-40 items-center justify-center text-sm text-ink/55">
            <LoaderCircle className="mr-2 animate-spin" size={18} />
            Loading profile…
          </div>
        ) : !profile ? (
          <p className="text-sm text-ink/60">Your profile could not be loaded.</p>
        ) : editing ? (
          <form onSubmit={saveProfile} className="space-y-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-forest-100 text-xl font-semibold text-forest-800">
                {displayedAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={displayedAvatar} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  initials(displayedName)
                )}
              </div>
              <div>
                <p className="font-medium text-ink">Profile photo</p>
                <p className="mt-1 text-sm text-ink/55">PNG, JPEG or WebP, up to 5 MB.</p>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={selectPhoto}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  onClick={() => fileInput.current?.click()}
                >
                  <Camera size={16} />
                  Upload photo
                </Button>
                {form.avatarUrl && (
                  <button
                    type="button"
                    className="ml-3 text-sm font-medium text-red-700 hover:underline"
                    onClick={() => setForm((current) => ({ ...current, avatarUrl: null }))}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium text-ink">
                First name
                <Input
                  className="mt-2"
                  value={form.firstName}
                  maxLength={60}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, firstName: event.target.value }))
                  }
                  required
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                Last name
                <Input
                  className="mt-2"
                  value={form.lastName}
                  maxLength={60}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, lastName: event.target.value }))
                  }
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                Email address
                <span className="relative mt-2 block">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" size={17} />
                  <Input className="pl-10" value={profile.email} readOnly aria-describedby="email-note" />
                </span>
                <span id="email-note" className="mt-1 block text-xs font-normal text-ink/50">
                  Email changes are not available in account settings.
                </span>
              </label>
              <label className="block text-sm font-medium text-ink">
                Phone number
                <span className="relative mt-2 block">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" size={17} />
                  <Input
                    className="pl-10"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Add a phone number"
                    value={form.phone}
                    maxLength={20}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, phone: event.target.value }))
                    }
                  />
                </span>
              </label>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEditing(false);
                  setError("");
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <LoaderCircle className="animate-spin" size={16} />}
                Save changes
              </Button>
            </div>
          </form>
        ) : (
          <div>
            <div className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-forest-100 text-xl font-semibold text-forest-800">
                {displayedAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={displayedAvatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials(displayedName)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-ink">{profile.name}</h2>
                <p className="mt-1 text-sm text-ink/55">{profile.email}</p>
                <span className="mt-3 inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                  Active account
                </span>
              </div>
              <Button variant="secondary" onClick={startEditing}>Edit details</Button>
            </div>
            <dl className="grid gap-x-8 gap-y-5 pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink/45">First name</dt>
                <dd className="mt-1.5 text-sm text-ink">{splitName(profile.name).firstName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink/45">Last name</dt>
                <dd className="mt-1.5 text-sm text-ink">{splitName(profile.name).lastName || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink/45">Email address</dt>
                <dd className="mt-1.5 break-all text-sm text-ink">{profile.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink/45">Phone number</dt>
                <dd className="mt-1.5 text-sm text-ink">{profile.phone || "Not added"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink/45">Member since</dt>
                <dd className="mt-1.5 text-sm text-ink">
                  {new Date(profile.createdAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>
    </div>
  );
}
