const amountFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger'
});

export function setupSettlementTour({ dialog, open, close, download, openWorkspace }) {
  const get = selector => dialog.querySelector(selector);
  const body = get('.demo-body');
  const form = get('#demo-instruction');
  const amount = get('#tour-amount');
  const amountError = get('#demo-amount-error');
  const invoice = get('#demo-invoice');
  const next = get('#tour-next');
  const nextLabel = next.querySelector('span');
  const back = get('#tour-back');
  const monitor = get('.demo-monitor');
  const panels = [form, get('#demo-preflight'), get('#demo-result')];
  const steps = [...dialog.querySelectorAll('.demo-steps li')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let step = 0;
  let validAmount = amount.valueAsNumber;
  let invoiceReady = true;
  let phase = 0;
  let simulationTimer;

  form.noValidate = true;

  function currency() {
    return get('[name="tour-currency"]:checked').value;
  }

  function announce(message) {
    get('#demo-announcement').textContent = message;
  }

  function renderDraft() {
    if (amount.validity.valid) {
      validAmount = amount.valueAsNumber;
      amountError.hidden = true;
      amount.removeAttribute('aria-invalid');
    }
    const readout = get('#demo-readout-amount');
    readout.textContent = amount.validity.valid ? amountFormat.format(validAmount) : '—';
    readout.toggleAttribute('data-wide', readout.textContent.length > 11);
    dialog.querySelectorAll('[data-demo-currency]').forEach(element => { element.textContent = currency(); });
  }

  function renderStatus(state, status) {
    monitor.dataset.state = state;
    get('#demo-status').textContent = status;
  }

  // A step taller than the window scrolls, so the keyboard must be able to reach it.
  function renderReach() {
    body.tabIndex = body.scrollHeight > body.clientHeight ? 0 : -1;
  }

  function renderControls() {
    back.hidden = step === 0;
    next.type = step === 0 ? 'submit' : 'button';
    next.disabled = step === 2 && phase < 2;
    nextLabel.textContent = [
      'Run preflight',
      invoiceReady ? 'Simulate settlement' : 'Attach sample invoice',
      phase === 2 ? 'Explore workspace' : 'Simulating settlement'
    ][step];
  }

  function renderPreflight() {
    invoice.dataset.state = invoiceReady ? 'ready' : 'blocked';
    get('#demo-invoice-status').textContent = invoiceReady ? 'Ready' : 'Required';
    get('#demo-invoice-detail').textContent = invoiceReady ? 'Supplier invoice · INV-10482' : 'Attach the sample supplier invoice to continue';
    get('#demo-invoice-toggle').hidden = !invoiceReady;
    renderStatus(invoiceReady ? 'ready' : 'blocked', invoiceReady ? 'Ready to simulate' : 'Invoice required');
    renderControls();
    renderReach();
  }

  function renderResult() {
    const delivered = phase >= 1;
    const matched = phase === 2;
    get('[data-event="recorded"]').dataset.done = 'true';
    get('[data-event="delivered"]').dataset.done = String(delivered);
    get('[data-event="matched"]').dataset.done = String(matched);
    get('#demo-delivery-reference').textContent = delivered ? 'SIM-INR-10482 · Indian bank account' : 'Pending · Indian bank account';
    get('#demo-match-reference').textContent = matched ? 'INV-10482 · Matched' : 'Pending · INV-10482';
    get('#demo-receipt-actions').hidden = !matched;
    get('#demo-result-title').textContent = matched ? 'Settlement reconciled.' : 'Follow the settlement.';
    get('#demo-result-copy').textContent = matched
      ? 'The sample bank delivery matches the original supplier invoice.'
      : 'Watch the delivery record match the original invoice.';
    get('#demo-readout-label').textContent = delivered ? 'Delivered in simulation' : 'Recipient amount';
    renderStatus(matched ? 'complete' : 'routing', ['Simulating delivery', 'Matching invoice', 'Reconciled'][phase]);
    renderControls();
  }

  function focusStep() {
    body.scrollTop = 0;
    renderReach();
    panels[step].querySelector('h3').focus({ preventScroll: true });
  }

  function showStep(index) {
    clearTimeout(simulationTimer);
    step = index;
    panels.forEach((panel, i) => { panel.hidden = i !== step; });
    steps.forEach((item, i) => {
      item.classList.toggle('is-complete', i < step);
      if (i === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    announce('');
    renderDraft();
    get('#demo-readout-label').textContent = 'Recipient amount';
    if (step === 0) renderStatus('draft', 'Draft');
    if (step === 1) renderPreflight();
    if (step === 2) renderResult();
    renderControls();
    if (dialog.open) focusStep();
  }

  function finishSimulation() {
    phase = 2;
    renderResult();
    announce('Simulation complete. The sample INR delivery was recorded and matched to invoice INV-10482.');
  }

  function simulateSettlement() {
    phase = 0;
    showStep(2);
    if (reducedMotion.matches) {
      finishSimulation();
      return;
    }
    announce('Simulating INR delivery.');
    simulationTimer = setTimeout(() => {
      phase = 1;
      renderResult();
      announce('Sample delivery recorded. Matching the invoice.');
      simulationTimer = setTimeout(finishSimulation, 440);
    }, 480);
  }

  function updateInvoice(ready) {
    invoiceReady = ready;
    renderPreflight();
    announce(ready ? 'Sample invoice attached. Ready to simulate settlement.' : 'Invoice required. Attach the sample invoice to continue.');
  }

  form.addEventListener('input', renderDraft);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (step !== 0) return;
    if (!amount.validity.valid) {
      amount.setAttribute('aria-invalid', 'true');
      amountError.hidden = false;
      amount.focus();
      return;
    }
    showStep(1);
  });
  get('#demo-invoice-toggle').addEventListener('click', () => {
    updateInvoice(false);
    next.focus({ preventScroll: true });
  });
  next.addEventListener('click', () => {
    if (step === 1 && !invoiceReady) updateInvoice(true);
    else if (step === 1) simulateSettlement();
    else if (step === 2 && phase === 2) {
      close(dialog);
      openWorkspace();
    }
  });
  back.addEventListener('click', () => { if (step > 0) showStep(step - 1); });
  get('#demo-replay').addEventListener('click', () => showStep(0));
  get('#demo-receipt').addEventListener('click', () => {
    if (phase !== 2) return;
    const receipt = [
      'INRSETTLE — SAMPLE SETTLEMENT RECEIPT',
      'Simulation only. No funds moved.',
      '',
      'Settlement reference: DEMO-10482',
      'Recipient: Meridian Commerce',
      `Funding currency: ${currency()}`,
      `Delivery amount: ${amountFormat.format(validAmount)} INR`,
      'Delivery reference: SIM-INR-10482',
      'Invoice: INV-10482',
      'Reconciliation: Matched in simulation'
    ];
    download(receipt.join('\n'), 'INRSettle-DEMO-10482-sample-receipt.txt');
  });
  dialog.addEventListener('close', () => clearTimeout(simulationTimer));

  return (index = 0) => {
    if (!amount.validity.valid) amount.value = String(validAmount);
    invoiceReady = true;
    phase = 0;
    showStep(index);
    open(dialog);
    focusStep();
  };
}
