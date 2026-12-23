export type UpdateFindingBody = {
  resolution?: string | null;
  action?: string;
};

export type UpdateReviewBody = {
  status?: string;
  comments?: string | null;
};

type NormalizedFindingUpdate = {
  action: string | undefined;
  resolution: string | null | undefined;
};

type NormalizedReviewUpdate = {
  status: string | undefined;
  comments: string | null | undefined;
};

function hasOwnProperty<T extends object>(object: T, key: keyof T): boolean {
  return Object.prototype.hasOwnProperty.call(object, key);
}

export function normalizeFindingUpdateBody(body: UpdateFindingBody | null | undefined): NormalizedFindingUpdate {
  const action = typeof body?.action === 'string' ? body.action.toUpperCase() : undefined;
  const hasResolution = Boolean(body && hasOwnProperty(body, 'resolution'));

  return {
    action,
    resolution: hasResolution
      ? typeof body?.resolution === 'string'
        ? body.resolution
        : body?.resolution ?? null
      : undefined,
  };
}

export function normalizeReviewUpdateBody(body: UpdateReviewBody | null | undefined): NormalizedReviewUpdate {
  const hasComments = Boolean(body && hasOwnProperty(body, 'comments'));

  return {
    status: body?.status ? String(body.status).toUpperCase() : undefined,
    comments: hasComments ? body?.comments ?? null : undefined,
  };
}
