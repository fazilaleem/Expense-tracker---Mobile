// Fake google.script.run for previewing the web app locally with demo data.
(function () {
  const now = new Date();
  const d = (daysAgo, h) => { const x = new Date(now); x.setDate(x.getDate() - daysAgo); x.setHours(h || 12, 15, 0, 0); return x.toISOString(); };
  const T = [];
  const add = (days, h, amount, category, merchant, bank, type) => T.push({ id: 'id' + T.length, date: d(days, h), amount, currency: 'BHD',
    type: type || 'expense', category, merchant, bank, account: '2021', source: 'sms', note: '', raw: '', review: 0, photo: '' });
  add(0, 9, 2.600, 'Shopping', 'Anwar Albahrain Phones', 'KFH'); add(0, 10, 2.132, 'Subscriptions', 'Apple', 'Al Salam Bank');
  add(0, 13, 4.250, 'Food & Dining', 'Talabat', 'KFH'); add(1, 19, 18.640, 'Groceries', 'Lulu Hypermarket', 'Al Salam Bank');
  add(1, 8, 1.500, 'Food & Dining', 'Costa Coffee', 'KFH'); add(2, 17, 12.000, 'Fuel', 'Bapco', 'KFH');
  add(3, 12, 45.300, 'Bills & Utilities', 'EWA', 'Al Salam Bank'); add(4, 20, 9.500, 'Entertainment', 'Cineco', 'KFH');
  add(5, 11, 50.000, 'Transfers', 'Unknown', 'Al Salam Bank'); add(6, 15, 7.200, 'Food & Dining', 'Shake Shack', 'KFH');
  add(8, 10, 23.900, 'Groceries', 'Alosra', 'KFH'); add(10, 18, 3.800, 'Transport', 'Careem', 'KFH');
  add(Math.max(0, now.getDate() - 1), 9, 850.000, 'Income', 'Salary', 'Al Salam Bank', 'income');
  for (let i = 0; i < 14; i++) add(now.getDate() + 2 + i * 2, 12, 5 + (i * 7) % 20, ['Groceries', 'Food & Dining', 'Transport', 'Shopping'][i % 4], 'Shop', 'KFH');
  const data = { currency: 'BHD', url: 'https://script.google.com/macros/s/AKfy…/exec', transactions: T,
    budgets: [{ id: 'b1', category: '', period: 'monthly', limit: 400, currency: 'BHD', warnAt: 0.8 },
              { id: 'b2', category: 'Food & Dining', period: 'weekly', limit: 15, currency: 'BHD', warnAt: 0.8 },
              { id: 'b3', category: 'Groceries', period: 'monthly', limit: 60, currency: 'BHD', warnAt: 0.8 },
              { id: 'b4', category: 'Subscriptions', period: 'yearly', limit: 60, currency: 'BHD', warnAt: 0.8 }],
    categories: [{ name: 'Family', icon: '👶', color: '#EC4899' }], builtins: PP.CATEGORIES };
  const api = {
    api_getData: () => JSON.parse(JSON.stringify(data)),
    api_parse: (k, text) => { const p = PP.parse(text, 'BHD'); if (!p) return null; p.category = PP.categorize(p.merchant, text, p.isIncome); p.bank = PP.detectBank(text); return p; },
    api_save: (k, e) => { if (e.id) Object.assign(data.transactions.find(t => t.id === e.id), e); else data.transactions.push(Object.assign({ id: 'n' + Date.now() }, e)); return e; },
    api_logSms: () => ({ status: 'logged', summary: 'Recorded' }), api_delete: () => true, api_saveBudget: b => b,
    api_deleteBudget: () => true, api_addCategory: () => true, api_deleteCategory: () => true, api_setCurrency: () => true,
    api_pinStatus: () => ({ enabled: false }), api_unlock: () => true, api_setPin: (k, p) => ({ enabled: !!p })
  };
  function runner(ok, fail) {
    return new Proxy({}, { get: (_, name) => {
      if (name === 'withSuccessHandler') return f => runner(f, fail);
      if (name === 'withFailureHandler') return f => runner(ok, f);
      return (...args) => setTimeout(() => { try { ok && ok(api[name](...args)); } catch (e) { fail && fail(e); } }, 30);
    } });
  }
  window.google = { script: { run: runner() } };
})();
