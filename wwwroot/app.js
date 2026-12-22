const moveNamePool = [
    "Lizard", "Spock", "Snake", "Water", "Air",
    "Sponge", "Wolf", "Tree", "Human", "Fire",
    "Lightning", "Devil", "Dragon", "Gun", "Shield",
    "Anchor", "Crown", "Torch", "Wheel", "Cloud",
    "Moon", "Sun", "Hammer", "Blade", "Arrow",
    "Bell", "Key", "Book", "Mirror", "Chain",
    "Coin", "Feather", "Glass", "Horn", "Ice",
    "Iron", "Lamp", "Leaf", "Mask", "Needle",
    "Oak", "Pearl", "Ring", "Salt", "Sand",
    "Shell", "Smoke", "Spark", "Sword", "Tower"
];

const defaultHint = "Pick a move. Hover any button to preview what it beats.";

const state = {
    moves: ["Rock", "Paper", "Scissors"],
    draftMoves: [],
    roundId: "",
    currentHmac: "",
    roundFinished: false,
    isPlaying: false,
    roundSeq: 0,
    verifySeq: 0,
    dragIndex: -1,
    playerMoveIndex: -1,
    computerMoveName: ""
};

const el = {
    settingsButton: document.getElementById("settings-button"),
    newRoundButton: document.getElementById("new-round-button"),
    hmacValue: document.getElementById("hmac-value"),
    copyHmacButton: document.getElementById("copy-hmac-button"),
    ruleHint: document.getElementById("rule-hint"),
    movesGrid: document.getElementById("moves-grid"),
    gameError: document.getElementById("game-error"),
    resultSection: document.getElementById("result-section"),
    outcomeSummary: document.getElementById("outcome-summary"),
    resultNextButton: document.getElementById("result-next-button"),
    secretKeyValue: document.getElementById("secret-key-value"),
    copyKeyButton: document.getElementById("copy-key-button"),
    verifyKeyInput: document.getElementById("verify-key-input"),
    verifyMoveInput: document.getElementById("verify-move-input"),
    calculatedHmacValue: document.getElementById("calculated-hmac-value"),
    verifyStatus: document.getElementById("verify-status"),
    assistantQuickList: document.getElementById("assistant-quick-list"),
    assistantMessages: document.getElementById("assistant-messages"),
    assistantForm: document.getElementById("assistant-form"),
    assistantInput: document.getElementById("assistant-input"),
    assistantSubmitButton: document.getElementById("assistant-submit-button"),
    settingsModal: document.getElementById("settings-modal"),
    closeSettingsButton: document.getElementById("close-settings-button"),
    addMoveButton: document.getElementById("add-move-button"),
    resetMovesButton: document.getElementById("reset-moves-button"),
    settingsMovesList: document.getElementById("settings-moves-list"),
    settingsStatus: document.getElementById("settings-status"),
    cancelSettingsButton: document.getElementById("cancel-settings-button"),
    saveSettingsButton: document.getElementById("save-settings-button")
};

function bindEvents() {
    el.copyHmacButton.addEventListener("click", () => copyText(el.hmacValue.textContent, el.copyHmacButton));
    el.copyKeyButton.addEventListener("click", () => copyText(el.secretKeyValue.textContent, el.copyKeyButton));
    el.newRoundButton.addEventListener("click", startRound);
    el.resultNextButton.addEventListener("click", startRound);
    el.verifyKeyInput.addEventListener("input", updateVerifier);
    el.verifyMoveInput.addEventListener("input", updateVerifier);
    el.settingsButton.addEventListener("click", openSettings);
    el.closeSettingsButton.addEventListener("click", closeSettings);
    el.cancelSettingsButton.addEventListener("click", closeSettings);
    el.addMoveButton.addEventListener("click", addRandomMove);
    el.resetMovesButton.addEventListener("click", resetDraftMoves);
    el.saveSettingsButton.addEventListener("click", saveSettings);
    el.assistantForm.addEventListener("submit", handleAssistantSubmit);
    el.settingsModal.addEventListener("click", (event) => {
        if (event.target === el.settingsModal) {
            closeSettings();
        }
    });
}

async function postJson(url, payload) {
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    const text = await response.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = null;
        }
    }
    if (!response.ok) {
        throw new Error(data && data.message ? data.message : `Server returned HTTP ${response.status}.`);
    }
    if (!data) {
        throw new Error("Server returned an empty response.");
    }
    return data;
}

function showGameError(message) {
    el.gameError.textContent = message || "";
    el.gameError.classList.toggle("hidden", !message);
}

function renderHeaderState() {
    el.settingsButton.textContent = `Edit moves (${state.moves.length})`;
    el.ruleHint.textContent = defaultHint;
}

