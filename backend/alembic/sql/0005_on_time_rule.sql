-- =============================================================================
-- Digital Mohalla schema v2.5 (Alembic revision 0005): one "on time" rule (review A1, ADR-0017)
-- A loan is returned on time when the borrower's return_initiated is at or before due_at, which
-- includes approved extensions. Before this, a normal close compared return_confirmed (the moment
-- the borrower confirmed after the lender's checklist) with due_at, so a slow lender could make a
-- borrower late, while the dispute path already used return_initiated. Only the close check in
-- event_validate() changes; every other line is copied unchanged from revision 0001. Events
-- already stored are not re-checked (the table is append-only), so history is untouched.
-- =============================================================================
SET search_path = dm, public;

CREATE OR REPLACE FUNCTION event_validate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = dm, pg_temp AS $$
DECLARE
    t       borrowing_transaction%ROWTYPE;
    i       item%ROWTYPE;
    rule    allowed_transition%ROWTYPE;
    a       assessment%ROWTYPE;
    c       escalation_case%ROWTYPE;
    rl      condition_report%ROWTYPE;
    rb      condition_report%ROWTYPE;
    role    actor_role := auth_role(NEW.authorisation);
    loc     locality_outcome;
    reason  hold_reason;
    prev_h  hold_reason;
    ret_at  timestamptz;
    expect  text;
    restore lifecycle_state;
BEGIN
    NEW.occurred_at := clock_timestamp();                          -- clients cannot back-date events

    SELECT * INTO t FROM borrowing_transaction WHERE id = NEW.stream_id FOR UPDATE;   -- serialise writers of one stream
    IF NOT FOUND THEN
        RAISE EXCEPTION 'stream % does not exist', NEW.stream_id USING ERRCODE = 'foreign_key_violation';
    END IF;
    SELECT * INTO i FROM item WHERE id = t.item_id;

    -- (a) Optimistic concurrency: the command must be based on the latest event.
    IF NEW.stream_seq <> t.stream_version + 1 THEN
        RAISE EXCEPTION 'stale command: expected stream_seq %, got %', t.stream_version + 1, NEW.stream_seq
            USING ERRCODE = 'serialization_failure';
    END IF;
    IF NEW.previous_state IS DISTINCT FROM t.current_state THEN
        RAISE EXCEPTION 'previous_state % does not match current state %', NEW.previous_state, t.current_state
            USING ERRCODE = 'serialization_failure';
    END IF;

    -- (b) Transition table (A3): (state, event, next state) must exist and the role must be allowed.
    IF NEW.stream_seq = 1 THEN
        IF role <> 'BORROWER' THEN
            RAISE EXCEPTION 'request_created must be issued by the borrower' USING ERRCODE = 'insufficient_privilege';
        END IF;
        -- creation data travels with the event, so the transaction can be rebuilt from the log (FR-B-09)
        IF NEW.payload ->> 'item_id' IS DISTINCT FROM t.item_id::text
           OR (NEW.payload ->> 'requested_period')::tstzrange IS DISTINCT FROM t.requested_period THEN
            RAISE EXCEPTION 'request_created payload must carry the item_id and requested_period of the transaction'
                USING ERRCODE = 'check_violation';
        END IF;
    ELSE
        SELECT * INTO rule FROM allowed_transition
         WHERE from_state = NEW.previous_state AND event_type = NEW.event_type AND to_state = NEW.new_state;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'invalid transition: % --%--> %', NEW.previous_state, NEW.event_type, NEW.new_state
                USING ERRCODE = 'check_violation';
        END IF;
        IF NOT (role = ANY (rule.allowed_roles)) THEN
            RAISE EXCEPTION 'role % may not append % in state %', role, NEW.event_type, NEW.previous_state
                USING ERRCODE = 'insufficient_privilege';
        END IF;
    END IF;

    -- (c) Authorisation: the actor really holds the claimed role (NFR-S-02, NFR-S-03).
    IF role IN ('BORROWER', 'LENDER') THEN
        IF NEW.actor_id IS DISTINCT FROM (CASE role WHEN 'BORROWER' THEN t.borrower_id ELSE t.lender_id END) THEN
            RAISE EXCEPTION 'actor is not the % of this transaction', lower(role::text) USING ERRCODE = 'insufficient_privilege';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM app_user WHERE id = NEW.actor_id AND status = 'ACTIVE') THEN
            RAISE EXCEPTION 'actor account is not active' USING ERRCODE = 'insufficient_privilege';
        END IF;
    ELSIF role IN ('MODERATOR', 'ADMIN') THEN
        IF NEW.actor_id IN (t.borrower_id, t.lender_id) THEN
            RAISE EXCEPTION 'a party cannot decide its own case' USING ERRCODE = 'insufficient_privilege';
        END IF;
        IF role = 'MODERATOR' AND (NEW.authorisation <> 'role:moderator@' || i.community_id OR NOT EXISTS (
               SELECT 1 FROM membership m JOIN app_user u ON u.id = m.user_id
                WHERE m.user_id = NEW.actor_id AND m.community_id = i.community_id AND m.role = 'MODERATOR'
                  AND m.status = 'APPROVED' AND u.status = 'ACTIVE')) THEN
            RAISE EXCEPTION 'actor is not an active moderator of this item''s community' USING ERRCODE = 'insufficient_privilege';
        END IF;
        IF role = 'ADMIN' AND NOT EXISTS (SELECT 1 FROM app_user WHERE id = NEW.actor_id AND platform_role = 'ADMIN'
                                             AND status = 'ACTIVE') THEN
            RAISE EXCEPTION 'actor is not an active admin' USING ERRCODE = 'insufficient_privilege';
        END IF;
        -- every moderator transition must reference the recorded decision of the live case (FR-T-11)
        SELECT * INTO c FROM escalation_case WHERE transaction_id = t.id AND status IN ('OPEN', 'AWAITING_INFORMATION');
        IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM moderator_decision d WHERE d.case_id = c.id
                                       AND d.id::text = NEW.evidence_refs ->> 'decision_id' AND d.decided_by = NEW.actor_id) THEN
            RAISE EXCEPTION '% needs evidence_refs.decision_id of a decision recorded by this actor on the live case',
                NEW.event_type USING ERRCODE = 'check_violation';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM moderator_decision d WHERE d.id::text = NEW.evidence_refs ->> 'decision_id'
                          AND d.kind = ANY (CASE NEW.event_type
                              WHEN 'hold_cleared'     THEN ARRAY['CLEARED', 'SAFEGUARDS_IMPOSED']::decision_kind[]
                              WHEN 'request_declined' THEN ARRAY['RESTRICTED']::decision_kind[]
                              WHEN 'dispute_resolved' THEN ARRAY['DISPUTE_RESOLVED']::decision_kind[] END)) THEN
            RAISE EXCEPTION 'the recorded decision kind does not match %', NEW.event_type USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    -- (d) Event-specific guards (transition table column "guard").
    IF NEW.config_version IS NOT NULL AND NEW.event_type = 'held_for_review'
       AND NEW.payload ->> 'hold_reason' NOT IN ('manipulation_risk', 'high_value_low_confidence') THEN
        RAISE EXCEPTION 'config_version belongs only to events that carry an assessment' USING ERRCODE = 'check_violation';
    END IF;

    CASE NEW.event_type
    WHEN 'locality_checked' THEN                                                     -- T02
        loc := locality_outcome_for(t.borrower_id, i.community_id);
        IF loc <> 'VERIFIED' OR NEW.payload ->> 'locality_outcome' IS DISTINCT FROM 'VERIFIED' THEN
            RAISE EXCEPTION 'locality_checked needs a VERIFIED coarse outcome (stored outcome is %)', loc
                USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'held_for_review' THEN                                                      -- T03, T04, T06-T08
        reason := (NEW.payload ->> 'hold_reason')::hold_reason;
        IF reason IS NULL THEN
            RAISE EXCEPTION 'held_for_review needs payload.hold_reason (ADR-0003)' USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.previous_state = 'REQUEST_CREATED' THEN
            loc := locality_outcome_for(t.borrower_id, i.community_id);
            expect := CASE loc WHEN 'INCONCLUSIVE' THEN 'locality_inconclusive' WHEN 'CONFLICTING' THEN 'locality_conflict' END;
            IF reason::text IS DISTINCT FROM expect THEN
                RAISE EXCEPTION 'hold reason % does not match the stored locality outcome %', reason, loc
                    USING ERRCODE = 'check_violation';
            END IF;
        ELSIF reason IN ('manipulation_risk', 'high_value_low_confidence') THEN
            SELECT * INTO a FROM assessment WHERE id::text = NEW.evidence_refs ->> 'assessment_id' AND transaction_id = t.id;
            IF NOT FOUND OR a.hold_reason IS DISTINCT FROM reason OR NEW.config_version IS DISTINCT FROM a.config_version THEN
                RAISE EXCEPTION 'a % hold must reference an assessment of this request with the same hold reason and config_version',
                    reason USING ERRCODE = 'check_violation';
            END IF;
        ELSIF reason = 'engine_failure' THEN
            IF NEW.evidence_refs ? 'assessment_id' THEN
                RAISE EXCEPTION 'an engine_failure hold has no assessment (FR-T-07)' USING ERRCODE = 'check_violation';
            END IF;
        ELSE
            RAISE EXCEPTION 'hold reason % cannot follow LOCALITY_CHECKED', reason USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'assessment_generated' THEN                                                 -- T05
        SELECT * INTO a FROM assessment WHERE id::text = NEW.evidence_refs ->> 'assessment_id' AND transaction_id = t.id;
        IF NOT FOUND OR a.hold_reason IS NOT NULL OR NEW.config_version IS DISTINCT FROM a.config_version THEN
            RAISE EXCEPTION 'assessment_generated must reference a non-holding assessment of this request with the same config_version'
                USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'hold_cleared' THEN                                                         -- T09-T11 (ADR-0003)
        prev_h := t.hold_reason;
        IF (prev_h IN ('locality_inconclusive', 'locality_conflict', 'engine_failure')) <> (NEW.new_state = 'LOCALITY_CHECKED') THEN
            RAISE EXCEPTION 'a % hold cannot be cleared to % (ADR-0003)', prev_h, NEW.new_state USING ERRCODE = 'check_violation';
        END IF;
        IF prev_h = 'engine_failure' AND EXISTS (SELECT 1 FROM moderator_decision d
               WHERE d.id::text = NEW.evidence_refs ->> 'decision_id' AND d.kind = 'SAFEGUARDS_IMPOSED') THEN
            RAISE EXCEPTION 'safeguards cannot be imposed on an engine_failure hold: no assessment exists (UC-I4 3c)'
                USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'request_declined' THEN                                                     -- T12, T14, T17
        IF role = 'SYSTEM' AND (NEW.payload ->> 'reason' IS DISTINCT FROM 'dates_taken' OR NOT EXISTS (
               SELECT 1 FROM booking k WHERE k.item_id = t.item_id AND k.status = 'HELD'
                  AND k.transaction_id <> t.id AND k.period && t.requested_period)) THEN
            RAISE EXCEPTION 'the system declines only with reason dates_taken after an overlapping acceptance (ADR-0001/0002)'
                USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'handover_confirmed' THEN                                                   -- T18
        rl := latest_report(t.id, 'HANDOVER', 'LENDER');
        rb := latest_report(t.id, 'HANDOVER', 'BORROWER');
        IF rl.id IS NULL OR rb.id IS NULL OR NOT rb.condition_agreed THEN
            RAISE EXCEPTION 'handover needs the lender''s checklist and the borrower''s agreeing confirmation (UC-B7)'
                USING ERRCODE = 'check_violation';
        END IF;
        IF rb.created_at <= rl.created_at THEN
            RAISE EXCEPTION 'the borrower must confirm after the lender''s latest checklist (UC-B7 step 3)'
                USING ERRCODE = 'check_violation';
        END IF;
        IF i.deposit_amount > 0 AND rl.deposit_received IS NOT TRUE THEN
            RAISE EXCEPTION 'required deposit is not recorded as received (UC-B7 3b)' USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'return_confirmed' THEN                                                     -- T21
        rl := latest_report(t.id, 'RETURN', 'LENDER');
        rb := latest_report(t.id, 'RETURN', 'BORROWER');
        IF rl.id IS NULL OR rb.id IS NULL OR NOT rl.condition_agreed OR NOT rb.condition_agreed THEN
            RAISE EXCEPTION 'return needs both parties to confirm and agree on condition (UC-B8 step 3); disagreement is a dispute'
                USING ERRCODE = 'check_violation';
        END IF;
        IF rb.created_at <= rl.created_at THEN
            RAISE EXCEPTION 'the borrower must confirm after the lender''s latest return checklist (UC-B8 steps 2-3)'
                USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'transaction_closed' THEN                                                   -- T22
        -- on time = the borrower started the return by the due date (extensions included); the
        -- lender's confirmation time no longer decides it (review A1, ADR-0017)
        SELECT occurred_at INTO ret_at FROM lifecycle_event WHERE stream_id = t.id AND event_type = 'return_initiated'
         ORDER BY stream_seq DESC LIMIT 1;
        expect := CASE WHEN ret_at <= t.due_at THEN 'on_time' ELSE 'late' END;
        IF NEW.payload ->> 'outcome' IS DISTINCT FROM expect THEN
            RAISE EXCEPTION 'payload.outcome must be % (return start vs due date, UC-B8 step 4)', expect USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'dispute_opened' THEN                                                       -- T23, T24
        IF (NEW.payload ->> 'reason') IS NULL OR NOT (NEW.payload ->> 'reason') = ANY (enum_range(NULL::dispute_reason)::text[]) THEN
            RAISE EXCEPTION 'dispute_opened needs payload.reason in %', enum_range(NULL::dispute_reason) USING ERRCODE = 'check_violation';
        END IF;
        IF role = 'SYSTEM' AND NEW.payload ->> 'reason' <> 'NON_RETURN' THEN
            RAISE EXCEPTION 'the system opens disputes only for non-return (UC-B8 *a)' USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'dispute_withdrawn' THEN                                                    -- T26
        SELECT * INTO c FROM escalation_case WHERE transaction_id = t.id AND status IN ('OPEN', 'AWAITING_INFORMATION');
        IF c.raised_by IS DISTINCT FROM NEW.actor_id THEN
            RAISE EXCEPTION 'only the party who raised the dispute may withdraw it' USING ERRCODE = 'insufficient_privilege';
        END IF;
        SELECT e.previous_state INTO restore FROM lifecycle_event e WHERE e.stream_id = t.id AND e.event_type = 'dispute_opened'
         ORDER BY e.stream_seq DESC LIMIT 1;
        IF NEW.new_state IS DISTINCT FROM restore THEN
            RAISE EXCEPTION 'dispute_withdrawn must restore % (previous_state of dispute_opened, ADR-0004)', restore
                USING ERRCODE = 'check_violation';
        END IF;
    WHEN 'extension_approved' THEN                                                   -- I04 (iteration 2)
        IF (NEW.payload ->> 'new_due')::timestamptz IS NULL OR (NEW.payload ->> 'new_due')::timestamptz <= greatest(now(), t.due_at) THEN
            RAISE EXCEPTION 'extension_approved needs payload.new_due later than now and the current due date' USING ERRCODE = 'check_violation';
        END IF;
    ELSE
        NULL;
    END CASE;

    -- (e) Hash chain per stream.
    SELECT e.row_hash INTO NEW.prev_hash FROM lifecycle_event e WHERE e.stream_id = t.id AND e.stream_seq = NEW.stream_seq - 1;
    NEW.row_hash := event_hash(NEW.prev_hash, NEW);
    RETURN NEW;
END $$;
