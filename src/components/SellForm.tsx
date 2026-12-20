"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { GeneratedCopy } from "@/lib/types";
import { VoiceButton, type VoiceLang } from "./VoiceButton";

/** Shrinks a photo to a JPEG data URL small enough to store with the listing. */
async function compressImage(file: File, maxSide = 1024, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

type Form = {
  artisanName: string;
  craft: string;
  region: string;
  price: string;
  notes: string;
  name: string;
  description: string;
  story: string;
  descriptionHi: string;
  tags: string;
};

const empty: Form = {
  artisanName: "",
  craft: "",
  region: "",
  price: "",
  notes: "",
  name: "",
  description: "",
  story: "",
  descriptionHi: "",
  tags: "",
};

const inputClass =
  "w-full rounded-xl border border-sand bg-white px-3 py-2 outline-none focus:border-clay focus:ring-2 focus:ring-clay/20";

export function SellForm() {
  const router = useRouter();
  const [form, setForm] = useState<Form>(empty);
  const [image, setImage] = useState("");
  const [lang, setLang] = useState<VoiceLang>("hi-IN");
  const [writing, setWriting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof Form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const append = (key: keyof Form) => (text: string) =>
    setForm((f) => ({ ...f, [key]: f[key] ? `${f[key]} ${text}` : text }));

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    try {
      setImage(await compressImage(file));
    } catch {
      setError("Couldn't read that photo. Please try a JPEG or PNG.");
    }
  }

  async function writeWithAI() {
    setError("");
    setWriting(true);
    try {
      const res = await fetch("/api/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: image,
          notes: form.notes,
          craft: form.craft,
          region: form.region,
          artisanName: form.artisanName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      const copy = data as GeneratedCopy;
      setForm((f) => ({
        ...f,
        name: copy.name || f.name,
        description: copy.description,
        story: copy.story,
        descriptionHi: copy.descriptionHi,
        tags: copy.tags.join(", "),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setWriting(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
          imageUrl: image,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save the listing.");
      router.push(`/products/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the listing.");
      setSaving(false);
    }
  }

  const field = (key: keyof Form, label: string, opts: { voice?: boolean; type?: string; placeholder?: string } = {}) => (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{label}</span>
      <span className="flex gap-2">
        <input
          type={opts.type ?? "text"}
          value={form[key]}
          placeholder={opts.placeholder}
          onChange={(e) => set(key, e.target.value)}
          className={inputClass}
          {...(opts.type === "number" ? { min: 1, inputMode: "numeric" as const } : {})}
        />
        {opts.voice && <VoiceButton lang={lang} label={label} onText={append(key)} />}
      </span>
    </label>
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-2">
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl">1. Your product</h2>
          <div className="flex rounded-full border border-sand bg-white p-1 text-sm" role="group" aria-label="Voice language">
            {(
              [
                ["hi-IN", "हिंदी"],
                ["en-IN", "English"],
              ] as const
            ).map(([value, text]) => (
              <button
                key={value}
                type="button"
                onClick={() => setLang(value)}
                aria-pressed={lang === value}
                className={`rounded-full px-3 py-1 ${lang === value ? "bg-clay text-white" : ""}`}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <label className="flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-sand bg-white hover:border-clay">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="Your product" className="h-full w-full object-cover" />
          ) : (
            <span className="text-center text-ink/60">
              <span className="block text-3xl">📷</span>
              Tap to add a photo
            </span>
          )}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => onPhoto(e.target.files?.[0])}
          />
        </label>

        {field("artisanName", "Your name", { voice: true })}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("craft", "Craft", { voice: true, placeholder: "e.g. Blue pottery" })}
          {field("region", "Where it's made", { voice: true, placeholder: "e.g. Jaipur, Rajasthan" })}
        </div>
        {field("price", "Price (₹)", { type: "number" })}

        <label className="block space-y-1">
          <span className="text-sm font-medium">Tell us about it</span>
          <span className="flex gap-2">
            <textarea
              rows={4}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Materials, how long it takes, what makes it special… Speak in Hindi or English."
              className={inputClass}
            />
            <VoiceButton lang={lang} label="notes" onText={append("notes")} />
          </span>
        </label>

        <button
          type="button"
          onClick={writeWithAI}
          disabled={!image || writing}
          className="w-full rounded-full border-2 border-clay px-5 py-3 font-medium text-clay hover:bg-clay hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {writing ? "Writing your listing…" : "✨ Write my listing with AI"}
        </button>
        {!image && <p className="text-center text-sm text-ink/50">Add a photo to use the AI writer.</p>}
      </section>

      <section className="space-y-5">
        <h2 className="font-serif text-xl">2. Your listing</h2>
        {field("name", "Product title")}
        <label className="block space-y-1">
          <span className="text-sm font-medium">Description</span>
          <textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} className={inputClass} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">विवरण (Hindi description)</span>
          <textarea lang="hi" rows={3} value={form.descriptionHi} onChange={(e) => set("descriptionHi", e.target.value)} className={inputClass} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">The maker&apos;s story</span>
          <textarea rows={3} value={form.story} onChange={(e) => set("story", e.target.value)} className={inputClass} />
        </label>
        {field("tags", "Tags (comma separated)")}

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-clay px-5 py-3 font-medium text-white hover:bg-clay-dark disabled:opacity-50"
        >
          {saving ? "Publishing…" : "Publish listing"}
        </button>
      </section>
    </form>
  );
}
