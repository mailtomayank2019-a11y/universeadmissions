(function () {
  const universities = window.universityDirectory;
  if (!Array.isArray(universities)) {
    throw new Error("The university directory data did not load.");
  }

  const directoryGrid = document.getElementById("universityDirectoryGrid");
  const directorySearch = document.getElementById("directorySearch");
  const directoryResults = document.getElementById("directoryResults");
  const directoryFilters = Array.from(document.querySelectorAll("[data-directory-tier]"));
  const tabs = Array.from(document.querySelectorAll("[data-tool-tab]"));
  const panels = Array.from(document.querySelectorAll("[data-tool-panel]"));
  let activeTier = "All";

  function initials(university) {
    const acronym = university.shortName.match(/\b[A-Z]{2,5}\b/);
    if (acronym) return acronym[0];
    const words = university.shortName.replace(/[^a-zA-Z0-9 ]/g, "").split(/\s+/).filter(Boolean);
    return words.length > 1
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : university.shortName.slice(0, 2).toUpperCase();
  }

  function currency(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(value);
  }

  function universityOptions(select, selectedId) {
    universities.forEach((university) => {
      const option = document.createElement("option");
      option.value = university.id;
      option.textContent = university.shortName;
      option.selected = university.id === selectedId;
      select.append(option);
    });
  }

  function selectedUniversity(select) {
    return universities.find((university) => university.id === select.value);
  }

  function setTool(toolName, focusTab) {
    const activeTab = tabs.find((tab) => tab.dataset.toolTab === toolName);
    if (!activeTab) return;

    tabs.forEach((tab) => {
      const selected = tab === activeTab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.toolPanel !== toolName;
    });
    if (focusTab) activeTab.focus();
  }

  function renderDirectory() {
    const query = directorySearch.value.trim().toLocaleLowerCase();
    const visibleUniversities = universities.filter((university) => {
      const matchesTier = activeTier === "All" || university.tier === activeTier;
      const matchesSearch = `${university.name} ${university.shortName} ${university.approvals.join(" ")}`
        .toLocaleLowerCase()
        .includes(query);
      return matchesTier && matchesSearch;
    });

    directoryGrid.replaceChildren();
    if (!visibleUniversities.length) {
      const empty = document.createElement("p");
      empty.className = "uni-directory-empty";
      empty.textContent = "No universities match those filters. Try another tier or search term.";
      directoryGrid.append(empty);
    }

    visibleUniversities.forEach((university) => {
      const card = document.createElement("a");
      card.className = "uni-showcase-card";
      card.href = university.pageUrl;
      card.setAttribute("aria-label", `${university.name} — view programs`);

      const status = document.createElement("span");
      const statusClass = university.admissionStatus === "Open"
        ? "status-open"
        : university.admissionStatus === "Closing Soon"
          ? "status-soon"
          : "status-trending";
      status.className = `status-badge ${statusClass}`;
      status.textContent = university.admissionStatus === "Open"
        ? "Admissions Open"
        : university.admissionStatus || "Check admission status";

      const logoBox = document.createElement("span");
      logoBox.className = "uni-logo-box";
      const fallback = document.createElement("span");
      fallback.className = "uni-badge-text";
      fallback.textContent = initials(university);
      logoBox.append(fallback);

      if (university.logoUrl) {
        const image = document.createElement("img");
        image.src = university.logoUrl;
        image.alt = `${university.name} logo`;
        image.loading = "lazy";
        image.addEventListener("error", () => image.remove(), { once: true });
        logoBox.append(image);
      }

      const tier = document.createElement("span");
      tier.className = "uni-directory-tier";
      tier.textContent = university.tier;

      const name = document.createElement("span");
      name.className = "uni-card-name";
      name.textContent = university.shortName;

      const details = document.createElement("span");
      details.className = "uni-card-loc";
      const approvalSummary = university.approvals.length
        ? university.approvals.join(" · ")
        : "Approvals not recorded";
      details.textContent = `${university.mode} · ${approvalSummary}`;

      const programCount = document.createElement("span");
      programCount.className = "uni-card-loc";
      programCount.textContent = Number.isInteger(university.programCount)
        ? `${university.programCount} listed programs`
        : "Program count unverified";

      const action = document.createElement("span");
      action.className = "uni-card-btn";
      action.textContent = "View Programs →";

      card.append(status, logoBox, tier, name, details, programCount, action);
      directoryGrid.append(card);
    });

    directoryResults.textContent = `Showing ${visibleUniversities.length} of ${universities.length} directory entries`;
  }

  directoryFilters.forEach((filter) => {
    filter.addEventListener("click", () => {
      activeTier = filter.dataset.directoryTier;
      directoryFilters.forEach((button) => {
        button.setAttribute("aria-pressed", String(button === filter));
      });
      renderDirectory();
    });
  });
  directorySearch.addEventListener("input", renderDirectory);
  renderDirectory();

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => setTool(tab.dataset.toolTab, false));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const nextIndex = event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
      setTool(tabs[nextIndex].dataset.toolTab, true);
    });
  });
  document.querySelectorAll("[data-tool-target]").forEach((link) => {
    link.addEventListener("click", () => setTool(link.dataset.toolTarget, false));
  });

  const feeUniversity = document.getElementById("feeUniversity");
  const feeTuition = document.getElementById("feeTuition");
  const feeInputs = ["feeTuition", "feeAdmission", "feeExams", "feeOther"]
    .map((id) => document.getElementById(id));
  const feeDuration = document.getElementById("feeDuration");
  const feeTotalResult = document.getElementById("feeTotalResult");
  const feeMonthlyResult = document.getElementById("feeMonthlyResult");
  const feeDirectoryResult = document.getElementById("feeDirectoryResult");

  universityOptions(feeUniversity, universities[0].id);
  function updateFeeEstimate() {
    const university = selectedUniversity(feeUniversity);
    const hasFeeInputs = feeInputs.some((input) => input.value.trim() !== "");
    const total = feeInputs.reduce((sum, input) => sum + Math.max(0, Number(input.value) || 0), 0);
    const months = Math.max(1, Number(feeDuration.value) || 1);
    feeTotalResult.textContent = hasFeeInputs ? currency(total) : "Add fee values";
    feeMonthlyResult.textContent = hasFeeInputs ? currency(total / months) : "—";
    feeDirectoryResult.textContent = university.startingFee === null
      ? "Not published"
      : currency(university.startingFee);
  }
  feeUniversity.addEventListener("change", () => {
    const university = selectedUniversity(feeUniversity);
    feeTuition.value = university.startingFee === null ? "" : String(university.startingFee);
    updateFeeEstimate();
  });
  feeInputs.forEach((input) => input.addEventListener("input", updateFeeEstimate));
  feeDuration.addEventListener("input", updateFeeEstimate);
  updateFeeEstimate();

  const approvalUniversity = document.getElementById("approvalUniversity");
  const approvalType = document.getElementById("approvalType");
  const approvalResult = document.getElementById("approvalResult");
  universityOptions(approvalUniversity, universities[0].id);
  function updateApprovalResult() {
    const university = selectedUniversity(approvalUniversity);
    const record = approvalType.value;
    const found = university.approvals.some((approval) => approval.startsWith(record));
    approvalResult.dataset.state = found ? "listed" : "missing";
    approvalResult.textContent = found
      ? `${record} is listed in this directory for ${university.shortName} (${university.mode}, ${university.tier}). Confirm current program and intake details with the official source.`
      : `No ${record} entry is recorded here for ${university.shortName}. This is not proof of ineligibility; check the official regulator and university source.`;
  }
  approvalUniversity.addEventListener("change", updateApprovalResult);
  approvalType.addEventListener("change", updateApprovalResult);
  updateApprovalResult();

  const roiUniversity = document.getElementById("roiUniversity");
  const roiFee = document.getElementById("roiFee");
  const roiInterestRate = document.getElementById("roiInterestRate");
  const roiTenureMonths = document.getElementById("roiTenureMonths");
  const roiMonthlyUplift = document.getElementById("roiMonthlyUplift");
  const roiYears = document.getElementById("roiYears");
  universityOptions(roiUniversity, universities[0].id);
  function updateRoiEstimate() {
    const university = selectedUniversity(roiUniversity);
    const fee = Math.max(0, Number(roiFee.value) || 0);
    const annualRate = Math.max(0, Number(roiInterestRate.value) || 0);
    const tenureMonths = Math.max(1, Number(roiTenureMonths.value) || 1);
    const monthlyRate = annualRate / 1200;
    const monthlyUplift = Math.max(0, Number(roiMonthlyUplift.value) || 0);
    const years = Math.max(1, Number(roiYears.value) || 1);
    const monthlyEmi = monthlyRate === 0
      ? fee / tenureMonths
      : fee * monthlyRate * ((1 + monthlyRate) ** tenureMonths)
        / (((1 + monthlyRate) ** tenureMonths) - 1);
    document.getElementById("roiMonthlyResult").textContent = fee
      ? currency(monthlyEmi)
      : "Add a course fee";
    document.getElementById("roiPaybackResult").textContent = fee && monthlyUplift
      ? `${(fee / monthlyUplift).toFixed(1)} months`
      : "Add fee and uplift";
    document.getElementById("roiPercentResult").textContent = fee
      ? `${(((monthlyUplift * years * 12 - fee) / fee) * 100).toFixed(1)}%`
      : "Add a course fee";
    if (document.activeElement === roiUniversity) {
      roiFee.value = university.startingFee === null ? "" : String(university.startingFee);
    }
    roiFee.placeholder = university.startingFee === null ? "Enter a verified fee" : `Directory entry: ${university.startingFee}`;
  }
  roiUniversity.addEventListener("change", updateRoiEstimate);
  [roiFee, roiInterestRate, roiTenureMonths, roiMonthlyUplift, roiYears].forEach((input) => input.addEventListener("input", updateRoiEstimate));
  updateRoiEstimate();

  const compareUniversityA = document.getElementById("compareUniversityA");
  const compareUniversityB = document.getElementById("compareUniversityB");
  const compareHeadingA = document.getElementById("compareHeadingA");
  const compareHeadingB = document.getElementById("compareHeadingB");
  const compareRows = document.getElementById("compareRows");
  universityOptions(compareUniversityA, universities[0].id);
  universityOptions(compareUniversityB, universities[1].id);
  function updateComparison() {
    const a = selectedUniversity(compareUniversityA);
    const b = selectedUniversity(compareUniversityB);
    compareHeadingA.textContent = a.shortName;
    compareHeadingB.textContent = b.shortName;
    const values = [
      ["Directory tier", a.tier, b.tier],
      ["Study mode", a.mode, b.mode],
      ["Approvals recorded", a.approvals.join(", ") || "Not recorded", b.approvals.join(", ") || "Not recorded"],
      ["Program count", a.programCount === null ? "Unverified" : `${a.programCount} listed`, b.programCount === null ? "Unverified" : `${b.programCount} listed`],
      ["Starting fee", a.startingFee === null ? "Not published" : currency(a.startingFee), b.startingFee === null ? "Not published" : currency(b.startingFee)],
      ["Admission status", a.admissionStatus || "Not recorded", b.admissionStatus || "Not recorded"]
    ];
    compareRows.replaceChildren();
    values.forEach(([label, aValue, bValue]) => {
      const row = document.createElement("tr");
      [label, aValue, bValue].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      });
      compareRows.append(row);
    });
  }
  compareUniversityA.addEventListener("change", updateComparison);
  compareUniversityB.addEventListener("change", updateComparison);
  updateComparison();
})();
