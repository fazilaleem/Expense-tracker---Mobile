/**
 * Pocket Pulse – Google Apps Script (single file).
 * 1. Open your Google Sheet ▸ Extensions ▸ Apps Script.
 * 2. Replace everything in Code.gs with this file and press Save.
 * 3. Select the function "setup" and press ▶ Run (allow the permissions).
 * 4. Deploy ▸ New deployment ▸ type: Web app ▸ Execute as: Me ▸ Who has access: Anyone ▸ Deploy.
 * 5. Open the Web app URL with ?k=YOUR_KEY (the key is shown in the execution log after setup).
 * Generated file – edit web/src/* in the repository and run "node web/build.js".
 */

/* Pocket Pulse – bank SMS parser (JavaScript port of the iOS TransactionParser,
 * Categorizer and BankDetector). Runs inside Google Apps Script and in Node for tests. */

var PP = (typeof PP !== 'undefined') ? PP : {};

(function (PP) {
  // ---------- Categories ----------
  PP.CATEGORIES = [
    { name: 'Food & Dining', short: 'Food', icon: '🍽️', color: '#F97316' },
    { name: 'Groceries', short: 'Groceries', icon: '🛒', color: '#16A34A' },
    { name: 'Transport', short: 'Transport', icon: '🚗', color: '#2563EB' },
    { name: 'Fuel', short: 'Fuel', icon: '⛽', color: '#B45309' },
    { name: 'Shopping', short: 'Shopping', icon: '🛍️', color: '#DB2777' },
    { name: 'Bills & Utilities', short: 'Bills', icon: '💡', color: '#CA8A04' },
    { name: 'Entertainment', short: 'Fun', icon: '🎬', color: '#7C3AED' },
    { name: 'Health', short: 'Health', icon: '🩺', color: '#DC2626' },
    { name: 'Travel', short: 'Travel', icon: '✈️', color: '#0891B2' },
    { name: 'Education', short: 'Education', icon: '📚', color: '#4F46E5' },
    { name: 'Subscriptions', short: 'Subs', icon: '🔁', color: '#0D9488' },
    { name: 'Transfers', short: 'Transfers', icon: '🔄', color: '#64748B' },
    { name: 'Cash Withdrawal', short: 'Cash', icon: '💵', color: '#65A30D' },
    { name: 'Income', short: 'Income', icon: '💰', color: '#059669' },
    { name: 'Other', short: 'Other', icon: '🏷️', color: '#78716C' }
  ];

  var KEYWORDS = [
    ['Subscriptions', ['netflix', 'spotify', 'apple.com', 'itunes', 'icloud', 'youtube', 'prime video', 'disney', 'hulu', 'osn',
      'shahid', 'anghami', 'chatgpt', 'openai', 'claude', 'adobe', 'microsoft', 'google storage', 'patreon']],
    ['Food & Dining', ['restaurant', 'cafe', 'coffee', 'starbucks', 'costa', 'tim hortons', 'mcdonald', 'kfc', 'burger', 'pizza',
      'domino', 'subway', 'swiggy', 'zomato', 'talabat', 'deliveroo', 'uber eats', 'ubereats', 'foodpanda', 'careem food',
      'doordash', 'grubhub', 'dunkin', 'shawarma', 'biryani', 'bakery', 'eatery', 'kitchen', 'grill', 'diner', 'noon food',
      'hardee', 'popeyes', 'chipotle', 'jahez', 'keeta']],
    ['Groceries', ['groceries', 'carrefour', 'lulu', 'spinneys', 'waitrose', 'tesco', 'sainsbury', 'asda', 'aldi', 'lidl', 'walmart',
      'costco', 'kroger', 'safeway', 'whole foods', 'trader joe', 'bigbasket', 'blinkit', 'zepto', 'instamart', 'dmart',
      'grocery', 'supermarket', 'hypermarket', 'choithrams', 'union coop', 'imtiaz', 'metro cash', 'al meera', 'panda',
      'danube', 'othaim', 'instashop', 'alosra', 'al osra', 'mega mart', 'jawad']],
    ['Fuel', ['petrol', 'fuel', 'adnoc', 'enoc', 'eppco', 'shell', 'bp ', 'chevron', 'exxon', 'texaco', 'indian oil', 'iocl',
      'hpcl', 'bpcl', 'pso', 'total energies', 'caltex', 'aramco', 'gas station', 'bapco', 'tatweer']],
    ['Transport', ['uber', 'careem', 'lyft', 'ola', 'rapido', 'bolt', 'taxi', 'cab', 'metro', 'rta', 'salik', 'nol', 'parking',
      'toll', 'fastag', 'transit', 'railway', 'irctc', 'bykea', 'indrive']],
    ['Travel', ['airline', 'airways', 'emirates', 'etihad', 'flydubai', 'air arabia', 'qatar airways', 'gulf air', 'indigo',
      'vistara', 'air india', 'pia', 'booking.com', 'agoda', 'expedia', 'airbnb', 'hotel', 'marriott', 'hilton', 'makemytrip',
      'skyscanner', 'trip.com', 'saudia']],
    ['Shopping', ['phones', 'mobile', 'electronics', 'amazon', 'noon', 'flipkart', 'myntra', 'ajio', 'shein', 'namshi', 'ikea',
      'zara', 'h&m', 'uniqlo', 'nike', 'adidas', 'apple store', 'sharaf dg', 'jumbo', 'croma', 'reliance digital', 'daraz',
      'ebay', 'etsy', 'aliexpress', 'temu', 'mall', 'centrepoint', 'max fashion', 'target', 'best buy', 'decathlon',
      'home centre', 'ace hardware', 'virgin megastore', 'jashanmal']],
    ['Bills & Utilities', ['dewa', 'sewa', 'fewa', 'addc', 'ewa', 'etisalat', 'e&', 'du ', 'airtel', 'jio', 'vodafone', 'vi ',
      'bsnl', 'ptcl', 'jazz', 'zong', 'telenor', 'ufone', 'stc', 'mobily', 'zain', 'ooredoo', 'batelco', 'electricity',
      'water', 'gas bill', 'internet', 'broadband', 'wifi', 'utility', 'bill pay', 'billdesk', 'recharge', 'postpaid',
      'prepaid', 'insurance', 'rent payment', 'house rent', 'k-electric', 'lesco']],
    ['Entertainment', ['cinema', 'vox', 'reel cinemas', 'pvr', 'inox', 'bookmyshow', 'ticketmaster', 'steam', 'playstation',
      'xbox', 'nintendo', 'game', 'concert', 'theme park', 'bowling', 'cineco']],
    ['Health', ['pharmacy', 'chemist', 'hospital', 'clinic', 'medical', 'doctor', 'dental', 'aster', 'boots', 'life pharmacy',
      'apollo', '1mg', 'pharmeasy', 'netmeds', 'lab', 'diagnostic', 'gym', 'fitness']],
    ['Education', ['school', 'college', 'university', 'udemy', 'coursera', 'tuition', 'academy', 'books', 'kindle',
      'bookstore', 'magrudy', 'library']],
    ['Cash Withdrawal', ['atm', 'cash withdrawal', 'withdrawn at', 'cash wdl', 'cwdl']],
    ['Transfers', ['iban', 'beneficiary', 'transfer', 'trf', 'neft', 'imps', 'rtgs', 'upi', 'sent to', 'remittance',
      'western union', 'wise', 'remitly', 'al ansari', 'lulu exchange', 'raast', 'ibft', 'fawri', 'benefitpay']]
  ];

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /** Keyword match with word boundaries ("ola" ≠ "coca-cola", "rent" ≠ "current"). */
  function kwMatch(keyword, hay) {
    var kw = keyword.trim();
    if (hay.indexOf(kw) < 0) return false;
    var re = new RegExp('(?<![a-z0-9])' + escapeRe(kw) + (kw.length < 6 ? '(?![a-z])' : ''));
    return re.test(hay);
  }
  PP.kwMatch = kwMatch;

  /** learned: optional {merchantLower: categoryName} map. */
  PP.categorize = function (merchant, text, isIncome, learned) {
    if (isIncome) return 'Income';
    var m = (merchant || '').toLowerCase().trim();
    if (m && learned && learned[m]) return learned[m];
    var hays = [m, (text || '').toLowerCase()];
    for (var h = 0; h < hays.length; h++) {
      if (!hays[h]) continue;
      for (var i = 0; i < KEYWORDS.length; i++) {
        var words = KEYWORDS[i][1];
        for (var j = 0; j < words.length; j++) if (kwMatch(words[j], hays[h])) return KEYWORDS[i][0];
      }
    }
    return 'Other';
  };

  // ---------- Banks ----------
  var BANKS = [
    ['Emirates NBD', ['emirates nbd', 'emiratesnbd'], ['enbd', 'emiratesnbd']],
    ['ADCB', ['adcb', 'abu dhabi commercial'], ['adcb', 'adcbalert']],
    ['First Abu Dhabi Bank', ['first abu dhabi', 'fab card', 'fab credit', 'fab debit'], ['fab', 'fabbank']],
    ['Mashreq', ['mashreq'], ['mashreq', 'mashreqbnk']],
    ['Dubai Islamic Bank', ['dubai islamic'], ['dib', 'diblive']],
    ['RAKBANK', ['rakbank', 'rak bank'], ['rakbank']],
    ['HDFC Bank', ['hdfc bank', 'hdfcbank'], ['hdfcbk', 'hdfc']],
    ['ICICI Bank', ['icici'], ['icicib', 'icici']],
    ['SBI', ['state bank of india', 'sbi card', 'sbi credit', 'sbi debit', 'your sbi'], ['sbiinb', 'sbipsg', 'sbicrd', 'sbi', 'cbssbi']],
    ['Axis Bank', ['axis bank'], ['axisbk', 'axis']],
    ['HBL', ['habib bank', 'hbl '], ['hbl']],
    ['Meezan Bank', ['meezan'], ['meezan']],
    ['Al Rajhi Bank', ['al rajhi', 'alrajhi'], ['alrajhi', 'rajhi']],
    ['SNB', ['saudi national bank', 'alahli'], ['snb', 'alahli']],
    ['QNB', ['qnb'], ['qnb']],
    ['NBK', ['national bank of kuwait'], ['nbk']],
    ['KFH', ['kuwait finance house', 'kfh'], ['kfh', 'kfhbh', 'kfhbahrain']],
    ['Al Salam Bank', ['al salam bank', 'alsalam bank', 'al-salam bank'], ['alsalam', 'alsalambank', 'alsalambh']],
    ['BBK', ['bank of bahrain and kuwait', 'bbk'], ['bbk']],
    ['NBB', ['national bank of bahrain', 'nbb'], ['nbb']],
    ['Ahli United Bank', ['ahli united'], ['aub', 'ahliunited']],
    ['Bahrain Islamic Bank', ['bahrain islamic', 'bisb'], ['bisb']],
    ['Khaleeji Bank', ['khaleeji'], ['khaleeji']],
    ['ila Bank', ['ila bank'], ['ilabank', 'ila']],
    ['Boubyan Bank', ['boubyan'], ['boubyan']],
    ['Gulf Bank', ['gulf bank'], ['gulfbank']],
    ['Burgan Bank', ['burgan'], ['burgan']],
    ['Warba Bank', ['warba'], ['warba']],
    ['HSBC', ['hsbc'], ['hsbc']],
    ['Standard Chartered', ['standard chartered', 'stanchart'], ['scb', 'stanchart']],
    ['Citibank', ['citibank', 'citi card'], ['citi', 'citibank']],
    ['Revolut', ['revolut'], ['revolut']],
    ['American Express', ['american express', 'amex'], ['amex']]
  ];

  function normalizeSender(sender) {
    if (!sender) return '';
    var s = String(sender).toLowerCase().trim();
    if (!/[a-z]/.test(s)) return '';
    var parts = s.split('-');
    if (parts.length >= 2) s = parts.reduce(function (a, b) { return b.length > a.length ? b : a; });
    return s.replace(/[^a-z0-9]/g, '');
  }

  PP.detectBank = function (text, sender) {
    var snd = normalizeSender(sender);
    var low = (text || '').toLowerCase();
    var i, b;
    if (snd) {
      for (i = 0; i < BANKS.length; i++) {
        b = BANKS[i];
        if (b[2].some(function (c) { return snd === c || snd.indexOf(c) === 0 || snd.slice(-c.length) === c; })) return b[0];
        if (b[1].some(function (p) { return snd.indexOf(p.replace(/ /g, '')) >= 0; })) return b[0];
      }
    }
    for (i = 0; i < BANKS.length; i++) {
      b = BANKS[i];
      if (b[1].some(function (p) { return kwMatch(p, low); })) return b[0];
    }
    return null;
  };

  PP.walletBank = function (card) {
    if (!card || !String(card).trim()) return null;
    if (/^[\d\s•*]+$/.test(card)) return null;
    return PP.detectBank(card, null) || String(card).trim();
  };

  // ---------- Parser ----------
  var DEBIT_WORDS = ['debited', 'debit', 'spent', 'purchase', 'purchased', 'paid', 'payment of', 'payment to', 'withdrawn',
    'withdrawal', 'charged', 'sent', 'transferred to', 'trf to', 'used at', 'used for', 'using your', 'trx',
    'has been debited', 'txn of', 'transaction of', 'pos ', 'deducted', 'dr.'];
  var CREDIT_WORDS = ['credited', 'received', 'refund', 'refunded', 'deposited', 'cashback', 'reversed', 'reversal',
    'added to your', 'cr.'];
  var OUTGOING = ['credited to beneficiary', 'credited to the beneficiary', 'credited to iban', 'credited to the iban',
    "credited to beneficiary's", 'to beneficiary iban', 'credited to a/c of', 'credited to account of',
    'transferred to', 'sent to', 'paid to'];
  var BLOCKERS = ['otp', 'one time password', 'one-time password', 'verification code', 'do not share', 'will be debited',
    'is due', 'due date', 'minimum amount due', 'payment due', 'request money', 'has requested', 'requested money',
    'e-mandate', 'auto-pay scheduled', 'statement is ready', 'statement generated'];
  var PROMO = ['% off', 'offer', 'discount', 'win ', 'cashback upto', 'shop now', 'click', 'http'];

  PP.direction = function (lower) {
    if (OUTGOING.some(function (p) { return lower.indexOf(p) >= 0; })) return 'debit';
    function first(words) {
      var best = -1;
      words.forEach(function (w) { var i = lower.indexOf(w); if (i >= 0 && (best < 0 || i < best)) best = i; });
      return best;
    }
    var d = first(DEBIT_WORDS), c = first(CREDIT_WORDS);
    if (d >= 0 && c >= 0) return d <= c ? 'debit' : 'credit';
    if (d >= 0) return 'debit';
    if (c >= 0) return 'credit';
    return null;
  };

  var TOKENS = [['US$', 'USD'], ['USD', 'USD'], ['INR', 'INR'], ['Rs.', 'INR'], ['Rs', 'INR'], ['₹', 'INR'],
    ['AED', 'AED'], ['Dhs.', 'AED'], ['Dhs', 'AED'], ['Dh.', 'AED'], ['Dh', 'AED'],
    ['PKR', 'PKR'], ['SAR', 'SAR'], ['QAR', 'QAR'], ['OMR', 'OMR'], ['KWD', 'KWD'], ['BHD', 'BHD'],
    ['BD', 'BHD'], ['KD', 'KWD'], ['QR', 'QAR'], ['RO', 'OMR'],
    ['EUR', 'EUR'], ['€', 'EUR'], ['GBP', 'GBP'], ['£', 'GBP'], ['CAD', 'CAD'], ['AUD', 'AUD'],
    ['SGD', 'SGD'], ['MYR', 'MYR'], ['RM', 'MYR'], ['JPY', 'JPY'], ['¥', 'JPY'], ['EGP', 'EGP'], ['$', null]];
  var CUR_ALT = TOKENS.map(function (t) { return escapeRe(t[0]); }).join('|');
  var NUM = '[0-9]{1,3}(?:,[0-9]{2,3})*(?:\\.[0-9]{1,3})?|[0-9]+(?:\\.[0-9]{1,3}|,[0-9]{1,2})?';
  var RE_CUR_FIRST = new RegExp('(?<![A-Za-z])(' + CUR_ALT + ')\\s*(' + NUM + ')(?![0-9])', 'gi');
  var RE_AMT_FIRST = new RegExp('(?<![0-9.,])(' + NUM + ')\\s?(' + CUR_ALT + ')(?![A-Za-z])', 'gi');
  var RE_KEYWORD_AMT = new RegExp('(?:debited|credited|spent|paid|charged|withdrawn|amount|amt)\\s*(?:by|with|of|for|:)?\\s*(' + NUM + ')(?![0-9])', 'i');

  PP.number = function (raw) {
    var s = String(raw).trim();
    if (!s) return null;
    if (s.indexOf('.') < 0 && /^\d{1,3},\d\d$/.test(s)) s = s.replace(',', '.');
    else s = s.replace(/,/g, '');
    var v = parseFloat(s);
    return isNaN(v) ? null : v;
  };

  function resolveToken(tok, def) {
    var t = tok.toLowerCase();
    for (var i = 0; i < TOKENS.length; i++) if (TOKENS[i][0].toLowerCase() === t && TOKENS[i][1]) return TOKENS[i][1];
    return ['USD', 'CAD', 'AUD', 'SGD', 'NZD', 'HKD'].indexOf(def) >= 0 ? def : 'USD';
  }

  PP.extractAmount = function (text, def, skipBalance) {
    var cands = [], m;
    RE_CUR_FIRST.lastIndex = 0;
    while ((m = RE_CUR_FIRST.exec(text))) cands.push({ loc: m.index, v: PP.number(m[2]), tok: m[1] });
    RE_AMT_FIRST.lastIndex = 0;
    while ((m = RE_AMT_FIRST.exec(text))) cands.push({ loc: m.index, v: PP.number(m[1]), tok: m[2] });
    cands.sort(function (a, b) { return a.loc - b.loc; });
    var lower = text.toLowerCase();
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (!(c.v > 0)) continue;
      if (!skipBalance) {
        var ctx = lower.slice(Math.max(0, c.loc - 28), c.loc);
        if (['bal', 'balance', 'limit', 'avl', 'available', 'outstanding'].some(function (w) { return ctx.indexOf(w) >= 0; })) continue;
      }
      return { value: c.v, currency: resolveToken(c.tok, def), hadCurrency: true };
    }
    var k = RE_KEYWORD_AMT.exec(text);
    if (k) { var v = PP.number(k[1]); if (v > 0) return { value: v, currency: def, hadCurrency: false }; }
    return null;
  };

  var STOP = '(?=\\s+(?:on|via|using|with|ref|refno|ref no|for|from|dated|date|avl|avail|available|bal|balance|txn|transaction|card|a/c|upi|by|is|has|at)\\b|\\s+\\d{1,2}[-/.]\\d{1,2}|[.,;:!()\\n]\\s|[;!()\\n]|\\.$|,|$)';
  var NAME = "([A-Za-z0-9][A-Za-z0-9&'*@._\\-/ ]{1,45}?)";
  var DEBIT_PATTERNS = [
    '\\b(?:at|@)\\s+' + NAME + STOP,
    '\\b(?:to\\s+vpa|vpa|paid\\s+to|payment\\s+to|transfer(?:red)?\\s+to|trf\\s+to|sent\\s+to|towards|to)\\s+' + NAME + STOP,
    '\\binfo[:\\-\\s]+' + NAME + STOP,
    '\\bon\\s+' + NAME + '(?=\\s+(?:on|using|with|via)\\b)',
    '\\bfrom\\s+' + NAME + STOP
  ].map(function (p) { return new RegExp(p, 'gi'); });
  var CREDIT_PATTERNS = [
    '\\b(?:from|by)\\s+(?:vpa\\s+)?' + NAME + STOP,
    '\\binfo[:\\-\\s]+' + NAME + STOP
  ].map(function (p) { return new RegExp(p, 'gi'); });

  var BRANDS = [['apple.com', 'Apple'], ['itunes', 'Apple'], ['netflix', 'Netflix'], ['spotify', 'Spotify'],
    ['amazon', 'Amazon'], ['amzn', 'Amazon'], ['google', 'Google'], ['youtube', 'YouTube'], ['microsoft', 'Microsoft'],
    ['openai', 'OpenAI'], ['anthropic', 'Anthropic'], ['uber', 'Uber'], ['careem', 'Careem'], ['talabat', 'Talabat'],
    ['noon.com', 'Noon'], ['paypal', 'PayPal'], ['starbucks', 'Starbucks'], ['mcdonald', "McDonald's"], ['kfc', 'KFC'],
    ['lulu', 'Lulu']];

  function titleCase(s) { return s.toLowerCase().replace(/(^|[\s/.\-&'])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); }

  function clean(s) {
    var out = s.replace(/^[\s.\-*:/]+|[\s.\-*:/]+$/g, '');
    if (out.indexOf('@') >= 0 && out.indexOf(' ') < 0) out = out.split('@')[0];
    out = out.split(/\s+/).join(' ');
    if (/[.*/]/.test(out)) {
      var low = out.toLowerCase();
      for (var i = 0; i < BRANDS.length; i++) if (low.indexOf(BRANDS[i][0]) >= 0) return BRANDS[i][1];
    }
    out = out.replace(/\s+[A-Z]{2}$/, '').replace(/\/bill\b/i, '');
    if (out === out.toUpperCase() && out.length > 3) out = titleCase(out);
    return out;
  }

  var BANNED = ['your', 'you', 'a/c', 'ac ', 'acct', 'account', 'card', 'the', 'be', 'us', 'avoid', 'call', 'sms', 'block',
    'report', 'dispute', 'customer', 'bank', 'self'];
  function plausible(s) {
    var l = s.toLowerCase();
    if (s.length < 2 || !/[a-z]/i.test(s)) return false;
    if (l.indexOf('beneficiary') === 0 || l.indexOf('iban') === 0) return false;
    if (BANNED.some(function (b) { return l === b || l.indexOf(b + ' ') === 0; })) return false;
    if (/^[x*]+\d+$/.test(l)) return false;
    return true;
  }

  PP.extractMerchant = function (text, isIncome) {
    var pats = isIncome ? CREDIT_PATTERNS : DEBIT_PATTERNS;
    for (var i = 0; i < pats.length; i++) {
      var re = pats[i], m;
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        var c = clean(m[1]);
        if (plausible(c)) return c;
      }
    }
    return null;
  };

  var ACCOUNT_PATTERNS = [
    /(?:card|a\/c|acct|account|ac)\s*(?:no\.?|number|ending|ending\s+(?:with|in)|ending:)?\s*[:#]?\s*[xX*•.]*\s*(\d{3,4})\b/i,
    /[xX*•]{2,}\s?(\d{3,4})\b/
  ];
  PP.extractAccount = function (text) {
    for (var i = 0; i < ACCOUNT_PATTERNS.length; i++) {
      var m = ACCOUNT_PATTERNS[i].exec(text);
      if (m) return m[1];
    }
    return null;
  };

  /** Full parse. Returns null for non-transactions (OTP, promos, reminders…). */
  PP.parse = function (raw, def) {
    def = def || 'BHD';
    var text = String(raw || '').replace(/ /g, ' ').replace(/\n/g, ' ').replace(/\s{2,}/g, ' ');
    var lower = text.toLowerCase();
    if (BLOCKERS.some(function (b) { return lower.indexOf(b) >= 0; })) return null;
    var money = PP.extractAmount(text, def, false);
    if (!money) return null;
    var dir = PP.direction(lower);
    if (!dir && !money.hadCurrency) return null;
    if (!dir && PROMO.some(function (p) { return lower.indexOf(p) >= 0; })) return null;
    var isIncome = dir === 'credit';
    var merchant = PP.extractMerchant(text, isIncome);
    var conf = 0.4 + (money.hadCurrency ? 0.2 : 0) + (dir ? 0.2 : 0) + (merchant ? 0.2 : 0);
    return {
      amount: money.value, currency: money.currency, merchant: merchant,
      account: PP.extractAccount(text), isIncome: isIncome, confidence: Math.min(conf, 1)
    };
  };

  /** Amount string from Apple Wallet ("BHD 2.500", "2.500"). */
  PP.parseAmountString = function (s, def) {
    var m = PP.extractAmount(String(s), def, true);
    if (m) return { value: m.value, currency: m.currency };
    var v = PP.number(String(s).replace(/[^0-9.,]/g, ''));
    return v ? { value: v, currency: def } : null;
  };
})(PP);

if (typeof module !== 'undefined') module.exports = PP;


/* Pocket Pulse – Google Apps Script backend.
 * Stores everything in the Google Sheet this script is attached to.
 *
 *   doPost  ← iPhone Shortcuts (bank SMS / Apple Pay) and the Android app
 *   doGet   → the Pocket Pulse web app (HTML) or JSON for the Android app
 *
 * Every request must carry the secret key created by setup(). */

var SHEETS = {
  tx: { name: 'Transactions', cols: ['id', 'date', 'amount', 'currency', 'type', 'category', 'merchant', 'bank', 'account',
    'source', 'note', 'raw', 'review', 'created', 'photo', 'series'] },
  budgets: { name: 'Budgets', cols: ['id', 'category', 'period', 'limit', 'currency', 'start', 'end', 'warnAt', 'created'] },
  categories: { name: 'Categories', cols: ['name', 'icon', 'color'] },
  rules: { name: 'Rules', cols: ['merchant', 'category'] },
  alerts: { name: 'Alerts', cols: ['id', 'time', 'title', 'body', 'kind', 'ref'] }
};

// ---------- Setup ----------

/** Run once from the Apps Script editor (▶ Run ▸ setup). */
function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (k) {
    var def = SHEETS[k];
    var sh = ss.getSheetByName(def.name) || ss.insertSheet(def.name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(def.cols);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, def.cols.length).setFontWeight('bold').setBackground('#D1FAE5');
    }
  });
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('KEY')) props.setProperty('KEY', Utilities.getUuid().replace(/-/g, ''));
  if (!props.getProperty('CURRENCY')) props.setProperty('CURRENCY', 'BHD');
  var def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  Logger.log('Secret key: ' + props.getProperty('KEY'));
  Logger.log('Now: Deploy ▸ New deployment ▸ Web app ▸ Execute as: Me ▸ Who has access: Anyone ▸ Deploy.');
  Logger.log('Then open:  <web app URL>?k=' + props.getProperty('KEY'));
}

function key_() { return PropertiesService.getScriptProperties().getProperty('KEY'); }
function currency_() { return PropertiesService.getScriptProperties().getProperty('CURRENCY') || 'BHD'; }
function checkKey_(k) {
  if (!k || k !== key_()) throw new Error('Invalid or missing key. Run setup() and use the URL with ?k=…');
}

// ---------- PIN lock for the web app ----------
// The PIN guards everything the web page reads or changes. Shortcut / Wallet posts and the Android
// notification check (action=since) keep working with the key alone. Only a salted hash is stored.

var PIN_MAX_TRIES = 5, PIN_LOCK_MS = 5 * 60 * 1000;

function pinHash_(pin, salt) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin, Utilities.Charset.UTF_8));
}
function pinEnabled_() { return !!PropertiesService.getScriptProperties().getProperty('PIN_HASH'); }
function checkPin_(pin) {
  var props = PropertiesService.getScriptProperties();
  var hash = props.getProperty('PIN_HASH');
  if (!hash) return;
  var until = Number(props.getProperty('PIN_LOCK_UNTIL') || 0);
  if (until > Date.now()) throw new Error('PIN_LOCKED: Too many wrong PINs. Try again in ' + Math.ceil((until - Date.now()) / 60000) + ' min.');
  if (pin === undefined || pin === null || pin === '') throw new Error('PIN_REQUIRED: Enter your PIN.');
  if (pinHash_(String(pin), props.getProperty('PIN_SALT')) === hash) {
    if (props.getProperty('PIN_FAILS')) props.setProperty('PIN_FAILS', '0');
    return;
  }
  var fails = Number(props.getProperty('PIN_FAILS') || 0) + 1;
  if (fails >= PIN_MAX_TRIES) { props.setProperty('PIN_LOCK_UNTIL', String(Date.now() + PIN_LOCK_MS)); fails = 0; }
  props.setProperty('PIN_FAILS', String(fails));
  throw new Error('PIN_WRONG: Wrong PIN.' + (fails ? ' ' + (PIN_MAX_TRIES - fails) + ' tries left.' : ' Locked for 5 min.'));
}

/** Forgot the PIN? Run this from the Apps Script editor (▶ Run ▸ resetPin) to remove it. */
function resetPin() {
  var props = PropertiesService.getScriptProperties();
  ['PIN_HASH', 'PIN_SALT', 'PIN_FAILS', 'PIN_LOCK_UNTIL'].forEach(function (p) { props.deleteProperty(p); });
  Logger.log('PIN removed. Open the web app and set a new one in Settings ▸ PIN lock.');
}

