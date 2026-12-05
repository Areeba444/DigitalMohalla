-- =============================================================================
-- Digital Mohalla schema v2.5, part 2 (Alembic revision 0006): photo bytes in PostgreSQL (ADR-0014 amendment)
-- Render's free web service has no disk that survives a redeploy, so the deployed API keeps photo
-- bytes in this table until an object store is chosen. Only re-encoded images with every metadata
-- field removed reach it (TC-59), keys are random, and the total size is capped by configuration
-- (PHOTO_DB_MAX_MB); over the cap an upload answers 503 and the checklist goes on alone (FR-B-11).
-- The `attachment` table keeps the metadata and the SHA-256, as before. Additive only.
-- =============================================================================
SET search_path = dm, public;

CREATE TABLE photo_blob (
    key        text PRIMARY KEY CHECK (key ~ '^[0-9a-f]{32}\.(jpg|png|webp)$'),
    mime       text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
    data       bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER photo_blob_append_only BEFORE UPDATE ON photo_blob FOR EACH ROW EXECUTE FUNCTION forbid_change();

GRANT SELECT, INSERT ON photo_blob TO dm_app;
