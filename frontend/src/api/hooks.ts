/**
 * TanStack Query hooks over the typed client, one per backend operation (55 in all, see
 * `src/api/openapi.json`). Queries cache by key; every command invalidates what it changes, so
 * screens refresh without a manual reload.
 */
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { api, ApiError, unwrap, uploadPhoto } from './client';
import type { components, paths } from './schema';

type S = components['schemas'];
export type RequestDetail = S['RequestOut'];
export type MyRequest = S['MyRequestOut'];
export type LenderRequest = S['LenderRequestOut'];
export type BrowseItem = S['BrowseItemOut'];
export type ItemDetail = S['ItemOut'];
export type CommandResult = S['CommandOut'];
export type Assessment = S['AssessmentOut'];
export type Report = S['ReportOut'];
export type EventRow = S['EventOut'];
export type DisputeTrail = S['DisputeTrailOut'];
export type QueueCase = S['CaseQueueOut'];
export type ModeratorCase = S['ModeratorCaseOut'];
export type DecisionIn = S['DecisionIn'];
export type DisputeReason = S['DisputeIn']['reason'];
export type Factor = S['FactorOut'];
export type LenderEvidence = S['LenderEvidenceOut'];
export type SearchResult = S['SearchResultOut'];
export type SearchOut = S['SearchOut'];
export type Community = S['CommunityListOut'];
export type JoinIn = S['JoinIn'];
export type JoinOut = S['JoinOut'];
export type MembershipQueue = S['MembershipQueueOut'];
export type Category = S['CategoryOut'];
export type MyListing = S['MyListingOut'];
export type ListingCreateIn = S['ListingCreateIn'];
export type ListingUpdateIn = S['ListingUpdateIn'];
export type NotificationRow = S['NotificationOut'];
export type AuditEntry = S['AuditEntryOut'];
export type AuditPage = S['AuditPageOut'];
export type JobReport = S['JobReportOut'];
export type MyEvidence = S['MyEvidenceOut'];

const A = '/api/v1' as const;
const txn = (id: string) => ({ params: { path: { txn_id: id } } });

/* ---------------- Accounts ---------------- */
export const useLogin = () =>
  useMutation({ mutationFn: async (body: S['LoginIn']) => unwrap(await api.POST(`${A}/auth/login`, { body })) });
export const useRegister = () =>
  useMutation({ mutationFn: async (body: S['RegisterIn']) => unwrap(await api.POST(`${A}/auth/register`, { body })) });

/* ---------------- Items, listings, categories ---------------- */
export const useItems = () => useQuery({ queryKey: ['items'], queryFn: async () => unwrap(await api.GET(`${A}/items`)) });
export const useItem = (id: string) =>
  useQuery({
    queryKey: ['item', id],
    enabled: !!id,
    queryFn: async () => unwrap(await api.GET(`${A}/items/{item_id}`, { params: { path: { item_id: id } } })),
  });
export const useCategories = () =>
  useQuery({ queryKey: ['categories'], staleTime: 10 * 60_000, queryFn: async () => unwrap(await api.GET(`${A}/categories`)) });
export const useMyListings = () =>
  useQuery({ queryKey: ['my-items'], queryFn: async () => unwrap(await api.GET(`${A}/me/items`)) });
export function useCreateListing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: ListingCreateIn) => unwrap(await api.POST(`${A}/items`, { body })),
    onSuccess: () => invalidate(qc, ['my-items'], ['items'], ['search']),
  });
}
export function useUpdateListing(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: ListingUpdateIn) =>
      unwrap(await api.PATCH(`${A}/items/{item_id}`, { params: { path: { item_id: id } }, body })),
    onSuccess: () => invalidate(qc, ['my-items'], ['items'], ['item', id], ['search']),
  });
}
export const useItemPhoto = () =>
  useMutation({ mutationFn: ({ itemId, uri }: { itemId: string; uri: string }) => uploadPhoto(`/items/${itemId}/photos`, uri) });

/* ---------------- Search ---------------- */
export type SearchParams = {
  q?: string;
  category?: number;
  community?: string;
  from?: string;
  to?: string;
  max_deposit?: number;
  condition?: string;
  sort?: 'relevance' | 'evidence' | 'newest';
  page?: number;
};
export const useSearch = (p: SearchParams) =>
  useQuery({
    queryKey: ['search', p],
    placeholderData: (prev) => prev,
    queryFn: async () => unwrap(await api.GET(`${A}/search`, { params: { query: p as never } })),
  });