function previewMatchups(hoveredIndex) {
    if (state.roundFinished || !state.roundId) {
        return;
    }
    const buttons = el.movesGrid.children;
    const n = state.moves.length;
    const half = (n - 1) / 2;

    if (hoveredIndex < 0) {
        for (let i = 0; i < buttons.length; i++) {
            buttons[i].classList.remove("is-hovered", "is-target-win", "is-target-lose");
            buttons[i].querySelector(".move-tag").textContent = "";
        }
        el.ruleHint.textContent = defaultHint;
        return;
    }

    const beats = [];
    const losesTo = [];
    for (let j = 0; j < n; j++) {
        const btn = buttons[j];
        const tag = btn.querySelector(".move-tag");
        btn.classList.remove("is-hovered", "is-target-win", "is-target-lose");
        if (j === hoveredIndex) {
            btn.classList.add("is-hovered");
            tag.textContent = "";
            continue;
        }
        const distance = (j - hoveredIndex + n) % n;
        if (distance <= half) {
            btn.classList.add("is-target-lose");
            tag.textContent = "loses to";
            losesTo.push(state.moves[j]);
        } else {
            btn.classList.add("is-target-win");
            tag.textContent = "beats";
            beats.push(state.moves[j]);
        }
    }

    const selected = state.moves[hoveredIndex];
    el.ruleHint.textContent = half <= 4
        ? `${selected} beats ${beats.join(", ")} · loses to ${losesTo.join(", ")}`
        : `${selected} beats ${half} moves · loses to ${half} moves`;
}

function renderMovesGrid() {
    el.movesGrid.innerHTML = "";
    for (let index = 0; index < state.moves.length; index++) {
        const moveName = state.moves[index];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "move-button";
        button.disabled = state.roundFinished || !state.roundId;

        const isYou = state.roundFinished && index === state.playerMoveIndex;
        const isCpu = state.roundFinished && moveName === state.computerMoveName;
        if (isYou) {
            button.classList.add("picked-you");
        }
        if (isCpu) {
            button.classList.add("picked-cpu");
        }

        const meta = document.createElement("span");
        meta.className = "move-meta";
        const num = document.createElement("span");
        num.textContent = `${index + 1}`;
        const tag = document.createElement("span");
        tag.className = "move-tag";
        if (isYou && isCpu) {
            tag.textContent = "you · cpu";
        } else if (isYou) {
            tag.textContent = "you";
        } else if (isCpu) {
            tag.textContent = "cpu";
        }
        meta.append(num, tag);

        const title = document.createElement("span");
        title.className = "move-title";
        title.textContent = moveName;

        button.append(meta, title);
        button.addEventListener("mouseenter", () => previewMatchups(index));
        button.addEventListener("mouseleave", () => previewMatchups(-1));
        button.addEventListener("focus", () => previewMatchups(index));
        button.addEventListener("blur", () => previewMatchups(-1));
        button.addEventListener("click", () => playRound(index));
        el.movesGrid.appendChild(button);
    }
}

function renderQuickPrompts() {
    el.assistantQuickList.innerHTML = "";
    const first = state.moves[0];
    const second = state.moves[1];
    const prompts = [
        `What beats ${first}?`,
        `Does ${second} beat ${first}?`,
        "Optimal strategy?"
    ];
    for (const promptText of prompts) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quick-link";
        button.textContent = promptText;
        button.addEventListener("click", () => {
            el.assistantInput.value = promptText;
            submitAssistantQuestion(promptText);
        });
        el.assistantQuickList.appendChild(button);
    }
}

async function startRound() {
    const seq = ++state.roundSeq;
    showGameError("");
    state.roundFinished = false;
    state.isPlaying = false;
    state.roundId = "";
    state.currentHmac = "";
    state.playerMoveIndex = -1;
    state.computerMoveName = "";
    el.resultSection.classList.add("hidden");
    el.hmacValue.textContent = "Generating...";
    renderHeaderState();
    renderMovesGrid();
    renderQuickPrompts();

    try {
        const data = await postJson("/api/rounds/start", { moves: state.moves });
        if (seq !== state.roundSeq) {
            return;
        }
        state.roundId = data.roundId;
        state.currentHmac = data.hmac;
        el.hmacValue.textContent = data.hmac;
        renderMovesGrid();
    } catch (err) {
        if (seq !== state.roundSeq) {
            return;
        }
        showGameError(err.message || "Failed to start round.");
        el.hmacValue.textContent = "Unavailable";
    }
}

