type ReviewCommentPayload = {
  comments?: string | null;
};

export function extractReviewCommentUpdate(
  body: ReviewCommentPayload | null | undefined,
): string | null | undefined {
  if (!body || !Object.prototype.hasOwnProperty.call(body, 'comments')) {
    return undefined;
  }

  return body.comments ?? null;
}
