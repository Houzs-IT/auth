/** Why a session pass was refused. A backend sends it to the frontend as `reason` on a 401. */
export declare enum PassRefusal {
    NO_PASS = "no_pass",
    NO_TOKEN = "no_token",
    NOT_SIGNED = "not_signed",
    MALFORMED = "malformed",
    BAD_SIGNATURE = "bad_signature",
    EXPIRED = "expired",
    OLD_VERSION = "old_version",
    WRONG_SESSION = "wrong_session",
    REVOKED = "revoked"
}
