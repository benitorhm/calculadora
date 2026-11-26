"use strict";

class Calculator {
  constructor() {
    this.clear();
  }

  clear() {
    this.current = "0";
    this.previous = null;
    this.operation = null;
    this.waitingForOperand = false;
    this.lastOperation = null;
    this.lastOperand = null;
  }

  inputDigit(digit) {
    if (this.current === "Error") this.clear();
    if (this.waitingForOperand) {
      this.current = digit;
      this.waitingForOperand = false;
      return;
    }

    const digits = this.current.replace(/[-.]/g, "").length;
    if (digits >= 15) return;
    this.current = this.current === "0" ? digit : this.current + digit;
  }

  inputDecimal() {
    if (this.current === "Error") this.clear();
    if (this.waitingForOperand) {
      this.current = "0.";
      this.waitingForOperand = false;
    } else if (!this.current.includes(".")) {
      this.current += ".";
    }
  }

  toggleSign() {
    if (this.current === "0" || this.current === "Error") return;
    this.current = this.current.startsWith("-")
      ? this.current.slice(1)
      : `-${this.current}`;
  }

  percent() {
    if (this.current === "Error") return;
    this.current = this.format(Number(this.current) / 100);
  }

  backspace() {
    if (this.current === "Error") {
      this.clear();
      return;
    }
    if (this.waitingForOperand) return;
    this.current = this.current.length > 1 ? this.current.slice(0, -1) : "0";
    if (this.current === "-" || this.current === "") this.current = "0";
  }

  chooseOperation(operation) {
    if (this.current === "Error") return;
    const input = Number(this.current);

    if (this.operation && this.waitingForOperand) {
      this.operation = operation;
      return;
    }

    if (this.previous === null) {
      this.previous = input;
    } else if (this.operation) {
      const result = this.calculate(this.previous, input, this.operation);
      if (result === null) {
        this.showError();
        return;
      }
      this.current = this.format(result);
      this.previous = result;
    }

    this.operation = operation;
    this.waitingForOperand = true;
    this.lastOperation = null;
    this.lastOperand = null;
  }

  equals() {
    if (this.current === "Error") return null;

    let operation = this.operation;
    let left = this.previous;
    let right = Number(this.current);

    if (!operation && this.lastOperation !== null) {
      operation = this.lastOperation;
      left = Number(this.current);
      right = this.lastOperand;
    }

    if (!operation || left === null) return null;

    const result = this.calculate(left, right, operation);
    if (result === null) {
      this.showError();
      return null;
    }

    const calculation = {
      expression: `${this.format(left)} ${this.symbol(operation)} ${this.format(right)} =`,
      result: this.format(result),
      value: result
    };

    this.current = calculation.result;
    this.previous = null;
    this.operation = null;
    this.waitingForOperand = true;
    this.lastOperation = operation;
    this.lastOperand = right;
    return calculation;
  }

  calculate(left, right, operation) {
    let result;
    switch (operation) {
      case "add": result = left + right; break;
      case "subtract": result = left - right; break;
      case "multiply": result = left * right; break;
      case "divide":
        if (right === 0) return null;
        result = left / right;
        break;
      default: return null;
    }
    return Number.isFinite(result) ? this.round(result) : null;
  }

  round(value) {
    return Number.parseFloat(value.toPrecision(12));
  }

  format(value) {
    if (!Number.isFinite(value)) return "Error";
    return String(this.round(value));
  }

  symbol(operation) {
    return { add: "+", subtract: "−", multiply: "×", divide: "÷" }[operation] || "";
  }

  showError() {
    this.current = "Error";
    this.previous = null;
    this.operation = null;
    this.waitingForOperand = true;
    this.lastOperation = null;
    this.lastOperand = null;
  }
}

const calculator = new Calculator();
let history = [];

const formatDisplay = (value) => {
  if (value === "Error") return value;
  if (String(value).toLowerCase().includes("e")) return String(value).replace(".", ",");
  const [integer, decimal] = String(value).split(".");
  const formattedInteger = new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: 0
  }).format(Number(integer));
  return decimal !== undefined ? `${formattedInteger},${decimal}` : formattedInteger;
};

const formatExpression = (expression) => expression.replace(
  /\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi,
  (number) => formatDisplay(number)
);

