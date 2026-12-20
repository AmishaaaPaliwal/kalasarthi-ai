"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Mic, Sparkles, Square, Upload, X } from "lucide-react";
import { VoiceButton } from "@/components/VoiceButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSpeechRecognition, type VoiceLang } from "@/hooks/use-speech-recognition";
import { CATEGORIES, type GeneratedCopy } from "@/lib/types";

type Step = "image-upload" | "audio-recording" | "product-details";

const STEPS: { id: Step; title: string; shortTitle: string; icon: string }[] = [
  { id: "image-upload", title: "Upload Image", shortTitle: "Image", icon: "📸" },
  { id: "audio-recording", title: "Record Story", shortTitle: "Story", icon: "🎙️" },
  { id: "product-details", title: "Product Details", shortTitle: "Details", icon: "📝" },
];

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
  story: string;
  name: string;
  category: string;
  price: string;
  description: string;
  descriptionHi: string;
  tags: string;
};

const emptyForm: Form = {
  artisanName: "",
  craft: "",
  region: "",
  story: "",
  name: "",
  category: "",
  price: "",
  description: "",
  descriptionHi: "",
  tags: "",
};

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm";

export function SmartProductCreator() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("image-upload");
  const [image, setImage] = useState("");
  const [processingImage, setProcessingImage] = useState(false);
  const [form, setForm] = useState<Form>(emptyForm);
  const [lang, setLang] = useState<VoiceLang>("hi-IN");
  const [inputMode, setInputMode] = useState<"voice" | "text">("voice");
  const [generating, setGenerating] = useState(false);
  const [aiFilled, setAiFilled] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof Form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const append = (key: keyof Form) => (text: string) =>
    setForm((f) => ({ ...f, [key]: f[key] ? `${f[key]} ${text}` : text }));

  const story = useSpeechRecognition({ lang, continuous: true, onFinal: append("story") });

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const completed = (id: Step) => {
    if (id === "image-upload") return Boolean(image);
    if (id === "audio-recording") return Boolean(form.story.trim());
    return false;
  };
  const canProceed =
    step === "image-upload"
      ? Boolean(image)
      : step === "audio-recording"
        ? Boolean(form.story.trim() || form.craft.trim())
        : Boolean(form.name.trim() && form.description.trim() && Number(form.price) > 0 && form.artisanName.trim());

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    setProcessingImage(true);
    try {
      setImage(await compressImage(file));
    } catch {
      setError("Couldn't read that photo. Please try a JPEG or PNG.");
    } finally {
      setProcessingImage(false);
    }
  }

  function goTo(next: Step) {
    story.stop();
    setError("");
    setStep(next);
  }

  async function generateDetails() {
    setError("");
    setGenerating(true);
    try {
      const res = await fetch("/api/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: image,
          notes: form.story,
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
        category: copy.category || f.category,
        description: copy.description,
        descriptionHi: copy.descriptionHi,
        story: copy.story || f.story,
        tags: copy.tags.join(", "),
      }));
      setAiFilled(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setGenerating(false);
    }
  }

  async function createProduct() {
    setError("");
    setCreating(true);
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
      if (!res.ok) throw new Error(data.error ?? "Could not create the product.");
      router.push(`/marketplace/products/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the product.");
      setCreating(false);
    }
  }

  const aiBadge = (value: string) =>
    aiFilled && value ? (
      <Badge variant="outline" className="self-start bg-green-50 text-xs text-green-700 sm:self-auto">
        ✨ AI Generated
      </Badge>
    ) : null;

  const languageToggle = (
    <div className="flex w-full max-w-xs gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Voice language">
      {(
        [
          ["hi-IN", "हिंदी"],
          ["en-IN", "English"],
        ] as const
      ).map(([value, text]) => (
        <Button
          key={value}
          type="button"
          size="sm"
          variant={lang === value ? "default" : "ghost"}
          onClick={() => {
            story.stop();
            setLang(value);
          }}
          aria-pressed={lang === value}
          className="flex-1 text-xs sm:text-sm"
        >
          {text}
        </Button>
      ))}
    </div>
  );

  const stepIndicator = (
    <div className="mb-4 flex items-center justify-center sm:mb-6 lg:mb-8">
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 sm:space-x-4">
        {STEPS.map((s, index) => {
          const isCompleted = completed(s.id) && s.id !== step;
          const isCurrent = step === s.id;
          return (
            <div key={s.id} className="flex shrink-0 items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-300 sm:h-10 sm:w-10 lg:h-12 lg:w-12 ${
                    isCompleted
                      ? "border-green-500 bg-green-500 text-white"
                      : isCurrent
                        ? "border-primary bg-primary text-white"
                        : "border-muted-foreground bg-muted text-muted-foreground"
                  }`}
                >
                  <span className="text-xs sm:text-sm lg:text-base">{isCompleted ? "✓" : s.icon}</span>
                </div>
                <div className="mt-1 text-center sm:mt-2">
                  <div
                    className={`text-xs font-medium sm:text-sm ${
                      isCurrent ? "text-primary" : isCompleted ? "text-green-600" : "text-muted-foreground"
                    }`}
                  >
                    <span className="sm:hidden">{s.shortTitle}</span>
                    <span className="hidden sm:inline">{s.title}</span>
                  </div>
                </div>
              </div>
              {index < STEPS.length - 1 && (
                <div className={`mx-2 h-0.5 w-6 shrink-0 sm:mx-4 sm:w-8 lg:w-12 ${isCompleted ? "bg-green-500" : "bg-muted"}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const imagePreview = (minH: string) => (
    <div
      className={`relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-muted/50 ${minH}`}
    >
      {processingImage ? (
        <div className="p-4 text-center text-muted-foreground">
          <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent sm:h-8 sm:w-8" />
          <p className="text-xs sm:text-sm">Processing image...</p>
        </div>
      ) : image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="Product preview" className="h-full w-full rounded-lg object-contain" />
      ) : (
        <div className="p-4 text-center text-muted-foreground">
          <Upload className="mx-auto mb-2 size-8 sm:size-12" />
          <p className="text-xs sm:text-sm">Upload or capture product image</p>
        </div>
      )}
    </div>
  );

  const renderImageUpload = () => (
    <div className="space-y-4 sm:space-y-6">
      <div className="text-center">
        <h2 className="mb-2 text-xl font-bold sm:text-2xl">Step 1: Upload Product Image</h2>
        <p className="px-4 text-sm text-muted-foreground sm:text-base">Upload or capture a photo of your handmade product</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        {imagePreview("min-h-[200px] sm:min-h-[300px]")}
        <div className="flex flex-col justify-center gap-3">
          <Button asChild variant="outline" size="lg" className="w-full">
            <label className="cursor-pointer">
              <Upload className="mr-2" />
              Upload from device
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
          </Button>
          <Button asChild size="lg" className="w-full">
            <label className="cursor-pointer">
              <Camera className="mr-2" />
              Take a photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => onPhoto(e.target.files?.[0])}
              />
            </label>
          </Button>
          {image && (
            <Button type="button" variant="ghost" onClick={() => setImage("")} className="text-muted-foreground">
              <X className="mr-2" />
              Remove photo
            </Button>
          )}
          <p className="text-center text-xs text-muted-foreground">
            Tip: use daylight and a plain background so buyers can see the details.
          </p>
        </div>
      </div>
    </div>
  );

  const renderStory = () => (
    <div className="space-y-4 sm:space-y-6">
      <div className="text-center">
        <h2 className="mb-2 text-xl font-bold sm:text-2xl">Step 2: Share Your Story</h2>
        <p className="px-4 text-sm text-muted-foreground sm:text-base">
          Tell us about your product&apos;s craftsmanship and inspiration
        </p>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="flex w-full max-w-xs gap-1 rounded-lg bg-muted p-1">
          <Button
            type="button"
            onClick={() => setInputMode("voice")}
            variant={inputMode === "voice" ? "default" : "ghost"}
            size="sm"
            className="flex flex-1 items-center justify-center gap-1 text-xs sm:gap-2 sm:text-sm"
          >
            <Mic className="size-3 sm:size-4" />
            <span>Voice</span>
          </Button>
          <Button
            type="button"
            onClick={() => {
              story.stop();
              setInputMode("text");
            }}
            variant={inputMode === "text" ? "default" : "ghost"}
            size="sm"
            className="flex flex-1 items-center justify-center gap-1 text-xs sm:gap-2 sm:text-sm"
          >
            <span className="text-sm sm:text-base">📝</span>
            <span>Text</span>
          </Button>
        </div>
        {languageToggle}
      </div>

      {inputMode === "voice" && (
        <div className="space-y-4 text-center">
          {story.supported ? (
            <>
              <button
                type="button"
                onClick={story.listening ? story.stop : story.start}
                aria-pressed={story.listening}
                aria-label={story.listening ? "Stop recording" : "Start recording your story"}
                className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full text-white shadow-xl transition-all duration-300 hover:scale-105 ${
                  story.listening ? "animate-pulse bg-red-500" : "bg-primary"
                }`}
              >
                {story.listening ? <Square className="size-10" /> : <Mic className="size-10" />}
              </button>
              {story.listening ? (
                <div className="flex items-center justify-center gap-2 text-sm text-green-600">
                  <div className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                  <span>Recording your story... tap to stop</span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Tap the mic and speak in {lang === "hi-IN" ? "Hindi" : "English"}</p>
              )}
              {story.interim && <p className="italic text-muted-foreground">{story.interim}</p>}
            </>
          ) : (
            <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
              Voice input isn&apos;t supported in this browser. Try Chrome, Edge or Safari, or switch to Text.
            </p>
          )}
          {story.error && <p className="text-sm text-red-600">{story.error}</p>}
        </div>
      )}

      <div className="mx-auto max-w-3xl space-y-4">
        <div className="space-y-2">
          <Label htmlFor="story">Your story {inputMode === "voice" && "(you can edit what we heard)"}</Label>
          <Textarea
            id="story"
            rows={5}
            value={form.story}
            onChange={(e) => set("story", e.target.value)}
            placeholder="Materials, how long it takes, who taught you, what makes it special…"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(
            [
              ["artisanName", "Your name", "e.g. Meera Prajapat"],
              ["craft", "Craft", "e.g. Blue pottery"],
              ["region", "Where it's made", "e.g. Jaipur, Rajasthan"],
            ] as const
          ).map(([key, label, placeholder]) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>{label}</Label>
              <div className="flex gap-2">
                <Input id={key} value={form[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
                <VoiceButton lang={lang} label={label} onText={(t) => set(key, t)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderDetails = () => (
    <div className="space-y-4 sm:space-y-6">
      <div className="text-center">
        <h2 className="mb-2 text-xl font-bold sm:text-2xl">Step 3: Product Details</h2>
        <p className="px-4 text-sm text-muted-foreground sm:text-base">
          AI will automatically fill product details based on your image and story
        </p>
      </div>

      <div className="text-center">
        <Button
          type="button"
          onClick={generateDetails}
          disabled={generating || !image}
          className="bg-purple-600 text-white hover:bg-purple-700"
          size="lg"
        >
          {generating ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              AI is analyzing your product...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 size-4" />
              Generate Product Details with AI
            </>
          )}
        </Button>
        {!image && <p className="mt-2 text-xs text-muted-foreground">Upload an image to enable AI generation</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="order-2 space-y-4 lg:order-1">
          <Label className="text-base font-semibold sm:text-lg">Product Image</Label>
          {imagePreview("min-h-[200px] sm:min-h-[250px]")}
          {form.story && (
            <div className="space-y-1 rounded-lg border border-orange-100 bg-orange-50 p-3">
              <Label htmlFor="final-story" className="text-sm">🎙️ Artisan&apos;s story</Label>
              <Textarea id="final-story" rows={4} value={form.story} onChange={(e) => set("story", e.target.value)} className="bg-white" />
            </div>
          )}
        </div>

        <div className="order-1 space-y-4 lg:order-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label htmlFor="product-name" className="text-sm sm:text-base">
                  Product Name <span className="text-red-500">*</span>
                </Label>
                {aiBadge(form.name)}
              </div>
              <Input
                id="product-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g., Handwoven Silk Saree"
                className={form.name ? (aiFilled ? "border-green-300 bg-green-50" : "") : "border-red-300"}
              />
              {!form.name && <p className="text-xs text-red-600">Product name is required</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-price" className="text-sm sm:text-base">
                Price (<span className="font-price">₹</span>) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="product-price"
                type="number"
                min={1}
                inputMode="numeric"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                placeholder="0"
                className={Number(form.price) > 0 ? "" : "border-red-300"}
              />
              {!(Number(form.price) > 0) && <p className="text-xs text-red-600">Price must be greater than 0</p>}
            </div>

            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label htmlFor="product-category" className="text-sm sm:text-base">Category</Label>
                {aiBadge(form.category)}
              </div>
              <select
                id="product-category"
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                className={selectClass}
              >
                <option value="">Select a category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label htmlFor="product-description" className="text-sm sm:text-base">
                  Description <span className="text-red-500">*</span>
                </Label>
                {aiBadge(form.description)}
              </div>
              <Textarea
                id="product-description"
                rows={4}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Describe your product..."
                className={form.description && aiFilled ? "border-green-300 bg-green-50" : ""}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label htmlFor="product-description-hi" className="text-sm sm:text-base">विवरण (Hindi description)</Label>
                {aiBadge(form.descriptionHi)}
              </div>
              <Textarea
                id="product-description-hi"
                lang="hi"
                rows={3}
                value={form.descriptionHi}
                onChange={(e) => set("descriptionHi", e.target.value)}
                className={form.descriptionHi && aiFilled ? "border-green-300 bg-green-50" : ""}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label htmlFor="product-tags" className="text-sm sm:text-base">Tags (comma separated)</Label>
                {aiBadge(form.tags)}
              </div>
              <Input id="product-tags" value={form.tags} onChange={(e) => set("tags", e.target.value)} placeholder="e.g., handmade, gift, home decor" />
            </div>

            {!form.artisanName && (
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="artisan-name-final" className="text-sm sm:text-base">
                  Your name <span className="text-red-500">*</span>
                </Label>
                <Input id="artisan-name-final" value={form.artisanName} onChange={(e) => set("artisanName", e.target.value)} className="border-red-300" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Card className="mx-auto h-full max-w-7xl">
      <CardHeader className="px-4 sm:px-6 lg:px-8">
        <CardTitle className="flex items-center gap-2 font-headline text-lg sm:text-xl lg:text-2xl">
          <Sparkles className="size-5 shrink-0 text-primary sm:size-6" />
          <span className="truncate">Smart Product Creator</span>
        </CardTitle>
        <CardDescription className="mt-1 text-sm text-muted-foreground sm:text-base">
          Create compelling product listings from a photo and your own voice, in English and Hindi
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-4 sm:space-y-6 sm:px-6 lg:px-8">
        {stepIndicator}

        <div className="min-h-[400px] sm:min-h-[500px]">
          {step === "image-upload" && renderImageUpload()}
          {step === "audio-recording" && renderStory()}
          {step === "product-details" && renderDetails()}
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="flex flex-col items-center justify-between gap-4 border-t pt-4 sm:flex-row sm:pt-6">
          <Button
            type="button"
            onClick={() => goTo(STEPS[stepIndex - 1].id)}
            disabled={stepIndex === 0}
            variant="outline"
            className="w-full sm:w-auto"
          >
            <span className="hidden sm:inline">← Previous</span>
            <span className="sm:hidden">← Back</span>
          </Button>

          <div className="order-first text-center text-sm text-muted-foreground sm:order-none">
            Step {stepIndex + 1} of {STEPS.length}
          </div>

          {step === "product-details" ? (
            <Button
              type="button"
              onClick={createProduct}
              disabled={!canProceed || creating}
              className="w-full bg-green-600 hover:bg-green-700 sm:w-auto"
            >
              {creating ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Creating Product...
                </>
              ) : (
                "🎉 Create Product"
              )}
            </Button>
          ) : (
            <Button type="button" onClick={() => goTo(STEPS[stepIndex + 1].id)} disabled={!canProceed} className="w-full sm:w-auto">
              Next →
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
