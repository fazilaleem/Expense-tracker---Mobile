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

// ---------- HTTP ----------

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    checkKey_(p.k);
  } catch (err) {
    return HtmlService.createHtmlOutput('<h2 style="font-family:sans-serif">Pocket Pulse</h2><p style="font-family:sans-serif">' +
      'This link needs your secret key. Use the full link from setup (…/exec?k=…).</p>').setTitle('Pocket Pulse');
  }
  if (p.action === 'data') return json_(api_getData(p.k));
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
  'api_deleteBudget', 'api_addCategory', 'api_deleteCategory', 'api_setCurrency', 'api_uploadPhoto'];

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
          r.type === entry.type && (r.source !== entry.source || r.raw === entry.raw)) { dup = r; break; }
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
    currency: e.currency || currency_(), type: e.type === 'income' ? 'income' : 'expense',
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

/** Store a photo attachment in Drive (folder "Pocket Pulse attachments"); returns its link. */
function api_uploadPhoto(k, base64, mime, name) {
  checkKey_(k);
  var folders = DriveApp.getFoldersByName('Pocket Pulse attachments');
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('Pocket Pulse attachments');
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), mime || 'image/jpeg', name || ('receipt-' + Date.now() + '.jpg'));
  var file = folder.createFile(blob);
  return 'https://drive.google.com/file/d/' + file.getId() + '/view';
}


