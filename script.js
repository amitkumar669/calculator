(function () {
  "use strict";

  const MAX_DIGITS = 9;

  const state = {
    displayValue: "0",
    storedValue: null,
    operator: null,
    waitingForOperand: false,
    shouldResetDisplay: false,
    lastAction: null,
  };

  const displayEl = document.getElementById("display");
  const expressionEl = document.getElementById("expression");
  const clearBtn = document.querySelector('[data-action="clear"]');
  const opButtons = document.querySelectorAll('[data-action="operator"]');

  function formatDisplay(value) {
    if (!Number.isFinite(value)) return "Error";

    const str = String(value);
    if (str.includes("e")) {
      const [mantissa, exp] = str.split("e");
      const num = parseFloat(str);
      if (Math.abs(num) >= 1e9 || (Math.abs(num) < 1e-6 && num !== 0)) {
        return num.toPrecision(6).replace(/\.?0+e/, "e");
      }
    }

    const parts = str.split(".");
    let intPart = parts[0];
    const decPart = parts[1];

    if (intPart.length > MAX_DIGITS) {
      return parseFloat(value).toExponential(4).replace(/\.?0+e/, "e");
    }

    const isNeg = intPart.startsWith("-");
    if (isNeg) intPart = intPart.slice(1);

    const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const formatted = (isNeg ? "-" : "") + withCommas + (decPart !== undefined ? "." + decPart : "");
    return formatted;
  }

  function parseDisplay(str) {
    return parseFloat(str.replace(/,/g, ""));
  }

  function updateDisplay(animate) {
    const raw = state.displayValue.replace(/,/g, "");
    const num = parseFloat(raw);
    const formatted = Number.isNaN(num) ? state.displayValue : formatDisplay(num);

    displayEl.textContent = formatted;

    const len = formatted.replace(/[,\-.]/g, "").length;
    displayEl.classList.toggle("shrink", len > 7);

    if (animate) {
      displayEl.classList.remove("bump");
      void displayEl.offsetWidth;
      displayEl.classList.add("bump");
    }
  }

  function updateExpression(text) {
    if (text) {
      expressionEl.textContent = text;
      expressionEl.classList.add("visible");
    } else {
      expressionEl.textContent = "";
      expressionEl.classList.remove("visible");
    }
  }

  function setOperatorSelected(op) {
    opButtons.forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.operator === op);
    });
  }

  function updateClearButton() {
    const isZero = state.displayValue === "0" && state.storedValue === null;
    clearBtn.textContent = isZero ? "AC" : "C";
    clearBtn.classList.toggle("active-label", !isZero);
  }

  function calculate(a, b, op) {
    switch (op) {
      case "+": return a + b;
      case "−":
      case "-": return a - b;
      case "×": return a * b;
      case "÷": return b === 0 ? NaN : a / b;
      default: return b;
    }
  }

  function performCalculation() {
    if (state.storedValue === null || state.operator === null) return;

    const a = state.storedValue;
    const b = parseDisplay(state.displayValue);
    const result = calculate(a, b, state.operator);

    if (!Number.isFinite(result)) {
      state.displayValue = "0";
      state.storedValue = null;
      state.operator = null;
      state.waitingForOperand = true;
      updateDisplay(true);
      updateExpression("");
      setOperatorSelected(null);
      displayEl.textContent = "Error";
      return;
    }

    state.displayValue = String(result);
    state.storedValue = null;
    state.operator = null;
    state.waitingForOperand = true;
    updateDisplay(true);
    setOperatorSelected(null);
  }

  function inputDigit(digit) {
    if (state.displayValue === "Error") {
      clearAll();
    }

    if (state.waitingForOperand || state.shouldResetDisplay) {
      state.displayValue = digit;
      state.waitingForOperand = false;
      state.shouldResetDisplay = false;
    } else if (state.displayValue === "0" && digit !== "0") {
      state.displayValue = digit;
    } else if (state.displayValue === "0" && digit === "0") {
      return;
    } else {
      const raw = state.displayValue.replace(/,/g, "").replace("-", "");
      if (raw.replace(".", "").length >= MAX_DIGITS) return;
      state.displayValue += digit;
    }

    updateDisplay(true);
    updateClearButton();
  }

  function inputDecimal() {
    if (state.displayValue === "Error") clearAll();

    if (state.waitingForOperand || state.shouldResetDisplay) {
      state.displayValue = "0.";
      state.waitingForOperand = false;
      state.shouldResetDisplay = false;
    } else if (!state.displayValue.includes(".")) {
      state.displayValue += ".";
    }

    updateDisplay(true);
    updateClearButton();
  }

  function clearAll() {
    state.displayValue = "0";
    state.storedValue = null;
    state.operator = null;
    state.waitingForOperand = false;
    state.shouldResetDisplay = false;
    updateDisplay();
    updateExpression("");
    setOperatorSelected(null);
    updateClearButton();
  }

  function clearEntry() {
    state.displayValue = "0";
    state.shouldResetDisplay = false;
    updateDisplay();
    updateClearButton();
  }

  function handleClear() {
    if (clearBtn.textContent === "AC") {
      clearAll();
    } else {
      clearEntry();
    }
  }

  function toggleSign() {
    if (state.displayValue === "0" || state.displayValue === "Error") return;
    const num = parseDisplay(state.displayValue);
    state.displayValue = String(-num);
    updateDisplay(true);
    updateClearButton();
  }

  function handlePercent() {
    if (state.displayValue === "Error") return;
    const num = parseDisplay(state.displayValue);
    state.displayValue = String(num / 100);
    updateDisplay(true);
    updateClearButton();
  }

  function handleOperator(op) {
    if (state.displayValue === "Error") {
      clearAll();
      return;
    }

    const current = parseDisplay(state.displayValue);

    if (state.operator !== null && !state.waitingForOperand && !state.shouldResetDisplay) {
      const result = calculate(state.storedValue, current, state.operator);
      if (!Number.isFinite(result)) {
        displayEl.textContent = "Error";
        state.displayValue = "0";
        state.storedValue = null;
        state.operator = null;
        setOperatorSelected(null);
        return;
      }
      state.displayValue = String(result);
      state.storedValue = result;
    } else {
      state.storedValue = current;
    }

    state.operator = op;
    state.waitingForOperand = true;
    state.shouldResetDisplay = false;

    updateDisplay();
    updateExpression(`${formatDisplay(state.storedValue)} ${op}`);
    setOperatorSelected(op);
    updateClearButton();
  }

  function handleEquals() {
    if (state.operator === null || state.storedValue === null) return;
    if (state.displayValue === "Error") return;

    const a = state.storedValue;
    const b = parseDisplay(state.displayValue);
    const op = state.operator;
    const result = calculate(a, b, op);

    updateExpression(`${formatDisplay(a)} ${op} ${formatDisplay(b)} =`);

    if (!Number.isFinite(result)) {
      displayEl.textContent = "Error";
      state.displayValue = "0";
      state.storedValue = null;
      state.operator = null;
      setOperatorSelected(null);
      return;
    }

    state.displayValue = String(result);
    state.storedValue = null;
    state.operator = null;
    state.waitingForOperand = true;
    state.shouldResetDisplay = true;

    updateDisplay(true);
    setOperatorSelected(null);
    updateClearButton();

    setTimeout(() => updateExpression(""), 1200);
  }

  function handleKeydown(e) {
    const key = e.key;

    if (key >= "0" && key <= "9") {
      e.preventDefault();
      inputDigit(key);
      return;
    }

    const keyMap = {
      "+": "+",
      "-": "−",
      "*": "×",
      "/": "÷",
      "%": "percent",
      ".": "decimal",
      Enter: "equals",
      "=": "equals",
      Escape: "clear",
      Backspace: "clear-entry",
    };

    const action = keyMap[key];
    if (!action) return;

    e.preventDefault();

    switch (action) {
      case "+":
      case "−":
      case "×":
      case "÷":
        handleOperator(action);
        break;
      case "percent":
        handlePercent();
        break;
      case "decimal":
        inputDecimal();
        break;
      case "equals":
        handleEquals();
        break;
      case "clear":
        clearAll();
        break;
      case "clear-entry":
        if (state.displayValue.length > 1) {
          state.displayValue = state.displayValue.slice(0, -1);
          if (state.displayValue === "" || state.displayValue === "-") {
            state.displayValue = "0";
          }
          updateDisplay();
        } else {
          clearEntry();
        }
        break;
    }
  }

  document.querySelector(".keypad").addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn) return;

    const action = btn.dataset.action;

    switch (action) {
      case "digit":
        inputDigit(btn.dataset.digit);
        break;
      case "decimal":
        inputDecimal();
        break;
      case "clear":
        handleClear();
        break;
      case "toggle-sign":
        toggleSign();
        break;
      case "percent":
        handlePercent();
        break;
      case "operator":
        handleOperator(btn.dataset.operator);
        break;
      case "equals":
        handleEquals();
        break;
    }
  });

  displayEl.addEventListener("animationend", (e) => {
    if (e.animationName === "display-bump") {
      displayEl.classList.remove("bump");
    }
  });

  document.addEventListener("keydown", handleKeydown);

  updateDisplay();
  updateClearButton();
})();