// ---------- HTTP ----------

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    checkKey_(p.k);
  } catch (err) {
    return HtmlService.createHtmlOutput('<h2 style="font-family:sans-serif">Pocket Pulse</h2><p style="font-family:sans-serif">' +
      'This link needs your secret key. Use the full link from setup (…/exec?k=…).</p>').setTitle('Pocket Pulse');
  }
  if (p.action === 'data') {
    try { checkPin_(p.pin); } catch (err) { return json_({ ok: false, error: String(err.message) }); }
    return json_(api_getData(p.k));
  }
  if (p.action === 'since') return json_(api_since(p.k, Number(p.t || 0)));
  if (p.action === 'ping') return json_({ ok: true, currency: currency_() });
  var safeKey = String(p.k).replace(/[^A-Za-z0-9]/g, '');
  var apiUrl = ScriptApp.getService().getUrl();
  return HtmlService.createHtmlOutput(PAGE_HTML
      .replace('__PP_KEY__', function () { return safeKey; })
      .replace('__PP_URL__', function () { return apiUrl; }))
    .setTitle('Pocket Pulse')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  var body = {};
  try {
    if (e && e.postData && e.postData.contents) {
      try { body = JSON.parse(e.postData.contents); } catch (x) { body = {}; }
    }
    var p = (e && e.parameter) || {};
    Object.keys(p).forEach(function (k) { if (body[k] === undefined) body[k] = p[k]; });
    checkKey_(body.k);
    // Web app / Android calls: {k, fn, args}
    if (body.fn) {
      if (API_FUNCTIONS.indexOf(body.fn) < 0) throw new Error('Unknown function ' + body.fn);
      if (body.fn !== 'api_pinStatus') checkPin_(body.pin);
      var args = [body.k].concat(body.args || []);
      var fn = (typeof globalThis !== "undefined" ? globalThis : this)[body.fn];
      return json_({ ok: true, result: fn.apply(null, args) });
    }
    var kind = String(body.kind || (body.amount && !body.text ? 'wallet' : 'sms')).toLowerCase();
    var result;
    if (kind === 'wallet') result = logWallet_(body);
    else if (kind === 'manual') result = { status: 'logged', entry: api_save(body.k, body.entry || body) };
    else result = logSms_(body);
    return json_(result);
  } catch (err) {
    var msg = String(err && err.message || err);
    return json_(body.fn ? { ok: false, error: msg } : { status: 'error', summary: msg });
  }
}

/** Functions the web app may call through doPost. */
var API_FUNCTIONS = ['api_getData', 'api_since', 'api_save', 'api_delete', 'api_parse', 'api_logSms', 'api_saveBudget',
  'api_deleteBudget', 'api_addCategory', 'api_deleteCategory', 'api_setCurrency', 'api_uploadPhoto',
  'api_pinStatus', 'api_unlock', 'api_setPin', 'api_deleteSeries', 'api_import', 'api_exportCsv'];

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Sheet helpers ----------

function sheet_(k) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEETS[k].name);
  if (!sh) { setup(); sh = ss.getSheetByName(SHEETS[k].name); }
  // Add header cells for columns introduced by newer versions (e.g. "series").
  var cols = SHEETS[k].cols, head = sh.getRange(1, 1, 1, cols.length).getValues()[0];
  if (head[cols.length - 1] !== cols[cols.length - 1]) sh.getRange(1, 1, 1, cols.length).setValues([cols]);
  return sh;
}

function readAll_(k) {
  var sh = sheet_(k);
  var cols = SHEETS[k].cols;
  var n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, cols.length).getValues().map(function (r, i) {
    var o = { _row: i + 2 };
    cols.forEach(function (c, j) { o[c] = r[j] instanceof Date ? r[j].toISOString() : r[j]; });
    return o;
  });
}

function rowOf_(k, obj) { return SHEETS[k].cols.map(function (c) { return obj[c] === undefined || obj[c] === null ? '' : obj[c]; }); }

function findRow_(k, id) {
  var rows = readAll_(k);
  for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(id)) return rows[i];
  return null;
}

function learnedRules_() {
  var map = {};
  readAll_('rules').forEach(function (r) { if (r.merchant) map[String(r.merchant).toLowerCase()] = r.category; });
  return map;
}

function learn_(merchant, category) {
  var m = String(merchant || '').toLowerCase().trim();
  if (!m || m === 'unknown' || !category || category === 'Other' || category === 'Income') return;
  var sh = sheet_('rules');
  var rows = readAll_('rules');
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].merchant).toLowerCase() === m) { sh.getRange(rows[i]._row, 2).setValue(category); return; }
  }
  sh.appendRow([m, category]);
}

// ---------- Recording ----------

function logSms_(b) {
  var text = String(b.text || b.message || '').trim();
  if (!text) return { status: 'ignored', summary: 'No message text (normal when the Shortcut is run by hand).' };
  var cur = currency_();
  var parsed = PP.parse(text, cur);
  if (!parsed) return { status: 'ignored', summary: 'Not a transaction (no amount, OTP, promo or reminder).' };
  var recordAs = String(b.recordAs || 'auto').toLowerCase();
  if (recordAs === 'expense') parsed.isIncome = false;
  if (recordAs === 'income') parsed.isIncome = true;
  var category = PP.categorize(parsed.merchant, text, parsed.isIncome, learnedRules_());
  var bank = (b.bank && String(b.bank).trim()) || PP.detectBank(text, b.sender) || '';
  return record_({
    amount: parsed.amount, currency: parsed.currency, type: parsed.isIncome ? 'income' : 'expense',
    category: category, merchant: parsed.merchant || 'Unknown', bank: bank, account: parsed.account || '',
    source: 'sms', raw: text, review: parsed.confidence < 0.6 ? 1 : 0
  });
}

function logWallet_(b) {
  var cur = currency_();
  var money = PP.parseAmountString(String(b.amount || ''), cur);
  if (!money || !(money.value > 0)) return { status: 'ignored', summary: 'No amount from the Wallet trigger.' };
  var merchant = String(b.merchant || '').trim();
  var card = String(b.card || '').trim();
  return record_({
    amount: money.value, currency: money.currency, type: 'expense',
    category: PP.categorize(merchant, null, false, learnedRules_()), merchant: merchant || 'Unknown',
    bank: (b.bank && String(b.bank).trim()) || PP.walletBank(card) || '',
    account: (card.match(/(\d{4})(?!.*\d)/) || [])[1] || '', source: 'wallet',
    raw: 'Wallet: ' + b.amount + ' at ' + (merchant || '?') + (card ? ' – ' + card : ''), review: merchant ? 0 : 1
  });
}

/** Insert with duplicate merging (Wallet + SMS for the same purchase, or one SMS caught by two automations). */
function record_(entry) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var now = new Date();
    var rows = readAll_('tx');
    var dup = null;
    for (var i = rows.length - 1; i >= 0 && i >= rows.length - 50; i--) {
      var r = rows[i];
      var dt = Math.abs(now - new Date(r.date));
      if (dt <= 15 * 60 * 1000 && Math.abs(Number(r.amount) - entry.amount) < 0.0005 && r.currency === entry.currency &&
          (r.type === entry.type || (r.type === 'transfer' && r.raw === entry.raw)) &&
          (r.source !== entry.source || r.raw === entry.raw)) { dup = r; break; }
    }
    if (dup) {
      var sh = sheet_('tx');
      if ((!dup.bank) && entry.bank) sh.getRange(dup._row, SHEETS.tx.cols.indexOf('bank') + 1).setValue(entry.bank);
      if ((dup.merchant === 'Unknown' || !dup.merchant) && entry.merchant !== 'Unknown')
        sh.getRange(dup._row, SHEETS.tx.cols.indexOf('merchant') + 1).setValue(entry.merchant);
      return { status: 'merged', summary: fmt_(entry.amount, entry.currency) + ' was already recorded – merged.', entry: dup };
    }
    entry.id = Utilities.getUuid();
    entry.date = entry.date || now.toISOString();
    entry.created = now.toISOString();

    // Money moved between your own accounts: the out-going and in-coming legs become one internal transfer.
    var leg = findTransferLeg_(entry, rows);
    if (leg) {
      var out = entry.type === 'expense' ? entry : leg, inn = entry.type === 'expense' ? leg : entry;
      markTransfer_(leg);
      entry.type = 'transfer';
      entry.category = 'Transfers';
      sheet_('tx').appendRow(rowOf_('tx', entry));
      pushAlert_('tx', '⇄ ' + fmt_(entry.amount, entry.currency) + ' · Transfer',
        (out.bank || '?') + ' → ' + (inn.bank || '?'), entry.id);
      return { status: 'logged', entry: entry,
        summary: 'Internal transfer ' + fmt_(entry.amount, entry.currency) + ' ' + (out.bank || '') + ' → ' + (inn.bank || '') +
          ' (not counted as income or expense)' };
    }

    sheet_('tx').appendRow(rowOf_('tx', entry));
    pushAlert_('tx', (entry.type === 'income' ? '+' : '−') + fmt_(entry.amount, entry.currency) + ' · ' + entry.category,
      [entry.merchant !== 'Unknown' ? entry.merchant : '', entry.bank].filter(String).join(' · ') || entry.source, entry.id);
    checkBudgets_(entry);
    return {
      status: 'logged', entry: entry,
      summary: 'Recorded ' + fmt_(entry.amount, entry.currency) + ' · ' + entry.category +
        (entry.merchant !== 'Unknown' ? ' · ' + entry.merchant : '')
    };
  } finally {
    lock.releaseLock();
  }
}

// ---------- Internal transfers ----------

var TRANSFER_WINDOW_MS = 15 * 60 * 1000;

function transferLike_(t) {
  return t.category === 'Transfers' ||
    /\b(transfer(?:red)?|trf|iban|fawri\+?|fawateer|benefit ?pay|beneficiary|own account|between accounts)\b/i.test(String(t.raw || ''));
}

/** Same amount & currency, one expense + one income, within 15 minutes, different (or unknown) banks, and transfer-like. */
function isTransferPair_(a, b) {
  var types = [a.type, b.type].sort().join('/');
  if (types !== 'expense/income') return false;
  if (a.currency !== b.currency || Math.abs(Number(a.amount) - Number(b.amount)) >= 0.0005) return false;
  if (Math.abs(new Date(a.date) - new Date(b.date)) > TRANSFER_WINDOW_MS) return false;
  if (a.bank && b.bank && String(a.bank).toLowerCase() === String(b.bank).toLowerCase()) return false;
  return transferLike_(a) || transferLike_(b);
}

function findTransferLeg_(entry, rows) {
  for (var i = rows.length - 1; i >= 0 && i >= rows.length - 50; i--) {
    if (isTransferPair_(entry, rows[i])) return rows[i];
  }
  return null;
}

function markTransfer_(row) {
  var sh = sheet_('tx');
  sh.getRange(row._row, SHEETS.tx.cols.indexOf('type') + 1).setValue('transfer');
  sh.getRange(row._row, SHEETS.tx.cols.indexOf('category') + 1).setValue('Transfers');
  row.type = 'transfer';
  row.category = 'Transfers';
}

/** Re-scan everything recorded so far and turn matching out/in pairs into internal transfers. Safe to run any time. */
function fixTransfers() {
  var rows = readAll_('tx').sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
  var fixed = 0;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].type === 'transfer') continue;
    for (var j = i + 1; j < rows.length && new Date(rows[j].date) - new Date(rows[i].date) <= TRANSFER_WINDOW_MS; j++) {
      if (rows[j].type !== 'transfer' && isTransferPair_(rows[i], rows[j])) {
        markTransfer_(rows[i]); markTransfer_(rows[j]); fixed++; break;
      }
    }
  }
  Logger.log('Internal transfers found: ' + fixed);
  return fixed;
}

function fmt_(v, cur) {
  var d = (cur === 'BHD' || cur === 'KWD' || cur === 'OMR') ? 3 : (cur === 'JPY' ? 0 : 2);
  return cur + ' ' + Number(v).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// ---------- Alerts (polled by the Android app for notifications) ----------

function pushAlert_(kind, title, body, ref) {
  var sh = sheet_('alerts');
  sh.appendRow([Utilities.getUuid(), new Date().toISOString(), title, body, kind, ref || '']);
  var extra = sh.getLastRow() - 1 - 300;          // keep the last 300
  if (extra > 0) sh.deleteRows(2, extra);
}

// ---------- Budgets ----------

function budgetInterval_(b, at) {
  at = at || new Date();
  var s, e;
  switch (b.period) {
    case 'daily': s = new Date(at.getFullYear(), at.getMonth(), at.getDate()); e = new Date(s); e.setDate(e.getDate() + 1); break;
    case 'weekly':
      s = new Date(at.getFullYear(), at.getMonth(), at.getDate() - ((at.getDay() + 6) % 7)); // Monday
      e = new Date(s); e.setDate(e.getDate() + 7); break;
    case 'yearly': s = new Date(at.getFullYear(), 0, 1); e = new Date(at.getFullYear() + 1, 0, 1); break;
    case 'custom':
      s = new Date(b.start); e = new Date(b.end); e.setDate(e.getDate() + 1); break;
    default: s = new Date(at.getFullYear(), at.getMonth(), 1); e = new Date(at.getFullYear(), at.getMonth() + 1, 1);
  }
  return { start: s, end: e };
}

function checkBudgets_(entry) {
  if (entry.type !== 'expense') return;
  var budgets = readAll_('budgets');
  if (!budgets.length) return;
  var txs = readAll_('tx');
  var props = PropertiesService.getScriptProperties();
  budgets.forEach(function (b) {
    if (b.category && b.category !== entry.category) return;
    if ((b.currency || currency_()) !== entry.currency) return;
    var iv = budgetInterval_(b);
    var spent = txs.filter(function (t) {
      var d = new Date(t.date);
      return t.type === 'expense' && t.currency === entry.currency && d >= iv.start && d < iv.end &&
        (!b.category || t.category === b.category) && String(t.id) !== String(entry.id);
    }).reduce(function (a, t) { return a + Number(t.amount); }, 0) +
      (new Date(entry.date || Date.now()) >= iv.start && new Date(entry.date || Date.now()) < iv.end ? Number(entry.amount) : 0);
    var ratio = spent / Number(b.limit || 1);
    var warn = Number(b.warnAt || 0.8);
    var key = 'alert-' + b.id + '-' + iv.start.getTime();
    var level = ratio >= 1 ? 'over' : ratio >= warn ? 'warn' : '';
    if (!level || props.getProperty(key) === 'over' || props.getProperty(key) === level) return;
    props.setProperty(key, level);
    var name = b.category || 'Overall';
    pushAlert_('budget', level === 'over' ? name + ' budget exceeded' : name + ' budget ' + Math.round(ratio * 100) + '% used',
      level === 'over' ? 'Over by ' + fmt_(spent - b.limit, entry.currency)
        : fmt_(b.limit - spent, entry.currency) + ' left', b.id);
  });
}

// ---------- API for the web app (google.script.run) and the Android app ----------

function api_getData(k) {
  checkKey_(k);
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TRANSFER_FIX_V1')) {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { fixTransfers(); props.setProperty('TRANSFER_FIX_V1', '1'); } finally { lock.releaseLock(); }
  }
  return {
    currency: currency_(),
    url: ScriptApp.getService().getUrl(),
    transactions: readAll_('tx').map(clean_),
    budgets: readAll_('budgets').map(clean_),
    categories: readAll_('categories').map(clean_),
    builtins: PP.CATEGORIES
  };
}

function api_since(k, t) {
  checkKey_(k);
  var alerts = readAll_('alerts').filter(function (a) { return new Date(a.time).getTime() > t; }).map(clean_);
  return { now: Date.now(), alerts: alerts };
}

function clean_(o) { var c = {}; Object.keys(o).forEach(function (x) { if (x !== '_row') c[x] = o[x]; }); return c; }

/** Create or update a transaction from the web/Android form. */
function api_save(k, e) {
  checkKey_(k);
  var amount = Number(e.amount);
  if (!(amount > 0)) throw new Error('Enter an amount.');
  var entry = {
    id: e.id || '', date: e.date ? new Date(e.date).toISOString() : new Date().toISOString(), amount: amount,
    currency: e.currency || currency_(), type: e.type === 'income' || e.type === 'transfer' ? e.type : 'expense',
    category: e.category || (e.type === 'income' ? 'Income' : 'Other'),
    merchant: (e.merchant && String(e.merchant).trim()) || 'Unknown', bank: e.bank || '', account: e.account || '',
    source: e.source || 'manual', note: e.note || '', raw: e.raw || '', review: 0, photo: e.photo || ''
  };
  if (e.rememberCategory) learn_(entry.merchant, entry.category);
  var months = Math.min(12, Math.max(0, parseInt(e.splitMonths, 10) || 0));
  if (months >= 2) return saveInstallments_(entry, months);
  if (entry.id) {
    var existing = findRow_('tx', entry.id);
    if (existing) entry.series = existing.series || '';
  }
  if (entry.id) {
    var row = findRow_('tx', entry.id);
    if (!row) throw new Error('Entry not found.');
    entry.created = row.created;
    sheet_('tx').getRange(row._row, 1, 1, SHEETS.tx.cols.length).setValues([rowOf_('tx', entry)]);
    return entry;
  }
  return record_(entry).entry;
}

// ---------- Instalments ----------

function decimals_(cur) { return (cur === 'BHD' || cur === 'KWD' || cur === 'OMR') ? 3 : (cur === 'JPY' ? 0 : 2); }

/** Equal parts rounded to the currency's decimals; the last part absorbs the rounding so the sum is exact. */
function splitAmounts_(total, n, cur) {
  var f = Math.pow(10, decimals_(cur));
  var per = Math.floor(Math.round(total * f) / n) / f;
  var parts = [];
  for (var i = 0; i < n - 1; i++) parts.push(per);
  parts.push(Math.round((total - per * (n - 1)) * f) / f);
  return parts;
}

/** Same day of the month, i months later (31 Jan + 1 → 28/29 Feb). */
function addMonthsSameDay_(iso, i) {
  var d = new Date(iso), y = d.getFullYear(), m = d.getMonth() + i;
  var last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d.getDate(), last), d.getHours(), d.getMinutes(), d.getSeconds()).toISOString();
}

/** Splits one entry (new, or an existing row) into `months` monthly instalments. */
function saveInstallments_(entry, months) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var total = entry.amount, parts = splitAmounts_(total, months, entry.currency);
    var series = Utilities.getUuid(), now = new Date(), sh = sheet_('tx'), first = null;
    var baseNote = entry.note ? entry.note + ' · ' : '';
    var existing = entry.id ? findRow_('tx', entry.id) : null;
    if (entry.id && !existing) throw new Error('Entry not found.');
    for (var i = 0; i < months; i++) {
      var inst = {};
      Object.keys(entry).forEach(function (c) { inst[c] = entry[c]; });
      inst.amount = parts[i];
      inst.date = addMonthsSameDay_(entry.date, i);
      inst.note = baseNote + 'Instalment ' + (i + 1) + '/' + months + ' of ' + fmt_(total, entry.currency);
      inst.series = series;
      if (i === 0 && existing) {
        inst.id = existing.id; inst.created = existing.created;
        sh.getRange(existing._row, 1, 1, SHEETS.tx.cols.length).setValues([rowOf_('tx', inst)]);
      } else {
        inst.id = Utilities.getUuid(); inst.created = now.toISOString();
        if (i > 0) { inst.raw = ''; inst.photo = i === 0 ? inst.photo : ''; }
        sh.appendRow(rowOf_('tx', inst));
      }
      if (new Date(inst.date) <= now) checkBudgets_(inst);
      if (i === 0) first = inst;
    }
    pushAlert_('tx', (entry.type === 'income' ? '+' : '−') + fmt_(total, entry.currency) + ' · ' + entry.category,
      'Split into ' + months + ' monthly instalments of ' + fmt_(parts[0], entry.currency), first.id);
    first.instalments = months;
    return first;
  } finally {
    lock.releaseLock();
  }
}

/** Deletes every instalment of a split. */
function api_deleteSeries(k, series) {
  checkKey_(k);
  if (!series) return 0;
  var sh = sheet_('tx'), n = 0;
  readAll_('tx').filter(function (r) { return r.series === series; }).reverse().forEach(function (r) { sh.deleteRow(r._row); n++; });
  return n;
}

// ---------- Import / export (CSV shared with the iPhone app) ----------

/** Columns written by both apps' Export CSV. */
var CSV_COLS = ['Date', 'Merchant', 'Category', 'Amount', 'Currency', 'Type', 'Source', 'Bank', 'Account', 'Note', 'Raw Text', 'Series'];
/** Header names accepted on import (lower-case, spaces/underscores removed) → field. Covers both apps and the Sheet. */
var CSV_ALIASES = { date: 'date', datetime: 'date', time: 'date', when: 'date', amount: 'amount', value: 'amount',
  currency: 'currency', cur: 'currency', type: 'type', direction: 'type', category: 'category', merchant: 'merchant',
  payee: 'merchant', description: 'merchant', bank: 'bank', account: 'account', card: 'account', source: 'source',
  note: 'note', notes: 'note', rawtext: 'raw', raw: 'raw', message: 'raw', sms: 'raw', series: 'series' };

/** RFC 4180 CSV → array of rows (handles quotes, doubled quotes, commas and newlines inside quotes, CRLF, BOM). */
function parseCsv_(text) {
  var s = String(text || '').replace(/^\uFEFF/, ''), rows = [], row = [], f = '', q = false;
  for (var i = 0; i < s.length; i++) {
    var c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(f); f = ''; rows.push(row); row = [];
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
}

function csvField_(v) {
  var t = v === undefined || v === null ? '' : String(v);
  return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}

/** ISO 8601, "2026-12-14 10:05", or day-first "14/12/2026 10:05". */
function parseCsvDate_(v) {
  var t = String(v || '').trim();
  if (!t) return null;
  var m = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0));
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0));
  var d = new Date(t);
  return isNaN(d.getTime()) ? null : d;
}

function csvSource_(v) {
  var t = String(v || '').toLowerCase();
  if (/sms|message/.test(t)) return 'sms';
  if (/wallet|apple pay/.test(t)) return 'wallet';
  if (/notif/.test(t)) return 'notification';
  if (/manual/.test(t)) return 'manual';
  return 'import';
}

/** Turns CSV text into transaction entries. Returns { entries, errors }. */
function csvToEntries_(text, defaultCurrency) {
  var rows = parseCsv_(text);
  if (rows.length < 2) return { entries: [], errors: ['The file has no transactions (a header row and at least one row are needed).'] };
  var map = rows[0].map(function (h) { return CSV_ALIASES[String(h).toLowerCase().replace(/[\s_]/g, '')] || null; });
  if (map.indexOf('date') < 0 || map.indexOf('amount') < 0) {
    return { entries: [], errors: ['The header row needs at least a Date and an Amount column.'] };
  }
  var entries = [], errors = [];
  for (var i = 1; i < rows.length; i++) {
    var o = {};
    map.forEach(function (f, j) { if (f && o[f] === undefined) o[f] = String(rows[i][j] === undefined ? '' : rows[i][j]).trim(); });
    var date = parseCsvDate_(o.date);
    var num = parseFloat(String(o.amount || '').replace(/[^0-9.\-]/g, ''));
    if (!date || !(Math.abs(num) > 0)) { errors.push('Row ' + (i + 1) + ': no valid date or amount'); continue; }
    var ty = String(o.type || '').toLowerCase();
    var type = /transfer/.test(ty) ? 'transfer' : /income|credit|in$/.test(ty) ? 'income' : 'expense';
    var cur = String(o.currency || defaultCurrency).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || defaultCurrency;
    entries.push({
      date: date.toISOString(), amount: Math.round(Math.abs(num) * 1000) / 1000, currency: cur, type: type,
      category: o.category || (type === 'income' ? 'Income' : type === 'transfer' ? 'Transfers' : 'Other'),
      merchant: o.merchant || 'Unknown', bank: o.bank || '', account: String(o.account || '').replace(/\D/g, '').slice(-4),
      source: csvSource_(o.source), note: o.note || '', raw: o.raw || '', review: 0, photo: '', series: o.series || ''
    });
  }
  return { entries: entries, errors: errors };
}

/** Already recorded: same currency and amount within 2 minutes (direction must match unless one side is a transfer). */
function isSameTx_(a, b) {
  return a.currency === b.currency && Math.abs(Number(a.amount) - Number(b.amount)) < 0.0005 &&
    Math.abs(new Date(a.date) - new Date(b.date)) <= 2 * 60 * 1000 &&
    (a.type === b.type || a.type === 'transfer' || b.type === 'transfer');
}

/** Imports a CSV exported by the iPhone app, this web app or a spreadsheet. Entries already present are skipped. */
function api_import(k, text) {
  checkKey_(k);
  var parsed = csvToEntries_(text, currency_());
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var existing = readAll_('tx'), now = new Date().toISOString(), add = [], skipped = 0;
    parsed.entries.forEach(function (e) {
      var dup = existing.some(function (x) { return isSameTx_(x, e); }) || add.some(function (x) { return isSameTx_(x, e); });
      if (dup) { skipped++; return; }
      e.id = Utilities.getUuid(); e.created = now;
      add.push(e);
    });
    if (add.length) {
      var sh = sheet_('tx');
      sh.getRange(sh.getLastRow() + 1, 1, add.length, SHEETS.tx.cols.length).setValues(add.map(function (e) { return rowOf_('tx', e); }));
    }
    return { added: add.length, skipped: skipped, errors: parsed.errors.slice(0, 5), errorCount: parsed.errors.length };
  } finally {
    lock.releaseLock();
  }
}

/** Every transaction as CSV, in the format the iPhone app imports. */
function exportCsv_() {
  var rows = readAll_('tx').sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
  var label = { sms: 'SMS', wallet: 'Apple Wallet', manual: 'Manual', notification: 'Notification' };
  return [CSV_COLS.join(',')].concat(rows.map(function (t) {
    var type = t.type === 'income' ? 'Income' : t.type === 'transfer' ? 'Transfer' : 'Expense';
    return [new Date(t.date).toISOString(), t.merchant, t.category, Number(t.amount).toFixed(decimals_(t.currency)), t.currency,
      type, label[t.source] || t.source || '', t.bank, t.account, t.note, t.raw, t.series].map(csvField_).join(',');
  })).join('\r\n') + '\r\n';
}

function api_exportCsv(k) { checkKey_(k); return exportCsv_(); }

function api_delete(k, id) {
  checkKey_(k);
  var row = findRow_('tx', id);
  if (row) sheet_('tx').deleteRow(row._row);
  return true;
}

/** Preview what an SMS would record (used by "Paste SMS"). */
function api_parse(k, text) {
  checkKey_(k);
  var p = PP.parse(text, currency_());
  if (!p) return null;
  p.category = PP.categorize(p.merchant, text, p.isIncome, learnedRules_());
  p.bank = PP.detectBank(text, null);
  return p;
}

function api_logSms(k, text) {
  checkKey_(k);
  return logSms_({ text: text });
}

function api_saveBudget(k, b) {
  checkKey_(k);
  if (!(Number(b.limit) > 0)) throw new Error('Enter a limit.');
  var obj = {
    id: b.id || Utilities.getUuid(), category: b.category || '', period: b.period || 'monthly', limit: Number(b.limit),
    currency: b.currency || currency_(), start: b.start || '', end: b.end || '', warnAt: Number(b.warnAt || 0.8),
    created: b.created || new Date().toISOString()
  };
  var row = b.id ? findRow_('budgets', b.id) : null;
  if (row) sheet_('budgets').getRange(row._row, 1, 1, SHEETS.budgets.cols.length).setValues([rowOf_('budgets', obj)]);
  else sheet_('budgets').appendRow(rowOf_('budgets', obj));
  return obj;
}

function api_deleteBudget(k, id) {
  checkKey_(k);
  var row = findRow_('budgets', id);
  if (row) sheet_('budgets').deleteRow(row._row);
  return true;
}

function api_addCategory(k, c) {
  checkKey_(k);
  var name = String(c.name || '').trim();
  if (!name) throw new Error('Enter a name.');
  var exists = PP.CATEGORIES.concat(readAll_('categories')).some(function (x) {
    return String(x.name).toLowerCase() === name.toLowerCase();
  });
  if (exists) throw new Error('That category already exists.');
  sheet_('categories').appendRow([name, c.icon || '🏷️', c.color || '#10B981']);
  return true;
}

function api_deleteCategory(k, name) {
  checkKey_(k);
  readAll_('categories').reverse().forEach(function (r) {
    if (r.name === name) sheet_('categories').deleteRow(r._row);
  });
  return true;
}

function api_setCurrency(k, cur) {
  checkKey_(k);
  PropertiesService.getScriptProperties().setProperty('CURRENCY', String(cur || 'BHD').toUpperCase());
  return true;
}

/** Whether the web app asks for a PIN (the only call allowed without one). */
function api_pinStatus(k) { checkKey_(k); return { enabled: pinEnabled_() }; }

/** Reaching here means doPost already accepted the PIN. */
function api_unlock(k) { checkKey_(k); return true; }

/** Set, change ('' removes) the PIN. doPost has already checked the current PIN, if one is set. */
function api_setPin(k, newPin) {
  checkKey_(k);
  var props = PropertiesService.getScriptProperties();
  newPin = String(newPin || '');
  if (!newPin) { ['PIN_HASH', 'PIN_SALT', 'PIN_FAILS', 'PIN_LOCK_UNTIL'].forEach(function (p) { props.deleteProperty(p); }); return { enabled: false }; }
  if (!/^\d{4,8}$/.test(newPin)) throw new Error('The PIN must be 4 to 8 digits.');
  var salt = Utilities.getUuid().replace(/-/g, '');
  props.setProperty('PIN_SALT', salt);
  props.setProperty('PIN_HASH', pinHash_(newPin, salt));
  props.setProperty('PIN_FAILS', '0');
  return { enabled: true };
}

/** Store a photo attachment in Drive (folder "Pocket Pulse attachments"); returns its link. */
function api_uploadPhoto(k, base64, mime, name) {
  checkKey_(k);
  var folders = DriveApp.getFoldersByName('Pocket Pulse attachments');
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('Pocket Pulse attachments');
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), mime || 'image/jpeg', name || ('receipt-' + Date.now() + '.jpg'));
  var file = folder.createFile(blob);
  return 'https://drive.google.com/file/d/' + file.getId() + '/view';
}


