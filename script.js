// DOM references
const startAmountInput = document.getElementById("startAmount");
const monthlyInput = document.getElementById("monthly");
const rateInput = document.getElementById("rate");
const yearsInput = document.getElementById("years");

const startRange = document.getElementById("startRange");
const monthlyRange = document.getElementById("monthlyRange");
const rateRange = document.getElementById("rateRange");
const yearsRange = document.getElementById("yearsRange");

const startRangeLabel = document.getElementById("startRangeLabel");
const monthlyRangeLabel = document.getElementById("monthlyRangeLabel");
const rateRangeLabel = document.getElementById("rateRangeLabel");
const yearsRangeLabel = document.getElementById("yearsRangeLabel");

const presetButtons = document.getElementById("presetButtons");

const totalValueEl = document.getElementById("totalValue");
const totalDepositedEl = document.getElementById("totalDeposited");
const totalReturnEl = document.getElementById("totalReturn");
const growthPercentLabel = document.getElementById("growthPercentLabel");
const depositedLabel = document.getElementById("depositedLabel");
const returnSub = document.getElementById("returnSub");
const returnLabel = document.getElementById("returnLabel");
const resultPeriodLabel = document.getElementById("resultPeriodLabel");
const chartHorizonLabel = document.getElementById("chartHorizonLabel");
const chartPeriodLabel = document.getElementById("chartPeriodLabel");
const progressFill = document.getElementById("progressFill");
const progressYearsLabel = document.getElementById("progressYearsLabel");

const canvas = document.getElementById("chartCanvas");
const ctx = canvas.getContext("2d");

// State for chart
let chartState = {
  balancePoints: [],
  depositedPoints: [],
  years: 0
};

// Formatting helpers
function krFormat(value) {
  return value.toLocaleString("nb-NO", {
    style: "currency",
    currency: "NOK",
    maximumFractionDigits: 0
  });
}

function krCompact(value) {
  return (
    value.toLocaleString("nb-NO", {
      maximumFractionDigits: 0
    }) + " kr"
  );
}

function percentFormat(value) {
  return (
    value.toLocaleString("nb-NO", { maximumFractionDigits: 1 }) + " %"
  );
}

function yearsLabelText(years) {
  if (years === 1) return "1 år";
  return `${years} år`;
}

// Sync number inputs and sliders
function bindNumberRange(numberEl, rangeEl, labelEl, formatter) {
  function fromNumber() {
    let v = Number(numberEl.value) || 0;
    const min = Number(rangeEl.min);
    const max = Number(rangeEl.max);
    if (v < min) v = min;
    if (v > max) v = max;
    numberEl.value = v;
    rangeEl.value = v;
    if (labelEl && formatter) labelEl.textContent = formatter(v);
  }

  function fromRange() {
    const v = Number(rangeEl.value) || 0;
    numberEl.value = v;
    if (labelEl && formatter) labelEl.textContent = formatter(v);
  }

  numberEl.addEventListener("input", () => {
    fromNumber();
    calculate();
  });
  rangeEl.addEventListener("input", () => {
    fromRange();
    calculate();
  });

  // initial sync
  fromRange();
}

// Axis helpers
function niceNumber(maxValue) {
  if (maxValue <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const normalized = maxValue / magnitude;

  let niceNormalized;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;

  return niceNormalized * magnitude;
}

function formatAxisKr(value) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return (
      (value / 1_000_000).toLocaleString("nb-NO", {
        maximumFractionDigits: 1
      }) + " mill"
    );
  }
  if (abs >= 1_000) {
    return (
      (value / 1_000).toLocaleString("nb-NO", {
        maximumFractionDigits: 0
      }) + "k"
    );
  }
  return value.toLocaleString("nb-NO", {
    maximumFractionDigits: 0
  });
}

// Preset buttons
presetButtons.addEventListener("click", (e) => {
  const btn = e.target.closest(".pill");
  if (!btn) return;

  const monthly = parseInt(btn.dataset.monthly, 10);
  const years = parseInt(btn.dataset.years, 10);

  monthlyInput.value = monthly;
  monthlyRange.value = monthly;
  monthlyRangeLabel.textContent = krCompact(monthly);

  yearsInput.value = years;
  yearsRange.value = years;
  yearsRangeLabel.textContent = yearsLabelText(years);

  document
    .querySelectorAll("#presetButtons .pill")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");

  calculate();
});