export const useSearchClick = () =>
  useMutation({
    mutationFn: async ({ queryId, itemId }: { queryId: string; itemId: string }) =>
      unwrap(await api.POST(`${A}/search/{query_id}/clicks`, { params: { path: { query_id: queryId } }, body: { item_id: itemId } })),
  });

/* ---------------- Requests and the loan lifecycle ---------------- */
export const useMyRequests = () => useQuery({ queryKey: ['requests'], queryFn: async () => unwrap(await api.GET(`${A}/requests`)) });
export const useLenderRequests = () =>
  useQuery({ queryKey: ['lender-requests'], queryFn: async () => unwrap(await api.GET(`${A}/lender/requests`)) });
export const useRequest = (id: string) =>
  useQuery({ queryKey: ['request', id], enabled: !!id, queryFn: async () => unwrap(await api.GET(`${A}/requests/{txn_id}`, txn(id))) });
export const useEvents = (id: string) =>
  useQuery({ queryKey: ['events', id], enabled: !!id, queryFn: async () => unwrap(await api.GET(`${A}/transactions/{txn_id}/events`, txn(id))) });

function invalidate(qc: QueryClient, ...keys: unknown[][]) {
  for (const k of keys) qc.invalidateQueries({ queryKey: k });
}
/** After any command on a loan, refresh everything that shows it. */
export function refreshLoan(qc: QueryClient, id: string) {
  invalidate(qc, ['request', id], ['events', id], ['dispute', id], ['requests'], ['lender-requests'], ['notifications'], ['item']);
}

export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: S['RequestIn']) => unwrap(await api.POST(`${A}/requests`, { body })),
    onSuccess: () => invalidate(qc, ['requests'], ['item']),
  });
}

/** Every loan command, keyed by name. Each takes the transaction id plus its body. */
export function useLoanCommand(id: string) {
  const qc = useQueryClient();
  const run = async (fn: () => Promise<{ data?: CommandResult; error?: unknown; response: Response }>) => {
    const r = unwrap(await fn());
    refreshLoan(qc, id);
    return r;
  };
  const p = txn(id);
  return {
    accept: () => run(() => api.POST(`${A}/requests/{txn_id}/accept`, p)),
    decline: (reason?: string) => run(() => api.POST(`${A}/requests/{txn_id}/decline`, { ...p, body: { reason: reason || null } })),
    cancel: () => run(() => api.POST(`${A}/requests/{txn_id}/cancel`, p)),
    counterOffer: (body: S['CounterOfferIn']) => run(() => api.POST(`${A}/requests/{txn_id}/counter-offer`, { ...p, body })),
    counterAccept: () => run(() => api.POST(`${A}/requests/{txn_id}/counter-offer/accept`, p)),
    counterDecline: () => run(() => api.POST(`${A}/requests/{txn_id}/counter-offer/decline`, p)),
    handoverChecklist: (body: S['ChecklistIn']) => run(() => api.POST(`${A}/transactions/{txn_id}/handover/checklist`, { ...p, body })),
    handoverConfirm: (body: S['ConfirmIn']) => run(() => api.POST(`${A}/transactions/{txn_id}/handover/confirm`, { ...p, body })),
    initiateReturn: () => run(() => api.POST(`${A}/transactions/{txn_id}/return`, p)),
    returnConfirm: (body: S['ConfirmIn']) => run(() => api.POST(`${A}/transactions/{txn_id}/return/confirm`, { ...p, body })),
    extension: (body: S['ExtensionIn']) => run(() => api.POST(`${A}/transactions/{txn_id}/extension`, { ...p, body })),
    extensionApprove: () => run(() => api.POST(`${A}/transactions/{txn_id}/extension/approve`, p)),
    extensionDecline: (reason?: string) =>
      run(() => api.POST(`${A}/transactions/{txn_id}/extension/decline`, { ...p, body: { reason: reason || null } })),
    dispute: (body: S['DisputeIn']) => run(() => api.POST(`${A}/transactions/{txn_id}/dispute`, { ...p, body })),
    withdrawDispute: () => run(() => api.POST(`${A}/transactions/{txn_id}/dispute/withdraw`, p)),
  };
}

