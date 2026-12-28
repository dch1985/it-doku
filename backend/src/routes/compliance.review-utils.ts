export type UpdateReviewBody = {
  status?: string;
  comments?: string | null;
};

export function buildReviewUpdatePayload(body: UpdateReviewBody | undefined): UpdateReviewBody {
  const payload: UpdateReviewBody = {};
  const status = body?.status ? String(body.status).toUpperCase() : undefined;

  if (status) {
    payload.status = status;
  }

  if (body && Object.prototype.hasOwnProperty.call(body, 'comments')) {
    payload.comments = body.comments ?? null;
  }

  return payload;
}
