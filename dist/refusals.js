/** Why a session pass was refused. A backend sends it to the frontend as `reason` on a 401. */
export var PassRefusal;
(function (PassRefusal) {
    PassRefusal["NO_PASS"] = "no_pass";
    PassRefusal["NO_TOKEN"] = "no_token";
    PassRefusal["NOT_SIGNED"] = "not_signed";
    PassRefusal["MALFORMED"] = "malformed";
    PassRefusal["BAD_SIGNATURE"] = "bad_signature";
    PassRefusal["EXPIRED"] = "expired";
    PassRefusal["OLD_VERSION"] = "old_version";
    PassRefusal["WRONG_SESSION"] = "wrong_session";
    PassRefusal["REVOKED"] = "revoked";
})(PassRefusal || (PassRefusal = {}));