// main calculation
function calculate() {
  const startAmount = Number(startAmountInput.value) || 0;
  const monthly = Number(monthlyInput.value) || 0;
  const rate = Number(rateInput.value) || 0;
  const years = Math.max(1, Number(yearsInput.value) || 0);

  yearsInput.value = years;
  yearsRange.value = years;
  yearsRangeLabel.textContent = yearsLabelText(years);

  const months = years * 12;
  const monthlyRate = rate / 100 / 12;

  const balancePoints = [];
  const depositedPoints = [];

  let balance = startAmount;
  let totalDeposited = startAmount;

  // year 0
  balancePoints.push({ year: 0, value: balance });
  depositedPoints.push({ year: 0, value: totalDeposited });

  for (let m = 1; m <= months; m++) {
    balance *= 1 + monthlyRate;
    balance += monthly;

    totalDeposited += monthly;

    // snapshot for hvert år og på slutten
    if (m % 12 === 0 || m === months) {
      const y = m / 12;
      balancePoints.push({ year: y, value: balance });
      depositedPoints.push({ year: y, value: totalDeposited });
    }
  }

  const finalBalance = balance;
  const totalReturn = finalBalance - totalDeposited;
  const growthPercent =
    totalDeposited > 0 ? (totalReturn / totalDeposited) * 100 : 0;

  totalValueEl.textContent = krFormat(finalBalance);
  totalDepositedEl.textContent = krFormat(totalDeposited);
  totalReturnEl.textContent = krFormat(totalReturn);

  if (growthPercent <= 0) {
    growthPercentLabel.textContent = "Ingen vekst";
  } else {
    growthPercentLabel.textContent =
      percentFormat(growthPercent) + " vekst";
  }

  depositedLabel.textContent =
    "Startbeløp + " +
    monthly.toLocaleString("nb-NO") +
    " kr/mnd i " +
    yearsLabelText(years);

  if (totalReturn < 0) {
    returnSub.classList.add("red");
    returnLabel.textContent = "Negativ avkastning i perioden";
  } else {
    returnSub.classList.remove("red");
    returnLabel.textContent = "Avkastning over perioden";
  }

  resultPeriodLabel.textContent = "Etter " + yearsLabelText(years);
  chartHorizonLabel.textContent = "0–" + yearsLabelText(years);
  chartPeriodLabel.textContent = "0–" + yearsLabelText(years);
  progressYearsLabel.textContent = yearsLabelText(years);
  const progressPct = Math.min(100, (years / 40) * 100);
  progressFill.style.width = progressPct + "%";

  chartState = { balancePoints, depositedPoints, years };
  drawChart(null);
}