async function playRound(playerMoveIndex) {
    if (!state.roundId || state.roundFinished || state.isPlaying) {
        return;
    }
    const activeRoundId = state.roundId;
    state.isPlaying = true;
    showGameError("");

    try {
        const data = await postJson("/api/rounds/play", {
            roundId: activeRoundId,
            playerMoveIndex
        });
        if (activeRoundId !== state.roundId) {
            return;
        }
        state.roundFinished = true;
        state.playerMoveIndex = playerMoveIndex;
        state.computerMoveName = data.computerMove;
        renderMovesGrid();
        showResult(data);
    } catch (err) {
        if (activeRoundId === state.roundId) {
            showGameError(err.message || "Failed to play round.");
        }
    } finally {
        state.isPlaying = false;
    }
}

function showResult(result) {
    el.outcomeSummary.innerHTML = "";
    el.outcomeSummary.className = "outcome-summary";
    const strong = document.createElement("strong");
    let detail;

    if (result.outcome === "Win") {
        el.outcomeSummary.classList.add("outcome-win");
        strong.textContent = "You win";
        detail = ` — ${result.playerMove} beats ${result.computerMove}`;
    } else if (result.outcome === "Lose") {
        el.outcomeSummary.classList.add("outcome-lose");
        strong.textContent = "You lose";
        detail = ` — ${result.playerMove} loses to ${result.computerMove}`;
    } else {
        strong.textContent = "Draw";
        detail = ` — both picked ${result.playerMove}`;
    }

    el.outcomeSummary.append(strong, document.createTextNode(detail));
    el.ruleHint.textContent = "Round finished. Start a new round or inspect the HMAC proof below.";
    el.secretKeyValue.textContent = result.secretKey;
    el.verifyKeyInput.value = result.secretKey;
    el.verifyMoveInput.value = result.computerMove;
    el.resultSection.classList.remove("hidden");
    updateVerifier();
}

async function computeHmacSha256(secretKeyText, messageText) {
    const cleanKey = secretKeyText.trim();
    if (!/^[0-9a-fA-F]+$/.test(cleanKey) || cleanKey.length % 2 !== 0) {
        return "";
    }
    const keyBytes = new Uint8Array(cleanKey.length / 2);
    for (let i = 0; i < keyBytes.length; i++) {
        keyBytes[i] = parseInt(cleanKey.slice(i * 2, i * 2 + 2), 16);
    }
    const cryptoKey = await window.crypto.subtle.importKey(
        "raw",
        keyBytes,
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = await window.crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(messageText));
    return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0").toUpperCase()).join("");
}

async function updateVerifier() {
    const seq = ++state.verifySeq;
    const calculatedHmac = await computeHmacSha256(el.verifyKeyInput.value, el.verifyMoveInput.value);
    if (seq !== state.verifySeq) {
        return;
    }
    if (!calculatedHmac) {
        el.calculatedHmacValue.textContent = "Invalid hex secret key";
        el.verifyStatus.textContent = "HMAC mismatch (invalid hex key)";
        el.verifyStatus.className = "verify-status verify-mismatch";
        return;
    }
    el.calculatedHmacValue.textContent = calculatedHmac;
    const matched = calculatedHmac === state.currentHmac.toUpperCase();
    el.verifyStatus.textContent = matched ? "HMAC verified" : "HMAC mismatch";
    el.verifyStatus.className = matched ? "verify-status verify-match" : "verify-status verify-mismatch";
}

function copyText(text, button) {
    if (!text || !navigator.clipboard?.writeText) {
        return;
    }
    navigator.clipboard.writeText(text).then(() => {
        if (!button.dataset.label) {
            button.dataset.label = button.textContent;
        }
        button.textContent = "Copied";
        clearTimeout(button._copyTimer);
        button._copyTimer = setTimeout(() => {
            button.textContent = button.dataset.label;
        }, 1100);
    });
}

function openSettings() {
    state.draftMoves = state.moves.slice();
    renderSettingsList();
    updateSettingsStatus();
    el.settingsModal.classList.remove("hidden");
}

function closeSettings() {
    el.settingsModal.classList.add("hidden");
}

function pickRandomMoveName() {
    const used = new Set(state.draftMoves.map((m) => m.trim().toLowerCase()));
    const available = moveNamePool.filter((candidate) => !used.has(candidate.toLowerCase()));
    if (available.length > 0) {
        return available[Math.floor(Math.random() * available.length)];
    }
    return `Move ${state.draftMoves.length + 1}`;
}

function addRandomMove() {
    if (state.draftMoves.length >= 51) {
        return;
    }
    state.draftMoves.push(pickRandomMoveName());
    renderSettingsList();
    updateSettingsStatus();
}

function resetDraftMoves() {
    state.draftMoves = ["Rock", "Paper", "Scissors"];
    renderSettingsList();
    updateSettingsStatus();
}