var PAGE_HTML = "<!doctype html>\r\n<html lang=\"en\">\r\n<head>\r\n<meta charset=\"utf-8\">\r\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\r\n<title>Pocket Pulse</title>\r\n<style>\r\n:root{\r\n  --bg:#EEF2EF;--card:#FFFFFF;--elev:#EAF0EC;--stroke:rgba(11,20,17,.09);--text:#0B1411;--muted:#5E6B65;\r\n  --em:#059669;--em2:#10B981;--emSoft:#D1FAE5;--danger:#DC2626;--warn:#D97706;--blue:#3B82F6;\r\n  --hero:linear-gradient(135deg,#10B981 0%,#047857 55%,#064E3B 100%);--shadow:0 6px 18px rgba(4,47,36,.07);\r\n}\r\n@media (prefers-color-scheme:dark){:root{\r\n  --bg:#090D0B;--card:#131A17;--elev:#1E2925;--stroke:rgba(255,255,255,.08);--text:#ECF3EF;--muted:#94A39C;\r\n  --em:#34D399;--em2:#34D399;--emSoft:#0F3B2E;--danger:#F87171;--warn:#FBBF24;--blue:#60A5FA;\r\n  --hero:linear-gradient(135deg,#0E7A5A 0%,#064E3B 55%,#052E24 100%);--shadow:none;\r\n}}\r\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\r\nhtml,body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 -apple-system,\"SF Pro Text\",Roboto,\"Segoe UI\",system-ui,sans-serif}\r\nbutton,input,select,textarea{font:inherit;color:inherit}\r\n.app{max-width:1180px;margin:0 auto;padding:16px 16px 96px}\r\nheader{display:flex;align-items:center;gap:12px;margin:6px 2px 14px}\r\nheader .logo{width:40px;height:40px;border-radius:11px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:20px;box-shadow:var(--shadow)}\r\nheader h1{font-size:26px;margin:0;letter-spacing:-.4px;flex:1}\r\n.iconbtn{width:42px;height:42px;border-radius:21px;border:0;background:var(--emSoft);color:var(--em);font-size:22px;font-weight:700;cursor:pointer}\r\nnav.tabs{position:fixed;left:0;right:0;bottom:0;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(14px);\r\n  border-top:1px solid var(--stroke);display:flex;justify-content:space-around;padding:6px 4px calc(6px + env(safe-area-inset-bottom));z-index:20}\r\nnav.tabs button{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:var(--muted);padding:4px 10px;cursor:pointer}\r\nnav.tabs button .i{font-size:20px;filter:grayscale(1);opacity:.7}\r\nnav.tabs button.on{color:var(--em);font-weight:600}\r\nnav.tabs button.on .i{filter:none;opacity:1}\r\n@media (min-width:900px){\r\n  nav.tabs{position:sticky;top:0;bottom:auto;border:1px solid var(--stroke);border-radius:16px;margin:0 0 16px;padding:6px;justify-content:flex-start;gap:4px}\r\n  nav.tabs button{flex-direction:row;font-size:14px;gap:8px;padding:8px 14px;border-radius:12px}\r\n  nav.tabs button.on{background:var(--emSoft)}\r\n  .app{padding-bottom:30px}\r\n  .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}\r\n}\r\n.card{background:var(--card);border:1px solid var(--stroke);border-radius:22px;padding:18px;box-shadow:var(--shadow);margin-bottom:16px}\r\n.card h3{margin:0 0 12px;font-size:17px;display:flex;justify-content:space-between;align-items:baseline}\r\n.card h3 small{font-weight:500;color:var(--muted);font-size:13px}\r\n.muted{color:var(--muted)}.small{font-size:13px}.tiny{font-size:12px}\r\n.hero{background:var(--hero);color:#fff;border-radius:26px;padding:20px;margin-bottom:16px;position:relative;overflow:hidden;cursor:pointer;box-shadow:0 14px 30px rgba(4,120,87,.25)}\r\n.hero:before{content:\"\";position:absolute;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.08);right:-60px;top:-110px}\r\n.hero .lbl{opacity:.8;font-weight:500;display:flex;justify-content:space-between}\r\n.hero .big{font-size:40px;font-weight:800;letter-spacing:-1px;margin:6px 0 10px;font-variant-numeric:tabular-nums}\r\n.hero .figs{display:flex;gap:22px;flex-wrap:wrap}\r\n.hero .figs div span{display:block;font-size:12px;opacity:.75}\r\n.hero .figs div b{font-size:16px}\r\n.bar{height:8px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden;margin:14px 0 6px}\r\n.bar i{display:block;height:100%;background:#fff;border-radius:4px;transition:width .6s}\r\n.chips{display:flex;gap:8px;flex-wrap:wrap}\r\n.chip{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid var(--stroke);background:var(--card);cursor:pointer;font-size:14px;white-space:nowrap}\r\n.chip.on{background:var(--em);color:#fff;border-color:transparent}\r\n.hero .chip{background:rgba(255,255,255,.16);border:0;color:#fff;font-size:12px;font-weight:600;padding:5px 10px;cursor:default}\r\n.scrollx{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}\r\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}\r\n.filters{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px;margin-top:10px}\r\n@media (max-width:600px){.filters{grid-template-columns:1fr 1fr}.filters select{grid-column:1/-1}}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}\r\n.tile{background:var(--elev);border:1px solid var(--stroke);border-radius:14px;padding:12px}\r\n.tile span{display:block;color:var(--muted);font-size:12px;font-weight:500}\r\n.tile b{font-size:17px;font-variant-numeric:tabular-nums;display:block;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r\n.pos{color:var(--em)}.neg{color:var(--danger)}.warn{color:var(--warn)}\r\n.ico{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:20px;flex:none}\r\n.row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--stroke);cursor:pointer}\r\n.row:last-child{border-bottom:0}\r\n.row .main{flex:1;min-width:0}\r\n.row .t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r\n.row .s{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r\n.row .amt{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}\r\n.dayhdr{display:flex;justify-content:space-between;font-weight:600;font-size:14px;color:var(--muted);margin:18px 6px 6px}\r\n.seg{display:flex;background:var(--elev);border-radius:12px;padding:3px;border:1px solid var(--stroke)}\r\n.seg button{flex:1;border:0;background:none;padding:8px;border-radius:9px;cursor:pointer;font-weight:500}\r\n.seg button.on{background:var(--card);box-shadow:0 1px 4px rgba(0,0,0,.08);font-weight:600}\r\n.switcher{display:flex;align-items:center;justify-content:space-between;background:var(--card);border:1px solid var(--stroke);border-radius:999px;padding:4px;margin:12px 0}\r\n.switcher button{width:38px;height:38px;border-radius:19px;border:0;background:none;color:var(--em);font-size:20px;cursor:pointer}\r\n.switcher button:disabled{opacity:.3}\r\n.switcher b{font-size:16px}\r\n.progress{height:8px;border-radius:4px;background:var(--elev);overflow:hidden;margin:6px 0 4px}\r\n.progress i{display:block;height:100%;border-radius:4px;transition:width .6s}\r\ninput.f,select.f,textarea.f{width:100%;border:1px solid var(--stroke);background:var(--elev);border-radius:12px;padding:11px 12px;outline:none}\r\ninput.f:focus,select.f:focus,textarea.f:focus{border-color:var(--em2)}\r\nlabel.l{display:block;font-size:12.5px;color:var(--muted);font-weight:600;margin:12px 2px 5px}\r\n.btn{border:0;border-radius:12px;padding:11px 16px;font-weight:600;cursor:pointer;background:var(--elev);border:1px solid var(--stroke)}\r\n.btn.p{background:var(--em);color:#fff;border-color:transparent}.btn.d{color:var(--danger)}\r\n.btns{display:flex;gap:10px;margin-top:16px}.btns .btn{flex:1}\r\n.modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;z-index:50}\r\n.modal.on{display:flex}\r\n.sheet{background:var(--bg);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));animation:up .25s ease}\r\n@media (min-width:700px){.modal{align-items:center}.sheet{border-radius:24px}}\r\n@keyframes up{from{transform:translateY(40px);opacity:.4}}\r\n.sheet h2{margin:0 0 6px;font-size:20px;display:flex;justify-content:space-between;align-items:center}\r\n.close{border:0;background:var(--elev);width:32px;height:32px;border-radius:16px;cursor:pointer}\r\n.amount{display:flex;align-items:baseline;justify-content:center;gap:8px;margin:10px 0}\r\n.amount input{font-size:42px;font-weight:800;width:220px;text-align:center;border:0;background:none;outline:none}\r\n.catgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px}\r\n.cat{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);cursor:pointer;padding:6px 2px;border-radius:12px;border:1px solid transparent;background:none}\r\n.cat .ico{width:44px;height:44px}\r\n.cat.on{color:var(--text);font-weight:650;border-color:var(--em2);background:var(--card)}\r\n.toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0B1411;color:#fff;padding:11px 18px;border-radius:14px;font-weight:600;opacity:0;transition:.3s;z-index:60;pointer-events:none;max-width:90vw}\r\n.toast.on{opacity:.95}\r\n.empty{text-align:center;padding:30px 10px;color:var(--muted)}\r\n.empty .e{font-size:40px}\r\n.fab{display:flex;gap:10px;margin-bottom:12px}\r\n.legend{display:flex;gap:16px;font-size:12px;color:var(--muted);margin-top:8px;flex-wrap:wrap}\r\n.legend i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}\r\nsvg text{fill:var(--muted);font-size:11px}\r\n.pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;background:var(--elev)}\r\n.raw{font:12.5px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:12px;padding:10px;white-space:pre-wrap;color:var(--muted)}\r\n.code{font:13px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:10px;padding:9px;word-break:break-all;user-select:all}\r\n.loading{display:grid;place-items:center;height:60vh;color:var(--muted)}\r\n</style>\r\n</head>\r\n<body>\r\n<div class=\"app\">\r\n  <header>\r\n    <div class=\"logo\">👛</div>\r\n    <h1 id=\"title\">Overview</h1>\r\n    <button class=\"iconbtn\" id=\"addBtn\" title=\"Add\">+</button>\r\n  </header>\r\n  <nav class=\"tabs\" id=\"tabs\"></nav>\r\n  <main id=\"view\"><div class=\"loading\">Loading your expenses…</div></main>\r\n</div>\r\n<div class=\"modal\" id=\"modal\"><div class=\"sheet\" id=\"sheet\"></div></div>\r\n<div class=\"toast\" id=\"toast\"></div>\r\n\r\n<script>window.__PP_K = '__PP_KEY__'; window.__PP_U = '__PP_URL__';\n(function (b) { var s = document.createElement('script');\n  b = atob(b.replace(/-/g, '+').replace(/_/g, '/'));\n  s.text = new TextDecoder().decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); }));\n  document.body.appendChild(s); })('DQpjb25zdCBLRVkgPSB3aW5kb3cuX19QUF9LOw0KY29uc3QgQVBJX1VSTCA9IHdpbmRvdy5fX1BQX1U7ICAgLy8gdGhpcyB3ZWIgYXBwJ3MgL2V4ZWMgYWRkcmVzcyDigJMgY2FsbHMgZ28gc3RyYWlnaHQgdG8gaXQgKHdvcmtzIHdpdGggYW55IEdvb2dsZSBzaWduLWluIHN0YXRlKQ0KY29uc3QgUyA9IHsgdGFiOiAnb3ZlcnZpZXcnLCBkYXRhOiBudWxsLCBtb250aDogZmlyc3RPZk1vbnRoKG5ldyBEYXRlKCkpLA0KICB0eDogeyBxOiAnJywgY2F0OiAnJywgYmFuazogJycsIGZyb206ICcnLCB0bzogJycgfSwNCiAgaW5zOiB7IHNjb3BlOiAnbW9udGgnLCBhbmNob3I6IG5ldyBEYXRlKCksIGZyb206ICcnLCB0bzogJycsIGNhdDogJycsIGJhbms6ICcnLCBicmVha2Rvd246ICdjYXRlZ29yeScgfSwNCiAgYnVkOiB7IHdpbmRvdzogJ2N1cnJlbnQnLCBwZXJpb2Q6ICcnLCBzdGF0dXM6ICcnIH0gfTsNCmNvbnN0IFRBQlMgPSBbWydvdmVydmlldycsJ_Cfk4onLCdPdmVydmlldyddLFsndHJhbnNhY3Rpb25zJywn8J-nvicsJ1RyYW5zYWN0aW9ucyddLFsnaW5zaWdodHMnLCfwn5OIJywnSW5zaWdodHMnXSxbJ2J1ZGdldHMnLCfwn46vJywnQnVkZ2V0cyddLFsnc2V0dGluZ3MnLCfimpnvuI8nLCdTZXR0aW5ncyddXTsNCg0KLy8gLS0tLS0tLS0tLSBzZXJ2ZXIgLS0tLS0tLS0tLQ0KYXN5bmMgZnVuY3Rpb24gY2FsbChmbiwgLi4uYXJncykgew0KICBpZiAoIS9eaHR0cHM6Ly50ZXN0KEFQSV9VUkwpKSB7ICAgLy8gbG9jYWwgcHJldmlldyAvIGZhbGxiYWNrDQogICAgcmV0dXJuIG5ldyBQcm9taXNlKChyZXMsIHJlaikgPT4gZ29vZ2xlLnNjcmlwdC5ydW4ud2l0aFN1Y2Nlc3NIYW5kbGVyKHJlcykud2l0aEZhaWx1cmVIYW5kbGVyKGUgPT4gcmVqKGUpKVtmbl0oS0VZLCAuLi5hcmdzKSk7DQogIH0NCiAgY29uc3QgY3RsID0gbmV3IEFib3J0Q29udHJvbGxlcigpOw0KICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4gY3RsLmFib3J0KCksIDMwMDAwKTsNCiAgdHJ5IHsNCiAgICAvLyB0ZXh0L3BsYWluIGtlZXBzIHRoaXMgYSAic2ltcGxlIiByZXF1ZXN0IChubyBDT1JTIHByZWZsaWdodCk7IEFwcHMgU2NyaXB0IHJlcGxpZXMgdmlhIGEgcmVkaXJlY3QuDQogICAgY29uc3QgciA9IGF3YWl0IGZldGNoKEFQSV9VUkwsIHsgbWV0aG9kOiAnUE9TVCcsIGJvZHk6IEpTT04uc3RyaW5naWZ5KHsgazogS0VZLCBmbiwgYXJncyB9KSwgcmVkaXJlY3Q6ICdmb2xsb3cnLCBzaWduYWw6IGN0bC5zaWduYWwgfSk7DQogICAgY29uc3QgaiA9IGF3YWl0IHIuanNvbigpOw0KICAgIGlmICghai5vaykgdGhyb3cgbmV3IEVycm9yKGouZXJyb3IgfHwgJ1NlcnZlciBlcnJvcicpOw0KICAgIHJldHVybiBqLnJlc3VsdDsNCiAgfSBjYXRjaCAoZSkgew0KICAgIHRocm93IG5ldyBFcnJvcihlLm5hbWUgPT09ICdBYm9ydEVycm9yJyA_ICdUaGUgc2VydmVyIHRvb2sgdG9vIGxvbmcgdG8gYW5zd2VyLiBDaGVjayB5b3VyIGNvbm5lY3Rpb24gYW5kIHRyeSBhZ2Fpbi4nIDogKGUubWVzc2FnZSB8fCBTdHJpbmcoZSkpKTsNCiAgfSBmaW5hbGx5IHsNCiAgICBjbGVhclRpbWVvdXQodGltZXIpOw0KICB9DQp9DQp3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignZXJyb3InLCBlID0-IHsgY29uc3QgdiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWV3Jyk7IGlmICh2ICYmICFTLmRhdGEpIHYuaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9ImNhcmQgZW1wdHkiPjxkaXYgY2xhc3M9ImUiPuKaoO-4jzwvZGl2PiR7ZXNjKGUubWVzc2FnZSl9PC9kaXY-YDsgfSk7DQphc3luYyBmdW5jdGlvbiBsb2FkKHNpbGVudCkgew0KICB0cnkgeyBTLmRhdGEgPSBhd2FpdCBjYWxsKCdhcGlfZ2V0RGF0YScpOyByZW5kZXIoKTsgfQ0KICBjYXRjaCAoZSkgeyBpZiAoIXNpbGVudCkgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz0iY2FyZCBlbXB0eSI-PGRpdiBjbGFzcz0iZSI-4pqg77iPPC9kaXY-PGI-Q291bGRuJ3QgbG9hZCB5b3VyIGRhdGE8L2I-PHAgY2xhc3M9InNtYWxsIj4ke2VzYyhlLm1lc3NhZ2UgfHwgZSl9PC9wPjxidXR0b24gY2xhc3M9ImJ0biBwIiBvbmNsaWNrPSJsb2FkKCkiPlRyeSBhZ2FpbjwvYnV0dG9uPjwvZGl2PmA7IH0NCn0NCg0KLy8gLS0tLS0tLS0tLSBoZWxwZXJzIC0tLS0tLS0tLS0NCmZ1bmN0aW9uIGVzYyhzKSB7IHJldHVybiBTdHJpbmcocyA_PyAnJykucmVwbGFjZSgvWyY8PiInXS9nLCBjID0-ICh7JyYnOicmYW1wOycsJzwnOicmbHQ7JywnPic6JyZndDsnLCciJzonJnF1b3Q7JywiJyI6JyYjMzk7J31bY10pKTsgfQ0KZnVuY3Rpb24gZGVjKGN1cikgeyByZXR1cm4gWydCSEQnLCdLV0QnLCdPTVInXS5pbmNsdWRlcyhjdXIpID8gMyA6IGN1ciA9PT0gJ0pQWScgPyAwIDogMjsgfQ0KZnVuY3Rpb24gbW9uZXkodiwgY3VyKSB7IGN1ciA9IGN1ciB8fCBTLmRhdGEuY3VycmVuY3k7IHJldHVybiBjdXIgKyAnICcgKyBOdW1iZXIodiB8fCAwKS50b0xvY2FsZVN0cmluZygnZW4tVVMnLCB7IG1pbmltdW1GcmFjdGlvbkRpZ2l0czogZGVjKGN1ciksIG1heGltdW1GcmFjdGlvbkRpZ2l0czogZGVjKGN1cikgfSk7IH0NCmZ1bmN0aW9uIHNob3J0KHYsIGN1cikgeyBjdXIgPSBjdXIgfHwgUy5kYXRhLmN1cnJlbmN5OyByZXR1cm4gY3VyICsgJyAnICsgTnVtYmVyKHYgfHwgMCkudG9Mb2NhbGVTdHJpbmcoJ2VuLVVTJywgeyBtYXhpbXVtRnJhY3Rpb25EaWdpdHM6IDAgfSk7IH0NCmZ1bmN0aW9uIGZpcnN0T2ZNb250aChkKSB7IHJldHVybiBuZXcgRGF0ZShkLmdldEZ1bGxZZWFyKCksIGQuZ2V0TW9udGgoKSwgMSk7IH0NCmZ1bmN0aW9uIGFkZE1vbnRocyhkLCBuKSB7IHJldHVybiBuZXcgRGF0ZShkLmdldEZ1bGxZZWFyKCksIGQuZ2V0TW9udGgoKSArIG4sIDEpOyB9DQpmdW5jdGlvbiBzYW1lRGF5KGEsIGIpIHsgcmV0dXJuIGEudG9EYXRlU3RyaW5nKCkgPT09IGIudG9EYXRlU3RyaW5nKCk7IH0NCmZ1bmN0aW9uIGZtdERhdGUoZCwgbykgeyByZXR1cm4gZC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgbyB8fCB7IHdlZWtkYXk6ICdzaG9ydCcsIGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KTsgfQ0KZnVuY3Rpb24gZm10VGltZShkKSB7IHJldHVybiBkLnRvTG9jYWxlVGltZVN0cmluZygnZW4tR0InLCB7IGhvdXI6ICdudW1lcmljJywgbWludXRlOiAnMi1kaWdpdCcgfSk7IH0NCmZ1bmN0aW9uIHRvYXN0KG0pIHsgY29uc3QgdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdCcpOyB0LnRleHRDb250ZW50ID0gbTsgdC5jbGFzc0xpc3QuYWRkKCdvbicpOyBjbGVhclRpbWVvdXQodC5faCk7IHQuX2ggPSBzZXRUaW1lb3V0KCgpID0-IHQuY2xhc3NMaXN0LnJlbW92ZSgnb24nKSwgMjYwMCk7IH0NCmZ1bmN0aW9uIGFsbENhdHMoKSB7DQogIGNvbnN0IGIgPSBTLmRhdGEuYnVpbHRpbnMubWFwKGMgPT4gKHsgbmFtZTogYy5uYW1lLCBzaG9ydDogYy5zaG9ydCwgaWNvbjogYy5pY29uLCBjb2xvcjogYy5jb2xvciB9KSk7DQogIHJldHVybiBiLmNvbmNhdCgoUy5kYXRhLmNhdGVnb3JpZXMgfHwgW10pLm1hcChjID0-ICh7IG5hbWU6IGMubmFtZSwgc2hvcnQ6IGMubmFtZSwgaWNvbjogYy5pY29uIHx8ICfwn4-377iPJywgY29sb3I6IGMuY29sb3IgfHwgJyMxMEI5ODEnLCBjdXN0b206IHRydWUgfSkpKTsNCn0NCmZ1bmN0aW9uIGNhdChuYW1lKSB7IHJldHVybiBhbGxDYXRzKCkuZmluZChjID0-IGMubmFtZSA9PT0gbmFtZSkgfHwgeyBuYW1lOiBuYW1lIHx8ICdPdGhlcicsIHNob3J0OiBuYW1lIHx8ICdPdGhlcicsIGljb246ICfwn4-377iPJywgY29sb3I6ICcjNzg3MTZDJyB9OyB9DQpmdW5jdGlvbiB0eHMoKSB7IHJldHVybiAoUy5kYXRhLnRyYW5zYWN0aW9ucyB8fCBbXSkubWFwKHQgPT4gT2JqZWN0LmFzc2lnbih7fSwgdCwgeyBkOiBuZXcgRGF0ZSh0LmRhdGUpLCBhbW91bnQ6IE51bWJlcih0LmFtb3VudCkgfSkpOyB9DQpmdW5jdGlvbiBtYWluQ3VyKGxpc3QpIHsgcmV0dXJuIGxpc3QuZmlsdGVyKHQgPT4gdC5jdXJyZW5jeSA9PT0gUy5kYXRhLmN1cnJlbmN5KTsgfQ0KZnVuY3Rpb24gc3VtKGxpc3QpIHsgcmV0dXJuIGxpc3QucmVkdWNlKChhLCB0KSA9PiBhICsgdC5hbW91bnQsIDApOyB9DQpmdW5jdGlvbiBpblJhbmdlKHQsIHMsIGUpIHsgcmV0dXJuIHQuZCA-PSBzICYmIHQuZCA8IGU7IH0NCmZ1bmN0aW9uIGljb0hUTUwoYywgc2l6ZSkgeyByZXR1cm4gYDxkaXYgY2xhc3M9ImljbyIgc3R5bGU9ImJhY2tncm91bmQ6JHtjLmNvbG9yfTIyOyR7c2l6ZSA_IGB3aWR0aDoke3NpemV9cHg7aGVpZ2h0OiR7c2l6ZX1weGAgOiAnJ30iPiR7Yy5pY29ufTwvZGl2PmA7IH0NCmZ1bmN0aW9uIGhhc01lcmNoYW50KHQpIHsgcmV0dXJuIHQubWVyY2hhbnQgJiYgIVsndW5rbm93bicsJ2FwcGxlIHBheScsJ2Nhc2gnXS5pbmNsdWRlcyhTdHJpbmcodC5tZXJjaGFudCkudG9Mb3dlckNhc2UoKSk7IH0NCg0KLy8gLS0tLS0tLS0tLSBsYXlvdXQgLS0tLS0tLS0tLQ0KZnVuY3Rpb24gcmVuZGVyVGFicygpIHsNCiAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhYnMnKS5pbm5lckhUTUwgPSBUQUJTLm1hcCgoW2lkLCBpLCBsXSkgPT4NCiAgICBgPGJ1dHRvbiBjbGFzcz0iJHtTLnRhYiA9PT0gaWQgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJnbygnJHtpZH0nKSI-PHNwYW4gY2xhc3M9ImkiPiR7aX08L3NwYW4-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpOw0KfQ0KZnVuY3Rpb24gZ28odGFiKSB7IFMudGFiID0gdGFiOyByZW5kZXIoKTsgd2luZG93LnNjcm9sbFRvKHsgdG9wOiAwIH0pOyB9DQpmdW5jdGlvbiByZW5kZXIoKSB7DQogIGlmICghUy5kYXRhKSByZXR1cm47DQogIHJlbmRlclRhYnMoKTsNCiAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlJykudGV4dENvbnRlbnQgPSBUQUJTLmZpbmQodCA9PiB0WzBdID09PSBTLnRhYilbMl07DQogIGNvbnN0IHYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldycpOw0KICB2LmlubmVySFRNTCA9ICh7IG92ZXJ2aWV3OiB2aWV3T3ZlcnZpZXcsIHRyYW5zYWN0aW9uczogdmlld1RyYW5zYWN0aW9ucywgaW5zaWdodHM6IHZpZXdJbnNpZ2h0cywgYnVkZ2V0czogdmlld0J1ZGdldHMsIHNldHRpbmdzOiB2aWV3U2V0dGluZ3MgfSlbUy50YWJdKCk7DQp9DQoNCi8vIC0tLS0tLS0tLS0gY2hhcnRzIChpbmxpbmUgU1ZHKSAtLS0tLS0tLS0tDQpmdW5jdGlvbiBkb251dChzbGljZXMsIHRvdGFsLCBsYWJlbCkgew0KICBjb25zdCBSID0gNzAsIHIgPSA0NiwgQyA9IDkwOyBsZXQgYSA9IC1NYXRoLlBJIC8gMiwgb3V0ID0gJyc7DQogIGlmICghdG90YWwpIHJldHVybiAnJzsNCiAgc2xpY2VzLmZvckVhY2gocyA9PiB7DQogICAgY29uc3QgZiA9IHMudmFsdWUgLyB0b3RhbCwgYTIgPSBhICsgZiAqIE1hdGguUEkgKiAyIC0gMC4wMjsNCiAgICBjb25zdCBsYXJnZSA9IGYgPiAwLjUgPyAxIDogMDsNCiAgICBjb25zdCBwID0gKGFuZywgcmFkKSA9PiBbQyArIHJhZCAqIE1hdGguY29zKGFuZyksIEMgKyByYWQgKiBNYXRoLnNpbihhbmcpXTsNCiAgICBjb25zdCBbeDEsIHkxXSA9IHAoYSwgUiksIFt4MiwgeTJdID0gcChhMiwgUiksIFt4MywgeTNdID0gcChhMiwgciksIFt4NCwgeTRdID0gcChhLCByKTsNCiAgICBvdXQgKz0gYDxwYXRoIGQ9Ik0ke3gxfSwke3kxfSBBJHtSfSwke1J9IDAgJHtsYXJnZX0gMSAke3gyfSwke3kyfSBMJHt4M30sJHt5M30gQSR7cn0sJHtyfSAwICR7bGFyZ2V9IDAgJHt4NH0sJHt5NH0gWiIgZmlsbD0iJHtzLmNvbG9yfSIvPmA7DQogICAgYSArPSBmICogTWF0aC5QSSAqIDI7DQogIH0pOw0KICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwIDE4MCAxODAiIHN0eWxlPSJ3aWR0aDoxODBweDtoZWlnaHQ6MTgwcHg7ZGlzcGxheTpibG9jazttYXJnaW46MCBhdXRvIj4ke291dH0NCiAgICA8dGV4dCB4PSI5MCIgeT0iODQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIHN0eWxlPSJmb250LXNpemU6MTFweCI-JHtlc2MobGFiZWwpfTwvdGV4dD4NCiAgICA8dGV4dCB4PSI5MCIgeT0iMTA0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBzdHlsZT0iZm9udC1zaXplOjE1cHg7Zm9udC13ZWlnaHQ6NzAwO2ZpbGw6dmFyKC0tdGV4dCkiPiR7ZXNjKHNob3J0KHRvdGFsKSl9PC90ZXh0Pjwvc3ZnPmA7DQp9DQpmdW5jdGlvbiBiYXJzKGl0ZW1zLCBvcHRzKSB7DQogIC8vIGl0ZW1zOiBbe2xhYmVsLCB2YWx1ZSwgdmFsdWUyPywgaGlnaGxpZ2h0P31dDQogIGNvbnN0IFcgPSA2MDAsIEggPSAxOTAsIFAgPSAzNCwgbiA9IGl0ZW1zLmxlbmd0aCB8fCAxLCBtYXggPSBNYXRoLm1heCgxLCAuLi5pdGVtcy5tYXAoaSA9PiBNYXRoLm1heChpLnZhbHVlLCBpLnZhbHVlMiB8fCAwKSkpOw0KICBjb25zdCBidyA9IChXIC0gUCAtIDgpIC8gbiwgaW5uZXIgPSBvcHRzICYmIG9wdHMucGFpciA_IGJ3ICogMC4zNiA6IGJ3ICogMC42Ow0KICBsZXQgZyA9ICcnOw0KICBmb3IgKGxldCBrID0gMDsgayA8PSAzOyBrKyspIHsgY29uc3QgeSA9IDEwICsgKEggLSA0MCkgKiAoMSAtIGsgLyAzKTsgZyArPSBgPGxpbmUgeDE9IiR7UH0iIHgyPSIke1d9IiB5MT0iJHt5fSIgeTI9IiR7eX0iIHN0cm9rZT0idmFyKC0tc3Ryb2tlKSIvPjx0ZXh0IHg9IiR7UCAtIDZ9IiB5PSIke3kgKyA0fSIgdGV4dC1hbmNob3I9ImVuZCI-JHtNYXRoLnJvdW5kKG1heCAqIGsgLyAzKX08L3RleHQ-YDsgfQ0KICBpdGVtcy5mb3JFYWNoKChpdCwgaSkgPT4gew0KICAgIGNvbnN0IHggPSBQICsgNCArIGkgKiBidyArIChidyAtIChvcHRzICYmIG9wdHMucGFpciA_IGlubmVyICogMiArIDQgOiBpbm5lcikpIC8gMjsNCiAgICBjb25zdCBoMSA9IChIIC0gNDApICogaXQudmFsdWUgLyBtYXgsIHkxID0gMTAgKyAoSCAtIDQwKSAtIGgxOw0KICAgIGlmIChvcHRzICYmIG9wdHMucGFpcikgew0KICAgICAgY29uc3QgaDIgPSAoSCAtIDQwKSAqIChpdC52YWx1ZTIgfHwgMCkgLyBtYXg7DQogICAgICBnICs9IGA8cmVjdCB4PSIke3h9IiB5PSIke3kxfSIgd2lkdGg9IiR7aW5uZXJ9IiBoZWlnaHQ9IiR7aDF9IiByeD0iNCIgZmlsbD0idmFyKC0tbXV0ZWQpIiBvcGFjaXR5PSIuMjgiLz5gOw0KICAgICAgZyArPSBgPHJlY3QgeD0iJHt4ICsgaW5uZXIgKyA0fSIgeT0iJHsxMCArIChIIC0gNDApIC0gaDJ9IiB3aWR0aD0iJHtpbm5lcn0iIGhlaWdodD0iJHtoMn0iIHJ4PSI0IiBmaWxsPSIke2l0LmNvbG9yIHx8ICd2YXIoLS1lbTIpJ30iLz5gOw0KICAgIH0gZWxzZSB7DQogICAgICBnICs9IGA8cmVjdCB4PSIke3h9IiB5PSIke3kxfSIgd2lkdGg9IiR7aW5uZXJ9IiBoZWlnaHQ9IiR7TWF0aC5tYXgoaDEsIGl0LnZhbHVlID8gMiA6IDApfSIgcng9IjUiIGZpbGw9InZhcigtLWVtMikiIG9wYWNpdHk9IiR7aXQuaGlnaGxpZ2h0ID09PSBmYWxzZSA_IC4zNSA6IDF9Ij48dGl0bGU-JHtlc2MoaXQubGFiZWwpfTogJHtlc2MobW9uZXkoaXQudmFsdWUpKX08L3RpdGxlPjwvcmVjdD5gOw0KICAgICAgaWYgKGl0LmRvdCkgeyBjb25zdCB5ZCA9IDEwICsgKEggLSA0MCkgKiAoMSAtIGl0LmRvdCAvIG1heCk7IGcgKz0gYDxjaXJjbGUgY3g9IiR7eCArIGlubmVyIC8gMn0iIGN5PSIke3lkfSIgcj0iNC41IiBmaWxsPSJ2YXIoLS1ibHVlKSIvPmA7IH0NCiAgICB9DQogICAgaWYgKCFvcHRzIHx8ICFvcHRzLmxhYmVsRXZlcnkgfHwgaSAlIG9wdHMubGFiZWxFdmVyeSA9PT0gMCkgZyArPSBgPHRleHQgeD0iJHtQICsgNCArIGkgKiBidyArIGJ3IC8gMn0iIHk9IiR7SCAtIDEyfSIgdGV4dC1hbmNob3I9Im1pZGRsZSI-JHtlc2MoaXQubGFiZWwpfTwvdGV4dD5gOw0KICB9KTsNCiAgaWYgKG9wdHMgJiYgb3B0cy5hdmcpIHsgY29uc3QgeSA9IDEwICsgKEggLSA0MCkgKiAoMSAtIG9wdHMuYXZnIC8gbWF4KTsgZyArPSBgPGxpbmUgeDE9IiR7UH0iIHgyPSIke1d9IiB5MT0iJHt5fSIgeTI9IiR7eX0iIHN0cm9rZT0idmFyKC0tbXV0ZWQpIiBzdHJva2UtZGFzaGFycmF5PSI0IDQiLz5gOyB9DQogIHJldHVybiBgPHN2ZyB2aWV3Qm94PSIwIDAgJHtXfSAke0h9IiBzdHlsZT0id2lkdGg6MTAwJTtoZWlnaHQ6YXV0byI-JHtnfTwvc3ZnPmA7DQp9DQpmdW5jdGlvbiBwYWNlQ2hhcnQodGhpc1J1biwgbGFzdFJ1bikgew0KICBjb25zdCBXID0gNjAwLCBIID0gMjAwLCBQID0gNDAsIG1heCA9IE1hdGgubWF4KDEsIC4uLnRoaXNSdW4sIC4uLmxhc3RSdW4pOw0KICBjb25zdCBYID0gZCA9PiBQICsgKFcgLSBQIC0gMTApICogKGQgLSAxKSAvIDMwLCBZID0gdiA9PiAxMiArIChIIC0gNDQpICogKDEgLSB2IC8gbWF4KTsNCiAgY29uc3QgcGF0aCA9IHJ1biA9PiBydW4ubWFwKCh2LCBpKSA9PiBgJHtpID8gJ0wnIDogJ00nfSR7WChpICsgMSl9LCR7WSh2KX1gKS5qb2luKCcnKTsNCiAgbGV0IGcgPSAnJzsNCiAgZm9yIChsZXQgayA9IDA7IGsgPD0gMzsgaysrKSB7IGNvbnN0IHkgPSBZKG1heCAqIGsgLyAzKTsgZyArPSBgPGxpbmUgeDE9IiR7UH0iIHgyPSIke1d9IiB5MT0iJHt5fSIgeTI9IiR7eX0iIHN0cm9rZT0idmFyKC0tc3Ryb2tlKSIvPjx0ZXh0IHg9IiR7UCAtIDZ9IiB5PSIke3kgKyA0fSIgdGV4dC1hbmNob3I9ImVuZCI-JHtNYXRoLnJvdW5kKG1heCAqIGsgLyAzKX08L3RleHQ-YDsgfQ0KICBbMSwgOCwgMTUsIDIyLCAyOV0uZm9yRWFjaChkID0-IGcgKz0gYDx0ZXh0IHg9IiR7WChkKX0iIHk9IiR7SCAtIDEwfSIgdGV4dC1hbmNob3I9Im1pZGRsZSI-JHtkfTwvdGV4dD5gKTsNCiAgaWYgKGxhc3RSdW4ubGVuZ3RoKSBnICs9IGA8cGF0aCBkPSIke3BhdGgobGFzdFJ1bil9IiBmaWxsPSJub25lIiBzdHJva2U9InZhcigtLW11dGVkKSIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtZGFzaGFycmF5PSI1IDQiIG9wYWNpdHk9Ii43Ii8-YDsNCiAgaWYgKHRoaXNSdW4ubGVuZ3RoKSB7DQogICAgZyArPSBgPHBhdGggZD0iJHtwYXRoKHRoaXNSdW4pfSBMJHtYKHRoaXNSdW4ubGVuZ3RoKX0sJHtZKDApfSBMJHtYKDEpfSwke1koMCl9IFoiIGZpbGw9InZhcigtLWVtMikiIG9wYWNpdHk9Ii4xNSIvPmA7DQogICAgZyArPSBgPHBhdGggZD0iJHtwYXRoKHRoaXNSdW4pfSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ2YXIoLS1lbTIpIiBzdHJva2Utd2lkdGg9IjMiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz5gOw0KICB9DQogIHJldHVybiBgPHN2ZyB2aWV3Qm94PSIwIDAgJHtXfSAke0h9IiBzdHlsZT0id2lkdGg6MTAwJTtoZWlnaHQ6YXV0byI-JHtnfTwvc3ZnPmA7DQp9DQpmdW5jdGlvbiByaW5nKHJhdGlvLCBjb2xvciwgc2l6ZSkgew0KICBjb25zdCByID0gMzQsIGMgPSAyICogTWF0aC5QSSAqIHIsIGYgPSBNYXRoLm1pbihyYXRpbywgMSk7DQogIHJldHVybiBgPHN2ZyB2aWV3Qm94PSIwIDAgODQgODQiIHN0eWxlPSJ3aWR0aDoke3NpemUgfHwgODR9cHg7aGVpZ2h0OiR7c2l6ZSB8fCA4NH1weDtmbGV4Om5vbmUiPg0KICAgIDxjaXJjbGUgY3g9IjQyIiBjeT0iNDIiIHI9IiR7cn0iIGZpbGw9Im5vbmUiIHN0cm9rZT0iJHtjb2xvcn0iIHN0cm9rZS1vcGFjaXR5PSIuMTUiIHN0cm9rZS13aWR0aD0iMTAiLz4NCiAgICA8Y2lyY2xlIGN4PSI0MiIgY3k9IjQyIiByPSIke3J9IiBmaWxsPSJub25lIiBzdHJva2U9IiR7Y29sb3J9IiBzdHJva2Utd2lkdGg9IjEwIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1kYXNoYXJyYXk9IiR7YyAqIGZ9ICR7Y30iIHRyYW5zZm9ybT0icm90YXRlKC05MCA0MiA0MikiLz4NCiAgICA8dGV4dCB4PSI0MiIgeT0iNDciIHRleHQtYW5jaG9yPSJtaWRkbGUiIHN0eWxlPSJmb250LXNpemU6MTVweDtmb250LXdlaWdodDo3MDA7ZmlsbDp2YXIoLS10ZXh0KSI-JHtNYXRoLnJvdW5kKHJhdGlvICogMTAwKX0lPC90ZXh0Pjwvc3ZnPmA7DQp9DQoNCi8vIC0tLS0tLS0tLS0gcm93cyAtLS0tLS0tLS0tDQpmdW5jdGlvbiB0eFJvdyh0KSB7DQogIGNvbnN0IGMgPSBjYXQodC5jYXRlZ29yeSk7DQogIGNvbnN0IHN1YiA9IFtmbXRUaW1lKHQuZCksIHQuYmFua10uZmlsdGVyKEJvb2xlYW4pLmpvaW4oJyDCtyAnKTsNCiAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJyb3ciIG9uY2xpY2s9ImVkaXRUeCgnJHt0LmlkfScpIj4ke2ljb0hUTUwoYyl9PGRpdiBjbGFzcz0ibWFpbiI-PGRpdiBjbGFzcz0idCI-JHtlc2MoYy5uYW1lKX0ke051bWJlcih0LnJldmlldykgPyAnIDxzcGFuIGNsYXNzPSJ3YXJuIj7il488L3NwYW4-JyA6ICcnfTwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9InMiPiR7ZXNjKHN1Yil9PC9kaXY-PC9kaXY-PGRpdiBjbGFzcz0iYW10ICR7dC50eXBlID09PSAnaW5jb21lJyA_ICdwb3MnIDogJyd9Ij4ke3QudHlwZSA9PT0gJ2luY29tZScgPyAnKycgOiAn4oiSJ30ke2VzYyhtb25leSh0LmFtb3VudCwgdC5jdXJyZW5jeSkpfTwvZGl2PjwvZGl2PmA7DQp9DQoNCi8vIC0tLS0tLS0tLS0gT3ZlcnZpZXcgLS0tLS0tLS0tLQ0KZnVuY3Rpb24gYnVkZ2V0U3RhdHVzKGIsIHdoaWNoKSB7DQogIGNvbnN0IGl2ID0gYnVkZ2V0SW50ZXJ2YWwoYiwgd2hpY2gpOw0KICBjb25zdCBzcGVudCA9IHN1bShtYWluQ3VyKHR4cygpKS5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyAmJiBpblJhbmdlKHQsIGl2LnMsIGl2LmUpICYmICghYi5jYXRlZ29yeSB8fCB0LmNhdGVnb3J5ID09PSBiLmNhdGVnb3J5KSkpOw0KICBjb25zdCByYXRpbyA9IHNwZW50IC8gKE51bWJlcihiLmxpbWl0KSB8fCAxKTsNCiAgY29uc3QgbGV2ZWwgPSByYXRpbyA-PSAxID8gJ292ZXInIDogcmF0aW8gPj0gTnVtYmVyKGIud2FybkF0IHx8IDAuOCkgPyAnd2FybicgOiAnb2snOw0KICByZXR1cm4geyBzcGVudCwgcmF0aW8sIGxldmVsLCBpdiwgbGVmdDogTnVtYmVyKGIubGltaXQpIC0gc3BlbnQgfTsNCn0NCmZ1bmN0aW9uIGJ1ZGdldEludGVydmFsKGIsIHdoaWNoKSB7DQogIGNvbnN0IG5vdyA9IG5ldyBEYXRlKCk7IGxldCBzLCBlOw0KICBzd2l0Y2ggKGIucGVyaW9kKSB7DQogICAgY2FzZSAnZGFpbHknOiBzID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCksIG5vdy5nZXRNb250aCgpLCBub3cuZ2V0RGF0ZSgpKTsgZSA9IG5ldyBEYXRlKHMpOyBlLnNldERhdGUoZS5nZXREYXRlKCkgKyAxKTsgYnJlYWs7DQogICAgY2FzZSAnd2Vla2x5JzogcyA9IG5ldyBEYXRlKG5vdy5nZXRGdWxsWWVhcigpLCBub3cuZ2V0TW9udGgoKSwgbm93LmdldERhdGUoKSAtICgobm93LmdldERheSgpICsgNikgJSA3KSk7IGUgPSBuZXcgRGF0ZShzKTsgZS5zZXREYXRlKGUuZ2V0RGF0ZSgpICsgNyk7IGJyZWFrOw0KICAgIGNhc2UgJ3llYXJseSc6IHMgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSwgMCwgMSk7IGUgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSArIDEsIDAsIDEpOyBicmVhazsNCiAgICBjYXNlICdjdXN0b20nOiBzID0gbmV3IERhdGUoYi5zdGFydCk7IGUgPSBuZXcgRGF0ZShiLmVuZCk7IGUuc2V0RGF0ZShlLmdldERhdGUoKSArIDEpOyBicmVhazsNCiAgICBkZWZhdWx0OiBzID0gZmlyc3RPZk1vbnRoKG5vdyk7IGUgPSBhZGRNb250aHMobm93LCAxKTsNCiAgfQ0KICBpZiAod2hpY2ggPT09ICdwcmV2aW91cycpIHsgY29uc3QgbGVuID0gZSAtIHM7IGUgPSBuZXcgRGF0ZShzKTsgcyA9IG5ldyBEYXRlKHMgLSBsZW4pOw0KICAgIGlmIChiLnBlcmlvZCA9PT0gJ21vbnRobHknKSB7IHMgPSBhZGRNb250aHMoZSwgLTEpOyB9IGlmIChiLnBlcmlvZCA9PT0gJ3llYXJseScpIHsgcyA9IG5ldyBEYXRlKGUuZ2V0RnVsbFllYXIoKSAtIDEsIDAsIDEpOyB9IH0NCiAgcmV0dXJuIHsgcywgZSB9Ow0KfQ0KZnVuY3Rpb24gcGVyaW9kTGFiZWwoYikgew0KICBpZiAoYi5wZXJpb2QgIT09ICdjdXN0b20nKSByZXR1cm4geyBkYWlseTogJ0RhaWx5Jywgd2Vla2x5OiAnV2Vla2x5JywgbW9udGhseTogJ01vbnRobHknLCB5ZWFybHk6ICdZZWFybHknIH1bYi5wZXJpb2RdIHx8ICdNb250aGx5JzsNCiAgY29uc3QgaXYgPSBidWRnZXRJbnRlcnZhbChiKTsgY29uc3QgZW5kID0gbmV3IERhdGUoaXYuZSAtIDEpOw0KICByZXR1cm4gZm10RGF0ZShpdi5zLCB7IGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KSArICcg4oCTICcgKyBmbXREYXRlKGVuZCwgeyBkYXk6ICdudW1lcmljJywgbW9udGg6ICdzaG9ydCcgfSk7DQp9DQpmdW5jdGlvbiBsZXZlbENvbG9yKGwpIHsgcmV0dXJuIGwgPT09ICdvdmVyJyA_ICd2YXIoLS1kYW5nZXIpJyA6IGwgPT09ICd3YXJuJyA_ICd2YXIoLS13YXJuKScgOiAndmFyKC0tZW0yKSc7IH0NCg0KZnVuY3Rpb24gdmlld092ZXJ2aWV3KCkgew0KICBjb25zdCBhbGwgPSBtYWluQ3VyKHR4cygpKSwgbTAgPSBTLm1vbnRoLCBtMSA9IGFkZE1vbnRocyhtMCwgMSksIG5vdyA9IG5ldyBEYXRlKCk7DQogIGNvbnN0IGlzQ3VyID0gbTAuZ2V0VGltZSgpID09PSBmaXJzdE9mTW9udGgobm93KS5nZXRUaW1lKCk7DQogIGNvbnN0IG1vbnRoID0gYWxsLmZpbHRlcih0ID0-IGluUmFuZ2UodCwgbTAsIG0xKSk7DQogIGNvbnN0IGV4cCA9IG1vbnRoLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnKSwgaW5jID0gbW9udGguZmlsdGVyKHQgPT4gdC50eXBlID09PSAnaW5jb21lJyk7DQogIGNvbnN0IHNwZW50ID0gc3VtKGV4cCksIGluY29tZSA9IHN1bShpbmMpLCBuZXQgPSBpbmNvbWUgLSBzcGVudDsNCiAgY29uc3Qgb3ZlcmFsbCA9IChTLmRhdGEuYnVkZ2V0cyB8fCBbXSkuZmluZChiID0-ICFiLmNhdGVnb3J5ICYmIChiLnBlcmlvZCB8fCAnbW9udGhseScpID09PSAnbW9udGhseScpOw0KICBjb25zdCBidWRnZXQgPSBvdmVyYWxsID8gTnVtYmVyKG92ZXJhbGwubGltaXQpIDogMDsNCiAgY29uc3QgZGF5c0luID0gbmV3IERhdGUobTAuZ2V0RnVsbFllYXIoKSwgbTAuZ2V0TW9udGgoKSArIDEsIDApLmdldERhdGUoKTsNCiAgY29uc3Qgc2FmZSA9IGJ1ZGdldCAmJiBpc0N1ciA_IE1hdGgubWF4KGJ1ZGdldCAtIHNwZW50LCAwKSAvIChkYXlzSW4gLSBub3cuZ2V0RGF0ZSgpICsgMSkgOiAwOw0KICBjb25zdCB0b2RheSA9IHN1bShleHAuZmlsdGVyKHQgPT4gc2FtZURheSh0LmQsIG5vdykpKTsNCiAgY29uc3Qgd2tTdGFydCA9IG5ldyBEYXRlKG5vdy5nZXRGdWxsWWVhcigpLCBub3cuZ2V0TW9udGgoKSwgbm93LmdldERhdGUoKSAtICgobm93LmdldERheSgpICsgNikgJSA3KSk7DQogIGNvbnN0IHdlZWsgPSBzdW0oYWxsLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnICYmIHQuZCA-PSB3a1N0YXJ0KSk7DQogIGNvbnN0IGVsYXBzZWQgPSBpc0N1ciA_IG5vdy5nZXREYXRlKCkgOiBkYXlzSW47DQogIGNvbnN0IGJ5Q2F0ID0gZ3JvdXBTdW0oZXhwLCB0ID0-IHQuY2F0ZWdvcnkpOw0KICBjb25zdCBhbGVydHMgPSAoUy5kYXRhLmJ1ZGdldHMgfHwgW10pLm1hcChiID0-ICh7IGIsIHM6IGJ1ZGdldFN0YXR1cyhiKSB9KSkuZmlsdGVyKHggPT4geC5zLmxldmVsICE9PSAnb2snKTsNCg0KICBsZXQgaHRtbCA9IGA8ZGl2IGNsYXNzPSJzd2l0Y2hlciI-PGJ1dHRvbiBvbmNsaWNrPSJTLm1vbnRoPWFkZE1vbnRocyhTLm1vbnRoLC0xKTtyZW5kZXIoKSI-4oC5PC9idXR0b24-DQogICAgPGI-JHttMC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ2xvbmcnLCB5ZWFyOiAnbnVtZXJpYycgfSl9PC9iPg0KICAgIDxidXR0b24gJHtpc0N1ciA_ICdkaXNhYmxlZCcgOiAnJ30gb25jbGljaz0iUy5tb250aD1hZGRNb250aHMoUy5tb250aCwxKTtyZW5kZXIoKSI-4oC6PC9idXR0b24-PC9kaXY-DQogIDxkaXYgY2xhc3M9Imhlcm8iIG9uY2xpY2s9ImdvKCd0cmFuc2FjdGlvbnMnKSI-DQogICAgPGRpdiBjbGFzcz0ibGJsIj48c3Bhbj5OZXQgJHtpc0N1ciA_ICd0aGlzIG1vbnRoJyA6ICdpbiAnICsgbTAudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdsb25nJyB9KX08L3NwYW4-PHNwYW4gY2xhc3M9InRpbnkiPlRyYW5zYWN0aW9ucyDigLo8L3NwYW4-PC9kaXY-DQogICAgPGRpdiBjbGFzcz0iYmlnIj4ke25ldCA-PSAwID8gJysnIDogJ-KIkid9JHtlc2MobW9uZXkoTWF0aC5hYnMobmV0KSkpfTwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImZpZ3MiPjxkaXY-PHNwYW4-4oaZIEluY29tZTwvc3Bhbj48Yj4ke2VzYyhtb25leShpbmNvbWUpKX08L2I-PC9kaXY-PGRpdj48c3Bhbj7ihpcgRXhwZW5zZXM8L3NwYW4-PGI-JHtlc2MobW9uZXkoc3BlbnQpKX08L2I-PC9kaXY-PC9kaXY-DQogICAgJHtidWRnZXQgPyBgPGRpdiBjbGFzcz0iYmFyIj48aSBzdHlsZT0id2lkdGg6JHtNYXRoLm1pbigxMDAsIHNwZW50IC8gYnVkZ2V0ICogMTAwKX0lOyR7c3BlbnQgPiBidWRnZXQgPyAnYmFja2dyb3VuZDojRkNBNUE1JyA6ICcnfSI-PC9pPjwvZGl2Pg0KICAgICAgPGRpdiBjbGFzcz0ibGJsIHRpbnkiPjxzcGFuPiR7c3BlbnQgPD0gYnVkZ2V0ID8gZXNjKG1vbmV5KGJ1ZGdldCAtIHNwZW50KSkgKyAnIGxlZnQnIDogJ092ZXIgYnkgJyArIGVzYyhtb25leShzcGVudCAtIGJ1ZGdldCkpfTwvc3Bhbj48c3Bhbj4ke01hdGgucm91bmQoc3BlbnQgLyBidWRnZXQgKiAxMDApfSUgb2YgJHtlc2Moc2hvcnQoYnVkZ2V0KSl9PC9zcGFuPjwvZGl2PmAgOiAnJ30NCiAgICAke3NhZmUgPyBgPGRpdiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4Ij7wn5uh77iPIFNhZmUgdG8gc3BlbmQ6IDxiPiR7ZXNjKG1vbmV5KHNhZmUpKX08L2I-IC8gZGF5PC9kaXY-YCA6ICcnfQ0KICAgIDxkaXYgY2xhc3M9ImNoaXBzIiBzdHlsZT0ibWFyZ2luLXRvcDoxMnB4Ij48c3BhbiBjbGFzcz0iY2hpcCI-8J-nviAke21vbnRoLmxlbmd0aH08L3NwYW4-PC9kaXY-DQogIDwvZGl2PmA7DQogIGlmIChpc0N1cikgaHRtbCArPSBgPGRpdiBjbGFzcz0iZ3JpZDMiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjE2cHgiPg0KICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPuKYgO-4jyBUb2RheTwvc3Bhbj48Yj4ke2VzYyhzaG9ydCh0b2RheSkpfTwvYj48L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7wn5OFIFRoaXMgd2Vlazwvc3Bhbj48Yj4ke2VzYyhzaG9ydCh3ZWVrKSl9PC9iPjwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPvCfk4ggRGFpbHkgYXZnPC9zcGFuPjxiPiR7ZXNjKHNob3J0KHNwZW50IC8gZWxhcHNlZCkpfTwvYj48L2Rpdj48L2Rpdj5gOw0KICBodG1sICs9ICc8ZGl2IGNsYXNzPSJjb2xzIj48ZGl2Pic7DQogIGlmIChhbGVydHMubGVuZ3RoKSBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-PHNwYW4-4pqg77iPIEJ1ZGdldCBhbGVydHM8L3NwYW4-PC9oMz4ke2FsZXJ0cy5tYXAoeCA9Pg0KICAgIGA8ZGl2IGNsYXNzPSJyb3ciIG9uY2xpY2s9ImdvKCdidWRnZXRzJykiPiR7aWNvSFRNTCh4LmIuY2F0ZWdvcnkgPyBjYXQoeC5iLmNhdGVnb3J5KSA6IHsgaWNvbjogJ_Cfjq8nLCBjb2xvcjogJyMxMEI5ODEnIH0sIDM0KX08ZGl2IGNsYXNzPSJtYWluIj48ZGl2IGNsYXNzPSJ0Ij4ke2VzYyh4LmIuY2F0ZWdvcnkgfHwgJ092ZXJhbGwnKX0gwrcgJHtlc2MocGVyaW9kTGFiZWwoeC5iKSl9PC9kaXY-PC9kaXY-DQogICAgIDxiIHN0eWxlPSJjb2xvcjoke2xldmVsQ29sb3IoeC5zLmxldmVsKX0iPiR7TWF0aC5yb3VuZCh4LnMucmF0aW8gKiAxMDApfSU8L2I-PC9kaXY-YCkuam9pbignJyl9PC9kaXY-YDsNCiAgaWYgKGJ5Q2F0Lmxlbmd0aCkgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPldoZXJlIGl0IHdlbnQgPHNtYWxsPiR7YnlDYXQubGVuZ3RofSBjYXRlZ29yaWVzPC9zbWFsbD48L2gzPg0KICAgICR7ZG9udXQoYnlDYXQubWFwKChbaywgdl0pID0-ICh7IHZhbHVlOiB2LCBjb2xvcjogY2F0KGspLmNvbG9yIH0pKSwgc3BlbnQsICdTcGVudCcpfQ0KICAgICR7YnlDYXQubWFwKChbaywgdl0pID0-IGNhdEJhcihrLCB2LCBzcGVudCwgZXhwLmZpbHRlcih0ID0-IHQuY2F0ZWdvcnkgPT09IGspLmxlbmd0aCkpLmpvaW4oJycpfTwvZGl2PmA7DQogIGh0bWwgKz0gJzwvZGl2PjxkaXY-JzsNCiAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPlJlY2VudCA8c21hbGw-JHttb250aC5sZW5ndGggPyAnJyA6ICcnfTwvc21hbGw-PC9oMz4ke21vbnRoLmxlbmd0aA0KICAgID8gbW9udGguc29ydCgoYSwgYikgPT4gYi5kIC0gYS5kKS5zbGljZSgwLCA4KS5tYXAodHhSb3cpLmpvaW4oJycpDQogICAgOiBgPGRpdiBjbGFzcz0iZW1wdHkiPjxkaXYgY2xhc3M9ImUiPvCfp748L2Rpdj5ObyB0cmFuc2FjdGlvbnMgdGhpcyBtb250aCB5ZXQuPGJyPjxzcGFuIGNsYXNzPSJzbWFsbCI-QmFuayBTTVMgZnJvbSB5b3VyIGlQaG9uZSBTaG9ydGN1dCBhcHBlYXIgaGVyZSBhdXRvbWF0aWNhbGx5Ljwvc3Bhbj48L2Rpdj5gfTwvZGl2PmA7DQogIGh0bWwgKz0gJzwvZGl2PjwvZGl2Pic7DQogIHJldHVybiBodG1sOw0KfQ0KZnVuY3Rpb24gZ3JvdXBTdW0obGlzdCwgZm4pIHsNCiAgY29uc3QgbSA9IHt9OyBsaXN0LmZvckVhY2godCA9PiB7IGNvbnN0IGsgPSBmbih0KTsgbVtrXSA9IChtW2tdIHx8IDApICsgdC5hbW91bnQ7IH0pOw0KICByZXR1cm4gT2JqZWN0LmVudHJpZXMobSkuc29ydCgoYSwgYikgPT4gYlsxXSAtIGFbMV0pOw0KfQ0KZnVuY3Rpb24gY2F0QmFyKG5hbWUsIHYsIHRvdGFsLCBjb3VudCkgew0KICBjb25zdCBjID0gY2F0KG5hbWUpLCBwY3QgPSB0b3RhbCA_IHYgLyB0b3RhbCA6IDA7DQogIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJTLnR4LmNhdD0nJHtlc2MobmFtZSl9JztnbygndHJhbnNhY3Rpb25zJykiPiR7aWNvSFRNTChjLCAzNil9PGRpdiBjbGFzcz0ibWFpbiI-DQogICAgPGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj48c3BhbiBjbGFzcz0idCI-JHtlc2MoYy5uYW1lKX08L3NwYW4-PHNwYW4gY2xhc3M9ImFtdCI-JHtlc2MobW9uZXkodikpfTwvc3Bhbj48L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJwcm9ncmVzcyI-PGkgc3R5bGU9IndpZHRoOiR7TWF0aC5tYXgoMywgcGN0ICogMTAwKX0lO2JhY2tncm91bmQ6JHtjLmNvbG9yfSI-PC9pPjwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9InMiIHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPjxzcGFuPiR7Y291bnR9IHRyYW5zYWN0aW9uJHtjb3VudCA9PT0gMSA_ICcnIDogJ3MnfTwvc3Bhbj48c3Bhbj4ke01hdGgucm91bmQocGN0ICogMTAwKX0lPC9zcGFuPjwvZGl2PjwvZGl2PjwvZGl2PmA7DQp9DQoNCi8vIC0tLS0tLS0tLS0gVHJhbnNhY3Rpb25zIC0tLS0tLS0tLS0NCmZ1bmN0aW9uIHZpZXdUcmFuc2FjdGlvbnMoKSB7DQogIGNvbnN0IGYgPSBTLnR4LCBhbGwgPSB0eHMoKTsNCiAgY29uc3QgY2F0cyA9IFsuLi5uZXcgU2V0KGFsbC5tYXAodCA9PiB0LmNhdGVnb3J5KSldLCBiYW5rcyA9IFsuLi5uZXcgU2V0KGFsbC5tYXAodCA9PiB0LmJhbmspLmZpbHRlcihCb29sZWFuKSldLnNvcnQoKTsNCiAgY29uc3QgbGlzdCA9IGFsbC5maWx0ZXIodCA9PiAoIWYuY2F0IHx8IHQuY2F0ZWdvcnkgPT09IGYuY2F0KSAmJiAoIWYuYmFuayB8fCB0LmJhbmsgPT09IGYuYmFuaykNCiAgICAmJiAoIWYuZnJvbSB8fCB0LmQgPj0gbmV3IERhdGUoZi5mcm9tKSkgJiYgKCFmLnRvIHx8IHQuZCA8IG5ldyBEYXRlKG5ldyBEYXRlKGYudG8pLmdldFRpbWUoKSArIDg2NGU1KSkNCiAgICAmJiAoIWYucSB8fCBbdC5tZXJjaGFudCwgdC5ub3RlLCB0LnJhdywgdC5iYW5rLCB0LmNhdGVnb3J5XS5qb2luKCcgJykudG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhmLnEudG9Mb3dlckNhc2UoKSkpKQ0KICAgIC5zb3J0KChhLCBiKSA9PiBiLmQgLSBhLmQpOw0KICBjb25zdCBncm91cHMgPSB7fTsgbGlzdC5mb3JFYWNoKHQgPT4geyBjb25zdCBrID0gdC5kLnRvRGF0ZVN0cmluZygpOyAoZ3JvdXBzW2tdID0gZ3JvdXBzW2tdIHx8IFtdKS5wdXNoKHQpOyB9KTsNCiAgY29uc3QgdG9kYXkgPSBuZXcgRGF0ZSgpLCB5ZXN0ID0gbmV3IERhdGUoRGF0ZS5ub3coKSAtIDg2NGU1KTsNCiAgbGV0IGh0bWwgPSBgPGRpdiBjbGFzcz0iY2FyZCIgc3R5bGU9InBhZGRpbmc6MTRweCI-DQogICAgPGlucHV0IGNsYXNzPSJmIiBwbGFjZWhvbGRlcj0i8J-UjSAgTWVyY2hhbnQsIGJhbmssIG5vdGUgb3IgU01TIHRleHQiIHZhbHVlPSIke2VzYyhmLnEpfSIgb25pbnB1dD0iUy50eC5xPXRoaXMudmFsdWU7Y2xlYXJUaW1lb3V0KHdpbmRvdy5fcSk7d2luZG93Ll9xPXNldFRpbWVvdXQocmVuZGVyLDI1MCkiPg0KICAgIDxkaXYgY2xhc3M9InNjcm9sbHgiIHN0eWxlPSJtYXJnaW4tdG9wOjEwcHgiPg0KICAgICAgPGJ1dHRvbiBjbGFzcz0iY2hpcCAkeyFmLmNhdCA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMudHguY2F0PScnO3JlbmRlcigpIj5BbGw8L2J1dHRvbj4NCiAgICAgICR7Y2F0cy5tYXAoYyA9PiBgPGJ1dHRvbiBjbGFzcz0iY2hpcCAke2YuY2F0ID09PSBjID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy50eC5jYXQ9JyR7ZXNjKGMpfSc7cmVuZGVyKCkiPiR7Y2F0KGMpLmljb259ICR7ZXNjKGNhdChjKS5zaG9ydCl9PC9idXR0b24-YCkuam9pbignJyl9DQogICAgPC9kaXY-DQogICAgPGRpdiBjbGFzcz0iZmlsdGVycyI-DQogICAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0iUy50eC5iYW5rPXRoaXMudmFsdWU7cmVuZGVyKCkiPjxvcHRpb24gdmFsdWU9IiI-QWxsIGJhbmtzPC9vcHRpb24-JHtiYW5rcy5tYXAoYiA9PiBgPG9wdGlvbiAke2YuYmFuayA9PT0gYiA_ICdzZWxlY3RlZCcgOiAnJ30-JHtlc2MoYil9PC9vcHRpb24-YCkuam9pbignJyl9PC9zZWxlY3Q-DQogICAgICA8aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGUiIHZhbHVlPSIke2YuZnJvbX0iIG9uY2hhbmdlPSJTLnR4LmZyb209dGhpcy52YWx1ZTtyZW5kZXIoKSIgdGl0bGU9IkZyb20iPg0KICAgICAgPGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtmLnRvfSIgb25jaGFuZ2U9IlMudHgudG89dGhpcy52YWx1ZTtyZW5kZXIoKSIgdGl0bGU9IlRvIj4NCiAgICA8L2Rpdj4NCiAgICAkeyhmLmNhdCB8fCBmLmJhbmsgfHwgZi5mcm9tIHx8IGYudG8gfHwgZi5xKSA_IGA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweDtkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPg0KICAgICAgPHNwYW4-JHtsaXN0Lmxlbmd0aH0gcmVzdWx0cyDCtyBzcGVudCAke2VzYyhtb25leShzdW0obWFpbkN1cihsaXN0KS5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJykpKSl9PC9zcGFuPg0KICAgICAgPGEgaHJlZj0iIyIgb25jbGljaz0iUy50eD17cTonJyxjYXQ6JycsYmFuazonJyxmcm9tOicnLHRvOicnfTtyZW5kZXIoKTtyZXR1cm4gZmFsc2UiIHN0eWxlPSJjb2xvcjp2YXIoLS1lbSkiPkNsZWFyPC9hPjwvZGl2PmAgOiAnJ30NCiAgPC9kaXY-YDsNCiAgaWYgKCFsaXN0Lmxlbmd0aCkgcmV0dXJuIGh0bWwgKyBgPGRpdiBjbGFzcz0iY2FyZCBlbXB0eSI-PGRpdiBjbGFzcz0iZSI-8J-nvjwvZGl2Pk5vIHRyYW5zYWN0aW9ucyR7Zi5xIHx8IGYuY2F0ID8gJyBtYXRjaCcgOiAnIHlldCd9LjwvZGl2PmA7DQogIE9iamVjdC5lbnRyaWVzKGdyb3VwcykuZm9yRWFjaCgoW2ssIGl0ZW1zXSkgPT4gew0KICAgIGNvbnN0IGQgPSBuZXcgRGF0ZShrKSwgc3BlbnQgPSBzdW0obWFpbkN1cihpdGVtcykuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScpKTsNCiAgICBjb25zdCBsYWJlbCA9IHNhbWVEYXkoZCwgdG9kYXkpID8gJ1RvZGF5JyA6IHNhbWVEYXkoZCwgeWVzdCkgPyAnWWVzdGVyZGF5JyA6IGZtdERhdGUoZCwgeyB3ZWVrZGF5OiAnbG9uZycsIGRheTogJ251bWVyaWMnLCBtb250aDogJ3Nob3J0JyB9KTsNCiAgICBodG1sICs9IGA8ZGl2IGNsYXNzPSJkYXloZHIiPjxzcGFuPiR7bGFiZWx9PC9zcGFuPjxzcGFuPiR7c3BlbnQgPyBlc2MobW9uZXkoc3BlbnQpKSA6ICcnfTwvc3Bhbj48L2Rpdj48ZGl2IGNsYXNzPSJjYXJkIiBzdHlsZT0icGFkZGluZzo0cHggMTRweCI-JHtpdGVtcy5tYXAodHhSb3cpLmpvaW4oJycpfTwvZGl2PmA7DQogIH0pOw0KICByZXR1cm4gaHRtbDsNCn0NCg0KLy8gLS0tLS0tLS0tLSBJbnNpZ2h0cyAtLS0tLS0tLS0tDQpmdW5jdGlvbiBpbnNJbnRlcnZhbCgpIHsNCiAgY29uc3QgSSA9IFMuaW5zLCBhID0gSS5hbmNob3I7DQogIGlmIChJLnNjb3BlID09PSAneWVhcicpIHJldHVybiB7IHM6IG5ldyBEYXRlKGEuZ2V0RnVsbFllYXIoKSwgMCwgMSksIGU6IG5ldyBEYXRlKGEuZ2V0RnVsbFllYXIoKSArIDEsIDAsIDEpIH07DQogIGlmIChJLnNjb3BlID09PSAnY3VzdG9tJykgew0KICAgIGNvbnN0IHMgPSBJLmZyb20gPyBuZXcgRGF0ZShJLmZyb20pIDogbmV3IERhdGUoRGF0ZS5ub3coKSAtIDI5ICogODY0ZTUpLCBlID0gSS50byA_IG5ldyBEYXRlKEkudG8pIDogbmV3IERhdGUoKTsNCiAgICBzLnNldEhvdXJzKDAsIDAsIDAsIDApOyBlLnNldEhvdXJzKDAsIDAsIDAsIDApOyBlLnNldERhdGUoZS5nZXREYXRlKCkgKyAxKTsgcmV0dXJuIHsgcywgZSB9Ow0KICB9DQogIHJldHVybiB7IHM6IGZpcnN0T2ZNb250aChhKSwgZTogYWRkTW9udGhzKGEsIDEpIH07DQp9DQpmdW5jdGlvbiB2aWV3SW5zaWdodHMoKSB7DQogIGNvbnN0IEkgPSBTLmlucywgYWxsID0gbWFpbkN1cih0eHMoKSkuZmlsdGVyKHQgPT4gKCFJLmNhdCB8fCB0LmNhdGVnb3J5ID09PSBJLmNhdCkgJiYgKCFJLmJhbmsgfHwgdC5iYW5rID09PSBJLmJhbmspKTsNCiAgY29uc3QgaXYgPSBpbnNJbnRlcnZhbCgpLCBub3cgPSBuZXcgRGF0ZSgpLCBpc0N1ciA9IG5vdyA-PSBpdi5zICYmIG5vdyA8IGl2LmU7DQogIGNvbnN0IGxlbiA9IGl2LmUgLSBpdi5zOw0KICBjb25zdCBwcmV2ID0gSS5zY29wZSA9PT0gJ21vbnRoJyA_IHsgczogYWRkTW9udGhzKGl2LnMsIC0xKSwgZTogaXYucyB9IDogSS5zY29wZSA9PT0gJ3llYXInID8geyBzOiBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCkgLSAxLCAwLCAxKSwgZTogaXYucyB9IDogeyBzOiBuZXcgRGF0ZShpdi5zIC0gbGVuKSwgZTogaXYucyB9Ow0KICBjb25zdCBjdXIgPSBhbGwuZmlsdGVyKHQgPT4gaW5SYW5nZSh0LCBpdi5zLCBpdi5lKSksIGV4cCA9IGN1ci5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyk7DQogIGNvbnN0IHNwZW50ID0gc3VtKGV4cCksIGluY29tZSA9IHN1bShjdXIuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnaW5jb21lJykpLCBuZXQgPSBpbmNvbWUgLSBzcGVudDsNCiAgY29uc3QgZWxhcHNlZE1zID0gaXNDdXIgPyBub3cgLSBpdi5zIDogbGVuOw0KICBjb25zdCBwcmV2U3BlbnQgPSBzdW0oYWxsLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnICYmIGluUmFuZ2UodCwgcHJldi5zLCBuZXcgRGF0ZShwcmV2LnMuZ2V0VGltZSgpICsgTWF0aC5taW4oZWxhcHNlZE1zLCBwcmV2LmUgLSBwcmV2LnMpKSkpKTsNCiAgY29uc3QgY2hhbmdlID0gcHJldlNwZW50ID8gKHNwZW50IC0gcHJldlNwZW50KSAvIHByZXZTcGVudCA6IG51bGw7DQogIGNvbnN0IGRheXMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoZWxhcHNlZE1zIC8gODY0ZTUpKTsNCiAgY29uc3QgY2F0cyA9IFsuLi5uZXcgU2V0KHR4cygpLm1hcCh0ID0-IHQuY2F0ZWdvcnkpKV0sIGJhbmtzID0gWy4uLm5ldyBTZXQodHhzKCkubWFwKHQgPT4gdC5iYW5rKS5maWx0ZXIoQm9vbGVhbikpXS5zb3J0KCk7DQogIGNvbnN0IHRpdGxlID0gSS5zY29wZSA9PT0gJ21vbnRoJyA_IGl2LnMudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdsb25nJywgeWVhcjogJ251bWVyaWMnIH0pIDogSS5zY29wZSA9PT0gJ3llYXInID8gaXYucy5nZXRGdWxsWWVhcigpIDogJyc7DQoNCiAgbGV0IGh0bWwgPSBgPGRpdiBjbGFzcz0ic2VnIj4ke1snbW9udGgnLCAneWVhcicsICdjdXN0b20nXS5tYXAoeCA9PiBgPGJ1dHRvbiBjbGFzcz0iJHtJLnNjb3BlID09PSB4ID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5pbnMuc2NvcGU9JyR7eH0nO3JlbmRlcigpIj4ke3hbMF0udG9VcHBlckNhc2UoKSArIHguc2xpY2UoMSl9PC9idXR0b24-YCkuam9pbignJyl9PC9kaXY-YDsNCiAgaHRtbCArPSBJLnNjb3BlID09PSAnY3VzdG9tJw0KICAgID8gYDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luOjEycHggMCI-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtJLmZyb219IiBvbmNoYW5nZT0iUy5pbnMuZnJvbT10aGlzLnZhbHVlO3JlbmRlcigpIj48aW5wdXQgY2xhc3M9ImYiIHR5cGU9ImRhdGUiIHZhbHVlPSIke0kudG99IiBvbmNoYW5nZT0iUy5pbnMudG89dGhpcy52YWx1ZTtyZW5kZXIoKSI-PC9kaXY-YA0KICAgIDogYDxkaXYgY2xhc3M9InN3aXRjaGVyIj48YnV0dG9uIG9uY2xpY2s9InNoaWZ0SW5zKC0xKSI-4oC5PC9idXR0b24-PGI-JHt0aXRsZX08L2I-PGJ1dHRvbiAke2lzQ3VyID8gJ2Rpc2FibGVkJyA6ICcnfSBvbmNsaWNrPSJzaGlmdElucygxKSI-4oC6PC9idXR0b24-PC9kaXY-YDsNCiAgaHRtbCArPSBgPGRpdiBjbGFzcz0iZ3JpZDIiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjE2cHgiPg0KICAgIDxzZWxlY3QgY2xhc3M9ImYiIG9uY2hhbmdlPSJTLmlucy5jYXQ9dGhpcy52YWx1ZTtyZW5kZXIoKSI-PG9wdGlvbiB2YWx1ZT0iIj5BbGwgY2F0ZWdvcmllczwvb3B0aW9uPiR7Y2F0cy5tYXAoYyA9PiBgPG9wdGlvbiB2YWx1ZT0iJHtlc2MoYyl9IiAke0kuY2F0ID09PSBjID8gJ3NlbGVjdGVkJyA6ICcnfT4ke2NhdChjKS5pY29ufSAke2VzYyhjKX08L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD4NCiAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0iUy5pbnMuYmFuaz10aGlzLnZhbHVlO3JlbmRlcigpIj48b3B0aW9uIHZhbHVlPSIiPkFsbCBiYW5rczwvb3B0aW9uPiR7YmFua3MubWFwKGIgPT4gYDxvcHRpb24gJHtJLmJhbmsgPT09IGIgPyAnc2VsZWN0ZWQnIDogJyd9PiR7ZXNjKGIpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PjwvZGl2PmA7DQogIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNvbHMiPjxkaXY-PGRpdiBjbGFzcz0iY2FyZCI-PGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2FsaWduLWl0ZW1zOmZsZXgtc3RhcnQiPg0KICAgICAgPGRpdj48ZGl2IGNsYXNzPSJtdXRlZCBzbWFsbCI-TmV0PC9kaXY-PGRpdiBzdHlsZT0iZm9udC1zaXplOjMycHg7Zm9udC13ZWlnaHQ6ODAwIiBjbGFzcz0iJHtuZXQgPj0gMCA_ICdwb3MnIDogJ25lZyd9Ij4ke25ldCA-PSAwID8gJysnIDogJ-KIkid9JHtlc2MobW9uZXkoTWF0aC5hYnMobmV0KSkpfTwvZGl2PjwvZGl2Pg0KICAgICAgJHtjaGFuZ2UgIT09IG51bGwgPyBgPHNwYW4gY2xhc3M9InBpbGwiIHN0eWxlPSJjb2xvcjoke2NoYW5nZSA-IDAuMDUgPyAndmFyKC0tZGFuZ2VyKScgOiAndmFyKC0tZW0pJ30iPiR7Y2hhbmdlID49IDAgPyAn4oaXICsnIDogJ-KGmCDiiJInfSR7TWF0aC5taW4oOTk5LCBNYXRoLnJvdW5kKE1hdGguYWJzKGNoYW5nZSkgKiAxMDApKX0lIHNwZW5kPC9zcGFuPmAgOiAnJ308L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI-DQogICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7ihpkgSW5jb21lPC9zcGFuPjxiIGNsYXNzPSJwb3MiPiR7ZXNjKG1vbmV5KGluY29tZSkpfTwvYj48L2Rpdj4NCiAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPuKGlyBTcGVudDwvc3Bhbj48Yj4ke2VzYyhtb25leShzcGVudCkpfTwvYj48L2Rpdj4NCiAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPvCfk4UgUGVyIGRheTwvc3Bhbj48Yj4ke2VzYyhtb25leShzcGVudCAvIGRheXMpKX08L2I-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7wn6e-IFRyYW5zYWN0aW9uczwvc3Bhbj48Yj4ke2N1ci5sZW5ndGh9PC9iPjwvZGl2PjwvZGl2Pg0KICAgICR7Y2hhbmdlICE9PSBudWxsID8gYDxkaXYgY2xhc3M9InRpbnkgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tdG9wOjEwcHgiPlNwZW5kaW5nIGlzICR7Y2hhbmdlID49IDAgPyAndXAnIDogJ2Rvd24nfSAke01hdGgubWluKDk5OSwgTWF0aC5yb3VuZChNYXRoLmFicyhjaGFuZ2UpICogMTAwKSl9JSB2cyB0aGUgc2FtZSBwb2ludCBvZiB0aGUgcHJldmlvdXMgJHtJLnNjb3BlID09PSAnY3VzdG9tJyA_ICdwZXJpb2QnIDogSS5zY29wZX0uPC9kaXY-YCA6ICcnfTwvZGl2PmA7DQoNCiAgLy8gVHJlbmQgY2hhcnQNCiAgaWYgKEkuc2NvcGUgPT09ICdtb250aCcpIHsNCiAgICBjb25zdCBydW4gPSAocywgZSwgdXBUbykgPT4geyBjb25zdCBieSA9IHt9OyBhbGwuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScgJiYgaW5SYW5nZSh0LCBzLCBlKSkuZm9yRWFjaCh0ID0-IGJ5W3QuZC5nZXREYXRlKCldID0gKGJ5W3QuZC5nZXREYXRlKCldIHx8IDApICsgdC5hbW91bnQpOw0KICAgICAgbGV0IHRvdCA9IDA7IHJldHVybiBBcnJheS5mcm9tKHsgbGVuZ3RoOiB1cFRvIH0sIChfLCBpKSA9PiAodG90ICs9IGJ5W2kgKyAxXSB8fCAwKSk7IH07DQogICAgY29uc3QgZFRoaXMgPSBpc0N1ciA_IG5vdy5nZXREYXRlKCkgOiBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCksIGl2LnMuZ2V0TW9udGgoKSArIDEsIDApLmdldERhdGUoKTsNCiAgICBjb25zdCB0aGlzUnVuID0gcnVuKGl2LnMsIGl2LmUsIGRUaGlzKSwgbGFzdFJ1biA9IHJ1bihwcmV2LnMsIHByZXYuZSwgbmV3IERhdGUocHJldi5zLmdldEZ1bGxZZWFyKCksIHByZXYucy5nZXRNb250aCgpICsgMSwgMCkuZ2V0RGF0ZSgpKTsNCiAgICBjb25zdCBhdFNhbWUgPSBsYXN0UnVuW01hdGgubWluKGRUaGlzLCBsYXN0UnVuLmxlbmd0aCkgLSAxXSB8fCAwLCB0b3QgPSB0aGlzUnVuW3RoaXNSdW4ubGVuZ3RoIC0gMV0gfHwgMDsNCiAgICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-U3BlbmRpbmcgcGFjZTwvaDM-PGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjhweCI-JHtlc2MobW9uZXkodG90KSl9IGJ5IGRheSAke2RUaGlzfSR7YXRTYW1lID8gYCDigJQgJHt0b3QgPD0gYXRTYW1lID8gJ2xlc3MnIDogJ21vcmUnfSB0aGFuICR7ZXNjKG1vbmV5KGF0U2FtZSkpfSBhdCB0aGlzIHBvaW50IGxhc3QgbW9udGguYCA6ICcuJ308L2Rpdj4NCiAgICAgICR7cGFjZUNoYXJ0KHRoaXNSdW4sIGxhc3RSdW4pfTxkaXYgY2xhc3M9ImxlZ2VuZCI-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tZW0yKSI-PC9pPlRoaXMgbW9udGg8L3NwYW4-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tbXV0ZWQpIj48L2k-TGFzdCBtb250aCAoZGFzaGVkKTwvc3Bhbj48L2Rpdj48L2Rpdj5gOw0KICB9IGVsc2UgaWYgKEkuc2NvcGUgPT09ICd5ZWFyJykgew0KICAgIGNvbnN0IGl0ZW1zID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogMTIgfSwgKF8sIGkpID0-IHsgY29uc3QgcyA9IG5ldyBEYXRlKGl2LnMuZ2V0RnVsbFllYXIoKSwgaSwgMSksIGUgPSBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCksIGkgKyAxLCAxKTsNCiAgICAgIGNvbnN0IGxpc3QgPSBhbGwuZmlsdGVyKHQgPT4gaW5SYW5nZSh0LCBzLCBlKSk7IHJldHVybiB7IGxhYmVsOiBzLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IG1vbnRoOiAnc2hvcnQnIH0pLCB2YWx1ZTogc3VtKGxpc3QuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScpKSwgZG90OiBzdW0obGlzdC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdpbmNvbWUnKSkgfHwgMCB9OyB9KTsNCiAgICBjb25zdCBhY3RpdmUgPSBpdGVtcy5maWx0ZXIoaSA9PiBpLnZhbHVlKTsgY29uc3QgYXZnID0gYWN0aXZlLmxlbmd0aCA_IHN1bShhY3RpdmUubWFwKGkgPT4gKHsgYW1vdW50OiBpLnZhbHVlIH0pKSkgLyBhY3RpdmUubGVuZ3RoIDogMDsNCiAgICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-TW9udGggYnkgbW9udGggPHNtYWxsPmF2ZyAke2VzYyhzaG9ydChhdmcpKX08L3NtYWxsPjwvaDM-JHtiYXJzKGl0ZW1zLCB7IGF2ZywgbGFiZWxFdmVyeTogMSB9KX0NCiAgICAgIDxkaXYgY2xhc3M9ImxlZ2VuZCI-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tZW0yKSI-PC9pPlNwZW50PC9zcGFuPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLWJsdWUpIj48L2k-SW5jb21lPC9zcGFuPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLW11dGVkKSI-PC9pPkF2ZXJhZ2U8L3NwYW4-PC9kaXY-PC9kaXY-YDsNCiAgfSBlbHNlIHsNCiAgICBjb25zdCBpdGVtcyA9IFtdOyBmb3IgKGxldCBkID0gbmV3IERhdGUoaXYucyk7IGQgPCBpdi5lICYmIGl0ZW1zLmxlbmd0aCA8IDQwMDsgZC5zZXREYXRlKGQuZ2V0RGF0ZSgpICsgMSkpIHsNCiAgICAgIGNvbnN0IHMgPSBuZXcgRGF0ZShkKSwgZSA9IG5ldyBEYXRlKGQuZ2V0VGltZSgpICsgODY0ZTUpOyBpdGVtcy5wdXNoKHsgbGFiZWw6IGZtdERhdGUocywgeyBkYXk6ICdudW1lcmljJywgbW9udGg6ICdzaG9ydCcgfSksIHZhbHVlOiBzdW0oZXhwLmZpbHRlcih0ID0-IGluUmFuZ2UodCwgcywgZSkpKSB9KTsgfQ0KICAgIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5EYWlseSBzcGVuZGluZyA8c21hbGw-JHtpdGVtcy5sZW5ndGh9IGRheXM8L3NtYWxsPjwvaDM-JHtiYXJzKGl0ZW1zLCB7IGxhYmVsRXZlcnk6IE1hdGgubWF4KDEsIE1hdGguY2VpbChpdGVtcy5sZW5ndGggLyA2KSkgfSl9PC9kaXY-YDsNCiAgfQ0KICBodG1sICs9ICc8L2Rpdj48ZGl2Pic7DQoNCiAgLy8gQnJlYWtkb3duDQogIGNvbnN0IGtleUZuID0geyBjYXRlZ29yeTogdCA9PiB0LmNhdGVnb3J5LCBtZXJjaGFudDogdCA9PiBoYXNNZXJjaGFudCh0KSA_IHQubWVyY2hhbnQgOiAnVW5rbm93bicsIGJhbms6IHQgPT4gdC5iYW5rIHx8ICdOb3Qgc2V0Jywgd2Vla2RheTogdCA9PiB0LmQudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgd2Vla2RheTogJ2xvbmcnIH0pIH1bSS5icmVha2Rvd25dOw0KICBjb25zdCBncm91cHMgPSBncm91cFN1bShleHAsIGtleUZuKS5zbGljZSgwLCBJLmJyZWFrZG93biA9PT0gJ21lcmNoYW50JyA_IDEwIDogNTApOw0KICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-QnJlYWtkb3duPC9oMz48ZGl2IGNsYXNzPSJzZWciIHN0eWxlPSJtYXJnaW4tYm90dG9tOjEycHgiPiR7WydjYXRlZ29yeScsICdtZXJjaGFudCcsICdiYW5rJywgJ3dlZWtkYXknXS5tYXAoeCA9Pg0KICAgIGA8YnV0dG9uIGNsYXNzPSIke0kuYnJlYWtkb3duID09PSB4ID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5pbnMuYnJlYWtkb3duPScke3h9JztyZW5kZXIoKSI-JHt4WzBdLnRvVXBwZXJDYXNlKCkgKyB4LnNsaWNlKDEpfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2Pg0KICAgICR7SS5icmVha2Rvd24gPT09ICdjYXRlZ29yeScgJiYgZ3JvdXBzLmxlbmd0aCA_IGRvbnV0KGdyb3Vwcy5tYXAoKFtrLCB2XSkgPT4gKHsgdmFsdWU6IHYsIGNvbG9yOiBjYXQoaykuY29sb3IgfSkpLCBzcGVudCwgJ1NwZW50JykgOiAnJ30NCiAgICAke2dyb3Vwcy5sZW5ndGggPyBncm91cHMubWFwKChbaywgdl0pID0-IHsgY29uc3QgYyA9IEkuYnJlYWtkb3duID09PSAnY2F0ZWdvcnknID8gY2F0KGspIDogeyBuYW1lOiBrLCBpY29uOiBJLmJyZWFrZG93biA9PT0gJ2JhbmsnID8gJ_Cfj6YnIDogSS5icmVha2Rvd24gPT09ICd3ZWVrZGF5JyA_ICfwn5OFJyA6ICfwn4-qJywgY29sb3I6ICcjM0I4MkY2JyB9Ow0KICAgICAgY29uc3QgcGN0ID0gc3BlbnQgPyB2IC8gc3BlbnQgOiAwLCBuID0gZXhwLmZpbHRlcih0ID0-IGtleUZuKHQpID09PSBrKS5sZW5ndGg7DQogICAgICByZXR1cm4gYDxkaXYgY2xhc3M9InJvdyIgJHtJLmJyZWFrZG93biA9PT0gJ2NhdGVnb3J5JyA_IGBvbmNsaWNrPSJTLnR4LmNhdD0nJHtlc2Moayl9JztnbygndHJhbnNhY3Rpb25zJykiYCA6ICcnfT4ke2ljb0hUTUwoYywgMzYpfTxkaXYgY2xhc3M9Im1haW4iPg0KICAgICAgICA8ZGl2IHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPjxzcGFuIGNsYXNzPSJ0Ij4ke2VzYyhrKX08L3NwYW4-PHNwYW4gY2xhc3M9ImFtdCI-JHtlc2MobW9uZXkodikpfTwvc3Bhbj48L2Rpdj4NCiAgICAgICAgPGRpdiBjbGFzcz0icHJvZ3Jlc3MiPjxpIHN0eWxlPSJ3aWR0aDoke01hdGgubWF4KDMsIHBjdCAqIDEwMCl9JTtiYWNrZ3JvdW5kOiR7Yy5jb2xvcn0iPjwvaT48L2Rpdj4NCiAgICAgICAgPGRpdiBjbGFzcz0icyIgc3R5bGU9ImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbiI-PHNwYW4-JHtufSB0cmFuc2FjdGlvbiR7biA9PT0gMSA_ICcnIDogJ3MnfTwvc3Bhbj48c3Bhbj4ke01hdGgucm91bmQocGN0ICogMTAwKX0lPC9zcGFuPjwvZGl2PjwvZGl2PjwvZGl2PmA7IH0pLmpvaW4oJycpDQogICAgICA6ICc8ZGl2IGNsYXNzPSJlbXB0eSI-Tm8gc3BlbmRpbmcgaW4gdGhpcyBwZXJpb2QuPC9kaXY-J308L2Rpdj5gOw0KDQogIC8vIE1vbnRobHkgc3VtbWFyeQ0KICBjb25zdCBtb250aHMgPSB7fTsgYWxsLmZvckVhY2godCA9PiB7IGNvbnN0IGsgPSBmaXJzdE9mTW9udGgodC5kKS5nZXRUaW1lKCk7IGNvbnN0IG0gPSBtb250aHNba10gPSBtb250aHNba10gfHwgeyBzOiAwLCBpOiAwLCBuOiAwIH07IG0ubisrOyB0LnR5cGUgPT09ICdpbmNvbWUnID8gbS5pICs9IHQuYW1vdW50IDogbS5zICs9IHQuYW1vdW50OyB9KTsNCiAgY29uc3QgbXMgPSBPYmplY3QuZW50cmllcyhtb250aHMpLnNvcnQoKGEsIGIpID0-IGJbMF0gLSBhWzBdKTsNCiAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPk1vbnRobHkgc3VtbWFyeSA8c21hbGw-TmV0PC9zbWFsbD48L2gzPiR7bXMubGVuZ3RoID8gbXMubWFwKChbaywgbV0pID0-IHsgY29uc3QgZCA9IG5ldyBEYXRlKE51bWJlcihrKSksIG4gPSBtLmkgLSBtLnM7DQogICAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJyb3ciIG9uY2xpY2s9IlMuaW5zLnNjb3BlPSdtb250aCc7Uy5pbnMuYW5jaG9yPW5ldyBEYXRlKCR7a30pO3JlbmRlcigpIj48ZGl2IGNsYXNzPSJpY28iIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLWVtU29mdCk7ZmxleC1kaXJlY3Rpb246Y29sdW1uO2ZvbnQtc2l6ZToxMXB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjp2YXIoLS1lbSkiPiR7ZC50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ3Nob3J0JyB9KS50b1VwcGVyQ2FzZSgpfTxzcGFuIHN0eWxlPSJjb2xvcjp2YXIoLS10ZXh0KTtmb250LXNpemU6MTFweCI-JHtTdHJpbmcoZC5nZXRGdWxsWWVhcigpKS5zbGljZSgyKX08L3NwYW4-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJtYWluIj48ZGl2IGNsYXNzPSJ0Ij4ke2QudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdsb25nJywgeWVhcjogJ251bWVyaWMnIH0pfTwvZGl2PjxkaXYgY2xhc3M9InMiPlNwZW50ICR7ZXNjKG1vbmV5KG0ucykpfSDCtyBJbiAke2VzYyhtb25leShtLmkpKX08L2Rpdj48L2Rpdj4NCiAgICAgIDxkaXYgY2xhc3M9ImFtdCAke24gPj0gMCA_ICdwb3MnIDogJ25lZyd9Ij4ke24gPj0gMCA_ICcrJyA6ICfiiJInfSR7ZXNjKG1vbmV5KE1hdGguYWJzKG4pKSl9PC9kaXY-PC9kaXY-YDsgfSkuam9pbignJykgOiAnPGRpdiBjbGFzcz0iZW1wdHkiPk1vbnRocyBhcHBlYXIgYXMgdHJhbnNhY3Rpb25zIGFyZSByZWNvcmRlZC48L2Rpdj4nfTwvZGl2PmA7DQogIHJldHVybiBodG1sICsgJzwvZGl2PjwvZGl2Pic7DQp9DQpmdW5jdGlvbiBzaGlmdElucyhuKSB7IGNvbnN0IGEgPSBTLmlucy5hbmNob3I7IFMuaW5zLmFuY2hvciA9IFMuaW5zLnNjb3BlID09PSAneWVhcicgPyBuZXcgRGF0ZShhLmdldEZ1bGxZZWFyKCkgKyBuLCAwLCAxKSA6IGFkZE1vbnRocyhhLCBuKTsgcmVuZGVyKCk7IH0NCg0KLy8gLS0tLS0tLS0tLSBCdWRnZXRzIC0tLS0tLS0tLS0NCmZ1bmN0aW9uIHZpZXdCdWRnZXRzKCkgew0KICBjb25zdCBCID0gUy5idWQsIGJ1ZGdldHMgPSBTLmRhdGEuYnVkZ2V0cyB8fCBbXTsNCiAgaWYgKCFidWRnZXRzLmxlbmd0aCkgcmV0dXJuIGA8ZGl2IGNsYXNzPSJjYXJkIGVtcHR5Ij48ZGl2IGNsYXNzPSJlIj7wn46vPC9kaXY-PGI-U2V0IHlvdXIgZmlyc3QgYnVkZ2V0PC9iPjxwIGNsYXNzPSJzbWFsbCI-T3ZlcmFsbCBvciBwZXIgY2F0ZWdvcnkg4oCUIGRhaWx5LCB3ZWVrbHksIG1vbnRobHksIHllYXJseSBvciBhIGN1c3RvbSBkYXRlIHJhbmdlLiBZb3UncmUgYWxlcnRlZCBhdCB5b3VyIHdhcm5pbmcgbGV2ZWwgYW5kIHdoZW4gaXQncyB1c2VkIHVwLjwvcD4NCiAgICA8YnV0dG9uIGNsYXNzPSJidG4gcCIgb25jbGljaz0iZWRpdEJ1ZGdldCgpIj5BZGQgYnVkZ2V0PC9idXR0b24-PC9kaXY-YDsNCiAgY29uc3Qgd2hpY2ggPSBCLndpbmRvdzsNCiAgY29uc3QgbGlzdCA9IGJ1ZGdldHMubWFwKGIgPT4gKHsgYiwgczogYnVkZ2V0U3RhdHVzKGIsIHdoaWNoKSwgcDogYnVkZ2V0U3RhdHVzKGIsICdwcmV2aW91cycpIH0pKQ0KICAgIC5maWx0ZXIoeCA9PiAoIUIucGVyaW9kIHx8IHguYi5wZXJpb2QgPT09IEIucGVyaW9kKSAmJiAoIUIuc3RhdHVzIHx8IHgucy5sZXZlbCA9PT0gQi5zdGF0dXMpKS5zb3J0KChhLCBiKSA9PiBiLnMucmF0aW8gLSBhLnMucmF0aW8pOw0KICBjb25zdCBiYXNpcyA9IGxpc3Quc29tZSh4ID0-ICF4LmIuY2F0ZWdvcnkpID8gbGlzdC5maWx0ZXIoeCA9PiAheC5iLmNhdGVnb3J5KSA6IGxpc3Q7DQogIGNvbnN0IGJ1ZGdldGVkID0gYmFzaXMucmVkdWNlKChhLCB4KSA9PiBhICsgTnVtYmVyKHguYi5saW1pdCksIDApLCBzcGVudCA9IGJhc2lzLnJlZHVjZSgoYSwgeCkgPT4gYSArIHgucy5zcGVudCwgMCk7DQogIGNvbnN0IHJhdGlvID0gYnVkZ2V0ZWQgPyBzcGVudCAvIGJ1ZGdldGVkIDogMCwgY29sb3IgPSByYXRpbyA-PSAxID8gJ3ZhcigtLWRhbmdlciknIDogcmF0aW8gPj0gMC44ID8gJ3ZhcigtLXdhcm4pJyA6ICd2YXIoLS1lbTIpJzsNCiAgY29uc3QgcGVyaW9kcyA9IFsuLi5uZXcgU2V0KGJ1ZGdldHMubWFwKGIgPT4gYi5wZXJpb2QpKV07DQogIGxldCBodG1sID0gYDxkaXYgY2xhc3M9InNlZyI-JHtbWydjdXJyZW50JywgJ1RoaXMgcGVyaW9kJ10sIFsncHJldmlvdXMnLCAnUHJldmlvdXMgcGVyaW9kJ11dLm1hcCgoW2ssIGxdKSA9PiBgPGJ1dHRvbiBjbGFzcz0iJHt3aGljaCA9PT0gayA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMuYnVkLndpbmRvdz0nJHtrfSc7cmVuZGVyKCkiPiR7bH08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJzY3JvbGx4IiBzdHlsZT0ibWFyZ2luOjEycHggMCAxNnB4Ij4NCiAgICAgIDxidXR0b24gY2xhc3M9ImNoaXAgJHshQi5wZXJpb2QgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmJ1ZC5wZXJpb2Q9Jyc7cmVuZGVyKCkiPkFsbDwvYnV0dG9uPg0KICAgICAgJHtwZXJpb2RzLm1hcChwID0-IGA8YnV0dG9uIGNsYXNzPSJjaGlwICR7Qi5wZXJpb2QgPT09IHAgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmJ1ZC5wZXJpb2Q9JyR7cH0nO3JlbmRlcigpIj4ke3BlcmlvZExhYmVsKHsgcGVyaW9kOiBwIH0pfTwvYnV0dG9uPmApLmpvaW4oJycpfQ0KICAgICAgPHNwYW4gc3R5bGU9IndpZHRoOjFweDtiYWNrZ3JvdW5kOnZhcigtLXN0cm9rZSkiPjwvc3Bhbj4NCiAgICAgICR7W1snb3ZlcicsICfimqDvuI8gT3ZlciddLCBbJ3dhcm4nLCAn4pePIE5lYXIgbGltaXQnXSwgWydvaycsICfinJMgT24gdHJhY2snXV0ubWFwKChbaywgbF0pID0-IGA8YnV0dG9uIGNsYXNzPSJjaGlwICR7Qi5zdGF0dXMgPT09IGsgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmJ1ZC5zdGF0dXM9Uy5idWQuc3RhdHVzPT09JyR7a30nPycnOicke2t9JztyZW5kZXIoKSI-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpfQ0KICAgIDwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImNvbHMiPjxkaXY-PGRpdiBjbGFzcz0iY2FyZCI-PGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2dhcDoxNnB4O2FsaWduLWl0ZW1zOmNlbnRlciI-JHtyaW5nKHJhdGlvLCBjb2xvcil9DQogICAgICA8ZGl2PjxkaXYgY2xhc3M9Im11dGVkIHNtYWxsIj4ke3doaWNoID09PSAnY3VycmVudCcgPyAnQnVkZ2V0IHZzIGFjdHVhbCcgOiAnUHJldmlvdXMgcGVyaW9kJ308L2Rpdj48ZGl2IHN0eWxlPSJmb250LXNpemU6MjRweDtmb250LXdlaWdodDo4MDAiPiR7ZXNjKG1vbmV5KHNwZW50KSl9PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCI-b2YgJHtlc2MobW9uZXkoYnVkZ2V0ZWQpKX0gYnVkZ2V0ZWQ8L2Rpdj48L2Rpdj48L2Rpdj4NCiAgICAgIDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luLXRvcDoxNHB4Ij4NCiAgICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-JHtidWRnZXRlZCAtIHNwZW50ID49IDAgPyAnUmVtYWluaW5nJyA6ICdPdmVyIGJ5J308L3NwYW4-PGIgY2xhc3M9IiR7YnVkZ2V0ZWQgLSBzcGVudCA-PSAwID8gJ3BvcycgOiAnbmVnJ30iPiR7ZXNjKG1vbmV5KE1hdGguYWJzKGJ1ZGdldGVkIC0gc3BlbnQpKSl9PC9iPjwvZGl2Pg0KICAgICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj5CdWRnZXRzPC9zcGFuPjxiPiR7bGlzdC5sZW5ndGh9PC9iPjwvZGl2Pg0KICAgICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj5OZWFyIGxpbWl0PC9zcGFuPjxiIGNsYXNzPSIke2xpc3Quc29tZSh4ID0-IHgucy5sZXZlbCA9PT0gJ3dhcm4nKSA_ICd3YXJuJyA6ICcnfSI-JHtsaXN0LmZpbHRlcih4ID0-IHgucy5sZXZlbCA9PT0gJ3dhcm4nKS5sZW5ndGh9PC9iPjwvZGl2Pg0KICAgICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj5PdmVyPC9zcGFuPjxiIGNsYXNzPSIke2xpc3Quc29tZSh4ID0-IHgucy5sZXZlbCA9PT0gJ292ZXInKSA_ICduZWcnIDogJyd9Ij4ke2xpc3QuZmlsdGVyKHggPT4geC5zLmxldmVsID09PSAnb3ZlcicpLmxlbmd0aH08L2I-PC9kaXY-PC9kaXY-PC9kaXY-YDsNCiAgY29uc3QgY2hhcnRJdGVtcyA9IChsaXN0LmZpbHRlcih4ID0-IHguYi5jYXRlZ29yeSkubGVuZ3RoID8gbGlzdC5maWx0ZXIoeCA9PiB4LmIuY2F0ZWdvcnkpIDogbGlzdCkuc2xpY2UoMCwgOCkNCiAgICAubWFwKHggPT4gKHsgbGFiZWw6IHguYi5jYXRlZ29yeSA_IGNhdCh4LmIuY2F0ZWdvcnkpLnNob3J0IDogJ092ZXJhbGwnLCB2YWx1ZTogTnVtYmVyKHguYi5saW1pdCksIHZhbHVlMjogeC5zLnNwZW50LCBjb2xvcjogbGV2ZWxDb2xvcih4LnMubGV2ZWwpIH0pKTsNCiAgaWYgKGNoYXJ0SXRlbXMubGVuZ3RoKSBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-QnVkZ2V0IHZzIGFjdHVhbCA8c21hbGw-JHt3aGljaCA9PT0gJ2N1cnJlbnQnID8gJ1RoaXMgcGVyaW9kJyA6ICdQcmV2aW91cyd9PC9zbWFsbD48L2gzPiR7YmFycyhjaGFydEl0ZW1zLCB7IHBhaXI6IHRydWUgfSl9DQogICAgPGRpdiBjbGFzcz0ibGVnZW5kIj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1tdXRlZCk7b3BhY2l0eTouNCI-PC9pPkJ1ZGdldDwvc3Bhbj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1lbTIpIj48L2k-QWN0dWFsPC9zcGFuPjwvZGl2PjwvZGl2PmA7DQogIGh0bWwgKz0gYDwvZGl2PjxkaXY-PGRpdiBjbGFzcz0iY2FyZCI-PGgzPkJ1ZGdldHMgPGJ1dHRvbiBjbGFzcz0iYnRuIHAiIHN0eWxlPSJwYWRkaW5nOjdweCAxMnB4IiBvbmNsaWNrPSJlZGl0QnVkZ2V0KCkiPisgQWRkPC9idXR0b24-PC9oMz4ke2xpc3QubGVuZ3RoID8gbGlzdC5tYXAoeCA9PiB7DQogICAgY29uc3QgYyA9IHguYi5jYXRlZ29yeSA_IGNhdCh4LmIuY2F0ZWdvcnkpIDogeyBuYW1lOiAnT3ZlcmFsbCcsIGljb246ICfwn46vJywgY29sb3I6ICcjMTBCOTgxJyB9OyBjb25zdCBkID0geC5wLnNwZW50ID8gKHgucy5zcGVudCAtIHgucC5zcGVudCkgLyB4LnAuc3BlbnQgOiBudWxsOw0KICAgIGNvbnN0IHRpbWVMZWZ0ID0gKCgpID0-IHsgY29uc3QgbXMgPSB4LnMuaXYuZSAtIERhdGUubm93KCk7IGlmIChtcyA8PSAwKSByZXR1cm4gJ0VuZGVkJzsgaWYgKHgucy5pdi5zID4gRGF0ZS5ub3coKSkgcmV0dXJuICdOb3Qgc3RhcnRlZCc7IGNvbnN0IGRkID0gTWF0aC5jZWlsKG1zIC8gODY0ZTUpOyByZXR1cm4gZGQgPD0gMSA_ICdSZXNldHMgdG9tb3Jyb3cnIDogZGQgKyAnIGRheXMgbGVmdCc7IH0pKCk7DQogICAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJyb3ciIG9uY2xpY2s9ImVkaXRCdWRnZXQoJyR7eC5iLmlkfScpIj4ke2ljb0hUTUwoYywgNDApfTxkaXYgY2xhc3M9Im1haW4iPg0KICAgICAgPGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2dhcDo4cHgiPjxzcGFuIGNsYXNzPSJ0Ij4ke2VzYyh4LmIuY2F0ZWdvcnkgPyBjLnNob3J0IDogJ092ZXJhbGwnKX0gPHNwYW4gY2xhc3M9InBpbGwgdGlueSI-JHtlc2MocGVyaW9kTGFiZWwoeC5iKSl9PC9zcGFuPjwvc3Bhbj4NCiAgICAgICAgPHNwYW4gY2xhc3M9ImFtdCI-JHtlc2Moc2hvcnQoeC5zLnNwZW50KSl9IC8gJHtOdW1iZXIoeC5iLmxpbWl0KS50b0xvY2FsZVN0cmluZygpfTwvc3Bhbj48L2Rpdj4NCiAgICAgIDxkaXYgY2xhc3M9InByb2dyZXNzIj48aSBzdHlsZT0id2lkdGg6JHtNYXRoLm1heCgzLCBNYXRoLm1pbigxMDAsIHgucy5yYXRpbyAqIDEwMCkpfSU7YmFja2dyb3VuZDoke2xldmVsQ29sb3IoeC5zLmxldmVsKX0iPjwvaT48L2Rpdj4NCiAgICAgIDxkaXYgY2xhc3M9InMiIHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47Z2FwOjhweCI-PHNwYW4gc3R5bGU9ImNvbG9yOiR7eC5zLmxldmVsID09PSAnb2snID8gJ2luaGVyaXQnIDogbGV2ZWxDb2xvcih4LnMubGV2ZWwpfSI-JHt4LnMubGVmdCA-PSAwID8gZXNjKHNob3J0KHgucy5sZWZ0KSkgKyAnIGxlZnQnIDogJ092ZXIgYnkgJyArIGVzYyhzaG9ydCgteC5zLmxlZnQpKX08L3NwYW4-DQogICAgICAgIDxzcGFuPiR7d2hpY2ggPT09ICdjdXJyZW50JyAmJiBkICE9PSBudWxsID8gYDxzcGFuIHN0eWxlPSJjb2xvcjoke2QgPiAwLjA1ID8gJ3ZhcigtLWRhbmdlciknIDogJ3ZhcigtLWVtKSd9Ij4ke2QgPj0gMCA_ICfilrInIDogJ-KWvCd9ICR7TWF0aC5taW4oOTk5LCBNYXRoLnJvdW5kKE1hdGguYWJzKGQpICogMTAwKSl9JSB2cyBsYXN0PC9zcGFuPiDCtyBgIDogJyd9JHt0aW1lTGVmdH08L3NwYW4-PC9kaXY-PC9kaXY-PC9kaXY-YDsgfSkuam9pbignJykNCiAgICA6ICc8ZGl2IGNsYXNzPSJlbXB0eSI-Tm8gYnVkZ2V0cyBtYXRjaCB0aGUgZmlsdGVycy48L2Rpdj4nfTwvZGl2PjwvZGl2PjwvZGl2PmA7DQogIHJldHVybiBodG1sOw0KfQ0KDQovLyAtLS0tLS0tLS0tIFNldHRpbmdzIC0tLS0tLS0tLS0NCmZ1bmN0aW9uIHZpZXdTZXR0aW5ncygpIHsNCiAgY29uc3QgdXJsID0gUy5kYXRhLnVybCB8fCAnKGRlcGxveSB0aGUgd2ViIGFwcCB0byBnZXQgaXRzIFVSTCknOw0KICBjb25zdCBjdXJzID0gWydCSEQnLCAnS1dEJywgJ1NBUicsICdBRUQnLCAnUUFSJywgJ09NUicsICdVU0QnLCAnRVVSJywgJ0dCUCcsICdJTlInLCAnUEtSJ107DQogIHJldHVybiBgPGRpdiBjbGFzcz0iY29scyI-PGRpdj4NCiAgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPlByZWZlcmVuY2VzPC9oMz48bGFiZWwgY2xhc3M9ImwiPk1haW4gY3VycmVuY3k8L2xhYmVsPg0KICAgIDxzZWxlY3QgY2xhc3M9ImYiIG9uY2hhbmdlPSJzZXRDdXJyZW5jeSh0aGlzLnZhbHVlKSI-JHtjdXJzLm1hcChjID0-IGA8b3B0aW9uICR7Uy5kYXRhLmN1cnJlbmN5ID09PSBjID8gJ3NlbGVjdGVkJyA6ICcnfT4ke2N9PC9vcHRpb24-YCkuam9pbignJyl9PC9zZWxlY3Q-PC9kaXY-DQogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5DYXRlZ29yaWVzIDxidXR0b24gY2xhc3M9ImJ0biBwIiBzdHlsZT0icGFkZGluZzo3cHggMTJweCIgb25jbGljaz0ibmV3Q2F0ZWdvcnkoKSI-KyBBZGQ8L2J1dHRvbj48L2gzPg0KICAgICR7KFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5sZW5ndGggPyBTLmRhdGEuY2F0ZWdvcmllcy5tYXAoYyA9PiBgPGRpdiBjbGFzcz0icm93IiBzdHlsZT0iY3Vyc29yOmRlZmF1bHQiPiR7aWNvSFRNTCh7IGljb246IGMuaWNvbiwgY29sb3I6IGMuY29sb3IgfSwgMzYpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9PC9kaXY-PC9kaXY-DQogICAgICA8YnV0dG9uIGNsYXNzPSJidG4gZCIgb25jbGljaz0iZGVsQ2F0ZWdvcnkoJyR7ZXNjKGMubmFtZSl9JykiPkRlbGV0ZTwvYnV0dG9uPjwvZGl2PmApLmpvaW4oJycpIDogJzxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5CdWlsdC1pbiBjYXRlZ29yaWVzIGFyZSBhbHdheXMgYXZhaWxhYmxlLiBBZGQgeW91ciBvd24gaGVyZS48L2Rpdj4nfTwvZGl2Pg0KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-RGF0YTwvaDM-PGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjEwcHgiPkV2ZXJ5dGhpbmcgbGl2ZXMgaW4geW91ciBHb29nbGUgU2hlZXQgKHRhYnM6IFRyYW5zYWN0aW9ucywgQnVkZ2V0cywgQ2F0ZWdvcmllcykuPC9kaXY-DQogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJleHBvcnRDc3YoKSI-4qyH77iPIEV4cG9ydCBDU1Y8L2J1dHRvbj4gPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJsb2FkKCkiPuKGuyBSZWZyZXNoPC9idXR0b24-PC9kaXY-DQogIDwvZGl2PjxkaXY-DQogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5pUGhvbmUgU2hvcnRjdXQ8L2gzPg0KICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5BY3Rpb246IDxiPkdldCBDb250ZW50cyBvZiBVUkw8L2I-IMK3IE1ldGhvZCA8Yj5QT1NUPC9iPiDCtyBSZXF1ZXN0IEJvZHkgPGI-SlNPTjwvYj48L2Rpdj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPlVSTDwvbGFiZWw-PGRpdiBjbGFzcz0iY29kZSI-JHtlc2ModXJsKX08L2Rpdj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPkpTT04gZmllbGRzIChiYW5rIFNNUyk8L2xhYmVsPg0KICAgIDxkaXYgY2xhc3M9ImNvZGUiPmsgPSAke2VzYyhLRVkpfTxicj50ZXh0ID0gU2hvcnRjdXQgSW5wdXQg4oC6IE1lc3NhZ2U8YnI-c2VuZGVyID0gU2hvcnRjdXQgSW5wdXQg4oC6IFNlbmRlcjxicj5iYW5rID0gKG9wdGlvbmFsIGxhYmVsLCBlLmcuIEtGSCk8YnI-cmVjb3JkQXMgPSBleHBlbnNlIHwgYXV0bzwvZGl2Pg0KICAgIDxsYWJlbCBjbGFzcz0ibCI-SlNPTiBmaWVsZHMgKEFwcGxlIFBheSAvIFdhbGxldCk8L2xhYmVsPg0KICAgIDxkaXYgY2xhc3M9ImNvZGUiPmsgPSAke2VzYyhLRVkpfTxicj5raW5kID0gd2FsbGV0PGJyPmFtb3VudCA9IFNob3J0Y3V0IElucHV0IOKAuiBBbW91bnQ8YnI-bWVyY2hhbnQgPSBTaG9ydGN1dCBJbnB1dCDigLogTWVyY2hhbnQ8YnI-Y2FyZCA9IFNob3J0Y3V0IElucHV0IOKAuiBOYW1lPC9kaXY-DQogICAgPGRpdiBjbGFzcz0idGlueSBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-S2VlcCB0aGlzIGtleSBwcml2YXRlIOKAlCBhbnlvbmUgd2l0aCBpdCBjYW4gYWRkIGVudHJpZXMuPC9kaXY-PC9kaXY-DQogIDwvZGl2PjwvZGl2PmA7DQp9DQphc3luYyBmdW5jdGlvbiBzZXRDdXJyZW5jeShjKSB7IGF3YWl0IGNhbGwoJ2FwaV9zZXRDdXJyZW5jeScsIGMpOyBTLmRhdGEuY3VycmVuY3kgPSBjOyB0b2FzdCgnTWFpbiBjdXJyZW5jeTogJyArIGMpOyByZW5kZXIoKTsgfQ0KZnVuY3Rpb24gZXhwb3J0Q3N2KCkgew0KICBjb25zdCBjb2xzID0gWydkYXRlJywgJ3R5cGUnLCAnY2F0ZWdvcnknLCAnbWVyY2hhbnQnLCAnYW1vdW50JywgJ2N1cnJlbmN5JywgJ2JhbmsnLCAnYWNjb3VudCcsICdzb3VyY2UnLCAnbm90ZScsICdyYXcnXTsNCiAgY29uc3QgY3N2ID0gW2NvbHMuam9pbignLCcpXS5jb25jYXQoUy5kYXRhLnRyYW5zYWN0aW9ucy5tYXAodCA9PiBjb2xzLm1hcChjID0-IGAiJHtTdHJpbmcodFtjXSA_PyAnJykucmVwbGFjZSgvIi9nLCAnIiInKX0iYCkuam9pbignLCcpKSkuam9pbignXG4nKTsNCiAgY29uc3QgYSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2EnKTsgYS5ocmVmID0gVVJMLmNyZWF0ZU9iamVjdFVSTChuZXcgQmxvYihbY3N2XSwgeyB0eXBlOiAndGV4dC9jc3YnIH0pKTsgYS5kb3dubG9hZCA9ICdwb2NrZXQtcHVsc2UuY3N2JzsgYS5jbGljaygpOw0KfQ0KDQovLyAtLS0tLS0tLS0tIE1vZGFscyAtLS0tLS0tLS0tDQpmdW5jdGlvbiBvcGVuTW9kYWwoaHRtbCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hlZXQnKS5pbm5lckhUTUwgPSBodG1sOyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5jbGFzc0xpc3QuYWRkKCdvbicpOyB9DQpmdW5jdGlvbiBjbG9zZU1vZGFsKCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5jbGFzc0xpc3QucmVtb3ZlKCdvbicpOyB9DQpkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGUgPT4geyBpZiAoZS50YXJnZXQuaWQgPT09ICdtb2RhbCcpIGNsb3NlTW9kYWwoKTsgfSk7DQpkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWRkQnRuJykub25jbGljayA9ICgpID0-IHsNCiAgaWYgKFMudGFiID09PSAnYnVkZ2V0cycpIHJldHVybiBlZGl0QnVkZ2V0KCk7DQogIG9wZW5Nb2RhbChgPGgyPkFkZCA8YnV0dG9uIGNsYXNzPSJjbG9zZSIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj7inJU8L2J1dHRvbj48L2gyPg0KICAgIDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luLXRvcDoxMnB4Ij48YnV0dG9uIGNsYXNzPSJidG4iIHN0eWxlPSJwYWRkaW5nOjE4cHgiIG9uY2xpY2s9ImVkaXRUeCgpIj7inI3vuI88YnI-QWRkIG1hbnVhbGx5PC9idXR0b24-DQogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIiBzdHlsZT0icGFkZGluZzoxOHB4IiBvbmNsaWNrPSJwYXN0ZVNtcygpIj7wn5OLPGJyPlBhc3RlIGJhbmsgU01TPC9idXR0b24-PC9kaXY-YCk7DQp9Ow0KDQpsZXQgRiA9IG51bGw7DQpmdW5jdGlvbiBlZGl0VHgoaWQpIHsNCiAgY29uc3QgdCA9IGlkID8gUy5kYXRhLnRyYW5zYWN0aW9ucy5maW5kKHggPT4geC5pZCA9PT0gaWQpIDogbnVsbDsNCiAgRiA9IHQgPyBPYmplY3QuYXNzaWduKHt9LCB0LCB7IGRhdGU6IGxvY2FsSW5wdXQobmV3IERhdGUodC5kYXRlKSksIGFtb3VudDogTnVtYmVyKHQuYW1vdW50KS50b0ZpeGVkKGRlYyh0LmN1cnJlbmN5KSkgfSkNCiAgICAgICAgOiB7IHR5cGU6ICdleHBlbnNlJywgYW1vdW50OiAnJywgY3VycmVuY3k6IFMuZGF0YS5jdXJyZW5jeSwgY2F0ZWdvcnk6ICdPdGhlcicsIG1lcmNoYW50OiAnJywgYmFuazogJycsIGFjY291bnQ6ICcnLCBub3RlOiAnJywgZGF0ZTogbG9jYWxJbnB1dChuZXcgRGF0ZSgpKSwgc291cmNlOiAnbWFudWFsJywgcmF3OiAnJywgcGhvdG86ICcnIH07DQogIGlmIChGLm1lcmNoYW50ID09PSAnVW5rbm93bicpIEYubWVyY2hhbnQgPSAnJzsNCiAgRi5yZW1lbWJlciA9IHRydWU7DQogIGRyYXdFZGl0KCk7DQp9DQpmdW5jdGlvbiBsb2NhbElucHV0KGQpIHsgY29uc3QgcCA9IG4gPT4gU3RyaW5nKG4pLnBhZFN0YXJ0KDIsICcwJyk7IHJldHVybiBgJHtkLmdldEZ1bGxZZWFyKCl9LSR7cChkLmdldE1vbnRoKCkgKyAxKX0tJHtwKGQuZ2V0RGF0ZSgpKX1UJHtwKGQuZ2V0SG91cnMoKSl9OiR7cChkLmdldE1pbnV0ZXMoKSl9YDsgfQ0KZnVuY3Rpb24gZHJhd0VkaXQoKSB7DQogIGNvbnN0IGNhdHMgPSBhbGxDYXRzKCkuZmlsdGVyKGMgPT4gRi50eXBlID09PSAnaW5jb21lJyB8fCBjLm5hbWUgIT09ICdJbmNvbWUnKTsNCiAgb3Blbk1vZGFsKGA8aDI-JHtGLmlkID8gJ0VkaXQnIDogRi50eXBlID09PSAnaW5jb21lJyA_ICdOZXcgaW5jb21lJyA6ICdOZXcgZXhwZW5zZSd9IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-DQogICAgJHtGLmlkID8gJycgOiBgPGJ1dHRvbiBjbGFzcz0iYnRuIiBzdHlsZT0id2lkdGg6MTAwJTttYXJnaW4tdG9wOjhweCIgb25jbGljaz0icGFzdGVTbXModHJ1ZSkiPvCfk4sgRmlsbCBmcm9tIGEgYmFuayBTTVM8L2J1dHRvbj5gfQ0KICAgIDxkaXYgY2xhc3M9InNlZyIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI-JHtbJ2V4cGVuc2UnLCAnaW5jb21lJ10ubWFwKHggPT4gYDxidXR0b24gY2xhc3M9IiR7Ri50eXBlID09PSB4ID8gJ29uJyA6ICcnfSIgb25jbGljaz0iRi50eXBlPScke3h9JztkcmF3RWRpdCgpIj4ke3ggPT09ICdleHBlbnNlJyA_ICdFeHBlbnNlJyA6ICdJbmNvbWUnfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImFtb3VudCI-PHNlbGVjdCBjbGFzcz0iZiIgc3R5bGU9IndpZHRoOmF1dG8iIG9uY2hhbmdlPSJGLmN1cnJlbmN5PXRoaXMudmFsdWUiPiR7WydCSEQnLCAnS1dEJywgJ1NBUicsICdBRUQnLCAnUUFSJywgJ09NUicsICdVU0QnLCAnRVVSJywgJ0dCUCcsICdJTlInXS5tYXAoYyA9PiBgPG9wdGlvbiAke0YuY3VycmVuY3kgPT09IGMgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Y308L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD4NCiAgICAgIDxpbnB1dCBpZD0iYW10IiBpbnB1dG1vZGU9ImRlY2ltYWwiIHBsYWNlaG9sZGVyPSIwIiB2YWx1ZT0iJHtGLmFtb3VudH0iIG9uaW5wdXQ9IkYuYW1vdW50PXRoaXMudmFsdWUiIGNsYXNzPSIke0YudHlwZSA9PT0gJ2luY29tZScgPyAncG9zJyA6ICcnfSI-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5DYXRlZ29yeTwvbGFiZWw-PGRpdiBjbGFzcz0iY2F0Z3JpZCI-JHtjYXRzLm1hcChjID0-IGA8YnV0dG9uIGNsYXNzPSJjYXQgJHtGLmNhdGVnb3J5ID09PSBjLm5hbWUgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJGLmNhdGVnb3J5PScke2VzYyhjLm5hbWUpfSc7ZHJhd0VkaXQoKSI-JHtpY29IVE1MKGMpfSR7ZXNjKGMuc2hvcnQpfTwvYnV0dG9uPmApLmpvaW4oJycpfQ0KICAgICAgPGJ1dHRvbiBjbGFzcz0iY2F0IiBvbmNsaWNrPSJuZXdDYXRlZ29yeSh0cnVlKSI-PGRpdiBjbGFzcz0iaWNvIiBzdHlsZT0iYm9yZGVyOjEuNXB4IGRhc2hlZCB2YXIoLS1lbTIpO2NvbG9yOnZhcigtLWVtKSI-77yLPC9kaXY-TmV3PC9idXR0b24-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5NZXJjaGFudCAob3B0aW9uYWwpPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIHZhbHVlPSIke2VzYyhGLm1lcmNoYW50KX0iIG9uaW5wdXQ9IkYubWVyY2hhbnQ9dGhpcy52YWx1ZSI-DQogICAgPGRpdiBjbGFzcz0iZ3JpZDIiPjxkaXY-PGxhYmVsIGNsYXNzPSJsIj5CYW5rIC8gYWNjb3VudDwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiB2YWx1ZT0iJHtlc2MoRi5iYW5rKX0iIG9uaW5wdXQ9IkYuYmFuaz10aGlzLnZhbHVlIj48L2Rpdj4NCiAgICAgIDxkaXY-PGxhYmVsIGNsYXNzPSJsIj5DYXJkIGxhc3QgNDwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiBpbnB1dG1vZGU9Im51bWVyaWMiIG1heGxlbmd0aD0iNCIgdmFsdWU9IiR7ZXNjKEYuYWNjb3VudCl9IiBvbmlucHV0PSJGLmFjY291bnQ9dGhpcy52YWx1ZSI-PC9kaXY-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5EYXRlICYgdGltZTwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRldGltZS1sb2NhbCIgdmFsdWU9IiR7Ri5kYXRlfSIgb25jaGFuZ2U9IkYuZGF0ZT10aGlzLnZhbHVlIj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPk5vdGU8L2xhYmVsPjx0ZXh0YXJlYSBjbGFzcz0iZiIgcm93cz0iMiIgb25pbnB1dD0iRi5ub3RlPXRoaXMudmFsdWUiPiR7ZXNjKEYubm90ZSl9PC90ZXh0YXJlYT4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPkF0dGFjaG1lbnQ8L2xhYmVsPiR7Ri5waG90byA_IGA8ZGl2IHN0eWxlPSJkaXNwbGF5OmZsZXg7Z2FwOjEwcHg7YWxpZ24taXRlbXM6Y2VudGVyIj48YSBjbGFzcz0iYnRuIiBocmVmPSIke2VzYyhGLnBob3RvKX0iIHRhcmdldD0iX2JsYW5rIj7wn5OOIFZpZXcgcGhvdG88L2E-PGJ1dHRvbiBjbGFzcz0iYnRuIGQiIG9uY2xpY2s9IkYucGhvdG89Jyc7ZHJhd0VkaXQoKSI-UmVtb3ZlPC9idXR0b24-PC9kaXY-YA0KICAgICAgOiBgPGlucHV0IGNsYXNzPSJmIiB0eXBlPSJmaWxlIiBhY2NlcHQ9ImltYWdlLyoiIG9uY2hhbmdlPSJ1cGxvYWRQaG90byh0aGlzLmZpbGVzWzBdKSI-YH0NCiAgICAke0YubWVyY2hhbnQgJiYgRi50eXBlID09PSAnZXhwZW5zZScgPyBgPGxhYmVsIGNsYXNzPSJzbWFsbCIgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6OHB4O2FsaWduLWl0ZW1zOmNlbnRlcjttYXJnaW4tdG9wOjEycHgiPjxpbnB1dCB0eXBlPSJjaGVja2JveCIgJHtGLnJlbWVtYmVyID8gJ2NoZWNrZWQnIDogJyd9IG9uY2hhbmdlPSJGLnJlbWVtYmVyPXRoaXMuY2hlY2tlZCI-IEFsd2F5cyB1c2UgdGhpcyBjYXRlZ29yeSBmb3Ig4oCcJHtlc2MoRi5tZXJjaGFudCl94oCdPC9sYWJlbD5gIDogJyd9DQogICAgJHtGLnJhdyA_IGA8bGFiZWwgY2xhc3M9ImwiPk9yaWdpbmFsIG1lc3NhZ2U8L2xhYmVsPjxkaXYgY2xhc3M9InJhdyI-JHtlc2MoRi5yYXcpfTwvZGl2PmAgOiAnJ30NCiAgICA8ZGl2IGNsYXNzPSJidG5zIj4ke0YuaWQgPyBgPGJ1dHRvbiBjbGFzcz0iYnRuIGQiIG9uY2xpY2s9ImRlbFR4KCkiPkRlbGV0ZTwvYnV0dG9uPmAgOiAnJ308YnV0dG9uIGNsYXNzPSJidG4gcCIgaWQ9InNhdmVCdG4iIG9uY2xpY2s9InNhdmVUeCgpIj5TYXZlPC9idXR0b24-PC9kaXY-YCk7DQogIGlmICghRi5pZCAmJiAhRi5hbW91bnQpIHNldFRpbWVvdXQoKCkgPT4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FtdCcpLmZvY3VzKCksIDUwKTsNCn0NCmFzeW5jIGZ1bmN0aW9uIHVwbG9hZFBob3RvKGZpbGUpIHsNCiAgaWYgKCFmaWxlKSByZXR1cm47DQogIHRvYXN0KCdVcGxvYWRpbmfigKYnKTsNCiAgY29uc3QgYjY0ID0gYXdhaXQgbmV3IFByb21pc2UociA9PiB7IGNvbnN0IGZyID0gbmV3IEZpbGVSZWFkZXIoKTsgZnIub25sb2FkID0gKCkgPT4gcihTdHJpbmcoZnIucmVzdWx0KS5zcGxpdCgnLCcpWzFdKTsgZnIucmVhZEFzRGF0YVVSTChmaWxlKTsgfSk7DQogIHRyeSB7IEYucGhvdG8gPSBhd2FpdCBjYWxsKCdhcGlfdXBsb2FkUGhvdG8nLCBiNjQsIGZpbGUudHlwZSwgZmlsZS5uYW1lKTsgdG9hc3QoJ1Bob3RvIGF0dGFjaGVkJyk7IGRyYXdFZGl0KCk7IH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdVcGxvYWQgZmFpbGVkJyk7IH0NCn0NCmFzeW5jIGZ1bmN0aW9uIHNhdmVUeCgpIHsNCiAgY29uc3QgYnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhdmVCdG4nKTsgYnRuLmRpc2FibGVkID0gdHJ1ZTsgYnRuLnRleHRDb250ZW50ID0gJ1NhdmluZ-KApic7DQogIHRyeSB7DQogICAgY29uc3QgZSA9IE9iamVjdC5hc3NpZ24oe30sIEYsIHsgZGF0ZTogbmV3IERhdGUoRi5kYXRlKS50b0lTT1N0cmluZygpLCByZW1lbWJlckNhdGVnb3J5OiBGLnJlbWVtYmVyIH0pOw0KICAgIGF3YWl0IGNhbGwoJ2FwaV9zYXZlJywgZSk7IGNsb3NlTW9kYWwoKTsgdG9hc3QoRi5pZCA_ICdTYXZlZCcgOiAnUmVjb3JkZWQnKTsgYXdhaXQgbG9hZCh0cnVlKTsNCiAgfSBjYXRjaCAoZXJyKSB7IGJ0bi5kaXNhYmxlZCA9IGZhbHNlOyBidG4udGV4dENvbnRlbnQgPSAnU2F2ZSc7IHRvYXN0KGVyci5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZScpOyB9DQp9DQphc3luYyBmdW5jdGlvbiBkZWxUeCgpIHsgaWYgKCFjb25maXJtKCdEZWxldGUgdGhpcyB0cmFuc2FjdGlvbj8nKSkgcmV0dXJuOyBhd2FpdCBjYWxsKCdhcGlfZGVsZXRlJywgRi5pZCk7IGNsb3NlTW9kYWwoKTsgdG9hc3QoJ0RlbGV0ZWQnKTsgbG9hZCh0cnVlKTsgfQ0KDQpmdW5jdGlvbiBwYXN0ZVNtcyhpbnRvRm9ybSkgew0KICBvcGVuTW9kYWwoYDxoMj5QYXN0ZSBiYW5rIFNNUyA8YnV0dG9uIGNsYXNzPSJjbG9zZSIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj7inJU8L2J1dHRvbj48L2gyPg0KICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5Db3B5IHRoZSBtZXNzYWdlIChsb25nLXByZXNzIOKWuCBDb3B5KSBhbmQgcGFzdGUgaXQgYmVsb3cuPC9kaXY-DQogICAgPHRleHRhcmVhIGlkPSJzbXNUZXh0IiBjbGFzcz0iZiIgcm93cz0iNSIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCIgcGxhY2Vob2xkZXI9IkJIRCAyLjYwMCBoYXMgYmVlbiBkZWJpdGVkIGZyb20geW91ciBhY2NvdW504oCmIiBvbmlucHV0PSJjbGVhclRpbWVvdXQod2luZG93Ll9wKTt3aW5kb3cuX3A9c2V0VGltZW91dChwcmV2aWV3U21zLDQwMCkiPjwvdGV4dGFyZWE-DQogICAgPGRpdiBpZD0ic21zUHJldmlldyIgc3R5bGU9Im1hcmdpbi10b3A6MTJweCI-PC9kaXY-DQogICAgPGRpdiBjbGFzcz0iYnRucyI-PGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPkNhbmNlbDwvYnV0dG9uPjxidXR0b24gY2xhc3M9ImJ0biBwIiBpZD0ic21zR28iIGRpc2FibGVkIG9uY2xpY2s9IiR7aW50b0Zvcm0gPyAnc21zVG9Gb3JtKCknIDogJ3JlY29yZFNtcygpJ30iPiR7aW50b0Zvcm0gPyAnRmlsbCBmb3JtJyA6ICdSZWNvcmQnfTwvYnV0dG9uPjwvZGl2PmApOw0KICBpZiAobmF2aWdhdG9yLmNsaXBib2FyZCAmJiBuYXZpZ2F0b3IuY2xpcGJvYXJkLnJlYWRUZXh0KSBuYXZpZ2F0b3IuY2xpcGJvYXJkLnJlYWRUZXh0KCkudGhlbih0ID0-IHsgaWYgKHQpIHsgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZSA9IHQ7IHByZXZpZXdTbXMoKTsgfSB9KS5jYXRjaCgoKSA9PiB7fSk7DQp9DQpsZXQgUCA9IG51bGw7DQphc3luYyBmdW5jdGlvbiBwcmV2aWV3U21zKCkgew0KICBjb25zdCB0ZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZS50cmltKCksIGJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNQcmV2aWV3Jyk7DQogIGlmICghdGV4dCkgeyBib3guaW5uZXJIVE1MID0gJyc7IHJldHVybjsgfQ0KICBQID0gYXdhaXQgY2FsbCgnYXBpX3BhcnNlJywgdGV4dCk7DQogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNHbycpLmRpc2FibGVkID0gIVA7DQogIGlmICghUCkgeyBib3guaW5uZXJIVE1MID0gJzxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5ObyB0cmFuc2FjdGlvbiBmb3VuZCAoT1RQcywgcHJvbW90aW9ucyBhbmQgcmVtaW5kZXJzIGFyZSBpZ25vcmVkKS48L2Rpdj4nOyByZXR1cm47IH0NCiAgY29uc3QgYyA9IGNhdChQLmNhdGVnb3J5KTsNCiAgYm94LmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPSJjYXJkIiBzdHlsZT0ibWFyZ2luOjAiPjxkaXYgY2xhc3M9InJvdyIgc3R5bGU9ImN1cnNvcjpkZWZhdWx0Ij4ke2ljb0hUTUwoYyl9PGRpdiBjbGFzcz0ibWFpbiI-PGRpdiBjbGFzcz0idCI-JHtlc2MoYy5uYW1lKX08L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJzIj4ke2VzYyhbUC5tZXJjaGFudCwgUC5iYW5rLCBQLmFjY291bnQgPyAn4oCi4oCiJyArIFAuYWNjb3VudCA6ICcnXS5maWx0ZXIoQm9vbGVhbikuam9pbignIMK3ICcpIHx8ICdNZXJjaGFudCBub3QgcmVjb2duaXNlZCcpfTwvZGl2PjwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImFtdCAke1AuaXNJbmNvbWUgPyAncG9zJyA6ICcnfSI-JHtQLmlzSW5jb21lID8gJysnIDogJ-KIkid9JHtlc2MobW9uZXkoUC5hbW91bnQsIFAuY3VycmVuY3kpKX08L2Rpdj48L2Rpdj48L2Rpdj5gOw0KfQ0KYXN5bmMgZnVuY3Rpb24gcmVjb3JkU21zKCkgew0KICBjb25zdCByID0gYXdhaXQgY2FsbCgnYXBpX2xvZ1NtcycsIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNUZXh0JykudmFsdWUpOw0KICBjbG9zZU1vZGFsKCk7IHRvYXN0KHIuc3VtbWFyeSB8fCByLnN0YXR1cyk7IGxvYWQodHJ1ZSk7DQp9DQpmdW5jdGlvbiBzbXNUb0Zvcm0oKSB7DQogIGNvbnN0IHRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zVGV4dCcpLnZhbHVlOw0KICBGID0gT2JqZWN0LmFzc2lnbihGIHx8IHt9LCB7IHR5cGU6IFAuaXNJbmNvbWUgPyAnaW5jb21lJyA6ICdleHBlbnNlJywgYW1vdW50OiBQLmFtb3VudCwgY3VycmVuY3k6IFAuY3VycmVuY3ksIGNhdGVnb3J5OiBQLmNhdGVnb3J5LA0KICAgIG1lcmNoYW50OiBQLm1lcmNoYW50IHx8ICcnLCBiYW5rOiBQLmJhbmsgfHwgJycsIGFjY291bnQ6IFAuYWNjb3VudCB8fCAnJywgcmF3OiB0ZXh0LCBzb3VyY2U6ICdzbXMnIH0pOw0KICBkcmF3RWRpdCgpOw0KfQ0KDQpsZXQgQkYgPSBudWxsOw0KZnVuY3Rpb24gZWRpdEJ1ZGdldChpZCkgew0KICBjb25zdCBiID0gaWQgPyBTLmRhdGEuYnVkZ2V0cy5maW5kKHggPT4geC5pZCA9PT0gaWQpIDogbnVsbDsNCiAgQkYgPSBiID8gT2JqZWN0LmFzc2lnbih7fSwgYikgOiB7IGNhdGVnb3J5OiAnJywgcGVyaW9kOiAnbW9udGhseScsIGxpbWl0OiAnJywgd2FybkF0OiAwLjgsIHN0YXJ0OiAnJywgZW5kOiAnJyB9Ow0KICBkcmF3QnVkZ2V0KCk7DQp9DQpmdW5jdGlvbiBkcmF3QnVkZ2V0KCkgew0KICBjb25zdCBjYXRzID0gYWxsQ2F0cygpLmZpbHRlcihjID0-IGMubmFtZSAhPT0gJ0luY29tZScpOw0KICBjb25zdCBpc28gPSBkID0-IGQgPyBuZXcgRGF0ZShkKS50b0lTT1N0cmluZygpLnNsaWNlKDAsIDEwKSA6ICcnOw0KICBvcGVuTW9kYWwoYDxoMj4ke0JGLmlkID8gJ0VkaXQgYnVkZ2V0JyA6ICdOZXcgYnVkZ2V0J30gPGJ1dHRvbiBjbGFzcz0iY2xvc2UiIG9uY2xpY2s9ImNsb3NlTW9kYWwoKSI-4pyVPC9idXR0b24-PC9oMj4NCiAgICA8ZGl2IGNsYXNzPSJhbW91bnQiPjxzcGFuIGNsYXNzPSJtdXRlZCIgc3R5bGU9ImZvbnQtc2l6ZToxOHB4O2ZvbnQtd2VpZ2h0OjcwMCI-JHtlc2MoUy5kYXRhLmN1cnJlbmN5KX08L3NwYW4-PGlucHV0IGlucHV0bW9kZT0iZGVjaW1hbCIgcGxhY2Vob2xkZXI9IkxpbWl0IiB2YWx1ZT0iJHtCRi5saW1pdH0iIG9uaW5wdXQ9IkJGLmxpbWl0PXRoaXMudmFsdWUiIHN0eWxlPSJ3aWR0aDoyMDBweCI-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5QZXJpb2Q8L2xhYmVsPjxkaXYgY2xhc3M9InNlZyI-JHtbWydkYWlseScsICdEYXknXSwgWyd3ZWVrbHknLCAnV2VlayddLCBbJ21vbnRobHknLCAnTW9udGgnXSwgWyd5ZWFybHknLCAnWWVhciddLCBbJ2N1c3RvbScsICdDdXN0b20nXV0ubWFwKChbaywgbF0pID0-DQogICAgICBgPGJ1dHRvbiBjbGFzcz0iJHtCRi5wZXJpb2QgPT09IGsgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJCRi5wZXJpb2Q9JyR7a30nO2RyYXdCdWRnZXQoKSI-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2Pg0KICAgICR7QkYucGVyaW9kID09PSAnY3VzdG9tJyA_IGA8ZGl2IGNsYXNzPSJncmlkMiI-PGRpdj48bGFiZWwgY2xhc3M9ImwiPkZyb208L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7aXNvKEJGLnN0YXJ0KX0iIG9uY2hhbmdlPSJCRi5zdGFydD10aGlzLnZhbHVlIj48L2Rpdj4NCiAgICAgIDxkaXY-PGxhYmVsIGNsYXNzPSJsIj5UbzwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtpc28oQkYuZW5kKX0iIG9uY2hhbmdlPSJCRi5lbmQ9dGhpcy52YWx1ZSI-PC9kaXY-PC9kaXY-YCA6ICcnfQ0KICAgIDxsYWJlbCBjbGFzcz0ibCI-QXBwbGllcyB0bzwvbGFiZWw-PHNlbGVjdCBjbGFzcz0iZiIgb25jaGFuZ2U9IkJGLmNhdGVnb3J5PXRoaXMudmFsdWUiPjxvcHRpb24gdmFsdWU9IiI-8J-OryBPdmVyYWxsIChhbGwgc3BlbmRpbmcpPC9vcHRpb24-DQogICAgICAke2NhdHMubWFwKGMgPT4gYDxvcHRpb24gdmFsdWU9IiR7ZXNjKGMubmFtZSl9IiAke0JGLmNhdGVnb3J5ID09PSBjLm5hbWUgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Yy5pY29ufSAke2VzYyhjLm5hbWUpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0Pg0KICAgIDxsYWJlbCBjbGFzcz0ibCI-V2FybiBtZSBhdCAke01hdGgucm91bmQoQkYud2FybkF0ICogMTAwKX0lPC9sYWJlbD48aW5wdXQgdHlwZT0icmFuZ2UiIG1pbj0iMC41IiBtYXg9IjAuOTUiIHN0ZXA9IjAuMDUiIHZhbHVlPSIke0JGLndhcm5BdH0iIHN0eWxlPSJ3aWR0aDoxMDAlIiBvbmlucHV0PSJCRi53YXJuQXQ9TnVtYmVyKHRoaXMudmFsdWUpO3RoaXMucHJldmlvdXNFbGVtZW50U2libGluZy50ZXh0Q29udGVudD0nV2FybiBtZSBhdCAnK01hdGgucm91bmQoQkYud2FybkF0KjEwMCkrJyUnIj4NCiAgICA8ZGl2IGNsYXNzPSJidG5zIj4ke0JGLmlkID8gYDxidXR0b24gY2xhc3M9ImJ0biBkIiBvbmNsaWNrPSJkZWxCdWRnZXQoKSI-RGVsZXRlPC9idXR0b24-YCA6ICcnfTxidXR0b24gY2xhc3M9ImJ0biBwIiBvbmNsaWNrPSJzYXZlQnVkZ2V0KCkiPlNhdmU8L2J1dHRvbj48L2Rpdj5gKTsNCn0NCmFzeW5jIGZ1bmN0aW9uIHNhdmVCdWRnZXQoKSB7DQogIGlmIChCRi5wZXJpb2QgPT09ICdjdXN0b20nICYmICghQkYuc3RhcnQgfHwgIUJGLmVuZCkpIHJldHVybiB0b2FzdCgnUGljayB0aGUgc3RhcnQgYW5kIGVuZCBkYXRlcycpOw0KICB0cnkgeyBhd2FpdCBjYWxsKCdhcGlfc2F2ZUJ1ZGdldCcsIEJGKTsgY2xvc2VNb2RhbCgpOyB0b2FzdCgnQnVkZ2V0IHNhdmVkJyk7IGxvYWQodHJ1ZSk7IH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZScpOyB9DQp9DQphc3luYyBmdW5jdGlvbiBkZWxCdWRnZXQoKSB7IGlmICghY29uZmlybSgnRGVsZXRlIHRoaXMgYnVkZ2V0PycpKSByZXR1cm47IGF3YWl0IGNhbGwoJ2FwaV9kZWxldGVCdWRnZXQnLCBCRi5pZCk7IGNsb3NlTW9kYWwoKTsgbG9hZCh0cnVlKTsgfQ0KDQpmdW5jdGlvbiBuZXdDYXRlZ29yeShmcm9tRm9ybSkgew0KICBjb25zdCBpY29ucyA9IFsn8J-Pt--4jycsICfwn46BJywgJ_Cfj6AnLCAn8J-QvicsICfwn5G2JywgJ_Cfj4vvuI8nLCAn4pyC77iPJywgJ_CfkZUnLCAn8J-UpycsICfwn5qZJywgJ_CfjpMnLCAn4p2k77iPJywgJ_CfjL8nLCAn4piVJywgJ_Cfjq4nLCAn8J-OqCcsICfwn5K7JywgJ_Cfk7EnLCAn8J-SsycsICfwn4-iJywgJ_CflYwnLCAn8J-SiicsICfinIjvuI8nLCAn8J-NsCddOw0KICBjb25zdCBjb2xvcnMgPSBbJyMxMEI5ODEnLCAnIzNCODJGNicsICcjOEI1Q0Y2JywgJyNFQzQ4OTknLCAnI0Y5NzMxNicsICcjRUFCMzA4JywgJyNFRjQ0NDQnLCAnIzA2QjZENCcsICcjNjM2NkYxJywgJyM4NENDMTYnLCAnIzE0QjhBNicsICcjNzg3MTZDJ107DQogIHdpbmRvdy5fbmMgPSB7IGljb246IGljb25zWzBdLCBjb2xvcjogY29sb3JzWzBdLCBiYWNrOiBmcm9tRm9ybSB9Ow0KICBjb25zdCBkcmF3ID0gKCkgPT4gb3Blbk1vZGFsKGA8aDI-TmV3IGNhdGVnb3J5IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-DQogICAgPGlucHV0IGNsYXNzPSJmIiBpZD0ibmNOYW1lIiBwbGFjZWhvbGRlcj0iQ2F0ZWdvcnkgbmFtZSIgc3R5bGU9Im1hcmdpbi10b3A6MTBweDtmb250LXNpemU6MThweCI-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5Db2xvdXI8L2xhYmVsPjxkaXYgY2xhc3M9ImNoaXBzIj4ke2NvbG9ycy5tYXAoYyA9PiBgPGJ1dHRvbiBvbmNsaWNrPSJfbmMuY29sb3I9JyR7Y30nO1suLi50aGlzLnBhcmVudE5vZGUuY2hpbGRyZW5dLmZvckVhY2goeD0-eC5zdHlsZS5vdXRsaW5lPScnKTt0aGlzLnN0eWxlLm91dGxpbmU9JzNweCBzb2xpZCB2YXIoLS10ZXh0KSciIHN0eWxlPSJ3aWR0aDozNHB4O2hlaWdodDozNHB4O2JvcmRlci1yYWRpdXM6MTdweDtib3JkZXI6MDtiYWNrZ3JvdW5kOiR7Y307Y3Vyc29yOnBvaW50ZXI7JHtjID09PSBfbmMuY29sb3IgPyAnb3V0bGluZTozcHggc29saWQgdmFyKC0tdGV4dCknIDogJyd9Ij48L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPkljb248L2xhYmVsPjxkaXYgY2xhc3M9ImNoaXBzIj4ke2ljb25zLm1hcChpID0-IGA8YnV0dG9uIGNsYXNzPSJjaGlwIiBvbmNsaWNrPSJfbmMuaWNvbj0nJHtpfSc7Wy4uLnRoaXMucGFyZW50Tm9kZS5jaGlsZHJlbl0uZm9yRWFjaCh4PT54LmNsYXNzTGlzdC5yZW1vdmUoJ29uJykpO3RoaXMuY2xhc3NMaXN0LmFkZCgnb24nKSI-JHtpfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImJ0bnMiPjxidXR0b24gY2xhc3M9ImJ0biIgb25jbGljaz0iJHtmcm9tRm9ybSA_ICdkcmF3RWRpdCgpJyA6ICdjbG9zZU1vZGFsKCknfSI-Q2FuY2VsPC9idXR0b24-PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9InNhdmVDYXRlZ29yeSgpIj5BZGQ8L2J1dHRvbj48L2Rpdj5gKTsNCiAgZHJhdygpOw0KfQ0KYXN5bmMgZnVuY3Rpb24gc2F2ZUNhdGVnb3J5KCkgew0KICBjb25zdCBuYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25jTmFtZScpLnZhbHVlLnRyaW0oKTsNCiAgdHJ5IHsNCiAgICBhd2FpdCBjYWxsKCdhcGlfYWRkQ2F0ZWdvcnknLCB7IG5hbWUsIGljb246IF9uYy5pY29uLCBjb2xvcjogX25jLmNvbG9yIH0pOw0KICAgIFMuZGF0YS5jYXRlZ29yaWVzID0gKFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5jb25jYXQoW3sgbmFtZSwgaWNvbjogX25jLmljb24sIGNvbG9yOiBfbmMuY29sb3IgfV0pOw0KICAgIGlmIChfbmMuYmFjaykgeyBGLmNhdGVnb3J5ID0gbmFtZTsgZHJhd0VkaXQoKTsgfSBlbHNlIHsgY2xvc2VNb2RhbCgpOyByZW5kZXIoKTsgfQ0KICAgIHRvYXN0KCdDYXRlZ29yeSBhZGRlZCcpOw0KICB9IGNhdGNoIChlKSB7IHRvYXN0KGUubWVzc2FnZSB8fCAnQ291bGQgbm90IGFkZCcpOyB9DQp9DQphc3luYyBmdW5jdGlvbiBkZWxDYXRlZ29yeShuYW1lKSB7IGlmICghY29uZmlybSgnRGVsZXRlIOKAnCcgKyBuYW1lICsgJ-KAnT8gRXhpc3RpbmcgZW50cmllcyBrZWVwIHRoZSBuYW1lLicpKSByZXR1cm47IGF3YWl0IGNhbGwoJ2FwaV9kZWxldGVDYXRlZ29yeScsIG5hbWUpOyBsb2FkKHRydWUpOyB9DQoNCi8vIC0tLS0tLS0tLS0gc3RhcnQgLS0tLS0tLS0tLQ0KbG9hZCgpOw0Kc2V0SW50ZXJ2YWwoKCkgPT4geyBpZiAoIWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbCcpLmNsYXNzTGlzdC5jb250YWlucygnb24nKSkgbG9hZCh0cnVlKTsgfSwgNjAwMDApOyAgIC8vIHJlZnJlc2ggZXZlcnkgbWludXRlDQo');\n</script>\r\n</body>\r\n</html>\r\n";