/** A generic wrapper so screens get `isPending` and `error` for any command above. */
export function useCommand<A extends unknown[], R>(fn: (...a: A) => Promise<R>) {
  return useMutation({ mutationFn: (a: A) => fn(...a) });
}

export function useReview(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: S['ReviewIn']) => unwrap(await api.POST(`${A}/transactions/{txn_id}/review`, { ...txn(id), body })),
    onSuccess: () => refreshLoan(qc, id),
  });
}
export const useLoanPhoto = (id: string) =>
  useMutation({
    mutationFn: ({ uri, purpose }: { uri: string; purpose: 'HANDOVER' | 'RETURN' | 'DISPUTE' }) =>
      uploadPhoto(`/transactions/${id}/photos`, uri, { purpose }),
  });
export const useAttachment = (attachmentId: string | null) =>
  useQuery({
    queryKey: ['attachment', attachmentId],
    enabled: !!attachmentId,
    queryFn: async () =>
      unwrap(await api.GET(`${A}/attachments/{attachment_id}`, { params: { path: { attachment_id: attachmentId! } } })),
  });

/* ---------------- Disputes, statements, appeals (party side) ---------------- */
export const useDispute = (id: string, enabled = true) =>
  useQuery({
    queryKey: ['dispute', id],
    enabled: !!id && enabled,
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 1,
    queryFn: async () => unwrap(await api.GET(`${A}/transactions/{txn_id}/dispute`, txn(id))),
  });
export function useStatement(txnId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ caseId, statement }: { caseId: string; statement: string }) =>
      unwrap(await api.POST(`${A}/cases/{case_id}/statements`, { params: { path: { case_id: caseId } }, body: { statement } })),
    onSuccess: () => refreshLoan(qc, txnId),
  });
}
export function useAppeal(txnId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ caseId, reason }: { caseId: string; reason: string }) =>
      unwrap(await api.POST(`${A}/cases/{case_id}/appeal`, { params: { path: { case_id: caseId } }, body: { reason } })),
    onSuccess: () => refreshLoan(qc, txnId),
  });
}

/* ---------------- Moderation console ---------------- */
export const useQueue = (enabled = true) =>
  useQuery({ queryKey: ['queue'], enabled, queryFn: async () => unwrap(await api.GET(`${A}/moderation/cases`)) });
export const useCase = (id: string) =>
  useQuery({
    queryKey: ['case', id],
    enabled: !!id,
    queryFn: async () => unwrap(await api.GET(`${A}/moderation/cases/{case_id}`, { params: { path: { case_id: id } } })),
  });
function useCaseMutation<B, R>(fn: (caseId: string, body: B) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, body }: { caseId: string; body: B }) => fn(caseId, body),
    onSuccess: () => invalidate(qc, ['queue'], ['case'], ['dispute'], ['request'], ['requests'], ['audit']),
  });
}
const cp = (id: string) => ({ params: { path: { case_id: id } } });
export const useDecide = () =>
  useCaseMutation(async (id: string, body: DecisionIn) => unwrap(await api.POST(`${A}/moderation/cases/{case_id}/decision`, { ...cp(id), body })));
export const useInformationRequest = () =>
  useCaseMutation(async (id: string, body: S['InformationRequestIn']) =>
    unwrap(await api.POST(`${A}/moderation/cases/{case_id}/information-requests`, { ...cp(id), body })),
  );
export const useAppealDecision = () =>
  useCaseMutation(async (id: string, body: S['AppealDecisionIn']) =>
    unwrap(await api.POST(`${A}/moderation/cases/{case_id}/appeal-decision`, { ...cp(id), body })),
  );
export const useReversal = () =>
  useCaseMutation(async (decisionId: string, body: { reason: string }) =>
    unwrap(await api.POST(`${A}/moderation/decisions/{decision_id}/reversal`, { params: { path: { decision_id: decisionId } }, body })),
  );

/* ---------------- Communities and membership ---------------- */
export const useCommunities = (query?: string) =>
  useQuery({
    queryKey: ['communities', query ?? ''],
    queryFn: async () => unwrap(await api.GET(`${A}/communities`, { params: { query: query ? { query } : {} } })),
  });
