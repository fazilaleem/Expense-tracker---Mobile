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
    'source', 'note', 'raw', 'review', 'created', 'photo'] },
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
  'api_pinStatus', 'api_unlock', 'api_setPin'];

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Sheet helpers ----------

function sheet_(k) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEETS[k].name);
  if (!sh) { setup(); sh = ss.getSheetByName(SHEETS[k].name); }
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
        (!b.category || t.category === b.category);
    }).reduce(function (a, t) { return a + Number(t.amount); }, 0) + Number(entry.amount);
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
  if (entry.id) {
    var row = findRow_('tx', entry.id);
    if (!row) throw new Error('Entry not found.');
    entry.created = row.created;
    sheet_('tx').getRange(row._row, 1, 1, SHEETS.tx.cols.length).setValues([rowOf_('tx', entry)]);
    return entry;
  }
  return record_(entry).entry;
}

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


var PAGE_HTML = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<title>Pocket Pulse</title>\n<style>\n:root{\n  --bg:#EEF2EF;--card:#FFFFFF;--elev:#EAF0EC;--stroke:rgba(11,20,17,.09);--text:#0B1411;--muted:#5E6B65;\n  --em:#059669;--em2:#10B981;--emSoft:#D1FAE5;--danger:#DC2626;--warn:#D97706;--blue:#3B82F6;\n  --hero:linear-gradient(135deg,#10B981 0%,#047857 55%,#064E3B 100%);--shadow:0 6px 18px rgba(4,47,36,.07);\n}\n@media (prefers-color-scheme:dark){:root{\n  --bg:#090D0B;--card:#131A17;--elev:#1E2925;--stroke:rgba(255,255,255,.08);--text:#ECF3EF;--muted:#94A39C;\n  --em:#34D399;--em2:#34D399;--emSoft:#0F3B2E;--danger:#F87171;--warn:#FBBF24;--blue:#60A5FA;\n  --hero:linear-gradient(135deg,#0E7A5A 0%,#064E3B 55%,#052E24 100%);--shadow:none;\n}}\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\nhtml,body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 -apple-system,\"SF Pro Text\",Roboto,\"Segoe UI\",system-ui,sans-serif}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.app{max-width:1180px;margin:0 auto;padding:16px 16px 96px}\nheader{display:flex;align-items:center;gap:12px;margin:6px 2px 14px}\nheader .logo{width:40px;height:40px;border-radius:11px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:20px;box-shadow:var(--shadow)}\nheader h1{font-size:26px;margin:0;letter-spacing:-.4px;flex:1}\n.iconbtn{width:42px;height:42px;border-radius:21px;border:0;background:var(--emSoft);color:var(--em);font-size:22px;font-weight:700;cursor:pointer}\nnav.tabs{position:fixed;left:0;right:0;bottom:0;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(14px);\n  border-top:1px solid var(--stroke);display:flex;justify-content:space-around;padding:6px 4px calc(6px + env(safe-area-inset-bottom));z-index:20}\nnav.tabs button{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:var(--muted);padding:4px 10px;cursor:pointer}\nnav.tabs button .i{font-size:20px;filter:grayscale(1);opacity:.7}\nnav.tabs button.on{color:var(--em);font-weight:600}\nnav.tabs button.on .i{filter:none;opacity:1}\n@media (min-width:900px){\n  nav.tabs{position:sticky;top:0;bottom:auto;border:1px solid var(--stroke);border-radius:16px;margin:0 0 16px;padding:6px;justify-content:flex-start;gap:4px}\n  nav.tabs button{flex-direction:row;font-size:14px;gap:8px;padding:8px 14px;border-radius:12px}\n  nav.tabs button.on{background:var(--emSoft)}\n  .app{padding-bottom:30px}\n  .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}\n}\n.card{background:var(--card);border:1px solid var(--stroke);border-radius:22px;padding:18px;box-shadow:var(--shadow);margin-bottom:16px}\n.card h3{margin:0 0 12px;font-size:17px;display:flex;justify-content:space-between;align-items:baseline}\n.card h3 small{font-weight:500;color:var(--muted);font-size:13px}\n.muted{color:var(--muted)}.small{font-size:13px}.tiny{font-size:12px}\n.hero{background:var(--hero);color:#fff;border-radius:26px;padding:20px;margin-bottom:16px;position:relative;overflow:hidden;cursor:pointer;box-shadow:0 14px 30px rgba(4,120,87,.25)}\n.hero:before{content:\"\";position:absolute;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.08);right:-60px;top:-110px}\n.hero .lbl{opacity:.8;font-weight:500;display:flex;justify-content:space-between}\n.hero .big{font-size:clamp(30px,10vw,40px);white-space:nowrap;font-weight:800;letter-spacing:-1px;margin:6px 0 10px;font-variant-numeric:tabular-nums}\n.hero .figs{display:flex;gap:22px;flex-wrap:wrap}\n.hero .figs div span{display:block;font-size:12px;opacity:.75}\n.hero .figs div b{font-size:16px}\n.bar{height:8px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden;margin:14px 0 6px}\n.bar i{display:block;height:100%;background:#fff;border-radius:4px;transition:width .6s}\n.chips{display:flex;gap:8px;flex-wrap:wrap}\n.chip{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid var(--stroke);background:var(--card);cursor:pointer;font-size:14px;white-space:nowrap}\n.chip.on{background:var(--em);color:#fff;border-color:transparent}\n.hero .chip{background:rgba(255,255,255,.16);border:0;color:#fff;font-size:12px;font-weight:600;padding:5px 10px;cursor:default}\n.scrollx{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.grid2>*,.grid3>*,.filters>*{min-width:0}\n/* iOS Safari gives date inputs an intrinsic width and no placeholder: make them fill their cell and stay visible */\ninput[type=date].f,input[type=datetime-local].f{-webkit-appearance:none;appearance:none;display:block;min-width:0;max-width:100%;min-height:46px;line-height:22px;text-align:left}\ninput[type=date].f::-webkit-date-and-time-value{text-align:left}\n.dlabel{position:relative;display:block}\n.dlabel span{position:absolute;left:12px;top:-8px;font-size:11px;font-weight:600;color:var(--muted);background:var(--card);padding:0 4px;border-radius:4px;z-index:1}\n.filters{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:16px 10px;margin-top:12px}\n@media (max-width:600px){.filters{grid-template-columns:1fr 1fr}.filters select{grid-column:1/-1}}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}\n.tile{background:var(--elev);border:1px solid var(--stroke);border-radius:14px;padding:12px}\n.tile span{display:block;color:var(--muted);font-size:12px;font-weight:500}\n.tile b{font-size:17px;font-variant-numeric:tabular-nums;display:block;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.pos{color:var(--em)}.neg{color:var(--danger)}.warn{color:var(--warn)}\n.ico{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:20px;flex:none}\n.row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--stroke);cursor:pointer}\n.row:last-child{border-bottom:0}\n.row .main{flex:1;min-width:0}\n.row .t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.row .s{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.row .amt{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}\n.dayhdr{display:flex;justify-content:space-between;font-weight:600;font-size:14px;color:var(--muted);margin:18px 6px 6px}\n.seg{display:flex;background:var(--elev);border-radius:12px;padding:3px;border:1px solid var(--stroke)}\n.seg button{flex:1;border:0;background:none;padding:8px;border-radius:9px;cursor:pointer;font-weight:500}\n.seg button.on{background:var(--card);box-shadow:0 1px 4px rgba(0,0,0,.08);font-weight:600}\n.switcher{display:flex;align-items:center;justify-content:space-between;background:var(--card);border:1px solid var(--stroke);border-radius:999px;padding:4px;margin:12px 0}\n.switcher button{width:38px;height:38px;border-radius:19px;border:0;background:none;color:var(--em);font-size:20px;cursor:pointer}\n.switcher button:disabled{opacity:.3}\n.switcher b{font-size:16px}\n.progress{height:8px;border-radius:4px;background:var(--elev);overflow:hidden;margin:6px 0 4px}\n.progress i{display:block;height:100%;border-radius:4px;transition:width .6s}\ninput.f,select.f,textarea.f{width:100%;border:1px solid var(--stroke);background:var(--elev);border-radius:12px;padding:11px 12px;outline:none}\ninput.f:focus,select.f:focus,textarea.f:focus{border-color:var(--em2)}\nlabel.l{display:block;font-size:12.5px;color:var(--muted);font-weight:600;margin:12px 2px 5px}\n.btn{border:0;border-radius:12px;padding:11px 16px;font-weight:600;cursor:pointer;background:var(--elev);border:1px solid var(--stroke)}\n.btn.p{background:var(--em);color:#fff;border-color:transparent}.btn.d{color:var(--danger)}\n.btns{display:flex;gap:10px;margin-top:16px}.btns .btn{flex:1}\n.modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;z-index:50}\n.modal.on{display:flex}\n.sheet{background:var(--bg);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));animation:up .25s ease}\n@media (min-width:700px){.modal{align-items:center}.sheet{border-radius:24px}}\n@keyframes up{from{transform:translateY(40px);opacity:.4}}\n.sheet h2{margin:0 0 6px;font-size:20px;display:flex;justify-content:space-between;align-items:center}\n.close{border:0;background:var(--elev);width:32px;height:32px;border-radius:16px;cursor:pointer}\n.amount{display:flex;align-items:baseline;justify-content:center;gap:8px;margin:10px 0}\n.amount input{font-size:clamp(32px,10vw,42px);font-weight:800;width:220px;max-width:60%;text-align:center;border:0;background:none;outline:none}\n.amount{align-items:center}\n.catgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px}\n.cat{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);cursor:pointer;padding:6px 2px;border-radius:12px;border:1px solid transparent;background:none}\n.cat .ico{width:44px;height:44px}\n.cat.on{color:var(--text);font-weight:650;border-color:var(--em2);background:var(--card)}\n.toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0B1411;color:#fff;padding:11px 18px;border-radius:14px;font-weight:600;opacity:0;transition:.3s;z-index:60;pointer-events:none;max-width:90vw}\n.toast.on{opacity:.95}\n.empty{text-align:center;padding:30px 10px;color:var(--muted)}\n.empty .e{font-size:40px}\n.fab{display:flex;gap:10px;margin-bottom:12px}\n.legend{display:flex;gap:16px;font-size:12px;color:var(--muted);margin-top:8px;flex-wrap:wrap}\n.legend i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}\nsvg text{fill:var(--muted);font-size:11px}\n.pill{display:inline-block;white-space:nowrap;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;background:var(--elev)}\n.raw{font:12.5px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:12px;padding:10px;white-space:pre-wrap;color:var(--muted)}\n.code{font:13px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:10px;padding:9px;word-break:break-all;user-select:all}\n.loading{display:grid;place-items:center;height:60vh;color:var(--muted)}\n.lock{position:fixed;inset:0;z-index:80;background:var(--bg);display:none;place-items:center;padding:24px}\n.lock.on{display:grid}\n.lock .box{width:100%;max-width:340px;text-align:center}\n.lock .logo{width:64px;height:64px;border-radius:18px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:32px;margin:0 auto 14px;box-shadow:var(--shadow)}\n.lock input{text-align:center;font-size:28px;letter-spacing:10px;margin:18px 0 12px}\n.lock .msg{min-height:20px;color:var(--danger);font-size:14px;margin-bottom:10px}\n</style>\n</head>\n<body>\n<div class=\"app\">\n  <header>\n    <div class=\"logo\">👛</div>\n    <h1 id=\"title\">Overview</h1>\n    <button class=\"iconbtn\" id=\"addBtn\" title=\"Add\">+</button>\n  </header>\n  <nav class=\"tabs\" id=\"tabs\"></nav>\n  <main id=\"view\"><div class=\"loading\">Loading your expenses…</div></main>\n</div>\n<div class=\"modal\" id=\"modal\"><div class=\"sheet\" id=\"sheet\"></div></div>\n<div class=\"toast\" id=\"toast\"></div>\n<div class=\"lock\" id=\"lock\"></div>\n\n<script>window.__PP_K = '__PP_KEY__'; window.__PP_U = '__PP_URL__';\n(function (b) { var s = document.createElement('script');\n  b = atob(b.replace(/-/g, '+').replace(/_/g, '/'));\n  s.text = new TextDecoder().decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); }));\n  document.body.appendChild(s); })('CmNvbnN0IEtFWSA9IHdpbmRvdy5fX1BQX0s7CmNvbnN0IEFQSV9VUkwgPSB3aW5kb3cuX19QUF9VOyAgIC8vIHRoaXMgd2ViIGFwcCdzIC9leGVjIGFkZHJlc3Mg4oCTIGNhbGxzIGdvIHN0cmFpZ2h0IHRvIGl0ICh3b3JrcyB3aXRoIGFueSBHb29nbGUgc2lnbi1pbiBzdGF0ZSkKY29uc3QgUyA9IHsgdGFiOiAnb3ZlcnZpZXcnLCBkYXRhOiBudWxsLCBtb250aDogZmlyc3RPZk1vbnRoKG5ldyBEYXRlKCkpLAogIHR4OiB7IHE6ICcnLCBjYXQ6ICcnLCBiYW5rOiAnJywgZnJvbTogJycsIHRvOiAnJyB9LAogIGluczogeyBzY29wZTogJ21vbnRoJywgYW5jaG9yOiBuZXcgRGF0ZSgpLCBmcm9tOiAnJywgdG86ICcnLCBjYXQ6ICcnLCBiYW5rOiAnJywgYnJlYWtkb3duOiAnY2F0ZWdvcnknIH0sCiAgYnVkOiB7IHdpbmRvdzogJ2N1cnJlbnQnLCBwZXJpb2Q6ICcnLCBzdGF0dXM6ICcnIH0gfTsKY29uc3QgVEFCUyA9IFtbJ292ZXJ2aWV3Jywn8J-TiicsJ092ZXJ2aWV3J10sWyd0cmFuc2FjdGlvbnMnLCfwn6e-JywnVHJhbnNhY3Rpb25zJ10sWydpbnNpZ2h0cycsJ_Cfk4gnLCdJbnNpZ2h0cyddLFsnYnVkZ2V0cycsJ_Cfjq8nLCdCdWRnZXRzJ10sWydzZXR0aW5ncycsJ-Kame-4jycsJ1NldHRpbmdzJ11dOwoKLy8gLS0tLS0tLS0tLSBzZXJ2ZXIgLS0tLS0tLS0tLQpsZXQgUElOID0gbnVsbCwgUElOX09OID0gZmFsc2U7ICAgLy8gUElOIGlzIGtlcHQgaW4gbWVtb3J5IG9ubHksIGZvciB0aGUgY2FsbHMgb2YgdGhpcyBwYWdlCmZ1bmN0aW9uIGNhbGwoZm4sIC4uLmFyZ3MpIHsgcmV0dXJuIGNhbGxBcyhQSU4sIGZuLCAuLi5hcmdzKTsgfQphc3luYyBmdW5jdGlvbiBjYWxsQXMocGluLCBmbiwgLi4uYXJncykgewogIGlmICghL15odHRwcz86Ly50ZXN0KEFQSV9VUkwpKSB7ICAgLy8gbG9jYWwgcHJldmlldyAvIGZhbGxiYWNrCiAgICByZXR1cm4gbmV3IFByb21pc2UoKHJlcywgcmVqKSA9PiBnb29nbGUuc2NyaXB0LnJ1bi53aXRoU3VjY2Vzc0hhbmRsZXIocmVzKS53aXRoRmFpbHVyZUhhbmRsZXIoZSA9PiByZWooZSkpW2ZuXShLRVksIC4uLmFyZ3MpKTsKICB9CiAgY29uc3QgY3RsID0gbmV3IEFib3J0Q29udHJvbGxlcigpOwogIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiBjdGwuYWJvcnQoKSwgMzAwMDApOwogIGxldCBqOwogIHRyeSB7CiAgICAvLyB0ZXh0L3BsYWluIGtlZXBzIHRoaXMgYSAic2ltcGxlIiByZXF1ZXN0IChubyBDT1JTIHByZWZsaWdodCk7IEFwcHMgU2NyaXB0IHJlcGxpZXMgdmlhIGEgcmVkaXJlY3QuCiAgICBjb25zdCByID0gYXdhaXQgZmV0Y2goQVBJX1VSTCwgeyBtZXRob2Q6ICdQT1NUJywgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBrOiBLRVksIGZuLCBhcmdzLCBwaW4gfSksIHJlZGlyZWN0OiAnZm9sbG93Jywgc2lnbmFsOiBjdGwuc2lnbmFsIH0pOwogICAgaiA9IGF3YWl0IHIuanNvbigpOwogIH0gY2F0Y2ggKGUpIHsKICAgIHRocm93IG5ldyBFcnJvcihlLm5hbWUgPT09ICdBYm9ydEVycm9yJyA_ICdUaGUgc2VydmVyIHRvb2sgdG9vIGxvbmcgdG8gYW5zd2VyLiBDaGVjayB5b3VyIGNvbm5lY3Rpb24gYW5kIHRyeSBhZ2Fpbi4nIDogKGUubWVzc2FnZSB8fCBTdHJpbmcoZSkpKTsKICB9IGZpbmFsbHkgewogICAgY2xlYXJUaW1lb3V0KHRpbWVyKTsKICB9CiAgaWYgKCFqLm9rKSB7CiAgICBjb25zdCBtID0gU3RyaW5nKGouZXJyb3IgfHwgJ1NlcnZlciBlcnJvcicpLCBwaW5FcnIgPSAvXlBJTl9bQS1aXSs6IC8uZXhlYyhtKTsKICAgIGNvbnN0IGVyciA9IG5ldyBFcnJvcihwaW5FcnIgPyBtLnNsaWNlKHBpbkVyclswXS5sZW5ndGgpIDogbSk7CiAgICBpZiAocGluRXJyKSBlcnIucGluID0gcGluRXJyWzBdLnNsaWNlKDQsIC0yKS50b0xvd2VyQ2FzZSgpOyAgIC8vIHJlcXVpcmVkIHwgd3JvbmcgfCBsb2NrZWQKICAgIHRocm93IGVycjsKICB9CiAgcmV0dXJuIGoucmVzdWx0Owp9CndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIGUgPT4geyBjb25zdCB2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKTsgaWYgKHYgJiYgIVMuZGF0YSkgdi5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz0iY2FyZCBlbXB0eSI-PGRpdiBjbGFzcz0iZSI-4pqg77iPPC9kaXY-JHtlc2MoZS5tZXNzYWdlKX08L2Rpdj5gOyB9KTsKZnVuY3Rpb24gbG9hZEVycm9yKGUpIHsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldycpLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPSJjYXJkIGVtcHR5Ij48ZGl2IGNsYXNzPSJlIj7imqDvuI88L2Rpdj48Yj5Db3VsZG4ndCBsb2FkIHlvdXIgZGF0YTwvYj48cCBjbGFzcz0ic21hbGwiPiR7ZXNjKGUubWVzc2FnZSB8fCBlKX08L3A-PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9InN0YXJ0KCkiPlRyeSBhZ2FpbjwvYnV0dG9uPjwvZGl2PmA7Cn0KYXN5bmMgZnVuY3Rpb24gbG9hZChzaWxlbnQpIHsKICBpZiAoaXNMb2NrZWQoKSkgcmV0dXJuOwogIHRyeSB7IFMuZGF0YSA9IGF3YWl0IGNhbGwoJ2FwaV9nZXREYXRhJyk7IHJlbmRlcigpOyB9CiAgY2F0Y2ggKGUpIHsgaWYgKGUucGluKSB7IFBJTl9PTiA9IHRydWU7IHJldHVybiBzaG93TG9jayhlLm1lc3NhZ2UpOyB9IGlmICghc2lsZW50KSBsb2FkRXJyb3IoZSk7IH0KfQoKLy8gLS0tLS0tLS0tLSBQSU4gbG9jayAtLS0tLS0tLS0tCmNvbnN0IExPQ0tfQUZURVJfTVMgPSA1ICogNjAgKiAxMDAwOyAgIC8vIGFzayBhZ2FpbiBhZnRlciA1IG1pbnV0ZXMgaW4gdGhlIGJhY2tncm91bmQKbGV0IGhpZGRlbkF0ID0gMDsKZnVuY3Rpb24gaXNMb2NrZWQoKSB7IHJldHVybiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9jaycpLmNsYXNzTGlzdC5jb250YWlucygnb24nKTsgfQphc3luYyBmdW5jdGlvbiBzdGFydCgpIHsKICB0cnkgeyBQSU5fT04gPSAhIShhd2FpdCBjYWxsKCdhcGlfcGluU3RhdHVzJykpLmVuYWJsZWQ7IH0KICBjYXRjaCAoZSkgeyByZXR1cm4gbG9hZEVycm9yKGUpOyB9CiAgaWYgKFBJTl9PTiAmJiBQSU4gPT09IG51bGwpIHNob3dMb2NrKCk7IGVsc2UgbG9hZCgpOwp9CmZ1bmN0aW9uIHNob3dMb2NrKG1zZykgewogIFBJTiA9IG51bGw7IFMuZGF0YSA9IG51bGw7IGNsb3NlTW9kYWwoKTsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldycpLmlubmVySFRNTCA9ICc8ZGl2IGNsYXNzPSJsb2FkaW5nIj5Mb2NrZWQ8L2Rpdj4nOwogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJzJykuaW5uZXJIVE1MID0gJyc7CiAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9jaycpOwogIGVsLmlubmVySFRNTCA9IGA8Zm9ybSBjbGFzcz0iYm94IiBvbnN1Ym1pdD0idW5sb2NrKGV2ZW50KSI-PGRpdiBjbGFzcz0ibG9nbyI-8J-RmzwvZGl2PjxoMiBzdHlsZT0ibWFyZ2luOjAiPlBvY2tldCBQdWxzZTwvaDI-CiAgICA8ZGl2IGNsYXNzPSJtdXRlZCBzbWFsbCI-RW50ZXIgeW91ciBQSU48L2Rpdj4KICAgIDxpbnB1dCBjbGFzcz0iZiIgaWQ9InBpbkluIiB0eXBlPSJwYXNzd29yZCIgaW5wdXRtb2RlPSJudW1lcmljIiBhdXRvY29tcGxldGU9Im9mZiIgbWF4bGVuZ3RoPSI4IiBwYXR0ZXJuPSJbMC05XSoiIGFyaWEtbGFiZWw9IlBJTiI-CiAgICA8ZGl2IGNsYXNzPSJtc2ciIGlkPSJwaW5Nc2ciPiR7ZXNjKG1zZyB8fCAnJyl9PC9kaXY-CiAgICA8YnV0dG9uIGNsYXNzPSJidG4gcCIgc3R5bGU9IndpZHRoOjEwMCUiIGlkPSJwaW5CdG4iPlVubG9jazwvYnV0dG9uPgogICAgPGRpdiBjbGFzcz0idGlueSBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTZweCI-Rm9yZ290IGl0PyBJbiBBcHBzIFNjcmlwdCBydW4gPGI-cmVzZXRQaW48L2I-LCB0aGVuIHNldCBhIG5ldyBvbmUgaW4gU2V0dGluZ3MuPC9kaXY-PC9mb3JtPmA7CiAgZWwuY2xhc3NMaXN0LmFkZCgnb24nKTsKICBzZXRUaW1lb3V0KCgpID0-IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaW5JbicpLmZvY3VzKCksIDUwKTsKfQphc3luYyBmdW5jdGlvbiB1bmxvY2soZXYpIHsKICBldi5wcmV2ZW50RGVmYXVsdCgpOwogIGNvbnN0IGlucCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaW5JbicpLCBidG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluQnRuJyksIHBpbiA9IGlucC52YWx1ZS50cmltKCk7CiAgaWYgKCFwaW4pIHJldHVybjsKICBidG4uZGlzYWJsZWQgPSB0cnVlOyBidG4udGV4dENvbnRlbnQgPSAnQ2hlY2tpbmfigKYnOwogIHRyeSB7CiAgICBhd2FpdCBjYWxsQXMocGluLCAnYXBpX3VubG9jaycpOwogICAgUElOID0gcGluOwogICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvY2snKS5jbGFzc0xpc3QucmVtb3ZlKCdvbicpOwogICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKS5pbm5lckhUTUwgPSAnPGRpdiBjbGFzcz0ibG9hZGluZyI-TG9hZGluZyB5b3VyIGV4cGVuc2Vz4oCmPC9kaXY-JzsKICAgIGxvYWQoKTsKICB9IGNhdGNoIChlKSB7CiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluTXNnJykudGV4dENvbnRlbnQgPSBlLm1lc3NhZ2UgfHwgU3RyaW5nKGUpOwogICAgaW5wLnZhbHVlID0gJyc7IGlucC5mb2N1cygpOwogICAgYnRuLmRpc2FibGVkID0gZmFsc2U7IGJ0bi50ZXh0Q29udGVudCA9ICdVbmxvY2snOwogIH0KfQpkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd2aXNpYmlsaXR5Y2hhbmdlJywgKCkgPT4gewogIGlmIChkb2N1bWVudC5oaWRkZW4pIHsgaGlkZGVuQXQgPSBEYXRlLm5vdygpOyByZXR1cm47IH0KICBpZiAoUElOX09OICYmIFBJTiAhPT0gbnVsbCAmJiBoaWRkZW5BdCAmJiBEYXRlLm5vdygpIC0gaGlkZGVuQXQgPiBMT0NLX0FGVEVSX01TKSBzaG93TG9jaygpOwp9KTsKZnVuY3Rpb24gbG9ja05vdygpIHsgaWYgKFBJTl9PTikgc2hvd0xvY2soKTsgfQoKZnVuY3Rpb24gcGluRm9ybShtb2RlKSB7ICAgLy8gbW9kZTogc2V0IHwgY2hhbmdlIHwgb2ZmCiAgY29uc3QgY3VyID0gbW9kZSAhPT0gJ3NldCcsIG5ldSA9IG1vZGUgIT09ICdvZmYnOwogIG9wZW5Nb2RhbChgPGgyPiR7bW9kZSA9PT0gJ3NldCcgPyAnU2V0IGEgUElOJyA6IG1vZGUgPT09ICdjaGFuZ2UnID8gJ0NoYW5nZSBQSU4nIDogJ1R1cm4gb2ZmIFBJTid9IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-CiAgICA8Zm9ybSBvbnN1Ym1pdD0ic2F2ZVBpbihldmVudCwnJHttb2RlfScpIj4KICAgICR7Y3VyID8gJzxsYWJlbCBjbGFzcz0ibCI-Q3VycmVudCBQSU48L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgaWQ9InBpbkN1ciIgdHlwZT0icGFzc3dvcmQiIGlucHV0bW9kZT0ibnVtZXJpYyIgYXV0b2NvbXBsZXRlPSJvZmYiIG1heGxlbmd0aD0iOCI-JyA6ICcnfQogICAgJHtuZXUgPyBgPGxhYmVsIGNsYXNzPSJsIj5OZXcgUElOICg04oCTOCBkaWdpdHMpPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIGlkPSJwaW5OZXciIHR5cGU9InBhc3N3b3JkIiBpbnB1dG1vZGU9Im51bWVyaWMiIGF1dG9jb21wbGV0ZT0ib2ZmIiBtYXhsZW5ndGg9IjgiPgogICAgICA8bGFiZWwgY2xhc3M9ImwiPlJlcGVhdCBuZXcgUElOPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIGlkPSJwaW5OZXcyIiB0eXBlPSJwYXNzd29yZCIgaW5wdXRtb2RlPSJudW1lcmljIiBhdXRvY29tcGxldGU9Im9mZiIgbWF4bGVuZ3RoPSI4Ij5gIDogJyd9CiAgICA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-JHtuZXUgPyAnVGhlIHdlYiBhcHAgYXNrcyBmb3IgaXQgd2hlbiBvcGVuZWQgYW5kIGFmdGVyIDUgbWludXRlcyBhd2F5LiBZb3VyIGlQaG9uZSBTaG9ydGN1dHMgYW5kIHRoZSBBbmRyb2lkIGFwcCBrZWVwIHJlY29yZGluZyB3aXRob3V0IGl0LicgOiAnQW55b25lIHdpdGggeW91ciBsaW5rIHdpbGwgc2VlIHlvdXIgZGF0YSB3aXRob3V0IGEgUElOLid9PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJidG5zIj48YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj5DYW5jZWw8L2J1dHRvbj48YnV0dG9uIGNsYXNzPSJidG4gJHttb2RlID09PSAnb2ZmJyA_ICdkJyA6ICdwJ30iPiR7bW9kZSA9PT0gJ29mZicgPyAnVHVybiBvZmYnIDogJ1NhdmUgUElOJ308L2J1dHRvbj48L2Rpdj48L2Zvcm0-YCk7CiAgc2V0VGltZW91dCgoKSA9PiAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoY3VyID8gJ3BpbkN1cicgOiAncGluTmV3JykpLmZvY3VzKCksIDUwKTsKfQphc3luYyBmdW5jdGlvbiBzYXZlUGluKGV2LCBtb2RlKSB7CiAgZXYucHJldmVudERlZmF1bHQoKTsKICBjb25zdCB2ID0gaWQgPT4gKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKSB8fCB7fSkudmFsdWUgfHwgJyc7CiAgY29uc3QgY3VyID0gdigncGluQ3VyJykudHJpbSgpLCBuMSA9IHYoJ3Bpbk5ldycpLnRyaW0oKSwgbjIgPSB2KCdwaW5OZXcyJykudHJpbSgpOwogIGlmIChtb2RlICE9PSAnb2ZmJykgewogICAgaWYgKCEvXlxkezQsOH0kLy50ZXN0KG4xKSkgcmV0dXJuIHRvYXN0KCdUaGUgUElOIG11c3QgYmUgNCB0byA4IGRpZ2l0cycpOwogICAgaWYgKG4xICE9PSBuMikgcmV0dXJuIHRvYXN0KCdUaGUgdHdvIFBJTnMgZG9u4oCZdCBtYXRjaCcpOwogIH0KICB0cnkgewogICAgY29uc3QgciA9IGF3YWl0IGNhbGxBcyhtb2RlID09PSAnc2V0JyA_IG51bGwgOiBjdXIsICdhcGlfc2V0UGluJywgbW9kZSA9PT0gJ29mZicgPyAnJyA6IG4xKTsKICAgIFBJTl9PTiA9ICEhci5lbmFibGVkOyBQSU4gPSBQSU5fT04gPyBuMSA6IG51bGw7CiAgICBjbG9zZU1vZGFsKCk7IHJlbmRlcigpOwogICAgdG9hc3QobW9kZSA9PT0gJ29mZicgPyAnUElOIHR1cm5lZCBvZmYnIDogJ1BJTiBzYXZlZCcpOwogIH0gY2F0Y2ggKGUpIHsKICAgIGlmIChlLnBpbiA9PT0gJ2xvY2tlZCcpIHJldHVybiBzaG93TG9jayhlLm1lc3NhZ2UpOwogICAgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZSB0aGUgUElOJyk7CiAgfQp9CgovLyAtLS0tLS0tLS0tIGhlbHBlcnMgLS0tLS0tLS0tLQpmdW5jdGlvbiBlc2MocykgeyByZXR1cm4gU3RyaW5nKHMgPz8gJycpLnJlcGxhY2UoL1smPD4iJ10vZywgYyA9PiAoeycmJzonJmFtcDsnLCc8JzonJmx0OycsJz4nOicmZ3Q7JywnIic6JyZxdW90OycsIiciOicmIzM5Oyd9W2NdKSk7IH0KZnVuY3Rpb24gZGVjKGN1cikgeyByZXR1cm4gWydCSEQnLCdLV0QnLCdPTVInXS5pbmNsdWRlcyhjdXIpID8gMyA6IGN1ciA9PT0gJ0pQWScgPyAwIDogMjsgfQpmdW5jdGlvbiBtb25leSh2LCBjdXIpIHsgY3VyID0gY3VyIHx8IFMuZGF0YS5jdXJyZW5jeTsgcmV0dXJuIGN1ciArICcgJyArIE51bWJlcih2IHx8IDApLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycsIHsgbWluaW11bUZyYWN0aW9uRGlnaXRzOiBkZWMoY3VyKSwgbWF4aW11bUZyYWN0aW9uRGlnaXRzOiBkZWMoY3VyKSB9KTsgfQpmdW5jdGlvbiBzaG9ydCh2LCBjdXIpIHsgY3VyID0gY3VyIHx8IFMuZGF0YS5jdXJyZW5jeTsgcmV0dXJuIGN1ciArICcgJyArIE51bWJlcih2IHx8IDApLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycsIHsgbWF4aW11bUZyYWN0aW9uRGlnaXRzOiAwIH0pOyB9CmZ1bmN0aW9uIGZpcnN0T2ZNb250aChkKSB7IHJldHVybiBuZXcgRGF0ZShkLmdldEZ1bGxZZWFyKCksIGQuZ2V0TW9udGgoKSwgMSk7IH0KZnVuY3Rpb24gYWRkTW9udGhzKGQsIG4pIHsgcmV0dXJuIG5ldyBEYXRlKGQuZ2V0RnVsbFllYXIoKSwgZC5nZXRNb250aCgpICsgbiwgMSk7IH0KZnVuY3Rpb24gc2FtZURheShhLCBiKSB7IHJldHVybiBhLnRvRGF0ZVN0cmluZygpID09PSBiLnRvRGF0ZVN0cmluZygpOyB9CmZ1bmN0aW9uIGZtdERhdGUoZCwgbykgeyByZXR1cm4gZC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgbyB8fCB7IHdlZWtkYXk6ICdzaG9ydCcsIGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KTsgfQpmdW5jdGlvbiBmbXRUaW1lKGQpIHsgcmV0dXJuIGQudG9Mb2NhbGVUaW1lU3RyaW5nKCdlbi1HQicsIHsgaG91cjogJ251bWVyaWMnLCBtaW51dGU6ICcyLWRpZ2l0JyB9KTsgfQpmdW5jdGlvbiB0b2FzdChtKSB7IGNvbnN0IHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QnKTsgdC50ZXh0Q29udGVudCA9IG07IHQuY2xhc3NMaXN0LmFkZCgnb24nKTsgY2xlYXJUaW1lb3V0KHQuX2gpOyB0Ll9oID0gc2V0VGltZW91dCgoKSA9PiB0LmNsYXNzTGlzdC5yZW1vdmUoJ29uJyksIDI2MDApOyB9CmZ1bmN0aW9uIGFsbENhdHMoKSB7CiAgY29uc3QgYiA9IFMuZGF0YS5idWlsdGlucy5tYXAoYyA9PiAoeyBuYW1lOiBjLm5hbWUsIHNob3J0OiBjLnNob3J0LCBpY29uOiBjLmljb24sIGNvbG9yOiBjLmNvbG9yIH0pKTsKICByZXR1cm4gYi5jb25jYXQoKFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5tYXAoYyA9PiAoeyBuYW1lOiBjLm5hbWUsIHNob3J0OiBjLm5hbWUsIGljb246IGMuaWNvbiB8fCAn8J-Pt--4jycsIGNvbG9yOiBjLmNvbG9yIHx8ICcjMTBCOTgxJywgY3VzdG9tOiB0cnVlIH0pKSk7Cn0KZnVuY3Rpb24gY2F0KG5hbWUpIHsgcmV0dXJuIGFsbENhdHMoKS5maW5kKGMgPT4gYy5uYW1lID09PSBuYW1lKSB8fCB7IG5hbWU6IG5hbWUgfHwgJ090aGVyJywgc2hvcnQ6IG5hbWUgfHwgJ090aGVyJywgaWNvbjogJ_Cfj7fvuI8nLCBjb2xvcjogJyM3ODcxNkMnIH07IH0KZnVuY3Rpb24gdHhzKCkgeyByZXR1cm4gKFMuZGF0YS50cmFuc2FjdGlvbnMgfHwgW10pLm1hcCh0ID0-IE9iamVjdC5hc3NpZ24oe30sIHQsIHsgZDogbmV3IERhdGUodC5kYXRlKSwgYW1vdW50OiBOdW1iZXIodC5hbW91bnQpIH0pKTsgfQpmdW5jdGlvbiBtYWluQ3VyKGxpc3QpIHsgcmV0dXJuIGxpc3QuZmlsdGVyKHQgPT4gdC5jdXJyZW5jeSA9PT0gUy5kYXRhLmN1cnJlbmN5KTsgfQpmdW5jdGlvbiBzdW0obGlzdCkgeyByZXR1cm4gbGlzdC5yZWR1Y2UoKGEsIHQpID0-IGEgKyB0LmFtb3VudCwgMCk7IH0KZnVuY3Rpb24gaW5SYW5nZSh0LCBzLCBlKSB7IHJldHVybiB0LmQgPj0gcyAmJiB0LmQgPCBlOyB9CmZ1bmN0aW9uIGljb0hUTUwoYywgc2l6ZSkgeyByZXR1cm4gYDxkaXYgY2xhc3M9ImljbyIgc3R5bGU9ImJhY2tncm91bmQ6JHtjLmNvbG9yfTIyOyR7c2l6ZSA_IGB3aWR0aDoke3NpemV9cHg7aGVpZ2h0OiR7c2l6ZX1weGAgOiAnJ30iPiR7Yy5pY29ufTwvZGl2PmA7IH0KZnVuY3Rpb24gaGFzTWVyY2hhbnQodCkgeyByZXR1cm4gdC5tZXJjaGFudCAmJiAhWyd1bmtub3duJywnYXBwbGUgcGF5JywnY2FzaCddLmluY2x1ZGVzKFN0cmluZyh0Lm1lcmNoYW50KS50b0xvd2VyQ2FzZSgpKTsgfQoKLy8gLS0tLS0tLS0tLSBsYXlvdXQgLS0tLS0tLS0tLQpmdW5jdGlvbiByZW5kZXJUYWJzKCkgewogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJzJykuaW5uZXJIVE1MID0gVEFCUy5tYXAoKFtpZCwgaSwgbF0pID0-CiAgICBgPGJ1dHRvbiBjbGFzcz0iJHtTLnRhYiA9PT0gaWQgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJnbygnJHtpZH0nKSI-PHNwYW4gY2xhc3M9ImkiPiR7aX08L3NwYW4-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpOwp9CmZ1bmN0aW9uIGdvKHRhYikgeyBTLnRhYiA9IHRhYjsgcmVuZGVyKCk7IHdpbmRvdy5zY3JvbGxUbyh7IHRvcDogMCB9KTsgfQpmdW5jdGlvbiByZW5kZXIoKSB7CiAgaWYgKCFTLmRhdGEpIHJldHVybjsKICByZW5kZXJUYWJzKCk7CiAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlJykudGV4dENvbnRlbnQgPSBUQUJTLmZpbmQodCA9PiB0WzBdID09PSBTLnRhYilbMl07CiAgY29uc3QgdiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWV3Jyk7CiAgdi5pbm5lckhUTUwgPSAoeyBvdmVydmlldzogdmlld092ZXJ2aWV3LCB0cmFuc2FjdGlvbnM6IHZpZXdUcmFuc2FjdGlvbnMsIGluc2lnaHRzOiB2aWV3SW5zaWdodHMsIGJ1ZGdldHM6IHZpZXdCdWRnZXRzLCBzZXR0aW5nczogdmlld1NldHRpbmdzIH0pW1MudGFiXSgpOwp9CgovLyAtLS0tLS0tLS0tIGNoYXJ0cyAoaW5saW5lIFNWRykgLS0tLS0tLS0tLQpmdW5jdGlvbiBkb251dChzbGljZXMsIHRvdGFsLCBsYWJlbCkgewogIGNvbnN0IFIgPSA3MCwgciA9IDQ2LCBDID0gOTA7IGxldCBhID0gLU1hdGguUEkgLyAyLCBvdXQgPSAnJzsKICBpZiAoIXRvdGFsKSByZXR1cm4gJyc7CiAgc2xpY2VzLmZvckVhY2gocyA9PiB7CiAgICBjb25zdCBmID0gcy52YWx1ZSAvIHRvdGFsLCBhMiA9IGEgKyBmICogTWF0aC5QSSAqIDIgLSAwLjAyOwogICAgY29uc3QgbGFyZ2UgPSBmID4gMC41ID8gMSA6IDA7CiAgICBjb25zdCBwID0gKGFuZywgcmFkKSA9PiBbQyArIHJhZCAqIE1hdGguY29zKGFuZyksIEMgKyByYWQgKiBNYXRoLnNpbihhbmcpXTsKICAgIGNvbnN0IFt4MSwgeTFdID0gcChhLCBSKSwgW3gyLCB5Ml0gPSBwKGEyLCBSKSwgW3gzLCB5M10gPSBwKGEyLCByKSwgW3g0LCB5NF0gPSBwKGEsIHIpOwogICAgb3V0ICs9IGA8cGF0aCBkPSJNJHt4MX0sJHt5MX0gQSR7Un0sJHtSfSAwICR7bGFyZ2V9IDEgJHt4Mn0sJHt5Mn0gTCR7eDN9LCR7eTN9IEEke3J9LCR7cn0gMCAke2xhcmdlfSAwICR7eDR9LCR7eTR9IFoiIGZpbGw9IiR7cy5jb2xvcn0iLz5gOwogICAgYSArPSBmICogTWF0aC5QSSAqIDI7CiAgfSk7CiAgcmV0dXJuIGA8c3ZnIHZpZXdCb3g9IjAgMCAxODAgMTgwIiBzdHlsZT0id2lkdGg6MTgwcHg7aGVpZ2h0OjE4MHB4O2Rpc3BsYXk6YmxvY2s7bWFyZ2luOjAgYXV0byI-JHtvdXR9CiAgICA8dGV4dCB4PSI5MCIgeT0iODQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIHN0eWxlPSJmb250LXNpemU6MTFweCI-JHtlc2MobGFiZWwpfTwvdGV4dD4KICAgIDx0ZXh0IHg9IjkwIiB5PSIxMDQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIHN0eWxlPSJmb250LXNpemU6MTVweDtmb250LXdlaWdodDo3MDA7ZmlsbDp2YXIoLS10ZXh0KSI-JHtlc2Moc2hvcnQodG90YWwpKX08L3RleHQ-PC9zdmc-YDsKfQpmdW5jdGlvbiBiYXJzKGl0ZW1zLCBvcHRzKSB7CiAgLy8gaXRlbXM6IFt7bGFiZWwsIHZhbHVlLCB2YWx1ZTI_LCBoaWdobGlnaHQ_fV0KICBjb25zdCBXID0gNjAwLCBIID0gMTkwLCBQID0gMzQsIG4gPSBpdGVtcy5sZW5ndGggfHwgMSwgbWF4ID0gTWF0aC5tYXgoMSwgLi4uaXRlbXMubWFwKGkgPT4gTWF0aC5tYXgoaS52YWx1ZSwgaS52YWx1ZTIgfHwgMCkpKTsKICBjb25zdCBidyA9IChXIC0gUCAtIDgpIC8gbiwgaW5uZXIgPSBvcHRzICYmIG9wdHMucGFpciA_IGJ3ICogMC4zNiA6IGJ3ICogMC42OwogIGxldCBnID0gJyc7CiAgZm9yIChsZXQgayA9IDA7IGsgPD0gMzsgaysrKSB7IGNvbnN0IHkgPSAxMCArIChIIC0gNDApICogKDEgLSBrIC8gMyk7IGcgKz0gYDxsaW5lIHgxPSIke1B9IiB4Mj0iJHtXfSIgeTE9IiR7eX0iIHkyPSIke3l9IiBzdHJva2U9InZhcigtLXN0cm9rZSkiLz48dGV4dCB4PSIke1AgLSA2fSIgeT0iJHt5ICsgNH0iIHRleHQtYW5jaG9yPSJlbmQiPiR7TWF0aC5yb3VuZChtYXggKiBrIC8gMyl9PC90ZXh0PmA7IH0KICBpdGVtcy5mb3JFYWNoKChpdCwgaSkgPT4gewogICAgY29uc3QgeCA9IFAgKyA0ICsgaSAqIGJ3ICsgKGJ3IC0gKG9wdHMgJiYgb3B0cy5wYWlyID8gaW5uZXIgKiAyICsgNCA6IGlubmVyKSkgLyAyOwogICAgY29uc3QgaDEgPSAoSCAtIDQwKSAqIGl0LnZhbHVlIC8gbWF4LCB5MSA9IDEwICsgKEggLSA0MCkgLSBoMTsKICAgIGlmIChvcHRzICYmIG9wdHMucGFpcikgewogICAgICBjb25zdCBoMiA9IChIIC0gNDApICogKGl0LnZhbHVlMiB8fCAwKSAvIG1heDsKICAgICAgZyArPSBgPHJlY3QgeD0iJHt4fSIgeT0iJHt5MX0iIHdpZHRoPSIke2lubmVyfSIgaGVpZ2h0PSIke2gxfSIgcng9IjQiIGZpbGw9InZhcigtLW11dGVkKSIgb3BhY2l0eT0iLjI4Ii8-YDsKICAgICAgZyArPSBgPHJlY3QgeD0iJHt4ICsgaW5uZXIgKyA0fSIgeT0iJHsxMCArIChIIC0gNDApIC0gaDJ9IiB3aWR0aD0iJHtpbm5lcn0iIGhlaWdodD0iJHtoMn0iIHJ4PSI0IiBmaWxsPSIke2l0LmNvbG9yIHx8ICd2YXIoLS1lbTIpJ30iLz5gOwogICAgfSBlbHNlIHsKICAgICAgZyArPSBgPHJlY3QgeD0iJHt4fSIgeT0iJHt5MX0iIHdpZHRoPSIke2lubmVyfSIgaGVpZ2h0PSIke01hdGgubWF4KGgxLCBpdC52YWx1ZSA_IDIgOiAwKX0iIHJ4PSI1IiBmaWxsPSJ2YXIoLS1lbTIpIiBvcGFjaXR5PSIke2l0LmhpZ2hsaWdodCA9PT0gZmFsc2UgPyAuMzUgOiAxfSI-PHRpdGxlPiR7ZXNjKGl0LmxhYmVsKX06ICR7ZXNjKG1vbmV5KGl0LnZhbHVlKSl9PC90aXRsZT48L3JlY3Q-YDsKICAgICAgaWYgKGl0LmRvdCkgeyBjb25zdCB5ZCA9IDEwICsgKEggLSA0MCkgKiAoMSAtIGl0LmRvdCAvIG1heCk7IGcgKz0gYDxjaXJjbGUgY3g9IiR7eCArIGlubmVyIC8gMn0iIGN5PSIke3lkfSIgcj0iNC41IiBmaWxsPSJ2YXIoLS1ibHVlKSIvPmA7IH0KICAgIH0KICAgIGlmICghb3B0cyB8fCAhb3B0cy5sYWJlbEV2ZXJ5IHx8IGkgJSBvcHRzLmxhYmVsRXZlcnkgPT09IDApIGcgKz0gYDx0ZXh0IHg9IiR7UCArIDQgKyBpICogYncgKyBidyAvIDJ9IiB5PSIke0ggLSAxMn0iIHRleHQtYW5jaG9yPSJtaWRkbGUiPiR7ZXNjKGl0LmxhYmVsKX08L3RleHQ-YDsKICB9KTsKICBpZiAob3B0cyAmJiBvcHRzLmF2ZykgeyBjb25zdCB5ID0gMTAgKyAoSCAtIDQwKSAqICgxIC0gb3B0cy5hdmcgLyBtYXgpOyBnICs9IGA8bGluZSB4MT0iJHtQfSIgeDI9IiR7V30iIHkxPSIke3l9IiB5Mj0iJHt5fSIgc3Ryb2tlPSJ2YXIoLS1tdXRlZCkiIHN0cm9rZS1kYXNoYXJyYXk9IjQgNCIvPmA7IH0KICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwICR7V30gJHtIfSIgc3R5bGU9IndpZHRoOjEwMCU7aGVpZ2h0OmF1dG8iPiR7Z308L3N2Zz5gOwp9CmZ1bmN0aW9uIHBhY2VDaGFydCh0aGlzUnVuLCBsYXN0UnVuKSB7CiAgY29uc3QgVyA9IDYwMCwgSCA9IDIwMCwgUCA9IDQwLCBtYXggPSBNYXRoLm1heCgxLCAuLi50aGlzUnVuLCAuLi5sYXN0UnVuKTsKICBjb25zdCBYID0gZCA9PiBQICsgKFcgLSBQIC0gMTApICogKGQgLSAxKSAvIDMwLCBZID0gdiA9PiAxMiArIChIIC0gNDQpICogKDEgLSB2IC8gbWF4KTsKICBjb25zdCBwYXRoID0gcnVuID0-IHJ1bi5tYXAoKHYsIGkpID0-IGAke2kgPyAnTCcgOiAnTSd9JHtYKGkgKyAxKX0sJHtZKHYpfWApLmpvaW4oJycpOwogIGxldCBnID0gJyc7CiAgZm9yIChsZXQgayA9IDA7IGsgPD0gMzsgaysrKSB7IGNvbnN0IHkgPSBZKG1heCAqIGsgLyAzKTsgZyArPSBgPGxpbmUgeDE9IiR7UH0iIHgyPSIke1d9IiB5MT0iJHt5fSIgeTI9IiR7eX0iIHN0cm9rZT0idmFyKC0tc3Ryb2tlKSIvPjx0ZXh0IHg9IiR7UCAtIDZ9IiB5PSIke3kgKyA0fSIgdGV4dC1hbmNob3I9ImVuZCI-JHtNYXRoLnJvdW5kKG1heCAqIGsgLyAzKX08L3RleHQ-YDsgfQogIFsxLCA4LCAxNSwgMjIsIDI5XS5mb3JFYWNoKGQgPT4gZyArPSBgPHRleHQgeD0iJHtYKGQpfSIgeT0iJHtIIC0gMTB9IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj4ke2R9PC90ZXh0PmApOwogIGlmIChsYXN0UnVuLmxlbmd0aCkgZyArPSBgPHBhdGggZD0iJHtwYXRoKGxhc3RSdW4pfSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ2YXIoLS1tdXRlZCkiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWRhc2hhcnJheT0iNSA0IiBvcGFjaXR5PSIuNyIvPmA7CiAgaWYgKHRoaXNSdW4ubGVuZ3RoKSB7CiAgICBnICs9IGA8cGF0aCBkPSIke3BhdGgodGhpc1J1bil9IEwke1godGhpc1J1bi5sZW5ndGgpfSwke1koMCl9IEwke1goMSl9LCR7WSgwKX0gWiIgZmlsbD0idmFyKC0tZW0yKSIgb3BhY2l0eT0iLjE1Ii8-YDsKICAgIGcgKz0gYDxwYXRoIGQ9IiR7cGF0aCh0aGlzUnVuKX0iIGZpbGw9Im5vbmUiIHN0cm9rZT0idmFyKC0tZW0yKSIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8-YDsKICB9CiAgcmV0dXJuIGA8c3ZnIHZpZXdCb3g9IjAgMCAke1d9ICR7SH0iIHN0eWxlPSJ3aWR0aDoxMDAlO2hlaWdodDphdXRvIj4ke2d9PC9zdmc-YDsKfQpmdW5jdGlvbiByaW5nKHJhdGlvLCBjb2xvciwgc2l6ZSkgewogIGNvbnN0IHIgPSAzNCwgYyA9IDIgKiBNYXRoLlBJICogciwgZiA9IE1hdGgubWluKHJhdGlvLCAxKTsKICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwIDg0IDg0IiBzdHlsZT0id2lkdGg6JHtzaXplIHx8IDg0fXB4O2hlaWdodDoke3NpemUgfHwgODR9cHg7ZmxleDpub25lIj4KICAgIDxjaXJjbGUgY3g9IjQyIiBjeT0iNDIiIHI9IiR7cn0iIGZpbGw9Im5vbmUiIHN0cm9rZT0iJHtjb2xvcn0iIHN0cm9rZS1vcGFjaXR5PSIuMTUiIHN0cm9rZS13aWR0aD0iMTAiLz4KICAgIDxjaXJjbGUgY3g9IjQyIiBjeT0iNDIiIHI9IiR7cn0iIGZpbGw9Im5vbmUiIHN0cm9rZT0iJHtjb2xvcn0iIHN0cm9rZS13aWR0aD0iMTAiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWRhc2hhcnJheT0iJHtjICogZn0gJHtjfSIgdHJhbnNmb3JtPSJyb3RhdGUoLTkwIDQyIDQyKSIvPgogICAgPHRleHQgeD0iNDIiIHk9IjQ3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBzdHlsZT0iZm9udC1zaXplOjE1cHg7Zm9udC13ZWlnaHQ6NzAwO2ZpbGw6dmFyKC0tdGV4dCkiPiR7TWF0aC5yb3VuZChyYXRpbyAqIDEwMCl9JTwvdGV4dD48L3N2Zz5gOwp9CgovLyAtLS0tLS0tLS0tIHJvd3MgLS0tLS0tLS0tLQpmdW5jdGlvbiB0eFJvdyh0KSB7CiAgY29uc3QgYyA9IGNhdCh0LmNhdGVnb3J5KTsKICBjb25zdCBzdWIgPSBbZm10VGltZSh0LmQpLCB0LmJhbmssIHQudHlwZSA9PT0gJ3RyYW5zZmVyJyA_ICdpbnRlcm5hbCB0cmFuc2ZlcicgOiAnJ10uZmlsdGVyKEJvb2xlYW4pLmpvaW4oJyDCtyAnKTsKICByZXR1cm4gYDxkaXYgY2xhc3M9InJvdyIgb25jbGljaz0iZWRpdFR4KCcke3QuaWR9JykiPiR7aWNvSFRNTChjKX08ZGl2IGNsYXNzPSJtYWluIj48ZGl2IGNsYXNzPSJ0Ij4ke2VzYyhjLm5hbWUpfSR7TnVtYmVyKHQucmV2aWV3KSA_ICcgPHNwYW4gY2xhc3M9Indhcm4iPuKXjzwvc3Bhbj4nIDogJyd9PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJzIj4ke2VzYyhzdWIpfTwvZGl2PjwvZGl2PjxkaXYgY2xhc3M9ImFtdCAke3QudHlwZSA9PT0gJ2luY29tZScgPyAncG9zJyA6ICcnfSIgJHt0LnR5cGUgPT09ICd0cmFuc2ZlcicgPyAnc3R5bGU9ImNvbG9yOnZhcigtLW11dGVkKSIgdGl0bGU9IkludGVybmFsIHRyYW5zZmVyIOKAkyBub3QgY291bnRlZCInIDogJyd9PiR7dC50eXBlID09PSAnaW5jb21lJyA_ICcrJyA6IHQudHlwZSA9PT0gJ3RyYW5zZmVyJyA_ICfih4QgJyA6ICfiiJInfSR7ZXNjKG1vbmV5KHQuYW1vdW50LCB0LmN1cnJlbmN5KSl9PC9kaXY-PC9kaXY-YDsKfQoKLy8gLS0tLS0tLS0tLSBPdmVydmlldyAtLS0tLS0tLS0tCmZ1bmN0aW9uIGJ1ZGdldFN0YXR1cyhiLCB3aGljaCkgewogIGNvbnN0IGl2ID0gYnVkZ2V0SW50ZXJ2YWwoYiwgd2hpY2gpOwogIGNvbnN0IHNwZW50ID0gc3VtKG1haW5DdXIodHhzKCkpLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnICYmIGluUmFuZ2UodCwgaXYucywgaXYuZSkgJiYgKCFiLmNhdGVnb3J5IHx8IHQuY2F0ZWdvcnkgPT09IGIuY2F0ZWdvcnkpKSk7CiAgY29uc3QgcmF0aW8gPSBzcGVudCAvIChOdW1iZXIoYi5saW1pdCkgfHwgMSk7CiAgY29uc3QgbGV2ZWwgPSByYXRpbyA-PSAxID8gJ292ZXInIDogcmF0aW8gPj0gTnVtYmVyKGIud2FybkF0IHx8IDAuOCkgPyAnd2FybicgOiAnb2snOwogIHJldHVybiB7IHNwZW50LCByYXRpbywgbGV2ZWwsIGl2LCBsZWZ0OiBOdW1iZXIoYi5saW1pdCkgLSBzcGVudCB9Owp9CmZ1bmN0aW9uIGJ1ZGdldEludGVydmFsKGIsIHdoaWNoKSB7CiAgY29uc3Qgbm93ID0gbmV3IERhdGUoKTsgbGV0IHMsIGU7CiAgc3dpdGNoIChiLnBlcmlvZCkgewogICAgY2FzZSAnZGFpbHknOiBzID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCksIG5vdy5nZXRNb250aCgpLCBub3cuZ2V0RGF0ZSgpKTsgZSA9IG5ldyBEYXRlKHMpOyBlLnNldERhdGUoZS5nZXREYXRlKCkgKyAxKTsgYnJlYWs7CiAgICBjYXNlICd3ZWVrbHknOiBzID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCksIG5vdy5nZXRNb250aCgpLCBub3cuZ2V0RGF0ZSgpIC0gKChub3cuZ2V0RGF5KCkgKyA2KSAlIDcpKTsgZSA9IG5ldyBEYXRlKHMpOyBlLnNldERhdGUoZS5nZXREYXRlKCkgKyA3KTsgYnJlYWs7CiAgICBjYXNlICd5ZWFybHknOiBzID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCksIDAsIDEpOyBlID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCkgKyAxLCAwLCAxKTsgYnJlYWs7CiAgICBjYXNlICdjdXN0b20nOiBzID0gbmV3IERhdGUoYi5zdGFydCk7IGUgPSBuZXcgRGF0ZShiLmVuZCk7IGUuc2V0RGF0ZShlLmdldERhdGUoKSArIDEpOyBicmVhazsKICAgIGRlZmF1bHQ6IHMgPSBmaXJzdE9mTW9udGgobm93KTsgZSA9IGFkZE1vbnRocyhub3csIDEpOwogIH0KICBpZiAod2hpY2ggPT09ICdwcmV2aW91cycpIHsgY29uc3QgbGVuID0gZSAtIHM7IGUgPSBuZXcgRGF0ZShzKTsgcyA9IG5ldyBEYXRlKHMgLSBsZW4pOwogICAgaWYgKGIucGVyaW9kID09PSAnbW9udGhseScpIHsgcyA9IGFkZE1vbnRocyhlLCAtMSk7IH0gaWYgKGIucGVyaW9kID09PSAneWVhcmx5JykgeyBzID0gbmV3IERhdGUoZS5nZXRGdWxsWWVhcigpIC0gMSwgMCwgMSk7IH0gfQogIHJldHVybiB7IHMsIGUgfTsKfQpmdW5jdGlvbiBwZXJpb2RMYWJlbChiKSB7CiAgaWYgKGIucGVyaW9kICE9PSAnY3VzdG9tJykgcmV0dXJuIHsgZGFpbHk6ICdEYWlseScsIHdlZWtseTogJ1dlZWtseScsIG1vbnRobHk6ICdNb250aGx5JywgeWVhcmx5OiAnWWVhcmx5JyB9W2IucGVyaW9kXSB8fCAnTW9udGhseSc7CiAgY29uc3QgaXYgPSBidWRnZXRJbnRlcnZhbChiKTsgY29uc3QgZW5kID0gbmV3IERhdGUoaXYuZSAtIDEpOwogIHJldHVybiBmbXREYXRlKGl2LnMsIHsgZGF5OiAnbnVtZXJpYycsIG1vbnRoOiAnc2hvcnQnIH0pICsgJyDigJMgJyArIGZtdERhdGUoZW5kLCB7IGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KTsKfQpmdW5jdGlvbiBsZXZlbENvbG9yKGwpIHsgcmV0dXJuIGwgPT09ICdvdmVyJyA_ICd2YXIoLS1kYW5nZXIpJyA6IGwgPT09ICd3YXJuJyA_ICd2YXIoLS13YXJuKScgOiAndmFyKC0tZW0yKSc7IH0KCmZ1bmN0aW9uIHZpZXdPdmVydmlldygpIHsKICBjb25zdCBhbGwgPSBtYWluQ3VyKHR4cygpKSwgbTAgPSBTLm1vbnRoLCBtMSA9IGFkZE1vbnRocyhtMCwgMSksIG5vdyA9IG5ldyBEYXRlKCk7CiAgY29uc3QgaXNDdXIgPSBtMC5nZXRUaW1lKCkgPT09IGZpcnN0T2ZNb250aChub3cpLmdldFRpbWUoKTsKICBjb25zdCBtb250aCA9IGFsbC5maWx0ZXIodCA9PiBpblJhbmdlKHQsIG0wLCBtMSkpOwogIGNvbnN0IGV4cCA9IG1vbnRoLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnKSwgaW5jID0gbW9udGguZmlsdGVyKHQgPT4gdC50eXBlID09PSAnaW5jb21lJyk7CiAgY29uc3Qgc3BlbnQgPSBzdW0oZXhwKSwgaW5jb21lID0gc3VtKGluYyksIG5ldCA9IGluY29tZSAtIHNwZW50OwogIGNvbnN0IG92ZXJhbGwgPSAoUy5kYXRhLmJ1ZGdldHMgfHwgW10pLmZpbmQoYiA9PiAhYi5jYXRlZ29yeSAmJiAoYi5wZXJpb2QgfHwgJ21vbnRobHknKSA9PT0gJ21vbnRobHknKTsKICBjb25zdCBidWRnZXQgPSBvdmVyYWxsID8gTnVtYmVyKG92ZXJhbGwubGltaXQpIDogMDsKICBjb25zdCBkYXlzSW4gPSBuZXcgRGF0ZShtMC5nZXRGdWxsWWVhcigpLCBtMC5nZXRNb250aCgpICsgMSwgMCkuZ2V0RGF0ZSgpOwogIGNvbnN0IHNhZmUgPSBidWRnZXQgJiYgaXNDdXIgPyBNYXRoLm1heChidWRnZXQgLSBzcGVudCwgMCkgLyAoZGF5c0luIC0gbm93LmdldERhdGUoKSArIDEpIDogMDsKICBjb25zdCB0b2RheSA9IHN1bShleHAuZmlsdGVyKHQgPT4gc2FtZURheSh0LmQsIG5vdykpKTsKICBjb25zdCB3a1N0YXJ0ID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCksIG5vdy5nZXRNb250aCgpLCBub3cuZ2V0RGF0ZSgpIC0gKChub3cuZ2V0RGF5KCkgKyA2KSAlIDcpKTsKICBjb25zdCB3ZWVrID0gc3VtKGFsbC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyAmJiB0LmQgPj0gd2tTdGFydCkpOwogIGNvbnN0IGVsYXBzZWQgPSBpc0N1ciA_IG5vdy5nZXREYXRlKCkgOiBkYXlzSW47CiAgY29uc3QgYnlDYXQgPSBncm91cFN1bShleHAsIHQgPT4gdC5jYXRlZ29yeSk7CiAgY29uc3QgYWxlcnRzID0gKFMuZGF0YS5idWRnZXRzIHx8IFtdKS5tYXAoYiA9PiAoeyBiLCBzOiBidWRnZXRTdGF0dXMoYikgfSkpLmZpbHRlcih4ID0-IHgucy5sZXZlbCAhPT0gJ29rJyk7CgogIGxldCBodG1sID0gYDxkaXYgY2xhc3M9InN3aXRjaGVyIj48YnV0dG9uIG9uY2xpY2s9IlMubW9udGg9YWRkTW9udGhzKFMubW9udGgsLTEpO3JlbmRlcigpIj7igLk8L2J1dHRvbj4KICAgIDxiPiR7bTAudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdsb25nJywgeWVhcjogJ251bWVyaWMnIH0pfTwvYj4KICAgIDxidXR0b24gJHtpc0N1ciA_ICdkaXNhYmxlZCcgOiAnJ30gb25jbGljaz0iUy5tb250aD1hZGRNb250aHMoUy5tb250aCwxKTtyZW5kZXIoKSI-4oC6PC9idXR0b24-PC9kaXY-CiAgPGRpdiBjbGFzcz0iaGVybyIgb25jbGljaz0iZ28oJ3RyYW5zYWN0aW9ucycpIj4KICAgIDxkaXYgY2xhc3M9ImxibCI-PHNwYW4-TmV0ICR7aXNDdXIgPyAndGhpcyBtb250aCcgOiAnaW4gJyArIG0wLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IG1vbnRoOiAnbG9uZycgfSl9PC9zcGFuPjxzcGFuIGNsYXNzPSJ0aW55Ij5UcmFuc2FjdGlvbnMg4oC6PC9zcGFuPjwvZGl2PgogICAgPGRpdiBjbGFzcz0iYmlnIj4ke25ldCA-PSAwID8gJysnIDogJ-KIkid9JHtlc2MobW9uZXkoTWF0aC5hYnMobmV0KSkpfTwvZGl2PgogICAgPGRpdiBjbGFzcz0iZmlncyI-PGRpdj48c3Bhbj7ihpkgSW5jb21lPC9zcGFuPjxiPiR7ZXNjKG1vbmV5KGluY29tZSkpfTwvYj48L2Rpdj48ZGl2PjxzcGFuPuKGlyBFeHBlbnNlczwvc3Bhbj48Yj4ke2VzYyhtb25leShzcGVudCkpfTwvYj48L2Rpdj48L2Rpdj4KICAgICR7YnVkZ2V0ID8gYDxkaXYgY2xhc3M9ImJhciI-PGkgc3R5bGU9IndpZHRoOiR7TWF0aC5taW4oMTAwLCBzcGVudCAvIGJ1ZGdldCAqIDEwMCl9JTske3NwZW50ID4gYnVkZ2V0ID8gJ2JhY2tncm91bmQ6I0ZDQTVBNScgOiAnJ30iPjwvaT48L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0ibGJsIHRpbnkiPjxzcGFuPiR7c3BlbnQgPD0gYnVkZ2V0ID8gZXNjKG1vbmV5KGJ1ZGdldCAtIHNwZW50KSkgKyAnIGxlZnQnIDogJ092ZXIgYnkgJyArIGVzYyhtb25leShzcGVudCAtIGJ1ZGdldCkpfTwvc3Bhbj48c3Bhbj4ke01hdGgucm91bmQoc3BlbnQgLyBidWRnZXQgKiAxMDApfSUgb2YgJHtlc2Moc2hvcnQoYnVkZ2V0KSl9PC9zcGFuPjwvZGl2PmAgOiAnJ30KICAgICR7c2FmZSA_IGA8ZGl2IHN0eWxlPSJtYXJnaW4tdG9wOjEwcHgiPvCfm6HvuI8gU2FmZSB0byBzcGVuZDogPGI-JHtlc2MobW9uZXkoc2FmZSkpfTwvYj4gLyBkYXk8L2Rpdj5gIDogJyd9CiAgICA8ZGl2IGNsYXNzPSJjaGlwcyIgc3R5bGU9Im1hcmdpbi10b3A6MTJweCI-PHNwYW4gY2xhc3M9ImNoaXAiPvCfp74gJHttb250aC5sZW5ndGh9PC9zcGFuPjwvZGl2PgogIDwvZGl2PmA7CiAgaWYgKGlzQ3VyKSBodG1sICs9IGA8ZGl2IGNsYXNzPSJncmlkMyIgc3R5bGU9Im1hcmdpbi1ib3R0b206MTZweCI-CiAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7imIDvuI8gVG9kYXk8L3NwYW4-PGI-JHtlc2Moc2hvcnQodG9kYXkpKX08L2I-PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7wn5OFIFRoaXMgd2Vlazwvc3Bhbj48Yj4ke2VzYyhzaG9ydCh3ZWVrKSl9PC9iPjwvZGl2PgogICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-8J-TiCBEYWlseSBhdmc8L3NwYW4-PGI-JHtlc2Moc2hvcnQoc3BlbnQgLyBlbGFwc2VkKSl9PC9iPjwvZGl2PjwvZGl2PmA7CiAgaHRtbCArPSAnPGRpdiBjbGFzcz0iY29scyI-PGRpdj4nOwogIGlmIChhbGVydHMubGVuZ3RoKSBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-PHNwYW4-4pqg77iPIEJ1ZGdldCBhbGVydHM8L3NwYW4-PC9oMz4ke2FsZXJ0cy5tYXAoeCA9PgogICAgYDxkaXYgY2xhc3M9InJvdyIgb25jbGljaz0iZ28oJ2J1ZGdldHMnKSI-JHtpY29IVE1MKHguYi5jYXRlZ29yeSA_IGNhdCh4LmIuY2F0ZWdvcnkpIDogeyBpY29uOiAn8J-OrycsIGNvbG9yOiAnIzEwQjk4MScgfSwgMzQpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKHguYi5jYXRlZ29yeSB8fCAnT3ZlcmFsbCcpfSDCtyAke2VzYyhwZXJpb2RMYWJlbCh4LmIpKX08L2Rpdj48L2Rpdj4KICAgICA8YiBzdHlsZT0iY29sb3I6JHtsZXZlbENvbG9yKHgucy5sZXZlbCl9Ij4ke01hdGgucm91bmQoeC5zLnJhdGlvICogMTAwKX0lPC9iPjwvZGl2PmApLmpvaW4oJycpfTwvZGl2PmA7CiAgaWYgKGJ5Q2F0Lmxlbmd0aCkgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPldoZXJlIGl0IHdlbnQgPHNtYWxsPiR7YnlDYXQubGVuZ3RofSBjYXRlZ29yaWVzPC9zbWFsbD48L2gzPgogICAgJHtkb251dChieUNhdC5tYXAoKFtrLCB2XSkgPT4gKHsgdmFsdWU6IHYsIGNvbG9yOiBjYXQoaykuY29sb3IgfSkpLCBzcGVudCwgJ1NwZW50Jyl9CiAgICAke2J5Q2F0Lm1hcCgoW2ssIHZdKSA9PiBjYXRCYXIoaywgdiwgc3BlbnQsIGV4cC5maWx0ZXIodCA9PiB0LmNhdGVnb3J5ID09PSBrKS5sZW5ndGgpKS5qb2luKCcnKX08L2Rpdj5gOwogIGh0bWwgKz0gJzwvZGl2PjxkaXY-JzsKICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-UmVjZW50IDxzbWFsbD4ke21vbnRoLmxlbmd0aCA_ICcnIDogJyd9PC9zbWFsbD48L2gzPiR7bW9udGgubGVuZ3RoCiAgICA_IG1vbnRoLnNvcnQoKGEsIGIpID0-IGIuZCAtIGEuZCkuc2xpY2UoMCwgOCkubWFwKHR4Um93KS5qb2luKCcnKQogICAgOiBgPGRpdiBjbGFzcz0iZW1wdHkiPjxkaXYgY2xhc3M9ImUiPvCfp748L2Rpdj5ObyB0cmFuc2FjdGlvbnMgdGhpcyBtb250aCB5ZXQuPGJyPjxzcGFuIGNsYXNzPSJzbWFsbCI-QmFuayBTTVMgZnJvbSB5b3VyIGlQaG9uZSBTaG9ydGN1dCBhcHBlYXIgaGVyZSBhdXRvbWF0aWNhbGx5Ljwvc3Bhbj48L2Rpdj5gfTwvZGl2PmA7CiAgaHRtbCArPSAnPC9kaXY-PC9kaXY-JzsKICByZXR1cm4gaHRtbDsKfQpmdW5jdGlvbiBncm91cFN1bShsaXN0LCBmbikgewogIGNvbnN0IG0gPSB7fTsgbGlzdC5mb3JFYWNoKHQgPT4geyBjb25zdCBrID0gZm4odCk7IG1ba10gPSAobVtrXSB8fCAwKSArIHQuYW1vdW50OyB9KTsKICByZXR1cm4gT2JqZWN0LmVudHJpZXMobSkuc29ydCgoYSwgYikgPT4gYlsxXSAtIGFbMV0pOwp9CmZ1bmN0aW9uIGNhdEJhcihuYW1lLCB2LCB0b3RhbCwgY291bnQpIHsKICBjb25zdCBjID0gY2F0KG5hbWUpLCBwY3QgPSB0b3RhbCA_IHYgLyB0b3RhbCA6IDA7CiAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJyb3ciIG9uY2xpY2s9IlMudHguY2F0PScke2VzYyhuYW1lKX0nO2dvKCd0cmFuc2FjdGlvbnMnKSI-JHtpY29IVE1MKGMsIDM2KX08ZGl2IGNsYXNzPSJtYWluIj4KICAgIDxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbiI-PHNwYW4gY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9PC9zcGFuPjxzcGFuIGNsYXNzPSJhbXQiPiR7ZXNjKG1vbmV5KHYpKX08L3NwYW4-PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJwcm9ncmVzcyI-PGkgc3R5bGU9IndpZHRoOiR7TWF0aC5tYXgoMywgcGN0ICogMTAwKX0lO2JhY2tncm91bmQ6JHtjLmNvbG9yfSI-PC9pPjwvZGl2PgogICAgPGRpdiBjbGFzcz0icyIgc3R5bGU9ImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbiI-PHNwYW4-JHtjb3VudH0gdHJhbnNhY3Rpb24ke2NvdW50ID09PSAxID8gJycgOiAncyd9PC9zcGFuPjxzcGFuPiR7TWF0aC5yb3VuZChwY3QgKiAxMDApfSU8L3NwYW4-PC9kaXY-PC9kaXY-PC9kaXY-YDsKfQoKLy8gLS0tLS0tLS0tLSBUcmFuc2FjdGlvbnMgLS0tLS0tLS0tLQpmdW5jdGlvbiB2aWV3VHJhbnNhY3Rpb25zKCkgewogIGNvbnN0IGYgPSBTLnR4LCBhbGwgPSB0eHMoKTsKICBjb25zdCBjYXRzID0gWy4uLm5ldyBTZXQoYWxsLm1hcCh0ID0-IHQuY2F0ZWdvcnkpKV0sIGJhbmtzID0gWy4uLm5ldyBTZXQoYWxsLm1hcCh0ID0-IHQuYmFuaykuZmlsdGVyKEJvb2xlYW4pKV0uc29ydCgpOwogIGNvbnN0IGxpc3QgPSBhbGwuZmlsdGVyKHQgPT4gKCFmLmNhdCB8fCB0LmNhdGVnb3J5ID09PSBmLmNhdCkgJiYgKCFmLmJhbmsgfHwgdC5iYW5rID09PSBmLmJhbmspCiAgICAmJiAoIWYuZnJvbSB8fCB0LmQgPj0gbmV3IERhdGUoZi5mcm9tKSkgJiYgKCFmLnRvIHx8IHQuZCA8IG5ldyBEYXRlKG5ldyBEYXRlKGYudG8pLmdldFRpbWUoKSArIDg2NGU1KSkKICAgICYmICghZi5xIHx8IFt0Lm1lcmNoYW50LCB0Lm5vdGUsIHQucmF3LCB0LmJhbmssIHQuY2F0ZWdvcnldLmpvaW4oJyAnKS50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKGYucS50b0xvd2VyQ2FzZSgpKSkpCiAgICAuc29ydCgoYSwgYikgPT4gYi5kIC0gYS5kKTsKICBjb25zdCBncm91cHMgPSB7fTsgbGlzdC5mb3JFYWNoKHQgPT4geyBjb25zdCBrID0gdC5kLnRvRGF0ZVN0cmluZygpOyAoZ3JvdXBzW2tdID0gZ3JvdXBzW2tdIHx8IFtdKS5wdXNoKHQpOyB9KTsKICBjb25zdCB0b2RheSA9IG5ldyBEYXRlKCksIHllc3QgPSBuZXcgRGF0ZShEYXRlLm5vdygpIC0gODY0ZTUpOwogIGxldCBodG1sID0gYDxkaXYgY2xhc3M9ImNhcmQiIHN0eWxlPSJwYWRkaW5nOjE0cHgiPgogICAgPGlucHV0IGNsYXNzPSJmIiBwbGFjZWhvbGRlcj0i8J-UjSAgTWVyY2hhbnQsIGJhbmssIG5vdGUgb3IgU01TIHRleHQiIHZhbHVlPSIke2VzYyhmLnEpfSIgb25pbnB1dD0iUy50eC5xPXRoaXMudmFsdWU7Y2xlYXJUaW1lb3V0KHdpbmRvdy5fcSk7d2luZG93Ll9xPXNldFRpbWVvdXQocmVuZGVyLDI1MCkiPgogICAgPGRpdiBjbGFzcz0ic2Nyb2xseCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-CiAgICAgIDxidXR0b24gY2xhc3M9ImNoaXAgJHshZi5jYXQgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLnR4LmNhdD0nJztyZW5kZXIoKSI-QWxsPC9idXR0b24-CiAgICAgICR7Y2F0cy5tYXAoYyA9PiBgPGJ1dHRvbiBjbGFzcz0iY2hpcCAke2YuY2F0ID09PSBjID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy50eC5jYXQ9JyR7ZXNjKGMpfSc7cmVuZGVyKCkiPiR7Y2F0KGMpLmljb259ICR7ZXNjKGNhdChjKS5zaG9ydCl9PC9idXR0b24-YCkuam9pbignJyl9CiAgICA8L2Rpdj4KICAgIDxkaXYgY2xhc3M9ImZpbHRlcnMiPgogICAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0iUy50eC5iYW5rPXRoaXMudmFsdWU7cmVuZGVyKCkiPjxvcHRpb24gdmFsdWU9IiI-QWxsIGJhbmtzPC9vcHRpb24-JHtiYW5rcy5tYXAoYiA9PiBgPG9wdGlvbiAke2YuYmFuayA9PT0gYiA_ICdzZWxlY3RlZCcgOiAnJ30-JHtlc2MoYil9PC9vcHRpb24-YCkuam9pbignJyl9PC9zZWxlY3Q-CiAgICAgIDxsYWJlbCBjbGFzcz0iZGxhYmVsIj48c3Bhbj5Gcm9tPC9zcGFuPjxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7Zi5mcm9tfSIgb25jaGFuZ2U9IlMudHguZnJvbT10aGlzLnZhbHVlO3JlbmRlcigpIj48L2xhYmVsPgogICAgICA8bGFiZWwgY2xhc3M9ImRsYWJlbCI-PHNwYW4-VG88L3NwYW4-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtmLnRvfSIgb25jaGFuZ2U9IlMudHgudG89dGhpcy52YWx1ZTtyZW5kZXIoKSI-PC9sYWJlbD4KICAgIDwvZGl2PgogICAgJHsoZi5jYXQgfHwgZi5iYW5rIHx8IGYuZnJvbSB8fCBmLnRvIHx8IGYucSkgPyBgPGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tdG9wOjEwcHg7ZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj4KICAgICAgPHNwYW4-JHtsaXN0Lmxlbmd0aH0gcmVzdWx0cyDCtyBzcGVudCAke2VzYyhtb25leShzdW0obWFpbkN1cihsaXN0KS5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJykpKSl9PC9zcGFuPgogICAgICA8YSBocmVmPSIjIiBvbmNsaWNrPSJTLnR4PXtxOicnLGNhdDonJyxiYW5rOicnLGZyb206JycsdG86Jyd9O3JlbmRlcigpO3JldHVybiBmYWxzZSIgc3R5bGU9ImNvbG9yOnZhcigtLWVtKSI-Q2xlYXI8L2E-PC9kaXY-YCA6ICcnfQogIDwvZGl2PmA7CiAgaWYgKCFsaXN0Lmxlbmd0aCkgcmV0dXJuIGh0bWwgKyBgPGRpdiBjbGFzcz0iY2FyZCBlbXB0eSI-PGRpdiBjbGFzcz0iZSI-8J-nvjwvZGl2Pk5vIHRyYW5zYWN0aW9ucyR7Zi5xIHx8IGYuY2F0ID8gJyBtYXRjaCcgOiAnIHlldCd9LjwvZGl2PmA7CiAgT2JqZWN0LmVudHJpZXMoZ3JvdXBzKS5mb3JFYWNoKChbaywgaXRlbXNdKSA9PiB7CiAgICBjb25zdCBkID0gbmV3IERhdGUoayksIHNwZW50ID0gc3VtKG1haW5DdXIoaXRlbXMpLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnKSk7CiAgICBjb25zdCBsYWJlbCA9IHNhbWVEYXkoZCwgdG9kYXkpID8gJ1RvZGF5JyA6IHNhbWVEYXkoZCwgeWVzdCkgPyAnWWVzdGVyZGF5JyA6IGZtdERhdGUoZCwgeyB3ZWVrZGF5OiAnbG9uZycsIGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KTsKICAgIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImRheWhkciI-PHNwYW4-JHtsYWJlbH08L3NwYW4-PHNwYW4-JHtzcGVudCA_IGVzYyhtb25leShzcGVudCkpIDogJyd9PC9zcGFuPjwvZGl2PjxkaXYgY2xhc3M9ImNhcmQiIHN0eWxlPSJwYWRkaW5nOjRweCAxNHB4Ij4ke2l0ZW1zLm1hcCh0eFJvdykuam9pbignJyl9PC9kaXY-YDsKICB9KTsKICByZXR1cm4gaHRtbDsKfQoKLy8gLS0tLS0tLS0tLSBJbnNpZ2h0cyAtLS0tLS0tLS0tCmZ1bmN0aW9uIGluc0ludGVydmFsKCkgewogIGNvbnN0IEkgPSBTLmlucywgYSA9IEkuYW5jaG9yOwogIGlmIChJLnNjb3BlID09PSAneWVhcicpIHJldHVybiB7IHM6IG5ldyBEYXRlKGEuZ2V0RnVsbFllYXIoKSwgMCwgMSksIGU6IG5ldyBEYXRlKGEuZ2V0RnVsbFllYXIoKSArIDEsIDAsIDEpIH07CiAgaWYgKEkuc2NvcGUgPT09ICdjdXN0b20nKSB7CiAgICBjb25zdCBzID0gSS5mcm9tID8gbmV3IERhdGUoSS5mcm9tKSA6IG5ldyBEYXRlKERhdGUubm93KCkgLSAyOSAqIDg2NGU1KSwgZSA9IEkudG8gPyBuZXcgRGF0ZShJLnRvKSA6IG5ldyBEYXRlKCk7CiAgICBzLnNldEhvdXJzKDAsIDAsIDAsIDApOyBlLnNldEhvdXJzKDAsIDAsIDAsIDApOyBlLnNldERhdGUoZS5nZXREYXRlKCkgKyAxKTsgcmV0dXJuIHsgcywgZSB9OwogIH0KICByZXR1cm4geyBzOiBmaXJzdE9mTW9udGgoYSksIGU6IGFkZE1vbnRocyhhLCAxKSB9Owp9CmZ1bmN0aW9uIHZpZXdJbnNpZ2h0cygpIHsKICBjb25zdCBJID0gUy5pbnMsIGFsbCA9IG1haW5DdXIodHhzKCkpLmZpbHRlcih0ID0-ICghSS5jYXQgfHwgdC5jYXRlZ29yeSA9PT0gSS5jYXQpICYmICghSS5iYW5rIHx8IHQuYmFuayA9PT0gSS5iYW5rKSk7CiAgY29uc3QgaXYgPSBpbnNJbnRlcnZhbCgpLCBub3cgPSBuZXcgRGF0ZSgpLCBpc0N1ciA9IG5vdyA-PSBpdi5zICYmIG5vdyA8IGl2LmU7CiAgY29uc3QgbGVuID0gaXYuZSAtIGl2LnM7CiAgY29uc3QgcHJldiA9IEkuc2NvcGUgPT09ICdtb250aCcgPyB7IHM6IGFkZE1vbnRocyhpdi5zLCAtMSksIGU6IGl2LnMgfSA6IEkuc2NvcGUgPT09ICd5ZWFyJyA_IHsgczogbmV3IERhdGUoaXYucy5nZXRGdWxsWWVhcigpIC0gMSwgMCwgMSksIGU6IGl2LnMgfSA6IHsgczogbmV3IERhdGUoaXYucyAtIGxlbiksIGU6IGl2LnMgfTsKICBjb25zdCBjdXIgPSBhbGwuZmlsdGVyKHQgPT4gaW5SYW5nZSh0LCBpdi5zLCBpdi5lKSksIGV4cCA9IGN1ci5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyk7CiAgY29uc3Qgc3BlbnQgPSBzdW0oZXhwKSwgaW5jb21lID0gc3VtKGN1ci5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdpbmNvbWUnKSksIG5ldCA9IGluY29tZSAtIHNwZW50OwogIGNvbnN0IGVsYXBzZWRNcyA9IGlzQ3VyID8gbm93IC0gaXYucyA6IGxlbjsKICBjb25zdCBwcmV2U3BlbnQgPSBzdW0oYWxsLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnICYmIGluUmFuZ2UodCwgcHJldi5zLCBuZXcgRGF0ZShwcmV2LnMuZ2V0VGltZSgpICsgTWF0aC5taW4oZWxhcHNlZE1zLCBwcmV2LmUgLSBwcmV2LnMpKSkpKTsKICBjb25zdCBjaGFuZ2UgPSBwcmV2U3BlbnQgPyAoc3BlbnQgLSBwcmV2U3BlbnQpIC8gcHJldlNwZW50IDogbnVsbDsKICBjb25zdCBkYXlzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKGVsYXBzZWRNcyAvIDg2NGU1KSk7CiAgY29uc3QgY2F0cyA9IFsuLi5uZXcgU2V0KHR4cygpLm1hcCh0ID0-IHQuY2F0ZWdvcnkpKV0sIGJhbmtzID0gWy4uLm5ldyBTZXQodHhzKCkubWFwKHQgPT4gdC5iYW5rKS5maWx0ZXIoQm9vbGVhbikpXS5zb3J0KCk7CiAgY29uc3QgdGl0bGUgPSBJLnNjb3BlID09PSAnbW9udGgnID8gaXYucy50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ2xvbmcnLCB5ZWFyOiAnbnVtZXJpYycgfSkgOiBJLnNjb3BlID09PSAneWVhcicgPyBpdi5zLmdldEZ1bGxZZWFyKCkgOiAnJzsKCiAgbGV0IGh0bWwgPSBgPGRpdiBjbGFzcz0ic2VnIj4ke1snbW9udGgnLCAneWVhcicsICdjdXN0b20nXS5tYXAoeCA9PiBgPGJ1dHRvbiBjbGFzcz0iJHtJLnNjb3BlID09PSB4ID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5pbnMuc2NvcGU9JyR7eH0nO3JlbmRlcigpIj4ke3hbMF0udG9VcHBlckNhc2UoKSArIHguc2xpY2UoMSl9PC9idXR0b24-YCkuam9pbignJyl9PC9kaXY-YDsKICBodG1sICs9IEkuc2NvcGUgPT09ICdjdXN0b20nCiAgICA_IGA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbjoxOHB4IDAgMTJweCI-PGxhYmVsIGNsYXNzPSJkbGFiZWwiPjxzcGFuPkZyb208L3NwYW4-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtJLmZyb219IiBvbmNoYW5nZT0iUy5pbnMuZnJvbT10aGlzLnZhbHVlO3JlbmRlcigpIj48L2xhYmVsPjxsYWJlbCBjbGFzcz0iZGxhYmVsIj48c3Bhbj5Ubzwvc3Bhbj48aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGUiIHZhbHVlPSIke0kudG99IiBvbmNoYW5nZT0iUy5pbnMudG89dGhpcy52YWx1ZTtyZW5kZXIoKSI-PC9sYWJlbD48L2Rpdj5gCiAgICA6IGA8ZGl2IGNsYXNzPSJzd2l0Y2hlciI-PGJ1dHRvbiBvbmNsaWNrPSJzaGlmdElucygtMSkiPuKAuTwvYnV0dG9uPjxiPiR7dGl0bGV9PC9iPjxidXR0b24gJHtpc0N1ciA_ICdkaXNhYmxlZCcgOiAnJ30gb25jbGljaz0ic2hpZnRJbnMoMSkiPuKAujwvYnV0dG9uPjwvZGl2PmA7CiAgaHRtbCArPSBgPGRpdiBjbGFzcz0iZ3JpZDIiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjE2cHgiPgogICAgPHNlbGVjdCBjbGFzcz0iZiIgb25jaGFuZ2U9IlMuaW5zLmNhdD10aGlzLnZhbHVlO3JlbmRlcigpIj48b3B0aW9uIHZhbHVlPSIiPkFsbCBjYXRlZ29yaWVzPC9vcHRpb24-JHtjYXRzLm1hcChjID0-IGA8b3B0aW9uIHZhbHVlPSIke2VzYyhjKX0iICR7SS5jYXQgPT09IGMgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Y2F0KGMpLmljb259ICR7ZXNjKGMpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PgogICAgPHNlbGVjdCBjbGFzcz0iZiIgb25jaGFuZ2U9IlMuaW5zLmJhbms9dGhpcy52YWx1ZTtyZW5kZXIoKSI-PG9wdGlvbiB2YWx1ZT0iIj5BbGwgYmFua3M8L29wdGlvbj4ke2JhbmtzLm1hcChiID0-IGA8b3B0aW9uICR7SS5iYW5rID09PSBiID8gJ3NlbGVjdGVkJyA6ICcnfT4ke2VzYyhiKX08L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD48L2Rpdj5gOwogIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNvbHMiPjxkaXY-PGRpdiBjbGFzcz0iY2FyZCI-PGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2FsaWduLWl0ZW1zOmZsZXgtc3RhcnQiPgogICAgICA8ZGl2IHN0eWxlPSJtaW4td2lkdGg6MCI-PGRpdiBjbGFzcz0ibXV0ZWQgc21hbGwiPk5ldDwvZGl2PjxkaXYgc3R5bGU9ImZvbnQtc2l6ZTpjbGFtcCgyNHB4LDcuNXZ3LDMycHgpO2ZvbnQtd2VpZ2h0OjgwMDt3aGl0ZS1zcGFjZTpub3dyYXAiIGNsYXNzPSIke25ldCA-PSAwID8gJ3BvcycgOiAnbmVnJ30iPiR7bmV0ID49IDAgPyAnKycgOiAn4oiSJ30ke2VzYyhtb25leShNYXRoLmFicyhuZXQpKSl9PC9kaXY-PC9kaXY-CiAgICAgICR7Y2hhbmdlICE9PSBudWxsID8gYDxzcGFuIGNsYXNzPSJwaWxsIiBzdHlsZT0iY29sb3I6JHtjaGFuZ2UgPiAwLjA1ID8gJ3ZhcigtLWRhbmdlciknIDogJ3ZhcigtLWVtKSd9Ij4ke2NoYW5nZSA-PSAwID8gJ-KGlyArJyA6ICfihpgg4oiSJ30ke01hdGgubWluKDk5OSwgTWF0aC5yb3VuZChNYXRoLmFicyhjaGFuZ2UpICogMTAwKSl9JSBzcGVuZDwvc3Bhbj5gIDogJyd9PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI-CiAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPuKGmSBJbmNvbWU8L3NwYW4-PGIgY2xhc3M9InBvcyI-JHtlc2MobW9uZXkoaW5jb21lKSl9PC9iPjwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7ihpcgU3BlbnQ8L3NwYW4-PGI-JHtlc2MobW9uZXkoc3BlbnQpKX08L2I-PC9kaXY-CiAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPvCfk4UgUGVyIGRheTwvc3Bhbj48Yj4ke2VzYyhtb25leShzcGVudCAvIGRheXMpKX08L2I-PC9kaXY-CiAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPvCfp74gVHJhbnNhY3Rpb25zPC9zcGFuPjxiPiR7Y3VyLmxlbmd0aH08L2I-PC9kaXY-PC9kaXY-CiAgICAke2NoYW5nZSAhPT0gbnVsbCA_IGA8ZGl2IGNsYXNzPSJ0aW55IG11dGVkIiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4Ij5TcGVuZGluZyBpcyAke2NoYW5nZSA-PSAwID8gJ3VwJyA6ICdkb3duJ30gJHtNYXRoLm1pbig5OTksIE1hdGgucm91bmQoTWF0aC5hYnMoY2hhbmdlKSAqIDEwMCkpfSUgdnMgdGhlIHNhbWUgcG9pbnQgb2YgdGhlIHByZXZpb3VzICR7SS5zY29wZSA9PT0gJ2N1c3RvbScgPyAncGVyaW9kJyA6IEkuc2NvcGV9LjwvZGl2PmAgOiAnJ308L2Rpdj5gOwoKICAvLyBUcmVuZCBjaGFydAogIGlmIChJLnNjb3BlID09PSAnbW9udGgnKSB7CiAgICBjb25zdCBydW4gPSAocywgZSwgdXBUbykgPT4geyBjb25zdCBieSA9IHt9OyBhbGwuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScgJiYgaW5SYW5nZSh0LCBzLCBlKSkuZm9yRWFjaCh0ID0-IGJ5W3QuZC5nZXREYXRlKCldID0gKGJ5W3QuZC5nZXREYXRlKCldIHx8IDApICsgdC5hbW91bnQpOwogICAgICBsZXQgdG90ID0gMDsgcmV0dXJuIEFycmF5LmZyb20oeyBsZW5ndGg6IHVwVG8gfSwgKF8sIGkpID0-ICh0b3QgKz0gYnlbaSArIDFdIHx8IDApKTsgfTsKICAgIGNvbnN0IGRUaGlzID0gaXNDdXIgPyBub3cuZ2V0RGF0ZSgpIDogbmV3IERhdGUoaXYucy5nZXRGdWxsWWVhcigpLCBpdi5zLmdldE1vbnRoKCkgKyAxLCAwKS5nZXREYXRlKCk7CiAgICBjb25zdCB0aGlzUnVuID0gcnVuKGl2LnMsIGl2LmUsIGRUaGlzKSwgbGFzdFJ1biA9IHJ1bihwcmV2LnMsIHByZXYuZSwgbmV3IERhdGUocHJldi5zLmdldEZ1bGxZZWFyKCksIHByZXYucy5nZXRNb250aCgpICsgMSwgMCkuZ2V0RGF0ZSgpKTsKICAgIGNvbnN0IGF0U2FtZSA9IGxhc3RSdW5bTWF0aC5taW4oZFRoaXMsIGxhc3RSdW4ubGVuZ3RoKSAtIDFdIHx8IDAsIHRvdCA9IHRoaXNSdW5bdGhpc1J1bi5sZW5ndGggLSAxXSB8fCAwOwogICAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPlNwZW5kaW5nIHBhY2U8L2gzPjxkaXYgY2xhc3M9InNtYWxsIG11dGVkIiBzdHlsZT0ibWFyZ2luLWJvdHRvbTo4cHgiPiR7ZXNjKG1vbmV5KHRvdCkpfSBieSBkYXkgJHtkVGhpc30ke2F0U2FtZSA_IGAg4oCUICR7dG90IDw9IGF0U2FtZSA_ICdsZXNzJyA6ICdtb3JlJ30gdGhhbiAke2VzYyhtb25leShhdFNhbWUpKX0gYXQgdGhpcyBwb2ludCBsYXN0IG1vbnRoLmAgOiAnLid9PC9kaXY-CiAgICAgICR7cGFjZUNoYXJ0KHRoaXNSdW4sIGxhc3RSdW4pfTxkaXYgY2xhc3M9ImxlZ2VuZCI-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tZW0yKSI-PC9pPlRoaXMgbW9udGg8L3NwYW4-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tbXV0ZWQpIj48L2k-TGFzdCBtb250aCAoZGFzaGVkKTwvc3Bhbj48L2Rpdj48L2Rpdj5gOwogIH0gZWxzZSBpZiAoSS5zY29wZSA9PT0gJ3llYXInKSB7CiAgICBjb25zdCBpdGVtcyA9IEFycmF5LmZyb20oeyBsZW5ndGg6IDEyIH0sIChfLCBpKSA9PiB7IGNvbnN0IHMgPSBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCksIGksIDEpLCBlID0gbmV3IERhdGUoaXYucy5nZXRGdWxsWWVhcigpLCBpICsgMSwgMSk7CiAgICAgIGNvbnN0IGxpc3QgPSBhbGwuZmlsdGVyKHQgPT4gaW5SYW5nZSh0LCBzLCBlKSk7IHJldHVybiB7IGxhYmVsOiBzLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IG1vbnRoOiAnc2hvcnQnIH0pLCB2YWx1ZTogc3VtKGxpc3QuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScpKSwgZG90OiBzdW0obGlzdC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdpbmNvbWUnKSkgfHwgMCB9OyB9KTsKICAgIGNvbnN0IGFjdGl2ZSA9IGl0ZW1zLmZpbHRlcihpID0-IGkudmFsdWUpOyBjb25zdCBhdmcgPSBhY3RpdmUubGVuZ3RoID8gc3VtKGFjdGl2ZS5tYXAoaSA9PiAoeyBhbW91bnQ6IGkudmFsdWUgfSkpKSAvIGFjdGl2ZS5sZW5ndGggOiAwOwogICAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPk1vbnRoIGJ5IG1vbnRoIDxzbWFsbD5hdmcgJHtlc2Moc2hvcnQoYXZnKSl9PC9zbWFsbD48L2gzPiR7YmFycyhpdGVtcywgeyBhdmcsIGxhYmVsRXZlcnk6IDEgfSl9CiAgICAgIDxkaXYgY2xhc3M9ImxlZ2VuZCI-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tZW0yKSI-PC9pPlNwZW50PC9zcGFuPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLWJsdWUpIj48L2k-SW5jb21lPC9zcGFuPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLW11dGVkKSI-PC9pPkF2ZXJhZ2U8L3NwYW4-PC9kaXY-PC9kaXY-YDsKICB9IGVsc2UgewogICAgY29uc3QgaXRlbXMgPSBbXTsgZm9yIChsZXQgZCA9IG5ldyBEYXRlKGl2LnMpOyBkIDwgaXYuZSAmJiBpdGVtcy5sZW5ndGggPCA0MDA7IGQuc2V0RGF0ZShkLmdldERhdGUoKSArIDEpKSB7CiAgICAgIGNvbnN0IHMgPSBuZXcgRGF0ZShkKSwgZSA9IG5ldyBEYXRlKGQuZ2V0VGltZSgpICsgODY0ZTUpOyBpdGVtcy5wdXNoKHsgbGFiZWw6IGZtdERhdGUocywgeyBkYXk6ICdudW1lcmljJywgbW9udGg6ICdzaG9ydCcgfSksIHZhbHVlOiBzdW0oZXhwLmZpbHRlcih0ID0-IGluUmFuZ2UodCwgcywgZSkpKSB9KTsgfQogICAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPkRhaWx5IHNwZW5kaW5nIDxzbWFsbD4ke2l0ZW1zLmxlbmd0aH0gZGF5czwvc21hbGw-PC9oMz4ke2JhcnMoaXRlbXMsIHsgbGFiZWxFdmVyeTogTWF0aC5tYXgoMSwgTWF0aC5jZWlsKGl0ZW1zLmxlbmd0aCAvIDYpKSB9KX08L2Rpdj5gOwogIH0KICBodG1sICs9ICc8L2Rpdj48ZGl2Pic7CgogIC8vIEJyZWFrZG93bgogIGNvbnN0IGtleUZuID0geyBjYXRlZ29yeTogdCA9PiB0LmNhdGVnb3J5LCBtZXJjaGFudDogdCA9PiBoYXNNZXJjaGFudCh0KSA_IHQubWVyY2hhbnQgOiAnVW5rbm93bicsIGJhbms6IHQgPT4gdC5iYW5rIHx8ICdOb3Qgc2V0Jywgd2Vla2RheTogdCA9PiB0LmQudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgd2Vla2RheTogJ2xvbmcnIH0pIH1bSS5icmVha2Rvd25dOwogIGNvbnN0IGdyb3VwcyA9IGdyb3VwU3VtKGV4cCwga2V5Rm4pLnNsaWNlKDAsIEkuYnJlYWtkb3duID09PSAnbWVyY2hhbnQnID8gMTAgOiA1MCk7CiAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPkJyZWFrZG93bjwvaDM-PGRpdiBjbGFzcz0ic2VnIiBzdHlsZT0ibWFyZ2luLWJvdHRvbToxMnB4Ij4ke1snY2F0ZWdvcnknLCAnbWVyY2hhbnQnLCAnYmFuaycsICd3ZWVrZGF5J10ubWFwKHggPT4KICAgIGA8YnV0dG9uIGNsYXNzPSIke0kuYnJlYWtkb3duID09PSB4ID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5pbnMuYnJlYWtkb3duPScke3h9JztyZW5kZXIoKSI-JHt4WzBdLnRvVXBwZXJDYXNlKCkgKyB4LnNsaWNlKDEpfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2PgogICAgJHtJLmJyZWFrZG93biA9PT0gJ2NhdGVnb3J5JyAmJiBncm91cHMubGVuZ3RoID8gZG9udXQoZ3JvdXBzLm1hcCgoW2ssIHZdKSA9PiAoeyB2YWx1ZTogdiwgY29sb3I6IGNhdChrKS5jb2xvciB9KSksIHNwZW50LCAnU3BlbnQnKSA6ICcnfQogICAgJHtncm91cHMubGVuZ3RoID8gZ3JvdXBzLm1hcCgoW2ssIHZdKSA9PiB7IGNvbnN0IGMgPSBJLmJyZWFrZG93biA9PT0gJ2NhdGVnb3J5JyA_IGNhdChrKSA6IHsgbmFtZTogaywgaWNvbjogSS5icmVha2Rvd24gPT09ICdiYW5rJyA_ICfwn4-mJyA6IEkuYnJlYWtkb3duID09PSAnd2Vla2RheScgPyAn8J-ThScgOiAn8J-PqicsIGNvbG9yOiAnIzNCODJGNicgfTsKICAgICAgY29uc3QgcGN0ID0gc3BlbnQgPyB2IC8gc3BlbnQgOiAwLCBuID0gZXhwLmZpbHRlcih0ID0-IGtleUZuKHQpID09PSBrKS5sZW5ndGg7CiAgICAgIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiAke0kuYnJlYWtkb3duID09PSAnY2F0ZWdvcnknID8gYG9uY2xpY2s9IlMudHguY2F0PScke2VzYyhrKX0nO2dvKCd0cmFuc2FjdGlvbnMnKSJgIDogJyd9PiR7aWNvSFRNTChjLCAzNil9PGRpdiBjbGFzcz0ibWFpbiI-CiAgICAgICAgPGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj48c3BhbiBjbGFzcz0idCI-JHtlc2Moayl9PC9zcGFuPjxzcGFuIGNsYXNzPSJhbXQiPiR7ZXNjKG1vbmV5KHYpKX08L3NwYW4-PC9kaXY-CiAgICAgICAgPGRpdiBjbGFzcz0icHJvZ3Jlc3MiPjxpIHN0eWxlPSJ3aWR0aDoke01hdGgubWF4KDMsIHBjdCAqIDEwMCl9JTtiYWNrZ3JvdW5kOiR7Yy5jb2xvcn0iPjwvaT48L2Rpdj4KICAgICAgICA8ZGl2IGNsYXNzPSJzIiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj48c3Bhbj4ke259IHRyYW5zYWN0aW9uJHtuID09PSAxID8gJycgOiAncyd9PC9zcGFuPjxzcGFuPiR7TWF0aC5yb3VuZChwY3QgKiAxMDApfSU8L3NwYW4-PC9kaXY-PC9kaXY-PC9kaXY-YDsgfSkuam9pbignJykKICAgICAgOiAnPGRpdiBjbGFzcz0iZW1wdHkiPk5vIHNwZW5kaW5nIGluIHRoaXMgcGVyaW9kLjwvZGl2Pid9PC9kaXY-YDsKCiAgLy8gTW9udGhseSBzdW1tYXJ5CiAgY29uc3QgbW9udGhzID0ge307IGFsbC5mb3JFYWNoKHQgPT4geyBjb25zdCBrID0gZmlyc3RPZk1vbnRoKHQuZCkuZ2V0VGltZSgpOyBjb25zdCBtID0gbW9udGhzW2tdID0gbW9udGhzW2tdIHx8IHsgczogMCwgaTogMCwgbjogMCB9OyBtLm4rKzsgdC50eXBlID09PSAnaW5jb21lJyA_IG0uaSArPSB0LmFtb3VudCA6IG0ucyArPSB0LmFtb3VudDsgfSk7CiAgY29uc3QgbXMgPSBPYmplY3QuZW50cmllcyhtb250aHMpLnNvcnQoKGEsIGIpID0-IGJbMF0gLSBhWzBdKTsKICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-TW9udGhseSBzdW1tYXJ5IDxzbWFsbD5OZXQ8L3NtYWxsPjwvaDM-JHttcy5sZW5ndGggPyBtcy5tYXAoKFtrLCBtXSkgPT4geyBjb25zdCBkID0gbmV3IERhdGUoTnVtYmVyKGspKSwgbiA9IG0uaSAtIG0uczsKICAgIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJTLmlucy5zY29wZT0nbW9udGgnO1MuaW5zLmFuY2hvcj1uZXcgRGF0ZSgke2t9KTtyZW5kZXIoKSI-PGRpdiBjbGFzcz0iaWNvIiBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1lbVNvZnQpO2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtmb250LXNpemU6MTFweDtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0tZW0pIj4ke2QudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdzaG9ydCcgfSkudG9VcHBlckNhc2UoKX08c3BhbiBzdHlsZT0iY29sb3I6dmFyKC0tdGV4dCk7Zm9udC1zaXplOjExcHgiPiR7U3RyaW5nKGQuZ2V0RnVsbFllYXIoKSkuc2xpY2UoMil9PC9zcGFuPjwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJtYWluIj48ZGl2IGNsYXNzPSJ0Ij4ke2QudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdsb25nJywgeWVhcjogJ251bWVyaWMnIH0pfTwvZGl2PjxkaXYgY2xhc3M9InMiPlNwZW50ICR7ZXNjKG1vbmV5KG0ucykpfSDCtyBJbiAke2VzYyhtb25leShtLmkpKX08L2Rpdj48L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0iYW10ICR7biA-PSAwID8gJ3BvcycgOiAnbmVnJ30iPiR7biA-PSAwID8gJysnIDogJ-KIkid9JHtlc2MobW9uZXkoTWF0aC5hYnMobikpKX08L2Rpdj48L2Rpdj5gOyB9KS5qb2luKCcnKSA6ICc8ZGl2IGNsYXNzPSJlbXB0eSI-TW9udGhzIGFwcGVhciBhcyB0cmFuc2FjdGlvbnMgYXJlIHJlY29yZGVkLjwvZGl2Pid9PC9kaXY-YDsKICByZXR1cm4gaHRtbCArICc8L2Rpdj48L2Rpdj4nOwp9CmZ1bmN0aW9uIHNoaWZ0SW5zKG4pIHsgY29uc3QgYSA9IFMuaW5zLmFuY2hvcjsgUy5pbnMuYW5jaG9yID0gUy5pbnMuc2NvcGUgPT09ICd5ZWFyJyA_IG5ldyBEYXRlKGEuZ2V0RnVsbFllYXIoKSArIG4sIDAsIDEpIDogYWRkTW9udGhzKGEsIG4pOyByZW5kZXIoKTsgfQoKLy8gLS0tLS0tLS0tLSBCdWRnZXRzIC0tLS0tLS0tLS0KZnVuY3Rpb24gdmlld0J1ZGdldHMoKSB7CiAgY29uc3QgQiA9IFMuYnVkLCBidWRnZXRzID0gUy5kYXRhLmJ1ZGdldHMgfHwgW107CiAgaWYgKCFidWRnZXRzLmxlbmd0aCkgcmV0dXJuIGA8ZGl2IGNsYXNzPSJjYXJkIGVtcHR5Ij48ZGl2IGNsYXNzPSJlIj7wn46vPC9kaXY-PGI-U2V0IHlvdXIgZmlyc3QgYnVkZ2V0PC9iPjxwIGNsYXNzPSJzbWFsbCI-T3ZlcmFsbCBvciBwZXIgY2F0ZWdvcnkg4oCUIGRhaWx5LCB3ZWVrbHksIG1vbnRobHksIHllYXJseSBvciBhIGN1c3RvbSBkYXRlIHJhbmdlLiBZb3UncmUgYWxlcnRlZCBhdCB5b3VyIHdhcm5pbmcgbGV2ZWwgYW5kIHdoZW4gaXQncyB1c2VkIHVwLjwvcD4KICAgIDxidXR0b24gY2xhc3M9ImJ0biBwIiBvbmNsaWNrPSJlZGl0QnVkZ2V0KCkiPkFkZCBidWRnZXQ8L2J1dHRvbj48L2Rpdj5gOwogIGNvbnN0IHdoaWNoID0gQi53aW5kb3c7CiAgY29uc3QgbGlzdCA9IGJ1ZGdldHMubWFwKGIgPT4gKHsgYiwgczogYnVkZ2V0U3RhdHVzKGIsIHdoaWNoKSwgcDogYnVkZ2V0U3RhdHVzKGIsICdwcmV2aW91cycpIH0pKQogICAgLmZpbHRlcih4ID0-ICghQi5wZXJpb2QgfHwgeC5iLnBlcmlvZCA9PT0gQi5wZXJpb2QpICYmICghQi5zdGF0dXMgfHwgeC5zLmxldmVsID09PSBCLnN0YXR1cykpLnNvcnQoKGEsIGIpID0-IGIucy5yYXRpbyAtIGEucy5yYXRpbyk7CiAgY29uc3QgYmFzaXMgPSBsaXN0LnNvbWUoeCA9PiAheC5iLmNhdGVnb3J5KSA_IGxpc3QuZmlsdGVyKHggPT4gIXguYi5jYXRlZ29yeSkgOiBsaXN0OwogIGNvbnN0IGJ1ZGdldGVkID0gYmFzaXMucmVkdWNlKChhLCB4KSA9PiBhICsgTnVtYmVyKHguYi5saW1pdCksIDApLCBzcGVudCA9IGJhc2lzLnJlZHVjZSgoYSwgeCkgPT4gYSArIHgucy5zcGVudCwgMCk7CiAgY29uc3QgcmF0aW8gPSBidWRnZXRlZCA_IHNwZW50IC8gYnVkZ2V0ZWQgOiAwLCBjb2xvciA9IHJhdGlvID49IDEgPyAndmFyKC0tZGFuZ2VyKScgOiByYXRpbyA-PSAwLjggPyAndmFyKC0td2FybiknIDogJ3ZhcigtLWVtMiknOwogIGNvbnN0IHBlcmlvZHMgPSBbLi4ubmV3IFNldChidWRnZXRzLm1hcChiID0-IGIucGVyaW9kKSldOwogIGxldCBodG1sID0gYDxkaXYgY2xhc3M9InNlZyI-JHtbWydjdXJyZW50JywgJ1RoaXMgcGVyaW9kJ10sIFsncHJldmlvdXMnLCAnUHJldmlvdXMgcGVyaW9kJ11dLm1hcCgoW2ssIGxdKSA9PiBgPGJ1dHRvbiBjbGFzcz0iJHt3aGljaCA9PT0gayA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMuYnVkLndpbmRvdz0nJHtrfSc7cmVuZGVyKCkiPiR7bH08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4KICAgIDxkaXYgY2xhc3M9InNjcm9sbHgiIHN0eWxlPSJtYXJnaW46MTJweCAwIDE2cHgiPgogICAgICA8YnV0dG9uIGNsYXNzPSJjaGlwICR7IUIucGVyaW9kID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5idWQucGVyaW9kPScnO3JlbmRlcigpIj5BbGw8L2J1dHRvbj4KICAgICAgJHtwZXJpb2RzLm1hcChwID0-IGA8YnV0dG9uIGNsYXNzPSJjaGlwICR7Qi5wZXJpb2QgPT09IHAgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmJ1ZC5wZXJpb2Q9JyR7cH0nO3JlbmRlcigpIj4ke3BlcmlvZExhYmVsKHsgcGVyaW9kOiBwIH0pfTwvYnV0dG9uPmApLmpvaW4oJycpfQogICAgICA8c3BhbiBzdHlsZT0id2lkdGg6MXB4O2JhY2tncm91bmQ6dmFyKC0tc3Ryb2tlKSI-PC9zcGFuPgogICAgICAke1tbJ292ZXInLCAn4pqg77iPIE92ZXInXSwgWyd3YXJuJywgJ-KXjyBOZWFyIGxpbWl0J10sIFsnb2snLCAn4pyTIE9uIHRyYWNrJ11dLm1hcCgoW2ssIGxdKSA9PiBgPGJ1dHRvbiBjbGFzcz0iY2hpcCAke0Iuc3RhdHVzID09PSBrID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5idWQuc3RhdHVzPVMuYnVkLnN0YXR1cz09PScke2t9Jz8nJzonJHtrfSc7cmVuZGVyKCkiPiR7bH08L2J1dHRvbj5gKS5qb2luKCcnKX0KICAgIDwvZGl2PgogICAgPGRpdiBjbGFzcz0iY29scyI-PGRpdj48ZGl2IGNsYXNzPSJjYXJkIj48ZGl2IHN0eWxlPSJkaXNwbGF5OmZsZXg7Z2FwOjE2cHg7YWxpZ24taXRlbXM6Y2VudGVyIj4ke3JpbmcocmF0aW8sIGNvbG9yKX0KICAgICAgPGRpdj48ZGl2IGNsYXNzPSJtdXRlZCBzbWFsbCI-JHt3aGljaCA9PT0gJ2N1cnJlbnQnID8gJ0J1ZGdldCB2cyBhY3R1YWwnIDogJ1ByZXZpb3VzIHBlcmlvZCd9PC9kaXY-PGRpdiBzdHlsZT0iZm9udC1zaXplOjI0cHg7Zm9udC13ZWlnaHQ6ODAwIj4ke2VzYyhtb25leShzcGVudCkpfTwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCI-b2YgJHtlc2MobW9uZXkoYnVkZ2V0ZWQpKX0gYnVkZ2V0ZWQ8L2Rpdj48L2Rpdj48L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0iZ3JpZDIiIHN0eWxlPSJtYXJnaW4tdG9wOjE0cHgiPgogICAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPiR7YnVkZ2V0ZWQgLSBzcGVudCA-PSAwID8gJ1JlbWFpbmluZycgOiAnT3ZlciBieSd9PC9zcGFuPjxiIGNsYXNzPSIke2J1ZGdldGVkIC0gc3BlbnQgPj0gMCA_ICdwb3MnIDogJ25lZyd9Ij4ke2VzYyhtb25leShNYXRoLmFicyhidWRnZXRlZCAtIHNwZW50KSkpfTwvYj48L2Rpdj4KICAgICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj5CdWRnZXRzPC9zcGFuPjxiPiR7bGlzdC5sZW5ndGh9PC9iPjwvZGl2PgogICAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPk5lYXIgbGltaXQ8L3NwYW4-PGIgY2xhc3M9IiR7bGlzdC5zb21lKHggPT4geC5zLmxldmVsID09PSAnd2FybicpID8gJ3dhcm4nIDogJyd9Ij4ke2xpc3QuZmlsdGVyKHggPT4geC5zLmxldmVsID09PSAnd2FybicpLmxlbmd0aH08L2I-PC9kaXY-CiAgICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-T3Zlcjwvc3Bhbj48YiBjbGFzcz0iJHtsaXN0LnNvbWUoeCA9PiB4LnMubGV2ZWwgPT09ICdvdmVyJykgPyAnbmVnJyA6ICcnfSI-JHtsaXN0LmZpbHRlcih4ID0-IHgucy5sZXZlbCA9PT0gJ292ZXInKS5sZW5ndGh9PC9iPjwvZGl2PjwvZGl2PjwvZGl2PmA7CiAgY29uc3QgY2hhcnRJdGVtcyA9IChsaXN0LmZpbHRlcih4ID0-IHguYi5jYXRlZ29yeSkubGVuZ3RoID8gbGlzdC5maWx0ZXIoeCA9PiB4LmIuY2F0ZWdvcnkpIDogbGlzdCkuc2xpY2UoMCwgOCkKICAgIC5tYXAoeCA9PiAoeyBsYWJlbDogeC5iLmNhdGVnb3J5ID8gY2F0KHguYi5jYXRlZ29yeSkuc2hvcnQgOiAnT3ZlcmFsbCcsIHZhbHVlOiBOdW1iZXIoeC5iLmxpbWl0KSwgdmFsdWUyOiB4LnMuc3BlbnQsIGNvbG9yOiBsZXZlbENvbG9yKHgucy5sZXZlbCkgfSkpOwogIGlmIChjaGFydEl0ZW1zLmxlbmd0aCkgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPkJ1ZGdldCB2cyBhY3R1YWwgPHNtYWxsPiR7d2hpY2ggPT09ICdjdXJyZW50JyA_ICdUaGlzIHBlcmlvZCcgOiAnUHJldmlvdXMnfTwvc21hbGw-PC9oMz4ke2JhcnMoY2hhcnRJdGVtcywgeyBwYWlyOiB0cnVlIH0pfQogICAgPGRpdiBjbGFzcz0ibGVnZW5kIj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1tdXRlZCk7b3BhY2l0eTouNCI-PC9pPkJ1ZGdldDwvc3Bhbj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1lbTIpIj48L2k-QWN0dWFsPC9zcGFuPjwvZGl2PjwvZGl2PmA7CiAgaHRtbCArPSBgPC9kaXY-PGRpdj48ZGl2IGNsYXNzPSJjYXJkIj48aDM-QnVkZ2V0cyA8YnV0dG9uIGNsYXNzPSJidG4gcCIgc3R5bGU9InBhZGRpbmc6N3B4IDEycHgiIG9uY2xpY2s9ImVkaXRCdWRnZXQoKSI-KyBBZGQ8L2J1dHRvbj48L2gzPiR7bGlzdC5sZW5ndGggPyBsaXN0Lm1hcCh4ID0-IHsKICAgIGNvbnN0IGMgPSB4LmIuY2F0ZWdvcnkgPyBjYXQoeC5iLmNhdGVnb3J5KSA6IHsgbmFtZTogJ092ZXJhbGwnLCBpY29uOiAn8J-OrycsIGNvbG9yOiAnIzEwQjk4MScgfTsgY29uc3QgZCA9IHgucC5zcGVudCA_ICh4LnMuc3BlbnQgLSB4LnAuc3BlbnQpIC8geC5wLnNwZW50IDogbnVsbDsKICAgIGNvbnN0IHRpbWVMZWZ0ID0gKCgpID0-IHsgY29uc3QgbXMgPSB4LnMuaXYuZSAtIERhdGUubm93KCk7IGlmIChtcyA8PSAwKSByZXR1cm4gJ0VuZGVkJzsgaWYgKHgucy5pdi5zID4gRGF0ZS5ub3coKSkgcmV0dXJuICdOb3Qgc3RhcnRlZCc7IGNvbnN0IGRkID0gTWF0aC5jZWlsKG1zIC8gODY0ZTUpOyByZXR1cm4gZGQgPD0gMSA_ICdSZXNldHMgdG9tb3Jyb3cnIDogZGQgKyAnIGRheXMgbGVmdCc7IH0pKCk7CiAgICByZXR1cm4gYDxkaXYgY2xhc3M9InJvdyIgb25jbGljaz0iZWRpdEJ1ZGdldCgnJHt4LmIuaWR9JykiPiR7aWNvSFRNTChjLCA0MCl9PGRpdiBjbGFzcz0ibWFpbiI-CiAgICAgIDxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjtnYXA6OHB4Ij48c3BhbiBjbGFzcz0idCI-JHtlc2MoeC5iLmNhdGVnb3J5ID8gYy5zaG9ydCA6ICdPdmVyYWxsJyl9IDxzcGFuIGNsYXNzPSJwaWxsIHRpbnkiPiR7ZXNjKHBlcmlvZExhYmVsKHguYikpfTwvc3Bhbj48L3NwYW4-CiAgICAgICAgPHNwYW4gY2xhc3M9ImFtdCI-JHtlc2Moc2hvcnQoeC5zLnNwZW50KSl9IC8gJHtOdW1iZXIoeC5iLmxpbWl0KS50b0xvY2FsZVN0cmluZygpfTwvc3Bhbj48L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0icHJvZ3Jlc3MiPjxpIHN0eWxlPSJ3aWR0aDoke01hdGgubWF4KDMsIE1hdGgubWluKDEwMCwgeC5zLnJhdGlvICogMTAwKSl9JTtiYWNrZ3JvdW5kOiR7bGV2ZWxDb2xvcih4LnMubGV2ZWwpfSI-PC9pPjwvZGl2PgogICAgICA8ZGl2IGNsYXNzPSJzIiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2dhcDo4cHgiPjxzcGFuIHN0eWxlPSJjb2xvcjoke3gucy5sZXZlbCA9PT0gJ29rJyA_ICdpbmhlcml0JyA6IGxldmVsQ29sb3IoeC5zLmxldmVsKX0iPiR7eC5zLmxlZnQgPj0gMCA_IGVzYyhzaG9ydCh4LnMubGVmdCkpICsgJyBsZWZ0JyA6ICdPdmVyIGJ5ICcgKyBlc2Moc2hvcnQoLXgucy5sZWZ0KSl9PC9zcGFuPgogICAgICAgIDxzcGFuPiR7d2hpY2ggPT09ICdjdXJyZW50JyAmJiBkICE9PSBudWxsID8gYDxzcGFuIHN0eWxlPSJjb2xvcjoke2QgPiAwLjA1ID8gJ3ZhcigtLWRhbmdlciknIDogJ3ZhcigtLWVtKSd9Ij4ke2QgPj0gMCA_ICfilrInIDogJ-KWvCd9ICR7TWF0aC5taW4oOTk5LCBNYXRoLnJvdW5kKE1hdGguYWJzKGQpICogMTAwKSl9JSB2cyBsYXN0PC9zcGFuPiDCtyBgIDogJyd9JHt0aW1lTGVmdH08L3NwYW4-PC9kaXY-PC9kaXY-PC9kaXY-YDsgfSkuam9pbignJykKICAgIDogJzxkaXYgY2xhc3M9ImVtcHR5Ij5ObyBidWRnZXRzIG1hdGNoIHRoZSBmaWx0ZXJzLjwvZGl2Pid9PC9kaXY-PC9kaXY-PC9kaXY-YDsKICByZXR1cm4gaHRtbDsKfQoKLy8gLS0tLS0tLS0tLSBTZXR0aW5ncyAtLS0tLS0tLS0tCmZ1bmN0aW9uIHZpZXdTZXR0aW5ncygpIHsKICBjb25zdCB1cmwgPSBTLmRhdGEudXJsIHx8ICcoZGVwbG95IHRoZSB3ZWIgYXBwIHRvIGdldCBpdHMgVVJMKSc7CiAgY29uc3QgY3VycyA9IFsnQkhEJywgJ0tXRCcsICdTQVInLCAnQUVEJywgJ1FBUicsICdPTVInLCAnVVNEJywgJ0VVUicsICdHQlAnLCAnSU5SJywgJ1BLUiddOwogIHJldHVybiBgPGRpdiBjbGFzcz0iY29scyI-PGRpdj4KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-UHJlZmVyZW5jZXM8L2gzPjxsYWJlbCBjbGFzcz0ibCI-TWFpbiBjdXJyZW5jeTwvbGFiZWw-CiAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0ic2V0Q3VycmVuY3kodGhpcy52YWx1ZSkiPiR7Y3Vycy5tYXAoYyA9PiBgPG9wdGlvbiAke1MuZGF0YS5jdXJyZW5jeSA9PT0gYyA_ICdzZWxlY3RlZCcgOiAnJ30-JHtjfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PjwvZGl2PgogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5QSU4gbG9jayA8c21hbGw-JHtQSU5fT04gPyAnT24nIDogJ09mZid9PC9zbWFsbD48L2gzPgogICAgPGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjEwcHgiPiR7UElOX09OID8gJ1RoZSB3ZWIgYXBwIGFza3MgZm9yIHlvdXIgUElOIHdoZW4gb3BlbmVkIGFuZCBhZnRlciA1IG1pbnV0ZXMgYXdheS4nIDogJ0FzayBmb3IgYSBQSU4gYmVmb3JlIHNob3dpbmcgeW91ciBkYXRhLCBvbiBhbnkgZGV2aWNlIHlvdSBvcGVuIHRoaXMgbGluayBvbi4nfTwvZGl2PgogICAgJHtQSU5fT04gPyAnPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJwaW5Gb3JtKFwnY2hhbmdlXCcpIj5DaGFuZ2UgUElOPC9idXR0b24-IDxidXR0b24gY2xhc3M9ImJ0biIgb25jbGljaz0ibG9ja05vdygpIj7wn5SSIExvY2sgbm93PC9idXR0b24-IDxidXR0b24gY2xhc3M9ImJ0biBkIiBvbmNsaWNrPSJwaW5Gb3JtKFwnb2ZmXCcpIj5UdXJuIG9mZjwvYnV0dG9uPicKICAgICAgOiAnPGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9InBpbkZvcm0oXCdzZXRcJykiPvCflJIgU2V0IGEgUElOPC9idXR0b24-J308L2Rpdj4KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-Q2F0ZWdvcmllcyA8YnV0dG9uIGNsYXNzPSJidG4gcCIgc3R5bGU9InBhZGRpbmc6N3B4IDEycHgiIG9uY2xpY2s9Im5ld0NhdGVnb3J5KCkiPisgQWRkPC9idXR0b24-PC9oMz4KICAgICR7KFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5sZW5ndGggPyBTLmRhdGEuY2F0ZWdvcmllcy5tYXAoYyA9PiBgPGRpdiBjbGFzcz0icm93IiBzdHlsZT0iY3Vyc29yOmRlZmF1bHQiPiR7aWNvSFRNTCh7IGljb246IGMuaWNvbiwgY29sb3I6IGMuY29sb3IgfSwgMzYpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9PC9kaXY-PC9kaXY-CiAgICAgIDxidXR0b24gY2xhc3M9ImJ0biBkIiBvbmNsaWNrPSJkZWxDYXRlZ29yeSgnJHtlc2MoYy5uYW1lKX0nKSI-RGVsZXRlPC9idXR0b24-PC9kaXY-YCkuam9pbignJykgOiAnPGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiPkJ1aWx0LWluIGNhdGVnb3JpZXMgYXJlIGFsd2F5cyBhdmFpbGFibGUuIEFkZCB5b3VyIG93biBoZXJlLjwvZGl2Pid9PC9kaXY-CiAgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPkRhdGE8L2gzPjxkaXYgY2xhc3M9InNtYWxsIG11dGVkIiBzdHlsZT0ibWFyZ2luLWJvdHRvbToxMHB4Ij5FdmVyeXRoaW5nIGxpdmVzIGluIHlvdXIgR29vZ2xlIFNoZWV0ICh0YWJzOiBUcmFuc2FjdGlvbnMsIEJ1ZGdldHMsIENhdGVnb3JpZXMpLjwvZGl2PgogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJleHBvcnRDc3YoKSI-4qyH77iPIEV4cG9ydCBDU1Y8L2J1dHRvbj4gPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJsb2FkKCkiPuKGuyBSZWZyZXNoPC9idXR0b24-PC9kaXY-CiAgPC9kaXY-PGRpdj4KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-aVBob25lIFNob3J0Y3V0PC9oMz4KICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5BY3Rpb246IDxiPkdldCBDb250ZW50cyBvZiBVUkw8L2I-IMK3IE1ldGhvZCA8Yj5QT1NUPC9iPiDCtyBSZXF1ZXN0IEJvZHkgPGI-SlNPTjwvYj48L2Rpdj4KICAgIDxsYWJlbCBjbGFzcz0ibCI-VVJMPC9sYWJlbD48ZGl2IGNsYXNzPSJjb2RlIj4ke2VzYyh1cmwpfTwvZGl2PgogICAgPGxhYmVsIGNsYXNzPSJsIj5KU09OIGZpZWxkcyAoYmFuayBTTVMpPC9sYWJlbD4KICAgIDxkaXYgY2xhc3M9ImNvZGUiPmsgPSAke2VzYyhLRVkpfTxicj50ZXh0ID0gU2hvcnRjdXQgSW5wdXQg4oC6IE1lc3NhZ2U8YnI-c2VuZGVyID0gU2hvcnRjdXQgSW5wdXQg4oC6IFNlbmRlcjxicj5iYW5rID0gKG9wdGlvbmFsIGxhYmVsLCBlLmcuIEtGSCk8YnI-cmVjb3JkQXMgPSBleHBlbnNlIHwgYXV0bzwvZGl2PgogICAgPGxhYmVsIGNsYXNzPSJsIj5KU09OIGZpZWxkcyAoQXBwbGUgUGF5IC8gV2FsbGV0KTwvbGFiZWw-CiAgICA8ZGl2IGNsYXNzPSJjb2RlIj5rID0gJHtlc2MoS0VZKX08YnI-a2luZCA9IHdhbGxldDxicj5hbW91bnQgPSBTaG9ydGN1dCBJbnB1dCDigLogQW1vdW50PGJyPm1lcmNoYW50ID0gU2hvcnRjdXQgSW5wdXQg4oC6IE1lcmNoYW50PGJyPmNhcmQgPSBTaG9ydGN1dCBJbnB1dCDigLogTmFtZTwvZGl2PgogICAgPGRpdiBjbGFzcz0idGlueSBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-S2VlcCB0aGlzIGtleSBwcml2YXRlIOKAlCBhbnlvbmUgd2l0aCBpdCBjYW4gYWRkIGVudHJpZXMuPC9kaXY-PC9kaXY-CiAgPC9kaXY-PC9kaXY-YDsKfQphc3luYyBmdW5jdGlvbiBzZXRDdXJyZW5jeShjKSB7IGF3YWl0IGNhbGwoJ2FwaV9zZXRDdXJyZW5jeScsIGMpOyBTLmRhdGEuY3VycmVuY3kgPSBjOyB0b2FzdCgnTWFpbiBjdXJyZW5jeTogJyArIGMpOyByZW5kZXIoKTsgfQpmdW5jdGlvbiBleHBvcnRDc3YoKSB7CiAgY29uc3QgY29scyA9IFsnZGF0ZScsICd0eXBlJywgJ2NhdGVnb3J5JywgJ21lcmNoYW50JywgJ2Ftb3VudCcsICdjdXJyZW5jeScsICdiYW5rJywgJ2FjY291bnQnLCAnc291cmNlJywgJ25vdGUnLCAncmF3J107CiAgY29uc3QgY3N2ID0gW2NvbHMuam9pbignLCcpXS5jb25jYXQoUy5kYXRhLnRyYW5zYWN0aW9ucy5tYXAodCA9PiBjb2xzLm1hcChjID0-IGAiJHtTdHJpbmcodFtjXSA_PyAnJykucmVwbGFjZSgvIi9nLCAnIiInKX0iYCkuam9pbignLCcpKSkuam9pbignXG4nKTsKICBjb25zdCBhID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYScpOyBhLmhyZWYgPSBVUkwuY3JlYXRlT2JqZWN0VVJMKG5ldyBCbG9iKFtjc3ZdLCB7IHR5cGU6ICd0ZXh0L2NzdicgfSkpOyBhLmRvd25sb2FkID0gJ3BvY2tldC1wdWxzZS5jc3YnOyBhLmNsaWNrKCk7Cn0KCi8vIC0tLS0tLS0tLS0gTW9kYWxzIC0tLS0tLS0tLS0KZnVuY3Rpb24gb3Blbk1vZGFsKGh0bWwpIHsgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoZWV0JykuaW5uZXJIVE1MID0gaHRtbDsgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsJykuY2xhc3NMaXN0LmFkZCgnb24nKTsgfQpmdW5jdGlvbiBjbG9zZU1vZGFsKCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5jbGFzc0xpc3QucmVtb3ZlKCdvbicpOyB9CmRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZSA9PiB7IGlmIChlLnRhcmdldC5pZCA9PT0gJ21vZGFsJykgY2xvc2VNb2RhbCgpOyB9KTsKZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FkZEJ0bicpLm9uY2xpY2sgPSAoKSA9PiB7CiAgaWYgKFMudGFiID09PSAnYnVkZ2V0cycpIHJldHVybiBlZGl0QnVkZ2V0KCk7CiAgb3Blbk1vZGFsKGA8aDI-QWRkIDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-CiAgICA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbi10b3A6MTJweCI-PGJ1dHRvbiBjbGFzcz0iYnRuIiBzdHlsZT0icGFkZGluZzoxOHB4IiBvbmNsaWNrPSJlZGl0VHgoKSI-4pyN77iPPGJyPkFkZCBtYW51YWxseTwvYnV0dG9uPgogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIiBzdHlsZT0icGFkZGluZzoxOHB4IiBvbmNsaWNrPSJwYXN0ZVNtcygpIj7wn5OLPGJyPlBhc3RlIGJhbmsgU01TPC9idXR0b24-PC9kaXY-YCk7Cn07CgpsZXQgRiA9IG51bGw7CmZ1bmN0aW9uIGVkaXRUeChpZCkgewogIGNvbnN0IHQgPSBpZCA_IFMuZGF0YS50cmFuc2FjdGlvbnMuZmluZCh4ID0-IHguaWQgPT09IGlkKSA6IG51bGw7CiAgRiA9IHQgPyBPYmplY3QuYXNzaWduKHt9LCB0LCB7IGRhdGU6IGxvY2FsSW5wdXQobmV3IERhdGUodC5kYXRlKSksIGFtb3VudDogTnVtYmVyKHQuYW1vdW50KS50b0ZpeGVkKGRlYyh0LmN1cnJlbmN5KSkgfSkKICAgICAgICA6IHsgdHlwZTogJ2V4cGVuc2UnLCBhbW91bnQ6ICcnLCBjdXJyZW5jeTogUy5kYXRhLmN1cnJlbmN5LCBjYXRlZ29yeTogJ090aGVyJywgbWVyY2hhbnQ6ICcnLCBiYW5rOiAnJywgYWNjb3VudDogJycsIG5vdGU6ICcnLCBkYXRlOiBsb2NhbElucHV0KG5ldyBEYXRlKCkpLCBzb3VyY2U6ICdtYW51YWwnLCByYXc6ICcnLCBwaG90bzogJycgfTsKICBpZiAoRi5tZXJjaGFudCA9PT0gJ1Vua25vd24nKSBGLm1lcmNoYW50ID0gJyc7CiAgRi5yZW1lbWJlciA9IHRydWU7CiAgZHJhd0VkaXQoKTsKfQpmdW5jdGlvbiBsb2NhbElucHV0KGQpIHsgY29uc3QgcCA9IG4gPT4gU3RyaW5nKG4pLnBhZFN0YXJ0KDIsICcwJyk7IHJldHVybiBgJHtkLmdldEZ1bGxZZWFyKCl9LSR7cChkLmdldE1vbnRoKCkgKyAxKX0tJHtwKGQuZ2V0RGF0ZSgpKX1UJHtwKGQuZ2V0SG91cnMoKSl9OiR7cChkLmdldE1pbnV0ZXMoKSl9YDsgfQpmdW5jdGlvbiBkcmF3RWRpdCgpIHsKICBjb25zdCBjYXRzID0gYWxsQ2F0cygpLmZpbHRlcihjID0-IEYudHlwZSA9PT0gJ2luY29tZScgfHwgYy5uYW1lICE9PSAnSW5jb21lJyk7CiAgb3Blbk1vZGFsKGA8aDI-JHtGLmlkID8gJ0VkaXQnIDogRi50eXBlID09PSAnaW5jb21lJyA_ICdOZXcgaW5jb21lJyA6ICdOZXcgZXhwZW5zZSd9IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-CiAgICAke0YuaWQgPyAnJyA6IGA8YnV0dG9uIGNsYXNzPSJidG4iIHN0eWxlPSJ3aWR0aDoxMDAlO21hcmdpbi10b3A6OHB4IiBvbmNsaWNrPSJwYXN0ZVNtcyh0cnVlKSI-8J-TiyBGaWxsIGZyb20gYSBiYW5rIFNNUzwvYnV0dG9uPmB9CiAgICA8ZGl2IGNsYXNzPSJzZWciIHN0eWxlPSJtYXJnaW4tdG9wOjE0cHgiPiR7WydleHBlbnNlJywgJ2luY29tZScsICd0cmFuc2ZlciddLm1hcCh4ID0-IGA8YnV0dG9uIGNsYXNzPSIke0YudHlwZSA9PT0geCA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IkYudHlwZT0nJHt4fSc7JHt4ID09PSAndHJhbnNmZXInID8gIkYuY2F0ZWdvcnk9J1RyYW5zZmVycyc7IiA6ICcnfWRyYXdFZGl0KCkiPiR7eyBleHBlbnNlOiAnRXhwZW5zZScsIGluY29tZTogJ0luY29tZScsIHRyYW5zZmVyOiAnVHJhbnNmZXInIH1beF19PC9idXR0b24-YCkuam9pbignJyl9PC9kaXY-CiAgICAke0YudHlwZSA9PT0gJ3RyYW5zZmVyJyA_ICc8ZGl2IGNsYXNzPSJ0aW55IG11dGVkIiBzdHlsZT0ibWFyZ2luLXRvcDo2cHg7dGV4dC1hbGlnbjpjZW50ZXIiPk1vbmV5IG1vdmVkIGJldHdlZW4geW91ciBvd24gYWNjb3VudHMg4oCTIG5vdCBjb3VudGVkIGFzIGluY29tZSBvciBleHBlbnNlLjwvZGl2PicgOiAnJ30KICAgIDxkaXYgY2xhc3M9ImFtb3VudCI-PHNlbGVjdCBjbGFzcz0iZiIgc3R5bGU9IndpZHRoOmF1dG8iIG9uY2hhbmdlPSJGLmN1cnJlbmN5PXRoaXMudmFsdWUiPiR7WydCSEQnLCAnS1dEJywgJ1NBUicsICdBRUQnLCAnUUFSJywgJ09NUicsICdVU0QnLCAnRVVSJywgJ0dCUCcsICdJTlInXS5tYXAoYyA9PiBgPG9wdGlvbiAke0YuY3VycmVuY3kgPT09IGMgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Y308L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD4KICAgICAgPGlucHV0IGlkPSJhbXQiIGlucHV0bW9kZT0iZGVjaW1hbCIgcGxhY2Vob2xkZXI9IjAiIHZhbHVlPSIke0YuYW1vdW50fSIgb25pbnB1dD0iRi5hbW91bnQ9dGhpcy52YWx1ZSIgY2xhc3M9IiR7Ri50eXBlID09PSAnaW5jb21lJyA_ICdwb3MnIDogJyd9Ij48L2Rpdj4KICAgIDxsYWJlbCBjbGFzcz0ibCI-Q2F0ZWdvcnk8L2xhYmVsPjxkaXYgY2xhc3M9ImNhdGdyaWQiPiR7Y2F0cy5tYXAoYyA9PiBgPGJ1dHRvbiBjbGFzcz0iY2F0ICR7Ri5jYXRlZ29yeSA9PT0gYy5uYW1lID8gJ29uJyA6ICcnfSIgb25jbGljaz0iRi5jYXRlZ29yeT0nJHtlc2MoYy5uYW1lKX0nO2RyYXdFZGl0KCkiPiR7aWNvSFRNTChjKX0ke2VzYyhjLnNob3J0KX08L2J1dHRvbj5gKS5qb2luKCcnKX0KICAgICAgPGJ1dHRvbiBjbGFzcz0iY2F0IiBvbmNsaWNrPSJuZXdDYXRlZ29yeSh0cnVlKSI-PGRpdiBjbGFzcz0iaWNvIiBzdHlsZT0iYm9yZGVyOjEuNXB4IGRhc2hlZCB2YXIoLS1lbTIpO2NvbG9yOnZhcigtLWVtKSI-77yLPC9kaXY-TmV3PC9idXR0b24-PC9kaXY-CiAgICA8bGFiZWwgY2xhc3M9ImwiPk1lcmNoYW50IChvcHRpb25hbCk8L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgdmFsdWU9IiR7ZXNjKEYubWVyY2hhbnQpfSIgb25pbnB1dD0iRi5tZXJjaGFudD10aGlzLnZhbHVlIj4KICAgIDxkaXYgY2xhc3M9ImdyaWQyIj48ZGl2PjxsYWJlbCBjbGFzcz0ibCI-QmFuayAvIGFjY291bnQ8L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgdmFsdWU9IiR7ZXNjKEYuYmFuayl9IiBvbmlucHV0PSJGLmJhbms9dGhpcy52YWx1ZSI-PC9kaXY-CiAgICAgIDxkaXY-PGxhYmVsIGNsYXNzPSJsIj5DYXJkIGxhc3QgNDwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiBpbnB1dG1vZGU9Im51bWVyaWMiIG1heGxlbmd0aD0iNCIgdmFsdWU9IiR7ZXNjKEYuYWNjb3VudCl9IiBvbmlucHV0PSJGLmFjY291bnQ9dGhpcy52YWx1ZSI-PC9kaXY-PC9kaXY-CiAgICA8bGFiZWwgY2xhc3M9ImwiPkRhdGUgJiB0aW1lPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGV0aW1lLWxvY2FsIiB2YWx1ZT0iJHtGLmRhdGV9IiBvbmNoYW5nZT0iRi5kYXRlPXRoaXMudmFsdWUiPgogICAgPGxhYmVsIGNsYXNzPSJsIj5Ob3RlPC9sYWJlbD48dGV4dGFyZWEgY2xhc3M9ImYiIHJvd3M9IjIiIG9uaW5wdXQ9IkYubm90ZT10aGlzLnZhbHVlIj4ke2VzYyhGLm5vdGUpfTwvdGV4dGFyZWE-CiAgICA8bGFiZWwgY2xhc3M9ImwiPkF0dGFjaG1lbnQ8L2xhYmVsPiR7Ri5waG90byA_IGA8ZGl2IHN0eWxlPSJkaXNwbGF5OmZsZXg7Z2FwOjEwcHg7YWxpZ24taXRlbXM6Y2VudGVyIj48YSBjbGFzcz0iYnRuIiBocmVmPSIke2VzYyhGLnBob3RvKX0iIHRhcmdldD0iX2JsYW5rIj7wn5OOIFZpZXcgcGhvdG88L2E-PGJ1dHRvbiBjbGFzcz0iYnRuIGQiIG9uY2xpY2s9IkYucGhvdG89Jyc7ZHJhd0VkaXQoKSI-UmVtb3ZlPC9idXR0b24-PC9kaXY-YAogICAgICA6IGA8aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImZpbGUiIGFjY2VwdD0iaW1hZ2UvKiIgb25jaGFuZ2U9InVwbG9hZFBob3RvKHRoaXMuZmlsZXNbMF0pIj5gfQogICAgJHtGLm1lcmNoYW50ICYmIEYudHlwZSA9PT0gJ2V4cGVuc2UnID8gYDxsYWJlbCBjbGFzcz0ic21hbGwiIHN0eWxlPSJkaXNwbGF5OmZsZXg7Z2FwOjhweDthbGlnbi1pdGVtczpjZW50ZXI7bWFyZ2luLXRvcDoxMnB4Ij48aW5wdXQgdHlwZT0iY2hlY2tib3giICR7Ri5yZW1lbWJlciA_ICdjaGVja2VkJyA6ICcnfSBvbmNoYW5nZT0iRi5yZW1lbWJlcj10aGlzLmNoZWNrZWQiPiBBbHdheXMgdXNlIHRoaXMgY2F0ZWdvcnkgZm9yIOKAnCR7ZXNjKEYubWVyY2hhbnQpfeKAnTwvbGFiZWw-YCA6ICcnfQogICAgJHtGLnJhdyA_IGA8bGFiZWwgY2xhc3M9ImwiPk9yaWdpbmFsIG1lc3NhZ2U8L2xhYmVsPjxkaXYgY2xhc3M9InJhdyI-JHtlc2MoRi5yYXcpfTwvZGl2PmAgOiAnJ30KICAgIDxkaXYgY2xhc3M9ImJ0bnMiPiR7Ri5pZCA_IGA8YnV0dG9uIGNsYXNzPSJidG4gZCIgb25jbGljaz0iZGVsVHgoKSI-RGVsZXRlPC9idXR0b24-YCA6ICcnfTxidXR0b24gY2xhc3M9ImJ0biBwIiBpZD0ic2F2ZUJ0biIgb25jbGljaz0ic2F2ZVR4KCkiPlNhdmU8L2J1dHRvbj48L2Rpdj5gKTsKICBpZiAoIUYuaWQgJiYgIUYuYW1vdW50KSBzZXRUaW1lb3V0KCgpID0-IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbXQnKS5mb2N1cygpLCA1MCk7Cn0KYXN5bmMgZnVuY3Rpb24gdXBsb2FkUGhvdG8oZmlsZSkgewogIGlmICghZmlsZSkgcmV0dXJuOwogIHRvYXN0KCdVcGxvYWRpbmfigKYnKTsKICBjb25zdCBiNjQgPSBhd2FpdCBuZXcgUHJvbWlzZShyID0-IHsgY29uc3QgZnIgPSBuZXcgRmlsZVJlYWRlcigpOyBmci5vbmxvYWQgPSAoKSA9PiByKFN0cmluZyhmci5yZXN1bHQpLnNwbGl0KCcsJylbMV0pOyBmci5yZWFkQXNEYXRhVVJMKGZpbGUpOyB9KTsKICB0cnkgeyBGLnBob3RvID0gYXdhaXQgY2FsbCgnYXBpX3VwbG9hZFBob3RvJywgYjY0LCBmaWxlLnR5cGUsIGZpbGUubmFtZSk7IHRvYXN0KCdQaG90byBhdHRhY2hlZCcpOyBkcmF3RWRpdCgpOyB9IGNhdGNoIChlKSB7IHRvYXN0KGUubWVzc2FnZSB8fCAnVXBsb2FkIGZhaWxlZCcpOyB9Cn0KYXN5bmMgZnVuY3Rpb24gc2F2ZVR4KCkgewogIGNvbnN0IGJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzYXZlQnRuJyk7IGJ0bi5kaXNhYmxlZCA9IHRydWU7IGJ0bi50ZXh0Q29udGVudCA9ICdTYXZpbmfigKYnOwogIHRyeSB7CiAgICBjb25zdCBlID0gT2JqZWN0LmFzc2lnbih7fSwgRiwgeyBkYXRlOiBuZXcgRGF0ZShGLmRhdGUpLnRvSVNPU3RyaW5nKCksIHJlbWVtYmVyQ2F0ZWdvcnk6IEYucmVtZW1iZXIgfSk7CiAgICBhd2FpdCBjYWxsKCdhcGlfc2F2ZScsIGUpOyBjbG9zZU1vZGFsKCk7IHRvYXN0KEYuaWQgPyAnU2F2ZWQnIDogJ1JlY29yZGVkJyk7IGF3YWl0IGxvYWQodHJ1ZSk7CiAgfSBjYXRjaCAoZXJyKSB7IGJ0bi5kaXNhYmxlZCA9IGZhbHNlOyBidG4udGV4dENvbnRlbnQgPSAnU2F2ZSc7IHRvYXN0KGVyci5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZScpOyB9Cn0KYXN5bmMgZnVuY3Rpb24gZGVsVHgoKSB7IGlmICghY29uZmlybSgnRGVsZXRlIHRoaXMgdHJhbnNhY3Rpb24_JykpIHJldHVybjsgYXdhaXQgY2FsbCgnYXBpX2RlbGV0ZScsIEYuaWQpOyBjbG9zZU1vZGFsKCk7IHRvYXN0KCdEZWxldGVkJyk7IGxvYWQodHJ1ZSk7IH0KCmZ1bmN0aW9uIHBhc3RlU21zKGludG9Gb3JtKSB7CiAgb3Blbk1vZGFsKGA8aDI-UGFzdGUgYmFuayBTTVMgPGJ1dHRvbiBjbGFzcz0iY2xvc2UiIG9uY2xpY2s9ImNsb3NlTW9kYWwoKSI-4pyVPC9idXR0b24-PC9oMj4KICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5Db3B5IHRoZSBtZXNzYWdlIChsb25nLXByZXNzIOKWuCBDb3B5KSBhbmQgcGFzdGUgaXQgYmVsb3cuPC9kaXY-CiAgICA8dGV4dGFyZWEgaWQ9InNtc1RleHQiIGNsYXNzPSJmIiByb3dzPSI1IiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4IiBwbGFjZWhvbGRlcj0iQkhEIDIuNjAwIGhhcyBiZWVuIGRlYml0ZWQgZnJvbSB5b3VyIGFjY291bnTigKYiIG9uaW5wdXQ9ImNsZWFyVGltZW91dCh3aW5kb3cuX3ApO3dpbmRvdy5fcD1zZXRUaW1lb3V0KHByZXZpZXdTbXMsNDAwKSI-PC90ZXh0YXJlYT4KICAgIDxkaXYgaWQ9InNtc1ByZXZpZXciIHN0eWxlPSJtYXJnaW4tdG9wOjEycHgiPjwvZGl2PgogICAgPGRpdiBjbGFzcz0iYnRucyI-PGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPkNhbmNlbDwvYnV0dG9uPjxidXR0b24gY2xhc3M9ImJ0biBwIiBpZD0ic21zR28iIGRpc2FibGVkIG9uY2xpY2s9IiR7aW50b0Zvcm0gPyAnc21zVG9Gb3JtKCknIDogJ3JlY29yZFNtcygpJ30iPiR7aW50b0Zvcm0gPyAnRmlsbCBmb3JtJyA6ICdSZWNvcmQnfTwvYnV0dG9uPjwvZGl2PmApOwogIGlmIChuYXZpZ2F0b3IuY2xpcGJvYXJkICYmIG5hdmlnYXRvci5jbGlwYm9hcmQucmVhZFRleHQpIG5hdmlnYXRvci5jbGlwYm9hcmQucmVhZFRleHQoKS50aGVuKHQgPT4geyBpZiAodCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zVGV4dCcpLnZhbHVlID0gdDsgcHJldmlld1NtcygpOyB9IH0pLmNhdGNoKCgpID0-IHt9KTsKfQpsZXQgUCA9IG51bGw7CmFzeW5jIGZ1bmN0aW9uIHByZXZpZXdTbXMoKSB7CiAgY29uc3QgdGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNUZXh0JykudmFsdWUudHJpbSgpLCBib3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zUHJldmlldycpOwogIGlmICghdGV4dCkgeyBib3guaW5uZXJIVE1MID0gJyc7IHJldHVybjsgfQogIFAgPSBhd2FpdCBjYWxsKCdhcGlfcGFyc2UnLCB0ZXh0KTsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zR28nKS5kaXNhYmxlZCA9ICFQOwogIGlmICghUCkgeyBib3guaW5uZXJIVE1MID0gJzxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5ObyB0cmFuc2FjdGlvbiBmb3VuZCAoT1RQcywgcHJvbW90aW9ucyBhbmQgcmVtaW5kZXJzIGFyZSBpZ25vcmVkKS48L2Rpdj4nOyByZXR1cm47IH0KICBjb25zdCBjID0gY2F0KFAuY2F0ZWdvcnkpOwogIGJveC5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz0iY2FyZCIgc3R5bGU9Im1hcmdpbjowIj48ZGl2IGNsYXNzPSJyb3ciIHN0eWxlPSJjdXJzb3I6ZGVmYXVsdCI-JHtpY29IVE1MKGMpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9PC9kaXY-CiAgICA8ZGl2IGNsYXNzPSJzIj4ke2VzYyhbUC5tZXJjaGFudCwgUC5iYW5rLCBQLmFjY291bnQgPyAn4oCi4oCiJyArIFAuYWNjb3VudCA6ICcnXS5maWx0ZXIoQm9vbGVhbikuam9pbignIMK3ICcpIHx8ICdNZXJjaGFudCBub3QgcmVjb2duaXNlZCcpfTwvZGl2PjwvZGl2PgogICAgPGRpdiBjbGFzcz0iYW10ICR7UC5pc0luY29tZSA_ICdwb3MnIDogJyd9Ij4ke1AuaXNJbmNvbWUgPyAnKycgOiAn4oiSJ30ke2VzYyhtb25leShQLmFtb3VudCwgUC5jdXJyZW5jeSkpfTwvZGl2PjwvZGl2PjwvZGl2PmA7Cn0KYXN5bmMgZnVuY3Rpb24gcmVjb3JkU21zKCkgewogIGNvbnN0IHIgPSBhd2FpdCBjYWxsKCdhcGlfbG9nU21zJywgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZSk7CiAgY2xvc2VNb2RhbCgpOyB0b2FzdChyLnN1bW1hcnkgfHwgci5zdGF0dXMpOyBsb2FkKHRydWUpOwp9CmZ1bmN0aW9uIHNtc1RvRm9ybSgpIHsKICBjb25zdCB0ZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZTsKICBGID0gT2JqZWN0LmFzc2lnbihGIHx8IHt9LCB7IHR5cGU6IFAuaXNJbmNvbWUgPyAnaW5jb21lJyA6ICdleHBlbnNlJywgYW1vdW50OiBQLmFtb3VudCwgY3VycmVuY3k6IFAuY3VycmVuY3ksIGNhdGVnb3J5OiBQLmNhdGVnb3J5LAogICAgbWVyY2hhbnQ6IFAubWVyY2hhbnQgfHwgJycsIGJhbms6IFAuYmFuayB8fCAnJywgYWNjb3VudDogUC5hY2NvdW50IHx8ICcnLCByYXc6IHRleHQsIHNvdXJjZTogJ3NtcycgfSk7CiAgZHJhd0VkaXQoKTsKfQoKbGV0IEJGID0gbnVsbDsKZnVuY3Rpb24gZWRpdEJ1ZGdldChpZCkgewogIGNvbnN0IGIgPSBpZCA_IFMuZGF0YS5idWRnZXRzLmZpbmQoeCA9PiB4LmlkID09PSBpZCkgOiBudWxsOwogIEJGID0gYiA_IE9iamVjdC5hc3NpZ24oe30sIGIpIDogeyBjYXRlZ29yeTogJycsIHBlcmlvZDogJ21vbnRobHknLCBsaW1pdDogJycsIHdhcm5BdDogMC44LCBzdGFydDogJycsIGVuZDogJycgfTsKICBkcmF3QnVkZ2V0KCk7Cn0KZnVuY3Rpb24gZHJhd0J1ZGdldCgpIHsKICBjb25zdCBjYXRzID0gYWxsQ2F0cygpLmZpbHRlcihjID0-IGMubmFtZSAhPT0gJ0luY29tZScpOwogIGNvbnN0IGlzbyA9IGQgPT4gZCA_IG5ldyBEYXRlKGQpLnRvSVNPU3RyaW5nKCkuc2xpY2UoMCwgMTApIDogJyc7CiAgb3Blbk1vZGFsKGA8aDI-JHtCRi5pZCA_ICdFZGl0IGJ1ZGdldCcgOiAnTmV3IGJ1ZGdldCd9IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-CiAgICA8ZGl2IGNsYXNzPSJhbW91bnQiPjxzcGFuIGNsYXNzPSJtdXRlZCIgc3R5bGU9ImZvbnQtc2l6ZToxOHB4O2ZvbnQtd2VpZ2h0OjcwMCI-JHtlc2MoUy5kYXRhLmN1cnJlbmN5KX08L3NwYW4-PGlucHV0IGlucHV0bW9kZT0iZGVjaW1hbCIgcGxhY2Vob2xkZXI9IjAuMDAwIiB2YWx1ZT0iJHtCRi5saW1pdH0iIG9uaW5wdXQ9IkJGLmxpbWl0PXRoaXMudmFsdWUiIHN0eWxlPSJ3aWR0aDoyMDBweCI-PC9kaXY-CiAgICA8bGFiZWwgY2xhc3M9ImwiPlBlcmlvZDwvbGFiZWw-PGRpdiBjbGFzcz0ic2VnIj4ke1tbJ2RhaWx5JywgJ0RheSddLCBbJ3dlZWtseScsICdXZWVrJ10sIFsnbW9udGhseScsICdNb250aCddLCBbJ3llYXJseScsICdZZWFyJ10sIFsnY3VzdG9tJywgJ0N1c3RvbSddXS5tYXAoKFtrLCBsXSkgPT4KICAgICAgYDxidXR0b24gY2xhc3M9IiR7QkYucGVyaW9kID09PSBrID8gJ29uJyA6ICcnfSIgb25jbGljaz0iQkYucGVyaW9kPScke2t9JztkcmF3QnVkZ2V0KCkiPiR7bH08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4KICAgICR7QkYucGVyaW9kID09PSAnY3VzdG9tJyA_IGA8ZGl2IGNsYXNzPSJncmlkMiI-PGRpdj48bGFiZWwgY2xhc3M9ImwiPkZyb208L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7aXNvKEJGLnN0YXJ0KX0iIG9uY2hhbmdlPSJCRi5zdGFydD10aGlzLnZhbHVlIj48L2Rpdj4KICAgICAgPGRpdj48bGFiZWwgY2xhc3M9ImwiPlRvPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGUiIHZhbHVlPSIke2lzbyhCRi5lbmQpfSIgb25jaGFuZ2U9IkJGLmVuZD10aGlzLnZhbHVlIj48L2Rpdj48L2Rpdj5gIDogJyd9CiAgICA8bGFiZWwgY2xhc3M9ImwiPkFwcGxpZXMgdG88L2xhYmVsPjxzZWxlY3QgY2xhc3M9ImYiIG9uY2hhbmdlPSJCRi5jYXRlZ29yeT10aGlzLnZhbHVlIj48b3B0aW9uIHZhbHVlPSIiPvCfjq8gT3ZlcmFsbCAoYWxsIHNwZW5kaW5nKTwvb3B0aW9uPgogICAgICAke2NhdHMubWFwKGMgPT4gYDxvcHRpb24gdmFsdWU9IiR7ZXNjKGMubmFtZSl9IiAke0JGLmNhdGVnb3J5ID09PSBjLm5hbWUgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Yy5pY29ufSAke2VzYyhjLm5hbWUpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PgogICAgPGxhYmVsIGNsYXNzPSJsIj5XYXJuIG1lIGF0ICR7TWF0aC5yb3VuZChCRi53YXJuQXQgKiAxMDApfSU8L2xhYmVsPjxpbnB1dCB0eXBlPSJyYW5nZSIgbWluPSIwLjUiIG1heD0iMC45NSIgc3RlcD0iMC4wNSIgdmFsdWU9IiR7QkYud2FybkF0fSIgc3R5bGU9IndpZHRoOjEwMCUiIG9uaW5wdXQ9IkJGLndhcm5BdD1OdW1iZXIodGhpcy52YWx1ZSk7dGhpcy5wcmV2aW91c0VsZW1lbnRTaWJsaW5nLnRleHRDb250ZW50PSdXYXJuIG1lIGF0ICcrTWF0aC5yb3VuZChCRi53YXJuQXQqMTAwKSsnJSciPgogICAgPGRpdiBjbGFzcz0iYnRucyI-JHtCRi5pZCA_IGA8YnV0dG9uIGNsYXNzPSJidG4gZCIgb25jbGljaz0iZGVsQnVkZ2V0KCkiPkRlbGV0ZTwvYnV0dG9uPmAgOiAnJ308YnV0dG9uIGNsYXNzPSJidG4gcCIgb25jbGljaz0ic2F2ZUJ1ZGdldCgpIj5TYXZlPC9idXR0b24-PC9kaXY-YCk7Cn0KYXN5bmMgZnVuY3Rpb24gc2F2ZUJ1ZGdldCgpIHsKICBpZiAoQkYucGVyaW9kID09PSAnY3VzdG9tJyAmJiAoIUJGLnN0YXJ0IHx8ICFCRi5lbmQpKSByZXR1cm4gdG9hc3QoJ1BpY2sgdGhlIHN0YXJ0IGFuZCBlbmQgZGF0ZXMnKTsKICB0cnkgeyBhd2FpdCBjYWxsKCdhcGlfc2F2ZUJ1ZGdldCcsIEJGKTsgY2xvc2VNb2RhbCgpOyB0b2FzdCgnQnVkZ2V0IHNhdmVkJyk7IGxvYWQodHJ1ZSk7IH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZScpOyB9Cn0KYXN5bmMgZnVuY3Rpb24gZGVsQnVkZ2V0KCkgeyBpZiAoIWNvbmZpcm0oJ0RlbGV0ZSB0aGlzIGJ1ZGdldD8nKSkgcmV0dXJuOyBhd2FpdCBjYWxsKCdhcGlfZGVsZXRlQnVkZ2V0JywgQkYuaWQpOyBjbG9zZU1vZGFsKCk7IGxvYWQodHJ1ZSk7IH0KCmZ1bmN0aW9uIG5ld0NhdGVnb3J5KGZyb21Gb3JtKSB7CiAgY29uc3QgaWNvbnMgPSBbJ_Cfj7fvuI8nLCAn8J-OgScsICfwn4-gJywgJ_CfkL4nLCAn8J-RticsICfwn4-L77iPJywgJ-Kcgu-4jycsICfwn5GVJywgJ_CflKcnLCAn8J-amScsICfwn46TJywgJ-KdpO-4jycsICfwn4y_JywgJ-KYlScsICfwn46uJywgJ_CfjqgnLCAn8J-SuycsICfwn5OxJywgJ_CfkrMnLCAn8J-PoicsICfwn5WMJywgJ_CfkoonLCAn4pyI77iPJywgJ_CfjbAnXTsKICBjb25zdCBjb2xvcnMgPSBbJyMxMEI5ODEnLCAnIzNCODJGNicsICcjOEI1Q0Y2JywgJyNFQzQ4OTknLCAnI0Y5NzMxNicsICcjRUFCMzA4JywgJyNFRjQ0NDQnLCAnIzA2QjZENCcsICcjNjM2NkYxJywgJyM4NENDMTYnLCAnIzE0QjhBNicsICcjNzg3MTZDJ107CiAgd2luZG93Ll9uYyA9IHsgaWNvbjogaWNvbnNbMF0sIGNvbG9yOiBjb2xvcnNbMF0sIGJhY2s6IGZyb21Gb3JtIH07CiAgY29uc3QgZHJhdyA9ICgpID0-IG9wZW5Nb2RhbChgPGgyPk5ldyBjYXRlZ29yeSA8YnV0dG9uIGNsYXNzPSJjbG9zZSIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj7inJU8L2J1dHRvbj48L2gyPgogICAgPGlucHV0IGNsYXNzPSJmIiBpZD0ibmNOYW1lIiBwbGFjZWhvbGRlcj0iQ2F0ZWdvcnkgbmFtZSIgc3R5bGU9Im1hcmdpbi10b3A6MTBweDtmb250LXNpemU6MThweCI-CiAgICA8bGFiZWwgY2xhc3M9ImwiPkNvbG91cjwvbGFiZWw-PGRpdiBjbGFzcz0iY2hpcHMiPiR7Y29sb3JzLm1hcChjID0-IGA8YnV0dG9uIG9uY2xpY2s9Il9uYy5jb2xvcj0nJHtjfSc7Wy4uLnRoaXMucGFyZW50Tm9kZS5jaGlsZHJlbl0uZm9yRWFjaCh4PT54LnN0eWxlLm91dGxpbmU9JycpO3RoaXMuc3R5bGUub3V0bGluZT0nM3B4IHNvbGlkIHZhcigtLXRleHQpJyIgc3R5bGU9IndpZHRoOjM0cHg7aGVpZ2h0OjM0cHg7Ym9yZGVyLXJhZGl1czoxN3B4O2JvcmRlcjowO2JhY2tncm91bmQ6JHtjfTtjdXJzb3I6cG9pbnRlcjske2MgPT09IF9uYy5jb2xvciA_ICdvdXRsaW5lOjNweCBzb2xpZCB2YXIoLS10ZXh0KScgOiAnJ30iPjwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2PgogICAgPGxhYmVsIGNsYXNzPSJsIj5JY29uPC9sYWJlbD48ZGl2IGNsYXNzPSJjaGlwcyI-JHtpY29ucy5tYXAoaSA9PiBgPGJ1dHRvbiBjbGFzcz0iY2hpcCIgb25jbGljaz0iX25jLmljb249JyR7aX0nO1suLi50aGlzLnBhcmVudE5vZGUuY2hpbGRyZW5dLmZvckVhY2goeD0-eC5jbGFzc0xpc3QucmVtb3ZlKCdvbicpKTt0aGlzLmNsYXNzTGlzdC5hZGQoJ29uJykiPiR7aX08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4KICAgIDxkaXYgY2xhc3M9ImJ0bnMiPjxidXR0b24gY2xhc3M9ImJ0biIgb25jbGljaz0iJHtmcm9tRm9ybSA_ICdkcmF3RWRpdCgpJyA6ICdjbG9zZU1vZGFsKCknfSI-Q2FuY2VsPC9idXR0b24-PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9InNhdmVDYXRlZ29yeSgpIj5BZGQ8L2J1dHRvbj48L2Rpdj5gKTsKICBkcmF3KCk7Cn0KYXN5bmMgZnVuY3Rpb24gc2F2ZUNhdGVnb3J5KCkgewogIGNvbnN0IG5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmNOYW1lJykudmFsdWUudHJpbSgpOwogIHRyeSB7CiAgICBhd2FpdCBjYWxsKCdhcGlfYWRkQ2F0ZWdvcnknLCB7IG5hbWUsIGljb246IF9uYy5pY29uLCBjb2xvcjogX25jLmNvbG9yIH0pOwogICAgUy5kYXRhLmNhdGVnb3JpZXMgPSAoUy5kYXRhLmNhdGVnb3JpZXMgfHwgW10pLmNvbmNhdChbeyBuYW1lLCBpY29uOiBfbmMuaWNvbiwgY29sb3I6IF9uYy5jb2xvciB9XSk7CiAgICBpZiAoX25jLmJhY2spIHsgRi5jYXRlZ29yeSA9IG5hbWU7IGRyYXdFZGl0KCk7IH0gZWxzZSB7IGNsb3NlTW9kYWwoKTsgcmVuZGVyKCk7IH0KICAgIHRvYXN0KCdDYXRlZ29yeSBhZGRlZCcpOwogIH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3QgYWRkJyk7IH0KfQphc3luYyBmdW5jdGlvbiBkZWxDYXRlZ29yeShuYW1lKSB7IGlmICghY29uZmlybSgnRGVsZXRlIOKAnCcgKyBuYW1lICsgJ-KAnT8gRXhpc3RpbmcgZW50cmllcyBrZWVwIHRoZSBuYW1lLicpKSByZXR1cm47IGF3YWl0IGNhbGwoJ2FwaV9kZWxldGVDYXRlZ29yeScsIG5hbWUpOyBsb2FkKHRydWUpOyB9CgovLyAtLS0tLS0tLS0tIHN0YXJ0IC0tLS0tLS0tLS0Kc3RhcnQoKTsKc2V0SW50ZXJ2YWwoKCkgPT4geyBpZiAoIWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbCcpLmNsYXNzTGlzdC5jb250YWlucygnb24nKSAmJiAhaXNMb2NrZWQoKSkgbG9hZCh0cnVlKTsgfSwgNjAwMDApOyAgIC8vIHJlZnJlc2ggZXZlcnkgbWludXRlCg');\n</script>\n</body>\n</html>\n";