var PAGE_HTML = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<title>Pocket Pulse</title>\n<style>\n:root{\n  --bg:#EEF2EF;--card:#FFFFFF;--elev:#EAF0EC;--stroke:rgba(11,20,17,.09);--text:#0B1411;--muted:#5E6B65;\n  --em:#059669;--em2:#10B981;--emSoft:#D1FAE5;--danger:#DC2626;--warn:#D97706;--blue:#3B82F6;\n  --hero:linear-gradient(135deg,#10B981 0%,#047857 55%,#064E3B 100%);--shadow:0 6px 18px rgba(4,47,36,.07);\n}\n@media (prefers-color-scheme:dark){:root{\n  --bg:#090D0B;--card:#131A17;--elev:#1E2925;--stroke:rgba(255,255,255,.08);--text:#ECF3EF;--muted:#94A39C;\n  --em:#34D399;--em2:#34D399;--emSoft:#0F3B2E;--danger:#F87171;--warn:#FBBF24;--blue:#60A5FA;\n  --hero:linear-gradient(135deg,#0E7A5A 0%,#064E3B 55%,#052E24 100%);--shadow:none;\n}}\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\nhtml,body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 -apple-system,\"SF Pro Text\",Roboto,\"Segoe UI\",system-ui,sans-serif}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.app{max-width:1180px;margin:0 auto;padding:16px 16px 96px}\nheader{display:flex;align-items:center;gap:12px;margin:6px 2px 14px}\nheader .logo{width:40px;height:40px;border-radius:11px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:20px;box-shadow:var(--shadow)}\nheader h1{font-size:26px;margin:0;letter-spacing:-.4px;flex:1}\n.iconbtn{width:42px;height:42px;border-radius:21px;border:0;background:var(--emSoft);color:var(--em);font-size:22px;font-weight:700;cursor:pointer}\nnav.tabs{position:fixed;left:0;right:0;bottom:0;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(14px);\n  border-top:1px solid var(--stroke);display:flex;justify-content:space-around;padding:6px 4px calc(6px + env(safe-area-inset-bottom));z-index:20}\nnav.tabs button{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:var(--muted);padding:4px 10px;cursor:pointer}\nnav.tabs button .i{font-size:20px;filter:grayscale(1);opacity:.7}\nnav.tabs button.on{color:var(--em);font-weight:600}\nnav.tabs button.on .i{filter:none;opacity:1}\n@media (min-width:900px){\n  nav.tabs{position:sticky;top:0;bottom:auto;border:1px solid var(--stroke);border-radius:16px;margin:0 0 16px;padding:6px;justify-content:flex-start;gap:4px}\n  nav.tabs button{flex-direction:row;font-size:14px;gap:8px;padding:8px 14px;border-radius:12px}\n  nav.tabs button.on{background:var(--emSoft)}\n  .app{padding-bottom:30px}\n  .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}\n}\n.card{background:var(--card);border:1px solid var(--stroke);border-radius:22px;padding:18px;box-shadow:var(--shadow);margin-bottom:16px}\n.card h3{margin:0 0 12px;font-size:17px;display:flex;justify-content:space-between;align-items:baseline}\n.card h3 small{font-weight:500;color:var(--muted);font-size:13px}\n.muted{color:var(--muted)}.small{font-size:13px}.tiny{font-size:12px}\n.hero{background:var(--hero);color:#fff;border-radius:26px;padding:20px;margin-bottom:16px;position:relative;overflow:hidden;cursor:pointer;box-shadow:0 14px 30px rgba(4,120,87,.25)}\n.hero:before{content:\"\";position:absolute;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.08);right:-60px;top:-110px}\n.hero .lbl{opacity:.8;font-weight:500;display:flex;justify-content:space-between}\n.hero .big{font-size:clamp(30px,10vw,40px);white-space:nowrap;font-weight:800;letter-spacing:-1px;margin:6px 0 10px;font-variant-numeric:tabular-nums}\n.hero .figs{display:flex;gap:22px;flex-wrap:wrap}\n.hero .figs div span{display:block;font-size:12px;opacity:.75}\n.hero .figs div b{font-size:16px}\n.bar{height:8px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden;margin:14px 0 6px}\n.bar i{display:block;height:100%;background:#fff;border-radius:4px;transition:width .6s}\n.chips{display:flex;gap:8px;flex-wrap:wrap}\n.chip{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid var(--stroke);background:var(--card);cursor:pointer;font-size:14px;white-space:nowrap}\n.chip.on{background:var(--em);color:#fff;border-color:transparent}\n.hero .chip{background:rgba(255,255,255,.16);border:0;color:#fff;font-size:12px;font-weight:600;padding:5px 10px;cursor:default}\n.scrollx{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.grid2>*,.grid3>*,.filters>*{min-width:0}\n/* iOS Safari gives date inputs an intrinsic width and no placeholder: make them fill their cell and stay visible */\ninput[type=date].f,input[type=datetime-local].f{-webkit-appearance:none;appearance:none;display:block;min-width:0;max-width:100%;min-height:46px;line-height:22px;text-align:left}\ninput[type=date].f::-webkit-date-and-time-value{text-align:left}\n.dlabel{position:relative;display:block}\n.dlabel span{position:absolute;left:12px;top:-8px;font-size:11px;font-weight:600;color:var(--muted);background:var(--card);padding:0 4px;border-radius:4px;z-index:1}\n.filters{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:16px 10px;margin-top:12px}\n@media (max-width:600px){.filters{grid-template-columns:1fr 1fr}.filters select{grid-column:1/-1}}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}\n.tile{background:var(--elev);border:1px solid var(--stroke);border-radius:14px;padding:12px}\n.tile span{display:block;color:var(--muted);font-size:12px;font-weight:500}\n.tile b{font-size:17px;font-variant-numeric:tabular-nums;display:block;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.pos{color:var(--em)}.neg{color:var(--danger)}.warn{color:var(--warn)}\n.ico{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:20px;flex:none}\n.row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--stroke);cursor:pointer}\n.row:last-child{border-bottom:0}\n.row .main{flex:1;min-width:0}\n.row .t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.row .s{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.row .amt{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}\n.dayhdr{display:flex;justify-content:space-between;font-weight:600;font-size:14px;color:var(--muted);margin:18px 6px 6px}\n.seg{display:flex;background:var(--elev);border-radius:12px;padding:3px;border:1px solid var(--stroke)}\n.seg button{flex:1;border:0;background:none;padding:8px;border-radius:9px;cursor:pointer;font-weight:500}\n.seg button.on{background:var(--card);box-shadow:0 1px 4px rgba(0,0,0,.08);font-weight:600}\n.switcher{display:flex;align-items:center;justify-content:space-between;background:var(--card);border:1px solid var(--stroke);border-radius:999px;padding:4px;margin:12px 0}\n.switcher button{width:38px;height:38px;border-radius:19px;border:0;background:none;color:var(--em);font-size:20px;cursor:pointer}\n.switcher button:disabled{opacity:.3}\n.switcher b{font-size:16px}\n.progress{height:8px;border-radius:4px;background:var(--elev);overflow:hidden;margin:6px 0 4px}\n.progress i{display:block;height:100%;border-radius:4px;transition:width .6s}\ninput.f,select.f,textarea.f{width:100%;border:1px solid var(--stroke);background:var(--elev);border-radius:12px;padding:11px 12px;outline:none}\ninput.f:focus,select.f:focus,textarea.f:focus{border-color:var(--em2)}\nlabel.l{display:block;font-size:12.5px;color:var(--muted);font-weight:600;margin:12px 2px 5px}\n.btn{border:0;border-radius:12px;padding:11px 16px;font-weight:600;cursor:pointer;background:var(--elev);border:1px solid var(--stroke)}\n.btn.p{background:var(--em);color:#fff;border-color:transparent}.btn.d{color:var(--danger)}\n.btns{display:flex;gap:10px;margin-top:16px}.btns .btn{flex:1}\n.modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;z-index:50}\n.modal.on{display:flex}\n.sheet{background:var(--bg);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));animation:up .25s ease}\n@media (min-width:700px){.modal{align-items:center}.sheet{border-radius:24px}}\n@keyframes up{from{transform:translateY(40px);opacity:.4}}\n.sheet h2{margin:0 0 6px;font-size:20px;display:flex;justify-content:space-between;align-items:center}\n.close{border:0;background:var(--elev);width:32px;height:32px;border-radius:16px;cursor:pointer}\n.amount{display:flex;align-items:baseline;justify-content:center;gap:8px;margin:10px 0}\n.amount input{font-size:clamp(32px,10vw,42px);font-weight:800;width:220px;max-width:60%;text-align:center;border:0;background:none;outline:none}\n.amount{align-items:center}\n.catgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px}\n.cat{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);cursor:pointer;padding:6px 2px;border-radius:12px;border:1px solid transparent;background:none}\n.cat .ico{width:44px;height:44px}\n.cat.on{color:var(--text);font-weight:650;border-color:var(--em2);background:var(--card)}\n.toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0B1411;color:#fff;padding:11px 18px;border-radius:14px;font-weight:600;opacity:0;transition:.3s;z-index:60;pointer-events:none;max-width:90vw}\n.toast.on{opacity:.95}\n.empty{text-align:center;padding:30px 10px;color:var(--muted)}\n.empty .e{font-size:40px}\n.fab{display:flex;gap:10px;margin-bottom:12px}\n.legend{display:flex;gap:16px;font-size:12px;color:var(--muted);margin-top:8px;flex-wrap:wrap}\n.legend i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}\nsvg text{fill:var(--muted);font-size:11px}\n.pill{display:inline-block;white-space:nowrap;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;background:var(--elev)}\n.raw{font:12.5px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:12px;padding:10px;white-space:pre-wrap;color:var(--muted)}\n.code{font:13px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:10px;padding:9px;word-break:break-all;user-select:all}\n.loading{display:grid;place-items:center;height:60vh;color:var(--muted)}\n.lock{position:fixed;inset:0;z-index:80;background:var(--bg);display:none;place-items:center;padding:24px}\n.lock.on{display:grid}\n.lock .box{width:100%;max-width:340px;text-align:center}\n.lock .logo{width:64px;height:64px;border-radius:18px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:32px;margin:0 auto 14px;box-shadow:var(--shadow)}\n.lock input{text-align:center;font-size:28px;letter-spacing:10px;margin:18px 0 12px}\n.lock .msg{min-height:20px;color:var(--danger);font-size:14px;margin-bottom:10px}\n</style>\n</head>\n<body>\n<div class=\"app\">\n  <header>\n    <div class=\"logo\">👛</div>\n    <h1 id=\"title\">Overview</h1>\n    <button class=\"iconbtn\" id=\"addBtn\" title=\"Add\">+</button>\n  </header>\n  <nav class=\"tabs\" id=\"tabs\"></nav>\n  <main id=\"view\"><div class=\"loading\">Loading your expenses…</div></main>\n</div>\n<div class=\"modal\" id=\"modal\"><div class=\"sheet\" id=\"sheet\"></div></div>\n<div class=\"toast\" id=\"toast\"></div>\n<div class=\"lock\" id=\"lock\"></div>\n\n<script>window.__PP_K = '__PP_KEY__'; window.__PP_U = '__PP_URL__';\n(function (b) { var s = document.createElement('script');\n  b = atob(b.replace(/-/g, '+').replace(/_/g, '/'));\n  s.text = new TextDecoder().decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); }));\n  document.body.appendChild(s); })('CmNvbnN0IEtFWSA9IHdpbmRvdy5fX1BQX0s7CmNvbnN0IEFQSV9VUkwgPSB3aW5kb3cuX19QUF9VOyAgIC8vIHRoaXMgd2ViIGFwcCdzIC9leGVjIGFkZHJlc3Mg4oCTIGNhbGxzIGdvIHN0cmFpZ2h0IHRvIGl0ICh3b3JrcyB3aXRoIGFueSBHb29nbGUgc2lnbi1pbiBzdGF0ZSkKY29uc3QgUyA9IHsgdGFiOiAnb3ZlcnZpZXcnLCBkYXRhOiBudWxsLCBtb250aDogZmlyc3RPZk1vbnRoKG5ldyBEYXRlKCkpLAogIHR4OiB7IHE6ICcnLCBjYXQ6ICcnLCBiYW5rOiAnJywgZnJvbTogJycsIHRvOiAnJyB9LAogIGluczogeyBzY29wZTogJ21vbnRoJywgYW5jaG9yOiBuZXcgRGF0ZSgpLCBmcm9tOiAnJywgdG86ICcnLCBjYXQ6ICcnLCBiYW5rOiAnJywgYnJlYWtkb3duOiAnY2F0ZWdvcnknIH0sCiAgYnVkOiB7IHdpbmRvdzogJ2N1cnJlbnQnLCBwZXJpb2Q6ICcnLCBzdGF0dXM6ICcnIH0gfTsKY29uc3QgVEFCUyA9IFtbJ292ZXJ2aWV3Jywn8J-TiicsJ092ZXJ2aWV3J10sWyd0cmFuc2FjdGlvbnMnLCfwn6e-JywnVHJhbnNhY3Rpb25zJ10sWydpbnNpZ2h0cycsJ_Cfk4gnLCdJbnNpZ2h0cyddLFsnYnVkZ2V0cycsJ_Cfjq8nLCdCdWRnZXRzJ10sWydzZXR0aW5ncycsJ-Kame-4jycsJ1NldHRpbmdzJ11dOwoKLy8gLS0tLS0tLS0tLSBzZXJ2ZXIgLS0tLS0tLS0tLQpsZXQgUElOID0gbnVsbCwgUElOX09OID0gZmFsc2U7ICAgLy8gUElOIGlzIGtlcHQgaW4gbWVtb3J5IG9ubHksIGZvciB0aGUgY2FsbHMgb2YgdGhpcyBwYWdlCmZ1bmN0aW9uIGNhbGwoZm4sIC4uLmFyZ3MpIHsgcmV0dXJuIGNhbGxBcyhQSU4sIGZuLCAuLi5hcmdzKTsgfQphc3luYyBmdW5jdGlvbiBjYWxsQXMocGluLCBmbiwgLi4uYXJncykgewogIGlmICghL15odHRwcz86Ly50ZXN0KEFQSV9VUkwpKSB7ICAgLy8gbG9jYWwgcHJldmlldyAvIGZhbGxiYWNrCiAgICByZXR1cm4gbmV3IFByb21pc2UoKHJlcywgcmVqKSA9PiBnb29nbGUuc2NyaXB0LnJ1bi53aXRoU3VjY2Vzc0hhbmRsZXIocmVzKS53aXRoRmFpbHVyZUhhbmRsZXIoZSA9PiByZWooZSkpW2ZuXShLRVksIC4uLmFyZ3MpKTsKICB9CiAgY29uc3QgY3RsID0gbmV3IEFib3J0Q29udHJvbGxlcigpOwogIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiBjdGwuYWJvcnQoKSwgMzAwMDApOwogIGxldCBqOwogIHRyeSB7CiAgICAvLyB0ZXh0L3BsYWluIGtlZXBzIHRoaXMgYSAic2ltcGxlIiByZXF1ZXN0IChubyBDT1JTIHByZWZsaWdodCk7IEFwcHMgU2NyaXB0IHJlcGxpZXMgdmlhIGEgcmVkaXJlY3QuCiAgICBjb25zdCByID0gYXdhaXQgZmV0Y2goQVBJX1VSTCwgeyBtZXRob2Q6ICdQT1NUJywgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBrOiBLRVksIGZuLCBhcmdzLCBwaW4gfSksIHJlZGlyZWN0OiAnZm9sbG93Jywgc2lnbmFsOiBjdGwuc2lnbmFsIH0pOwogICAgaiA9IGF3YWl0IHIuanNvbigpOwogIH0gY2F0Y2ggKGUpIHsKICAgIHRocm93IG5ldyBFcnJvcihlLm5hbWUgPT09ICdBYm9ydEVycm9yJyA_ICdUaGUgc2VydmVyIHRvb2sgdG9vIGxvbmcgdG8gYW5zd2VyLiBDaGVjayB5b3VyIGNvbm5lY3Rpb24gYW5kIHRyeSBhZ2Fpbi4nIDogKGUubWVzc2FnZSB8fCBTdHJpbmcoZSkpKTsKICB9IGZpbmFsbHkgewogICAgY2xlYXJUaW1lb3V0KHRpbWVyKTsKICB9CiAgaWYgKCFqLm9rKSB7CiAgICBjb25zdCBtID0gU3RyaW5nKGouZXJyb3IgfHwgJ1NlcnZlciBlcnJvcicpLCBwaW5FcnIgPSAvXlBJTl9bQS1aXSs6IC8uZXhlYyhtKTsKICAgIGNvbnN0IGVyciA9IG5ldyBFcnJvcihwaW5FcnIgPyBtLnNsaWNlKHBpbkVyclswXS5sZW5ndGgpIDogbSk7CiAgICBpZiAocGluRXJyKSBlcnIucGluID0gcGluRXJyWzBdLnNsaWNlKDQsIC0yKS50b0xvd2VyQ2FzZSgpOyAgIC8vIHJlcXVpcmVkIHwgd3JvbmcgfCBsb2NrZWQKICAgIHRocm93IGVycjsKICB9CiAgcmV0dXJuIGoucmVzdWx0Owp9CndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIGUgPT4geyBjb25zdCB2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKTsgaWYgKHYgJiYgIVMuZGF0YSkgdi5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz0iY2FyZCBlbXB0eSI-PGRpdiBjbGFzcz0iZSI-4pqg77iPPC9kaXY-JHtlc2MoZS5tZXNzYWdlKX08L2Rpdj5gOyB9KTsKZnVuY3Rpb24gbG9hZEVycm9yKGUpIHsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldycpLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPSJjYXJkIGVtcHR5Ij48ZGl2IGNsYXNzPSJlIj7imqDvuI88L2Rpdj48Yj5Db3VsZG4ndCBsb2FkIHlvdXIgZGF0YTwvYj48cCBjbGFzcz0ic21hbGwiPiR7ZXNjKGUubWVzc2FnZSB8fCBlKX08L3A-PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9InN0YXJ0KCkiPlRyeSBhZ2FpbjwvYnV0dG9uPjwvZGl2PmA7Cn0KYXN5bmMgZnVuY3Rpb24gbG9hZChzaWxlbnQpIHsKICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuOwogIHRyeSB7IFMuZGF0YSA9IGF3YWl0IGNhbGwoJ2FwaV9nZXREYXRhJyk7IHJlbmRlcigpOyB9CiAgY2F0Y2ggKGUpIHsgaWYgKGUucGluKSB7IFBJTl9PTiA9IHRydWU7IHJldHVybiBzaG93TG9jayhlLm1lc3NhZ2UpOyB9IGlmICghc2lsZW50KSBsb2FkRXJyb3IoZSk7IH0KfQoKLy8gLS0tLS0tLS0tLSBQSU4gbG9jayAtLS0tLS0tLS0tCmNvbnN0IExPQ0tfQUZURVJfTVMgPSA1ICogNjAgKiAxMDAwOyAgIC8vIGFzayBhZ2FpbiBhZnRlciA1IG1pbnV0ZXMgaW4gdGhlIGJhY2tncm91bmQKbGV0IGhpZGRlbkF0ID0gMDsKZnVuY3Rpb24gaXNMb2NrZWQoKSB7IHJldHVybiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9jaycpLmNsYXNzTGlzdC5jb250YWlucygnb24nKTsgfQphc3luYyBmdW5jdGlvbiBzdGFydCgpIHsKICB0cnkgeyBQSU5fT04gPSAhIShhd2FpdCBjYWxsKCdhcGlfcGluU3RhdHVzJykpLmVuYWJsZWQ7IH0KICBjYXRjaCAoZSkgeyByZXR1cm4gbG9hZEVycm9yKGUpOyB9CiAgaWYgKFBJTl9PTiAmJiBQSU4gPT09IG51bGwpIHNob3dMb2NrKCk7IGVsc2UgbG9hZCgpOwp9CmZ1bmN0aW9uIHNob3dMb2NrKG1zZykgewogIFBJTiA9IG51bGw7IFMuZGF0YSA9IG51bGw7IGNsb3NlTW9kYWwoKTsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldycpLmlubmVySFRNTCA9ICc8ZGl2IGNsYXNzPSJsb2FkaW5nIj5Mb2NrZWQ8L2Rpdj4nOwogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJzJykuaW5uZXJIVE1MID0gJyc7CiAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9jaycpOwogIGVsLmlubmVySFRNTCA9IGA8Zm9ybSBjbGFzcz0iYm94IiBvbnN1Ym1pdD0idW5sb2NrKGV2ZW50KSI-PGRpdiBjbGFzcz0ibG9nbyI-8J-RmzwvZGl2PjxoMiBzdHlsZT0ibWFyZ2luOjAiPlBvY2tldCBQdWxzZTwvaDI-CiAgICA8ZGl2IGNsYXNzPSJtdXRlZCBzbWFsbCI-RW50ZXIgeW91ciBQSU48L2Rpdj4KICAgIDxpbnB1dCBjbGFzcz0iZiIgaWQ9InBpbkluIiB0eXBlPSJwYXNzd29yZCIgaW5wdXRtb2RlPSJudW1lcmljIiBhdXRvY29tcGxldGU9Im9mZiIgbWF4bGVuZ3RoPSI4IiBwYXR0ZXJuPSJbMC05XSoiIGFyaWEtbGFiZWw9IlBJTiI-CiAgICA8ZGl2IGNsYXNzPSJtc2ciIGlkPSJwaW5Nc2ciPiR7ZXNjKG1zZyB8fCAnJyl9PC9kaXY-CiAgICA8YnV0dG9uIGNsYXNzPSJidG4gcCIgc3R5bGU9IndpZHRoOjEwMCUiIGlkPSJwaW5CdG4iPlVubG9jazwvYnV0dG9uPgogICAgPGRpdiBjbGFzcz0idGlueSBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTZweCI-Rm9yZ290IGl0PyBJbiBBcHBzIFNjcmlwdCBydW4gPGI-cmVzZXRQaW48L2I-LCB0aGVuIHNldCBhIG5ldyBvbmUgaW4gU2V0dGluZ3MuPC9kaXY-PC9mb3JtPmA7CiAgZWwuY2xhc3NMaXN0LmFkZCgnb24nKTsKICBzZXRUaW1lb3V0KCgpID0-IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaW5JbicpLmZvY3VzKCksIDUwKTsKfQphc3luYyBmdW5jdGlvbiB1bmxvY2soZXYpIHsKICBldi5wcmV2ZW50RGVmYXVsdCgpOwogIGNvbnN0IGlucCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaW5JbicpLCBidG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluQnRuJyksIHBpbiA9IGlucC52YWx1ZS50cmltKCk7CiAgaWYgKCFwaW4pIHJldHVybjsKICBidG4uZGlzYWJsZWQgPSB0cnVlOyBidG4udGV4dENvbnRlbnQgPSAnQ2hlY2tpbmfigKYnOwogIHRyeSB7CiAgICBhd2FpdCBjYWxsQXMocGluLCAnYXBpX3VubG9jaycpOwogICAgUElOID0gcGluOwogICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvY2snKS5jbGFzc0xpc3QucmVtb3ZlKCdvbicpOwogICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKS5pbm5lckhUTUwgPSAnPGRpdiBjbGFzcz0ibG9hZGluZyI-TG9hZGluZyB5b3VyIGV4cGVuc2Vz4oCmPC9kaXY-JzsKICAgIGxvYWQoKTsKICB9IGNhdGNoIChlKSB7CiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluTXNnJykudGV4dENvbnRlbnQgPSBlLm1lc3NhZ2UgfHwgU3RyaW5nKGUpOwogICAgaW5wLnZhbHVlID0gJyc7IGlucC5mb2N1cygpOwogICAgYnRuLmRpc2FibGVkID0gZmFsc2U7IGJ0bi50ZXh0Q29udGVudCA9ICdVbmxvY2snOwogIH0KfQpkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd2aXNpYmlsaXR5Y2hhbmdlJywgKCkgPT4gewogIGlmIChkb2N1bWVudC5oaWRkZW4pIHsgaGlkZGVuQXQgPSBEYXRlLm5vdygpOyByZXR1cm47IH0KICBpZiAoUElOX09OICYmIFBJTiAhPT0gbnVsbCAmJiBoaWRkZW5BdCAmJiBEYXRlLm5vdygpIC0gaGlkZGVuQXQgPiBMT0NLX0FGVEVSX01TKSBzaG93TG9jaygpOwp9KTsKZnVuY3Rpb24gbG9ja05vdygpIHsgaWYgKFBJTl9PTikgc2hvd0xvY2soKTsgfQoKZnVuY3Rpb24gcGluRm9ybShtb2RlKSB7ICAgLy8gbW9kZTogc2V0IHwgY2hhbmdlIHwgb2ZmCiAgY29uc3QgY3VyID0gbW9kZSAhPT0gJ3NldCcsIG5ldSA9IG1vZGUgIT09ICdvZmYnOwogIG9wZW5Nb2RhbChgPGgyPiR7bW9kZSA9PT0gJ3NldCcgPyAnU2V0IGEgUElOJyA6IG1vZGUgPT09ICdjaGFuZ2UnID8gJ0NoYW5nZSBQSU4nIDogJ1R1cm4gb2ZmIFBJTid9IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-CiAgICA8Zm9ybSBvbnN1Ym1pdD0ic2F2ZVBpbihldmVudCwnJHttb2RlfScpIj4KICAgICR7Y3VyID8gJzxsYWJlbCBjbGFzcz0ibCI-Q3VycmVudCBQSU48L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgaWQ9InBpbkN1ciIgdHlwZT0icGFzc3dvcmQiIGlucHV0bW9kZT0ibnVtZXJpYyIgYXV0b2NvbXBsZXRlPSJvZmYiIG1heGxlbmd0aD0iOCI-JyA6ICcnfQogICAgJHtuZXUgPyBgPGxhYmVsIGNsYXNzPSJsIj5OZXcgUElOICg04oCTOCBkaWdpdHMpPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIGlkPSJwaW5OZXciIHR5cGU9InBhc3N3b3JkIiBpbnB1dG1vZGU9Im51bWVyaWMiIGF1dG9jb21wbGV0ZT0ib2ZmIiBtYXhsZW5ndGg9IjgiPgogICAgICA8bGFiZWwgY2xhc3M9ImwiPlJlcGVhdCBuZXcgUElOPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIGlkPSJwaW5OZXcyIiB0eXBlPSJwYXNzd29yZCIgaW5wdXRtb2RlPSJudW1lcmljIiBhdXRvY29tcGxldGU9Im9mZiIgbWF4bGVuZ3RoPSI4Ij5gIDogJyd9CiAgICA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-JHtuZXUgPyAnVGhlIHdlYiBhcHAgYXNrcyBmb3IgaXQgd2hlbiBvcGVuZWQgYW5kIGFmdGVyIDUgbWludXRlcyBhd2F5LiBZb3VyIGlQaG9uZSBTaG9ydGN1dHMgYW5kIHRoZSBBbmRyb2lkIGFwcCBrZWVwIHJlY29yZGluZyB3aXRob3V0IGl0LicgOiAnQW55b25lIHdpdGggeW91ciBsaW5rIHdpbGwgc2VlIHlvdXIgZGF0YSB3aXRob3V0IGEgUElOLid9PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJidG5zIj48YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj5DYW5jZWw8L2J1dHRvbj48YnV0dG9uIGNsYXNzPSJidG4gJHttb2RlID09PSAnb2ZmJyA_ICdkJyA6ICdwJ30iPiR7bW9kZSA9PT0gJ29mZicgPyAnVHVybiBvZmYnIDogJ1NhdmUgUElOJ308L2J1dHRvbj48L2Rpdj48L2Zvcm0-YCk7CiAgc2V0VGltZW91dCgoKSA9PiAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoY3VyID8gJ3BpbkN1cicgOiAncGluTmV3JykpLmZvY3VzKCksIDUwKTsKfQphc3luYyBmdW5jdGlvbiBzYXZlUGluKGV2LCBtb2RlKSB7CiAgZXYucHJldmVudERlZmF1bHQoKTsKICBjb25zdCB2ID0gaWQgPT4gKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKSB8fCB7fSkudmFsdWUgfHwgJyc7CiAgY29uc3QgY3VyID0gdigncGluQ3VyJykudHJpbSgpLCBuMSA9IHYoJ3Bpbk5ldycpLnRyaW0oKSwgbjIgPSB2KCdwaW5OZXcyJykudHJpbSgpOwogIGlmIChtb2RlICE9PSAnb2ZmJykgewogICAgaWYgKCEvXlxkezQsOH0kLy50ZXN0KG4xKSkgcmV0dXJuIHRvYXN0KCdUaGUgUElOIG11c3QgYmUgNCB0byA4IGRpZ2l0cycpOwogICAgaWYgKG4xICE9PSBuMikgcmV0dXJuIHRvYXN0KCdUaGUgdHdvIFBJTnMgZG9u4oCZdCBtYXRjaCcpOwogIH0KICB0cnkgewogICAgY29uc3QgciA9IGF3YWl0IGNhbGxBcyhtb2RlID09PSAnc2V0JyA_IG51bGwgOiBjdXIsICdhcGlfc2V0UGluJywgbW9kZSA9PT0gJ29mZicgPyAnJyA6IG4xKTsKICAgIFBJTl9PTiA9ICEhci5lbmFibGVkOyBQSU4gPSBQSU5fT04gPyBuMSA6IG51bGw7CiAgICBjbG9zZU1vZGFsKCk7IHJlbmRlcigpOwogICAgdG9hc3QobW9kZSA9PT0gJ29mZicgPyAnUElOIHR1cm5lZCBvZmYnIDogJ1BJTiBzYXZlZCcpOwogIH0gY2F0Y2ggKGUpIHsKICAgIGlmIChlLnBpbiA9PT0gJ2xvY2tlZCcpIHJldHVybiBzaG93TG9jayhlLm1lc3NhZ2UpOwogICAgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZSB0aGUgUElOJyk7CiAgfQp9CgovLyAtLS0tLS0tLS0tIGhlbHBlcnMgLS0tLS0tLS0tLQpmdW5jdGlvbiBlc2MocykgeyByZXR1cm4gU3RyaW5nKHMgPz8gJycpLnJlcGxhY2UoL1smPD4iJ10vZywgYyA9PiAoeycmJzonJmFtcDsnLCc8JzonJmx0OycsJz4nOicmZ3Q7JywnIic6JyZxdW90OycsIiciOicmIzM5Oyd9W2NdKSk7IH0KZnVuY3Rpb24gZGVjKGN1cikgeyByZXR1cm4gWydCSEQnLCdLV0QnLCdPTVInXS5pbmNsdWRlcyhjdXIpID8gMyA6IGN1ciA9PT0gJ0pQWScgPyAwIDogMjsgfQpmdW5jdGlvbiBtb25leSh2LCBjdXIpIHsgY3VyID0gY3VyIHx8IFMuZGF0YS5jdXJyZW5jeTsgcmV0dXJuIGN1ciArICcgJyArIE51bWJlcih2IHx8IDApLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycsIHsgbWluaW11bUZyYWN0aW9uRGlnaXRzOiBkZWMoY3VyKSwgbWF4aW11bUZyYWN0aW9uRGlnaXRzOiBkZWMoY3VyKSB9KTsgfQpmdW5jdGlvbiBzaG9ydCh2LCBjdXIpIHsgY3VyID0gY3VyIHx8IFMuZGF0YS5jdXJyZW5jeTsgcmV0dXJuIGN1ciArICcgJyArIE51bWJlcih2IHx8IDApLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycsIHsgbWF4aW11bUZyYWN0aW9uRGlnaXRzOiAwIH0pOyB9CmZ1bmN0aW9uIGZpcnN0T2ZNb250aChkKSB7IHJldHVybiBuZXcgRGF0ZShkLmdldEZ1bGxZZWFyKCksIGQuZ2V0TW9udGgoKSwgMSk7IH0KZnVuY3Rpb24gYWRkTW9udGhzKGQsIG4pIHsgcmV0dXJuIG5ldyBEYXRlKGQuZ2V0RnVsbFllYXIoKSwgZC5nZXRNb250aCgpICsgbiwgMSk7IH0KZnVuY3Rpb24gc2FtZURheShhLCBiKSB7IHJldHVybiBhLnRvRGF0ZVN0cmluZygpID09PSBiLnRvRGF0ZVN0cmluZygpOyB9CmZ1bmN0aW9uIGZtdERhdGUoZCwgbykgeyByZXR1cm4gZC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgbyB8fCB7IHdlZWtkYXk6ICdzaG9ydCcsIGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KTsgfQpmdW5jdGlvbiBmbXRUaW1lKGQpIHsgcmV0dXJuIGQudG9Mb2NhbGVUaW1lU3RyaW5nKCdlbi1HQicsIHsgaG91cjogJ251bWVyaWMnLCBtaW51dGU6ICcyLWRpZ2l0JyB9KTsgfQpmdW5jdGlvbiB0b2FzdChtKSB7IGNvbnN0IHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QnKTsgdC50ZXh0Q29udGVudCA9IG07IHQuY2xhc3NMaXN0LmFkZCgnb24nKTsgY2xlYXJUaW1lb3V0KHQuX2gpOyB0Ll9oID0gc2V0VGltZW91dCgoKSA9PiB0LmNsYXNzTGlzdC5yZW1vdmUoJ29uJyksIDI2MDApOyB9CmZ1bmN0aW9uIGFsbENhdHMoKSB7CiAgY29uc3QgYiA9IFMuZGF0YS5idWlsdGlucy5tYXAoYyA9PiAoeyBuYW1lOiBjLm5hbWUsIHNob3J0OiBjLnNob3J0LCBpY29uOiBjLmljb24sIGNvbG9yOiBjLmNvbG9yIH0pKTsKICByZXR1cm4gYi5jb25jYXQoKFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5tYXAoYyA9PiAoeyBuYW1lOiBjLm5hbWUsIHNob3J0OiBjLm5hbWUsIGljb246IGMuaWNvbiB8fCAn8J-Pt--4jycsIGNvbG9yOiBjLmNvbG9yIHx8ICcjMTBCOTgxJywgY3VzdG9tOiB0cnVlIH0pKSk7Cn0KZnVuY3Rpb24gY2F0KG5hbWUpIHsgcmV0dXJuIGFsbENhdHMoKS5maW5kKGMgPT4gYy5uYW1lID09PSBuYW1lKSB8fCB7IG5hbWU6IG5hbWUgfHwgJ090aGVyJywgc2hvcnQ6IG5hbWUgfHwgJ090aGVyJywgaWNvbjogJ_Cfj7fvuI8nLCBjb2xvcjogJyM3ODcxNkMnIH07IH0KZnVuY3Rpb24gdHhzKCkgeyByZXR1cm4gKFMuZGF0YS50cmFuc2FjdGlvbnMgfHwgW10pLm1hcCh0ID0-IE9iamVjdC5hc3NpZ24oe30sIHQsIHsgZDogbmV3IERhdGUodC5kYXRlKSwgYW1vdW50OiBOdW1iZXIodC5hbW91bnQpIH0pKTsgfQpmdW5jdGlvbiBtYWluQ3VyKGxpc3QpIHsgcmV0dXJuIGxpc3QuZmlsdGVyKHQgPT4gdC5jdXJyZW5jeSA9PT0gUy5kYXRhLmN1cnJlbmN5KTsgfQpmdW5jdGlvbiBzdW0obGlzdCkgeyByZXR1cm4gbGlzdC5yZWR1Y2UoKGEsIHQpID0-IGEgKyB0LmFtb3VudCwgMCk7IH0KZnVuY3Rpb24gaW5SYW5nZSh0LCBzLCBlKSB7IHJldHVybiB0LmQgPj0gcyAmJiB0LmQgPCBlOyB9CmZ1bmN0aW9uIGljb0hUTUwoYywgc2l6ZSkgeyByZXR1cm4gYDxkaXYgY2xhc3M9ImljbyIgc3R5bGU9ImJhY2tncm91bmQ6JHtjLmNvbG9yfTIyOyR7c2l6ZSA_IGB3aWR0aDoke3NpemV9cHg7aGVpZ2h0OiR7c2l6ZX1weGAgOiAnJ30iPiR7Yy5pY29ufTwvZGl2PmA7IH0KZnVuY3Rpb24gaGFzTWVyY2hhbnQodCkgeyByZXR1cm4gdC5tZXJjaGFudCAmJiAhWyd1bmtub3duJywnYXBwbGUgcGF5JywnY2FzaCddLmluY2x1ZGVzKFN0cmluZyh0Lm1lcmNoYW50KS50b0xvd2VyQ2FzZSgpKTsgfQoKLy8gLS0tLS0tLS0tLSBsYXlvdXQgLS0tLS0tLS0tLQpmdW5jdGlvbiByZW5kZXJUYWJzKCkgewogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJzJykuaW5uZXJIVE1MID0gVEFCUy5tYXAoKFtpZCwgaSwgbF0pID0-CiAgICBgPGJ1dHRvbiBjbGFzcz0iJHtTLnRhYiA9PT0gaWQgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJnbygnJHtpZH0nKSI-PHNwYW4gY2xhc3M9ImkiPiR7aX08L3NwYW4-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpOwp9CmZ1bmN0aW9uIGdvKHRhYikgeyBTLnRhYiA9IHRhYjsgcmVuZGVyKCk7IHdpbmRvdy5zY3JvbGxUbyh7IHRvcDogMCB9KTsgfQpmdW5jdGlvbiByZW5kZXIoKSB7CiAgaWYgKCFTLmRhdGEpIHJldHVybjsKICByZW5kZXJUYWJzKCk7CiAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlJykudGV4dENvbnRlbnQgPSBUQUJTLmZpbmQodCA9PiB0WzBdID09PSBTLnRhYilbMl07CiAgY29uc3QgdiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWV3Jyk7CiAgdi5pbm5lckhUTUwgPSAoeyBvdmVydmlldzogdmlld092ZXJ2aWV3LCB0cmFuc2FjdGlvbnM6IHZpZXdUcmFuc2FjdGlvbnMsIGluc2lnaHRzOiB2aWV3SW5zaWdodHMsIGJ1ZGdldHM6IHZpZXdCdWRnZXRzLCBzZXR0aW5nczogdmlld1NldHRpbmdzIH0pW1MudGFiXSgpOwp9CgovLyAtLS0tLS0tLS0tIGNoYXJ0cyAoaW5saW5lIFNWRykgLS0tLS0tLS0tLQpmdW5jdGlvbiBkb251dChzbGljZXMsIHRvdGFsLCBsYWJlbCkgewogIGNvbnN0IFIgPSA3MCwgciA9IDQ2LCBDID0gOTA7IGxldCBhID0gLU1hdGguUEkgLyAyLCBvdXQgPSAnJzsKICBpZiAoIXRvdGFsKSByZXR1cm4gJyc7CiAgc2xpY2VzLmZvckVhY2gocyA9PiB7CiAgICBjb25zdCBmID0gcy52YWx1ZSAvIHRvdGFsLCBhMiA9IGEgKyBmICogTWF0aC5QSSAqIDIgLSAwLjAyOwogICAgY29uc3QgbGFyZ2UgPSBmID4gMC41ID8gMSA6IDA7CiAgICBjb25zdCBwID0gKGFuZywgcmFkKSA9PiBbQyArIHJhZCAqIE1hdGguY29zKGFuZyksIEMgKyByYWQgKiBNYXRoLnNpbihhbmcpXTsKICAgIGNvbnN0IFt4MSwgeTFdID0gcChhLCBSKSwgW3gyLCB5Ml0gPSBwKGEyLCBSKSwgW3gzLCB5M10gPSBwKGEyLCByKSwgW3g0LCB5NF0gPSBwKGEsIHIpOwogICAgb3V0ICs9IGA8cGF0aCBkPSJNJHt4MX0sJHt5MX0gQSR7Un0sJHtSfSAwICR7bGFyZ2V9IDEgJHt4Mn0sJHt5Mn0gTCR7eDN9LCR7eTN9IEEke3J9LCR7cn0gMCAke2xhcmdlfSAwICR7eDR9LCR7eTR9IFoiIGZpbGw9IiR7cy5jb2xvcn0iLz5gOwogICAgYSArPSBmICogTWF0aC5QSSAqIDI7CiAgfSk7CiAgcmV0dXJuIGA8c3ZnIHZpZXdCb3g9IjAgMCAxODAgMTgwIiBzdHlsZT0id2lkdGg6MTgwcHg7aGVpZ2h0OjE4MHB4O2Rpc3BsYXk6YmxvY2s7bWFyZ2luOjAgYXV0byI-JHtvdXR9CiAgICA8dGV4dCB4PSI5MCIgeT0iODQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIHN0eWxlPSJmb250LXNpemU6MTFweCI-JHtlc2MobGFiZWwpfTwvdGV4dD4KICAgIDx0ZXh0IHg9IjkwIiB5PSIxMDQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIHN0eWxlPSJmb250LXNpemU6MTVweDtmb250LXdlaWdodDo3MDA7ZmlsbDp2YXIoLS10ZXh0KSI-JHtlc2Moc2hvcnQodG90YWwpKX08L3RleHQ-PC9zdmc-YDsKfQpmdW5jdGlvbiBiYXJzKGl0ZW1zLCBvcHRzKSB7CiAgLy8gaXRlbXM6IFt7bGFiZWwsIHZhbHVlLCB2YWx1ZTI_LCBoaWdobGlnaHQ_fV0KICBjb25zdCBXID0gNjAwLCBIID0gMTkwLCBQID0gMzQsIG4gPSBpdGVtcy5sZW5ndGggfHwgMSwgbWF4ID0gTWF0aC5tYXgoMSwgLi4uaXRlbXMubWFwKGkgPT4gTWF0aC5tYXgoaS52YWx1ZSwgaS52YWx1ZTIgfHwgMCkpKTsKICBjb25zdCBidyA9IChXIC0gUCAtIDgpIC8gbiwgaW5uZXIgPSBvcHRzICYmIG9wdHMucGFpciA_IGJ3ICogMC4zNiA6IGJ3ICogMC42OwogIGxldCBnID0gJyc7CiAgZm9yIChsZXQgayA9IDA7IGsgPD0gMzsgaysrKSB7IGNvbnN0IHkgPSAxMCArIChIIC0gNDApICogKDEgLSBrIC8gMyk7IGcgKz0gYDxsaW5lIHgxPSIke1B9IiB4Mj0iJHtXfSIgeTE9IiR7eX0iIHkyPSIke3l9IiBzdHJva2U9InZhcigtLXN0cm9rZSkiLz48dGV4dCB4PSIke1AgLSA2fSIgeT0iJHt5ICsgNH0iIHRleHQtYW5jaG9yPSJlbmQiPiR7TWF0aC5yb3VuZChtYXggKiBrIC8gMyl9PC90ZXh0PmA7IH0KICBpdGVtcy5mb3JFYWNoKChpdCwgaSkgPT4gewogICAgY29uc3QgeCA9IFAgKyA0ICsgaSAqIGJ3ICsgKGJ3IC0gKG9wdHMgJiYgb3B0cy5wYWlyID8gaW5uZXIgKiAyICsgNCA6IGlubmVyKSkgLyAyOwogICAgY29uc3QgaDEgPSAoSCAtIDQwKSAqIGl0LnZhbHVlIC8gbWF4LCB5MSA9IDEwICsgKEggLSA0MCkgLSBoMTsKICAgIGlmIChvcHRzICYmIG9wdHMucGFpcikgewogICAgICBjb25zdCBoMiA9IChIIC0gNDApICogKGl0LnZhbHVlMiB8fCAwKSAvIG1heDsKICAgICAgZyArPSBgPHJlY3QgeD0iJHt4fSIgeT0iJHt5MX0iIHdpZHRoPSIke2lubmVyfSIgaGVpZ2h0PSIke2gxfSIgcng9IjQiIGZpbGw9InZhcigtLW11dGVkKSIgb3BhY2l0eT0iLjI4Ii8-YDsKICAgICAgZyArPSBgPHJlY3QgeD0iJHt4ICsgaW5uZXIgKyA0fSIgeT0iJHsxMCArIChIIC0gNDApIC0gaDJ9IiB3aWR0aD0iJHtpbm5lcn0iIGhlaWdodD0iJHtoMn0iIHJ4PSI0IiBmaWxsPSIke2l0LmNvbG9yIHx8ICd2YXIoLS1lbTIpJ30iLz5gOwogICAgfSBlbHNlIHsKICAgICAgZyArPSBgPHJlY3QgeD0iJHt4fSIgeT0iJHt5MX0iIHdpZHRoPSIke2lubmVyfSIgaGVpZ2h0PSIke01hdGgubWF4KGgxLCBpdC52YWx1ZSA_IDIgOiAwKX0iIHJ4PSI1IiBmaWxsPSJ2YXIoLS1lbTIpIiBvcGFjaXR5PSIke2l0LmhpZ2hsaWdodCA9PT0gZmFsc2UgPyAuMzUgOiAxfSI-PHRpdGxlPiR7ZXNjKGl0LmxhYmVsKX06ICR7ZXNjKG1vbmV5KGl0LnZhbHVlKSl9PC90aXRsZT48L3JlY3Q-YDsKICAgICAgaWYgKGl0LmRvdCkgeyBjb25zdCB5ZCA9IDEwICsgKEggLSA0MCkgKiAoMSAtIGl0LmRvdCAvIG1heCk7IGcgKz0gYDxjaXJjbGUgY3g9IiR7eCArIGlubmVyIC8gMn0iIGN5PSIke3lkfSIgcj0iNC41IiBmaWxsPSJ2YXIoLS1ibHVlKSIvPmA7IH0KICAgIH0KICAgIGlmICghb3B0cyB8fCAhb3B0cy5sYWJlbEV2ZXJ5IHx8IGkgJSBvcHRzLmxhYmVsRXZlcnkgPT09IDApIGcgKz0gYDx0ZXh0IHg9IiR7UCArIDQgKyBpICogYncgKyBidyAvIDJ9IiB5PSIke0ggLSAxMn0iIHRleHQtYW5jaG9yPSJtaWRkbGUiPiR7ZXNjKGl0LmxhYmVsKX08L3RleHQ-YDsKICB9KTsKICBpZiAob3B0cyAmJiBvcHRzLmF2ZykgeyBjb25zdCB5ID0gMTAgKyAoSCAtIDQwKSAqICgxIC0gb3B0cy5hdmcgLyBtYXgpOyBnICs9IGA8bGluZSB4MT0iJHtQfSIgeDI9IiR7V30iIHkxPSIke3l9IiB5Mj0iJHt5fSIgc3Ryb2tlPSJ2YXIoLS1tdXRlZCkiIHN0cm9rZS1kYXNoYXJyYXk9IjQgNCIvPmA7IH0KICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwICR7V30gJHtIfSIgc3R5bGU9IndpZHRoOjEwMCU7aGVpZ2h0OmF1dG8iPiR7Z308L3N2Zz5gOwp9CmZ1bmN0aW9uIHBhY2VDaGFydCh0aGlzUnVuLCBsYXN0UnVuKSB7CiAgY29uc3QgVyA9IDYwMCwgSCA9IDIwMCwgUCA9IDQwLCBtYXggPSBNYXRoLm1heCgxLCAuLi50aGlzUnVuLCAuLi5sYXN0UnVuKTsKICBjb25zdCBYID0gZCA9PiBQICsgKFcgLSBQIC0gMTApICogKGQgLSAxKSAvIDMwLCBZID0gdiA9PiAxMiArIChIIC0gNDQpICogKDEgLSB2IC8gbWF4KTsKICBjb25zdCBwYXRoID0gcnVuID0-IHJ1bi5tYXAoKHYsIGkpID0-IGAke2kgPyAnTCcgOiAnTSd9JHtYKGkgKyAxKX0sJHtZKHYpfWApLmpvaW4oJycpOwogIGxldCBnID0gJyc7CiAgZm9yIChsZXQgayA9IDA7IGsgPD0gMzsgaysrKSB7IGNvbnN0IHkgPSBZKG1heCAqIGsgLyAzKTsgZyArPSBgPGxpbmUgeDE9IiR7UH0iIHgyPSIke1d9IiB5MT0iJHt5fSIgeTI9IiR7eX0iIHN0cm9rZT0idmFyKC0tc3Ryb2tlKSIvPjx0ZXh0IHg9IiR7UCAtIDZ9IiB5PSIke3kgKyA0fSIgdGV4dC1hbmNob3I9ImVuZCI-JHtNYXRoLnJvdW5kKG1heCAqIGsgLyAzKX08L3RleHQ-YDsgfQogIFsxLCA4LCAxNSwgMjIsIDI5XS5mb3JFYWNoKGQgPT4gZyArPSBgPHRleHQgeD0iJHtYKGQpfSIgeT0iJHtIIC0gMTB9IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj4ke2R9PC90ZXh0PmApOwogIGlmIChsYXN0UnVuLmxlbmd0aCkgZyArPSBgPHBhdGggZD0iJHtwYXRoKGxhc3RSdW4pfSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ2YXIoLS1tdXRlZCkiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWRhc2hhcnJheT0iNSA0IiBvcGFjaXR5PSIuNyIvPmA7CiAgaWYgKHRoaXNSdW4ubGVuZ3RoKSB7CiAgICBnICs9IGA8cGF0aCBkPSIke3BhdGgodGhpc1J1bil9IEwke1godGhpc1J1bi5sZW5ndGgpfSwke1koMCl9IEwke1goMSl9LCR7WSgwKX0gWiIgZmlsbD0idmFyKC0tZW0yKSIgb3BhY2l0eT0iLjE1Ii8-YDsKICAgIGcgKz0gYDxwYXRoIGQ9IiR7cGF0aCh0aGlzUnVuKX0iIGZpbGw9Im5vbmUiIHN0cm9rZT0idmFyKC0tZW0yKSIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8-YDsKICB9CiAgcmV0dXJuIGA8c3ZnIHZpZXdCb3g9IjAgMCAke1d9ICR7SH0iIHN0eWxlPSJ3aWR0aDoxMDAlO2hlaWdodDphdXRvIj4ke2d9PC9zdmc-YDsKfQpmdW5jdGlvbiByaW5nKHJhdGlvLCBjb2xvciwgc2l6ZSkgewogIGNvbnN0IHIgPSAzNCwgYyA9IDIgKiBNYXRoLlBJICogciwgZiA9IE1hdGgubWluKHJhdGlvLCAxKTsKICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwIDg0IDg0IiBzdHlsZT0id2lkdGg6JHtzaXplIHx8IDg0fXB4O2hlaWdodDoke3NpemUgfHwgODR9cHg7ZmxleDpub25lIj4KICAgIDxjaXJjbGUgY3g9IjQyIiBjeT0iNDIiIHI9IiR7cn0iIGZpbGw9Im5vbmUiIHN0cm9rZT0iJHtjb2xvcn0iIHN0cm9rZS1vcGFjaXR5PSIuMTUiIHN0cm9rZS13aWR0aD0iMTAiLz4KICAgIDxjaXJjbGUgY3g9IjQyIiBjeT0iNDIiIHI9IiR7cn0iIGZpbGw9Im5vbmUiIHN0cm9rZT0iJHtjb2xvcn0iIHN0cm9rZS13aWR0aD0iMTAiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWRhc2hhcnJheT0iJHtjICogZn0gJHtjfSIgdHJhbnNmb3JtPSJyb3RhdGUoLTkwIDQyIDQyKSIvPgogICAgPHRleHQgeD0iNDIiIHk9IjQ3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBzdHlsZT0iZm9udC1zaXplOjE1cHg7Zm9udC13ZWlnaHQ6NzAwO2ZpbGw6dmFyKC0tdGV4dCkiPiR7TWF0aC5yb3VuZChyYXRpbyAqIDEwMCl9JTwvdGV4dD48L3N2Zz5gOwp9CgovLyAtLS0tLS0tLS0tIHJvd3MgLS0tLS0tLS0tLQpmdW5jdGlvbiB0eFJvdyh0KSB7CiAgY29uc3QgYyA9IGNhdCh0LmNhdGVnb3J5KTsKICBjb25zdCBpbnN0ID0gaW5zdEluZm8odCk7CiAgY29uc3Qgc3ViID0gW2ZtdFRpbWUodC5kKSwgdC5iYW5rLCB0LnR5cGUgPT09ICd0cmFuc2ZlcicgPyAnaW50ZXJuYWwgdHJhbnNmZXInIDogJycsIGluc3QgPyBgaW5zdGFsbWVudCAke2luc3QuaX0vJHtpbnN0Lm59YCA6ICcnXS5maWx0ZXIoQm9vbGVhbikuam9pbignIMK3ICcpOwogIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJlZGl0VHgoJyR7dC5pZH0nKSI-JHtpY29IVE1MKGMpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9JHtOdW1iZXIodC5yZXZpZXcpID8gJyA8c3BhbiBjbGFzcz0id2FybiI-4pePPC9zcGFuPicgOiAnJ308L2Rpdj4KICAgIDxkaXYgY2xhc3M9InMiPiR7ZXNjKHN1Yil9PC9kaXY-PC9kaXY-PGRpdiBjbGFzcz0iYW10ICR7dC50eXBlID09PSAnaW5jb21lJyA_ICdwb3MnIDogJyd9IiAke3QudHlwZSA9PT0gJ3RyYW5zZmVyJyA_ICdzdHlsZT0iY29sb3I6dmFyKC0tbXV0ZWQpIiB0aXRsZT0iSW50ZXJuYWwgdHJhbnNmZXIg4oCTIG5vdCBjb3VudGVkIicgOiAnJ30-JHt0LnR5cGUgPT09ICdpbmNvbWUnID8gJysnIDogdC50eXBlID09PSAndHJhbnNmZXInID8gJ-KHhCAnIDogJ-KIkid9JHtlc2MobW9uZXkodC5hbW91bnQsIHQuY3VycmVuY3kpKX08L2Rpdj48L2Rpdj5gOwp9CgovLyAtLS0tLS0tLS0tIE92ZXJ2aWV3IC0tLS0tLS0tLS0KZnVuY3Rpb24gYnVkZ2V0U3RhdHVzKGIsIHdoaWNoKSB7CiAgY29uc3QgaXYgPSBidWRnZXRJbnRlcnZhbChiLCB3aGljaCk7CiAgY29uc3Qgc3BlbnQgPSBzdW0obWFpbkN1cih0eHMoKSkuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScgJiYgaW5SYW5nZSh0LCBpdi5zLCBpdi5lKSAmJiAoIWIuY2F0ZWdvcnkgfHwgdC5jYXRlZ29yeSA9PT0gYi5jYXRlZ29yeSkpKTsKICBjb25zdCByYXRpbyA9IHNwZW50IC8gKE51bWJlcihiLmxpbWl0KSB8fCAxKTsKICBjb25zdCBsZXZlbCA9IHJhdGlvID49IDEgPyAnb3ZlcicgOiByYXRpbyA-PSBOdW1iZXIoYi53YXJuQXQgfHwgMC44KSA_ICd3YXJuJyA6ICdvayc7CiAgcmV0dXJuIHsgc3BlbnQsIHJhdGlvLCBsZXZlbCwgaXYsIGxlZnQ6IE51bWJlcihiLmxpbWl0KSAtIHNwZW50IH07Cn0KZnVuY3Rpb24gYnVkZ2V0SW50ZXJ2YWwoYiwgd2hpY2gpIHsKICBjb25zdCBub3cgPSBuZXcgRGF0ZSgpOyBsZXQgcywgZTsKICBzd2l0Y2ggKGIucGVyaW9kKSB7CiAgICBjYXNlICdkYWlseSc6IHMgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSwgbm93LmdldE1vbnRoKCksIG5vdy5nZXREYXRlKCkpOyBlID0gbmV3IERhdGUocyk7IGUuc2V0RGF0ZShlLmdldERhdGUoKSArIDEpOyBicmVhazsKICAgIGNhc2UgJ3dlZWtseSc6IHMgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSwgbm93LmdldE1vbnRoKCksIG5vdy5nZXREYXRlKCkgLSAoKG5vdy5nZXREYXkoKSArIDYpICUgNykpOyBlID0gbmV3IERhdGUocyk7IGUuc2V0RGF0ZShlLmdldERhdGUoKSArIDcpOyBicmVhazsKICAgIGNhc2UgJ3llYXJseSc6IHMgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSwgMCwgMSk7IGUgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSArIDEsIDAsIDEpOyBicmVhazsKICAgIGNhc2UgJ2N1c3RvbSc6IHMgPSBuZXcgRGF0ZShiLnN0YXJ0KTsgZSA9IG5ldyBEYXRlKGIuZW5kKTsgZS5zZXREYXRlKGUuZ2V0RGF0ZSgpICsgMSk7IGJyZWFrOwogICAgZGVmYXVsdDogcyA9IGZpcnN0T2ZNb250aChub3cpOyBlID0gYWRkTW9udGhzKG5vdywgMSk7CiAgfQogIGlmICh3aGljaCA9PT0gJ3ByZXZpb3VzJykgeyBjb25zdCBsZW4gPSBlIC0gczsgZSA9IG5ldyBEYXRlKHMpOyBzID0gbmV3IERhdGUocyAtIGxlbik7CiAgICBpZiAoYi5wZXJpb2QgPT09ICdtb250aGx5JykgeyBzID0gYWRkTW9udGhzKGUsIC0xKTsgfSBpZiAoYi5wZXJpb2QgPT09ICd5ZWFybHknKSB7IHMgPSBuZXcgRGF0ZShlLmdldEZ1bGxZZWFyKCkgLSAxLCAwLCAxKTsgfSB9CiAgcmV0dXJuIHsgcywgZSB9Owp9CmZ1bmN0aW9uIHBlcmlvZExhYmVsKGIpIHsKICBpZiAoYi5wZXJpb2QgIT09ICdjdXN0b20nKSByZXR1cm4geyBkYWlseTogJ0RhaWx5Jywgd2Vla2x5OiAnV2Vla2x5JywgbW9udGhseTogJ01vbnRobHknLCB5ZWFybHk6ICdZZWFybHknIH1bYi5wZXJpb2RdIHx8ICdNb250aGx5JzsKICBjb25zdCBpdiA9IGJ1ZGdldEludGVydmFsKGIpOyBjb25zdCBlbmQgPSBuZXcgRGF0ZShpdi5lIC0gMSk7CiAgcmV0dXJuIGZtdERhdGUoaXYucywgeyBkYXk6ICdudW1lcmljJywgbW9udGg6ICdzaG9ydCcgfSkgKyAnIOKAkyAnICsgZm10RGF0ZShlbmQsIHsgZGF5OiAnbnVtZXJpYycsIG1vbnRoOiAnc2hvcnQnIH0pOwp9CmZ1bmN0aW9uIGxldmVsQ29sb3IobCkgeyByZXR1cm4gbCA9PT0gJ292ZXInID8gJ3ZhcigtLWRhbmdlciknIDogbCA9PT0gJ3dhcm4nID8gJ3ZhcigtLXdhcm4pJyA6ICd2YXIoLS1lbTIpJzsgfQoKZnVuY3Rpb24gdmlld092ZXJ2aWV3KCkgewogIGNvbnN0IGFsbCA9IG1haW5DdXIodHhzKCkpLCBtMCA9IFMubW9udGgsIG0xID0gYWRkTW9udGhzKG0wLCAxKSwgbm93ID0gbmV3IERhdGUoKTsKICBjb25zdCBpc0N1ciA9IG0wLmdldFRpbWUoKSA9PT0gZmlyc3RPZk1vbnRoKG5vdykuZ2V0VGltZSgpOwogIGNvbnN0IG1vbnRoID0gYWxsLmZpbHRlcih0ID0-IGluUmFuZ2UodCwgbTAsIG0xKSk7CiAgY29uc3QgZXhwID0gbW9udGguZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScpLCBpbmMgPSBtb250aC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdpbmNvbWUnKTsKICBjb25zdCBzcGVudCA9IHN1bShleHApLCBpbmNvbWUgPSBzdW0oaW5jKSwgbmV0ID0gaW5jb21lIC0gc3BlbnQ7CiAgY29uc3Qgb3ZlcmFsbCA9IChTLmRhdGEuYnVkZ2V0cyB8fCBbXSkuZmluZChiID0-ICFiLmNhdGVnb3J5ICYmIChiLnBlcmlvZCB8fCAnbW9udGhseScpID09PSAnbW9udGhseScpOwogIGNvbnN0IGJ1ZGdldCA9IG92ZXJhbGwgPyBOdW1iZXIob3ZlcmFsbC5saW1pdCkgOiAwOwogIGNvbnN0IGRheXNJbiA9IG5ldyBEYXRlKG0wLmdldEZ1bGxZZWFyKCksIG0wLmdldE1vbnRoKCkgKyAxLCAwKS5nZXREYXRlKCk7CiAgY29uc3Qgc2FmZSA9IGJ1ZGdldCAmJiBpc0N1ciA_IE1hdGgubWF4KGJ1ZGdldCAtIHNwZW50LCAwKSAvIChkYXlzSW4gLSBub3cuZ2V0RGF0ZSgpICsgMSkgOiAwOwogIGNvbnN0IHRvZGF5ID0gc3VtKGV4cC5maWx0ZXIodCA9PiBzYW1lRGF5KHQuZCwgbm93KSkpOwogIGNvbnN0IHdrU3RhcnQgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSwgbm93LmdldE1vbnRoKCksIG5vdy5nZXREYXRlKCkgLSAoKG5vdy5nZXREYXkoKSArIDYpICUgNykpOwogIGNvbnN0IHdlZWsgPSBzdW0oYWxsLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnICYmIHQuZCA-PSB3a1N0YXJ0KSk7CiAgY29uc3QgZWxhcHNlZCA9IGlzQ3VyID8gbm93LmdldERhdGUoKSA6IGRheXNJbjsKICBjb25zdCBieUNhdCA9IGdyb3VwU3VtKGV4cCwgdCA9PiB0LmNhdGVnb3J5KTsKICBjb25zdCBhbGVydHMgPSAoUy5kYXRhLmJ1ZGdldHMgfHwgW10pLm1hcChiID0-ICh7IGIsIHM6IGJ1ZGdldFN0YXR1cyhiKSB9KSkuZmlsdGVyKHggPT4geC5zLmxldmVsICE9PSAnb2snKTsKCiAgbGV0IGh0bWwgPSBgPGRpdiBjbGFzcz0ic3dpdGNoZXIiPjxidXR0b24gb25jbGljaz0iUy5tb250aD1hZGRNb250aHMoUy5tb250aCwtMSk7cmVuZGVyKCkiPuKAuTwvYnV0dG9uPgogICAgPGI-JHttMC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ2xvbmcnLCB5ZWFyOiAnbnVtZXJpYycgfSl9PC9iPgogICAgPGJ1dHRvbiAke2lzQ3VyID8gJ2Rpc2FibGVkJyA6ICcnfSBvbmNsaWNrPSJTLm1vbnRoPWFkZE1vbnRocyhTLm1vbnRoLDEpO3JlbmRlcigpIj7igLo8L2J1dHRvbj48L2Rpdj4KICA8ZGl2IGNsYXNzPSJoZXJvIiBvbmNsaWNrPSJnbygndHJhbnNhY3Rpb25zJykiPgogICAgPGRpdiBjbGFzcz0ibGJsIj48c3Bhbj5OZXQgJHtpc0N1ciA_ICd0aGlzIG1vbnRoJyA6ICdpbiAnICsgbTAudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdsb25nJyB9KX08L3NwYW4-PHNwYW4gY2xhc3M9InRpbnkiPlRyYW5zYWN0aW9ucyDigLo8L3NwYW4-PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJiaWciPiR7bmV0ID49IDAgPyAnKycgOiAn4oiSJ30ke2VzYyhtb25leShNYXRoLmFicyhuZXQpKSl9PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJmaWdzIj48ZGl2PjxzcGFuPuKGmSBJbmNvbWU8L3NwYW4-PGI-JHtlc2MobW9uZXkoaW5jb21lKSl9PC9iPjwvZGl2PjxkaXY-PHNwYW4-4oaXIEV4cGVuc2VzPC9zcGFuPjxiPiR7ZXNjKG1vbmV5KHNwZW50KSl9PC9iPjwvZGl2PjwvZGl2PgogICAgJHtidWRnZXQgPyBgPGRpdiBjbGFzcz0iYmFyIj48aSBzdHlsZT0id2lkdGg6JHtNYXRoLm1pbigxMDAsIHNwZW50IC8gYnVkZ2V0ICogMTAwKX0lOyR7c3BlbnQgPiBidWRnZXQgPyAnYmFja2dyb3VuZDojRkNBNUE1JyA6ICcnfSI-PC9pPjwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJsYmwgdGlueSI-PHNwYW4-JHtzcGVudCA8PSBidWRnZXQgPyBlc2MobW9uZXkoYnVkZ2V0IC0gc3BlbnQpKSArICcgbGVmdCcgOiAnT3ZlciBieSAnICsgZXNjKG1vbmV5KHNwZW50IC0gYnVkZ2V0KSl9PC9zcGFuPjxzcGFuPiR7TWF0aC5yb3VuZChzcGVudCAvIGJ1ZGdldCAqIDEwMCl9JSBvZiAke2VzYyhzaG9ydChidWRnZXQpKX08L3NwYW4-PC9kaXY-YCA6ICcnfQogICAgJHtzYWZlID8gYDxkaXYgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-8J-boe-4jyBTYWZlIHRvIHNwZW5kOiA8Yj4ke2VzYyhtb25leShzYWZlKSl9PC9iPiAvIGRheTwvZGl2PmAgOiAnJ30KICAgIDxkaXYgY2xhc3M9ImNoaXBzIiBzdHlsZT0ibWFyZ2luLXRvcDoxMnB4Ij48c3BhbiBjbGFzcz0iY2hpcCI-8J-nviAke21vbnRoLmxlbmd0aH08L3NwYW4-PC9kaXY-CiAgPC9kaXY-YDsKICBpZiAoaXNDdXIpIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImdyaWQzIiBzdHlsZT0ibWFyZ2luLWJvdHRvbToxNnB4Ij4KICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPuKYgO-4jyBUb2RheTwvc3Bhbj48Yj4ke2VzYyhzaG9ydCh0b2RheSkpfTwvYj48L2Rpdj4KICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPvCfk4UgVGhpcyB3ZWVrPC9zcGFuPjxiPiR7ZXNjKHNob3J0KHdlZWspKX08L2I-PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7wn5OIIERhaWx5IGF2Zzwvc3Bhbj48Yj4ke2VzYyhzaG9ydChzcGVudCAvIGVsYXBzZWQpKX08L2I-PC9kaXY-PC9kaXY-YDsKICBodG1sICs9ICc8ZGl2IGNsYXNzPSJjb2xzIj48ZGl2Pic7CiAgaWYgKGFsZXJ0cy5sZW5ndGgpIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNhcmQiPjxoMz48c3Bhbj7imqDvuI8gQnVkZ2V0IGFsZXJ0czwvc3Bhbj48L2gzPiR7YWxlcnRzLm1hcCh4ID0-CiAgICBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJnbygnYnVkZ2V0cycpIj4ke2ljb0hUTUwoeC5iLmNhdGVnb3J5ID8gY2F0KHguYi5jYXRlZ29yeSkgOiB7IGljb246ICfwn46vJywgY29sb3I6ICcjMTBCOTgxJyB9LCAzNCl9PGRpdiBjbGFzcz0ibWFpbiI-PGRpdiBjbGFzcz0idCI-JHtlc2MoeC5iLmNhdGVnb3J5IHx8ICdPdmVyYWxsJyl9IMK3ICR7ZXNjKHBlcmlvZExhYmVsKHguYikpfTwvZGl2PjwvZGl2PgogICAgIDxiIHN0eWxlPSJjb2xvcjoke2xldmVsQ29sb3IoeC5zLmxldmVsKX0iPiR7TWF0aC5yb3VuZCh4LnMucmF0aW8gKiAxMDApfSU8L2I-PC9kaXY-YCkuam9pbignJyl9PC9kaXY-YDsKICBpZiAoYnlDYXQubGVuZ3RoKSBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-V2hlcmUgaXQgd2VudCA8c21hbGw-JHtieUNhdC5sZW5ndGh9IGNhdGVnb3JpZXM8L3NtYWxsPjwvaDM-CiAgICAke2RvbnV0KGJ5Q2F0Lm1hcCgoW2ssIHZdKSA9PiAoeyB2YWx1ZTogdiwgY29sb3I6IGNhdChrKS5jb2xvciB9KSksIHNwZW50LCAnU3BlbnQnKX0KICAgICR7YnlDYXQubWFwKChbaywgdl0pID0-IGNhdEJhcihrLCB2LCBzcGVudCwgZXhwLmZpbHRlcih0ID0-IHQuY2F0ZWdvcnkgPT09IGspLmxlbmd0aCkpLmpvaW4oJycpfTwvZGl2PmA7CiAgaHRtbCArPSAnPC9kaXY-PGRpdj4nOwogIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5SZWNlbnQgPHNtYWxsPiR7bW9udGgubGVuZ3RoID8gJycgOiAnJ308L3NtYWxsPjwvaDM-JHttb250aC5sZW5ndGgKICAgID8gbW9udGguc29ydCgoYSwgYikgPT4gYi5kIC0gYS5kKS5zbGljZSgwLCA4KS5tYXAodHhSb3cpLmpvaW4oJycpCiAgICA6IGA8ZGl2IGNsYXNzPSJlbXB0eSI-PGRpdiBjbGFzcz0iZSI-8J-nvjwvZGl2Pk5vIHRyYW5zYWN0aW9ucyB0aGlzIG1vbnRoIHlldC48YnI-PHNwYW4gY2xhc3M9InNtYWxsIj5CYW5rIFNNUyBmcm9tIHlvdXIgaVBob25lIFNob3J0Y3V0IGFwcGVhciBoZXJlIGF1dG9tYXRpY2FsbHkuPC9zcGFuPjwvZGl2PmB9PC9kaXY-YDsKICBodG1sICs9ICc8L2Rpdj48L2Rpdj4nOwogIHJldHVybiBodG1sOwp9CmZ1bmN0aW9uIGdyb3VwU3VtKGxpc3QsIGZuKSB7CiAgY29uc3QgbSA9IHt9OyBsaXN0LmZvckVhY2godCA9PiB7IGNvbnN0IGsgPSBmbih0KTsgbVtrXSA9IChtW2tdIHx8IDApICsgdC5hbW91bnQ7IH0pOwogIHJldHVybiBPYmplY3QuZW50cmllcyhtKS5zb3J0KChhLCBiKSA9PiBiWzFdIC0gYVsxXSk7Cn0KZnVuY3Rpb24gY2F0QmFyKG5hbWUsIHYsIHRvdGFsLCBjb3VudCkgewogIGNvbnN0IGMgPSBjYXQobmFtZSksIHBjdCA9IHRvdGFsID8gdiAvIHRvdGFsIDogMDsKICByZXR1cm4gYDxkaXYgY2xhc3M9InJvdyIgb25jbGljaz0iUy50eC5jYXQ9JyR7ZXNjKG5hbWUpfSc7Z28oJ3RyYW5zYWN0aW9ucycpIj4ke2ljb0hUTUwoYywgMzYpfTxkaXYgY2xhc3M9Im1haW4iPgogICAgPGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj48c3BhbiBjbGFzcz0idCI-JHtlc2MoYy5uYW1lKX08L3NwYW4-PHNwYW4gY2xhc3M9ImFtdCI-JHtlc2MobW9uZXkodikpfTwvc3Bhbj48L2Rpdj4KICAgIDxkaXYgY2xhc3M9InByb2dyZXNzIj48aSBzdHlsZT0id2lkdGg6JHtNYXRoLm1heCgzLCBwY3QgKiAxMDApfSU7YmFja2dyb3VuZDoke2MuY29sb3J9Ij48L2k-PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJzIiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj48c3Bhbj4ke2NvdW50fSB0cmFuc2FjdGlvbiR7Y291bnQgPT09IDEgPyAnJyA6ICdzJ308L3NwYW4-PHNwYW4-JHtNYXRoLnJvdW5kKHBjdCAqIDEwMCl9JTwvc3Bhbj48L2Rpdj48L2Rpdj48L2Rpdj5gOwp9CgovLyAtLS0tLS0tLS0tIFRyYW5zYWN0aW9ucyAtLS0tLS0tLS0tCmZ1bmN0aW9uIHZpZXdUcmFuc2FjdGlvbnMoKSB7CiAgY29uc3QgZiA9IFMudHgsIGFsbCA9IHR4cygpOwogIGNvbnN0IGNhdHMgPSBbLi4ubmV3IFNldChhbGwubWFwKHQgPT4gdC5jYXRlZ29yeSkpXSwgYmFua3MgPSBbLi4ubmV3IFNldChhbGwubWFwKHQgPT4gdC5iYW5rKS5maWx0ZXIoQm9vbGVhbikpXS5zb3J0KCk7CiAgY29uc3QgbGlzdCA9IGFsbC5maWx0ZXIodCA9PiAoIWYuY2F0IHx8IHQuY2F0ZWdvcnkgPT09IGYuY2F0KSAmJiAoIWYuYmFuayB8fCB0LmJhbmsgPT09IGYuYmFuaykKICAgICYmICghZi5mcm9tIHx8IHQuZCA-PSBuZXcgRGF0ZShmLmZyb20pKSAmJiAoIWYudG8gfHwgdC5kIDwgbmV3IERhdGUobmV3IERhdGUoZi50bykuZ2V0VGltZSgpICsgODY0ZTUpKQogICAgJiYgKCFmLnEgfHwgW3QubWVyY2hhbnQsIHQubm90ZSwgdC5yYXcsIHQuYmFuaywgdC5jYXRlZ29yeV0uam9pbignICcpLnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMoZi5xLnRvTG93ZXJDYXNlKCkpKSkKICAgIC5zb3J0KChhLCBiKSA9PiBiLmQgLSBhLmQpOwogIGNvbnN0IGdyb3VwcyA9IHt9OyBsaXN0LmZvckVhY2godCA9PiB7IGNvbnN0IGsgPSB0LmQudG9EYXRlU3RyaW5nKCk7IChncm91cHNba10gPSBncm91cHNba10gfHwgW10pLnB1c2godCk7IH0pOwogIGNvbnN0IHRvZGF5ID0gbmV3IERhdGUoKSwgeWVzdCA9IG5ldyBEYXRlKERhdGUubm93KCkgLSA4NjRlNSk7CiAgbGV0IGh0bWwgPSBgPGRpdiBjbGFzcz0iY2FyZCIgc3R5bGU9InBhZGRpbmc6MTRweCI-CiAgICA8aW5wdXQgY2xhc3M9ImYiIHBsYWNlaG9sZGVyPSLwn5SNICBNZXJjaGFudCwgYmFuaywgbm90ZSBvciBTTVMgdGV4dCIgdmFsdWU9IiR7ZXNjKGYucSl9IiBvbmlucHV0PSJTLnR4LnE9dGhpcy52YWx1ZTtjbGVhclRpbWVvdXQod2luZG93Ll9xKTt3aW5kb3cuX3E9c2V0VGltZW91dChyZW5kZXIsMjUwKSI-CiAgICA8ZGl2IGNsYXNzPSJzY3JvbGx4IiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4Ij4KICAgICAgPGJ1dHRvbiBjbGFzcz0iY2hpcCAkeyFmLmNhdCA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMudHguY2F0PScnO3JlbmRlcigpIj5BbGw8L2J1dHRvbj4KICAgICAgJHtjYXRzLm1hcChjID0-IGA8YnV0dG9uIGNsYXNzPSJjaGlwICR7Zi5jYXQgPT09IGMgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLnR4LmNhdD0nJHtlc2MoYyl9JztyZW5kZXIoKSI-JHtjYXQoYykuaWNvbn0gJHtlc2MoY2F0KGMpLnNob3J0KX08L2J1dHRvbj5gKS5qb2luKCcnKX0KICAgIDwvZGl2PgogICAgPGRpdiBjbGFzcz0iZmlsdGVycyI-CiAgICAgIDxzZWxlY3QgY2xhc3M9ImYiIG9uY2hhbmdlPSJTLnR4LmJhbms9dGhpcy52YWx1ZTtyZW5kZXIoKSI-PG9wdGlvbiB2YWx1ZT0iIj5BbGwgYmFua3M8L29wdGlvbj4ke2JhbmtzLm1hcChiID0-IGA8b3B0aW9uICR7Zi5iYW5rID09PSBiID8gJ3NlbGVjdGVkJyA6ICcnfT4ke2VzYyhiKX08L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD4KICAgICAgPGxhYmVsIGNsYXNzPSJkbGFiZWwiPjxzcGFuPkZyb208L3NwYW4-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtmLmZyb219IiBvbmNoYW5nZT0iUy50eC5mcm9tPXRoaXMudmFsdWU7cmVuZGVyKCkiPjwvbGFiZWw-CiAgICAgIDxsYWJlbCBjbGFzcz0iZGxhYmVsIj48c3Bhbj5Ubzwvc3Bhbj48aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGUiIHZhbHVlPSIke2YudG99IiBvbmNoYW5nZT0iUy50eC50bz10aGlzLnZhbHVlO3JlbmRlcigpIj48L2xhYmVsPgogICAgPC9kaXY-CiAgICAkeyhmLmNhdCB8fCBmLmJhbmsgfHwgZi5mcm9tIHx8IGYudG8gfHwgZi5xKSA_IGA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweDtkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPgogICAgICA8c3Bhbj4ke2xpc3QubGVuZ3RofSByZXN1bHRzIMK3IHNwZW50ICR7ZXNjKG1vbmV5KHN1bShtYWluQ3VyKGxpc3QpLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnKSkpKX08L3NwYW4-CiAgICAgIDxhIGhyZWY9IiMiIG9uY2xpY2s9IlMudHg9e3E6JycsY2F0OicnLGJhbms6JycsZnJvbTonJyx0bzonJ307cmVuZGVyKCk7cmV0dXJuIGZhbHNlIiBzdHlsZT0iY29sb3I6dmFyKC0tZW0pIj5DbGVhcjwvYT48L2Rpdj5gIDogJyd9CiAgPC9kaXY-YDsKICBpZiAoIWxpc3QubGVuZ3RoKSByZXR1cm4gaHRtbCArIGA8ZGl2IGNsYXNzPSJjYXJkIGVtcHR5Ij48ZGl2IGNsYXNzPSJlIj7wn6e-PC9kaXY-Tm8gdHJhbnNhY3Rpb25zJHtmLnEgfHwgZi5jYXQgPyAnIG1hdGNoJyA6ICcgeWV0J30uPC9kaXY-YDsKICBPYmplY3QuZW50cmllcyhncm91cHMpLmZvckVhY2goKFtrLCBpdGVtc10pID0-IHsKICAgIGNvbnN0IGQgPSBuZXcgRGF0ZShrKSwgc3BlbnQgPSBzdW0obWFpbkN1cihpdGVtcykuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScpKTsKICAgIGNvbnN0IGxhYmVsID0gc2FtZURheShkLCB0b2RheSkgPyAnVG9kYXknIDogc2FtZURheShkLCB5ZXN0KSA_ICdZZXN0ZXJkYXknIDogZm10RGF0ZShkLCB7IHdlZWtkYXk6ICdsb25nJywgZGF5OiAnbnVtZXJpYycsIG1vbnRoOiAnc2hvcnQnIH0pOwogICAgaHRtbCArPSBgPGRpdiBjbGFzcz0iZGF5aGRyIj48c3Bhbj4ke2xhYmVsfTwvc3Bhbj48c3Bhbj4ke3NwZW50ID8gZXNjKG1vbmV5KHNwZW50KSkgOiAnJ308L3NwYW4-PC9kaXY-PGRpdiBjbGFzcz0iY2FyZCIgc3R5bGU9InBhZGRpbmc6NHB4IDE0cHgiPiR7aXRlbXMubWFwKHR4Um93KS5qb2luKCcnKX08L2Rpdj5gOwogIH0pOwogIHJldHVybiBodG1sOwp9CgovLyAtLS0tLS0tLS0tIEluc2lnaHRzIC0tLS0tLS0tLS0KZnVuY3Rpb24gaW5zSW50ZXJ2YWwoKSB7CiAgY29uc3QgSSA9IFMuaW5zLCBhID0gSS5hbmNob3I7CiAgaWYgKEkuc2NvcGUgPT09ICd5ZWFyJykgcmV0dXJuIHsgczogbmV3IERhdGUoYS5nZXRGdWxsWWVhcigpLCAwLCAxKSwgZTogbmV3IERhdGUoYS5nZXRGdWxsWWVhcigpICsgMSwgMCwgMSkgfTsKICBpZiAoSS5zY29wZSA9PT0gJ2N1c3RvbScpIHsKICAgIGNvbnN0IHMgPSBJLmZyb20gPyBuZXcgRGF0ZShJLmZyb20pIDogbmV3IERhdGUoRGF0ZS5ub3coKSAtIDI5ICogODY0ZTUpLCBlID0gSS50byA_IG5ldyBEYXRlKEkudG8pIDogbmV3IERhdGUoKTsKICAgIHMuc2V0SG91cnMoMCwgMCwgMCwgMCk7IGUuc2V0SG91cnMoMCwgMCwgMCwgMCk7IGUuc2V0RGF0ZShlLmdldERhdGUoKSArIDEpOyByZXR1cm4geyBzLCBlIH07CiAgfQogIHJldHVybiB7IHM6IGZpcnN0T2ZNb250aChhKSwgZTogYWRkTW9udGhzKGEsIDEpIH07Cn0KZnVuY3Rpb24gdmlld0luc2lnaHRzKCkgewogIGNvbnN0IEkgPSBTLmlucywgYWxsID0gbWFpbkN1cih0eHMoKSkuZmlsdGVyKHQgPT4gKCFJLmNhdCB8fCB0LmNhdGVnb3J5ID09PSBJLmNhdCkgJiYgKCFJLmJhbmsgfHwgdC5iYW5rID09PSBJLmJhbmspKTsKICBjb25zdCBpdiA9IGluc0ludGVydmFsKCksIG5vdyA9IG5ldyBEYXRlKCksIGlzQ3VyID0gbm93ID49IGl2LnMgJiYgbm93IDwgaXYuZTsKICBjb25zdCBsZW4gPSBpdi5lIC0gaXYuczsKICBjb25zdCBwcmV2ID0gSS5zY29wZSA9PT0gJ21vbnRoJyA_IHsgczogYWRkTW9udGhzKGl2LnMsIC0xKSwgZTogaXYucyB9IDogSS5zY29wZSA9PT0gJ3llYXInID8geyBzOiBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCkgLSAxLCAwLCAxKSwgZTogaXYucyB9IDogeyBzOiBuZXcgRGF0ZShpdi5zIC0gbGVuKSwgZTogaXYucyB9OwogIGNvbnN0IGN1ciA9IGFsbC5maWx0ZXIodCA9PiBpblJhbmdlKHQsIGl2LnMsIGl2LmUpKSwgZXhwID0gY3VyLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnKTsKICBjb25zdCBzcGVudCA9IHN1bShleHApLCBpbmNvbWUgPSBzdW0oY3VyLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2luY29tZScpKSwgbmV0ID0gaW5jb21lIC0gc3BlbnQ7CiAgY29uc3QgZWxhcHNlZE1zID0gaXNDdXIgPyBub3cgLSBpdi5zIDogbGVuOwogIGNvbnN0IHByZXZTcGVudCA9IHN1bShhbGwuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScgJiYgaW5SYW5nZSh0LCBwcmV2LnMsIG5ldyBEYXRlKHByZXYucy5nZXRUaW1lKCkgKyBNYXRoLm1pbihlbGFwc2VkTXMsIHByZXYuZSAtIHByZXYucykpKSkpOwogIGNvbnN0IGNoYW5nZSA9IHByZXZTcGVudCA_IChzcGVudCAtIHByZXZTcGVudCkgLyBwcmV2U3BlbnQgOiBudWxsOwogIGNvbnN0IGRheXMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoZWxhcHNlZE1zIC8gODY0ZTUpKTsKICBjb25zdCBjYXRzID0gWy4uLm5ldyBTZXQodHhzKCkubWFwKHQgPT4gdC5jYXRlZ29yeSkpXSwgYmFua3MgPSBbLi4ubmV3IFNldCh0eHMoKS5tYXAodCA9PiB0LmJhbmspLmZpbHRlcihCb29sZWFuKSldLnNvcnQoKTsKICBjb25zdCB0aXRsZSA9IEkuc2NvcGUgPT09ICdtb250aCcgPyBpdi5zLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IG1vbnRoOiAnbG9uZycsIHllYXI6ICdudW1lcmljJyB9KSA6IEkuc2NvcGUgPT09ICd5ZWFyJyA_IGl2LnMuZ2V0RnVsbFllYXIoKSA6ICcnOwoKICBsZXQgaHRtbCA9IGA8ZGl2IGNsYXNzPSJzZWciPiR7Wydtb250aCcsICd5ZWFyJywgJ2N1c3RvbSddLm1hcCh4ID0-IGA8YnV0dG9uIGNsYXNzPSIke0kuc2NvcGUgPT09IHggPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmlucy5zY29wZT0nJHt4fSc7cmVuZGVyKCkiPiR7eFswXS50b1VwcGVyQ2FzZSgpICsgeC5zbGljZSgxKX08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj5gOwogIGh0bWwgKz0gSS5zY29wZSA9PT0gJ2N1c3RvbScKICAgID8gYDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luOjE4cHggMCAxMnB4Ij48bGFiZWwgY2xhc3M9ImRsYWJlbCI-PHNwYW4-RnJvbTwvc3Bhbj48aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGUiIHZhbHVlPSIke0kuZnJvbX0iIG9uY2hhbmdlPSJTLmlucy5mcm9tPXRoaXMudmFsdWU7cmVuZGVyKCkiPjwvbGFiZWw-PGxhYmVsIGNsYXNzPSJkbGFiZWwiPjxzcGFuPlRvPC9zcGFuPjxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7SS50b30iIG9uY2hhbmdlPSJTLmlucy50bz10aGlzLnZhbHVlO3JlbmRlcigpIj48L2xhYmVsPjwvZGl2PmAKICAgIDogYDxkaXYgY2xhc3M9InN3aXRjaGVyIj48YnV0dG9uIG9uY2xpY2s9InNoaWZ0SW5zKC0xKSI-4oC5PC9idXR0b24-PGI-JHt0aXRsZX08L2I-PGJ1dHRvbiAke2lzQ3VyID8gJ2Rpc2FibGVkJyA6ICcnfSBvbmNsaWNrPSJzaGlmdElucygxKSI-4oC6PC9idXR0b24-PC9kaXY-YDsKICBodG1sICs9IGA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbi1ib3R0b206MTZweCI-CiAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0iUy5pbnMuY2F0PXRoaXMudmFsdWU7cmVuZGVyKCkiPjxvcHRpb24gdmFsdWU9IiI-QWxsIGNhdGVnb3JpZXM8L29wdGlvbj4ke2NhdHMubWFwKGMgPT4gYDxvcHRpb24gdmFsdWU9IiR7ZXNjKGMpfSIgJHtJLmNhdCA9PT0gYyA_ICdzZWxlY3RlZCcgOiAnJ30-JHtjYXQoYykuaWNvbn0gJHtlc2MoYyl9PC9vcHRpb24-YCkuam9pbignJyl9PC9zZWxlY3Q-CiAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0iUy5pbnMuYmFuaz10aGlzLnZhbHVlO3JlbmRlcigpIj48b3B0aW9uIHZhbHVlPSIiPkFsbCBiYW5rczwvb3B0aW9uPiR7YmFua3MubWFwKGIgPT4gYDxvcHRpb24gJHtJLmJhbmsgPT09IGIgPyAnc2VsZWN0ZWQnIDogJyd9PiR7ZXNjKGIpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PjwvZGl2PmA7CiAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY29scyI-PGRpdj48ZGl2IGNsYXNzPSJjYXJkIj48ZGl2IHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47YWxpZ24taXRlbXM6ZmxleC1zdGFydCI-CiAgICAgIDxkaXYgc3R5bGU9Im1pbi13aWR0aDowIj48ZGl2IGNsYXNzPSJtdXRlZCBzbWFsbCI-TmV0PC9kaXY-PGRpdiBzdHlsZT0iZm9udC1zaXplOmNsYW1wKDI0cHgsNy41dncsMzJweCk7Zm9udC13ZWlnaHQ6ODAwO3doaXRlLXNwYWNlOm5vd3JhcCIgY2xhc3M9IiR7bmV0ID49IDAgPyAncG9zJyA6ICduZWcnfSI-JHtuZXQgPj0gMCA_ICcrJyA6ICfiiJInfSR7ZXNjKG1vbmV5KE1hdGguYWJzKG5ldCkpKX08L2Rpdj48L2Rpdj4KICAgICAgJHtjaGFuZ2UgIT09IG51bGwgPyBgPHNwYW4gY2xhc3M9InBpbGwiIHN0eWxlPSJjb2xvcjoke2NoYW5nZSA-IDAuMDUgPyAndmFyKC0tZGFuZ2VyKScgOiAndmFyKC0tZW0pJ30iPiR7Y2hhbmdlID49IDAgPyAn4oaXICsnIDogJ-KGmCDiiJInfSR7TWF0aC5taW4oOTk5LCBNYXRoLnJvdW5kKE1hdGguYWJzKGNoYW5nZSkgKiAxMDApKX0lIHNwZW5kPC9zcGFuPmAgOiAnJ308L2Rpdj4KICAgIDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luLXRvcDoxNHB4Ij4KICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-4oaZIEluY29tZTwvc3Bhbj48YiBjbGFzcz0icG9zIj4ke2VzYyhtb25leShpbmNvbWUpKX08L2I-PC9kaXY-CiAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPuKGlyBTcGVudDwvc3Bhbj48Yj4ke2VzYyhtb25leShzcGVudCkpfTwvYj48L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-8J-ThSBQZXIgZGF5PC9zcGFuPjxiPiR7ZXNjKG1vbmV5KHNwZW50IC8gZGF5cykpfTwvYj48L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-8J-nviBUcmFuc2FjdGlvbnM8L3NwYW4-PGI-JHtjdXIubGVuZ3RofTwvYj48L2Rpdj48L2Rpdj4KICAgICR7Y2hhbmdlICE9PSBudWxsID8gYDxkaXYgY2xhc3M9InRpbnkgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tdG9wOjEwcHgiPlNwZW5kaW5nIGlzICR7Y2hhbmdlID49IDAgPyAndXAnIDogJ2Rvd24nfSAke01hdGgubWluKDk5OSwgTWF0aC5yb3VuZChNYXRoLmFicyhjaGFuZ2UpICogMTAwKSl9JSB2cyB0aGUgc2FtZSBwb2ludCBvZiB0aGUgcHJldmlvdXMgJHtJLnNjb3BlID09PSAnY3VzdG9tJyA_ICdwZXJpb2QnIDogSS5zY29wZX0uPC9kaXY-YCA6ICcnfTwvZGl2PmA7CgogIC8vIFRyZW5kIGNoYXJ0CiAgaWYgKEkuc2NvcGUgPT09ICdtb250aCcpIHsKICAgIGNvbnN0IHJ1biA9IChzLCBlLCB1cFRvKSA9PiB7IGNvbnN0IGJ5ID0ge307IGFsbC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyAmJiBpblJhbmdlKHQsIHMsIGUpKS5mb3JFYWNoKHQgPT4gYnlbdC5kLmdldERhdGUoKV0gPSAoYnlbdC5kLmdldERhdGUoKV0gfHwgMCkgKyB0LmFtb3VudCk7CiAgICAgIGxldCB0b3QgPSAwOyByZXR1cm4gQXJyYXkuZnJvbSh7IGxlbmd0aDogdXBUbyB9LCAoXywgaSkgPT4gKHRvdCArPSBieVtpICsgMV0gfHwgMCkpOyB9OwogICAgY29uc3QgZFRoaXMgPSBpc0N1ciA_IG5vdy5nZXREYXRlKCkgOiBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCksIGl2LnMuZ2V0TW9udGgoKSArIDEsIDApLmdldERhdGUoKTsKICAgIGNvbnN0IHRoaXNSdW4gPSBydW4oaXYucywgaXYuZSwgZFRoaXMpLCBsYXN0UnVuID0gcnVuKHByZXYucywgcHJldi5lLCBuZXcgRGF0ZShwcmV2LnMuZ2V0RnVsbFllYXIoKSwgcHJldi5zLmdldE1vbnRoKCkgKyAxLCAwKS5nZXREYXRlKCkpOwogICAgY29uc3QgYXRTYW1lID0gbGFzdFJ1bltNYXRoLm1pbihkVGhpcywgbGFzdFJ1bi5sZW5ndGgpIC0gMV0gfHwgMCwgdG90ID0gdGhpc1J1blt0aGlzUnVuLmxlbmd0aCAtIDFdIHx8IDA7CiAgICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-U3BlbmRpbmcgcGFjZTwvaDM-PGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjhweCI-JHtlc2MobW9uZXkodG90KSl9IGJ5IGRheSAke2RUaGlzfSR7YXRTYW1lID8gYCDigJQgJHt0b3QgPD0gYXRTYW1lID8gJ2xlc3MnIDogJ21vcmUnfSB0aGFuICR7ZXNjKG1vbmV5KGF0U2FtZSkpfSBhdCB0aGlzIHBvaW50IGxhc3QgbW9udGguYCA6ICcuJ308L2Rpdj4KICAgICAgJHtwYWNlQ2hhcnQodGhpc1J1biwgbGFzdFJ1bil9PGRpdiBjbGFzcz0ibGVnZW5kIj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1lbTIpIj48L2k-VGhpcyBtb250aDwvc3Bhbj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1tdXRlZCkiPjwvaT5MYXN0IG1vbnRoIChkYXNoZWQpPC9zcGFuPjwvZGl2PjwvZGl2PmA7CiAgfSBlbHNlIGlmIChJLnNjb3BlID09PSAneWVhcicpIHsKICAgIGNvbnN0IGl0ZW1zID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogMTIgfSwgKF8sIGkpID0-IHsgY29uc3QgcyA9IG5ldyBEYXRlKGl2LnMuZ2V0RnVsbFllYXIoKSwgaSwgMSksIGUgPSBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCksIGkgKyAxLCAxKTsKICAgICAgY29uc3QgbGlzdCA9IGFsbC5maWx0ZXIodCA9PiBpblJhbmdlKHQsIHMsIGUpKTsgcmV0dXJuIHsgbGFiZWw6IHMudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdzaG9ydCcgfSksIHZhbHVlOiBzdW0obGlzdC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJykpLCBkb3Q6IHN1bShsaXN0LmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2luY29tZScpKSB8fCAwIH07IH0pOwogICAgY29uc3QgYWN0aXZlID0gaXRlbXMuZmlsdGVyKGkgPT4gaS52YWx1ZSk7IGNvbnN0IGF2ZyA9IGFjdGl2ZS5sZW5ndGggPyBzdW0oYWN0aXZlLm1hcChpID0-ICh7IGFtb3VudDogaS52YWx1ZSB9KSkpIC8gYWN0aXZlLmxlbmd0aCA6IDA7CiAgICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-TW9udGggYnkgbW9udGggPHNtYWxsPmF2ZyAke2VzYyhzaG9ydChhdmcpKX08L3NtYWxsPjwvaDM-JHtiYXJzKGl0ZW1zLCB7IGF2ZywgbGFiZWxFdmVyeTogMSB9KX0KICAgICAgPGRpdiBjbGFzcz0ibGVnZW5kIj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1lbTIpIj48L2k-U3BlbnQ8L3NwYW4-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tYmx1ZSkiPjwvaT5JbmNvbWU8L3NwYW4-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tbXV0ZWQpIj48L2k-QXZlcmFnZTwvc3Bhbj48L2Rpdj48L2Rpdj5gOwogIH0gZWxzZSB7CiAgICBjb25zdCBpdGVtcyA9IFtdOyBmb3IgKGxldCBkID0gbmV3IERhdGUoaXYucyk7IGQgPCBpdi5lICYmIGl0ZW1zLmxlbmd0aCA8IDQwMDsgZC5zZXREYXRlKGQuZ2V0RGF0ZSgpICsgMSkpIHsKICAgICAgY29uc3QgcyA9IG5ldyBEYXRlKGQpLCBlID0gbmV3IERhdGUoZC5nZXRUaW1lKCkgKyA4NjRlNSk7IGl0ZW1zLnB1c2goeyBsYWJlbDogZm10RGF0ZShzLCB7IGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KSwgdmFsdWU6IHN1bShleHAuZmlsdGVyKHQgPT4gaW5SYW5nZSh0LCBzLCBlKSkpIH0pOyB9CiAgICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-RGFpbHkgc3BlbmRpbmcgPHNtYWxsPiR7aXRlbXMubGVuZ3RofSBkYXlzPC9zbWFsbD48L2gzPiR7YmFycyhpdGVtcywgeyBsYWJlbEV2ZXJ5OiBNYXRoLm1heCgxLCBNYXRoLmNlaWwoaXRlbXMubGVuZ3RoIC8gNikpIH0pfTwvZGl2PmA7CiAgfQogIGh0bWwgKz0gJzwvZGl2PjxkaXY-JzsKCiAgLy8gQnJlYWtkb3duCiAgY29uc3Qga2V5Rm4gPSB7IGNhdGVnb3J5OiB0ID0-IHQuY2F0ZWdvcnksIG1lcmNoYW50OiB0ID0-IGhhc01lcmNoYW50KHQpID8gdC5tZXJjaGFudCA6ICdVbmtub3duJywgYmFuazogdCA9PiB0LmJhbmsgfHwgJ05vdCBzZXQnLCB3ZWVrZGF5OiB0ID0-IHQuZC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyB3ZWVrZGF5OiAnbG9uZycgfSkgfVtJLmJyZWFrZG93bl07CiAgY29uc3QgZ3JvdXBzID0gZ3JvdXBTdW0oZXhwLCBrZXlGbikuc2xpY2UoMCwgSS5icmVha2Rvd24gPT09ICdtZXJjaGFudCcgPyAxMCA6IDUwKTsKICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-QnJlYWtkb3duPC9oMz48ZGl2IGNsYXNzPSJzZWciIHN0eWxlPSJtYXJnaW4tYm90dG9tOjEycHgiPiR7WydjYXRlZ29yeScsICdtZXJjaGFudCcsICdiYW5rJywgJ3dlZWtkYXknXS5tYXAoeCA9PgogICAgYDxidXR0b24gY2xhc3M9IiR7SS5icmVha2Rvd24gPT09IHggPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmlucy5icmVha2Rvd249JyR7eH0nO3JlbmRlcigpIj4ke3hbMF0udG9VcHBlckNhc2UoKSArIHguc2xpY2UoMSl9PC9idXR0b24-YCkuam9pbignJyl9PC9kaXY-CiAgICAke0kuYnJlYWtkb3duID09PSAnY2F0ZWdvcnknICYmIGdyb3Vwcy5sZW5ndGggPyBkb251dChncm91cHMubWFwKChbaywgdl0pID0-ICh7IHZhbHVlOiB2LCBjb2xvcjogY2F0KGspLmNvbG9yIH0pKSwgc3BlbnQsICdTcGVudCcpIDogJyd9CiAgICAke2dyb3Vwcy5sZW5ndGggPyBncm91cHMubWFwKChbaywgdl0pID0-IHsgY29uc3QgYyA9IEkuYnJlYWtkb3duID09PSAnY2F0ZWdvcnknID8gY2F0KGspIDogeyBuYW1lOiBrLCBpY29uOiBJLmJyZWFrZG93biA9PT0gJ2JhbmsnID8gJ_Cfj6YnIDogSS5icmVha2Rvd24gPT09ICd3ZWVrZGF5JyA_ICfwn5OFJyA6ICfwn4-qJywgY29sb3I6ICcjM0I4MkY2JyB9OwogICAgICBjb25zdCBwY3QgPSBzcGVudCA_IHYgLyBzcGVudCA6IDAsIG4gPSBleHAuZmlsdGVyKHQgPT4ga2V5Rm4odCkgPT09IGspLmxlbmd0aDsKICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJyb3ciICR7SS5icmVha2Rvd24gPT09ICdjYXRlZ29yeScgPyBgb25jbGljaz0iUy50eC5jYXQ9JyR7ZXNjKGspfSc7Z28oJ3RyYW5zYWN0aW9ucycpImAgOiAnJ30-JHtpY29IVE1MKGMsIDM2KX08ZGl2IGNsYXNzPSJtYWluIj4KICAgICAgICA8ZGl2IHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPjxzcGFuIGNsYXNzPSJ0Ij4ke2VzYyhrKX08L3NwYW4-PHNwYW4gY2xhc3M9ImFtdCI-JHtlc2MobW9uZXkodikpfTwvc3Bhbj48L2Rpdj4KICAgICAgICA8ZGl2IGNsYXNzPSJwcm9ncmVzcyI-PGkgc3R5bGU9IndpZHRoOiR7TWF0aC5tYXgoMywgcGN0ICogMTAwKX0lO2JhY2tncm91bmQ6JHtjLmNvbG9yfSI-PC9pPjwvZGl2PgogICAgICAgIDxkaXYgY2xhc3M9InMiIHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPjxzcGFuPiR7bn0gdHJhbnNhY3Rpb24ke24gPT09IDEgPyAnJyA6ICdzJ308L3NwYW4-PHNwYW4-JHtNYXRoLnJvdW5kKHBjdCAqIDEwMCl9JTwvc3Bhbj48L2Rpdj48L2Rpdj48L2Rpdj5gOyB9KS5qb2luKCcnKQogICAgICA6ICc8ZGl2IGNsYXNzPSJlbXB0eSI-Tm8gc3BlbmRpbmcgaW4gdGhpcyBwZXJpb2QuPC9kaXY-J308L2Rpdj5gOwoKICAvLyBNb250aGx5IHN1bW1hcnkKICBjb25zdCBtb250aHMgPSB7fTsgYWxsLmZvckVhY2godCA9PiB7IGNvbnN0IGsgPSBmaXJzdE9mTW9udGgodC5kKS5nZXRUaW1lKCk7IGNvbnN0IG0gPSBtb250aHNba10gPSBtb250aHNba10gfHwgeyBzOiAwLCBpOiAwLCBuOiAwIH07IG0ubisrOyB0LnR5cGUgPT09ICdpbmNvbWUnID8gbS5pICs9IHQuYW1vdW50IDogbS5zICs9IHQuYW1vdW50OyB9KTsKICBjb25zdCBtcyA9IE9iamVjdC5lbnRyaWVzKG1vbnRocykuc29ydCgoYSwgYikgPT4gYlswXSAtIGFbMF0pOwogIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5Nb250aGx5IHN1bW1hcnkgPHNtYWxsPk5ldDwvc21hbGw-PC9oMz4ke21zLmxlbmd0aCA_IG1zLm1hcCgoW2ssIG1dKSA9PiB7IGNvbnN0IGQgPSBuZXcgRGF0ZShOdW1iZXIoaykpLCBuID0gbS5pIC0gbS5zOwogICAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJyb3ciIG9uY2xpY2s9IlMuaW5zLnNjb3BlPSdtb250aCc7Uy5pbnMuYW5jaG9yPW5ldyBEYXRlKCR7a30pO3JlbmRlcigpIj48ZGl2IGNsYXNzPSJpY28iIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLWVtU29mdCk7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2ZvbnQtc2l6ZToxMXB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjp2YXIoLS1lbSkiPiR7ZC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ3Nob3J0JyB9KS50b1VwcGVyQ2FzZSgpfTxzcGFuIHN0eWxlPSJjb2xvcjp2YXIoLS10ZXh0KTtmb250LXNpemU6MTFweCI-JHtTdHJpbmcoZC5nZXRGdWxsWWVhcigpKS5zbGljZSgyKX08L3NwYW4-PC9kaXY-CiAgICAgIDxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ2xvbmcnLCB5ZWFyOiAnbnVtZXJpYycgfSl9PC9kaXY-PGRpdiBjbGFzcz0icyI-U3BlbnQgJHtlc2MobW9uZXkobS5zKSl9IMK3IEluICR7ZXNjKG1vbmV5KG0uaSkpfTwvZGl2PjwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJhbXQgJHtuID49IDAgPyAncG9zJyA6ICduZWcnfSI-JHtuID49IDAgPyAnKycgOiAn4oiSJ30ke2VzYyhtb25leShNYXRoLmFicyhuKSkpfTwvZGl2PjwvZGl2PmA7IH0pLmpvaW4oJycpIDogJzxkaXYgY2xhc3M9ImVtcHR5Ij5Nb250aHMgYXBwZWFyIGFzIHRyYW5zYWN0aW9ucyBhcmUgcmVjb3JkZWQuPC9kaXY-J308L2Rpdj5gOwogIHJldHVybiBodG1sICsgJzwvZGl2PjwvZGl2Pic7Cn0KZnVuY3Rpb24gc2hpZnRJbnMobikgeyBjb25zdCBhID0gUy5pbnMuYW5jaG9yOyBTLmlucy5hbmNob3IgPSBTLmlucy5zY29wZSA9PT0gJ3llYXInID8gbmV3IERhdGUoYS5nZXRGdWxsWWVhcigpICsgbiwgMCwgMSkgOiBhZGRNb250aHMoYSwgbik7IHJlbmRlcigpOyB9CgovLyAtLS0tLS0tLS0tIEJ1ZGdldHMgLS0tLS0tLS0tLQpmdW5jdGlvbiB2aWV3QnVkZ2V0cygpIHsKICBjb25zdCBCID0gUy5idWQsIGJ1ZGdldHMgPSBTLmRhdGEuYnVkZ2V0cyB8fCBbXTsKICBpZiAoIWJ1ZGdldHMubGVuZ3RoKSByZXR1cm4gYDxkaXYgY2xhc3M9ImNhcmQgZW1wdHkiPjxkaXYgY2xhc3M9ImUiPvCfjq88L2Rpdj48Yj5TZXQgeW91ciBmaXJzdCBidWRnZXQ8L2I-PHAgY2xhc3M9InNtYWxsIj5PdmVyYWxsIG9yIHBlciBjYXRlZ29yeSDigJQgZGFpbHksIHdlZWtseSwgbW9udGhseSwgeWVhcmx5IG9yIGEgY3VzdG9tIGRhdGUgcmFuZ2UuIFlvdSdyZSBhbGVydGVkIGF0IHlvdXIgd2FybmluZyBsZXZlbCBhbmQgd2hlbiBpdCdzIHVzZWQgdXAuPC9wPgogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9ImVkaXRCdWRnZXQoKSI-QWRkIGJ1ZGdldDwvYnV0dG9uPjwvZGl2PmA7CiAgY29uc3Qgd2hpY2ggPSBCLndpbmRvdzsKICBjb25zdCBsaXN0ID0gYnVkZ2V0cy5tYXAoYiA9PiAoeyBiLCBzOiBidWRnZXRTdGF0dXMoYiwgd2hpY2gpLCBwOiBidWRnZXRTdGF0dXMoYiwgJ3ByZXZpb3VzJykgfSkpCiAgICAuZmlsdGVyKHggPT4gKCFCLnBlcmlvZCB8fCB4LmIucGVyaW9kID09PSBCLnBlcmlvZCkgJiYgKCFCLnN0YXR1cyB8fCB4LnMubGV2ZWwgPT09IEIuc3RhdHVzKSkuc29ydCgoYSwgYikgPT4gYi5zLnJhdGlvIC0gYS5zLnJhdGlvKTsKICBjb25zdCBiYXNpcyA9IGxpc3Quc29tZSh4ID0-ICF4LmIuY2F0ZWdvcnkpID8gbGlzdC5maWx0ZXIoeCA9PiAheC5iLmNhdGVnb3J5KSA6IGxpc3Q7CiAgY29uc3QgYnVkZ2V0ZWQgPSBiYXNpcy5yZWR1Y2UoKGEsIHgpID0-IGEgKyBOdW1iZXIoeC5iLmxpbWl0KSwgMCksIHNwZW50ID0gYmFzaXMucmVkdWNlKChhLCB4KSA9PiBhICsgeC5zLnNwZW50LCAwKTsKICBjb25zdCByYXRpbyA9IGJ1ZGdldGVkID8gc3BlbnQgLyBidWRnZXRlZCA6IDAsIGNvbG9yID0gcmF0aW8gPj0gMSA_ICd2YXIoLS1kYW5nZXIpJyA6IHJhdGlvID49IDAuOCA_ICd2YXIoLS13YXJuKScgOiAndmFyKC0tZW0yKSc7CiAgY29uc3QgcGVyaW9kcyA9IFsuLi5uZXcgU2V0KGJ1ZGdldHMubWFwKGIgPT4gYi5wZXJpb2QpKV07CiAgbGV0IGh0bWwgPSBgPGRpdiBjbGFzcz0ic2VnIj4ke1tbJ2N1cnJlbnQnLCAnVGhpcyBwZXJpb2QnXSwgWydwcmV2aW91cycsICdQcmV2aW91cyBwZXJpb2QnXV0ubWFwKChbaywgbF0pID0-IGA8YnV0dG9uIGNsYXNzPSIke3doaWNoID09PSBrID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5idWQud2luZG93PScke2t9JztyZW5kZXIoKSI-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2PgogICAgPGRpdiBjbGFzcz0ic2Nyb2xseCIgc3R5bGU9Im1hcmdpbjoxMnB4IDAgMTZweCI-CiAgICAgIDxidXR0b24gY2xhc3M9ImNoaXAgJHshQi5wZXJpb2QgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmJ1ZC5wZXJpb2Q9Jyc7cmVuZGVyKCkiPkFsbDwvYnV0dG9uPgogICAgICAke3BlcmlvZHMubWFwKHAgPT4gYDxidXR0b24gY2xhc3M9ImNoaXAgJHtCLnBlcmlvZCA9PT0gcCA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMuYnVkLnBlcmlvZD0nJHtwfSc7cmVuZGVyKCkiPiR7cGVyaW9kTGFiZWwoeyBwZXJpb2Q6IHAgfSl9PC9idXR0b24-YCkuam9pbignJyl9CiAgICAgIDxzcGFuIHN0eWxlPSJ3aWR0aDoxcHg7YmFja2dyb3VuZDp2YXIoLS1zdHJva2UpIj48L3NwYW4-CiAgICAgICR7W1snb3ZlcicsICfimqDvuI8gT3ZlciddLCBbJ3dhcm4nLCAn4pePIE5lYXIgbGltaXQnXSwgWydvaycsICfinJMgT24gdHJhY2snXV0ubWFwKChbaywgbF0pID0-IGA8YnV0dG9uIGNsYXNzPSJjaGlwICR7Qi5zdGF0dXMgPT09IGsgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmJ1ZC5zdGF0dXM9Uy5idWQuc3RhdHVzPT09JyR7a30nPycnOicke2t9JztyZW5kZXIoKSI-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpfQogICAgPC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJjb2xzIj48ZGl2PjxkaXYgY2xhc3M9ImNhcmQiPjxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6MTZweDthbGlnbi1pdGVtczpjZW50ZXIiPiR7cmluZyhyYXRpbywgY29sb3IpfQogICAgICA8ZGl2PjxkaXYgY2xhc3M9Im11dGVkIHNtYWxsIj4ke3doaWNoID09PSAnY3VycmVudCcgPyAnQnVkZ2V0IHZzIGFjdHVhbCcgOiAnUHJldmlvdXMgcGVyaW9kJ308L2Rpdj48ZGl2IHN0eWxlPSJmb250LXNpemU6MjRweDtmb250LXdlaWdodDo4MDAiPiR7ZXNjKG1vbmV5KHNwZW50KSl9PC9kaXY-CiAgICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5vZiAke2VzYyhtb25leShidWRnZXRlZCkpfSBidWRnZXRlZDwvZGl2PjwvZGl2PjwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI-CiAgICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-JHtidWRnZXRlZCAtIHNwZW50ID49IDAgPyAnUmVtYWluaW5nJyA6ICdPdmVyIGJ5J308L3NwYW4-PGIgY2xhc3M9IiR7YnVkZ2V0ZWQgLSBzcGVudCA-PSAwID8gJ3BvcycgOiAnbmVnJ30iPiR7ZXNjKG1vbmV5KE1hdGguYWJzKGJ1ZGdldGVkIC0gc3BlbnQpKSl9PC9iPjwvZGl2PgogICAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPkJ1ZGdldHM8L3NwYW4-PGI-JHtsaXN0Lmxlbmd0aH08L2I-PC9kaXY-CiAgICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-TmVhciBsaW1pdDwvc3Bhbj48YiBjbGFzcz0iJHtsaXN0LnNvbWUoeCA9PiB4LnMubGV2ZWwgPT09ICd3YXJuJykgPyAnd2FybicgOiAnJ30iPiR7bGlzdC5maWx0ZXIoeCA9PiB4LnMubGV2ZWwgPT09ICd3YXJuJykubGVuZ3RofTwvYj48L2Rpdj4KICAgICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj5PdmVyPC9zcGFuPjxiIGNsYXNzPSIke2xpc3Quc29tZSh4ID0-IHgucy5sZXZlbCA9PT0gJ292ZXInKSA_ICduZWcnIDogJyd9Ij4ke2xpc3QuZmlsdGVyKHggPT4geC5zLmxldmVsID09PSAnb3ZlcicpLmxlbmd0aH08L2I-PC9kaXY-PC9kaXY-PC9kaXY-YDsKICBjb25zdCBjaGFydEl0ZW1zID0gKGxpc3QuZmlsdGVyKHggPT4geC5iLmNhdGVnb3J5KS5sZW5ndGggPyBsaXN0LmZpbHRlcih4ID0-IHguYi5jYXRlZ29yeSkgOiBsaXN0KS5zbGljZSgwLCA4KQogICAgLm1hcCh4ID0-ICh7IGxhYmVsOiB4LmIuY2F0ZWdvcnkgPyBjYXQoeC5iLmNhdGVnb3J5KS5zaG9ydCA6ICdPdmVyYWxsJywgdmFsdWU6IE51bWJlcih4LmIubGltaXQpLCB2YWx1ZTI6IHgucy5zcGVudCwgY29sb3I6IGxldmVsQ29sb3IoeC5zLmxldmVsKSB9KSk7CiAgaWYgKGNoYXJ0SXRlbXMubGVuZ3RoKSBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-QnVkZ2V0IHZzIGFjdHVhbCA8c21hbGw-JHt3aGljaCA9PT0gJ2N1cnJlbnQnID8gJ1RoaXMgcGVyaW9kJyA6ICdQcmV2aW91cyd9PC9zbWFsbD48L2gzPiR7YmFycyhjaGFydEl0ZW1zLCB7IHBhaXI6IHRydWUgfSl9CiAgICA8ZGl2IGNsYXNzPSJsZWdlbmQiPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLW11dGVkKTtvcGFjaXR5Oi40Ij48L2k-QnVkZ2V0PC9zcGFuPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLWVtMikiPjwvaT5BY3R1YWw8L3NwYW4-PC9kaXY-PC9kaXY-YDsKICBodG1sICs9IGA8L2Rpdj48ZGl2PjxkaXYgY2xhc3M9ImNhcmQiPjxoMz5CdWRnZXRzIDxidXR0b24gY2xhc3M9ImJ0biBwIiBzdHlsZT0icGFkZGluZzo3cHggMTJweCIgb25jbGljaz0iZWRpdEJ1ZGdldCgpIj4rIEFkZDwvYnV0dG9uPjwvaDM-JHtsaXN0Lmxlbmd0aCA_IGxpc3QubWFwKHggPT4gewogICAgY29uc3QgYyA9IHguYi5jYXRlZ29yeSA_IGNhdCh4LmIuY2F0ZWdvcnkpIDogeyBuYW1lOiAnT3ZlcmFsbCcsIGljb246ICfwn46vJywgY29sb3I6ICcjMTBCOTgxJyB9OyBjb25zdCBkID0geC5wLnNwZW50ID8gKHgucy5zcGVudCAtIHgucC5zcGVudCkgLyB4LnAuc3BlbnQgOiBudWxsOwogICAgY29uc3QgdGltZUxlZnQgPSAoKCkgPT4geyBjb25zdCBtcyA9IHgucy5pdi5lIC0gRGF0ZS5ub3coKTsgaWYgKG1zIDw9IDApIHJldHVybiAnRW5kZWQnOyBpZiAoeC5zLml2LnMgPiBEYXRlLm5vdygpKSByZXR1cm4gJ05vdCBzdGFydGVkJzsgY29uc3QgZGQgPSBNYXRoLmNlaWwobXMgLyA4NjRlNSk7IHJldHVybiBkZCA8PSAxID8gJ1Jlc2V0cyB0b21vcnJvdycgOiBkZCArICcgZGF5cyBsZWZ0JzsgfSkoKTsKICAgIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJlZGl0QnVkZ2V0KCcke3guYi5pZH0nKSI-JHtpY29IVE1MKGMsIDQwKX08ZGl2IGNsYXNzPSJtYWluIj4KICAgICAgPGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2dhcDo4cHgiPjxzcGFuIGNsYXNzPSJ0Ij4ke2VzYyh4LmIuY2F0ZWdvcnkgPyBjLnNob3J0IDogJ092ZXJhbGwnKX0gPHNwYW4gY2xhc3M9InBpbGwgdGlueSI-JHtlc2MocGVyaW9kTGFiZWwoeC5iKSl9PC9zcGFuPjwvc3Bhbj4KICAgICAgICA8c3BhbiBjbGFzcz0iYW10Ij4ke2VzYyhzaG9ydCh4LnMuc3BlbnQpKX0gLyAke051bWJlcih4LmIubGltaXQpLnRvTG9jYWxlU3RyaW5nKCl9PC9zcGFuPjwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJwcm9ncmVzcyI-PGkgc3R5bGU9IndpZHRoOiR7TWF0aC5tYXgoMywgTWF0aC5taW4oMTAwLCB4LnMucmF0aW8gKiAxMDApKX0lO2JhY2tncm91bmQ6JHtsZXZlbENvbG9yKHgucy5sZXZlbCl9Ij48L2k-PC9kaXY-CiAgICAgIDxkaXYgY2xhc3M9InMiIHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47Z2FwOjhweCI-PHNwYW4gc3R5bGU9ImNvbG9yOiR7eC5zLmxldmVsID09PSAnb2snID8gJ2luaGVyaXQnIDogbGV2ZWxDb2xvcih4LnMubGV2ZWwpfSI-JHt4LnMubGVmdCA-PSAwID8gZXNjKHNob3J0KHgucy5sZWZ0KSkgKyAnIGxlZnQnIDogJ092ZXIgYnkgJyArIGVzYyhzaG9ydCgteC5zLmxlZnQpKX08L3NwYW4-CiAgICAgICAgPHNwYW4-JHt3aGljaCA9PT0gJ2N1cnJlbnQnICYmIGQgIT09IG51bGwgPyBgPHNwYW4gc3R5bGU9ImNvbG9yOiR7ZCA-IDAuMDUgPyAndmFyKC0tZGFuZ2VyKScgOiAndmFyKC0tZW0pJ30iPiR7ZCA-PSAwID8gJ-KWsicgOiAn4pa8J30gJHtNYXRoLm1pbig5OTksIE1hdGgucm91bmQoTWF0aC5hYnMoZCkgKiAxMDApKX0lIHZzIGxhc3Q8L3NwYW4-IMK3IGAgOiAnJ30ke3RpbWVMZWZ0fTwvc3Bhbj48L2Rpdj48L2Rpdj48L2Rpdj5gOyB9KS5qb2luKCcnKQogICAgOiAnPGRpdiBjbGFzcz0iZW1wdHkiPk5vIGJ1ZGdldHMgbWF0Y2ggdGhlIGZpbHRlcnMuPC9kaXY-J308L2Rpdj48L2Rpdj48L2Rpdj5gOwogIHJldHVybiBodG1sOwp9CgovLyAtLS0tLS0tLS0tIFNldHRpbmdzIC0tLS0tLS0tLS0KZnVuY3Rpb24gdmlld1NldHRpbmdzKCkgewogIGNvbnN0IHVybCA9IFMuZGF0YS51cmwgfHwgJyhkZXBsb3kgdGhlIHdlYiBhcHAgdG8gZ2V0IGl0cyBVUkwpJzsKICBjb25zdCBjdXJzID0gWydCSEQnLCAnS1dEJywgJ1NBUicsICdBRUQnLCAnUUFSJywgJ09NUicsICdVU0QnLCAnRVVSJywgJ0dCUCcsICdJTlInLCAnUEtSJ107CiAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJjb2xzIj48ZGl2PgogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5QcmVmZXJlbmNlczwvaDM-PGxhYmVsIGNsYXNzPSJsIj5NYWluIGN1cnJlbmN5PC9sYWJlbD4KICAgIDxzZWxlY3QgY2xhc3M9ImYiIG9uY2hhbmdlPSJzZXRDdXJyZW5jeSh0aGlzLnZhbHVlKSI-JHtjdXJzLm1hcChjID0-IGA8b3B0aW9uICR7Uy5kYXRhLmN1cnJlbmN5ID09PSBjID8gJ3NlbGVjdGVkJyA6ICcnfT4ke2N9PC9vcHRpb24-YCkuam9pbignJyl9PC9zZWxlY3Q-PC9kaXY-CiAgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPlBJTiBsb2NrIDxzbWFsbD4ke1BJTl9PTiA_ICdPbicgOiAnT2ZmJ308L3NtYWxsPjwvaDM-CiAgICA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCIgc3R5bGU9Im1hcmdpbi1ib3R0b206MTBweCI-JHtQSU5fT04gPyAnVGhlIHdlYiBhcHAgYXNrcyBmb3IgeW91ciBQSU4gd2hlbiBvcGVuZWQgYW5kIGFmdGVyIDUgbWludXRlcyBhd2F5LicgOiAnQXNrIGZvciBhIFBJTiBiZWZvcmUgc2hvd2luZyB5b3VyIGRhdGEsIG9uIGFueSBkZXZpY2UgeW91IG9wZW4gdGhpcyBsaW5rIG9uLid9PC9kaXY-CiAgICAke1BJTl9PTiA_ICc8YnV0dG9uIGNsYXNzPSJidG4iIG9uY2xpY2s9InBpbkZvcm0oXCdjaGFuZ2VcJykiPkNoYW5nZSBQSU48L2J1dHRvbj4gPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJsb2NrTm93KCkiPvCflJIgTG9jayBub3c8L2J1dHRvbj4gPGJ1dHRvbiBjbGFzcz0iYnRuIGQiIG9uY2xpY2s9InBpbkZvcm0oXCdvZmZcJykiPlR1cm4gb2ZmPC9idXR0b24-JwogICAgICA6ICc8YnV0dG9uIGNsYXNzPSJidG4gcCIgb25jbGljaz0icGluRm9ybShcJ3NldFwnKSI-8J-UkiBTZXQgYSBQSU48L2J1dHRvbj4nfTwvZGl2PgogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5DYXRlZ29yaWVzIDxidXR0b24gY2xhc3M9ImJ0biBwIiBzdHlsZT0icGFkZGluZzo3cHggMTJweCIgb25jbGljaz0ibmV3Q2F0ZWdvcnkoKSI-KyBBZGQ8L2J1dHRvbj48L2gzPgogICAgJHsoUy5kYXRhLmNhdGVnb3JpZXMgfHwgW10pLmxlbmd0aCA_IFMuZGF0YS5jYXRlZ29yaWVzLm1hcChjID0-IGA8ZGl2IGNsYXNzPSJyb3ciIHN0eWxlPSJjdXJzb3I6ZGVmYXVsdCI-JHtpY29IVE1MKHsgaWNvbjogYy5pY29uLCBjb2xvcjogYy5jb2xvciB9LCAzNil9PGRpdiBjbGFzcz0ibWFpbiI-PGRpdiBjbGFzcz0idCI-JHtlc2MoYy5uYW1lKX08L2Rpdj48L2Rpdj4KICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuIGQiIG9uY2xpY2s9ImRlbENhdGVnb3J5KCcke2VzYyhjLm5hbWUpfScpIj5EZWxldGU8L2J1dHRvbj48L2Rpdj5gKS5qb2luKCcnKSA6ICc8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCI-QnVpbHQtaW4gY2F0ZWdvcmllcyBhcmUgYWx3YXlzIGF2YWlsYWJsZS4gQWRkIHlvdXIgb3duIGhlcmUuPC9kaXY-J308L2Rpdj4KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-RGF0YTwvaDM-PGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjEwcHgiPkV2ZXJ5dGhpbmcgbGl2ZXMgaW4geW91ciBHb29nbGUgU2hlZXQgKHRhYnM6IFRyYW5zYWN0aW9ucywgQnVkZ2V0cywgQ2F0ZWdvcmllcykuPC9kaXY-CiAgICA8YnV0dG9uIGNsYXNzPSJidG4iIG9uY2xpY2s9ImV4cG9ydENzdigpIj7irIfvuI8gRXhwb3J0IENTVjwvYnV0dG9uPiA8YnV0dG9uIGNsYXNzPSJidG4iIG9uY2xpY2s9ImxvYWQoKSI-4oa7IFJlZnJlc2g8L2J1dHRvbj48L2Rpdj4KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-SW1wb3J0IHRyYW5zYWN0aW9uczwvaDM-PGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjEwcHgiPkFkZCB0cmFuc2FjdGlvbnMgZnJvbSBhIENTViBmaWxlLCBzdWNoIGFzIGFuIDxiPkV4cG9ydCBDU1Y8L2I-IGZyb20gdGhlIGlQaG9uZSBhcHAgb3IgZnJvbSBoZXJlLiBBbnl0aGluZyBhbHJlYWR5IHJlY29yZGVkIChzYW1lIGFtb3VudCBhbmQgY3VycmVuY3kgd2l0aGluIDIgbWludXRlcykgaXMgc2tpcHBlZCwgc28gaW1wb3J0aW5nIHRoZSBzYW1lIGZpbGUgdHdpY2UgaXMgc2FmZS48L2Rpdj4KICAgIDxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZmlsZSIgYWNjZXB0PSIuY3N2LHRleHQvY3N2LHRleHQvY29tbWEtc2VwYXJhdGVkLXZhbHVlcyx0ZXh0L3BsYWluIiBvbmNoYW5nZT0iaW1wb3J0Q3N2KHRoaXMpIj48L2Rpdj4KICA8L2Rpdj48ZGl2PgogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5pUGhvbmUgU2hvcnRjdXQ8L2gzPgogICAgPGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiPkFjdGlvbjogPGI-R2V0IENvbnRlbnRzIG9mIFVSTDwvYj4gwrcgTWV0aG9kIDxiPlBPU1Q8L2I-IMK3IFJlcXVlc3QgQm9keSA8Yj5KU09OPC9iPjwvZGl2PgogICAgPGxhYmVsIGNsYXNzPSJsIj5VUkw8L2xhYmVsPjxkaXYgY2xhc3M9ImNvZGUiPiR7ZXNjKHVybCl9PC9kaXY-CiAgICA8bGFiZWwgY2xhc3M9ImwiPkpTT04gZmllbGRzIChiYW5rIFNNUyk8L2xhYmVsPgogICAgPGRpdiBjbGFzcz0iY29kZSI-ayA9ICR7ZXNjKEtFWSl9PGJyPnRleHQgPSBTaG9ydGN1dCBJbnB1dCDigLogTWVzc2FnZTxicj5zZW5kZXIgPSBTaG9ydGN1dCBJbnB1dCDigLogU2VuZGVyPGJyPmJhbmsgPSAob3B0aW9uYWwgbGFiZWwsIGUuZy4gS0ZIKTxicj5yZWNvcmRBcyA9IGV4cGVuc2UgfCBhdXRvPC9kaXY-CiAgICA8bGFiZWwgY2xhc3M9ImwiPkpTT04gZmllbGRzIChBcHBsZSBQYXkgLyBXYWxsZXQpPC9sYWJlbD4KICAgIDxkaXYgY2xhc3M9ImNvZGUiPmsgPSAke2VzYyhLRVkpfTxicj5raW5kID0gd2FsbGV0PGJyPmFtb3VudCA9IFNob3J0Y3V0IElucHV0IOKAuiBBbW91bnQ8YnI-bWVyY2hhbnQgPSBTaG9ydGN1dCBJbnB1dCDigLogTWVyY2hhbnQ8YnI-Y2FyZCA9IFNob3J0Y3V0IElucHV0IOKAuiBOYW1lPC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJ0aW55IG11dGVkIiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4Ij5LZWVwIHRoaXMga2V5IHByaXZhdGUg4oCUIGFueW9uZSB3aXRoIGl0IGNhbiBhZGQgZW50cmllcy48L2Rpdj48L2Rpdj4KICA8L2Rpdj48L2Rpdj5gOwp9CmFzeW5jIGZ1bmN0aW9uIHNldEN1cnJlbmN5KGMpIHsgYXdhaXQgY2FsbCgnYXBpX3NldEN1cnJlbmN5JywgYyk7IFMuZGF0YS5jdXJyZW5jeSA9IGM7IHRvYXN0KCdNYWluIGN1cnJlbmN5OiAnICsgYyk7IHJlbmRlcigpOyB9CmFzeW5jIGZ1bmN0aW9uIGV4cG9ydENzdigpIHsKICB0cnkgewogICAgY29uc3QgY3N2ID0gYXdhaXQgY2FsbCgnYXBpX2V4cG9ydENzdicpOwogICAgY29uc3QgbmFtZSA9ICdwb2NrZXQtcHVsc2UtJyArIG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKS5zbGljZSgwLCAxMCkgKyAnLmNzdic7CiAgICBpZiAod2luZG93LlBvY2tldFB1bHNlQW5kcm9pZCAmJiB3aW5kb3cuUG9ja2V0UHVsc2VBbmRyb2lkLnNhdmVGaWxlKSByZXR1cm4gd2luZG93LlBvY2tldFB1bHNlQW5kcm9pZC5zYXZlRmlsZShuYW1lLCBjc3YpOwogICAgY29uc3QgYSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2EnKTsgYS5ocmVmID0gVVJMLmNyZWF0ZU9iamVjdFVSTChuZXcgQmxvYihbY3N2XSwgeyB0eXBlOiAndGV4dC9jc3YnIH0pKTsgYS5kb3dubG9hZCA9IG5hbWU7IGEuY2xpY2soKTsKICB9IGNhdGNoIChlKSB7IHRvYXN0KCdFeHBvcnQgZmFpbGVkOiAnICsgKGUubWVzc2FnZSB8fCBlKSk7IH0KfQphc3luYyBmdW5jdGlvbiBpbXBvcnRDc3YoaW5wdXQpIHsKICBjb25zdCBmaWxlID0gaW5wdXQuZmlsZXMgJiYgaW5wdXQuZmlsZXNbMF07CiAgaWYgKCFmaWxlKSByZXR1cm47CiAgdHJ5IHsKICAgIGNvbnN0IHRleHQgPSBhd2FpdCBmaWxlLnRleHQoKTsKICAgIHRvYXN0KCdJbXBvcnRpbmfigKYnKTsKICAgIGNvbnN0IHIgPSBhd2FpdCBjYWxsKCdhcGlfaW1wb3J0JywgdGV4dCk7CiAgICBsZXQgbXNnID0gYEltcG9ydGVkICR7ci5hZGRlZH0gwrcgJHtyLnNraXBwZWR9IGFscmVhZHkgdGhlcmVgOwogICAgaWYgKHIuZXJyb3JDb3VudCkgbXNnICs9IGAgwrcgJHtyLmVycm9yQ291bnR9IHJvd3MgdW5yZWFkYWJsZWA7CiAgICB0b2FzdChtc2cpOwogICAgaWYgKHIuZXJyb3JDb3VudCkgc2V0VGltZW91dCgoKSA9PiBhbGVydChtc2cgKyAnXG5cbicgKyByLmVycm9ycy5qb2luKCdcbicpKSwgMzAwKTsKICAgIGxvYWQodHJ1ZSk7CiAgfSBjYXRjaCAoZSkgeyB0b2FzdCgnSW1wb3J0IGZhaWxlZDogJyArIChlLm1lc3NhZ2UgfHwgZSkpOyB9CiAgaW5wdXQudmFsdWUgPSAnJzsKfQoKLy8gLS0tLS0tLS0tLSBNb2RhbHMgLS0tLS0tLS0tLQpmdW5jdGlvbiBvcGVuTW9kYWwoaHRtbCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hlZXQnKS5pbm5lckhUTUwgPSBodG1sOyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5jbGFzc0xpc3QuYWRkKCdvbicpOyB9CmZ1bmN0aW9uIGNsb3NlTW9kYWwoKSB7IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbCcpLmNsYXNzTGlzdC5yZW1vdmUoJ29uJyk7IH0KZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBlID0-IHsgaWYgKGUudGFyZ2V0LmlkID09PSAnbW9kYWwnKSBjbG9zZU1vZGFsKCk7IH0pOwpkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWRkQnRuJykub25jbGljayA9ICgpID0-IHsKICBpZiAoUy50YWIgPT09ICdidWRnZXRzJykgcmV0dXJuIGVkaXRCdWRnZXQoKTsKICBvcGVuTW9kYWwoYDxoMj5BZGQgPGJ1dHRvbiBjbGFzcz0iY2xvc2UiIG9uY2xpY2s9ImNsb3NlTW9kYWwoKSI-4pyVPC9idXR0b24-PC9oMj4KICAgIDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luLXRvcDoxMnB4Ij48YnV0dG9uIGNsYXNzPSJidG4iIHN0eWxlPSJwYWRkaW5nOjE4cHgiIG9uY2xpY2s9ImVkaXRUeCgpIj7inI3vuI88YnI-QWRkIG1hbnVhbGx5PC9idXR0b24-CiAgICA8YnV0dG9uIGNsYXNzPSJidG4iIHN0eWxlPSJwYWRkaW5nOjE4cHgiIG9uY2xpY2s9InBhc3RlU21zKCkiPvCfk4s8YnI-UGFzdGUgYmFuayBTTVM8L2J1dHRvbj48L2Rpdj5gKTsKfTsKCmxldCBGID0gbnVsbDsKZnVuY3Rpb24gZWRpdFR4KGlkKSB7CiAgY29uc3QgdCA9IGlkID8gUy5kYXRhLnRyYW5zYWN0aW9ucy5maW5kKHggPT4geC5pZCA9PT0gaWQpIDogbnVsbDsKICBGID0gdCA_IE9iamVjdC5hc3NpZ24oe30sIHQsIHsgZGF0ZTogbG9jYWxJbnB1dChuZXcgRGF0ZSh0LmRhdGUpKSwgYW1vdW50OiBOdW1iZXIodC5hbW91bnQpLnRvRml4ZWQoZGVjKHQuY3VycmVuY3kpKSB9KQogICAgICAgIDogeyB0eXBlOiAnZXhwZW5zZScsIGFtb3VudDogJycsIGN1cnJlbmN5OiBTLmRhdGEuY3VycmVuY3ksIGNhdGVnb3J5OiAnT3RoZXInLCBtZXJjaGFudDogJycsIGJhbms6ICcnLCBhY2NvdW50OiAnJywgbm90ZTogJycsIGRhdGU6IGxvY2FsSW5wdXQobmV3IERhdGUoKSksIHNvdXJjZTogJ21hbnVhbCcsIHJhdzogJycsIHBob3RvOiAnJyB9OwogIGlmIChGLm1lcmNoYW50ID09PSAnVW5rbm93bicpIEYubWVyY2hhbnQgPSAnJzsKICBGLnJlbWVtYmVyID0gdHJ1ZTsKICBkcmF3RWRpdCgpOwp9CmZ1bmN0aW9uIGxvY2FsSW5wdXQoZCkgeyBjb25zdCBwID0gbiA9PiBTdHJpbmcobikucGFkU3RhcnQoMiwgJzAnKTsgcmV0dXJuIGAke2QuZ2V0RnVsbFllYXIoKX0tJHtwKGQuZ2V0TW9udGgoKSArIDEpfS0ke3AoZC5nZXREYXRlKCkpfVQke3AoZC5nZXRIb3VycygpKX06JHtwKGQuZ2V0TWludXRlcygpKX1gOyB9CmZ1bmN0aW9uIGRyYXdFZGl0KCkgewogIGNvbnN0IGNhdHMgPSBhbGxDYXRzKCkuZmlsdGVyKGMgPT4gRi50eXBlID09PSAnaW5jb21lJyB8fCBjLm5hbWUgIT09ICdJbmNvbWUnKTsKICBvcGVuTW9kYWwoYDxoMj4ke0YuaWQgPyAnRWRpdCcgOiBGLnR5cGUgPT09ICdpbmNvbWUnID8gJ05ldyBpbmNvbWUnIDogJ05ldyBleHBlbnNlJ30gPGJ1dHRvbiBjbGFzcz0iY2xvc2UiIG9uY2xpY2s9ImNsb3NlTW9kYWwoKSI-4pyVPC9idXR0b24-PC9oMj4KICAgICR7Ri5pZCA_ICcnIDogYDxidXR0b24gY2xhc3M9ImJ0biIgc3R5bGU9IndpZHRoOjEwMCU7bWFyZ2luLXRvcDo4cHgiIG9uY2xpY2s9InBhc3RlU21zKHRydWUpIj7wn5OLIEZpbGwgZnJvbSBhIGJhbmsgU01TPC9idXR0b24-YH0KICAgIDxkaXYgY2xhc3M9InNlZyIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI-JHtbJ2V4cGVuc2UnLCAnaW5jb21lJywgJ3RyYW5zZmVyJ10ubWFwKHggPT4gYDxidXR0b24gY2xhc3M9IiR7Ri50eXBlID09PSB4ID8gJ29uJyA6ICcnfSIgb25jbGljaz0iRi50eXBlPScke3h9Jzske3ggPT09ICd0cmFuc2ZlcicgPyAiRi5jYXRlZ29yeT0nVHJhbnNmZXJzJzsiIDogJyd9ZHJhd0VkaXQoKSI-JHt7IGV4cGVuc2U6ICdFeHBlbnNlJywgaW5jb21lOiAnSW5jb21lJywgdHJhbnNmZXI6ICdUcmFuc2ZlcicgfVt4XX08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4KICAgICR7Ri50eXBlID09PSAndHJhbnNmZXInID8gJzxkaXYgY2xhc3M9InRpbnkgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tdG9wOjZweDt0ZXh0LWFsaWduOmNlbnRlciI-TW9uZXkgbW92ZWQgYmV0d2VlbiB5b3VyIG93biBhY2NvdW50cyDigJMgbm90IGNvdW50ZWQgYXMgaW5jb21lIG9yIGV4cGVuc2UuPC9kaXY-JyA6ICcnfQogICAgPGRpdiBjbGFzcz0iYW1vdW50Ij48c2VsZWN0IGNsYXNzPSJmIiBzdHlsZT0id2lkdGg6YXV0byIgb25jaGFuZ2U9IkYuY3VycmVuY3k9dGhpcy52YWx1ZSI-JHtbJ0JIRCcsICdLV0QnLCAnU0FSJywgJ0FFRCcsICdRQVInLCAnT01SJywgJ1VTRCcsICdFVVInLCAnR0JQJywgJ0lOUiddLm1hcChjID0-IGA8b3B0aW9uICR7Ri5jdXJyZW5jeSA9PT0gYyA_ICdzZWxlY3RlZCcgOiAnJ30-JHtjfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PgogICAgICA8aW5wdXQgaWQ9ImFtdCIgaW5wdXRtb2RlPSJkZWNpbWFsIiBwbGFjZWhvbGRlcj0iMCIgdmFsdWU9IiR7Ri5hbW91bnR9IiBvbmlucHV0PSJGLmFtb3VudD10aGlzLnZhbHVlIiBvbmNoYW5nZT0iaWYoTnVtYmVyKEYuc3BsaXRNb250aHMpPj0yKWRyYXdFZGl0KCkiIGNsYXNzPSIke0YudHlwZSA9PT0gJ2luY29tZScgPyAncG9zJyA6ICcnfSI-PC9kaXY-CiAgICA8bGFiZWwgY2xhc3M9ImwiPkNhdGVnb3J5PC9sYWJlbD48ZGl2IGNsYXNzPSJjYXRncmlkIj4ke2NhdHMubWFwKGMgPT4gYDxidXR0b24gY2xhc3M9ImNhdCAke0YuY2F0ZWdvcnkgPT09IGMubmFtZSA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IkYuY2F0ZWdvcnk9JyR7ZXNjKGMubmFtZSl9JztkcmF3RWRpdCgpIj4ke2ljb0hUTUwoYyl9JHtlc2MoYy5zaG9ydCl9PC9idXR0b24-YCkuam9pbignJyl9CiAgICAgIDxidXR0b24gY2xhc3M9ImNhdCIgb25jbGljaz0ibmV3Q2F0ZWdvcnkodHJ1ZSkiPjxkaXYgY2xhc3M9ImljbyIgc3R5bGU9ImJvcmRlcjoxLjVweCBkYXNoZWQgdmFyKC0tZW0yKTtjb2xvcjp2YXIoLS1lbSkiPu-8izwvZGl2Pk5ldzwvYnV0dG9uPjwvZGl2PgogICAgPGxhYmVsIGNsYXNzPSJsIj5NZXJjaGFudCAob3B0aW9uYWwpPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIHZhbHVlPSIke2VzYyhGLm1lcmNoYW50KX0iIG9uaW5wdXQ9IkYubWVyY2hhbnQ9dGhpcy52YWx1ZSI-CiAgICA8ZGl2IGNsYXNzPSJncmlkMiI-PGRpdj48bGFiZWwgY2xhc3M9ImwiPkJhbmsgLyBhY2NvdW50PC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIHZhbHVlPSIke2VzYyhGLmJhbmspfSIgb25pbnB1dD0iRi5iYW5rPXRoaXMudmFsdWUiPjwvZGl2PgogICAgICA8ZGl2PjxsYWJlbCBjbGFzcz0ibCI-Q2FyZCBsYXN0IDQ8L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgaW5wdXRtb2RlPSJudW1lcmljIiBtYXhsZW5ndGg9IjQiIHZhbHVlPSIke2VzYyhGLmFjY291bnQpfSIgb25pbnB1dD0iRi5hY2NvdW50PXRoaXMudmFsdWUiPjwvZGl2PjwvZGl2PgogICAgPGxhYmVsIGNsYXNzPSJsIj5EYXRlICYgdGltZTwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRldGltZS1sb2NhbCIgdmFsdWU9IiR7Ri5kYXRlfSIgb25jaGFuZ2U9IkYuZGF0ZT10aGlzLnZhbHVlO2RyYXdFZGl0KCkiPgogICAgJHtzcGxpdEJsb2NrKCl9CiAgICA8bGFiZWwgY2xhc3M9ImwiPk5vdGU8L2xhYmVsPjx0ZXh0YXJlYSBjbGFzcz0iZiIgcm93cz0iMiIgb25pbnB1dD0iRi5ub3RlPXRoaXMudmFsdWUiPiR7ZXNjKEYubm90ZSl9PC90ZXh0YXJlYT4KICAgIDxsYWJlbCBjbGFzcz0ibCI-QXR0YWNobWVudDwvbGFiZWw-JHtGLnBob3RvID8gYDxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6MTBweDthbGlnbi1pdGVtczpjZW50ZXIiPjxhIGNsYXNzPSJidG4iIGhyZWY9IiR7ZXNjKEYucGhvdG8pfSIgdGFyZ2V0PSJfYmxhbmsiPvCfk44gVmlldyBwaG90bzwvYT48YnV0dG9uIGNsYXNzPSJidG4gZCIgb25jbGljaz0iRi5waG90bz0nJztkcmF3RWRpdCgpIj5SZW1vdmU8L2J1dHRvbj48L2Rpdj5gCiAgICAgIDogYDxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZmlsZSIgYWNjZXB0PSJpbWFnZS8qIiBvbmNoYW5nZT0idXBsb2FkUGhvdG8odGhpcy5maWxlc1swXSkiPmB9CiAgICAke0YubWVyY2hhbnQgJiYgRi50eXBlID09PSAnZXhwZW5zZScgPyBgPGxhYmVsIGNsYXNzPSJzbWFsbCIgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6OHB4O2FsaWduLWl0ZW1zOmNlbnRlcjttYXJnaW4tdG9wOjEycHgiPjxpbnB1dCB0eXBlPSJjaGVja2JveCIgJHtGLnJlbWVtYmVyID8gJ2NoZWNrZWQnIDogJyd9IG9uY2hhbmdlPSJGLnJlbWVtYmVyPXRoaXMuY2hlY2tlZCI-IEFsd2F5cyB1c2UgdGhpcyBjYXRlZ29yeSBmb3Ig4oCcJHtlc2MoRi5tZXJjaGFudCl94oCdPC9sYWJlbD5gIDogJyd9CiAgICAke0YucmF3ID8gYDxsYWJlbCBjbGFzcz0ibCI-T3JpZ2luYWwgbWVzc2FnZTwvbGFiZWw-PGRpdiBjbGFzcz0icmF3Ij4ke2VzYyhGLnJhdyl9PC9kaXY-YCA6ICcnfQogICAgPGRpdiBjbGFzcz0iYnRucyI-JHtGLmlkID8gYDxidXR0b24gY2xhc3M9ImJ0biBkIiBvbmNsaWNrPSJkZWxUeCgpIj5EZWxldGU8L2J1dHRvbj5gIDogJyd9PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIGlkPSJzYXZlQnRuIiBvbmNsaWNrPSJzYXZlVHgoKSI-U2F2ZTwvYnV0dG9uPjwvZGl2PmApOwogIGlmICghRi5pZCAmJiAhRi5hbW91bnQpIHNldFRpbWVvdXQoKCkgPT4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FtdCcpLmZvY3VzKCksIDUwKTsKfQphc3luYyBmdW5jdGlvbiB1cGxvYWRQaG90byhmaWxlKSB7CiAgaWYgKCFmaWxlKSByZXR1cm47CiAgdG9hc3QoJ1VwbG9hZGluZ-KApicpOwogIGNvbnN0IGI2NCA9IGF3YWl0IG5ldyBQcm9taXNlKHIgPT4geyBjb25zdCBmciA9IG5ldyBGaWxlUmVhZGVyKCk7IGZyLm9ubG9hZCA9ICgpID0-IHIoU3RyaW5nKGZyLnJlc3VsdCkuc3BsaXQoJywnKVsxXSk7IGZyLnJlYWRBc0RhdGFVUkwoZmlsZSk7IH0pOwogIHRyeSB7IEYucGhvdG8gPSBhd2FpdCBjYWxsKCdhcGlfdXBsb2FkUGhvdG8nLCBiNjQsIGZpbGUudHlwZSwgZmlsZS5uYW1lKTsgdG9hc3QoJ1Bob3RvIGF0dGFjaGVkJyk7IGRyYXdFZGl0KCk7IH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdVcGxvYWQgZmFpbGVkJyk7IH0KfQphc3luYyBmdW5jdGlvbiBzYXZlVHgoKSB7CiAgY29uc3QgYnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhdmVCdG4nKTsgYnRuLmRpc2FibGVkID0gdHJ1ZTsgYnRuLnRleHRDb250ZW50ID0gJ1NhdmluZ-KApic7CiAgdHJ5IHsKICAgIGNvbnN0IGUgPSBPYmplY3QuYXNzaWduKHt9LCBGLCB7IGRhdGU6IG5ldyBEYXRlKEYuZGF0ZSkudG9JU09TdHJpbmcoKSwgcmVtZW1iZXJDYXRlZ29yeTogRi5yZW1lbWJlciB9KTsKICAgIGF3YWl0IGNhbGwoJ2FwaV9zYXZlJywgZSk7IGNsb3NlTW9kYWwoKTsgdG9hc3QoTnVtYmVyKEYuc3BsaXRNb250aHMpID49IDIgPyBgU3BsaXQgaW50byAke0Yuc3BsaXRNb250aHN9IG1vbnRobHkgaW5zdGFsbWVudHNgIDogRi5pZCA_ICdTYXZlZCcgOiAnUmVjb3JkZWQnKTsgYXdhaXQgbG9hZCh0cnVlKTsKICB9IGNhdGNoIChlcnIpIHsgYnRuLmRpc2FibGVkID0gZmFsc2U7IGJ0bi50ZXh0Q29udGVudCA9ICdTYXZlJzsgdG9hc3QoZXJyLm1lc3NhZ2UgfHwgJ0NvdWxkIG5vdCBzYXZlJyk7IH0KfQovLyAtLS0tLS0tLS0tIEluc3RhbG1lbnRzIC0tLS0tLS0tLS0KZnVuY3Rpb24gaW5zdEluZm8odCkgeyBjb25zdCBtID0gL0luc3RhbG1lbnQgKFxkKylcLyhcZCspLy5leGVjKCh0ICYmIHQubm90ZSkgfHwgJycpOyByZXR1cm4gbSA_IHsgaTogK21bMV0sIG46ICttWzJdIH0gOiBudWxsOyB9CmZ1bmN0aW9uIGFkZE1vbnRoc1NhbWVEYXkoZCwgaSkgeyBjb25zdCBsYXN0ID0gbmV3IERhdGUoZC5nZXRGdWxsWWVhcigpLCBkLmdldE1vbnRoKCkgKyBpICsgMSwgMCkuZ2V0RGF0ZSgpOwogIHJldHVybiBuZXcgRGF0ZShkLmdldEZ1bGxZZWFyKCksIGQuZ2V0TW9udGgoKSArIGksIE1hdGgubWluKGQuZ2V0RGF0ZSgpLCBsYXN0KSwgZC5nZXRIb3VycygpLCBkLmdldE1pbnV0ZXMoKSk7IH0KZnVuY3Rpb24gc3BsaXRQYXJ0cyh0b3RhbCwgbiwgY3VyKSB7IGNvbnN0IGYgPSBNYXRoLnBvdygxMCwgZGVjKGN1cikpLCBwZXIgPSBNYXRoLmZsb29yKE1hdGgucm91bmQodG90YWwgKiBmKSAvIG4pIC8gZjsKICByZXR1cm4gQXJyYXkuZnJvbSh7IGxlbmd0aDogbiB9LCAoXywgaSkgPT4gaSA8IG4gLSAxID8gcGVyIDogTWF0aC5yb3VuZCgodG90YWwgLSBwZXIgKiAobiAtIDEpKSAqIGYpIC8gZik7IH0KZnVuY3Rpb24gb3JkaW5hbChkKSB7IGNvbnN0IHMgPSAoZCAlIDEwMCA-PSAxMSAmJiBkICUgMTAwIDw9IDEzKSA_ICd0aCcgOiAoeyAxOiAnc3QnLCAyOiAnbmQnLCAzOiAncmQnIH1bZCAlIDEwXSB8fCAndGgnKTsgcmV0dXJuIGQgKyBzOyB9CmZ1bmN0aW9uIHNwbGl0QmxvY2soKSB7CiAgaWYgKEYudHlwZSA9PT0gJ3RyYW5zZmVyJykgcmV0dXJuICcnOwogIGNvbnN0IGluZm8gPSBpbnN0SW5mbyhGKTsKICBpZiAoRi5zZXJpZXMgJiYgaW5mbykgcmV0dXJuIGA8ZGl2IGNsYXNzPSJ0aWxlIiBzdHlsZT0ibWFyZ2luLXRvcDoxNHB4O2Rpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjEwcHgiPgogICAgICA8ZGl2PjxzcGFuPkluc3RhbG1lbnQ8L3NwYW4-PGI-JHtpbmZvLml9IG9mICR7aW5mby5ufTwvYj48L2Rpdj48YnV0dG9uIGNsYXNzPSJidG4gZCIgb25jbGljaz0iZGVsU2VyaWVzKCkiPkRlbGV0ZSBhbGwgJHtpbmZvLm59PC9idXR0b24-PC9kaXY-YDsKICBjb25zdCBuID0gTnVtYmVyKEYuc3BsaXRNb250aHMgfHwgMCksIGFtdCA9IE51bWJlcihGLmFtb3VudCkgfHwgMDsKICBsZXQgcHJldmlldyA9ICcnOwogIGlmIChuID49IDIgJiYgYW10ID4gMCkgewogICAgY29uc3QgcGFydHMgPSBzcGxpdFBhcnRzKGFtdCwgbiwgRi5jdXJyZW5jeSksIHN0YXJ0ID0gbmV3IERhdGUoRi5kYXRlKSwgZW5kID0gYWRkTW9udGhzU2FtZURheShzdGFydCwgbiAtIDEpOwogICAgY29uc3Qgc2FtZSA9IHBhcnRzLmV2ZXJ5KHAgPT4gcCA9PT0gcGFydHNbMF0pOwogICAgcHJldmlldyA9IGA8ZGl2IGNsYXNzPSJ0aW55IG11dGVkIiBzdHlsZT0ibWFyZ2luLXRvcDo2cHgiPiR7bn0gw5cgJHtlc2MobW9uZXkocGFydHNbMF0sIEYuY3VycmVuY3kpKX0ke3NhbWUgPyAnJyA6IGAgKGxhc3QgJHtlc2MobW9uZXkocGFydHNbbiAtIDFdLCBGLmN1cnJlbmN5KSl9KWB9CiAgICAgIG9uIHRoZSAke29yZGluYWwoc3RhcnQuZ2V0RGF0ZSgpKX0gb2YgZWFjaCBtb250aCwKICAgICAgJHtzdGFydC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ3Nob3J0JywgeWVhcjogJ251bWVyaWMnIH0pfSDigJMgJHtlbmQudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdzaG9ydCcsIHllYXI6ICdudW1lcmljJyB9KX08L2Rpdj5gOwogIH0KICByZXR1cm4gYDxsYWJlbCBjbGFzcz0ibCI-U3BsaXQgaW50byBtb250aGx5IGluc3RhbG1lbnRzPC9sYWJlbD4KICAgIDxzZWxlY3QgY2xhc3M9ImYiIG9uY2hhbmdlPSJGLnNwbGl0TW9udGhzPSt0aGlzLnZhbHVlO2RyYXdFZGl0KCkiPjxvcHRpb24gdmFsdWU9IjAiPk5vIHNwbGl0PC9vcHRpb24-CiAgICAke0FycmF5LmZyb20oeyBsZW5ndGg6IDExIH0sIChfLCBpKSA9PiBpICsgMikubWFwKG0gPT4gYDxvcHRpb24gdmFsdWU9IiR7bX0iICR7biA9PT0gbSA_ICdzZWxlY3RlZCcgOiAnJ30-JHttfSBtb250aHM8L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD4ke3ByZXZpZXd9YDsKfQphc3luYyBmdW5jdGlvbiBkZWxTZXJpZXMoKSB7CiAgY29uc3QgaW5mbyA9IGluc3RJbmZvKEYpOwogIGlmICghY29uZmlybShgRGVsZXRlIGFsbCAke2luZm8gPyBpbmZvLm4gOiAnJ30gaW5zdGFsbWVudHMgb2YgdGhpcyBzcGxpdD9gKSkgcmV0dXJuOwogIGNvbnN0IG4gPSBhd2FpdCBjYWxsKCdhcGlfZGVsZXRlU2VyaWVzJywgRi5zZXJpZXMpOyBjbG9zZU1vZGFsKCk7IHRvYXN0KG4gKyAnIGluc3RhbG1lbnRzIGRlbGV0ZWQnKTsgbG9hZCh0cnVlKTsKfQoKYXN5bmMgZnVuY3Rpb24gZGVsVHgoKSB7IGlmICghY29uZmlybSgnRGVsZXRlIHRoaXMgdHJhbnNhY3Rpb24_JykpIHJldHVybjsgYXdhaXQgY2FsbCgnYXBpX2RlbGV0ZScsIEYuaWQpOyBjbG9zZU1vZGFsKCk7IHRvYXN0KCdEZWxldGVkJyk7IGxvYWQodHJ1ZSk7IH0KCmZ1bmN0aW9uIHBhc3RlU21zKGludG9Gb3JtKSB7CiAgb3Blbk1vZGFsKGA8aDI-UGFzdGUgYmFuayBTTVMgPGJ1dHRvbiBjbGFzcz0iY2xvc2UiIG9uY2xpY2s9ImNsb3NlTW9kYWwoKSI-4pyVPC9idXR0b24-PC9oMj4KICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5Db3B5IHRoZSBtZXNzYWdlIChsb25nLXByZXNzIOKWuCBDb3B5KSBhbmQgcGFzdGUgaXQgYmVsb3cuPC9kaXY-CiAgICA8dGV4dGFyZWEgaWQ9InNtc1RleHQiIGNsYXNzPSJmIiByb3dzPSI1IiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4IiBwbGFjZWhvbGRlcj0iQkhEIDIuNjAwIGhhcyBiZWVuIGRlYml0ZWQgZnJvbSB5b3VyIGFjY291bnTigKYiIG9uaW5wdXQ9ImNsZWFyVGltZW91dCh3aW5kb3cuX3ApO3dpbmRvdy5fcD1zZXRUaW1lb3V0KHByZXZpZXdTbXMsNDAwKSI-PC90ZXh0YXJlYT4KICAgIDxkaXYgaWQ9InNtc1ByZXZpZXciIHN0eWxlPSJtYXJnaW4tdG9wOjEycHgiPjwvZGl2PgogICAgPGRpdiBjbGFzcz0iYnRucyI-PGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPkNhbmNlbDwvYnV0dG9uPjxidXR0b24gY2xhc3M9ImJ0biBwIiBpZD0ic21zR28iIGRpc2FibGVkIG9uY2xpY2s9IiR7aW50b0Zvcm0gPyAnc21zVG9Gb3JtKCknIDogJ3JlY29yZFNtcygpJ30iPiR7aW50b0Zvcm0gPyAnRmlsbCBmb3JtJyA6ICdSZWNvcmQnfTwvYnV0dG9uPjwvZGl2PmApOwogIGlmIChuYXZpZ2F0b3IuY2xpcGJvYXJkICYmIG5hdmlnYXRvci5jbGlwYm9hcmQucmVhZFRleHQpIG5hdmlnYXRvci5jbGlwYm9hcmQucmVhZFRleHQoKS50aGVuKHQgPT4geyBpZiAodCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zVGV4dCcpLnZhbHVlID0gdDsgcHJldmlld1NtcygpOyB9IH0pLmNhdGNoKCgpID0-IHt9KTsKfQpsZXQgUCA9IG51bGw7CmFzeW5jIGZ1bmN0aW9uIHByZXZpZXdTbXMoKSB7CiAgY29uc3QgdGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNUZXh0JykudmFsdWUudHJpbSgpLCBib3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zUHJldmlldycpOwogIGlmICghdGV4dCkgeyBib3guaW5uZXJIVE1MID0gJyc7IHJldHVybjsgfQogIFAgPSBhd2FpdCBjYWxsKCdhcGlfcGFyc2UnLCB0ZXh0KTsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zR28nKS5kaXNhYmxlZCA9ICFQOwogIGlmICghUCkgeyBib3guaW5uZXJIVE1MID0gJzxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5ObyB0cmFuc2FjdGlvbiBmb3VuZCAoT1RQcywgcHJvbW90aW9ucyBhbmQgcmVtaW5kZXJzIGFyZSBpZ25vcmVkKS48L2Rpdj4nOyByZXR1cm47IH0KICBjb25zdCBjID0gY2F0KFAuY2F0ZWdvcnkpOwogIGJveC5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz0iY2FyZCIgc3R5bGU9Im1hcmdpbjowIj48ZGl2IGNsYXNzPSJyb3ciIHN0eWxlPSJjdXJzb3I6ZGVmYXVsdCI-JHtpY29IVE1MKGMpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJzIj4ke2VzYyhbUC5tZXJjaGFudCwgUC5iYW5rLCBQLmFjY291bnQgPyAn4oCi4oCiJyArIFAuYWNjb3VudCA6ICcnXS5maWx0ZXIoQm9vbGVhbikuam9pbignIMK3ICcpIHx8ICdNZXJjaGFudCBub3QgcmVjb2duaXNlZCcpfTwvZGl2PjwvZGl2PgogICAgPGRpdiBjbGFzcz0iYW10ICR7UC5pc0luY29tZSA_ICdwb3MnIDogJyd9Ij4ke1AuaXNJbmNvbWUgPyAnKycgOiAn4oiSJ30ke2VzYyhtb25leShQLmFtb3VudCwgUC5jdXJyZW5jeSkpfTwvZGl2PjwvZGl2PjwvZGl2PmA7Cn0KYXN5bmMgZnVuY3Rpb24gcmVjb3JkU21zKCkgewogIGNvbnN0IHIgPSBhd2FpdCBjYWxsKCdhcGlfbG9nU21zJywgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZSk7CiAgY2xvc2VNb2RhbCgpOyB0b2FzdChyLnN1bW1hcnkgfHwgci5zdGF0dXMpOyBsb2FkKHRydWUpOwp9CmZ1bmN0aW9uIHNtc1RvRm9ybSgpIHsKICBjb25zdCB0ZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZTsKICBGID0gT2JqZWN0LmFzc2lnbihGIHx8IHt9LCB7IHR5cGU6IFAuaXNJbmNvbWUgPyAnaW5jb21lJyA6ICdleHBlbnNlJywgYW1vdW50OiBQLmFtb3VudCwgY3VycmVuY3k6IFAuY3VycmVuY3ksIGNhdGVnb3J5OiBQLmNhdGVnb3J5LAogICAgbWVyY2hhbnQ6IFAubWVyY2hhbnQgfHwgJycsIGJhbms6IFAuYmFuayB8fCAnJywgYWNjb3VudDogUC5hY2NvdW50IHx8ICcnLCByYXc6IHRleHQsIHNvdXJjZTogJ3NtcycgfSk7CiAgZHJhd0VkaXQoKTsKfQoKbGV0IEJGID0gbnVsbDsKZnVuY3Rpb24gZWRpdEJ1ZGdldChpZCkgewogIGNvbnN0IGIgPSBpZCA_IFMuZGF0YS5idWRnZXRzLmZpbmQoeCA9PiB4LmlkID09PSBpZCkgOiBudWxsOwogIEJGID0gYiA_IE9iamVjdC5hc3NpZ24oe30sIGIpIDogeyBjYXRlZ29yeTogJycsIHBlcmlvZDogJ21vbnRobHknLCBsaW1pdDogJycsIHdhcm5BdDogMC44LCBzdGFydDogJycsIGVuZDogJycgfTsKICBkcmF3QnVkZ2V0KCk7Cn0KZnVuY3Rpb24gZHJhd0J1ZGdldCgpIHsKICBjb25zdCBjYXRzID0gYWxsQ2F0cygpLmZpbHRlcihjID0-IGMubmFtZSAhPT0gJ0luY29tZScpOwogIGNvbnN0IGlzbyA9IGQgPT4gZCA_IG5ldyBEYXRlKGQpLnRvSVNPU3RyaW5nKCkuc2xpY2UoMCwgMTApIDogJyc7CiAgb3Blbk1vZGFsKGA8aDI-JHtCRi5pZCA_ICdFZGl0IGJ1ZGdldCcgOiAnTmV3IGJ1ZGdldCd9IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-CiAgICA8ZGl2IGNsYXNzPSJhbW91bnQiPjxzcGFuIGNsYXNzPSJtdXRlZCIgc3R5bGU9ImZvbnQtc2l6ZToxOHB4O2ZvbnQtd2VpZ2h0OjcwMCI-JHtlc2MoUy5kYXRhLmN1cnJlbmN5KX08L3NwYW4-PGlucHV0IGlucHV0bW9kZT0iZGVjaW1hbCIgcGxhY2Vob2xkZXI9IjAuMDAwIiB2YWx1ZT0iJHtCRi5saW1pdH0iIG9uaW5wdXQ9IkJGLmxpbWl0PXRoaXMudmFsdWUiIHN0eWxlPSJ3aWR0aDoyMDBweCI-PC9kaXY-CiAgICA8bGFiZWwgY2xhc3M9ImwiPlBlcmlvZDwvbGFiZWw-PGRpdiBjbGFzcz0ic2VnIj4ke1tbJ2RhaWx5JywgJ0RheSddLCBbJ3dlZWtseScsICdXZWVrJ10sIFsnbW9udGhseScsICdNb250aCddLCBbJ3llYXJseScsICdZZWFyJ10sIFsnY3VzdG9tJywgJ0N1c3RvbSddXS5tYXAoKFtrLCBsXSkgPT4KICAgICAgYDxidXR0b24gY2xhc3M9IiR7QkYucGVyaW9kID09PSBrID8gJ29uJyA6ICcnfSIgb25jbGljaz0iQkYucGVyaW9kPScke2t9JztkcmF3QnVkZ2V0KCkiPiR7bH08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4KICAgICR7QkYucGVyaW9kID09PSAnY3VzdG9tJyA_IGA8ZGl2IGNsYXNzPSJncmlkMiI-PGRpdj48bGFiZWwgY2xhc3M9ImwiPkZyb208L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7aXNvKEJGLnN0YXJ0KX0iIG9uY2hhbmdlPSJCRi5zdGFydD10aGlzLnZhbHVlIj48L2Rpdj4KICAgICAgPGRpdj48bGFiZWwgY2xhc3M9ImwiPlRvPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGUiIHZhbHVlPSIke2lzbyhCRi5lbmQpfSIgb25jaGFuZ2U9IkJGLmVuZD10aGlzLnZhbHVlIj48L2Rpdj48L2Rpdj5gIDogJyd9CiAgICA8bGFiZWwgY2xhc3M9ImwiPkFwcGxpZXMgdG88L2xhYmVsPjxzZWxlY3QgY2xhc3M9ImYiIG9uY2hhbmdlPSJCRi5jYXRlZ29yeT10aGlzLnZhbHVlIj48b3B0aW9uIHZhbHVlPSIiPvCfjq8gT3ZlcmFsbCAoYWxsIHNwZW5kaW5nKTwvb3B0aW9uPgogICAgICAke2NhdHMubWFwKGMgPT4gYDxvcHRpb24gdmFsdWU9IiR7ZXNjKGMubmFtZSl9IiAke0JGLmNhdGVnb3J5ID09PSBjLm5hbWUgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Yy5pY29ufSAke2VzYyhjLm5hbWUpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PgogICAgPGxhYmVsIGNsYXNzPSJsIj5XYXJuIG1lIGF0ICR7TWF0aC5yb3VuZChCRi53YXJuQXQgKiAxMDApfSU8L2xhYmVsPjxpbnB1dCB0eXBlPSJyYW5nZSIgbWluPSIwLjUiIG1heD0iMC45NSIgc3RlcD0iMC4wNSIgdmFsdWU9IiR7QkYud2FybkF0fSIgc3R5bGU9IndpZHRoOjEwMCUiIG9uaW5wdXQ9IkJGLndhcm5BdD1OdW1iZXIodGhpcy52YWx1ZSk7dGhpcy5wcmV2aW91c0VsZW1lbnRTaWJsaW5nLnRleHRDb250ZW50PSdXYXJuIG1lIGF0ICcrTWF0aC5yb3VuZChCRi53YXJuQXQqMTAwKSsnJSciPgogICAgPGRpdiBjbGFzcz0iYnRucyI-JHtCRi5pZCA_IGA8YnV0dG9uIGNsYXNzPSJidG4gZCIgb25jbGljaz0iZGVsQnVkZ2V0KCkiPkRlbGV0ZTwvYnV0dG9uPmAgOiAnJ308YnV0dG9uIGNsYXNzPSJidG4gcCIgb25jbGljaz0ic2F2ZUJ1ZGdldCgpIj5TYXZlPC9idXR0b24-PC9kaXY-YCk7Cn0KYXN5bmMgZnVuY3Rpb24gc2F2ZUJ1ZGdldCgpIHsKICBpZiAoQkYucGVyaW9kID09PSAnY3VzdG9tJyAmJiAoIUJGLnN0YXJ0IHx8ICFCRi5lbmQpKSByZXR1cm4gdG9hc3QoJ1BpY2sgdGhlIHN0YXJ0IGFuZCBlbmQgZGF0ZXMnKTsKICB0cnkgeyBhd2FpdCBjYWxsKCdhcGlfc2F2ZUJ1ZGdldCcsIEJGKTsgY2xvc2VNb2RhbCgpOyB0b2FzdCgnQnVkZ2V0IHNhdmVkJyk7IGxvYWQodHJ1ZSk7IH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZScpOyB9Cn0KYXN5bmMgZnVuY3Rpb24gZGVsQnVkZ2V0KCkgeyBpZiAoIWNvbmZpcm0oJ0RlbGV0ZSB0aGlzIGJ1ZGdldD8nKSkgcmV0dXJuOyBhd2FpdCBjYWxsKCdhcGlfZGVsZXRlQnVkZ2V0JywgQkYuaWQpOyBjbG9zZU1vZGFsKCk7IGxvYWQodHJ1ZSk7IH0KCmZ1bmN0aW9uIG5ld0NhdGVnb3J5KGZyb21Gb3JtKSB7CiAgY29uc3QgaWNvbnMgPSBbJ_Cfj7fvuI8nLCAn8J-OgScsICfwn4-gJywgJ_CfkL4nLCAn8J-RticsICfwn4-L77iPJywgJ-Kcgu-4jycsICfwn5GVJywgJ_CflKcnLCAn8J-amScsICfwn46TJywgJ-KdpO-4jycsICfwn4y_JywgJ-KYlScsICfwn46uJywgJ_CfjqgnLCAn8J-SuycsICfwn5OxJywgJ_CfkrMnLCAn8J-PoicsICfwn5WMJywgJ_CfkoonLCAn4pyI77iPJywgJ_CfjbAnXTsKICBjb25zdCBjb2xvcnMgPSBbJyMxMEI5ODEnLCAnIzNCODJGNicsICcjOEI1Q0Y2JywgJyNFQzQ4OTknLCAnI0Y5NzMxNicsICcjRUFCMzA4JywgJyNFRjQ0NDQnLCAnIzA2QjZENCcsICcjNjM2NkYxJywgJyM4NENDMTYnLCAnIzE0QjhBNicsICcjNzg3MTZDJ107CiAgd2luZG93Ll9uYyA9IHsgaWNvbjogaWNvbnNbMF0sIGNvbG9yOiBjb2xvcnNbMF0sIGJhY2s6IGZyb21Gb3JtIH07CiAgY29uc3QgZHJhdyA9ICgpID0-IG9wZW5Nb2RhbChgPGgyPk5ldyBjYXRlZ29yeSA8YnV0dG9uIGNsYXNzPSJjbG9zZSIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj7inJU8L2J1dHRvbj48L2gyPgogICAgPGlucHV0IGNsYXNzPSJmIiBpZD0ibmNOYW1lIiBwbGFjZWhvbGRlcj0iQ2F0ZWdvcnkgbmFtZSIgc3R5bGU9Im1hcmdpbi10b3A6MTBweDtmb250LXNpemU6MThweCI-CiAgICA8bGFiZWwgY2xhc3M9ImwiPkNvbG91cjwvbGFiZWw-PGRpdiBjbGFzcz0iY2hpcHMiPiR7Y29sb3JzLm1hcChjID0-IGA8YnV0dG9uIG9uY2xpY2s9Il9uYy5jb2xvcj0nJHtjfSc7Wy4uLnRoaXMucGFyZW50Tm9kZS5jaGlsZHJlbl0uZm9yRWFjaCh4PT54LnN0eWxlLm91dGxpbmU9JycpO3RoaXMuc3R5bGUub3V0bGluZT0nM3B4IHNvbGlkIHZhcigtLXRleHQpJyIgc3R5bGU9IndpZHRoOjM0cHg7aGVpZ2h0OjM0cHg7Ym9yZGVyLXJhZGl1czoxN3B4O2JvcmRlcjowO2JhY2tncm91bmQ6JHtjfTtjdXJzb3I6cG9pbnRlcjske2MgPT09IF9uYy5jb2xvciA_ICdvdXRsaW5lOjNweCBzb2xpZCB2YXIoLS10ZXh0KScgOiAnJ30iPjwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2PgogICAgPGxhYmVsIGNsYXNzPSJsIj5JY29uPC9sYWJlbD48ZGl2IGNsYXNzPSJjaGlwcyI-JHtpY29ucy5tYXAoaSA9PiBgPGJ1dHRvbiBjbGFzcz0iY2hpcCIgb25jbGljaz0iX25jLmljb249JyR7aX0nO1suLi50aGlzLnBhcmVudE5vZGUuY2hpbGRyZW5dLmZvckVhY2goeD0-eC5jbGFzc0xpc3QucmVtb3ZlKCdvbicpKTt0aGlzLmNsYXNzTGlzdC5hZGQoJ29uJykiPiR7aX08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4KICAgIDxkaXYgY2xhc3M9ImJ0bnMiPjxidXR0b24gY2xhc3M9ImJ0biIgb25jbGljaz0iJHtmcm9tRm9ybSA_ICdkcmF3RWRpdCgpJyA6ICdjbG9zZU1vZGFsKCknfSI-Q2FuY2VsPC9idXR0b24-PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9InNhdmVDYXRlZ29yeSgpIj5BZGQ8L2J1dHRvbj48L2Rpdj5gKTsKICBkcmF3KCk7Cn0KYXN5bmMgZnVuY3Rpb24gc2F2ZUNhdGVnb3J5KCkgewogIGNvbnN0IG5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmNOYW1lJykudmFsdWUudHJpbSgpOwogIHRyeSB7CiAgICBhd2FpdCBjYWxsKCdhcGlfYWRkQ2F0ZWdvcnknLCB7IG5hbWUsIGljb246IF9uYy5pY29uLCBjb2xvcjogX25jLmNvbG9yIH0pOwogICAgUy5kYXRhLmNhdGVnb3JpZXMgPSAoUy5kYXRhLmNhdGVnb3JpZXMgfHwgW10pLmNvbmNhdChbeyBuYW1lLCBpY29uOiBfbmMuaWNvbiwgY29sb3I6IF9uYy5jb2xvciB9XSk7CiAgICBpZiAoX25jLmJhY2spIHsgRi5jYXRlZ29yeSA9IG5hbWU7IGRyYXdFZGl0KCk7IH0gZWxzZSB7IGNsb3NlTW9kYWwoKTsgcmVuZGVyKCk7IH0KICAgIHRvYXN0KCdDYXRlZ29yeSBhZGRlZCcpOwogIH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3QgYWRkJyk7IH0KfQphc3luYyBmdW5jdGlvbiBkZWxDYXRlZ29yeShuYW1lKSB7IGlmICghY29uZmlybSgnRGVsZXRlIOKAnCcgKyBuYW1lICsgJ-KAnT8gRXhpc3RpbmcgZW50cmllcyBrZWVwIHRoZSBuYW1lLicpKSByZXR1cm47IGF3YWl0IGNhbGwoJ2FwaV9kZWxldGVDYXRlZ29yeScsIG5hbWUpOyBsb2FkKHRydWUpOyB9CgovLyAtLS0tLS0tLS0tIHN0YXJ0IC0tLS0tLS0tLS0Kc3RhcnQoKTsKc2V0SW50ZXJ2YWwoKCkgPT4geyBpZiAoIWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbCcpLmNsYXNzTGlzdC5jb250YWlucygnb24nKSAmJiAhaXNMb2NrZWQoKSkgbG9hZCh0cnVlKTsgfSwgNjAwMDApOyAgIC8vIHJlZnJlc2ggZXZlcnkgbWludXRlCg');\n</script>\n</body>\n</html>\n";