export function useJoin(communityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: JoinIn) =>
      unwrap(await api.POST(`${A}/communities/{community_id}/join`, { params: { path: { community_id: communityId } }, body })),
    onSuccess: () => invalidate(qc, ['communities'], ['memberships']),
  });
}
export const useInvite = () =>
  useMutation({
    mutationFn: async (communityId: string) =>
      unwrap(await api.POST(`${A}/communities/{community_id}/invitations`, { params: { path: { community_id: communityId } } })),
  });
export const useMembershipQueue = (enabled = true) =>
  useQuery({ queryKey: ['memberships'], enabled, queryFn: async () => unwrap(await api.GET(`${A}/moderation/memberships`)) });
export function useMembershipDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: S['MembershipDecisionIn'] }) =>
      unwrap(await api.POST(`${A}/moderation/memberships/{membership_id}/decision`, { params: { path: { membership_id: id } }, body })),
    onSuccess: () => invalidate(qc, ['memberships'], ['communities'], ['audit']),
  });
}

/* ---------------- Evidence, notifications ---------------- */
export const useMyEvidence = () => useQuery({ queryKey: ['me-evidence'], queryFn: async () => unwrap(await api.GET(`${A}/me/evidence`)) });
export const useNotifications = () =>
  useQuery({
    queryKey: ['notifications'],
    refetchInterval: 60_000,
    queryFn: async () => unwrap(await api.GET(`${A}/notifications`, { params: { query: { limit: 50 } } })),
  });
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids?: string[]) => unwrap(await api.POST(`${A}/notifications/read`, { body: { ids: ids ?? null } })),
    onSuccess: () => invalidate(qc, ['notifications']),
  });
}

/* ---------------- Admin ---------------- */
export type AuditFilters = NonNullable<paths['/api/v1/admin/audit']['get']['parameters']['query']>;
export const useAudit = (f: AuditFilters, enabled = true) =>
  useQuery({
    queryKey: ['audit', f],
    enabled,
    placeholderData: (prev) => prev,
    queryFn: async () => unwrap(await api.GET(`${A}/admin/audit`, { params: { query: f } })),
  });
export function useUnmask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ source, id, purpose }: { source: 'event' | 'audit'; id: number; purpose: string }) =>
      unwrap(await api.POST(`${A}/admin/audit/{source}/{entry_id}/unmask`, { params: { path: { source, entry_id: id } }, body: { purpose } })),
    onSuccess: () => invalidate(qc, ['audit']),
  });
}
/** POST /internal/jobs/run is guarded by the machine JOB_TOKEN, not the signed-in user. The admin
 *  types it for one run; the app never stores it. `as_of` needs DEMO_CLOCK on the server. */
export const useRunJobs = () =>
  useMutation({
    mutationFn: async ({ token, asOf }: { token: string; asOf?: string }) =>
      unwrap(
        await api.POST(`${A}/internal/jobs/run`, {
          body: { as_of: asOf || null },
          headers: { Authorization: `Bearer ${token}` },
        }),
      ),
  });

/* ---------------- Console access ----------------
   Moderators are per community, and no endpoint says who moderates: both moderation queues answer
   200 with an empty list for everyone else. So the console shows only on real signals: work in either
   queue, or a notification that only moderators receive. (A /me endpoint with roles would be exact.) */
const MODERATOR_NOTES = new Set(['case_opened', 'membership_request', 'membership_requested', 'appeal_to_decide', 'information_received', 'info_received']);
export function useConsoleAccess(signedIn: boolean) {
  const q = useQuery({
    queryKey: ['console-access'],
    enabled: signedIn,
    staleTime: 2 * 60_000,
    retry: false,
    queryFn: async () => {
      const [cases, members, inbox] = await Promise.all([
        api.GET(`${A}/moderation/cases`),
        api.GET(`${A}/moderation/memberships`),
        api.GET(`${A}/notifications`, { params: { query: { limit: 50 } } }),
      ]);
      return (
        (cases.data?.length ?? 0) > 0 ||
        (members.data?.length ?? 0) > 0 ||
        (inbox.data?.notifications ?? []).some((n) => MODERATOR_NOTES.has(n.type))
      );
    },
  });
  return q.data ?? false;
}
