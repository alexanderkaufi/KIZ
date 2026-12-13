(function () {
  "use strict";

  const RULES = {
    year: 2026,
    maxPerChild: 297,
    singleMinimumIncome: 600,
    coupleMinimumIncome: 900,
    singleParentNeed: 563,
    coupleParentNeed: 1012,
    childIncomeRate: 0.45,
    earnedIncomeRate: 0.45,
    housingShareSingle: [0.77, 0.63, 0.53, 0.46, 0.40],
    housingShareCouple: [0.83, 0.71, 0.62, 0.55, 0.50]
  };

  const form = document.getElementById("estimate-form");
  const childrenList = document.getElementById("children-list");
  const addChildButton = document.getElementById("add-child");
  const resultCard = document.getElementById("estimate-result");
  const extraNeedField = document.getElementById("extra-need-field");
  let hasCalculated = false;

  function numberValue(id) {
    const value = Number(document.getElementById(id).value);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function euro(value) {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.max(0, value));
  }

  function checkboxMarkup(id, label, checked) {
    return '<label class="check-label"><input id="' + id + '" type="checkbox"' + (checked ? ' checked' : '') + '><span>' + label + '</span></label>';
  }

  function makeChildCard(index, data) {
    const card = document.createElement("fieldset");
    card.className = "child-card";
    const childNumber = index + 1;
    const income = data.income === undefined ? "0" : data.income;
    const age = data.age === undefined ? "" : data.age;
    const lives = data.lives === undefined ? true : data.lives;
    const unmarried = data.unmarried === undefined ? true : data.unmarried;
    const childBenefit = data.childBenefit === undefined ? true : data.childBenefit;
    card.innerHTML = '<legend class="child-card-head"><span class="child-card-title">Kind ' + childNumber + '</span><button class="remove-child" type="button" aria-label="Kind ' + childNumber + ' entfernen">Entfernen</button></legend>' +
      '<div class="child-grid"><div class="field-block"><label for="child-age-' + childNumber + '">Alter</label><div class="input-with-unit"><input class="child-age" id="child-age-' + childNumber + '" type="number" min="0" max="24" step="1" value="' + age + '" required inputmode="numeric"><span>Jahre</span></div></div>' +
      '<div class="field-block"><label for="child-income-' + childNumber + '">Anrechenbares Einkommen des Kindes</label><div class="input-with-unit"><input class="child-income" id="child-income-' + childNumber + '" type="number" min="0" step="0.01" value="' + income + '" inputmode="decimal"><span>€ / Monat</span></div><small>Monatsdurchschnitt nach möglichen Abzügen, zum Beispiel Unterhalt oder Ausbildungsvergütung.</small></div></div>' +
      '<div class="child-checks">' + checkboxMarkup('child-lives-' + childNumber, 'Lebt im Haushalt', lives) + checkboxMarkup('child-unmarried-' + childNumber, 'Unverheiratet', unmarried) + checkboxMarkup('child-benefit-' + childNumber, 'Kindergeld wird bezogen', childBenefit) + '</div>';
    return card;
  }

  function readChildDrafts() {
    return Array.from(childrenList.querySelectorAll(".child-card")).map(function (card) {
      const age = card.querySelector(".child-age");
      const income = card.querySelector(".child-income");
      const checks = card.querySelectorAll('.child-checks input[type="checkbox"]');
      return {
        age: age.value,
        income: income.value,
        lives: checks[0].checked,
        unmarried: checks[1].checked,
        childBenefit: checks[2].checked
      };
    });
  }

  function renderChildren(items) {
    childrenList.replaceChildren();
    items.forEach(function (item, index) { childrenList.appendChild(makeChildCard(index, item)); });
    childrenList.querySelectorAll(".remove-child").forEach(function (button) {
      button.hidden = items.length < 2;
    });
  }

  function readChildren() {
    return Array.from(childrenList.querySelectorAll(".child-card")).map(function (card) {
      const ageField = card.querySelector(".child-age");
      const age = Number(ageField.value);
      const checks = card.querySelectorAll('.child-checks input[type="checkbox"]');
      return {
        age: age,
        income: Math.max(0, Number(card.querySelector(".child-income").value) || 0),
        eligible: Number.isFinite(age) && age >= 0 && age < 25 && checks[0].checked && checks[1].checked && checks[2].checked
      };
    }).filter(function (child) { return child.eligible; });
  }

  function addBreakdownRow(label, amount) {
    const row = document.createElement("div");
    row.className = "breakdown-row";
    const title = document.createElement("span");
    const value = document.createElement("strong");
    title.textContent = label;
    value.textContent = euro(amount);
    row.append(title, value);
    return row;
  }

  function updateResult() {
    const ageFields = Array.from(childrenList.querySelectorAll(".child-age"));
    const amount = document.getElementById("result-amount");
    const period = document.getElementById("result-period");
    const summary = document.getElementById("result-summary");
    const status = document.getElementById("result-status");
    const breakdown = document.getElementById("result-breakdown");
    const resultHeading = document.getElementById("result-title");
    const incomplete = ageFields.some(function (field) { return !field.validity.valid; });

    status.className = "result-status";
    period.hidden = incomplete;
    breakdown.replaceChildren();
    if (incomplete) {
      amount.textContent = "—";
      summary.textContent = "Noch keine Schätzung möglich.";
      status.textContent = "Gib für jedes eingetragene Kind ein Alter zwischen 0 und 24 Jahren ein.";
      status.classList.add("status-warning");
      resultHeading.removeAttribute("aria-label");
      return;
    }

    const familyType = form.querySelector('input[name="family-type"]:checked').value;
    const singleParent = familyType === "single";
    const threshold = numberValue("threshold-income");
    const earned = numberValue("earned-income");
    const other = numberValue("other-income");
    const housing = numberValue("housing-costs");
    const extraNeed = singleParent ? numberValue("extra-parent-need") : 0;
    const minimum = singleParent ? RULES.singleMinimumIncome : RULES.coupleMinimumIncome;
    const children = readChildren();
    const childCount = children.length;
    const housingShares = singleParent ? RULES.housingShareSingle : RULES.housingShareCouple;
    const housingShare = childCount ? housingShares[Math.min(childCount, 5) - 1] : 0;
    const parentBaseNeed = singleParent ? RULES.singleParentNeed : RULES.coupleParentNeed;
    const parentNeed = parentBaseNeed + housing * housingShare + extraNeed;
    const parentExcess = Math.max(0, earned + other - parentNeed);

    let parentReduction = 0;
    if (other > parentNeed) {
      parentReduction = (other - parentNeed) + (earned * RULES.earnedIncomeRate);
    } else {
      parentReduction = parentExcess * RULES.earnedIncomeRate;
    }

    const fullChildMaximum = childCount * RULES.maxPerChild;
    const childMaximumAfterIncome = children.reduce(function (sum, child) {
      return sum + Math.max(0, RULES.maxPerChild - child.income * RULES.childIncomeRate);
    }, 0);
    const childIncomeReduction = Math.max(0, fullChildMaximum - childMaximumAfterIncome);
    const beforeThreshold = Math.max(0, childMaximumAfterIncome - parentReduction);
    const thresholdReached = threshold >= minimum;
    const estimate = thresholdReached && childCount > 0 ? Math.max(0, Math.round(beforeThreshold)) : 0;

    amount.textContent = euro(estimate);

    if (!childCount) {
      summary.textContent = "Mit den ausgewählten Angaben ist kein Kind für diese Schätzung berücksichtigt.";
      status.textContent = "Prüfe, ob mindestens ein Kind unter 25, unverheiratet, im Haushalt und mit Kindergeldbezug eingetragen ist.";
      status.classList.add("status-warning");
    } else if (!thresholdReached) {
      summary.textContent = "Die angegebene Einnahme liegt unter der Mindesteinkommensgrenze für " + (singleParent ? "Alleinerziehende" : "Paare") + ".";
      status.textContent = "Richtwert: " + euro(minimum) + " monatlich im Durchschnitt der sechs Monate vor dem Antrag. Die offizielle Einordnung kann Einkünfte anders bewerten.";
      status.classList.add("status-warning");
    } else if (estimate === 0) {
      summary.textContent = "Nach der vereinfachten Anrechnung bleibt kein monatlicher Modellbetrag übrig.";
      status.textContent = "Die Familienkasse berücksichtigt Einkommen und Bedarf im Einzelfall. Prüfe deshalb auch den offiziellen KiZ-Lotsen.";
      status.classList.add("status-warning");
    } else {
      summary.textContent = "Das ist eine modellhafte Größenordnung für " + childCount + (childCount === 1 ? " berücksichtigtes Kind." : " berücksichtigte Kinder.");
      status.textContent = "Die Mindesteinkommensgrenze ist nach deiner Eingabe erreicht. Der vollständige Anspruch wird hier nicht geprüft.";
    }

    breakdown.appendChild(addBreakdownRow("Kinder vor Einkommensanrechnung", fullChildMaximum));
    breakdown.appendChild(addBreakdownRow("Minderung durch Kindeseinkommen", childIncomeReduction));
    breakdown.appendChild(addBreakdownRow("Vereinfachter Bedarf der Eltern", parentNeed));
    breakdown.appendChild(addBreakdownRow("Minderung durch Elterneinkommen", parentReduction));
    if (!thresholdReached) breakdown.appendChild(addBreakdownRow("Ergebnis bei nicht erreichter Mindestgrenze", 0));

    resultHeading.setAttribute("aria-label", "Mögliche Größenordnung, " + euro(estimate) + " pro Monat");
  }

  addChildButton.addEventListener("click", function () {
    const drafts = readChildDrafts();
    drafts.push({ age: "", income: "0", lives: true, unmarried: true, childBenefit: true });
    renderChildren(drafts);
    if (hasCalculated) updateResult();
    childrenList.lastElementChild.querySelector(".child-age").focus();
  });

  childrenList.addEventListener("click", function (event) {
    const button = event.target.closest(".remove-child");
    if (!button) return;
    const drafts = readChildDrafts();
    const index = Array.prototype.indexOf.call(childrenList.children, button.closest(".child-card"));
    if (index >= 0) drafts.splice(index, 1);
    renderChildren(drafts.length ? drafts : [{ age: "", income: "0", lives: true, unmarried: true, childBenefit: true }]);
    if (hasCalculated) updateResult();
    childrenList.querySelector(".child-age").focus();
  });

  form.addEventListener("change", function (event) {
    extraNeedField.hidden = form.querySelector('input[name="family-type"]:checked').value !== "single";
    if (hasCalculated) updateResult();
  });

  form.addEventListener("input", function () {
    if (hasCalculated) updateResult();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    hasCalculated = true;
    resultCard.hidden = false;
    updateResult();
    document.getElementById("result-title").focus();
  });

  form.addEventListener("reset", function () {
    window.setTimeout(function () {
      renderChildren([{ age: "", income: "0", lives: true, unmarried: true, childBenefit: true }]);
      resultCard.hidden = true;
      hasCalculated = false;
      extraNeedField.hidden = true;
    }, 0);
  });

  renderChildren([{ age: "", income: "0", lives: true, unmarried: true, childBenefit: true }]);
  document.getElementById("calculate-estimate").disabled = false;
  form.removeAttribute("inert");
  document.getElementById("calculator-fallback").hidden = true;
}());
