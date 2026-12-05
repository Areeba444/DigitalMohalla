"""DatabaseStorage: photo bytes in PostgreSQL for the deployed API (ADR-0014 amendment; plan item M4).

Render's free web service loses its disk on every redeploy, so the deployed API keeps the
re-encoded photo bytes in `photo_blob` (migration 0006). The total size is capped by PHOTO_DB_MAX_MB:
over the cap an upload is refused with 503 and the handover or return goes on checklist-only
(FR-B-11). Each call uses its own short connection, apart from the request's transaction.
"""

from sqlalchemy import Engine, text

from app.domain.uploads.storage import SignedLinks, StorageUnavailable, new_key


class DatabaseStorage(SignedLinks):
    def __init__(self, engine: Engine, secret: str, max_total_bytes: int) -> None:
        self.engine = engine
        self.secret = secret.encode()
        self.max_total_bytes = max_total_bytes

    def put(self, data: bytes, mime: str) -> str:
        key = new_key(mime)
        with self.engine.begin() as c:
            used = c.execute(
                text("SELECT coalesce(sum(octet_length(data)), 0) FROM photo_blob")
            ).scalar_one()
            if int(used) + len(data) > self.max_total_bytes:
                raise StorageUnavailable("photo storage is full; continue with the checklist")
            c.execute(
                text("INSERT INTO photo_blob (key, mime, data) VALUES (:k, :m, :d)"),
                {"k": key, "m": mime, "d": data},
            )
        return key

    def get(self, key: str) -> bytes:
        with self.engine.connect() as c:
            data = c.execute(
                text("SELECT data FROM photo_blob WHERE key = :k"), {"k": key}
            ).scalar()
        if data is None:
            raise FileNotFoundError(key)
        return bytes(data)