function validateDraftMoves() {
    if (state.draftMoves.length < 3) {
        return "At least 3 moves are required.";
    }
    if (state.draftMoves.length % 2 === 0) {
        return `${state.draftMoves.length} moves — add or remove one to make it odd.`;
    }
    const seen = new Set();
    for (let i = 0; i < state.draftMoves.length; i++) {
        const trimmed = state.draftMoves[i].trim();
        if (!trimmed) {
            return `Move #${i + 1} cannot be empty.`;
        }
        const key = trimmed.toLowerCase();
        if (seen.has(key)) {
            return `Duplicate move: "${trimmed}".`;
        }
        seen.add(key);
    }
    return "";
}

function updateSettingsStatus() {
    const error = validateDraftMoves();
    if (error) {
        el.settingsStatus.textContent = error;
        el.settingsStatus.className = "settings-status status-invalid";
        el.saveSettingsButton.disabled = true;
        return;
    }
    const half = (state.draftMoves.length - 1) / 2;
    el.settingsStatus.textContent = `${state.draftMoves.length} moves (each beats ${half}, loses to ${half}).`;
    el.settingsStatus.className = "settings-status status-valid";
    el.saveSettingsButton.disabled = false;
}

function renderSettingsList() {
    el.settingsMovesList.innerHTML = "";
    for (let i = 0; i < state.draftMoves.length; i++) {
        el.settingsMovesList.appendChild(createSettingsRow(i, state.draftMoves[i]));
    }
}

function createSettingsRow(index, moveName) {
    const item = document.createElement("li");
    item.className = "settings-item";
    item.draggable = true;

    const handle = document.createElement("span");
    handle.className = "drag-handle";
    handle.textContent = "⋮⋮";

    const orderLabel = document.createElement("span");
    orderLabel.className = "move-order";
    orderLabel.textContent = `${index + 1}.`;

    const input = document.createElement("input");
    input.type = "text";
    input.className = "move-input";
    input.maxLength = 40;
    input.value = moveName;
    input.addEventListener("input", () => {
        state.draftMoves[index] = input.value;
        updateSettingsStatus();
    });
    input.addEventListener("focus", () => {
        item.draggable = false;
    });
    input.addEventListener("blur", () => {
        item.draggable = true;
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "btn btn-sm";
    removeButton.textContent = "Remove";
    removeButton.disabled = state.draftMoves.length <= 3;
    removeButton.addEventListener("click", () => {
        state.draftMoves.splice(index, 1);
        renderSettingsList();
        updateSettingsStatus();
    });

    item.addEventListener("dragstart", (event) => {
        state.dragIndex = index;
        item.classList.add("dragging");
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", String(index));
        }
    });
    item.addEventListener("dragover", (event) => {
        event.preventDefault();
        if (state.dragIndex !== -1 && state.dragIndex !== index) {
            item.classList.add("drag-over");
        }
    });
    item.addEventListener("dragleave", () => {
        item.classList.remove("drag-over");
    });
    item.addEventListener("drop", (event) => {
        event.preventDefault();
        item.classList.remove("drag-over");
        if (state.dragIndex === -1 || state.dragIndex === index) {
            return;
        }
        const [moved] = state.draftMoves.splice(state.dragIndex, 1);
        state.draftMoves.splice(index, 0, moved);
        state.dragIndex = -1;
        renderSettingsList();
        updateSettingsStatus();
    });
    item.addEventListener("dragend", () => {
        state.dragIndex = -1;
        item.classList.remove("dragging");
    });

    item.append(handle, orderLabel, input, removeButton);
    return item;
}

function saveSettings() {
    if (validateDraftMoves()) {
        return;
    }
    state.moves = state.draftMoves.map((m) => m.trim());
    closeSettings();
    startRound();
}

function appendAssistantEntry(text, cssClass) {
    el.assistantMessages.classList.remove("hidden");
    const entry = document.createElement("p");
    entry.className = `log-entry ${cssClass}`;
    entry.textContent = text;
    el.assistantMessages.appendChild(entry);
    return entry;
}

function handleAssistantSubmit(event) {
    event.preventDefault();
    const question = el.assistantInput.value.trim();
    if (!question) {
        return;
    }
    submitAssistantQuestion(question);
}

async function submitAssistantQuestion(question) {
    appendAssistantEntry(question, "log-user");
    el.assistantInput.value = "";
    el.assistantSubmitButton.disabled = true;
    const pendingEntry = appendAssistantEntry("Thinking...", "log-assistant");

    try {
        const data = await postJson("/api/assistant/ask", {
            moves: state.moves,
            question
        });
        pendingEntry.textContent = data.answer;
    } catch (err) {
        pendingEntry.className = "log-entry log-error";
        pendingEntry.textContent = err.message || "Assistant request failed.";
    } finally {
        el.assistantSubmitButton.disabled = false;
    }
}

bindEvents();
startRound();
