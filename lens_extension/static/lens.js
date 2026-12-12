
// ============================================================
// TRUTHLENS AI - MAIN ELEMENTS
// ============================================================

const captureBtn = document.getElementById("captureBtn");
const status = document.getElementById("status");
const result = document.getElementById("result");

const historyBtn = document.getElementById("historyBtn");
const historyDiv = document.getElementById("history");
// history 
const API_URL = "http://127.0.0.1:5000/api/analyze-file";

console.log("TruthLens JavaScript loaded");

// ============================================================
// HISTORY HELPERS
// ============================================================

function getHistory() {
    try {
        const history = JSON.parse(
            localStorage.getItem("truthlens_history") || "[]"
        );

        return Array.isArray(history) ? history : [];

    } catch (error) {
        console.error("History read error:", error);
        return [];
    }
}

function saveToHistory(data) {

    const history = getHistory();

    history.unshift({
        claim: data.claim || "No claim found",
        truePercent: data.truePercent ?? 0,
        explanation: data.explanation || "No explanation available",
        timestamp: new Date().toISOString()
    });

    localStorage.setItem(
        "truthlens_history",
        JSON.stringify(history.slice(0, 50))
    );
}

// ============================================================
// HTML ESCAPE
// ============================================================

function escapeHtml(value) {

    const div = document.createElement("div");

    div.textContent = String(value);

    return div.innerHTML;
}

// ============================================================
// CAPTURE BUTTON
// ============================================================

if (captureBtn) {

    captureBtn.addEventListener("click", async () => {

        try {

            captureBtn.disabled = true;

            status.textContent = "Capturing screenshot...";

            result.innerHTML = "";

            // Capture visible tab
            const dataUrl = await chrome.tabs.captureVisibleTab(
                null,
                {
                    format: "png"
                }
            );

            if (!dataUrl) {
                throw new Error("Screenshot capture failed.");
            }

            status.textContent = "Sending screenshot to TruthLens...";

            // Convert screenshot to Blob
            const imageResponse = await fetch(dataUrl);

            if (!imageResponse.ok) {
                throw new Error("Could not process screenshot.");
            }

            const blob = await imageResponse.blob();

            // Create FormData
            const formData = new FormData();

            formData.append(
                "image",
                blob,
                "truthlens-screenshot.png"
            );

            // Send to FastAPI
            const apiResponse = await fetch(
                API_URL,
                {
                    method: "POST",
                    body: formData
                }
            );

            if (!apiResponse.ok) {

                const errorText = await apiResponse.text();

                throw new Error(
                    `Server error: ${apiResponse.status} ${errorText}`
                );
            }

            const data = await apiResponse.json();

            console.log("TruthLens response:", data);

            if (data.error) {
                throw new Error(data.error);
            }

            // Save history
            saveToHistory(data);

            status.textContent = "Analysis complete";

            result.innerHTML = `
                <div class="claim">
                    <strong>Claim:</strong>
                    <p>${escapeHtml(data.claim || "No claim found")}</p>
                </div>

                <div class="truth-score">
                    <strong>Truth Score:</strong>
                    <p>${escapeHtml(data.truePercent ?? 0)}%</p>
                </div>

                <div class="explanation">
                    <strong>Explanation:</strong>
                    <p>${escapeHtml(
                        data.explanation || "No explanation available."
                    )}</p>
                </div>
            `;

        } catch (error) {

            console.error("TruthLens capture error:", error);

            status.textContent = "Capture failed";

            result.innerHTML = `
                <p class="error">
                    ${escapeHtml(error.message)}
                </p>
            `;

        } finally {

            captureBtn.disabled = false;

        }

    });

} else {

    console.error("Capture button not found!");

}

// ============================================================
// HISTORY BUTTON
// ============================================================

if (historyBtn) {

    historyBtn.addEventListener("click", () => {

        const history = getHistory();

        if (!historyDiv) {
            return;
        }

        if (history.length === 0) {

            historyDiv.innerHTML = `
                <p>No history yet.</p>
            `;

            return;
        }

        historyDiv.innerHTML = history.map(item => `

            <div class="history-item">

                <strong>
                    ${escapeHtml(item.claim || "No claim found")}
                </strong>

                <p>
                    Truth Score:
                    <strong>
                        ${escapeHtml(item.truePercent ?? 0)}%
                    </strong>
                </p>

                <small>
                    ${escapeHtml(
                        new Date(item.timestamp).toLocaleString()
                    )}
                </small>

                <p>
                    ${escapeHtml(
                        item.explanation || "No explanation available."
                    )}
                </p>

            </div>

        `).join("");

    });

} else {

    console.error("History button not found!");

}

console.log("TruthLens event listeners initialized");
