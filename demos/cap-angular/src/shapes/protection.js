// The checks a request to the shapes URL faces or passed. The level comes from
// the URL path, so changing VERSION, as the tutorial does, updates the meter.
// sentence is null for a path that is not v1, v3 or v5.
// The same file is in each demo (cap-angular, cap-react and cap-vue).

function level(apiKey, approov, signature, sentence) {
    return { apiKey, approov, signature, sentence };
}

// path: the shapes URL path without a trailing slash. installSignature:
// message_signature.install from the last shape response. v5 shows a
// signature only after the API said it checked a valid one.
export function protectionOf(path, installSignature) {
    switch (path) {
        case "/v1/shapes":
            return level(true, false, false, "API key only. Anyone who copies the key can call the API.");
        case "/v3/shapes":
            return level(true, true, false, "Only the genuine app on a safe device gets a shape.");
        case "/v5/shapes":
            if (installSignature === "valid") {
                return level(true, true, true, "Each request is also signed by this app install.");
            }
            if (installSignature === "not_required") {
                return level(true, true, false,
                    "Message signing is off for this app, so its requests are not signed.");
            }
            return level(true, true, false, "The API also checks request signatures when message signing is on.");
        default:
            return level(false, false, false, null);
    }
}

const onOff = (on) => (on ? "on" : "off");

// The one label screen readers hear
export function protectionLabel(p) {
    return "Protection: API key " + onOff(p.apiKey) + ", Approov " + onOff(p.approov) +
        ", Signature " + onOff(p.signature);
}