// chart drawing with optional hoverX
function drawChart(mouseX) {
  const { balancePoints, depositedPoints, years } = chartState;
  if (!balancePoints.length || years <= 0) {
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.clearRect(0, 0, width, height);

  const paddingLeft = 48;
  const paddingRight = 16;
  const paddingTop = 14;
  const paddingBottom = 30;

  const plotWidth = width - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;

  const maxValue = Math.max(
    balancePoints[balancePoints.length - 1].value,
    depositedPoints[depositedPoints.length - 1].value
  );
  const yMin = 0;
  const yMax = niceNumber(maxValue);

  // grid
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  ctx.beginPath();
  const gridLines = 4;
  for (let i = 0; i <= gridLines; i++) {
    const y = paddingTop + (plotHeight * i) / gridLines;
    ctx.moveTo(paddingLeft, y);
    ctx.lineTo(width - paddingRight, y);
  }
  ctx.stroke();

  // Y labels
  ctx.fillStyle = "#9ca3af";
  ctx.font = "10px system-ui";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= gridLines; i++) {
    const y = paddingTop + (plotHeight * i) / gridLines;
    const value = yMax - (yMax - yMin) * (i / gridLines);
    const label = formatAxisKr(value);
    ctx.fillText(label, paddingLeft - 6, y);
  }

  // X ticks (år)
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const steps = Math.min(years, 6);
  for (let i = 0; i <= steps; i++) {
    const xYears = (years * i) / steps;
    const x = paddingLeft + (plotWidth * xYears) / years;
    ctx.fillStyle = "#d1d5db";
    ctx.fillRect(x, paddingTop + plotHeight, 1, 4);
    const label = i === 0 ? "0" : xYears.toFixed(0);
    ctx.fillStyle = "#9ca3af";
    ctx.fillText(label, x, paddingTop + plotHeight + 6);
  }

  // helper for coords
  function pointToXY(point) {
    const x = paddingLeft + (plotWidth * point.year) / years;
    const t = (point.value - yMin) / (yMax - yMin || 1);
    const y = paddingTop + (1 - t) * plotHeight;
    return { x, y };
  }

  // deposited line
  drawLine(depositedPoints, "#2563eb", pointToXY);

  // balance area & line
  drawArea(
    balancePoints,
    "rgba(34,197,94,0.06)",
    pointToXY,
    paddingTop,
    plotHeight
  );
  drawLine(balancePoints, "#16a34a", pointToXY, 2);

  // Tooltip on hover
  if (mouseX != null) {
    let closestIndex = -1;
    let minDist = Infinity;

    balancePoints.forEach((p, index) => {
      const { x } = pointToXY(p);
      const dist = Math.abs(mouseX - x);
      if (dist < minDist) {
        minDist = dist;
        closestIndex = index;
      }
    });

    if (closestIndex >= 0 && minDist < 40) {
      const pBal = balancePoints[closestIndex];
      const pDep = depositedPoints[closestIndex];
      const balXY = pointToXY(pBal);
      const depXY = pointToXY(pDep);

      // vertical line
      ctx.strokeStyle = "rgba(99, 102, 241, 0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(balXY.x, paddingTop);
      ctx.lineTo(balXY.x, paddingTop + plotHeight);
      ctx.stroke();

      // highlight dots
      drawCircle(balXY.x, balXY.y, "#16a34a");
      drawCircle(depXY.x, depXY.y, "#2563eb");

      // tooltip box
      const yearText =
        pBal.year === 0 ? "I dag" : yearsLabelText(pBal.year);
      const textLines = [
        yearText,
        "Verdi: " + krFormat(pBal.value),
        "Innbetalt: " + krFormat(pDep.value)
      ];

      ctx.font = "11px system-ui";
      let maxWidth = 0;
      textLines.forEach((t) => {
        maxWidth = Math.max(maxWidth, ctx.measureText(t).width);
      });

      const padding = 8;
      const boxWidth = maxWidth + padding * 2;
      const boxHeight = padding * 2 + textLines.length * 14;
      let boxX = balXY.x + 10;
      let boxY = paddingTop + 6;

      if (boxX + boxWidth > width - 4) {
        boxX = balXY.x - boxWidth - 10;
      }

      ctx.fillStyle = "rgba(15,23,42,0.92)";
      ctx.strokeStyle = "rgba(148,163,184,0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e5e7eb";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      let ty = boxY + padding;
      textLines.forEach((t, idx) => {
        if (idx === 0) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "11px system-ui";
        } else {
          ctx.fillStyle = "#e5e7eb";
          ctx.font = "10px system-ui";
        }
        ctx.fillText(t, boxX + padding, ty);
        ty += 14;
      });
    }
  }
}

function drawLine(points, color, toXY, lineWidth = 1.4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  points.forEach((p, index) => {
    const { x, y } = toXY(p);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawArea(points, color, toXY, paddingTop, plotHeight) {
  ctx.beginPath();
  points.forEach((p, index) => {
    const { x, y } = toXY(p);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  const last = points[points.length - 1];
  const first = points[0];
  const lastXY = toXY(last);
  const firstXY = toXY(first);
  const baseY = paddingTop + plotHeight;
  ctx.lineTo(lastXY.x, baseY);
  ctx.lineTo(firstXY.x, baseY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawCircle(x, y, color) {
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// Hover events on canvas
let lastMouseX = null;

canvas.addEventListener("mousemove", (e) => {
  lastMouseX = e.offsetX;
  drawChart(lastMouseX);
});

canvas.addEventListener("mouseleave", () => {
  lastMouseX = null;
  drawChart(null);
});

// Initialise bindings & first calculation
bindNumberRange(startAmountInput, startRange, startRangeLabel, krCompact);
bindNumberRange(monthlyInput, monthlyRange, monthlyRangeLabel, krCompact);
bindNumberRange(rateInput, rateRange, rateRangeLabel, (v) => percentFormat(v));
bindNumberRange(yearsInput, yearsRange, yearsRangeLabel, (v) =>
  yearsLabelText(Number(v) || 0)
);

// First run
calculate();

// Redraw on resize to keep crisp chart
window.addEventListener("resize", () => drawChart(lastMouseX));