import { CHALLENGE_SENTENCE, PALETTE } from "./constants.js";

let styleInjected = false;

function ensureChallengeStyles() {
  if (styleInjected || document.getElementById("bg-challenge-styles")) {
    styleInjected = true;
    return;
  }
  const style = document.createElement("style");
  style.id = "bg-challenge-styles";
  style.textContent = `
    .bg-ch-backdrop {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(15, 23, 42, 0.62);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .bg-ch-card {
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border-radius: 12px;
      border: 1px solid ${PALETTE.border};
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
      padding: 20px;
      color: ${PALETTE.ink};
      box-sizing: border-box;
    }
    .bg-ch-title {
      margin: 0 0 6px;
      font-size: 16px;
      font-weight: 700;
      color: ${PALETTE.urgent};
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .bg-ch-reason {
      margin: 0 0 12px;
      font-size: 13px;
      line-height: 1.5;
      color: ${PALETTE.dark};
      background: #fff7ed;
      border: 1px solid #fed7aa;
      border-radius: 8px;
      padding: 8px 10px;
    }
    .bg-ch-timer-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      background: #f8fafc;
      border: 1px solid ${PALETTE.border};
      font-size: 13px;
    }
    .bg-ch-timer-num {
      font-size: 20px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: ${PALETTE.primary};
    }
    .bg-ch-timer-num.done {
      color: ${PALETTE.safe};
    }
    .bg-ch-label {
      display: block;
      font-size: 12px;
      color: ${PALETTE.dark};
      margin-bottom: 6px;
    }
    .bg-ch-quote {
      user-select: none;
      -webkit-user-select: none;
      font-size: 13px;
      font-weight: 600;
      color: ${PALETTE.primary};
      background: #eff6ff;
      border: 1px dashed #93c5fd;
      border-radius: 8px;
      padding: 8px 10px;
      margin-bottom: 8px;
      line-height: 1.45;
    }
    .bg-ch-input {
      width: 100%;
      box-sizing: border-box;
      padding: 9px 10px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      font-size: 13px;
      outline: none;
      transition: border-color 0.15s;
    }
    .bg-ch-input:focus {
      border-color: ${PALETTE.primary};
    }
    .bg-ch-hint {
      font-size: 11px;
      color: ${PALETTE.muted};
      margin-top: 5px;
      min-height: 16px;
    }
    .bg-ch-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 16px;
    }
    .bg-ch-btn {
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .bg-ch-btn-cancel {
      background: #f1f5f9;
      color: ${PALETTE.dark};
      border-color: #cbd5e1;
    }
    .bg-ch-btn-confirm {
      background: ${PALETTE.primary};
      color: #ffffff;
    }
    .bg-ch-btn-confirm:disabled {
      background: #cbd5e1;
      color: #64748b;
      cursor: not-allowed;
    }
  `;
  document.head.appendChild(style);
  styleInjected = true;
}

/**
 * Opens an anti-impulse Calm Challenge modal.
 * Countdown pauses automatically if the tab/popup is hidden.
 * Paste/drop is blocked on the confirmation input.
 * Resolves `true` if user passes, `false` if cancelled.
 */
export function runCalmChallenge({
  title = "冷静确认门槛",
  reasons = [],
  seconds = 30,
  sentence = CHALLENGE_SENTENCE,
} = {}) {
  ensureChallengeStyles();

  return new Promise((resolve) => {
    let remaining = Math.max(1, Math.round(Number(seconds) || 30));
    let timerId = null;

    const backdrop = document.createElement("div");
    backdrop.className = "bg-ch-backdrop";

    const card = document.createElement("div");
    card.className = "bg-ch-card";

    const reasonText =
      Array.isArray(reasons) && reasons.length > 0
        ? reasons.join("；")
        : "你正在执行放宽限制或临时续命操作。";

    card.innerHTML = `
      <h3 class="bg-ch-title">⏳ ${title}</h3>
      <p class="bg-ch-reason"></p>
      <div class="bg-ch-timer-box">
        <span class="bg-ch-timer-status">请冷静思考（切离页面会暂停计时）</span>
        <span class="bg-ch-timer-num">${remaining}s</span>
      </div>
      <label class="bg-ch-label">请在下方手动输入确认句（禁止粘贴）：</label>
      <div class="bg-ch-quote"></div>
      <input type="text" class="bg-ch-input" placeholder="请逐字输入上方确认句..." autocomplete="off" spellcheck="false" />
      <div class="bg-ch-hint">需倒计时归零且输入完全一致方可确认</div>
      <div class="bg-ch-actions">
        <button type="button" class="bg-ch-btn bg-ch-btn-cancel">算了，保持自律</button>
        <button type="button" class="bg-ch-btn bg-ch-btn-confirm" disabled>确认执行</button>
      </div>
    `;

    card.querySelector(".bg-ch-reason").textContent = reasonText;
    card.querySelector(".bg-ch-quote").textContent = sentence;

    const timerStatusEl = card.querySelector(".bg-ch-timer-status");
    const timerNumEl = card.querySelector(".bg-ch-timer-num");
    const inputEl = card.querySelector(".bg-ch-input");
    const hintEl = card.querySelector(".bg-ch-hint");
    const cancelBtn = card.querySelector(".bg-ch-btn-cancel");
    const confirmBtn = card.querySelector(".bg-ch-btn-confirm");

    function updateButtonState() {
      const matched = inputEl.value.trim() === sentence;
      const timerDone = remaining <= 0;
      confirmBtn.disabled = !(matched && timerDone);

      if (timerDone && !matched) {
        hintEl.textContent = "倒计时已完成，请完整输入上方确认句";
        hintEl.style.color = PALETTE.warning;
      } else if (timerDone && matched) {
        hintEl.textContent = "校验通过，可以确认";
        hintEl.style.color = PALETTE.safe;
      } else {
        hintEl.textContent = `需等待冷静倒计时结束（还剩 ${remaining} 秒）并输入确认句`;
        hintEl.style.color = PALETTE.muted;
      }
    }

    function cleanup(result) {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      document.removeEventListener("visibilitychange", onVisChange);
      backdrop.remove();
      resolve(result);
    }

    function onVisChange() {
      if (document.hidden && remaining > 0) {
        timerStatusEl.textContent = "页面已隐藏，冷静计时暂停中…";
      } else if (remaining > 0) {
        timerStatusEl.textContent = "请冷静思考（切离页面会暂停计时）";
      }
    }

    document.addEventListener("visibilitychange", onVisChange);

    timerId = setInterval(() => {
      if (document.hidden) return;
      if (remaining > 0) {
        remaining -= 1;
        timerNumEl.textContent = `${remaining}s`;
        if (remaining <= 0) {
          timerNumEl.textContent = "完成";
          timerNumEl.classList.add("done");
          timerStatusEl.textContent = "冷静期结束";
        }
        updateButtonState();
      }
    }, 1000);

    inputEl.addEventListener("paste", (e) => {
      e.preventDefault();
      hintEl.textContent = "已禁止粘贴，请手动逐字输入";
      hintEl.style.color = PALETTE.urgent;
    });
    inputEl.addEventListener("drop", (e) => {
      e.preventDefault();
    });
    inputEl.addEventListener("input", updateButtonState);

    cancelBtn.addEventListener("click", () => cleanup(false));
    confirmBtn.addEventListener("click", () => {
      if (!confirmBtn.disabled) {
        cleanup(true);
      }
    });

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    updateButtonState();
    setTimeout(() => inputEl.focus(), 50);
  });
}
