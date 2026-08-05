"use client";

// ============================================================================
// ReviewForm — star rating + validated review submission
// Used inside the product detail page's "Reviews" tab.
// ============================================================================

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Star } from "lucide-react";
import { reviewSchema, type ReviewInput } from "@/lib/validations";
import { cn } from "@/lib/utils";

interface ReviewFormProps {
  productId: string;
  onSubmitted?: () => void;
}

export default function ReviewForm({ productId, onSubmitted }: ReviewFormProps) {
  const router = useRouter();
  const [hoverRating, setHoverRating] = useState(0);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
    "idle",
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ReviewInput>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { productId, authorName: "", rating: 0, title: "", body: "" },
  });

  const rating = watch("rating");

  async function onSubmit(data: ReviewInput) {
    setStatus("submitting");
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to submit review");
      setStatus("success");
      reset({ productId, authorName: "", rating: 0, title: "", body: "" });
      router.refresh(); // re-fetch the server-rendered review list
      onSubmitted?.();
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-stone-700">Your name</label>
        <input
          {...register("authorName")}
          placeholder="How you'd like it shown"
          className="w-full rounded-sm border border-stone-900/15 px-3 py-2 text-sm focus:border-[#1F3D2E] focus:outline-none focus:ring-1 focus:ring-[#1F3D2E]"
        />
        {errors.authorName && (
          <p className="mt-1 text-xs text-red-600">{errors.authorName.message}</p>
        )}
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium text-stone-700">
          Your rating
        </span>
        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={field.value === star}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => field.onChange(star)}
                >
                  <Star
                    className={cn(
                      "h-6 w-6 transition-colors",
                      (hoverRating || rating) >= star
                        ? "fill-[#C7622A] text-[#C7622A]"
                        : "text-stone-300",
                    )}
                  />
                </button>
              ))}
            </div>
          )}
        />
        {errors.rating && (
          <p className="mt-1 text-xs text-red-600">{errors.rating.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-stone-700">Title</label>
        <input
          {...register("title")}
          placeholder="Sum it up in a few words"
          className="w-full rounded-sm border border-stone-900/15 px-3 py-2 text-sm focus:border-[#1F3D2E] focus:outline-none focus:ring-1 focus:ring-[#1F3D2E]"
        />
        {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-stone-700">Review</label>
        <textarea
          {...register("body")}
          rows={4}
          placeholder="What did you use it for? Would you buy it again?"
          className="w-full rounded-sm border border-stone-900/15 px-3 py-2 text-sm focus:border-[#1F3D2E] focus:outline-none focus:ring-1 focus:ring-[#1F3D2E]"
        />
        {errors.body && <p className="mt-1 text-xs text-red-600">{errors.body.message}</p>}
      </div>

      {status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          Couldn&apos;t submit your review. Please try again.
        </p>
      )}
      {status === "success" && (
        <p className="text-sm font-medium text-[#1F3D2E]">Thanks — your review is posted.</p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex items-center gap-2 rounded-sm bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F3D2E] disabled:opacity-60"
      >
        {status === "submitting" && <Loader2 className="h-4 w-4 animate-spin" />}
        Submit review
      </button>
    </form>
  );
}
