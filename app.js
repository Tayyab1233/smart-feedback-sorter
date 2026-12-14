// ============================================================================
// 1. SINGLE CONFIGURATION SETTING
// Switch between your n8n Test URL (while building) and Production URL (live)
// ============================================================================
const WEBHOOK_URL = "https://tayyab12388.app.n8n.cloud/webhook/feedback";

// ============================================================================
// 2. CACHE DOM REFERENCES (Safe because <script src="app.js" defer> is used)
// ============================================================================
const form = document.getElementById("feedback-form");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const messageInput = document.getElementById("message");
const submitBtn = document.getElementById("submit-btn");

const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const errorMessage = document.getElementById("error-message");
const resultCard = document.getElementById("result-card");

const resSentiment = document.getElementById("res-sentiment");
const resCategory = document.getElementById("res-category");
const resUrgency = document.getElementById("res-urgency");
const resSummary = document.getElementById("res-summary");

// ============================================================================
// 3. UI STATE HELPER FUNCTIONS (Mutually Exclusive View Transitions)
// ============================================================================
function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? "Sorting Feedback..." : "Submit Feedback";
    loadingState.hidden = !isLoading;

    if (isLoading) {
        errorState.hidden = true;
        resultCard.hidden = true;
    }
}

function showError(message) {
    errorMessage.textContent = message;
    errorState.hidden = false;
    resultCard.hidden = true;
}

function showResult(data) {
    const sentiment = String(data.sentiment || "unknown").toLowerCase().trim();
    const category = String(data.category || "other").toLowerCase().trim();
    const urgency = String(data.urgency || "low").toLowerCase().trim();
    const summary = String(data.summary || "No summary returned.");

    // Reset base .badge class first so old color classes never stick
    resSentiment.textContent = sentiment;
    resSentiment.className = `badge badge-${sentiment}`;

    resCategory.textContent = category;
    resCategory.className = "badge badge-category";

    resUrgency.textContent = urgency;
    resUrgency.className = `badge badge-${urgency}`;

    resSummary.textContent = summary;

    errorState.hidden = true;
    resultCard.hidden = false;
}

// ============================================================================
// 4. FORM SUBMIT HANDLER & ASYNC NETWORK PIPELINE
// ============================================================================
form.addEventListener("submit", async (event) => {
    // Stop the browser's default page reload & URL query-string submission
    event.preventDefault();

    const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        message: messageInput.value.trim(),
    };

    if (!payload.name || !payload.email || !payload.message) {
        showError("Please fill in your name, email, and feedback message.");
        return;
    }

    setLoading(true);

    try {
        const response = await fetch(WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        // Parse JSON safely even if an upstream proxy returns non-JSON text
        const data = await response.json().catch(() => ({}));

        // fetch() does NOT throw on HTTP 500 — we must check response.ok manually
        if (!response.ok) {
            throw new Error(
                data.error || `Workflow returned an error (HTTP ${response.status}).`
            );
        }

        // Verify all 4 contract fields exist before rendering
        if (!data.sentiment || !data.category || !data.urgency || !data.summary) {
            throw new Error("Incomplete response received from n8n workflow.");
        }

        showResult(data);
    } catch (err) {
        // TypeError occurs when fetch() cannot reach the server (offline or CORS block)
        if (err instanceof TypeError) {
            showError(
                "Could not reach n8n Cloud. Check your internet connection, verify the webhook is active, or check Allowed Origins (CORS)."
            );
        } else {
            showError(err.message);
        }
    } finally {
        // Always restore the button and hide the spinner, whether request succeeded or failed
        setLoading(false);
    }
});