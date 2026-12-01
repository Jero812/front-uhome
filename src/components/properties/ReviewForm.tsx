"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { StarIcon } from "@/components/ui/icons";
import { ApiError } from "@/services/api";
import {
  createPropertyReview,
  type PropertyReview,
} from "@/services/properties";
import { notify } from "@/stores/useNotificationStore";
import { useSessionStore, type RoleName } from "@/stores/useSessionStore";
import { cx } from "@/utils/classNames";

import styles from "./ReviewForm.module.css";

/** Roles autorizados por el backend en POST /reviews. */
const REVIEW_ROLES: readonly RoleName[] = ["student", "admin"];

export interface ReviewFormProps {
  propertyId: number;
  hasUserReviewed: boolean;
  onCreated: (review: PropertyReview) => void;
}

function getReviewErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 409 || error.status === 400) {
      return error.message;
    }

    if (error.status === 403) {
      return "No tienes permiso para publicar reseñas.";
    }

    if (error.status === 404) {
      return "La propiedad no fue encontrada.";
    }
  }

  return "No pudimos publicar tu reseña. Inténtalo de nuevo.";
}

export function ReviewForm({
  propertyId,
  hasUserReviewed,
  onCreated,
}: ReviewFormProps) {
  const role = useSessionStore((state) => state.role);
  const canReview = role !== null && REVIEW_ROLES.includes(role);

  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [ratingError, setRatingError] = useState("");
  const [commentError, setCommentError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!canReview) {
    return (
      <section className={styles.card} aria-labelledby="review-form-title">
        <h3 id="review-form-title" className={styles.title}>
          Escribe una reseña
        </h3>
        <p className={styles.infoText}>
          Solo los estudiantes pueden publicar reseñas sobre las viviendas.
        </p>
      </section>
    );
  }

  if (hasUserReviewed) {
    return (
      <section className={styles.card} aria-labelledby="review-form-title">
        <h3 id="review-form-title" className={styles.title}>
          Tu reseña
        </h3>
        <p className={styles.infoText}>
          Ya publicaste una reseña para esta propiedad.
        </p>
      </section>
    );
  }

  const activeStars = hoveredRating || rating;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setRatingError("");
    setCommentError("");
    setSubmitError("");

    const trimmedComment = comment.trim();
    let hasErrors = false;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setRatingError("Selecciona una calificación entre 1 y 5 estrellas.");
      hasErrors = true;
    }

    if (!trimmedComment) {
      setCommentError("Escribe un comentario sobre tu experiencia.");
      hasErrors = true;
    }

    if (hasErrors) {
      return;
    }

    setSubmitting(true);

    try {
      const created = await createPropertyReview({
        propertyId,
        rating,
        comment: trimmedComment,
      });

      setRating(0);
      setHoveredRating(0);
      setComment("");
      onCreated(created);
      notify.success("Tu reseña fue publicada.");
    } catch (error) {
      const message = getReviewErrorMessage(error);
      setSubmitError(message);

      if (error instanceof ApiError && error.status === 409) {
        notify.error(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="review-form-title">
      <h3 id="review-form-title" className={styles.title}>
        Escribe una reseña
      </h3>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <span id="review-rating-label" className={styles.label}>
            Tu calificación
          </span>

          <div
            className={styles.stars}
            role="group"
            aria-labelledby="review-rating-label"
            onMouseLeave={() => setHoveredRating(0)}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={cx(
                  styles.starButton,
                  star <= activeStars && styles.starActive,
                )}
                onClick={() => {
                  setRating(star);
                  setRatingError("");
                  setSubmitError("");
                }}
                onMouseEnter={() => setHoveredRating(star)}
                disabled={submitting}
                aria-pressed={rating === star}
                aria-label={`${star} de 5 estrellas`}
              >
                <StarIcon size={36} />
              </button>
            ))}

            {rating > 0 ? (
              <span className={styles.ratingValue}>{rating} de 5</span>
            ) : null}
          </div>

          {ratingError ? (
            <p className={styles.fieldError} role="alert">
              {ratingError}
            </p>
          ) : null}
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="review-comment" className={styles.label}>
              Comentario
            </label>
            <textarea
              id="review-comment"
              name="comment"
              className={cx(
                styles.textarea,
                commentError && styles.textareaError,
              )}
              placeholder="Cuenta cómo fue tu experiencia en esta vivienda"
              value={comment}
              onChange={(event) => {
                setComment(event.target.value);
                setCommentError("");
                setSubmitError("");
              }}
              disabled={submitting}
              aria-invalid={Boolean(commentError)}
              aria-describedby={commentError ? "review-comment-error" : undefined}
            />
            {commentError ? (
              <p
                id="review-comment-error"
                className={styles.fieldError}
                role="alert"
              >
                {commentError}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={submitting}
            className={styles.submit}
          >
            {submitting ? "Publicando..." : "Publicar reseña"}
          </Button>
        </div>

        {submitError ? (
          <p className={styles.submitError} role="alert">
            {submitError}
          </p>
        ) : null}
      </form>
    </section>
  );
}
