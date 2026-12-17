export interface OmniSocialClientOptions {
  baseUrl?: string;
  apiKey?: string;
  workspaceId?: number | null;
  agentPrivateKeyPem?: string | null;
  agentId?: string | null;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class OmniSocialError extends Error {
  status: number;
  code: string;
  body: unknown;
}

export interface WebhookVerifyResult {
  valid: boolean;
  reason?: string;
  timestamp?: number;
}

export function verifyWebhookSignature(
  secret: string,
  signatureHeader: string,
  rawBody: string | Record<string, unknown>,
  maxSkewSeconds?: number,
  nowSec?: number
): WebhookVerifyResult;

export class OmniSocialClient {
  constructor(options?: OmniSocialClientOptions);
  request<T = Record<string, unknown>>(
    method: string,
    path: string,
    options?: { query?: Record<string, unknown> | null; body?: unknown }
  ): Promise<T>;
  getOpenApiSpec(): Promise<Record<string, unknown>>;
  listChannels(): Promise<Record<string, unknown>>;
  getChannelSchema(platform: string): Promise<Record<string, unknown>>;
  listConnections(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listPosts(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  getPost(id: number | string): Promise<Record<string, unknown>>;
  createPost(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  updatePost(id: number | string, payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  deletePost(id: number | string): Promise<Record<string, unknown>>;
  schedulePost(id: number | string, payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  reschedulePost(id: number | string, payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  submitPostForReview(id: number | string): Promise<Record<string, unknown>>;
  approvePost(id: number | string): Promise<Record<string, unknown>>;
  findNextSlot(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  listCustomers(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listChannelSets(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listSignatures(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listTags(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listRssFeeds(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  createRssFeed(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  pollRssFeed(id: string): Promise<Record<string, unknown>>;
  listWebhooks(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  createWebhook(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  testWebhook(id: string): Promise<Record<string, unknown>>;
  listShortLinks(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  createShortLink(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  getShortLinkStats(id: string): Promise<Record<string, unknown>>;
  getAnalyticsSummary(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  getPostingStreak(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listTrustIdentities(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listDelegations(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listEvidence(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  verifyEvidenceChain(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  exportEvidenceBundle(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  listTraces(query?: Record<string, unknown>): Promise<Record<string, unknown>>;
  callMcpTool(name: string, args?: Record<string, unknown>): Promise<Record<string, unknown>>;
}
