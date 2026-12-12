// Browser side. Works inside Pi Browser only.
(() => {
  const msg = document.getElementById('piMsg');
  const loginBtn = document.getElementById('piLoginBtn');
  const payBtns = document.querySelectorAll('[data-plan]');
  const say = (t) => { msg.textContent = t; };

  if (!window.Pi) return say('افتح التطبيق من Pi Browser');
  // Sandbox only when opened through sandbox.minepi.com; Pi Browser stays normal.
  let sandbox = document.referrer.startsWith('https://sandbox.minepi.com');
  try {
    if (sandbox) sessionStorage.setItem('pi_sandbox', '1');
    sandbox = sessionStorage.getItem('pi_sandbox') === '1';
  } catch (_) {}
  Pi.init({ version: '2.0', sandbox });

  async function post(url, body) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`${url} ${r.status}`);
    return r.json();
  }

  function finishOld(payment) {
    const txid = payment.transaction?.txid;
    if (txid) post('/api/pi/complete', { paymentId: payment.identifier, txid }).catch(console.error);
  }

  loginBtn.addEventListener('click', async () => {
    loginBtn.disabled = true;
    say('جاري تسجيل الدخول...');
    try {
      const auth = await Pi.authenticate(['username', 'payments'], finishOld);
      const user = await post('/api/me', { accessToken: auth.accessToken });
      try { localStorage.setItem('buna_session', user.session); } catch (_) {}
      say(`أهلاً ${user.username}`);
      payBtns.forEach((b) => { b.disabled = false; });
      // Trial or paid: go straight to the workspace.
      if (user.access.active) return window.location.assign('dashboard.html');
      say(`انتهت الفترة المجانية. اشترك للمتابعة يا ${user.username}`);
    } catch (e) {
      console.error(e);
      say('فشل تسجيل الدخول، حاول تاني');
      loginBtn.disabled = false;
    }
  });

  payBtns.forEach((btn) => btn.addEventListener('click', () => {
    const plan = btn.dataset.plan;
    Pi.createPayment(
      { amount: Number(btn.dataset.amount), memo: `buna ${plan}`, metadata: { plan } },
      {
        onReadyForServerApproval: (paymentId) =>
          post('/api/pi/approve', { paymentId }).catch(() => say('تعذر اعتماد الدفعة')),
        onReadyForServerCompletion: (paymentId, txid) =>
          post('/api/pi/complete', { paymentId, txid })
            .then(() => window.location.assign('dashboard.html'))
            .catch(() => say('الدفع تم لكن التسجيل فشل، سجل الدخول تاني')),
        onCancel: () => say('تم إلغاء الدفع'),
        onError: (e) => { console.error(e); say('حصل خطأ في الدفع'); },
      }
    );
  }));
})();
