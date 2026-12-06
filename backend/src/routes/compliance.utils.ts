type ReviewUpdateBody = {
  comments?: string | null;
};

export function normalizeReviewCommentsField(
  body: ReviewUpdateBody | null | undefined,
): string | null | undefined {
  if (!body || typeof body !== 'object') {
    return undefined;
  }

  if (!Object.prototype.hasOwnProperty.call(body, 'comments')) {
    return undefined;
  }

  return body.comments ?? null;
}