const updateDisplay = () => {
  const result = document.getElementById("result");
  const expression = document.getElementById("expression");
  const displayValue = formatDisplay(calculator.current);

  result.textContent = displayValue;
  result.classList.toggle("is-long", displayValue.length > 12);
  result.classList.toggle("is-error", displayValue === "Error");
  expression.textContent = calculator.previous !== null && calculator.operation
    ? `${formatDisplay(calculator.format(calculator.previous))} ${calculator.symbol(calculator.operation)}`
    : "\u00a0";

  document.querySelectorAll("[data-operation]").forEach((button) => {
    button.classList.toggle(
      "is-active",
      calculator.waitingForOperand && button.dataset.operation === calculator.operation
    );
  });
};

const renderHistory = () => {
  const list = document.getElementById("history-list");
  const clearButton = document.getElementById("clear-history");
  list.replaceChildren();
  clearButton.disabled = history.length === 0;

  if (history.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-history";
    empty.innerHTML = `
      <div class="empty-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none"><path d="M12 8v4l3 2m5-2a8 8 0 1 1-2.34-5.66L20 8.68M20 4v4.68h-4.68" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>
      <h3>Aún no hay cálculos</h3>
      <p>Tus operaciones aparecerán aquí<br>para que puedas consultarlas.</p>`;
    list.appendChild(empty);
    return;
  }

  history.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "history-item";

    const expression = document.createElement("div");
    expression.className = "history-expression";
    expression.textContent = formatExpression(item.expression);

    const result = document.createElement("button");
    result.className = "history-result";
    result.type = "button";
    result.textContent = formatDisplay(item.result);
    result.setAttribute("aria-label", `Usar resultado ${formatDisplay(item.result)}`);
    result.addEventListener("click", () => {
      calculator.current = item.result;
      calculator.previous = null;
      calculator.operation = null;
      calculator.waitingForOperand = true;
      updateDisplay();
    });

    row.append(expression, result);
    list.appendChild(row);
    if (index === 0) row.style.animationDelay = "0ms";
  });
};

const performEquals = () => {
  const calculation = calculator.equals();
  if (calculation) {
    history.unshift(calculation);
    history = history.slice(0, 20);
    renderHistory();
  }
  updateDisplay();
};

const handleAction = (button) => {
  if (button.dataset.number !== undefined) {
    calculator.inputDigit(button.dataset.number);
  } else if (button.dataset.operation) {
    calculator.chooseOperation(button.dataset.operation);
  } else {
    switch (button.dataset.action) {
      case "clear": calculator.clear(); break;
      case "backspace": calculator.backspace(); break;
      case "percent": calculator.percent(); break;
      case "toggle-sign": calculator.toggleSign(); break;
      case "decimal": calculator.inputDecimal(); break;
      case "equals": performEquals(); return;
    }
  }
  updateDisplay();
};

if (typeof document !== "undefined") {
  document.querySelectorAll(".key").forEach((button) => {
    button.addEventListener("click", () => handleAction(button));
  });

  document.getElementById("clear-history").addEventListener("click", () => {
    history = [];
    renderHistory();
  });

  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    let selector;

    if (/^[0-9]$/.test(event.key)) selector = `[data-number="${event.key}"]`;
    else if ([".", ","].includes(event.key)) selector = '[data-action="decimal"]';
    else if (event.key === "Enter" || event.key === "=") selector = '[data-action="equals"]';
    else if (event.key === "Backspace") selector = '[data-action="backspace"]';
    else if (event.key === "Escape" || event.key.toLowerCase() === "c") selector = '[data-action="clear"]';
    else if (event.key === "%") selector = '[data-action="percent"]';
    else if (event.key === "+") selector = '[data-operation="add"]';
    else if (event.key === "-") selector = '[data-operation="subtract"]';
    else if (event.key === "*" || event.key.toLowerCase() === "x") selector = '[data-operation="multiply"]';
    else if (event.key === "/") selector = '[data-operation="divide"]';

    if (!selector) return;
    event.preventDefault();
    const button = document.querySelector(selector);
    button.classList.add("is-pressed");
    button.click();
    window.setTimeout(() => button.classList.remove("is-pressed"), 100);
  });

  updateDisplay();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { Calculator };
}
