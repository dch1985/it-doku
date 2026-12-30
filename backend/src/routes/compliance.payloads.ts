export type UpdateReviewBody = {
  status?: string;
  comments?: string | null;
};

export interface NormalizedReviewUpdatePayload {
  status?: string;
  comments?: string | null;
}

export function normalizeReviewUpdateBody(
  body: UpdateReviewBody | undefined
): NormalizedReviewUpdatePayload {
  const status = body?.status ? String(body.status).toUpperCase() : undefined;
  const hasCommentsField =
    body !== undefined &&
    body !== null &&
    Object.prototype.hasOwnProperty.call(body, 'comments');

  return {
    status,
    comments: hasCommentsField ? body.comments ?? null : undefined,
  };
}
