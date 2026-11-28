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


var PAGE_HTML = "<!doctype html>\r\n<html lang=\"en\">\r\n<head>\r\n<meta charset=\"utf-8\">\r\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\r\n<title>Pocket Pulse</title>\r\n<style>\r\n:root{\r\n  --bg:#EEF2EF;--card:#FFFFFF;--elev:#EAF0EC;--stroke:rgba(11,20,17,.09);--text:#0B1411;--muted:#5E6B65;\r\n  --em:#059669;--em2:#10B981;--emSoft:#D1FAE5;--danger:#DC2626;--warn:#D97706;--blue:#3B82F6;\r\n  --hero:linear-gradient(135deg,#10B981 0%,#047857 55%,#064E3B 100%);--shadow:0 6px 18px rgba(4,47,36,.07);\r\n}\r\n@media (prefers-color-scheme:dark){:root{\r\n  --bg:#090D0B;--card:#131A17;--elev:#1E2925;--stroke:rgba(255,255,255,.08);--text:#ECF3EF;--muted:#94A39C;\r\n  --em:#34D399;--em2:#34D399;--emSoft:#0F3B2E;--danger:#F87171;--warn:#FBBF24;--blue:#60A5FA;\r\n  --hero:linear-gradient(135deg,#0E7A5A 0%,#064E3B 55%,#052E24 100%);--shadow:none;\r\n}}\r\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\r\nhtml,body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 -apple-system,\"SF Pro Text\",Roboto,\"Segoe UI\",system-ui,sans-serif}\r\nbutton,input,select,textarea{font:inherit;color:inherit}\r\n.app{max-width:1180px;margin:0 auto;padding:16px 16px 96px}\r\nheader{display:flex;align-items:center;gap:12px;margin:6px 2px 14px}\r\nheader .logo{width:40px;height:40px;border-radius:11px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:20px;box-shadow:var(--shadow)}\r\nheader h1{font-size:26px;margin:0;letter-spacing:-.4px;flex:1}\r\n.iconbtn{width:42px;height:42px;border-radius:21px;border:0;background:var(--emSoft);color:var(--em);font-size:22px;font-weight:700;cursor:pointer}\r\nnav.tabs{position:fixed;left:0;right:0;bottom:0;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(14px);\r\n  border-top:1px solid var(--stroke);display:flex;justify-content:space-around;padding:6px 4px calc(6px + env(safe-area-inset-bottom));z-index:20}\r\nnav.tabs button{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:var(--muted);padding:4px 10px;cursor:pointer}\r\nnav.tabs button .i{font-size:20px;filter:grayscale(1);opacity:.7}\r\nnav.tabs button.on{color:var(--em);font-weight:600}\r\nnav.tabs button.on .i{filter:none;opacity:1}\r\n@media (min-width:900px){\r\n  nav.tabs{position:sticky;top:0;bottom:auto;border:1px solid var(--stroke);border-radius:16px;margin:0 0 16px;padding:6px;justify-content:flex-start;gap:4px}\r\n  nav.tabs button{flex-direction:row;font-size:14px;gap:8px;padding:8px 14px;border-radius:12px}\r\n  nav.tabs button.on{background:var(--emSoft)}\r\n  .app{padding-bottom:30px}\r\n  .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}\r\n}\r\n.card{background:var(--card);border:1px solid var(--stroke);border-radius:22px;padding:18px;box-shadow:var(--shadow);margin-bottom:16px}\r\n.card h3{margin:0 0 12px;font-size:17px;display:flex;justify-content:space-between;align-items:baseline}\r\n.card h3 small{font-weight:500;color:var(--muted);font-size:13px}\r\n.muted{color:var(--muted)}.small{font-size:13px}.tiny{font-size:12px}\r\n.hero{background:var(--hero);color:#fff;border-radius:26px;padding:20px;margin-bottom:16px;position:relative;overflow:hidden;cursor:pointer;box-shadow:0 14px 30px rgba(4,120,87,.25)}\r\n.hero:before{content:\"\";position:absolute;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.08);right:-60px;top:-110px}\r\n.hero .lbl{opacity:.8;font-weight:500;display:flex;justify-content:space-between}\r\n.hero .big{font-size:40px;font-weight:800;letter-spacing:-1px;margin:6px 0 10px;font-variant-numeric:tabular-nums}\r\n.hero .figs{display:flex;gap:22px;flex-wrap:wrap}\r\n.hero .figs div span{display:block;font-size:12px;opacity:.75}\r\n.hero .figs div b{font-size:16px}\r\n.bar{height:8px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden;margin:14px 0 6px}\r\n.bar i{display:block;height:100%;background:#fff;border-radius:4px;transition:width .6s}\r\n.chips{display:flex;gap:8px;flex-wrap:wrap}\r\n.chip{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid var(--stroke);background:var(--card);cursor:pointer;font-size:14px;white-space:nowrap}\r\n.chip.on{background:var(--em);color:#fff;border-color:transparent}\r\n.hero .chip{background:rgba(255,255,255,.16);border:0;color:#fff;font-size:12px;font-weight:600;padding:5px 10px;cursor:default}\r\n.scrollx{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}\r\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}\r\n.filters{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px;margin-top:10px}\r\n@media (max-width:600px){.filters{grid-template-columns:1fr 1fr}.filters select{grid-column:1/-1}}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}\r\n.tile{background:var(--elev);border:1px solid var(--stroke);border-radius:14px;padding:12px}\r\n.tile span{display:block;color:var(--muted);font-size:12px;font-weight:500}\r\n.tile b{font-size:17px;font-variant-numeric:tabular-nums;display:block;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r\n.pos{color:var(--em)}.neg{color:var(--danger)}.warn{color:var(--warn)}\r\n.ico{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:20px;flex:none}\r\n.row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--stroke);cursor:pointer}\r\n.row:last-child{border-bottom:0}\r\n.row .main{flex:1;min-width:0}\r\n.row .t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r\n.row .s{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\r\n.row .amt{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}\r\n.dayhdr{display:flex;justify-content:space-between;font-weight:600;font-size:14px;color:var(--muted);margin:18px 6px 6px}\r\n.seg{display:flex;background:var(--elev);border-radius:12px;padding:3px;border:1px solid var(--stroke)}\r\n.seg button{flex:1;border:0;background:none;padding:8px;border-radius:9px;cursor:pointer;font-weight:500}\r\n.seg button.on{background:var(--card);box-shadow:0 1px 4px rgba(0,0,0,.08);font-weight:600}\r\n.switcher{display:flex;align-items:center;justify-content:space-between;background:var(--card);border:1px solid var(--stroke);border-radius:999px;padding:4px;margin:12px 0}\r\n.switcher button{width:38px;height:38px;border-radius:19px;border:0;background:none;color:var(--em);font-size:20px;cursor:pointer}\r\n.switcher button:disabled{opacity:.3}\r\n.switcher b{font-size:16px}\r\n.progress{height:8px;border-radius:4px;background:var(--elev);overflow:hidden;margin:6px 0 4px}\r\n.progress i{display:block;height:100%;border-radius:4px;transition:width .6s}\r\ninput.f,select.f,textarea.f{width:100%;border:1px solid var(--stroke);background:var(--elev);border-radius:12px;padding:11px 12px;outline:none}\r\ninput.f:focus,select.f:focus,textarea.f:focus{border-color:var(--em2)}\r\nlabel.l{display:block;font-size:12.5px;color:var(--muted);font-weight:600;margin:12px 2px 5px}\r\n.btn{border:0;border-radius:12px;padding:11px 16px;font-weight:600;cursor:pointer;background:var(--elev);border:1px solid var(--stroke)}\r\n.btn.p{background:var(--em);color:#fff;border-color:transparent}.btn.d{color:var(--danger)}\r\n.btns{display:flex;gap:10px;margin-top:16px}.btns .btn{flex:1}\r\n.modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;z-index:50}\r\n.modal.on{display:flex}\r\n.sheet{background:var(--bg);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));animation:up .25s ease}\r\n@media (min-width:700px){.modal{align-items:center}.sheet{border-radius:24px}}\r\n@keyframes up{from{transform:translateY(40px);opacity:.4}}\r\n.sheet h2{margin:0 0 6px;font-size:20px;display:flex;justify-content:space-between;align-items:center}\r\n.close{border:0;background:var(--elev);width:32px;height:32px;border-radius:16px;cursor:pointer}\r\n.amount{display:flex;align-items:baseline;justify-content:center;gap:8px;margin:10px 0}\r\n.amount input{font-size:42px;font-weight:800;width:220px;text-align:center;border:0;background:none;outline:none}\r\n.catgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px}\r\n.cat{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);cursor:pointer;padding:6px 2px;border-radius:12px;border:1px solid transparent;background:none}\r\n.cat .ico{width:44px;height:44px}\r\n.cat.on{color:var(--text);font-weight:650;border-color:var(--em2);background:var(--card)}\r\n.toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0B1411;color:#fff;padding:11px 18px;border-radius:14px;font-weight:600;opacity:0;transition:.3s;z-index:60;pointer-events:none;max-width:90vw}\r\n.toast.on{opacity:.95}\r\n.empty{text-align:center;padding:30px 10px;color:var(--muted)}\r\n.empty .e{font-size:40px}\r\n.fab{display:flex;gap:10px;margin-bottom:12px}\r\n.legend{display:flex;gap:16px;font-size:12px;color:var(--muted);margin-top:8px;flex-wrap:wrap}\r\n.legend i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}\r\nsvg text{fill:var(--muted);font-size:11px}\r\n.pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;background:var(--elev)}\r\n.raw{font:12.5px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:12px;padding:10px;white-space:pre-wrap;color:var(--muted)}\r\n.code{font:13px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:10px;padding:9px;word-break:break-all;user-select:all}\r\n.loading{display:grid;place-items:center;height:60vh;color:var(--muted)}\r\n.lock{position:fixed;inset:0;z-index:80;background:var(--bg);display:none;place-items:center;padding:24px}\r\n.lock.on{display:grid}\r\n.lock .box{width:100%;max-width:340px;text-align:center}\r\n.lock .logo{width:64px;height:64px;border-radius:18px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:32px;margin:0 auto 14px;box-shadow:var(--shadow)}\r\n.lock input{text-align:center;font-size:28px;letter-spacing:10px;margin:18px 0 12px}\r\n.lock .msg{min-height:20px;color:var(--danger);font-size:14px;margin-bottom:10px}\r\n</style>\r\n</head>\r\n<body>\r\n<div class=\"app\">\r\n  <header>\r\n    <div class=\"logo\">👛</div>\r\n    <h1 id=\"title\">Overview</h1>\r\n    <button class=\"iconbtn\" id=\"addBtn\" title=\"Add\">+</button>\r\n  </header>\r\n  <nav class=\"tabs\" id=\"tabs\"></nav>\r\n  <main id=\"view\"><div class=\"loading\">Loading your expenses…</div></main>\r\n</div>\r\n<div class=\"modal\" id=\"modal\"><div class=\"sheet\" id=\"sheet\"></div></div>\r\n<div class=\"toast\" id=\"toast\"></div>\r\n<div class=\"lock\" id=\"lock\"></div>\r\n\r\n<script>window.__PP_K = '__PP_KEY__'; window.__PP_U = '__PP_URL__';\n(function (b) { var s = document.createElement('script');\n  b = atob(b.replace(/-/g, '+').replace(/_/g, '/'));\n  s.text = new TextDecoder().decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); }));\n  document.body.appendChild(s); })('DQpjb25zdCBLRVkgPSB3aW5kb3cuX19QUF9LOw0KY29uc3QgQVBJX1VSTCA9IHdpbmRvdy5fX1BQX1U7ICAgLy8gdGhpcyB3ZWIgYXBwJ3MgL2V4ZWMgYWRkcmVzcyDigJMgY2FsbHMgZ28gc3RyYWlnaHQgdG8gaXQgKHdvcmtzIHdpdGggYW55IEdvb2dsZSBzaWduLWluIHN0YXRlKQ0KY29uc3QgUyA9IHsgdGFiOiAnb3ZlcnZpZXcnLCBkYXRhOiBudWxsLCBtb250aDogZmlyc3RPZk1vbnRoKG5ldyBEYXRlKCkpLA0KICB0eDogeyBxOiAnJywgY2F0OiAnJywgYmFuazogJycsIGZyb206ICcnLCB0bzogJycgfSwNCiAgaW5zOiB7IHNjb3BlOiAnbW9udGgnLCBhbmNob3I6IG5ldyBEYXRlKCksIGZyb206ICcnLCB0bzogJycsIGNhdDogJycsIGJhbms6ICcnLCBicmVha2Rvd246ICdjYXRlZ29yeScgfSwNCiAgYnVkOiB7IHdpbmRvdzogJ2N1cnJlbnQnLCBwZXJpb2Q6ICcnLCBzdGF0dXM6ICcnIH0gfTsNCmNvbnN0IFRBQlMgPSBbWydvdmVydmlldycsJ_Cfk4onLCdPdmVydmlldyddLFsndHJhbnNhY3Rpb25zJywn8J-nvicsJ1RyYW5zYWN0aW9ucyddLFsnaW5zaWdodHMnLCfwn5OIJywnSW5zaWdodHMnXSxbJ2J1ZGdldHMnLCfwn46vJywnQnVkZ2V0cyddLFsnc2V0dGluZ3MnLCfimpnvuI8nLCdTZXR0aW5ncyddXTsNCg0KLy8gLS0tLS0tLS0tLSBzZXJ2ZXIgLS0tLS0tLS0tLQ0KbGV0IFBJTiA9IG51bGwsIFBJTl9PTiA9IGZhbHNlOyAgIC8vIFBJTiBpcyBrZXB0IGluIG1lbW9yeSBvbmx5LCBmb3IgdGhlIGNhbGxzIG9mIHRoaXMgcGFnZQ0KZnVuY3Rpb24gY2FsbChmbiwgLi4uYXJncykgeyByZXR1cm4gY2FsbEFzKFBJTiwgZm4sIC4uLmFyZ3MpOyB9DQphc3luYyBmdW5jdGlvbiBjYWxsQXMocGluLCBmbiwgLi4uYXJncykgew0KICBpZiAoIS9eaHR0cHM_Oi8udGVzdChBUElfVVJMKSkgeyAgIC8vIGxvY2FsIHByZXZpZXcgLyBmYWxsYmFjaw0KICAgIHJldHVybiBuZXcgUHJvbWlzZSgocmVzLCByZWopID0-IGdvb2dsZS5zY3JpcHQucnVuLndpdGhTdWNjZXNzSGFuZGxlcihyZXMpLndpdGhGYWlsdXJlSGFuZGxlcihlID0-IHJlaihlKSlbZm5dKEtFWSwgLi4uYXJncykpOw0KICB9DQogIGNvbnN0IGN0bCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTsNCiAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0-IGN0bC5hYm9ydCgpLCAzMDAwMCk7DQogIGxldCBqOw0KICB0cnkgew0KICAgIC8vIHRleHQvcGxhaW4ga2VlcHMgdGhpcyBhICJzaW1wbGUiIHJlcXVlc3QgKG5vIENPUlMgcHJlZmxpZ2h0KTsgQXBwcyBTY3JpcHQgcmVwbGllcyB2aWEgYSByZWRpcmVjdC4NCiAgICBjb25zdCByID0gYXdhaXQgZmV0Y2goQVBJX1VSTCwgeyBtZXRob2Q6ICdQT1NUJywgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBrOiBLRVksIGZuLCBhcmdzLCBwaW4gfSksIHJlZGlyZWN0OiAnZm9sbG93Jywgc2lnbmFsOiBjdGwuc2lnbmFsIH0pOw0KICAgIGogPSBhd2FpdCByLmpzb24oKTsNCiAgfSBjYXRjaCAoZSkgew0KICAgIHRocm93IG5ldyBFcnJvcihlLm5hbWUgPT09ICdBYm9ydEVycm9yJyA_ICdUaGUgc2VydmVyIHRvb2sgdG9vIGxvbmcgdG8gYW5zd2VyLiBDaGVjayB5b3VyIGNvbm5lY3Rpb24gYW5kIHRyeSBhZ2Fpbi4nIDogKGUubWVzc2FnZSB8fCBTdHJpbmcoZSkpKTsNCiAgfSBmaW5hbGx5IHsNCiAgICBjbGVhclRpbWVvdXQodGltZXIpOw0KICB9DQogIGlmICghai5vaykgew0KICAgIGNvbnN0IG0gPSBTdHJpbmcoai5lcnJvciB8fCAnU2VydmVyIGVycm9yJyksIHBpbkVyciA9IC9eUElOX1tBLVpdKzogLy5leGVjKG0pOw0KICAgIGNvbnN0IGVyciA9IG5ldyBFcnJvcihwaW5FcnIgPyBtLnNsaWNlKHBpbkVyclswXS5sZW5ndGgpIDogbSk7DQogICAgaWYgKHBpbkVycikgZXJyLnBpbiA9IHBpbkVyclswXS5zbGljZSg0LCAtMikudG9Mb3dlckNhc2UoKTsgICAvLyByZXF1aXJlZCB8IHdyb25nIHwgbG9ja2VkDQogICAgdGhyb3cgZXJyOw0KICB9DQogIHJldHVybiBqLnJlc3VsdDsNCn0NCndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIGUgPT4geyBjb25zdCB2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKTsgaWYgKHYgJiYgIVMuZGF0YSkgdi5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz0iY2FyZCBlbXB0eSI-PGRpdiBjbGFzcz0iZSI-4pqg77iPPC9kaXY-JHtlc2MoZS5tZXNzYWdlKX08L2Rpdj5gOyB9KTsNCmZ1bmN0aW9uIGxvYWRFcnJvcihlKSB7DQogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWV3JykuaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9ImNhcmQgZW1wdHkiPjxkaXYgY2xhc3M9ImUiPuKaoO-4jzwvZGl2PjxiPkNvdWxkbid0IGxvYWQgeW91ciBkYXRhPC9iPjxwIGNsYXNzPSJzbWFsbCI-JHtlc2MoZS5tZXNzYWdlIHx8IGUpfTwvcD48YnV0dG9uIGNsYXNzPSJidG4gcCIgb25jbGljaz0ic3RhcnQoKSI-VHJ5IGFnYWluPC9idXR0b24-PC9kaXY-YDsNCn0NCmFzeW5jIGZ1bmN0aW9uIGxvYWQoc2lsZW50KSB7DQogIGlmIChpc0xvY2tlZCgpKSByZXR1cm47DQogIHRyeSB7IFMuZGF0YSA9IGF3YWl0IGNhbGwoJ2FwaV9nZXREYXRhJyk7IHJlbmRlcigpOyB9DQogIGNhdGNoIChlKSB7IGlmIChlLnBpbikgeyBQSU5fT04gPSB0cnVlOyByZXR1cm4gc2hvd0xvY2soZS5tZXNzYWdlKTsgfSBpZiAoIXNpbGVudCkgbG9hZEVycm9yKGUpOyB9DQp9DQoNCi8vIC0tLS0tLS0tLS0gUElOIGxvY2sgLS0tLS0tLS0tLQ0KY29uc3QgTE9DS19BRlRFUl9NUyA9IDUgKiA2MCAqIDEwMDA7ICAgLy8gYXNrIGFnYWluIGFmdGVyIDUgbWludXRlcyBpbiB0aGUgYmFja2dyb3VuZA0KbGV0IGhpZGRlbkF0ID0gMDsNCmZ1bmN0aW9uIGlzTG9ja2VkKCkgeyByZXR1cm4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvY2snKS5jbGFzc0xpc3QuY29udGFpbnMoJ29uJyk7IH0NCmFzeW5jIGZ1bmN0aW9uIHN0YXJ0KCkgew0KICB0cnkgeyBQSU5fT04gPSAhIShhd2FpdCBjYWxsKCdhcGlfcGluU3RhdHVzJykpLmVuYWJsZWQ7IH0NCiAgY2F0Y2ggKGUpIHsgcmV0dXJuIGxvYWRFcnJvcihlKTsgfQ0KICBpZiAoUElOX09OICYmIFBJTiA9PT0gbnVsbCkgc2hvd0xvY2soKTsgZWxzZSBsb2FkKCk7DQp9DQpmdW5jdGlvbiBzaG93TG9jayhtc2cpIHsNCiAgUElOID0gbnVsbDsgUy5kYXRhID0gbnVsbDsgY2xvc2VNb2RhbCgpOw0KICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldycpLmlubmVySFRNTCA9ICc8ZGl2IGNsYXNzPSJsb2FkaW5nIj5Mb2NrZWQ8L2Rpdj4nOw0KICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFicycpLmlubmVySFRNTCA9ICcnOw0KICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrJyk7DQogIGVsLmlubmVySFRNTCA9IGA8Zm9ybSBjbGFzcz0iYm94IiBvbnN1Ym1pdD0idW5sb2NrKGV2ZW50KSI-PGRpdiBjbGFzcz0ibG9nbyI-8J-RmzwvZGl2PjxoMiBzdHlsZT0ibWFyZ2luOjAiPlBvY2tldCBQdWxzZTwvaDI-DQogICAgPGRpdiBjbGFzcz0ibXV0ZWQgc21hbGwiPkVudGVyIHlvdXIgUElOPC9kaXY-DQogICAgPGlucHV0IGNsYXNzPSJmIiBpZD0icGluSW4iIHR5cGU9InBhc3N3b3JkIiBpbnB1dG1vZGU9Im51bWVyaWMiIGF1dG9jb21wbGV0ZT0ib2ZmIiBtYXhsZW5ndGg9IjgiIHBhdHRlcm49IlswLTldKiIgYXJpYS1sYWJlbD0iUElOIj4NCiAgICA8ZGl2IGNsYXNzPSJtc2ciIGlkPSJwaW5Nc2ciPiR7ZXNjKG1zZyB8fCAnJyl9PC9kaXY-DQogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIHAiIHN0eWxlPSJ3aWR0aDoxMDAlIiBpZD0icGluQnRuIj5VbmxvY2s8L2J1dHRvbj4NCiAgICA8ZGl2IGNsYXNzPSJ0aW55IG11dGVkIiBzdHlsZT0ibWFyZ2luLXRvcDoxNnB4Ij5Gb3Jnb3QgaXQ_IEluIEFwcHMgU2NyaXB0IHJ1biA8Yj5yZXNldFBpbjwvYj4sIHRoZW4gc2V0IGEgbmV3IG9uZSBpbiBTZXR0aW5ncy48L2Rpdj48L2Zvcm0-YDsNCiAgZWwuY2xhc3NMaXN0LmFkZCgnb24nKTsNCiAgc2V0VGltZW91dCgoKSA9PiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluSW4nKS5mb2N1cygpLCA1MCk7DQp9DQphc3luYyBmdW5jdGlvbiB1bmxvY2soZXYpIHsNCiAgZXYucHJldmVudERlZmF1bHQoKTsNCiAgY29uc3QgaW5wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BpbkluJyksIGJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaW5CdG4nKSwgcGluID0gaW5wLnZhbHVlLnRyaW0oKTsNCiAgaWYgKCFwaW4pIHJldHVybjsNCiAgYnRuLmRpc2FibGVkID0gdHJ1ZTsgYnRuLnRleHRDb250ZW50ID0gJ0NoZWNraW5n4oCmJzsNCiAgdHJ5IHsNCiAgICBhd2FpdCBjYWxsQXMocGluLCAnYXBpX3VubG9jaycpOw0KICAgIFBJTiA9IHBpbjsNCiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9jaycpLmNsYXNzTGlzdC5yZW1vdmUoJ29uJyk7DQogICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKS5pbm5lckhUTUwgPSAnPGRpdiBjbGFzcz0ibG9hZGluZyI-TG9hZGluZyB5b3VyIGV4cGVuc2Vz4oCmPC9kaXY-JzsNCiAgICBsb2FkKCk7DQogIH0gY2F0Y2ggKGUpIHsNCiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGluTXNnJykudGV4dENvbnRlbnQgPSBlLm1lc3NhZ2UgfHwgU3RyaW5nKGUpOw0KICAgIGlucC52YWx1ZSA9ICcnOyBpbnAuZm9jdXMoKTsNCiAgICBidG4uZGlzYWJsZWQgPSBmYWxzZTsgYnRuLnRleHRDb250ZW50ID0gJ1VubG9jayc7DQogIH0NCn0NCmRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3Zpc2liaWxpdHljaGFuZ2UnLCAoKSA9PiB7DQogIGlmIChkb2N1bWVudC5oaWRkZW4pIHsgaGlkZGVuQXQgPSBEYXRlLm5vdygpOyByZXR1cm47IH0NCiAgaWYgKFBJTl9PTiAmJiBQSU4gIT09IG51bGwgJiYgaGlkZGVuQXQgJiYgRGF0ZS5ub3coKSAtIGhpZGRlbkF0ID4gTE9DS19BRlRFUl9NUykgc2hvd0xvY2soKTsNCn0pOw0KZnVuY3Rpb24gbG9ja05vdygpIHsgaWYgKFBJTl9PTikgc2hvd0xvY2soKTsgfQ0KDQpmdW5jdGlvbiBwaW5Gb3JtKG1vZGUpIHsgICAvLyBtb2RlOiBzZXQgfCBjaGFuZ2UgfCBvZmYNCiAgY29uc3QgY3VyID0gbW9kZSAhPT0gJ3NldCcsIG5ldSA9IG1vZGUgIT09ICdvZmYnOw0KICBvcGVuTW9kYWwoYDxoMj4ke21vZGUgPT09ICdzZXQnID8gJ1NldCBhIFBJTicgOiBtb2RlID09PSAnY2hhbmdlJyA_ICdDaGFuZ2UgUElOJyA6ICdUdXJuIG9mZiBQSU4nfSA8YnV0dG9uIGNsYXNzPSJjbG9zZSIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj7inJU8L2J1dHRvbj48L2gyPg0KICAgIDxmb3JtIG9uc3VibWl0PSJzYXZlUGluKGV2ZW50LCcke21vZGV9JykiPg0KICAgICR7Y3VyID8gJzxsYWJlbCBjbGFzcz0ibCI-Q3VycmVudCBQSU48L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgaWQ9InBpbkN1ciIgdHlwZT0icGFzc3dvcmQiIGlucHV0bW9kZT0ibnVtZXJpYyIgYXV0b2NvbXBsZXRlPSJvZmYiIG1heGxlbmd0aD0iOCI-JyA6ICcnfQ0KICAgICR7bmV1ID8gYDxsYWJlbCBjbGFzcz0ibCI-TmV3IFBJTiAoNOKAkzggZGlnaXRzKTwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiBpZD0icGluTmV3IiB0eXBlPSJwYXNzd29yZCIgaW5wdXRtb2RlPSJudW1lcmljIiBhdXRvY29tcGxldGU9Im9mZiIgbWF4bGVuZ3RoPSI4Ij4NCiAgICAgIDxsYWJlbCBjbGFzcz0ibCI-UmVwZWF0IG5ldyBQSU48L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgaWQ9InBpbk5ldzIiIHR5cGU9InBhc3N3b3JkIiBpbnB1dG1vZGU9Im51bWVyaWMiIGF1dG9jb21wbGV0ZT0ib2ZmIiBtYXhsZW5ndGg9IjgiPmAgOiAnJ30NCiAgICA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-JHtuZXUgPyAnVGhlIHdlYiBhcHAgYXNrcyBmb3IgaXQgd2hlbiBvcGVuZWQgYW5kIGFmdGVyIDUgbWludXRlcyBhd2F5LiBZb3VyIGlQaG9uZSBTaG9ydGN1dHMgYW5kIHRoZSBBbmRyb2lkIGFwcCBrZWVwIHJlY29yZGluZyB3aXRob3V0IGl0LicgOiAnQW55b25lIHdpdGggeW91ciBsaW5rIHdpbGwgc2VlIHlvdXIgZGF0YSB3aXRob3V0IGEgUElOLid9PC9kaXY-DQogICAgPGRpdiBjbGFzcz0iYnRucyI-PGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJidG4iIG9uY2xpY2s9ImNsb3NlTW9kYWwoKSI-Q2FuY2VsPC9idXR0b24-PGJ1dHRvbiBjbGFzcz0iYnRuICR7bW9kZSA9PT0gJ29mZicgPyAnZCcgOiAncCd9Ij4ke21vZGUgPT09ICdvZmYnID8gJ1R1cm4gb2ZmJyA6ICdTYXZlIFBJTid9PC9idXR0b24-PC9kaXY-PC9mb3JtPmApOw0KICBzZXRUaW1lb3V0KCgpID0-IChkb2N1bWVudC5nZXRFbGVtZW50QnlJZChjdXIgPyAncGluQ3VyJyA6ICdwaW5OZXcnKSkuZm9jdXMoKSwgNTApOw0KfQ0KYXN5bmMgZnVuY3Rpb24gc2F2ZVBpbihldiwgbW9kZSkgew0KICBldi5wcmV2ZW50RGVmYXVsdCgpOw0KICBjb25zdCB2ID0gaWQgPT4gKGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKSB8fCB7fSkudmFsdWUgfHwgJyc7DQogIGNvbnN0IGN1ciA9IHYoJ3BpbkN1cicpLnRyaW0oKSwgbjEgPSB2KCdwaW5OZXcnKS50cmltKCksIG4yID0gdigncGluTmV3MicpLnRyaW0oKTsNCiAgaWYgKG1vZGUgIT09ICdvZmYnKSB7DQogICAgaWYgKCEvXlxkezQsOH0kLy50ZXN0KG4xKSkgcmV0dXJuIHRvYXN0KCdUaGUgUElOIG11c3QgYmUgNCB0byA4IGRpZ2l0cycpOw0KICAgIGlmIChuMSAhPT0gbjIpIHJldHVybiB0b2FzdCgnVGhlIHR3byBQSU5zIGRvbuKAmXQgbWF0Y2gnKTsNCiAgfQ0KICB0cnkgew0KICAgIGNvbnN0IHIgPSBhd2FpdCBjYWxsQXMobW9kZSA9PT0gJ3NldCcgPyBudWxsIDogY3VyLCAnYXBpX3NldFBpbicsIG1vZGUgPT09ICdvZmYnID8gJycgOiBuMSk7DQogICAgUElOX09OID0gISFyLmVuYWJsZWQ7IFBJTiA9IFBJTl9PTiA_IG4xIDogbnVsbDsNCiAgICBjbG9zZU1vZGFsKCk7IHJlbmRlcigpOw0KICAgIHRvYXN0KG1vZGUgPT09ICdvZmYnID8gJ1BJTiB0dXJuZWQgb2ZmJyA6ICdQSU4gc2F2ZWQnKTsNCiAgfSBjYXRjaCAoZSkgew0KICAgIGlmIChlLnBpbiA9PT0gJ2xvY2tlZCcpIHJldHVybiBzaG93TG9jayhlLm1lc3NhZ2UpOw0KICAgIHRvYXN0KGUubWVzc2FnZSB8fCAnQ291bGQgbm90IHNhdmUgdGhlIFBJTicpOw0KICB9DQp9DQoNCi8vIC0tLS0tLS0tLS0gaGVscGVycyAtLS0tLS0tLS0tDQpmdW5jdGlvbiBlc2MocykgeyByZXR1cm4gU3RyaW5nKHMgPz8gJycpLnJlcGxhY2UoL1smPD4iJ10vZywgYyA9PiAoeycmJzonJmFtcDsnLCc8JzonJmx0OycsJz4nOicmZ3Q7JywnIic6JyZxdW90OycsIiciOicmIzM5Oyd9W2NdKSk7IH0NCmZ1bmN0aW9uIGRlYyhjdXIpIHsgcmV0dXJuIFsnQkhEJywnS1dEJywnT01SJ10uaW5jbHVkZXMoY3VyKSA_IDMgOiBjdXIgPT09ICdKUFknID8gMCA6IDI7IH0NCmZ1bmN0aW9uIG1vbmV5KHYsIGN1cikgeyBjdXIgPSBjdXIgfHwgUy5kYXRhLmN1cnJlbmN5OyByZXR1cm4gY3VyICsgJyAnICsgTnVtYmVyKHYgfHwgMCkudG9Mb2NhbGVTdHJpbmcoJ2VuLVVTJywgeyBtaW5pbXVtRnJhY3Rpb25EaWdpdHM6IGRlYyhjdXIpLCBtYXhpbXVtRnJhY3Rpb25EaWdpdHM6IGRlYyhjdXIpIH0pOyB9DQpmdW5jdGlvbiBzaG9ydCh2LCBjdXIpIHsgY3VyID0gY3VyIHx8IFMuZGF0YS5jdXJyZW5jeTsgcmV0dXJuIGN1ciArICcgJyArIE51bWJlcih2IHx8IDApLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycsIHsgbWF4aW11bUZyYWN0aW9uRGlnaXRzOiAwIH0pOyB9DQpmdW5jdGlvbiBmaXJzdE9mTW9udGgoZCkgeyByZXR1cm4gbmV3IERhdGUoZC5nZXRGdWxsWWVhcigpLCBkLmdldE1vbnRoKCksIDEpOyB9DQpmdW5jdGlvbiBhZGRNb250aHMoZCwgbikgeyByZXR1cm4gbmV3IERhdGUoZC5nZXRGdWxsWWVhcigpLCBkLmdldE1vbnRoKCkgKyBuLCAxKTsgfQ0KZnVuY3Rpb24gc2FtZURheShhLCBiKSB7IHJldHVybiBhLnRvRGF0ZVN0cmluZygpID09PSBiLnRvRGF0ZVN0cmluZygpOyB9DQpmdW5jdGlvbiBmbXREYXRlKGQsIG8pIHsgcmV0dXJuIGQudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIG8gfHwgeyB3ZWVrZGF5OiAnc2hvcnQnLCBkYXk6ICdudW1lcmljJywgbW9udGg6ICdzaG9ydCcgfSk7IH0NCmZ1bmN0aW9uIGZtdFRpbWUoZCkgeyByZXR1cm4gZC50b0xvY2FsZVRpbWVTdHJpbmcoJ2VuLUdCJywgeyBob3VyOiAnbnVtZXJpYycsIG1pbnV0ZTogJzItZGlnaXQnIH0pOyB9DQpmdW5jdGlvbiB0b2FzdChtKSB7IGNvbnN0IHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QnKTsgdC50ZXh0Q29udGVudCA9IG07IHQuY2xhc3NMaXN0LmFkZCgnb24nKTsgY2xlYXJUaW1lb3V0KHQuX2gpOyB0Ll9oID0gc2V0VGltZW91dCgoKSA9PiB0LmNsYXNzTGlzdC5yZW1vdmUoJ29uJyksIDI2MDApOyB9DQpmdW5jdGlvbiBhbGxDYXRzKCkgew0KICBjb25zdCBiID0gUy5kYXRhLmJ1aWx0aW5zLm1hcChjID0-ICh7IG5hbWU6IGMubmFtZSwgc2hvcnQ6IGMuc2hvcnQsIGljb246IGMuaWNvbiwgY29sb3I6IGMuY29sb3IgfSkpOw0KICByZXR1cm4gYi5jb25jYXQoKFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5tYXAoYyA9PiAoeyBuYW1lOiBjLm5hbWUsIHNob3J0OiBjLm5hbWUsIGljb246IGMuaWNvbiB8fCAn8J-Pt--4jycsIGNvbG9yOiBjLmNvbG9yIHx8ICcjMTBCOTgxJywgY3VzdG9tOiB0cnVlIH0pKSk7DQp9DQpmdW5jdGlvbiBjYXQobmFtZSkgeyByZXR1cm4gYWxsQ2F0cygpLmZpbmQoYyA9PiBjLm5hbWUgPT09IG5hbWUpIHx8IHsgbmFtZTogbmFtZSB8fCAnT3RoZXInLCBzaG9ydDogbmFtZSB8fCAnT3RoZXInLCBpY29uOiAn8J-Pt--4jycsIGNvbG9yOiAnIzc4NzE2QycgfTsgfQ0KZnVuY3Rpb24gdHhzKCkgeyByZXR1cm4gKFMuZGF0YS50cmFuc2FjdGlvbnMgfHwgW10pLm1hcCh0ID0-IE9iamVjdC5hc3NpZ24oe30sIHQsIHsgZDogbmV3IERhdGUodC5kYXRlKSwgYW1vdW50OiBOdW1iZXIodC5hbW91bnQpIH0pKTsgfQ0KZnVuY3Rpb24gbWFpbkN1cihsaXN0KSB7IHJldHVybiBsaXN0LmZpbHRlcih0ID0-IHQuY3VycmVuY3kgPT09IFMuZGF0YS5jdXJyZW5jeSk7IH0NCmZ1bmN0aW9uIHN1bShsaXN0KSB7IHJldHVybiBsaXN0LnJlZHVjZSgoYSwgdCkgPT4gYSArIHQuYW1vdW50LCAwKTsgfQ0KZnVuY3Rpb24gaW5SYW5nZSh0LCBzLCBlKSB7IHJldHVybiB0LmQgPj0gcyAmJiB0LmQgPCBlOyB9DQpmdW5jdGlvbiBpY29IVE1MKGMsIHNpemUpIHsgcmV0dXJuIGA8ZGl2IGNsYXNzPSJpY28iIHN0eWxlPSJiYWNrZ3JvdW5kOiR7Yy5jb2xvcn0yMjske3NpemUgPyBgd2lkdGg6JHtzaXplfXB4O2hlaWdodDoke3NpemV9cHhgIDogJyd9Ij4ke2MuaWNvbn08L2Rpdj5gOyB9DQpmdW5jdGlvbiBoYXNNZXJjaGFudCh0KSB7IHJldHVybiB0Lm1lcmNoYW50ICYmICFbJ3Vua25vd24nLCdhcHBsZSBwYXknLCdjYXNoJ10uaW5jbHVkZXMoU3RyaW5nKHQubWVyY2hhbnQpLnRvTG93ZXJDYXNlKCkpOyB9DQoNCi8vIC0tLS0tLS0tLS0gbGF5b3V0IC0tLS0tLS0tLS0NCmZ1bmN0aW9uIHJlbmRlclRhYnMoKSB7DQogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJzJykuaW5uZXJIVE1MID0gVEFCUy5tYXAoKFtpZCwgaSwgbF0pID0-DQogICAgYDxidXR0b24gY2xhc3M9IiR7Uy50YWIgPT09IGlkID8gJ29uJyA6ICcnfSIgb25jbGljaz0iZ28oJyR7aWR9JykiPjxzcGFuIGNsYXNzPSJpIj4ke2l9PC9zcGFuPiR7bH08L2J1dHRvbj5gKS5qb2luKCcnKTsNCn0NCmZ1bmN0aW9uIGdvKHRhYikgeyBTLnRhYiA9IHRhYjsgcmVuZGVyKCk7IHdpbmRvdy5zY3JvbGxUbyh7IHRvcDogMCB9KTsgfQ0KZnVuY3Rpb24gcmVuZGVyKCkgew0KICBpZiAoIVMuZGF0YSkgcmV0dXJuOw0KICByZW5kZXJUYWJzKCk7DQogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZScpLnRleHRDb250ZW50ID0gVEFCUy5maW5kKHQgPT4gdFswXSA9PT0gUy50YWIpWzJdOw0KICBjb25zdCB2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpZXcnKTsNCiAgdi5pbm5lckhUTUwgPSAoeyBvdmVydmlldzogdmlld092ZXJ2aWV3LCB0cmFuc2FjdGlvbnM6IHZpZXdUcmFuc2FjdGlvbnMsIGluc2lnaHRzOiB2aWV3SW5zaWdodHMsIGJ1ZGdldHM6IHZpZXdCdWRnZXRzLCBzZXR0aW5nczogdmlld1NldHRpbmdzIH0pW1MudGFiXSgpOw0KfQ0KDQovLyAtLS0tLS0tLS0tIGNoYXJ0cyAoaW5saW5lIFNWRykgLS0tLS0tLS0tLQ0KZnVuY3Rpb24gZG9udXQoc2xpY2VzLCB0b3RhbCwgbGFiZWwpIHsNCiAgY29uc3QgUiA9IDcwLCByID0gNDYsIEMgPSA5MDsgbGV0IGEgPSAtTWF0aC5QSSAvIDIsIG91dCA9ICcnOw0KICBpZiAoIXRvdGFsKSByZXR1cm4gJyc7DQogIHNsaWNlcy5mb3JFYWNoKHMgPT4gew0KICAgIGNvbnN0IGYgPSBzLnZhbHVlIC8gdG90YWwsIGEyID0gYSArIGYgKiBNYXRoLlBJICogMiAtIDAuMDI7DQogICAgY29uc3QgbGFyZ2UgPSBmID4gMC41ID8gMSA6IDA7DQogICAgY29uc3QgcCA9IChhbmcsIHJhZCkgPT4gW0MgKyByYWQgKiBNYXRoLmNvcyhhbmcpLCBDICsgcmFkICogTWF0aC5zaW4oYW5nKV07DQogICAgY29uc3QgW3gxLCB5MV0gPSBwKGEsIFIpLCBbeDIsIHkyXSA9IHAoYTIsIFIpLCBbeDMsIHkzXSA9IHAoYTIsIHIpLCBbeDQsIHk0XSA9IHAoYSwgcik7DQogICAgb3V0ICs9IGA8cGF0aCBkPSJNJHt4MX0sJHt5MX0gQSR7Un0sJHtSfSAwICR7bGFyZ2V9IDEgJHt4Mn0sJHt5Mn0gTCR7eDN9LCR7eTN9IEEke3J9LCR7cn0gMCAke2xhcmdlfSAwICR7eDR9LCR7eTR9IFoiIGZpbGw9IiR7cy5jb2xvcn0iLz5gOw0KICAgIGEgKz0gZiAqIE1hdGguUEkgKiAyOw0KICB9KTsNCiAgcmV0dXJuIGA8c3ZnIHZpZXdCb3g9IjAgMCAxODAgMTgwIiBzdHlsZT0id2lkdGg6MTgwcHg7aGVpZ2h0OjE4MHB4O2Rpc3BsYXk6YmxvY2s7bWFyZ2luOjAgYXV0byI-JHtvdXR9DQogICAgPHRleHQgeD0iOTAiIHk9Ijg0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBzdHlsZT0iZm9udC1zaXplOjExcHgiPiR7ZXNjKGxhYmVsKX08L3RleHQ-DQogICAgPHRleHQgeD0iOTAiIHk9IjEwNCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgc3R5bGU9ImZvbnQtc2l6ZToxNXB4O2ZvbnQtd2VpZ2h0OjcwMDtmaWxsOnZhcigtLXRleHQpIj4ke2VzYyhzaG9ydCh0b3RhbCkpfTwvdGV4dD48L3N2Zz5gOw0KfQ0KZnVuY3Rpb24gYmFycyhpdGVtcywgb3B0cykgew0KICAvLyBpdGVtczogW3tsYWJlbCwgdmFsdWUsIHZhbHVlMj8sIGhpZ2hsaWdodD99XQ0KICBjb25zdCBXID0gNjAwLCBIID0gMTkwLCBQID0gMzQsIG4gPSBpdGVtcy5sZW5ndGggfHwgMSwgbWF4ID0gTWF0aC5tYXgoMSwgLi4uaXRlbXMubWFwKGkgPT4gTWF0aC5tYXgoaS52YWx1ZSwgaS52YWx1ZTIgfHwgMCkpKTsNCiAgY29uc3QgYncgPSAoVyAtIFAgLSA4KSAvIG4sIGlubmVyID0gb3B0cyAmJiBvcHRzLnBhaXIgPyBidyAqIDAuMzYgOiBidyAqIDAuNjsNCiAgbGV0IGcgPSAnJzsNCiAgZm9yIChsZXQgayA9IDA7IGsgPD0gMzsgaysrKSB7IGNvbnN0IHkgPSAxMCArIChIIC0gNDApICogKDEgLSBrIC8gMyk7IGcgKz0gYDxsaW5lIHgxPSIke1B9IiB4Mj0iJHtXfSIgeTE9IiR7eX0iIHkyPSIke3l9IiBzdHJva2U9InZhcigtLXN0cm9rZSkiLz48dGV4dCB4PSIke1AgLSA2fSIgeT0iJHt5ICsgNH0iIHRleHQtYW5jaG9yPSJlbmQiPiR7TWF0aC5yb3VuZChtYXggKiBrIC8gMyl9PC90ZXh0PmA7IH0NCiAgaXRlbXMuZm9yRWFjaCgoaXQsIGkpID0-IHsNCiAgICBjb25zdCB4ID0gUCArIDQgKyBpICogYncgKyAoYncgLSAob3B0cyAmJiBvcHRzLnBhaXIgPyBpbm5lciAqIDIgKyA0IDogaW5uZXIpKSAvIDI7DQogICAgY29uc3QgaDEgPSAoSCAtIDQwKSAqIGl0LnZhbHVlIC8gbWF4LCB5MSA9IDEwICsgKEggLSA0MCkgLSBoMTsNCiAgICBpZiAob3B0cyAmJiBvcHRzLnBhaXIpIHsNCiAgICAgIGNvbnN0IGgyID0gKEggLSA0MCkgKiAoaXQudmFsdWUyIHx8IDApIC8gbWF4Ow0KICAgICAgZyArPSBgPHJlY3QgeD0iJHt4fSIgeT0iJHt5MX0iIHdpZHRoPSIke2lubmVyfSIgaGVpZ2h0PSIke2gxfSIgcng9IjQiIGZpbGw9InZhcigtLW11dGVkKSIgb3BhY2l0eT0iLjI4Ii8-YDsNCiAgICAgIGcgKz0gYDxyZWN0IHg9IiR7eCArIGlubmVyICsgNH0iIHk9IiR7MTAgKyAoSCAtIDQwKSAtIGgyfSIgd2lkdGg9IiR7aW5uZXJ9IiBoZWlnaHQ9IiR7aDJ9IiByeD0iNCIgZmlsbD0iJHtpdC5jb2xvciB8fCAndmFyKC0tZW0yKSd9Ii8-YDsNCiAgICB9IGVsc2Ugew0KICAgICAgZyArPSBgPHJlY3QgeD0iJHt4fSIgeT0iJHt5MX0iIHdpZHRoPSIke2lubmVyfSIgaGVpZ2h0PSIke01hdGgubWF4KGgxLCBpdC52YWx1ZSA_IDIgOiAwKX0iIHJ4PSI1IiBmaWxsPSJ2YXIoLS1lbTIpIiBvcGFjaXR5PSIke2l0LmhpZ2hsaWdodCA9PT0gZmFsc2UgPyAuMzUgOiAxfSI-PHRpdGxlPiR7ZXNjKGl0LmxhYmVsKX06ICR7ZXNjKG1vbmV5KGl0LnZhbHVlKSl9PC90aXRsZT48L3JlY3Q-YDsNCiAgICAgIGlmIChpdC5kb3QpIHsgY29uc3QgeWQgPSAxMCArIChIIC0gNDApICogKDEgLSBpdC5kb3QgLyBtYXgpOyBnICs9IGA8Y2lyY2xlIGN4PSIke3ggKyBpbm5lciAvIDJ9IiBjeT0iJHt5ZH0iIHI9IjQuNSIgZmlsbD0idmFyKC0tYmx1ZSkiLz5gOyB9DQogICAgfQ0KICAgIGlmICghb3B0cyB8fCAhb3B0cy5sYWJlbEV2ZXJ5IHx8IGkgJSBvcHRzLmxhYmVsRXZlcnkgPT09IDApIGcgKz0gYDx0ZXh0IHg9IiR7UCArIDQgKyBpICogYncgKyBidyAvIDJ9IiB5PSIke0ggLSAxMn0iIHRleHQtYW5jaG9yPSJtaWRkbGUiPiR7ZXNjKGl0LmxhYmVsKX08L3RleHQ-YDsNCiAgfSk7DQogIGlmIChvcHRzICYmIG9wdHMuYXZnKSB7IGNvbnN0IHkgPSAxMCArIChIIC0gNDApICogKDEgLSBvcHRzLmF2ZyAvIG1heCk7IGcgKz0gYDxsaW5lIHgxPSIke1B9IiB4Mj0iJHtXfSIgeTE9IiR7eX0iIHkyPSIke3l9IiBzdHJva2U9InZhcigtLW11dGVkKSIgc3Ryb2tlLWRhc2hhcnJheT0iNCA0Ii8-YDsgfQ0KICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwICR7V30gJHtIfSIgc3R5bGU9IndpZHRoOjEwMCU7aGVpZ2h0OmF1dG8iPiR7Z308L3N2Zz5gOw0KfQ0KZnVuY3Rpb24gcGFjZUNoYXJ0KHRoaXNSdW4sIGxhc3RSdW4pIHsNCiAgY29uc3QgVyA9IDYwMCwgSCA9IDIwMCwgUCA9IDQwLCBtYXggPSBNYXRoLm1heCgxLCAuLi50aGlzUnVuLCAuLi5sYXN0UnVuKTsNCiAgY29uc3QgWCA9IGQgPT4gUCArIChXIC0gUCAtIDEwKSAqIChkIC0gMSkgLyAzMCwgWSA9IHYgPT4gMTIgKyAoSCAtIDQ0KSAqICgxIC0gdiAvIG1heCk7DQogIGNvbnN0IHBhdGggPSBydW4gPT4gcnVuLm1hcCgodiwgaSkgPT4gYCR7aSA_ICdMJyA6ICdNJ30ke1goaSArIDEpfSwke1kodil9YCkuam9pbignJyk7DQogIGxldCBnID0gJyc7DQogIGZvciAobGV0IGsgPSAwOyBrIDw9IDM7IGsrKykgeyBjb25zdCB5ID0gWShtYXggKiBrIC8gMyk7IGcgKz0gYDxsaW5lIHgxPSIke1B9IiB4Mj0iJHtXfSIgeTE9IiR7eX0iIHkyPSIke3l9IiBzdHJva2U9InZhcigtLXN0cm9rZSkiLz48dGV4dCB4PSIke1AgLSA2fSIgeT0iJHt5ICsgNH0iIHRleHQtYW5jaG9yPSJlbmQiPiR7TWF0aC5yb3VuZChtYXggKiBrIC8gMyl9PC90ZXh0PmA7IH0NCiAgWzEsIDgsIDE1LCAyMiwgMjldLmZvckVhY2goZCA9PiBnICs9IGA8dGV4dCB4PSIke1goZCl9IiB5PSIke0ggLSAxMH0iIHRleHQtYW5jaG9yPSJtaWRkbGUiPiR7ZH08L3RleHQ-YCk7DQogIGlmIChsYXN0UnVuLmxlbmd0aCkgZyArPSBgPHBhdGggZD0iJHtwYXRoKGxhc3RSdW4pfSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ2YXIoLS1tdXRlZCkiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWRhc2hhcnJheT0iNSA0IiBvcGFjaXR5PSIuNyIvPmA7DQogIGlmICh0aGlzUnVuLmxlbmd0aCkgew0KICAgIGcgKz0gYDxwYXRoIGQ9IiR7cGF0aCh0aGlzUnVuKX0gTCR7WCh0aGlzUnVuLmxlbmd0aCl9LCR7WSgwKX0gTCR7WCgxKX0sJHtZKDApfSBaIiBmaWxsPSJ2YXIoLS1lbTIpIiBvcGFjaXR5PSIuMTUiLz5gOw0KICAgIGcgKz0gYDxwYXRoIGQ9IiR7cGF0aCh0aGlzUnVuKX0iIGZpbGw9Im5vbmUiIHN0cm9rZT0idmFyKC0tZW0yKSIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8-YDsNCiAgfQ0KICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwICR7V30gJHtIfSIgc3R5bGU9IndpZHRoOjEwMCU7aGVpZ2h0OmF1dG8iPiR7Z308L3N2Zz5gOw0KfQ0KZnVuY3Rpb24gcmluZyhyYXRpbywgY29sb3IsIHNpemUpIHsNCiAgY29uc3QgciA9IDM0LCBjID0gMiAqIE1hdGguUEkgKiByLCBmID0gTWF0aC5taW4ocmF0aW8sIDEpOw0KICByZXR1cm4gYDxzdmcgdmlld0JveD0iMCAwIDg0IDg0IiBzdHlsZT0id2lkdGg6JHtzaXplIHx8IDg0fXB4O2hlaWdodDoke3NpemUgfHwgODR9cHg7ZmxleDpub25lIj4NCiAgICA8Y2lyY2xlIGN4PSI0MiIgY3k9IjQyIiByPSIke3J9IiBmaWxsPSJub25lIiBzdHJva2U9IiR7Y29sb3J9IiBzdHJva2Utb3BhY2l0eT0iLjE1IiBzdHJva2Utd2lkdGg9IjEwIi8-DQogICAgPGNpcmNsZSBjeD0iNDIiIGN5PSI0MiIgcj0iJHtyfSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIke2NvbG9yfSIgc3Ryb2tlLXdpZHRoPSIxMCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtZGFzaGFycmF5PSIke2MgKiBmfSAke2N9IiB0cmFuc2Zvcm09InJvdGF0ZSgtOTAgNDIgNDIpIi8-DQogICAgPHRleHQgeD0iNDIiIHk9IjQ3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBzdHlsZT0iZm9udC1zaXplOjE1cHg7Zm9udC13ZWlnaHQ6NzAwO2ZpbGw6dmFyKC0tdGV4dCkiPiR7TWF0aC5yb3VuZChyYXRpbyAqIDEwMCl9JTwvdGV4dD48L3N2Zz5gOw0KfQ0KDQovLyAtLS0tLS0tLS0tIHJvd3MgLS0tLS0tLS0tLQ0KZnVuY3Rpb24gdHhSb3codCkgew0KICBjb25zdCBjID0gY2F0KHQuY2F0ZWdvcnkpOw0KICBjb25zdCBzdWIgPSBbZm10VGltZSh0LmQpLCB0LmJhbmtdLmZpbHRlcihCb29sZWFuKS5qb2luKCcgwrcgJyk7DQogIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJlZGl0VHgoJyR7dC5pZH0nKSI-JHtpY29IVE1MKGMpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9JHtOdW1iZXIodC5yZXZpZXcpID8gJyA8c3BhbiBjbGFzcz0id2FybiI-4pePPC9zcGFuPicgOiAnJ308L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJzIj4ke2VzYyhzdWIpfTwvZGl2PjwvZGl2PjxkaXYgY2xhc3M9ImFtdCAke3QudHlwZSA9PT0gJ2luY29tZScgPyAncG9zJyA6ICcnfSI-JHt0LnR5cGUgPT09ICdpbmNvbWUnID8gJysnIDogJ-KIkid9JHtlc2MobW9uZXkodC5hbW91bnQsIHQuY3VycmVuY3kpKX08L2Rpdj48L2Rpdj5gOw0KfQ0KDQovLyAtLS0tLS0tLS0tIE92ZXJ2aWV3IC0tLS0tLS0tLS0NCmZ1bmN0aW9uIGJ1ZGdldFN0YXR1cyhiLCB3aGljaCkgew0KICBjb25zdCBpdiA9IGJ1ZGdldEludGVydmFsKGIsIHdoaWNoKTsNCiAgY29uc3Qgc3BlbnQgPSBzdW0obWFpbkN1cih0eHMoKSkuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScgJiYgaW5SYW5nZSh0LCBpdi5zLCBpdi5lKSAmJiAoIWIuY2F0ZWdvcnkgfHwgdC5jYXRlZ29yeSA9PT0gYi5jYXRlZ29yeSkpKTsNCiAgY29uc3QgcmF0aW8gPSBzcGVudCAvIChOdW1iZXIoYi5saW1pdCkgfHwgMSk7DQogIGNvbnN0IGxldmVsID0gcmF0aW8gPj0gMSA_ICdvdmVyJyA6IHJhdGlvID49IE51bWJlcihiLndhcm5BdCB8fCAwLjgpID8gJ3dhcm4nIDogJ29rJzsNCiAgcmV0dXJuIHsgc3BlbnQsIHJhdGlvLCBsZXZlbCwgaXYsIGxlZnQ6IE51bWJlcihiLmxpbWl0KSAtIHNwZW50IH07DQp9DQpmdW5jdGlvbiBidWRnZXRJbnRlcnZhbChiLCB3aGljaCkgew0KICBjb25zdCBub3cgPSBuZXcgRGF0ZSgpOyBsZXQgcywgZTsNCiAgc3dpdGNoIChiLnBlcmlvZCkgew0KICAgIGNhc2UgJ2RhaWx5JzogcyA9IG5ldyBEYXRlKG5vdy5nZXRGdWxsWWVhcigpLCBub3cuZ2V0TW9udGgoKSwgbm93LmdldERhdGUoKSk7IGUgPSBuZXcgRGF0ZShzKTsgZS5zZXREYXRlKGUuZ2V0RGF0ZSgpICsgMSk7IGJyZWFrOw0KICAgIGNhc2UgJ3dlZWtseSc6IHMgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSwgbm93LmdldE1vbnRoKCksIG5vdy5nZXREYXRlKCkgLSAoKG5vdy5nZXREYXkoKSArIDYpICUgNykpOyBlID0gbmV3IERhdGUocyk7IGUuc2V0RGF0ZShlLmdldERhdGUoKSArIDcpOyBicmVhazsNCiAgICBjYXNlICd5ZWFybHknOiBzID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCksIDAsIDEpOyBlID0gbmV3IERhdGUobm93LmdldEZ1bGxZZWFyKCkgKyAxLCAwLCAxKTsgYnJlYWs7DQogICAgY2FzZSAnY3VzdG9tJzogcyA9IG5ldyBEYXRlKGIuc3RhcnQpOyBlID0gbmV3IERhdGUoYi5lbmQpOyBlLnNldERhdGUoZS5nZXREYXRlKCkgKyAxKTsgYnJlYWs7DQogICAgZGVmYXVsdDogcyA9IGZpcnN0T2ZNb250aChub3cpOyBlID0gYWRkTW9udGhzKG5vdywgMSk7DQogIH0NCiAgaWYgKHdoaWNoID09PSAncHJldmlvdXMnKSB7IGNvbnN0IGxlbiA9IGUgLSBzOyBlID0gbmV3IERhdGUocyk7IHMgPSBuZXcgRGF0ZShzIC0gbGVuKTsNCiAgICBpZiAoYi5wZXJpb2QgPT09ICdtb250aGx5JykgeyBzID0gYWRkTW9udGhzKGUsIC0xKTsgfSBpZiAoYi5wZXJpb2QgPT09ICd5ZWFybHknKSB7IHMgPSBuZXcgRGF0ZShlLmdldEZ1bGxZZWFyKCkgLSAxLCAwLCAxKTsgfSB9DQogIHJldHVybiB7IHMsIGUgfTsNCn0NCmZ1bmN0aW9uIHBlcmlvZExhYmVsKGIpIHsNCiAgaWYgKGIucGVyaW9kICE9PSAnY3VzdG9tJykgcmV0dXJuIHsgZGFpbHk6ICdEYWlseScsIHdlZWtseTogJ1dlZWtseScsIG1vbnRobHk6ICdNb250aGx5JywgeWVhcmx5OiAnWWVhcmx5JyB9W2IucGVyaW9kXSB8fCAnTW9udGhseSc7DQogIGNvbnN0IGl2ID0gYnVkZ2V0SW50ZXJ2YWwoYik7IGNvbnN0IGVuZCA9IG5ldyBEYXRlKGl2LmUgLSAxKTsNCiAgcmV0dXJuIGZtdERhdGUoaXYucywgeyBkYXk6ICdudW1lcmljJywgbW9udGg6ICdzaG9ydCcgfSkgKyAnIOKAkyAnICsgZm10RGF0ZShlbmQsIHsgZGF5OiAnbnVtZXJpYycsIG1vbnRoOiAnc2hvcnQnIH0pOw0KfQ0KZnVuY3Rpb24gbGV2ZWxDb2xvcihsKSB7IHJldHVybiBsID09PSAnb3ZlcicgPyAndmFyKC0tZGFuZ2VyKScgOiBsID09PSAnd2FybicgPyAndmFyKC0td2FybiknIDogJ3ZhcigtLWVtMiknOyB9DQoNCmZ1bmN0aW9uIHZpZXdPdmVydmlldygpIHsNCiAgY29uc3QgYWxsID0gbWFpbkN1cih0eHMoKSksIG0wID0gUy5tb250aCwgbTEgPSBhZGRNb250aHMobTAsIDEpLCBub3cgPSBuZXcgRGF0ZSgpOw0KICBjb25zdCBpc0N1ciA9IG0wLmdldFRpbWUoKSA9PT0gZmlyc3RPZk1vbnRoKG5vdykuZ2V0VGltZSgpOw0KICBjb25zdCBtb250aCA9IGFsbC5maWx0ZXIodCA9PiBpblJhbmdlKHQsIG0wLCBtMSkpOw0KICBjb25zdCBleHAgPSBtb250aC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyksIGluYyA9IG1vbnRoLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2luY29tZScpOw0KICBjb25zdCBzcGVudCA9IHN1bShleHApLCBpbmNvbWUgPSBzdW0oaW5jKSwgbmV0ID0gaW5jb21lIC0gc3BlbnQ7DQogIGNvbnN0IG92ZXJhbGwgPSAoUy5kYXRhLmJ1ZGdldHMgfHwgW10pLmZpbmQoYiA9PiAhYi5jYXRlZ29yeSAmJiAoYi5wZXJpb2QgfHwgJ21vbnRobHknKSA9PT0gJ21vbnRobHknKTsNCiAgY29uc3QgYnVkZ2V0ID0gb3ZlcmFsbCA_IE51bWJlcihvdmVyYWxsLmxpbWl0KSA6IDA7DQogIGNvbnN0IGRheXNJbiA9IG5ldyBEYXRlKG0wLmdldEZ1bGxZZWFyKCksIG0wLmdldE1vbnRoKCkgKyAxLCAwKS5nZXREYXRlKCk7DQogIGNvbnN0IHNhZmUgPSBidWRnZXQgJiYgaXNDdXIgPyBNYXRoLm1heChidWRnZXQgLSBzcGVudCwgMCkgLyAoZGF5c0luIC0gbm93LmdldERhdGUoKSArIDEpIDogMDsNCiAgY29uc3QgdG9kYXkgPSBzdW0oZXhwLmZpbHRlcih0ID0-IHNhbWVEYXkodC5kLCBub3cpKSk7DQogIGNvbnN0IHdrU3RhcnQgPSBuZXcgRGF0ZShub3cuZ2V0RnVsbFllYXIoKSwgbm93LmdldE1vbnRoKCksIG5vdy5nZXREYXRlKCkgLSAoKG5vdy5nZXREYXkoKSArIDYpICUgNykpOw0KICBjb25zdCB3ZWVrID0gc3VtKGFsbC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyAmJiB0LmQgPj0gd2tTdGFydCkpOw0KICBjb25zdCBlbGFwc2VkID0gaXNDdXIgPyBub3cuZ2V0RGF0ZSgpIDogZGF5c0luOw0KICBjb25zdCBieUNhdCA9IGdyb3VwU3VtKGV4cCwgdCA9PiB0LmNhdGVnb3J5KTsNCiAgY29uc3QgYWxlcnRzID0gKFMuZGF0YS5idWRnZXRzIHx8IFtdKS5tYXAoYiA9PiAoeyBiLCBzOiBidWRnZXRTdGF0dXMoYikgfSkpLmZpbHRlcih4ID0-IHgucy5sZXZlbCAhPT0gJ29rJyk7DQoNCiAgbGV0IGh0bWwgPSBgPGRpdiBjbGFzcz0ic3dpdGNoZXIiPjxidXR0b24gb25jbGljaz0iUy5tb250aD1hZGRNb250aHMoUy5tb250aCwtMSk7cmVuZGVyKCkiPuKAuTwvYnV0dG9uPg0KICAgIDxiPiR7bTAudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdsb25nJywgeWVhcjogJ251bWVyaWMnIH0pfTwvYj4NCiAgICA8YnV0dG9uICR7aXNDdXIgPyAnZGlzYWJsZWQnIDogJyd9IG9uY2xpY2s9IlMubW9udGg9YWRkTW9udGhzKFMubW9udGgsMSk7cmVuZGVyKCkiPuKAujwvYnV0dG9uPjwvZGl2Pg0KICA8ZGl2IGNsYXNzPSJoZXJvIiBvbmNsaWNrPSJnbygndHJhbnNhY3Rpb25zJykiPg0KICAgIDxkaXYgY2xhc3M9ImxibCI-PHNwYW4-TmV0ICR7aXNDdXIgPyAndGhpcyBtb250aCcgOiAnaW4gJyArIG0wLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IG1vbnRoOiAnbG9uZycgfSl9PC9zcGFuPjxzcGFuIGNsYXNzPSJ0aW55Ij5UcmFuc2FjdGlvbnMg4oC6PC9zcGFuPjwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImJpZyI-JHtuZXQgPj0gMCA_ICcrJyA6ICfiiJInfSR7ZXNjKG1vbmV5KE1hdGguYWJzKG5ldCkpKX08L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJmaWdzIj48ZGl2PjxzcGFuPuKGmSBJbmNvbWU8L3NwYW4-PGI-JHtlc2MobW9uZXkoaW5jb21lKSl9PC9iPjwvZGl2PjxkaXY-PHNwYW4-4oaXIEV4cGVuc2VzPC9zcGFuPjxiPiR7ZXNjKG1vbmV5KHNwZW50KSl9PC9iPjwvZGl2PjwvZGl2Pg0KICAgICR7YnVkZ2V0ID8gYDxkaXYgY2xhc3M9ImJhciI-PGkgc3R5bGU9IndpZHRoOiR7TWF0aC5taW4oMTAwLCBzcGVudCAvIGJ1ZGdldCAqIDEwMCl9JTske3NwZW50ID4gYnVkZ2V0ID8gJ2JhY2tncm91bmQ6I0ZDQTVBNScgOiAnJ30iPjwvaT48L2Rpdj4NCiAgICAgIDxkaXYgY2xhc3M9ImxibCB0aW55Ij48c3Bhbj4ke3NwZW50IDw9IGJ1ZGdldCA_IGVzYyhtb25leShidWRnZXQgLSBzcGVudCkpICsgJyBsZWZ0JyA6ICdPdmVyIGJ5ICcgKyBlc2MobW9uZXkoc3BlbnQgLSBidWRnZXQpKX08L3NwYW4-PHNwYW4-JHtNYXRoLnJvdW5kKHNwZW50IC8gYnVkZ2V0ICogMTAwKX0lIG9mICR7ZXNjKHNob3J0KGJ1ZGdldCkpfTwvc3Bhbj48L2Rpdj5gIDogJyd9DQogICAgJHtzYWZlID8gYDxkaXYgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-8J-boe-4jyBTYWZlIHRvIHNwZW5kOiA8Yj4ke2VzYyhtb25leShzYWZlKSl9PC9iPiAvIGRheTwvZGl2PmAgOiAnJ30NCiAgICA8ZGl2IGNsYXNzPSJjaGlwcyIgc3R5bGU9Im1hcmdpbi10b3A6MTJweCI-PHNwYW4gY2xhc3M9ImNoaXAiPvCfp74gJHttb250aC5sZW5ndGh9PC9zcGFuPjwvZGl2Pg0KICA8L2Rpdj5gOw0KICBpZiAoaXNDdXIpIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImdyaWQzIiBzdHlsZT0ibWFyZ2luLWJvdHRvbToxNnB4Ij4NCiAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7imIDvuI8gVG9kYXk8L3NwYW4-PGI-JHtlc2Moc2hvcnQodG9kYXkpKX08L2I-PC9kaXY-DQogICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-8J-ThSBUaGlzIHdlZWs8L3NwYW4-PGI-JHtlc2Moc2hvcnQod2VlaykpfTwvYj48L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7wn5OIIERhaWx5IGF2Zzwvc3Bhbj48Yj4ke2VzYyhzaG9ydChzcGVudCAvIGVsYXBzZWQpKX08L2I-PC9kaXY-PC9kaXY-YDsNCiAgaHRtbCArPSAnPGRpdiBjbGFzcz0iY29scyI-PGRpdj4nOw0KICBpZiAoYWxlcnRzLmxlbmd0aCkgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPjxzcGFuPuKaoO-4jyBCdWRnZXQgYWxlcnRzPC9zcGFuPjwvaDM-JHthbGVydHMubWFwKHggPT4NCiAgICBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJnbygnYnVkZ2V0cycpIj4ke2ljb0hUTUwoeC5iLmNhdGVnb3J5ID8gY2F0KHguYi5jYXRlZ29yeSkgOiB7IGljb246ICfwn46vJywgY29sb3I6ICcjMTBCOTgxJyB9LCAzNCl9PGRpdiBjbGFzcz0ibWFpbiI-PGRpdiBjbGFzcz0idCI-JHtlc2MoeC5iLmNhdGVnb3J5IHx8ICdPdmVyYWxsJyl9IMK3ICR7ZXNjKHBlcmlvZExhYmVsKHguYikpfTwvZGl2PjwvZGl2Pg0KICAgICA8YiBzdHlsZT0iY29sb3I6JHtsZXZlbENvbG9yKHgucy5sZXZlbCl9Ij4ke01hdGgucm91bmQoeC5zLnJhdGlvICogMTAwKX0lPC9iPjwvZGl2PmApLmpvaW4oJycpfTwvZGl2PmA7DQogIGlmIChieUNhdC5sZW5ndGgpIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5XaGVyZSBpdCB3ZW50IDxzbWFsbD4ke2J5Q2F0Lmxlbmd0aH0gY2F0ZWdvcmllczwvc21hbGw-PC9oMz4NCiAgICAke2RvbnV0KGJ5Q2F0Lm1hcCgoW2ssIHZdKSA9PiAoeyB2YWx1ZTogdiwgY29sb3I6IGNhdChrKS5jb2xvciB9KSksIHNwZW50LCAnU3BlbnQnKX0NCiAgICAke2J5Q2F0Lm1hcCgoW2ssIHZdKSA9PiBjYXRCYXIoaywgdiwgc3BlbnQsIGV4cC5maWx0ZXIodCA9PiB0LmNhdGVnb3J5ID09PSBrKS5sZW5ndGgpKS5qb2luKCcnKX08L2Rpdj5gOw0KICBodG1sICs9ICc8L2Rpdj48ZGl2Pic7DQogIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5SZWNlbnQgPHNtYWxsPiR7bW9udGgubGVuZ3RoID8gJycgOiAnJ308L3NtYWxsPjwvaDM-JHttb250aC5sZW5ndGgNCiAgICA_IG1vbnRoLnNvcnQoKGEsIGIpID0-IGIuZCAtIGEuZCkuc2xpY2UoMCwgOCkubWFwKHR4Um93KS5qb2luKCcnKQ0KICAgIDogYDxkaXYgY2xhc3M9ImVtcHR5Ij48ZGl2IGNsYXNzPSJlIj7wn6e-PC9kaXY-Tm8gdHJhbnNhY3Rpb25zIHRoaXMgbW9udGggeWV0Ljxicj48c3BhbiBjbGFzcz0ic21hbGwiPkJhbmsgU01TIGZyb20geW91ciBpUGhvbmUgU2hvcnRjdXQgYXBwZWFyIGhlcmUgYXV0b21hdGljYWxseS48L3NwYW4-PC9kaXY-YH08L2Rpdj5gOw0KICBodG1sICs9ICc8L2Rpdj48L2Rpdj4nOw0KICByZXR1cm4gaHRtbDsNCn0NCmZ1bmN0aW9uIGdyb3VwU3VtKGxpc3QsIGZuKSB7DQogIGNvbnN0IG0gPSB7fTsgbGlzdC5mb3JFYWNoKHQgPT4geyBjb25zdCBrID0gZm4odCk7IG1ba10gPSAobVtrXSB8fCAwKSArIHQuYW1vdW50OyB9KTsNCiAgcmV0dXJuIE9iamVjdC5lbnRyaWVzKG0pLnNvcnQoKGEsIGIpID0-IGJbMV0gLSBhWzFdKTsNCn0NCmZ1bmN0aW9uIGNhdEJhcihuYW1lLCB2LCB0b3RhbCwgY291bnQpIHsNCiAgY29uc3QgYyA9IGNhdChuYW1lKSwgcGN0ID0gdG90YWwgPyB2IC8gdG90YWwgOiAwOw0KICByZXR1cm4gYDxkaXYgY2xhc3M9InJvdyIgb25jbGljaz0iUy50eC5jYXQ9JyR7ZXNjKG5hbWUpfSc7Z28oJ3RyYW5zYWN0aW9ucycpIj4ke2ljb0hUTUwoYywgMzYpfTxkaXYgY2xhc3M9Im1haW4iPg0KICAgIDxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbiI-PHNwYW4gY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9PC9zcGFuPjxzcGFuIGNsYXNzPSJhbXQiPiR7ZXNjKG1vbmV5KHYpKX08L3NwYW4-PC9kaXY-DQogICAgPGRpdiBjbGFzcz0icHJvZ3Jlc3MiPjxpIHN0eWxlPSJ3aWR0aDoke01hdGgubWF4KDMsIHBjdCAqIDEwMCl9JTtiYWNrZ3JvdW5kOiR7Yy5jb2xvcn0iPjwvaT48L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJzIiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj48c3Bhbj4ke2NvdW50fSB0cmFuc2FjdGlvbiR7Y291bnQgPT09IDEgPyAnJyA6ICdzJ308L3NwYW4-PHNwYW4-JHtNYXRoLnJvdW5kKHBjdCAqIDEwMCl9JTwvc3Bhbj48L2Rpdj48L2Rpdj48L2Rpdj5gOw0KfQ0KDQovLyAtLS0tLS0tLS0tIFRyYW5zYWN0aW9ucyAtLS0tLS0tLS0tDQpmdW5jdGlvbiB2aWV3VHJhbnNhY3Rpb25zKCkgew0KICBjb25zdCBmID0gUy50eCwgYWxsID0gdHhzKCk7DQogIGNvbnN0IGNhdHMgPSBbLi4ubmV3IFNldChhbGwubWFwKHQgPT4gdC5jYXRlZ29yeSkpXSwgYmFua3MgPSBbLi4ubmV3IFNldChhbGwubWFwKHQgPT4gdC5iYW5rKS5maWx0ZXIoQm9vbGVhbikpXS5zb3J0KCk7DQogIGNvbnN0IGxpc3QgPSBhbGwuZmlsdGVyKHQgPT4gKCFmLmNhdCB8fCB0LmNhdGVnb3J5ID09PSBmLmNhdCkgJiYgKCFmLmJhbmsgfHwgdC5iYW5rID09PSBmLmJhbmspDQogICAgJiYgKCFmLmZyb20gfHwgdC5kID49IG5ldyBEYXRlKGYuZnJvbSkpICYmICghZi50byB8fCB0LmQgPCBuZXcgRGF0ZShuZXcgRGF0ZShmLnRvKS5nZXRUaW1lKCkgKyA4NjRlNSkpDQogICAgJiYgKCFmLnEgfHwgW3QubWVyY2hhbnQsIHQubm90ZSwgdC5yYXcsIHQuYmFuaywgdC5jYXRlZ29yeV0uam9pbignICcpLnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMoZi5xLnRvTG93ZXJDYXNlKCkpKSkNCiAgICAuc29ydCgoYSwgYikgPT4gYi5kIC0gYS5kKTsNCiAgY29uc3QgZ3JvdXBzID0ge307IGxpc3QuZm9yRWFjaCh0ID0-IHsgY29uc3QgayA9IHQuZC50b0RhdGVTdHJpbmcoKTsgKGdyb3Vwc1trXSA9IGdyb3Vwc1trXSB8fCBbXSkucHVzaCh0KTsgfSk7DQogIGNvbnN0IHRvZGF5ID0gbmV3IERhdGUoKSwgeWVzdCA9IG5ldyBEYXRlKERhdGUubm93KCkgLSA4NjRlNSk7DQogIGxldCBodG1sID0gYDxkaXYgY2xhc3M9ImNhcmQiIHN0eWxlPSJwYWRkaW5nOjE0cHgiPg0KICAgIDxpbnB1dCBjbGFzcz0iZiIgcGxhY2Vob2xkZXI9IvCflI0gIE1lcmNoYW50LCBiYW5rLCBub3RlIG9yIFNNUyB0ZXh0IiB2YWx1ZT0iJHtlc2MoZi5xKX0iIG9uaW5wdXQ9IlMudHgucT10aGlzLnZhbHVlO2NsZWFyVGltZW91dCh3aW5kb3cuX3EpO3dpbmRvdy5fcT1zZXRUaW1lb3V0KHJlbmRlciwyNTApIj4NCiAgICA8ZGl2IGNsYXNzPSJzY3JvbGx4IiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4Ij4NCiAgICAgIDxidXR0b24gY2xhc3M9ImNoaXAgJHshZi5jYXQgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLnR4LmNhdD0nJztyZW5kZXIoKSI-QWxsPC9idXR0b24-DQogICAgICAke2NhdHMubWFwKGMgPT4gYDxidXR0b24gY2xhc3M9ImNoaXAgJHtmLmNhdCA9PT0gYyA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMudHguY2F0PScke2VzYyhjKX0nO3JlbmRlcigpIj4ke2NhdChjKS5pY29ufSAke2VzYyhjYXQoYykuc2hvcnQpfTwvYnV0dG9uPmApLmpvaW4oJycpfQ0KICAgIDwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImZpbHRlcnMiPg0KICAgICAgPHNlbGVjdCBjbGFzcz0iZiIgb25jaGFuZ2U9IlMudHguYmFuaz10aGlzLnZhbHVlO3JlbmRlcigpIj48b3B0aW9uIHZhbHVlPSIiPkFsbCBiYW5rczwvb3B0aW9uPiR7YmFua3MubWFwKGIgPT4gYDxvcHRpb24gJHtmLmJhbmsgPT09IGIgPyAnc2VsZWN0ZWQnIDogJyd9PiR7ZXNjKGIpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0Pg0KICAgICAgPGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtmLmZyb219IiBvbmNoYW5nZT0iUy50eC5mcm9tPXRoaXMudmFsdWU7cmVuZGVyKCkiIHRpdGxlPSJGcm9tIj4NCiAgICAgIDxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7Zi50b30iIG9uY2hhbmdlPSJTLnR4LnRvPXRoaXMudmFsdWU7cmVuZGVyKCkiIHRpdGxlPSJUbyI-DQogICAgPC9kaXY-DQogICAgJHsoZi5jYXQgfHwgZi5iYW5rIHx8IGYuZnJvbSB8fCBmLnRvIHx8IGYucSkgPyBgPGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tdG9wOjEwcHg7ZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj4NCiAgICAgIDxzcGFuPiR7bGlzdC5sZW5ndGh9IHJlc3VsdHMgwrcgc3BlbnQgJHtlc2MobW9uZXkoc3VtKG1haW5DdXIobGlzdCkuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScpKSkpfTwvc3Bhbj4NCiAgICAgIDxhIGhyZWY9IiMiIG9uY2xpY2s9IlMudHg9e3E6JycsY2F0OicnLGJhbms6JycsZnJvbTonJyx0bzonJ307cmVuZGVyKCk7cmV0dXJuIGZhbHNlIiBzdHlsZT0iY29sb3I6dmFyKC0tZW0pIj5DbGVhcjwvYT48L2Rpdj5gIDogJyd9DQogIDwvZGl2PmA7DQogIGlmICghbGlzdC5sZW5ndGgpIHJldHVybiBodG1sICsgYDxkaXYgY2xhc3M9ImNhcmQgZW1wdHkiPjxkaXYgY2xhc3M9ImUiPvCfp748L2Rpdj5ObyB0cmFuc2FjdGlvbnMke2YucSB8fCBmLmNhdCA_ICcgbWF0Y2gnIDogJyB5ZXQnfS48L2Rpdj5gOw0KICBPYmplY3QuZW50cmllcyhncm91cHMpLmZvckVhY2goKFtrLCBpdGVtc10pID0-IHsNCiAgICBjb25zdCBkID0gbmV3IERhdGUoayksIHNwZW50ID0gc3VtKG1haW5DdXIoaXRlbXMpLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnKSk7DQogICAgY29uc3QgbGFiZWwgPSBzYW1lRGF5KGQsIHRvZGF5KSA_ICdUb2RheScgOiBzYW1lRGF5KGQsIHllc3QpID8gJ1llc3RlcmRheScgOiBmbXREYXRlKGQsIHsgd2Vla2RheTogJ2xvbmcnLCBkYXk6ICdudW1lcmljJywgbW9udGg6ICdzaG9ydCcgfSk7DQogICAgaHRtbCArPSBgPGRpdiBjbGFzcz0iZGF5aGRyIj48c3Bhbj4ke2xhYmVsfTwvc3Bhbj48c3Bhbj4ke3NwZW50ID8gZXNjKG1vbmV5KHNwZW50KSkgOiAnJ308L3NwYW4-PC9kaXY-PGRpdiBjbGFzcz0iY2FyZCIgc3R5bGU9InBhZGRpbmc6NHB4IDE0cHgiPiR7aXRlbXMubWFwKHR4Um93KS5qb2luKCcnKX08L2Rpdj5gOw0KICB9KTsNCiAgcmV0dXJuIGh0bWw7DQp9DQoNCi8vIC0tLS0tLS0tLS0gSW5zaWdodHMgLS0tLS0tLS0tLQ0KZnVuY3Rpb24gaW5zSW50ZXJ2YWwoKSB7DQogIGNvbnN0IEkgPSBTLmlucywgYSA9IEkuYW5jaG9yOw0KICBpZiAoSS5zY29wZSA9PT0gJ3llYXInKSByZXR1cm4geyBzOiBuZXcgRGF0ZShhLmdldEZ1bGxZZWFyKCksIDAsIDEpLCBlOiBuZXcgRGF0ZShhLmdldEZ1bGxZZWFyKCkgKyAxLCAwLCAxKSB9Ow0KICBpZiAoSS5zY29wZSA9PT0gJ2N1c3RvbScpIHsNCiAgICBjb25zdCBzID0gSS5mcm9tID8gbmV3IERhdGUoSS5mcm9tKSA6IG5ldyBEYXRlKERhdGUubm93KCkgLSAyOSAqIDg2NGU1KSwgZSA9IEkudG8gPyBuZXcgRGF0ZShJLnRvKSA6IG5ldyBEYXRlKCk7DQogICAgcy5zZXRIb3VycygwLCAwLCAwLCAwKTsgZS5zZXRIb3VycygwLCAwLCAwLCAwKTsgZS5zZXREYXRlKGUuZ2V0RGF0ZSgpICsgMSk7IHJldHVybiB7IHMsIGUgfTsNCiAgfQ0KICByZXR1cm4geyBzOiBmaXJzdE9mTW9udGgoYSksIGU6IGFkZE1vbnRocyhhLCAxKSB9Ow0KfQ0KZnVuY3Rpb24gdmlld0luc2lnaHRzKCkgew0KICBjb25zdCBJID0gUy5pbnMsIGFsbCA9IG1haW5DdXIodHhzKCkpLmZpbHRlcih0ID0-ICghSS5jYXQgfHwgdC5jYXRlZ29yeSA9PT0gSS5jYXQpICYmICghSS5iYW5rIHx8IHQuYmFuayA9PT0gSS5iYW5rKSk7DQogIGNvbnN0IGl2ID0gaW5zSW50ZXJ2YWwoKSwgbm93ID0gbmV3IERhdGUoKSwgaXNDdXIgPSBub3cgPj0gaXYucyAmJiBub3cgPCBpdi5lOw0KICBjb25zdCBsZW4gPSBpdi5lIC0gaXYuczsNCiAgY29uc3QgcHJldiA9IEkuc2NvcGUgPT09ICdtb250aCcgPyB7IHM6IGFkZE1vbnRocyhpdi5zLCAtMSksIGU6IGl2LnMgfSA6IEkuc2NvcGUgPT09ICd5ZWFyJyA_IHsgczogbmV3IERhdGUoaXYucy5nZXRGdWxsWWVhcigpIC0gMSwgMCwgMSksIGU6IGl2LnMgfSA6IHsgczogbmV3IERhdGUoaXYucyAtIGxlbiksIGU6IGl2LnMgfTsNCiAgY29uc3QgY3VyID0gYWxsLmZpbHRlcih0ID0-IGluUmFuZ2UodCwgaXYucywgaXYuZSkpLCBleHAgPSBjdXIuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnZXhwZW5zZScpOw0KICBjb25zdCBzcGVudCA9IHN1bShleHApLCBpbmNvbWUgPSBzdW0oY3VyLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2luY29tZScpKSwgbmV0ID0gaW5jb21lIC0gc3BlbnQ7DQogIGNvbnN0IGVsYXBzZWRNcyA9IGlzQ3VyID8gbm93IC0gaXYucyA6IGxlbjsNCiAgY29uc3QgcHJldlNwZW50ID0gc3VtKGFsbC5maWx0ZXIodCA9PiB0LnR5cGUgPT09ICdleHBlbnNlJyAmJiBpblJhbmdlKHQsIHByZXYucywgbmV3IERhdGUocHJldi5zLmdldFRpbWUoKSArIE1hdGgubWluKGVsYXBzZWRNcywgcHJldi5lIC0gcHJldi5zKSkpKSk7DQogIGNvbnN0IGNoYW5nZSA9IHByZXZTcGVudCA_IChzcGVudCAtIHByZXZTcGVudCkgLyBwcmV2U3BlbnQgOiBudWxsOw0KICBjb25zdCBkYXlzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKGVsYXBzZWRNcyAvIDg2NGU1KSk7DQogIGNvbnN0IGNhdHMgPSBbLi4ubmV3IFNldCh0eHMoKS5tYXAodCA9PiB0LmNhdGVnb3J5KSldLCBiYW5rcyA9IFsuLi5uZXcgU2V0KHR4cygpLm1hcCh0ID0-IHQuYmFuaykuZmlsdGVyKEJvb2xlYW4pKV0uc29ydCgpOw0KICBjb25zdCB0aXRsZSA9IEkuc2NvcGUgPT09ICdtb250aCcgPyBpdi5zLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IG1vbnRoOiAnbG9uZycsIHllYXI6ICdudW1lcmljJyB9KSA6IEkuc2NvcGUgPT09ICd5ZWFyJyA_IGl2LnMuZ2V0RnVsbFllYXIoKSA6ICcnOw0KDQogIGxldCBodG1sID0gYDxkaXYgY2xhc3M9InNlZyI-JHtbJ21vbnRoJywgJ3llYXInLCAnY3VzdG9tJ10ubWFwKHggPT4gYDxidXR0b24gY2xhc3M9IiR7SS5zY29wZSA9PT0geCA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMuaW5zLnNjb3BlPScke3h9JztyZW5kZXIoKSI-JHt4WzBdLnRvVXBwZXJDYXNlKCkgKyB4LnNsaWNlKDEpfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2PmA7DQogIGh0bWwgKz0gSS5zY29wZSA9PT0gJ2N1c3RvbScNCiAgICA_IGA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbjoxMnB4IDAiPjxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7SS5mcm9tfSIgb25jaGFuZ2U9IlMuaW5zLmZyb209dGhpcy52YWx1ZTtyZW5kZXIoKSI-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtJLnRvfSIgb25jaGFuZ2U9IlMuaW5zLnRvPXRoaXMudmFsdWU7cmVuZGVyKCkiPjwvZGl2PmANCiAgICA6IGA8ZGl2IGNsYXNzPSJzd2l0Y2hlciI-PGJ1dHRvbiBvbmNsaWNrPSJzaGlmdElucygtMSkiPuKAuTwvYnV0dG9uPjxiPiR7dGl0bGV9PC9iPjxidXR0b24gJHtpc0N1ciA_ICdkaXNhYmxlZCcgOiAnJ30gb25jbGljaz0ic2hpZnRJbnMoMSkiPuKAujwvYnV0dG9uPjwvZGl2PmA7DQogIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luLWJvdHRvbToxNnB4Ij4NCiAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0iUy5pbnMuY2F0PXRoaXMudmFsdWU7cmVuZGVyKCkiPjxvcHRpb24gdmFsdWU9IiI-QWxsIGNhdGVnb3JpZXM8L29wdGlvbj4ke2NhdHMubWFwKGMgPT4gYDxvcHRpb24gdmFsdWU9IiR7ZXNjKGMpfSIgJHtJLmNhdCA9PT0gYyA_ICdzZWxlY3RlZCcgOiAnJ30-JHtjYXQoYykuaWNvbn0gJHtlc2MoYyl9PC9vcHRpb24-YCkuam9pbignJyl9PC9zZWxlY3Q-DQogICAgPHNlbGVjdCBjbGFzcz0iZiIgb25jaGFuZ2U9IlMuaW5zLmJhbms9dGhpcy52YWx1ZTtyZW5kZXIoKSI-PG9wdGlvbiB2YWx1ZT0iIj5BbGwgYmFua3M8L29wdGlvbj4ke2JhbmtzLm1hcChiID0-IGA8b3B0aW9uICR7SS5iYW5rID09PSBiID8gJ3NlbGVjdGVkJyA6ICcnfT4ke2VzYyhiKX08L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD48L2Rpdj5gOw0KICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjb2xzIj48ZGl2PjxkaXYgY2xhc3M9ImNhcmQiPjxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpmbGV4LXN0YXJ0Ij4NCiAgICAgIDxkaXY-PGRpdiBjbGFzcz0ibXV0ZWQgc21hbGwiPk5ldDwvZGl2PjxkaXYgc3R5bGU9ImZvbnQtc2l6ZTozMnB4O2ZvbnQtd2VpZ2h0OjgwMCIgY2xhc3M9IiR7bmV0ID49IDAgPyAncG9zJyA6ICduZWcnfSI-JHtuZXQgPj0gMCA_ICcrJyA6ICfiiJInfSR7ZXNjKG1vbmV5KE1hdGguYWJzKG5ldCkpKX08L2Rpdj48L2Rpdj4NCiAgICAgICR7Y2hhbmdlICE9PSBudWxsID8gYDxzcGFuIGNsYXNzPSJwaWxsIiBzdHlsZT0iY29sb3I6JHtjaGFuZ2UgPiAwLjA1ID8gJ3ZhcigtLWRhbmdlciknIDogJ3ZhcigtLWVtKSd9Ij4ke2NoYW5nZSA-PSAwID8gJ-KGlyArJyA6ICfihpgg4oiSJ30ke01hdGgubWluKDk5OSwgTWF0aC5yb3VuZChNYXRoLmFicyhjaGFuZ2UpICogMTAwKSl9JSBzcGVuZDwvc3Bhbj5gIDogJyd9PC9kaXY-DQogICAgPGRpdiBjbGFzcz0iZ3JpZDIiIHN0eWxlPSJtYXJnaW4tdG9wOjE0cHgiPg0KICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-4oaZIEluY29tZTwvc3Bhbj48YiBjbGFzcz0icG9zIj4ke2VzYyhtb25leShpbmNvbWUpKX08L2I-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7ihpcgU3BlbnQ8L3NwYW4-PGI-JHtlc2MobW9uZXkoc3BlbnQpKX08L2I-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJ0aWxlIj48c3Bhbj7wn5OFIFBlciBkYXk8L3NwYW4-PGI-JHtlc2MobW9uZXkoc3BlbnQgLyBkYXlzKSl9PC9iPjwvZGl2Pg0KICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-8J-nviBUcmFuc2FjdGlvbnM8L3NwYW4-PGI-JHtjdXIubGVuZ3RofTwvYj48L2Rpdj48L2Rpdj4NCiAgICAke2NoYW5nZSAhPT0gbnVsbCA_IGA8ZGl2IGNsYXNzPSJ0aW55IG11dGVkIiBzdHlsZT0ibWFyZ2luLXRvcDoxMHB4Ij5TcGVuZGluZyBpcyAke2NoYW5nZSA-PSAwID8gJ3VwJyA6ICdkb3duJ30gJHtNYXRoLm1pbig5OTksIE1hdGgucm91bmQoTWF0aC5hYnMoY2hhbmdlKSAqIDEwMCkpfSUgdnMgdGhlIHNhbWUgcG9pbnQgb2YgdGhlIHByZXZpb3VzICR7SS5zY29wZSA9PT0gJ2N1c3RvbScgPyAncGVyaW9kJyA6IEkuc2NvcGV9LjwvZGl2PmAgOiAnJ308L2Rpdj5gOw0KDQogIC8vIFRyZW5kIGNoYXJ0DQogIGlmIChJLnNjb3BlID09PSAnbW9udGgnKSB7DQogICAgY29uc3QgcnVuID0gKHMsIGUsIHVwVG8pID0-IHsgY29uc3QgYnkgPSB7fTsgYWxsLmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnICYmIGluUmFuZ2UodCwgcywgZSkpLmZvckVhY2godCA9PiBieVt0LmQuZ2V0RGF0ZSgpXSA9IChieVt0LmQuZ2V0RGF0ZSgpXSB8fCAwKSArIHQuYW1vdW50KTsNCiAgICAgIGxldCB0b3QgPSAwOyByZXR1cm4gQXJyYXkuZnJvbSh7IGxlbmd0aDogdXBUbyB9LCAoXywgaSkgPT4gKHRvdCArPSBieVtpICsgMV0gfHwgMCkpOyB9Ow0KICAgIGNvbnN0IGRUaGlzID0gaXNDdXIgPyBub3cuZ2V0RGF0ZSgpIDogbmV3IERhdGUoaXYucy5nZXRGdWxsWWVhcigpLCBpdi5zLmdldE1vbnRoKCkgKyAxLCAwKS5nZXREYXRlKCk7DQogICAgY29uc3QgdGhpc1J1biA9IHJ1bihpdi5zLCBpdi5lLCBkVGhpcyksIGxhc3RSdW4gPSBydW4ocHJldi5zLCBwcmV2LmUsIG5ldyBEYXRlKHByZXYucy5nZXRGdWxsWWVhcigpLCBwcmV2LnMuZ2V0TW9udGgoKSArIDEsIDApLmdldERhdGUoKSk7DQogICAgY29uc3QgYXRTYW1lID0gbGFzdFJ1bltNYXRoLm1pbihkVGhpcywgbGFzdFJ1bi5sZW5ndGgpIC0gMV0gfHwgMCwgdG90ID0gdGhpc1J1blt0aGlzUnVuLmxlbmd0aCAtIDFdIHx8IDA7DQogICAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPlNwZW5kaW5nIHBhY2U8L2gzPjxkaXYgY2xhc3M9InNtYWxsIG11dGVkIiBzdHlsZT0ibWFyZ2luLWJvdHRvbTo4cHgiPiR7ZXNjKG1vbmV5KHRvdCkpfSBieSBkYXkgJHtkVGhpc30ke2F0U2FtZSA_IGAg4oCUICR7dG90IDw9IGF0U2FtZSA_ICdsZXNzJyA6ICdtb3JlJ30gdGhhbiAke2VzYyhtb25leShhdFNhbWUpKX0gYXQgdGhpcyBwb2ludCBsYXN0IG1vbnRoLmAgOiAnLid9PC9kaXY-DQogICAgICAke3BhY2VDaGFydCh0aGlzUnVuLCBsYXN0UnVuKX08ZGl2IGNsYXNzPSJsZWdlbmQiPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLWVtMikiPjwvaT5UaGlzIG1vbnRoPC9zcGFuPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLW11dGVkKSI-PC9pPkxhc3QgbW9udGggKGRhc2hlZCk8L3NwYW4-PC9kaXY-PC9kaXY-YDsNCiAgfSBlbHNlIGlmIChJLnNjb3BlID09PSAneWVhcicpIHsNCiAgICBjb25zdCBpdGVtcyA9IEFycmF5LmZyb20oeyBsZW5ndGg6IDEyIH0sIChfLCBpKSA9PiB7IGNvbnN0IHMgPSBuZXcgRGF0ZShpdi5zLmdldEZ1bGxZZWFyKCksIGksIDEpLCBlID0gbmV3IERhdGUoaXYucy5nZXRGdWxsWWVhcigpLCBpICsgMSwgMSk7DQogICAgICBjb25zdCBsaXN0ID0gYWxsLmZpbHRlcih0ID0-IGluUmFuZ2UodCwgcywgZSkpOyByZXR1cm4geyBsYWJlbDogcy50b0xvY2FsZURhdGVTdHJpbmcoJ2VuLUdCJywgeyBtb250aDogJ3Nob3J0JyB9KSwgdmFsdWU6IHN1bShsaXN0LmZpbHRlcih0ID0-IHQudHlwZSA9PT0gJ2V4cGVuc2UnKSksIGRvdDogc3VtKGxpc3QuZmlsdGVyKHQgPT4gdC50eXBlID09PSAnaW5jb21lJykpIHx8IDAgfTsgfSk7DQogICAgY29uc3QgYWN0aXZlID0gaXRlbXMuZmlsdGVyKGkgPT4gaS52YWx1ZSk7IGNvbnN0IGF2ZyA9IGFjdGl2ZS5sZW5ndGggPyBzdW0oYWN0aXZlLm1hcChpID0-ICh7IGFtb3VudDogaS52YWx1ZSB9KSkpIC8gYWN0aXZlLmxlbmd0aCA6IDA7DQogICAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPk1vbnRoIGJ5IG1vbnRoIDxzbWFsbD5hdmcgJHtlc2Moc2hvcnQoYXZnKSl9PC9zbWFsbD48L2gzPiR7YmFycyhpdGVtcywgeyBhdmcsIGxhYmVsRXZlcnk6IDEgfSl9DQogICAgICA8ZGl2IGNsYXNzPSJsZWdlbmQiPjxzcGFuPjxpIHN0eWxlPSJiYWNrZ3JvdW5kOnZhcigtLWVtMikiPjwvaT5TcGVudDwvc3Bhbj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1ibHVlKSI-PC9pPkluY29tZTwvc3Bhbj48c3Bhbj48aSBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1tdXRlZCkiPjwvaT5BdmVyYWdlPC9zcGFuPjwvZGl2PjwvZGl2PmA7DQogIH0gZWxzZSB7DQogICAgY29uc3QgaXRlbXMgPSBbXTsgZm9yIChsZXQgZCA9IG5ldyBEYXRlKGl2LnMpOyBkIDwgaXYuZSAmJiBpdGVtcy5sZW5ndGggPCA0MDA7IGQuc2V0RGF0ZShkLmdldERhdGUoKSArIDEpKSB7DQogICAgICBjb25zdCBzID0gbmV3IERhdGUoZCksIGUgPSBuZXcgRGF0ZShkLmdldFRpbWUoKSArIDg2NGU1KTsgaXRlbXMucHVzaCh7IGxhYmVsOiBmbXREYXRlKHMsIHsgZGF5OiAnbnVtZXJpYycsIG1vbnRoOiAnc2hvcnQnIH0pLCB2YWx1ZTogc3VtKGV4cC5maWx0ZXIodCA9PiBpblJhbmdlKHQsIHMsIGUpKSkgfSk7IH0NCiAgICBodG1sICs9IGA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-RGFpbHkgc3BlbmRpbmcgPHNtYWxsPiR7aXRlbXMubGVuZ3RofSBkYXlzPC9zbWFsbD48L2gzPiR7YmFycyhpdGVtcywgeyBsYWJlbEV2ZXJ5OiBNYXRoLm1heCgxLCBNYXRoLmNlaWwoaXRlbXMubGVuZ3RoIC8gNikpIH0pfTwvZGl2PmA7DQogIH0NCiAgaHRtbCArPSAnPC9kaXY-PGRpdj4nOw0KDQogIC8vIEJyZWFrZG93bg0KICBjb25zdCBrZXlGbiA9IHsgY2F0ZWdvcnk6IHQgPT4gdC5jYXRlZ29yeSwgbWVyY2hhbnQ6IHQgPT4gaGFzTWVyY2hhbnQodCkgPyB0Lm1lcmNoYW50IDogJ1Vua25vd24nLCBiYW5rOiB0ID0-IHQuYmFuayB8fCAnTm90IHNldCcsIHdlZWtkYXk6IHQgPT4gdC5kLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IHdlZWtkYXk6ICdsb25nJyB9KSB9W0kuYnJlYWtkb3duXTsNCiAgY29uc3QgZ3JvdXBzID0gZ3JvdXBTdW0oZXhwLCBrZXlGbikuc2xpY2UoMCwgSS5icmVha2Rvd24gPT09ICdtZXJjaGFudCcgPyAxMCA6IDUwKTsNCiAgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPkJyZWFrZG93bjwvaDM-PGRpdiBjbGFzcz0ic2VnIiBzdHlsZT0ibWFyZ2luLWJvdHRvbToxMnB4Ij4ke1snY2F0ZWdvcnknLCAnbWVyY2hhbnQnLCAnYmFuaycsICd3ZWVrZGF5J10ubWFwKHggPT4NCiAgICBgPGJ1dHRvbiBjbGFzcz0iJHtJLmJyZWFrZG93biA9PT0geCA_ICdvbicgOiAnJ30iIG9uY2xpY2s9IlMuaW5zLmJyZWFrZG93bj0nJHt4fSc7cmVuZGVyKCkiPiR7eFswXS50b1VwcGVyQ2FzZSgpICsgeC5zbGljZSgxKX08L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4NCiAgICAke0kuYnJlYWtkb3duID09PSAnY2F0ZWdvcnknICYmIGdyb3Vwcy5sZW5ndGggPyBkb251dChncm91cHMubWFwKChbaywgdl0pID0-ICh7IHZhbHVlOiB2LCBjb2xvcjogY2F0KGspLmNvbG9yIH0pKSwgc3BlbnQsICdTcGVudCcpIDogJyd9DQogICAgJHtncm91cHMubGVuZ3RoID8gZ3JvdXBzLm1hcCgoW2ssIHZdKSA9PiB7IGNvbnN0IGMgPSBJLmJyZWFrZG93biA9PT0gJ2NhdGVnb3J5JyA_IGNhdChrKSA6IHsgbmFtZTogaywgaWNvbjogSS5icmVha2Rvd24gPT09ICdiYW5rJyA_ICfwn4-mJyA6IEkuYnJlYWtkb3duID09PSAnd2Vla2RheScgPyAn8J-ThScgOiAn8J-PqicsIGNvbG9yOiAnIzNCODJGNicgfTsNCiAgICAgIGNvbnN0IHBjdCA9IHNwZW50ID8gdiAvIHNwZW50IDogMCwgbiA9IGV4cC5maWx0ZXIodCA9PiBrZXlGbih0KSA9PT0gaykubGVuZ3RoOw0KICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPSJyb3ciICR7SS5icmVha2Rvd24gPT09ICdjYXRlZ29yeScgPyBgb25jbGljaz0iUy50eC5jYXQ9JyR7ZXNjKGspfSc7Z28oJ3RyYW5zYWN0aW9ucycpImAgOiAnJ30-JHtpY29IVE1MKGMsIDM2KX08ZGl2IGNsYXNzPSJtYWluIj4NCiAgICAgICAgPGRpdiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuIj48c3BhbiBjbGFzcz0idCI-JHtlc2Moayl9PC9zcGFuPjxzcGFuIGNsYXNzPSJhbXQiPiR7ZXNjKG1vbmV5KHYpKX08L3NwYW4-PC9kaXY-DQogICAgICAgIDxkaXYgY2xhc3M9InByb2dyZXNzIj48aSBzdHlsZT0id2lkdGg6JHtNYXRoLm1heCgzLCBwY3QgKiAxMDApfSU7YmFja2dyb3VuZDoke2MuY29sb3J9Ij48L2k-PC9kaXY-DQogICAgICAgIDxkaXYgY2xhc3M9InMiIHN0eWxlPSJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW4iPjxzcGFuPiR7bn0gdHJhbnNhY3Rpb24ke24gPT09IDEgPyAnJyA6ICdzJ308L3NwYW4-PHNwYW4-JHtNYXRoLnJvdW5kKHBjdCAqIDEwMCl9JTwvc3Bhbj48L2Rpdj48L2Rpdj48L2Rpdj5gOyB9KS5qb2luKCcnKQ0KICAgICAgOiAnPGRpdiBjbGFzcz0iZW1wdHkiPk5vIHNwZW5kaW5nIGluIHRoaXMgcGVyaW9kLjwvZGl2Pid9PC9kaXY-YDsNCg0KICAvLyBNb250aGx5IHN1bW1hcnkNCiAgY29uc3QgbW9udGhzID0ge307IGFsbC5mb3JFYWNoKHQgPT4geyBjb25zdCBrID0gZmlyc3RPZk1vbnRoKHQuZCkuZ2V0VGltZSgpOyBjb25zdCBtID0gbW9udGhzW2tdID0gbW9udGhzW2tdIHx8IHsgczogMCwgaTogMCwgbjogMCB9OyBtLm4rKzsgdC50eXBlID09PSAnaW5jb21lJyA_IG0uaSArPSB0LmFtb3VudCA6IG0ucyArPSB0LmFtb3VudDsgfSk7DQogIGNvbnN0IG1zID0gT2JqZWN0LmVudHJpZXMobW9udGhzKS5zb3J0KChhLCBiKSA9PiBiWzBdIC0gYVswXSk7DQogIGh0bWwgKz0gYDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5Nb250aGx5IHN1bW1hcnkgPHNtYWxsPk5ldDwvc21hbGw-PC9oMz4ke21zLmxlbmd0aCA_IG1zLm1hcCgoW2ssIG1dKSA9PiB7IGNvbnN0IGQgPSBuZXcgRGF0ZShOdW1iZXIoaykpLCBuID0gbS5pIC0gbS5zOw0KICAgIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJTLmlucy5zY29wZT0nbW9udGgnO1MuaW5zLmFuY2hvcj1uZXcgRGF0ZSgke2t9KTtyZW5kZXIoKSI-PGRpdiBjbGFzcz0iaWNvIiBzdHlsZT0iYmFja2dyb3VuZDp2YXIoLS1lbVNvZnQpO2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtmb250LXNpemU6MTFweDtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0tZW0pIj4ke2QudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1HQicsIHsgbW9udGg6ICdzaG9ydCcgfSkudG9VcHBlckNhc2UoKX08c3BhbiBzdHlsZT0iY29sb3I6dmFyKC0tdGV4dCk7Zm9udC1zaXplOjExcHgiPiR7U3RyaW5nKGQuZ2V0RnVsbFllYXIoKSkuc2xpY2UoMil9PC9zcGFuPjwvZGl2Pg0KICAgICAgPGRpdiBjbGFzcz0ibWFpbiI-PGRpdiBjbGFzcz0idCI-JHtkLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tR0InLCB7IG1vbnRoOiAnbG9uZycsIHllYXI6ICdudW1lcmljJyB9KX08L2Rpdj48ZGl2IGNsYXNzPSJzIj5TcGVudCAke2VzYyhtb25leShtLnMpKX0gwrcgSW4gJHtlc2MobW9uZXkobS5pKSl9PC9kaXY-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJhbXQgJHtuID49IDAgPyAncG9zJyA6ICduZWcnfSI-JHtuID49IDAgPyAnKycgOiAn4oiSJ30ke2VzYyhtb25leShNYXRoLmFicyhuKSkpfTwvZGl2PjwvZGl2PmA7IH0pLmpvaW4oJycpIDogJzxkaXYgY2xhc3M9ImVtcHR5Ij5Nb250aHMgYXBwZWFyIGFzIHRyYW5zYWN0aW9ucyBhcmUgcmVjb3JkZWQuPC9kaXY-J308L2Rpdj5gOw0KICByZXR1cm4gaHRtbCArICc8L2Rpdj48L2Rpdj4nOw0KfQ0KZnVuY3Rpb24gc2hpZnRJbnMobikgeyBjb25zdCBhID0gUy5pbnMuYW5jaG9yOyBTLmlucy5hbmNob3IgPSBTLmlucy5zY29wZSA9PT0gJ3llYXInID8gbmV3IERhdGUoYS5nZXRGdWxsWWVhcigpICsgbiwgMCwgMSkgOiBhZGRNb250aHMoYSwgbik7IHJlbmRlcigpOyB9DQoNCi8vIC0tLS0tLS0tLS0gQnVkZ2V0cyAtLS0tLS0tLS0tDQpmdW5jdGlvbiB2aWV3QnVkZ2V0cygpIHsNCiAgY29uc3QgQiA9IFMuYnVkLCBidWRnZXRzID0gUy5kYXRhLmJ1ZGdldHMgfHwgW107DQogIGlmICghYnVkZ2V0cy5sZW5ndGgpIHJldHVybiBgPGRpdiBjbGFzcz0iY2FyZCBlbXB0eSI-PGRpdiBjbGFzcz0iZSI-8J-OrzwvZGl2PjxiPlNldCB5b3VyIGZpcnN0IGJ1ZGdldDwvYj48cCBjbGFzcz0ic21hbGwiPk92ZXJhbGwgb3IgcGVyIGNhdGVnb3J5IOKAlCBkYWlseSwgd2Vla2x5LCBtb250aGx5LCB5ZWFybHkgb3IgYSBjdXN0b20gZGF0ZSByYW5nZS4gWW91J3JlIGFsZXJ0ZWQgYXQgeW91ciB3YXJuaW5nIGxldmVsIGFuZCB3aGVuIGl0J3MgdXNlZCB1cC48L3A-DQogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9ImVkaXRCdWRnZXQoKSI-QWRkIGJ1ZGdldDwvYnV0dG9uPjwvZGl2PmA7DQogIGNvbnN0IHdoaWNoID0gQi53aW5kb3c7DQogIGNvbnN0IGxpc3QgPSBidWRnZXRzLm1hcChiID0-ICh7IGIsIHM6IGJ1ZGdldFN0YXR1cyhiLCB3aGljaCksIHA6IGJ1ZGdldFN0YXR1cyhiLCAncHJldmlvdXMnKSB9KSkNCiAgICAuZmlsdGVyKHggPT4gKCFCLnBlcmlvZCB8fCB4LmIucGVyaW9kID09PSBCLnBlcmlvZCkgJiYgKCFCLnN0YXR1cyB8fCB4LnMubGV2ZWwgPT09IEIuc3RhdHVzKSkuc29ydCgoYSwgYikgPT4gYi5zLnJhdGlvIC0gYS5zLnJhdGlvKTsNCiAgY29uc3QgYmFzaXMgPSBsaXN0LnNvbWUoeCA9PiAheC5iLmNhdGVnb3J5KSA_IGxpc3QuZmlsdGVyKHggPT4gIXguYi5jYXRlZ29yeSkgOiBsaXN0Ow0KICBjb25zdCBidWRnZXRlZCA9IGJhc2lzLnJlZHVjZSgoYSwgeCkgPT4gYSArIE51bWJlcih4LmIubGltaXQpLCAwKSwgc3BlbnQgPSBiYXNpcy5yZWR1Y2UoKGEsIHgpID0-IGEgKyB4LnMuc3BlbnQsIDApOw0KICBjb25zdCByYXRpbyA9IGJ1ZGdldGVkID8gc3BlbnQgLyBidWRnZXRlZCA6IDAsIGNvbG9yID0gcmF0aW8gPj0gMSA_ICd2YXIoLS1kYW5nZXIpJyA6IHJhdGlvID49IDAuOCA_ICd2YXIoLS13YXJuKScgOiAndmFyKC0tZW0yKSc7DQogIGNvbnN0IHBlcmlvZHMgPSBbLi4ubmV3IFNldChidWRnZXRzLm1hcChiID0-IGIucGVyaW9kKSldOw0KICBsZXQgaHRtbCA9IGA8ZGl2IGNsYXNzPSJzZWciPiR7W1snY3VycmVudCcsICdUaGlzIHBlcmlvZCddLCBbJ3ByZXZpb3VzJywgJ1ByZXZpb3VzIHBlcmlvZCddXS5tYXAoKFtrLCBsXSkgPT4gYDxidXR0b24gY2xhc3M9IiR7d2hpY2ggPT09IGsgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJTLmJ1ZC53aW5kb3c9JyR7a30nO3JlbmRlcigpIj4ke2x9PC9idXR0b24-YCkuam9pbignJyl9PC9kaXY-DQogICAgPGRpdiBjbGFzcz0ic2Nyb2xseCIgc3R5bGU9Im1hcmdpbjoxMnB4IDAgMTZweCI-DQogICAgICA8YnV0dG9uIGNsYXNzPSJjaGlwICR7IUIucGVyaW9kID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5idWQucGVyaW9kPScnO3JlbmRlcigpIj5BbGw8L2J1dHRvbj4NCiAgICAgICR7cGVyaW9kcy5tYXAocCA9PiBgPGJ1dHRvbiBjbGFzcz0iY2hpcCAke0IucGVyaW9kID09PSBwID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5idWQucGVyaW9kPScke3B9JztyZW5kZXIoKSI-JHtwZXJpb2RMYWJlbCh7IHBlcmlvZDogcCB9KX08L2J1dHRvbj5gKS5qb2luKCcnKX0NCiAgICAgIDxzcGFuIHN0eWxlPSJ3aWR0aDoxcHg7YmFja2dyb3VuZDp2YXIoLS1zdHJva2UpIj48L3NwYW4-DQogICAgICAke1tbJ292ZXInLCAn4pqg77iPIE92ZXInXSwgWyd3YXJuJywgJ-KXjyBOZWFyIGxpbWl0J10sIFsnb2snLCAn4pyTIE9uIHRyYWNrJ11dLm1hcCgoW2ssIGxdKSA9PiBgPGJ1dHRvbiBjbGFzcz0iY2hpcCAke0Iuc3RhdHVzID09PSBrID8gJ29uJyA6ICcnfSIgb25jbGljaz0iUy5idWQuc3RhdHVzPVMuYnVkLnN0YXR1cz09PScke2t9Jz8nJzonJHtrfSc7cmVuZGVyKCkiPiR7bH08L2J1dHRvbj5gKS5qb2luKCcnKX0NCiAgICA8L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJjb2xzIj48ZGl2PjxkaXYgY2xhc3M9ImNhcmQiPjxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6MTZweDthbGlnbi1pdGVtczpjZW50ZXIiPiR7cmluZyhyYXRpbywgY29sb3IpfQ0KICAgICAgPGRpdj48ZGl2IGNsYXNzPSJtdXRlZCBzbWFsbCI-JHt3aGljaCA9PT0gJ2N1cnJlbnQnID8gJ0J1ZGdldCB2cyBhY3R1YWwnIDogJ1ByZXZpb3VzIHBlcmlvZCd9PC9kaXY-PGRpdiBzdHlsZT0iZm9udC1zaXplOjI0cHg7Zm9udC13ZWlnaHQ6ODAwIj4ke2VzYyhtb25leShzcGVudCkpfTwvZGl2Pg0KICAgICAgPGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiPm9mICR7ZXNjKG1vbmV5KGJ1ZGdldGVkKSl9IGJ1ZGdldGVkPC9kaXY-PC9kaXY-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJncmlkMiIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI-DQogICAgICAgIDxkaXYgY2xhc3M9InRpbGUiPjxzcGFuPiR7YnVkZ2V0ZWQgLSBzcGVudCA-PSAwID8gJ1JlbWFpbmluZycgOiAnT3ZlciBieSd9PC9zcGFuPjxiIGNsYXNzPSIke2J1ZGdldGVkIC0gc3BlbnQgPj0gMCA_ICdwb3MnIDogJ25lZyd9Ij4ke2VzYyhtb25leShNYXRoLmFicyhidWRnZXRlZCAtIHNwZW50KSkpfTwvYj48L2Rpdj4NCiAgICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-QnVkZ2V0czwvc3Bhbj48Yj4ke2xpc3QubGVuZ3RofTwvYj48L2Rpdj4NCiAgICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-TmVhciBsaW1pdDwvc3Bhbj48YiBjbGFzcz0iJHtsaXN0LnNvbWUoeCA9PiB4LnMubGV2ZWwgPT09ICd3YXJuJykgPyAnd2FybicgOiAnJ30iPiR7bGlzdC5maWx0ZXIoeCA9PiB4LnMubGV2ZWwgPT09ICd3YXJuJykubGVuZ3RofTwvYj48L2Rpdj4NCiAgICAgICAgPGRpdiBjbGFzcz0idGlsZSI-PHNwYW4-T3Zlcjwvc3Bhbj48YiBjbGFzcz0iJHtsaXN0LnNvbWUoeCA9PiB4LnMubGV2ZWwgPT09ICdvdmVyJykgPyAnbmVnJyA6ICcnfSI-JHtsaXN0LmZpbHRlcih4ID0-IHgucy5sZXZlbCA9PT0gJ292ZXInKS5sZW5ndGh9PC9iPjwvZGl2PjwvZGl2PjwvZGl2PmA7DQogIGNvbnN0IGNoYXJ0SXRlbXMgPSAobGlzdC5maWx0ZXIoeCA9PiB4LmIuY2F0ZWdvcnkpLmxlbmd0aCA_IGxpc3QuZmlsdGVyKHggPT4geC5iLmNhdGVnb3J5KSA6IGxpc3QpLnNsaWNlKDAsIDgpDQogICAgLm1hcCh4ID0-ICh7IGxhYmVsOiB4LmIuY2F0ZWdvcnkgPyBjYXQoeC5iLmNhdGVnb3J5KS5zaG9ydCA6ICdPdmVyYWxsJywgdmFsdWU6IE51bWJlcih4LmIubGltaXQpLCB2YWx1ZTI6IHgucy5zcGVudCwgY29sb3I6IGxldmVsQ29sb3IoeC5zLmxldmVsKSB9KSk7DQogIGlmIChjaGFydEl0ZW1zLmxlbmd0aCkgaHRtbCArPSBgPGRpdiBjbGFzcz0iY2FyZCI-PGgzPkJ1ZGdldCB2cyBhY3R1YWwgPHNtYWxsPiR7d2hpY2ggPT09ICdjdXJyZW50JyA_ICdUaGlzIHBlcmlvZCcgOiAnUHJldmlvdXMnfTwvc21hbGw-PC9oMz4ke2JhcnMoY2hhcnRJdGVtcywgeyBwYWlyOiB0cnVlIH0pfQ0KICAgIDxkaXYgY2xhc3M9ImxlZ2VuZCI-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tbXV0ZWQpO29wYWNpdHk6LjQiPjwvaT5CdWRnZXQ8L3NwYW4-PHNwYW4-PGkgc3R5bGU9ImJhY2tncm91bmQ6dmFyKC0tZW0yKSI-PC9pPkFjdHVhbDwvc3Bhbj48L2Rpdj48L2Rpdj5gOw0KICBodG1sICs9IGA8L2Rpdj48ZGl2PjxkaXYgY2xhc3M9ImNhcmQiPjxoMz5CdWRnZXRzIDxidXR0b24gY2xhc3M9ImJ0biBwIiBzdHlsZT0icGFkZGluZzo3cHggMTJweCIgb25jbGljaz0iZWRpdEJ1ZGdldCgpIj4rIEFkZDwvYnV0dG9uPjwvaDM-JHtsaXN0Lmxlbmd0aCA_IGxpc3QubWFwKHggPT4gew0KICAgIGNvbnN0IGMgPSB4LmIuY2F0ZWdvcnkgPyBjYXQoeC5iLmNhdGVnb3J5KSA6IHsgbmFtZTogJ092ZXJhbGwnLCBpY29uOiAn8J-OrycsIGNvbG9yOiAnIzEwQjk4MScgfTsgY29uc3QgZCA9IHgucC5zcGVudCA_ICh4LnMuc3BlbnQgLSB4LnAuc3BlbnQpIC8geC5wLnNwZW50IDogbnVsbDsNCiAgICBjb25zdCB0aW1lTGVmdCA9ICgoKSA9PiB7IGNvbnN0IG1zID0geC5zLml2LmUgLSBEYXRlLm5vdygpOyBpZiAobXMgPD0gMCkgcmV0dXJuICdFbmRlZCc7IGlmICh4LnMuaXYucyA-IERhdGUubm93KCkpIHJldHVybiAnTm90IHN0YXJ0ZWQnOyBjb25zdCBkZCA9IE1hdGguY2VpbChtcyAvIDg2NGU1KTsgcmV0dXJuIGRkIDw9IDEgPyAnUmVzZXRzIHRvbW9ycm93JyA6IGRkICsgJyBkYXlzIGxlZnQnOyB9KSgpOw0KICAgIHJldHVybiBgPGRpdiBjbGFzcz0icm93IiBvbmNsaWNrPSJlZGl0QnVkZ2V0KCcke3guYi5pZH0nKSI-JHtpY29IVE1MKGMsIDQwKX08ZGl2IGNsYXNzPSJtYWluIj4NCiAgICAgIDxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjtnYXA6OHB4Ij48c3BhbiBjbGFzcz0idCI-JHtlc2MoeC5iLmNhdGVnb3J5ID8gYy5zaG9ydCA6ICdPdmVyYWxsJyl9IDxzcGFuIGNsYXNzPSJwaWxsIHRpbnkiPiR7ZXNjKHBlcmlvZExhYmVsKHguYikpfTwvc3Bhbj48L3NwYW4-DQogICAgICAgIDxzcGFuIGNsYXNzPSJhbXQiPiR7ZXNjKHNob3J0KHgucy5zcGVudCkpfSAvICR7TnVtYmVyKHguYi5saW1pdCkudG9Mb2NhbGVTdHJpbmcoKX08L3NwYW4-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJwcm9ncmVzcyI-PGkgc3R5bGU9IndpZHRoOiR7TWF0aC5tYXgoMywgTWF0aC5taW4oMTAwLCB4LnMucmF0aW8gKiAxMDApKX0lO2JhY2tncm91bmQ6JHtsZXZlbENvbG9yKHgucy5sZXZlbCl9Ij48L2k-PC9kaXY-DQogICAgICA8ZGl2IGNsYXNzPSJzIiBzdHlsZT0iZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2dhcDo4cHgiPjxzcGFuIHN0eWxlPSJjb2xvcjoke3gucy5sZXZlbCA9PT0gJ29rJyA_ICdpbmhlcml0JyA6IGxldmVsQ29sb3IoeC5zLmxldmVsKX0iPiR7eC5zLmxlZnQgPj0gMCA_IGVzYyhzaG9ydCh4LnMubGVmdCkpICsgJyBsZWZ0JyA6ICdPdmVyIGJ5ICcgKyBlc2Moc2hvcnQoLXgucy5sZWZ0KSl9PC9zcGFuPg0KICAgICAgICA8c3Bhbj4ke3doaWNoID09PSAnY3VycmVudCcgJiYgZCAhPT0gbnVsbCA_IGA8c3BhbiBzdHlsZT0iY29sb3I6JHtkID4gMC4wNSA_ICd2YXIoLS1kYW5nZXIpJyA6ICd2YXIoLS1lbSknfSI-JHtkID49IDAgPyAn4payJyA6ICfilrwnfSAke01hdGgubWluKDk5OSwgTWF0aC5yb3VuZChNYXRoLmFicyhkKSAqIDEwMCkpfSUgdnMgbGFzdDwvc3Bhbj4gwrcgYCA6ICcnfSR7dGltZUxlZnR9PC9zcGFuPjwvZGl2PjwvZGl2PjwvZGl2PmA7IH0pLmpvaW4oJycpDQogICAgOiAnPGRpdiBjbGFzcz0iZW1wdHkiPk5vIGJ1ZGdldHMgbWF0Y2ggdGhlIGZpbHRlcnMuPC9kaXY-J308L2Rpdj48L2Rpdj48L2Rpdj5gOw0KICByZXR1cm4gaHRtbDsNCn0NCg0KLy8gLS0tLS0tLS0tLSBTZXR0aW5ncyAtLS0tLS0tLS0tDQpmdW5jdGlvbiB2aWV3U2V0dGluZ3MoKSB7DQogIGNvbnN0IHVybCA9IFMuZGF0YS51cmwgfHwgJyhkZXBsb3kgdGhlIHdlYiBhcHAgdG8gZ2V0IGl0cyBVUkwpJzsNCiAgY29uc3QgY3VycyA9IFsnQkhEJywgJ0tXRCcsICdTQVInLCAnQUVEJywgJ1FBUicsICdPTVInLCAnVVNEJywgJ0VVUicsICdHQlAnLCAnSU5SJywgJ1BLUiddOw0KICByZXR1cm4gYDxkaXYgY2xhc3M9ImNvbHMiPjxkaXY-DQogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5QcmVmZXJlbmNlczwvaDM-PGxhYmVsIGNsYXNzPSJsIj5NYWluIGN1cnJlbmN5PC9sYWJlbD4NCiAgICA8c2VsZWN0IGNsYXNzPSJmIiBvbmNoYW5nZT0ic2V0Q3VycmVuY3kodGhpcy52YWx1ZSkiPiR7Y3Vycy5tYXAoYyA9PiBgPG9wdGlvbiAke1MuZGF0YS5jdXJyZW5jeSA9PT0gYyA_ICdzZWxlY3RlZCcgOiAnJ30-JHtjfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0PjwvZGl2Pg0KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-UElOIGxvY2sgPHNtYWxsPiR7UElOX09OID8gJ09uJyA6ICdPZmYnfTwvc21hbGw-PC9oMz4NCiAgICA8ZGl2IGNsYXNzPSJzbWFsbCBtdXRlZCIgc3R5bGU9Im1hcmdpbi1ib3R0b206MTBweCI-JHtQSU5fT04gPyAnVGhlIHdlYiBhcHAgYXNrcyBmb3IgeW91ciBQSU4gd2hlbiBvcGVuZWQgYW5kIGFmdGVyIDUgbWludXRlcyBhd2F5LicgOiAnQXNrIGZvciBhIFBJTiBiZWZvcmUgc2hvd2luZyB5b3VyIGRhdGEsIG9uIGFueSBkZXZpY2UgeW91IG9wZW4gdGhpcyBsaW5rIG9uLid9PC9kaXY-DQogICAgJHtQSU5fT04gPyAnPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJwaW5Gb3JtKFwnY2hhbmdlXCcpIj5DaGFuZ2UgUElOPC9idXR0b24-IDxidXR0b24gY2xhc3M9ImJ0biIgb25jbGljaz0ibG9ja05vdygpIj7wn5SSIExvY2sgbm93PC9idXR0b24-IDxidXR0b24gY2xhc3M9ImJ0biBkIiBvbmNsaWNrPSJwaW5Gb3JtKFwnb2ZmXCcpIj5UdXJuIG9mZjwvYnV0dG9uPicNCiAgICAgIDogJzxidXR0b24gY2xhc3M9ImJ0biBwIiBvbmNsaWNrPSJwaW5Gb3JtKFwnc2V0XCcpIj7wn5SSIFNldCBhIFBJTjwvYnV0dG9uPid9PC9kaXY-DQogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5DYXRlZ29yaWVzIDxidXR0b24gY2xhc3M9ImJ0biBwIiBzdHlsZT0icGFkZGluZzo3cHggMTJweCIgb25jbGljaz0ibmV3Q2F0ZWdvcnkoKSI-KyBBZGQ8L2J1dHRvbj48L2gzPg0KICAgICR7KFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5sZW5ndGggPyBTLmRhdGEuY2F0ZWdvcmllcy5tYXAoYyA9PiBgPGRpdiBjbGFzcz0icm93IiBzdHlsZT0iY3Vyc29yOmRlZmF1bHQiPiR7aWNvSFRNTCh7IGljb246IGMuaWNvbiwgY29sb3I6IGMuY29sb3IgfSwgMzYpfTxkaXYgY2xhc3M9Im1haW4iPjxkaXYgY2xhc3M9InQiPiR7ZXNjKGMubmFtZSl9PC9kaXY-PC9kaXY-DQogICAgICA8YnV0dG9uIGNsYXNzPSJidG4gZCIgb25jbGljaz0iZGVsQ2F0ZWdvcnkoJyR7ZXNjKGMubmFtZSl9JykiPkRlbGV0ZTwvYnV0dG9uPjwvZGl2PmApLmpvaW4oJycpIDogJzxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5CdWlsdC1pbiBjYXRlZ29yaWVzIGFyZSBhbHdheXMgYXZhaWxhYmxlLiBBZGQgeW91ciBvd24gaGVyZS48L2Rpdj4nfTwvZGl2Pg0KICA8ZGl2IGNsYXNzPSJjYXJkIj48aDM-RGF0YTwvaDM-PGRpdiBjbGFzcz0ic21hbGwgbXV0ZWQiIHN0eWxlPSJtYXJnaW4tYm90dG9tOjEwcHgiPkV2ZXJ5dGhpbmcgbGl2ZXMgaW4geW91ciBHb29nbGUgU2hlZXQgKHRhYnM6IFRyYW5zYWN0aW9ucywgQnVkZ2V0cywgQ2F0ZWdvcmllcykuPC9kaXY-DQogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJleHBvcnRDc3YoKSI-4qyH77iPIEV4cG9ydCBDU1Y8L2J1dHRvbj4gPGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJsb2FkKCkiPuKGuyBSZWZyZXNoPC9idXR0b24-PC9kaXY-DQogIDwvZGl2PjxkaXY-DQogIDxkaXYgY2xhc3M9ImNhcmQiPjxoMz5pUGhvbmUgU2hvcnRjdXQ8L2gzPg0KICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5BY3Rpb246IDxiPkdldCBDb250ZW50cyBvZiBVUkw8L2I-IMK3IE1ldGhvZCA8Yj5QT1NUPC9iPiDCtyBSZXF1ZXN0IEJvZHkgPGI-SlNPTjwvYj48L2Rpdj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPlVSTDwvbGFiZWw-PGRpdiBjbGFzcz0iY29kZSI-JHtlc2ModXJsKX08L2Rpdj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPkpTT04gZmllbGRzIChiYW5rIFNNUyk8L2xhYmVsPg0KICAgIDxkaXYgY2xhc3M9ImNvZGUiPmsgPSAke2VzYyhLRVkpfTxicj50ZXh0ID0gU2hvcnRjdXQgSW5wdXQg4oC6IE1lc3NhZ2U8YnI-c2VuZGVyID0gU2hvcnRjdXQgSW5wdXQg4oC6IFNlbmRlcjxicj5iYW5rID0gKG9wdGlvbmFsIGxhYmVsLCBlLmcuIEtGSCk8YnI-cmVjb3JkQXMgPSBleHBlbnNlIHwgYXV0bzwvZGl2Pg0KICAgIDxsYWJlbCBjbGFzcz0ibCI-SlNPTiBmaWVsZHMgKEFwcGxlIFBheSAvIFdhbGxldCk8L2xhYmVsPg0KICAgIDxkaXYgY2xhc3M9ImNvZGUiPmsgPSAke2VzYyhLRVkpfTxicj5raW5kID0gd2FsbGV0PGJyPmFtb3VudCA9IFNob3J0Y3V0IElucHV0IOKAuiBBbW91bnQ8YnI-bWVyY2hhbnQgPSBTaG9ydGN1dCBJbnB1dCDigLogTWVyY2hhbnQ8YnI-Y2FyZCA9IFNob3J0Y3V0IElucHV0IOKAuiBOYW1lPC9kaXY-DQogICAgPGRpdiBjbGFzcz0idGlueSBtdXRlZCIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCI-S2VlcCB0aGlzIGtleSBwcml2YXRlIOKAlCBhbnlvbmUgd2l0aCBpdCBjYW4gYWRkIGVudHJpZXMuPC9kaXY-PC9kaXY-DQogIDwvZGl2PjwvZGl2PmA7DQp9DQphc3luYyBmdW5jdGlvbiBzZXRDdXJyZW5jeShjKSB7IGF3YWl0IGNhbGwoJ2FwaV9zZXRDdXJyZW5jeScsIGMpOyBTLmRhdGEuY3VycmVuY3kgPSBjOyB0b2FzdCgnTWFpbiBjdXJyZW5jeTogJyArIGMpOyByZW5kZXIoKTsgfQ0KZnVuY3Rpb24gZXhwb3J0Q3N2KCkgew0KICBjb25zdCBjb2xzID0gWydkYXRlJywgJ3R5cGUnLCAnY2F0ZWdvcnknLCAnbWVyY2hhbnQnLCAnYW1vdW50JywgJ2N1cnJlbmN5JywgJ2JhbmsnLCAnYWNjb3VudCcsICdzb3VyY2UnLCAnbm90ZScsICdyYXcnXTsNCiAgY29uc3QgY3N2ID0gW2NvbHMuam9pbignLCcpXS5jb25jYXQoUy5kYXRhLnRyYW5zYWN0aW9ucy5tYXAodCA9PiBjb2xzLm1hcChjID0-IGAiJHtTdHJpbmcodFtjXSA_PyAnJykucmVwbGFjZSgvIi9nLCAnIiInKX0iYCkuam9pbignLCcpKSkuam9pbignXG4nKTsNCiAgY29uc3QgYSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2EnKTsgYS5ocmVmID0gVVJMLmNyZWF0ZU9iamVjdFVSTChuZXcgQmxvYihbY3N2XSwgeyB0eXBlOiAndGV4dC9jc3YnIH0pKTsgYS5kb3dubG9hZCA9ICdwb2NrZXQtcHVsc2UuY3N2JzsgYS5jbGljaygpOw0KfQ0KDQovLyAtLS0tLS0tLS0tIE1vZGFscyAtLS0tLS0tLS0tDQpmdW5jdGlvbiBvcGVuTW9kYWwoaHRtbCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hlZXQnKS5pbm5lckhUTUwgPSBodG1sOyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5jbGFzc0xpc3QuYWRkKCdvbicpOyB9DQpmdW5jdGlvbiBjbG9zZU1vZGFsKCkgeyBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5jbGFzc0xpc3QucmVtb3ZlKCdvbicpOyB9DQpkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGUgPT4geyBpZiAoZS50YXJnZXQuaWQgPT09ICdtb2RhbCcpIGNsb3NlTW9kYWwoKTsgfSk7DQpkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWRkQnRuJykub25jbGljayA9ICgpID0-IHsNCiAgaWYgKFMudGFiID09PSAnYnVkZ2V0cycpIHJldHVybiBlZGl0QnVkZ2V0KCk7DQogIG9wZW5Nb2RhbChgPGgyPkFkZCA8YnV0dG9uIGNsYXNzPSJjbG9zZSIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj7inJU8L2J1dHRvbj48L2gyPg0KICAgIDxkaXYgY2xhc3M9ImdyaWQyIiBzdHlsZT0ibWFyZ2luLXRvcDoxMnB4Ij48YnV0dG9uIGNsYXNzPSJidG4iIHN0eWxlPSJwYWRkaW5nOjE4cHgiIG9uY2xpY2s9ImVkaXRUeCgpIj7inI3vuI88YnI-QWRkIG1hbnVhbGx5PC9idXR0b24-DQogICAgPGJ1dHRvbiBjbGFzcz0iYnRuIiBzdHlsZT0icGFkZGluZzoxOHB4IiBvbmNsaWNrPSJwYXN0ZVNtcygpIj7wn5OLPGJyPlBhc3RlIGJhbmsgU01TPC9idXR0b24-PC9kaXY-YCk7DQp9Ow0KDQpsZXQgRiA9IG51bGw7DQpmdW5jdGlvbiBlZGl0VHgoaWQpIHsNCiAgY29uc3QgdCA9IGlkID8gUy5kYXRhLnRyYW5zYWN0aW9ucy5maW5kKHggPT4geC5pZCA9PT0gaWQpIDogbnVsbDsNCiAgRiA9IHQgPyBPYmplY3QuYXNzaWduKHt9LCB0LCB7IGRhdGU6IGxvY2FsSW5wdXQobmV3IERhdGUodC5kYXRlKSksIGFtb3VudDogTnVtYmVyKHQuYW1vdW50KS50b0ZpeGVkKGRlYyh0LmN1cnJlbmN5KSkgfSkNCiAgICAgICAgOiB7IHR5cGU6ICdleHBlbnNlJywgYW1vdW50OiAnJywgY3VycmVuY3k6IFMuZGF0YS5jdXJyZW5jeSwgY2F0ZWdvcnk6ICdPdGhlcicsIG1lcmNoYW50OiAnJywgYmFuazogJycsIGFjY291bnQ6ICcnLCBub3RlOiAnJywgZGF0ZTogbG9jYWxJbnB1dChuZXcgRGF0ZSgpKSwgc291cmNlOiAnbWFudWFsJywgcmF3OiAnJywgcGhvdG86ICcnIH07DQogIGlmIChGLm1lcmNoYW50ID09PSAnVW5rbm93bicpIEYubWVyY2hhbnQgPSAnJzsNCiAgRi5yZW1lbWJlciA9IHRydWU7DQogIGRyYXdFZGl0KCk7DQp9DQpmdW5jdGlvbiBsb2NhbElucHV0KGQpIHsgY29uc3QgcCA9IG4gPT4gU3RyaW5nKG4pLnBhZFN0YXJ0KDIsICcwJyk7IHJldHVybiBgJHtkLmdldEZ1bGxZZWFyKCl9LSR7cChkLmdldE1vbnRoKCkgKyAxKX0tJHtwKGQuZ2V0RGF0ZSgpKX1UJHtwKGQuZ2V0SG91cnMoKSl9OiR7cChkLmdldE1pbnV0ZXMoKSl9YDsgfQ0KZnVuY3Rpb24gZHJhd0VkaXQoKSB7DQogIGNvbnN0IGNhdHMgPSBhbGxDYXRzKCkuZmlsdGVyKGMgPT4gRi50eXBlID09PSAnaW5jb21lJyB8fCBjLm5hbWUgIT09ICdJbmNvbWUnKTsNCiAgb3Blbk1vZGFsKGA8aDI-JHtGLmlkID8gJ0VkaXQnIDogRi50eXBlID09PSAnaW5jb21lJyA_ICdOZXcgaW5jb21lJyA6ICdOZXcgZXhwZW5zZSd9IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-DQogICAgJHtGLmlkID8gJycgOiBgPGJ1dHRvbiBjbGFzcz0iYnRuIiBzdHlsZT0id2lkdGg6MTAwJTttYXJnaW4tdG9wOjhweCIgb25jbGljaz0icGFzdGVTbXModHJ1ZSkiPvCfk4sgRmlsbCBmcm9tIGEgYmFuayBTTVM8L2J1dHRvbj5gfQ0KICAgIDxkaXYgY2xhc3M9InNlZyIgc3R5bGU9Im1hcmdpbi10b3A6MTRweCI-JHtbJ2V4cGVuc2UnLCAnaW5jb21lJ10ubWFwKHggPT4gYDxidXR0b24gY2xhc3M9IiR7Ri50eXBlID09PSB4ID8gJ29uJyA6ICcnfSIgb25jbGljaz0iRi50eXBlPScke3h9JztkcmF3RWRpdCgpIj4ke3ggPT09ICdleHBlbnNlJyA_ICdFeHBlbnNlJyA6ICdJbmNvbWUnfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImFtb3VudCI-PHNlbGVjdCBjbGFzcz0iZiIgc3R5bGU9IndpZHRoOmF1dG8iIG9uY2hhbmdlPSJGLmN1cnJlbmN5PXRoaXMudmFsdWUiPiR7WydCSEQnLCAnS1dEJywgJ1NBUicsICdBRUQnLCAnUUFSJywgJ09NUicsICdVU0QnLCAnRVVSJywgJ0dCUCcsICdJTlInXS5tYXAoYyA9PiBgPG9wdGlvbiAke0YuY3VycmVuY3kgPT09IGMgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Y308L29wdGlvbj5gKS5qb2luKCcnKX08L3NlbGVjdD4NCiAgICAgIDxpbnB1dCBpZD0iYW10IiBpbnB1dG1vZGU9ImRlY2ltYWwiIHBsYWNlaG9sZGVyPSIwIiB2YWx1ZT0iJHtGLmFtb3VudH0iIG9uaW5wdXQ9IkYuYW1vdW50PXRoaXMudmFsdWUiIGNsYXNzPSIke0YudHlwZSA9PT0gJ2luY29tZScgPyAncG9zJyA6ICcnfSI-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5DYXRlZ29yeTwvbGFiZWw-PGRpdiBjbGFzcz0iY2F0Z3JpZCI-JHtjYXRzLm1hcChjID0-IGA8YnV0dG9uIGNsYXNzPSJjYXQgJHtGLmNhdGVnb3J5ID09PSBjLm5hbWUgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJGLmNhdGVnb3J5PScke2VzYyhjLm5hbWUpfSc7ZHJhd0VkaXQoKSI-JHtpY29IVE1MKGMpfSR7ZXNjKGMuc2hvcnQpfTwvYnV0dG9uPmApLmpvaW4oJycpfQ0KICAgICAgPGJ1dHRvbiBjbGFzcz0iY2F0IiBvbmNsaWNrPSJuZXdDYXRlZ29yeSh0cnVlKSI-PGRpdiBjbGFzcz0iaWNvIiBzdHlsZT0iYm9yZGVyOjEuNXB4IGRhc2hlZCB2YXIoLS1lbTIpO2NvbG9yOnZhcigtLWVtKSI-77yLPC9kaXY-TmV3PC9idXR0b24-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5NZXJjaGFudCAob3B0aW9uYWwpPC9sYWJlbD48aW5wdXQgY2xhc3M9ImYiIHZhbHVlPSIke2VzYyhGLm1lcmNoYW50KX0iIG9uaW5wdXQ9IkYubWVyY2hhbnQ9dGhpcy52YWx1ZSI-DQogICAgPGRpdiBjbGFzcz0iZ3JpZDIiPjxkaXY-PGxhYmVsIGNsYXNzPSJsIj5CYW5rIC8gYWNjb3VudDwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiB2YWx1ZT0iJHtlc2MoRi5iYW5rKX0iIG9uaW5wdXQ9IkYuYmFuaz10aGlzLnZhbHVlIj48L2Rpdj4NCiAgICAgIDxkaXY-PGxhYmVsIGNsYXNzPSJsIj5DYXJkIGxhc3QgNDwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiBpbnB1dG1vZGU9Im51bWVyaWMiIG1heGxlbmd0aD0iNCIgdmFsdWU9IiR7ZXNjKEYuYWNjb3VudCl9IiBvbmlucHV0PSJGLmFjY291bnQ9dGhpcy52YWx1ZSI-PC9kaXY-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5EYXRlICYgdGltZTwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRldGltZS1sb2NhbCIgdmFsdWU9IiR7Ri5kYXRlfSIgb25jaGFuZ2U9IkYuZGF0ZT10aGlzLnZhbHVlIj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPk5vdGU8L2xhYmVsPjx0ZXh0YXJlYSBjbGFzcz0iZiIgcm93cz0iMiIgb25pbnB1dD0iRi5ub3RlPXRoaXMudmFsdWUiPiR7ZXNjKEYubm90ZSl9PC90ZXh0YXJlYT4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPkF0dGFjaG1lbnQ8L2xhYmVsPiR7Ri5waG90byA_IGA8ZGl2IHN0eWxlPSJkaXNwbGF5OmZsZXg7Z2FwOjEwcHg7YWxpZ24taXRlbXM6Y2VudGVyIj48YSBjbGFzcz0iYnRuIiBocmVmPSIke2VzYyhGLnBob3RvKX0iIHRhcmdldD0iX2JsYW5rIj7wn5OOIFZpZXcgcGhvdG88L2E-PGJ1dHRvbiBjbGFzcz0iYnRuIGQiIG9uY2xpY2s9IkYucGhvdG89Jyc7ZHJhd0VkaXQoKSI-UmVtb3ZlPC9idXR0b24-PC9kaXY-YA0KICAgICAgOiBgPGlucHV0IGNsYXNzPSJmIiB0eXBlPSJmaWxlIiBhY2NlcHQ9ImltYWdlLyoiIG9uY2hhbmdlPSJ1cGxvYWRQaG90byh0aGlzLmZpbGVzWzBdKSI-YH0NCiAgICAke0YubWVyY2hhbnQgJiYgRi50eXBlID09PSAnZXhwZW5zZScgPyBgPGxhYmVsIGNsYXNzPSJzbWFsbCIgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6OHB4O2FsaWduLWl0ZW1zOmNlbnRlcjttYXJnaW4tdG9wOjEycHgiPjxpbnB1dCB0eXBlPSJjaGVja2JveCIgJHtGLnJlbWVtYmVyID8gJ2NoZWNrZWQnIDogJyd9IG9uY2hhbmdlPSJGLnJlbWVtYmVyPXRoaXMuY2hlY2tlZCI-IEFsd2F5cyB1c2UgdGhpcyBjYXRlZ29yeSBmb3Ig4oCcJHtlc2MoRi5tZXJjaGFudCl94oCdPC9sYWJlbD5gIDogJyd9DQogICAgJHtGLnJhdyA_IGA8bGFiZWwgY2xhc3M9ImwiPk9yaWdpbmFsIG1lc3NhZ2U8L2xhYmVsPjxkaXYgY2xhc3M9InJhdyI-JHtlc2MoRi5yYXcpfTwvZGl2PmAgOiAnJ30NCiAgICA8ZGl2IGNsYXNzPSJidG5zIj4ke0YuaWQgPyBgPGJ1dHRvbiBjbGFzcz0iYnRuIGQiIG9uY2xpY2s9ImRlbFR4KCkiPkRlbGV0ZTwvYnV0dG9uPmAgOiAnJ308YnV0dG9uIGNsYXNzPSJidG4gcCIgaWQ9InNhdmVCdG4iIG9uY2xpY2s9InNhdmVUeCgpIj5TYXZlPC9idXR0b24-PC9kaXY-YCk7DQogIGlmICghRi5pZCAmJiAhRi5hbW91bnQpIHNldFRpbWVvdXQoKCkgPT4gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FtdCcpLmZvY3VzKCksIDUwKTsNCn0NCmFzeW5jIGZ1bmN0aW9uIHVwbG9hZFBob3RvKGZpbGUpIHsNCiAgaWYgKCFmaWxlKSByZXR1cm47DQogIHRvYXN0KCdVcGxvYWRpbmfigKYnKTsNCiAgY29uc3QgYjY0ID0gYXdhaXQgbmV3IFByb21pc2UociA9PiB7IGNvbnN0IGZyID0gbmV3IEZpbGVSZWFkZXIoKTsgZnIub25sb2FkID0gKCkgPT4gcihTdHJpbmcoZnIucmVzdWx0KS5zcGxpdCgnLCcpWzFdKTsgZnIucmVhZEFzRGF0YVVSTChmaWxlKTsgfSk7DQogIHRyeSB7IEYucGhvdG8gPSBhd2FpdCBjYWxsKCdhcGlfdXBsb2FkUGhvdG8nLCBiNjQsIGZpbGUudHlwZSwgZmlsZS5uYW1lKTsgdG9hc3QoJ1Bob3RvIGF0dGFjaGVkJyk7IGRyYXdFZGl0KCk7IH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdVcGxvYWQgZmFpbGVkJyk7IH0NCn0NCmFzeW5jIGZ1bmN0aW9uIHNhdmVUeCgpIHsNCiAgY29uc3QgYnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhdmVCdG4nKTsgYnRuLmRpc2FibGVkID0gdHJ1ZTsgYnRuLnRleHRDb250ZW50ID0gJ1NhdmluZ-KApic7DQogIHRyeSB7DQogICAgY29uc3QgZSA9IE9iamVjdC5hc3NpZ24oe30sIEYsIHsgZGF0ZTogbmV3IERhdGUoRi5kYXRlKS50b0lTT1N0cmluZygpLCByZW1lbWJlckNhdGVnb3J5OiBGLnJlbWVtYmVyIH0pOw0KICAgIGF3YWl0IGNhbGwoJ2FwaV9zYXZlJywgZSk7IGNsb3NlTW9kYWwoKTsgdG9hc3QoRi5pZCA_ICdTYXZlZCcgOiAnUmVjb3JkZWQnKTsgYXdhaXQgbG9hZCh0cnVlKTsNCiAgfSBjYXRjaCAoZXJyKSB7IGJ0bi5kaXNhYmxlZCA9IGZhbHNlOyBidG4udGV4dENvbnRlbnQgPSAnU2F2ZSc7IHRvYXN0KGVyci5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZScpOyB9DQp9DQphc3luYyBmdW5jdGlvbiBkZWxUeCgpIHsgaWYgKCFjb25maXJtKCdEZWxldGUgdGhpcyB0cmFuc2FjdGlvbj8nKSkgcmV0dXJuOyBhd2FpdCBjYWxsKCdhcGlfZGVsZXRlJywgRi5pZCk7IGNsb3NlTW9kYWwoKTsgdG9hc3QoJ0RlbGV0ZWQnKTsgbG9hZCh0cnVlKTsgfQ0KDQpmdW5jdGlvbiBwYXN0ZVNtcyhpbnRvRm9ybSkgew0KICBvcGVuTW9kYWwoYDxoMj5QYXN0ZSBiYW5rIFNNUyA8YnV0dG9uIGNsYXNzPSJjbG9zZSIgb25jbGljaz0iY2xvc2VNb2RhbCgpIj7inJU8L2J1dHRvbj48L2gyPg0KICAgIDxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5Db3B5IHRoZSBtZXNzYWdlIChsb25nLXByZXNzIOKWuCBDb3B5KSBhbmQgcGFzdGUgaXQgYmVsb3cuPC9kaXY-DQogICAgPHRleHRhcmVhIGlkPSJzbXNUZXh0IiBjbGFzcz0iZiIgcm93cz0iNSIgc3R5bGU9Im1hcmdpbi10b3A6MTBweCIgcGxhY2Vob2xkZXI9IkJIRCAyLjYwMCBoYXMgYmVlbiBkZWJpdGVkIGZyb20geW91ciBhY2NvdW504oCmIiBvbmlucHV0PSJjbGVhclRpbWVvdXQod2luZG93Ll9wKTt3aW5kb3cuX3A9c2V0VGltZW91dChwcmV2aWV3U21zLDQwMCkiPjwvdGV4dGFyZWE-DQogICAgPGRpdiBpZD0ic21zUHJldmlldyIgc3R5bGU9Im1hcmdpbi10b3A6MTJweCI-PC9kaXY-DQogICAgPGRpdiBjbGFzcz0iYnRucyI-PGJ1dHRvbiBjbGFzcz0iYnRuIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPkNhbmNlbDwvYnV0dG9uPjxidXR0b24gY2xhc3M9ImJ0biBwIiBpZD0ic21zR28iIGRpc2FibGVkIG9uY2xpY2s9IiR7aW50b0Zvcm0gPyAnc21zVG9Gb3JtKCknIDogJ3JlY29yZFNtcygpJ30iPiR7aW50b0Zvcm0gPyAnRmlsbCBmb3JtJyA6ICdSZWNvcmQnfTwvYnV0dG9uPjwvZGl2PmApOw0KICBpZiAobmF2aWdhdG9yLmNsaXBib2FyZCAmJiBuYXZpZ2F0b3IuY2xpcGJvYXJkLnJlYWRUZXh0KSBuYXZpZ2F0b3IuY2xpcGJvYXJkLnJlYWRUZXh0KCkudGhlbih0ID0-IHsgaWYgKHQpIHsgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZSA9IHQ7IHByZXZpZXdTbXMoKTsgfSB9KS5jYXRjaCgoKSA9PiB7fSk7DQp9DQpsZXQgUCA9IG51bGw7DQphc3luYyBmdW5jdGlvbiBwcmV2aWV3U21zKCkgew0KICBjb25zdCB0ZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Ntc1RleHQnKS52YWx1ZS50cmltKCksIGJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNQcmV2aWV3Jyk7DQogIGlmICghdGV4dCkgeyBib3guaW5uZXJIVE1MID0gJyc7IHJldHVybjsgfQ0KICBQID0gYXdhaXQgY2FsbCgnYXBpX3BhcnNlJywgdGV4dCk7DQogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNHbycpLmRpc2FibGVkID0gIVA7DQogIGlmICghUCkgeyBib3guaW5uZXJIVE1MID0gJzxkaXYgY2xhc3M9InNtYWxsIG11dGVkIj5ObyB0cmFuc2FjdGlvbiBmb3VuZCAoT1RQcywgcHJvbW90aW9ucyBhbmQgcmVtaW5kZXJzIGFyZSBpZ25vcmVkKS48L2Rpdj4nOyByZXR1cm47IH0NCiAgY29uc3QgYyA9IGNhdChQLmNhdGVnb3J5KTsNCiAgYm94LmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPSJjYXJkIiBzdHlsZT0ibWFyZ2luOjAiPjxkaXYgY2xhc3M9InJvdyIgc3R5bGU9ImN1cnNvcjpkZWZhdWx0Ij4ke2ljb0hUTUwoYyl9PGRpdiBjbGFzcz0ibWFpbiI-PGRpdiBjbGFzcz0idCI-JHtlc2MoYy5uYW1lKX08L2Rpdj4NCiAgICA8ZGl2IGNsYXNzPSJzIj4ke2VzYyhbUC5tZXJjaGFudCwgUC5iYW5rLCBQLmFjY291bnQgPyAn4oCi4oCiJyArIFAuYWNjb3VudCA6ICcnXS5maWx0ZXIoQm9vbGVhbikuam9pbignIMK3ICcpIHx8ICdNZXJjaGFudCBub3QgcmVjb2duaXNlZCcpfTwvZGl2PjwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImFtdCAke1AuaXNJbmNvbWUgPyAncG9zJyA6ICcnfSI-JHtQLmlzSW5jb21lID8gJysnIDogJ-KIkid9JHtlc2MobW9uZXkoUC5hbW91bnQsIFAuY3VycmVuY3kpKX08L2Rpdj48L2Rpdj48L2Rpdj5gOw0KfQ0KYXN5bmMgZnVuY3Rpb24gcmVjb3JkU21zKCkgew0KICBjb25zdCByID0gYXdhaXQgY2FsbCgnYXBpX2xvZ1NtcycsIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbXNUZXh0JykudmFsdWUpOw0KICBjbG9zZU1vZGFsKCk7IHRvYXN0KHIuc3VtbWFyeSB8fCByLnN0YXR1cyk7IGxvYWQodHJ1ZSk7DQp9DQpmdW5jdGlvbiBzbXNUb0Zvcm0oKSB7DQogIGNvbnN0IHRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc21zVGV4dCcpLnZhbHVlOw0KICBGID0gT2JqZWN0LmFzc2lnbihGIHx8IHt9LCB7IHR5cGU6IFAuaXNJbmNvbWUgPyAnaW5jb21lJyA6ICdleHBlbnNlJywgYW1vdW50OiBQLmFtb3VudCwgY3VycmVuY3k6IFAuY3VycmVuY3ksIGNhdGVnb3J5OiBQLmNhdGVnb3J5LA0KICAgIG1lcmNoYW50OiBQLm1lcmNoYW50IHx8ICcnLCBiYW5rOiBQLmJhbmsgfHwgJycsIGFjY291bnQ6IFAuYWNjb3VudCB8fCAnJywgcmF3OiB0ZXh0LCBzb3VyY2U6ICdzbXMnIH0pOw0KICBkcmF3RWRpdCgpOw0KfQ0KDQpsZXQgQkYgPSBudWxsOw0KZnVuY3Rpb24gZWRpdEJ1ZGdldChpZCkgew0KICBjb25zdCBiID0gaWQgPyBTLmRhdGEuYnVkZ2V0cy5maW5kKHggPT4geC5pZCA9PT0gaWQpIDogbnVsbDsNCiAgQkYgPSBiID8gT2JqZWN0LmFzc2lnbih7fSwgYikgOiB7IGNhdGVnb3J5OiAnJywgcGVyaW9kOiAnbW9udGhseScsIGxpbWl0OiAnJywgd2FybkF0OiAwLjgsIHN0YXJ0OiAnJywgZW5kOiAnJyB9Ow0KICBkcmF3QnVkZ2V0KCk7DQp9DQpmdW5jdGlvbiBkcmF3QnVkZ2V0KCkgew0KICBjb25zdCBjYXRzID0gYWxsQ2F0cygpLmZpbHRlcihjID0-IGMubmFtZSAhPT0gJ0luY29tZScpOw0KICBjb25zdCBpc28gPSBkID0-IGQgPyBuZXcgRGF0ZShkKS50b0lTT1N0cmluZygpLnNsaWNlKDAsIDEwKSA6ICcnOw0KICBvcGVuTW9kYWwoYDxoMj4ke0JGLmlkID8gJ0VkaXQgYnVkZ2V0JyA6ICdOZXcgYnVkZ2V0J30gPGJ1dHRvbiBjbGFzcz0iY2xvc2UiIG9uY2xpY2s9ImNsb3NlTW9kYWwoKSI-4pyVPC9idXR0b24-PC9oMj4NCiAgICA8ZGl2IGNsYXNzPSJhbW91bnQiPjxzcGFuIGNsYXNzPSJtdXRlZCIgc3R5bGU9ImZvbnQtc2l6ZToxOHB4O2ZvbnQtd2VpZ2h0OjcwMCI-JHtlc2MoUy5kYXRhLmN1cnJlbmN5KX08L3NwYW4-PGlucHV0IGlucHV0bW9kZT0iZGVjaW1hbCIgcGxhY2Vob2xkZXI9IkxpbWl0IiB2YWx1ZT0iJHtCRi5saW1pdH0iIG9uaW5wdXQ9IkJGLmxpbWl0PXRoaXMudmFsdWUiIHN0eWxlPSJ3aWR0aDoyMDBweCI-PC9kaXY-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5QZXJpb2Q8L2xhYmVsPjxkaXYgY2xhc3M9InNlZyI-JHtbWydkYWlseScsICdEYXknXSwgWyd3ZWVrbHknLCAnV2VlayddLCBbJ21vbnRobHknLCAnTW9udGgnXSwgWyd5ZWFybHknLCAnWWVhciddLCBbJ2N1c3RvbScsICdDdXN0b20nXV0ubWFwKChbaywgbF0pID0-DQogICAgICBgPGJ1dHRvbiBjbGFzcz0iJHtCRi5wZXJpb2QgPT09IGsgPyAnb24nIDogJyd9IiBvbmNsaWNrPSJCRi5wZXJpb2Q9JyR7a30nO2RyYXdCdWRnZXQoKSI-JHtsfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2Pg0KICAgICR7QkYucGVyaW9kID09PSAnY3VzdG9tJyA_IGA8ZGl2IGNsYXNzPSJncmlkMiI-PGRpdj48bGFiZWwgY2xhc3M9ImwiPkZyb208L2xhYmVsPjxpbnB1dCBjbGFzcz0iZiIgdHlwZT0iZGF0ZSIgdmFsdWU9IiR7aXNvKEJGLnN0YXJ0KX0iIG9uY2hhbmdlPSJCRi5zdGFydD10aGlzLnZhbHVlIj48L2Rpdj4NCiAgICAgIDxkaXY-PGxhYmVsIGNsYXNzPSJsIj5UbzwvbGFiZWw-PGlucHV0IGNsYXNzPSJmIiB0eXBlPSJkYXRlIiB2YWx1ZT0iJHtpc28oQkYuZW5kKX0iIG9uY2hhbmdlPSJCRi5lbmQ9dGhpcy52YWx1ZSI-PC9kaXY-PC9kaXY-YCA6ICcnfQ0KICAgIDxsYWJlbCBjbGFzcz0ibCI-QXBwbGllcyB0bzwvbGFiZWw-PHNlbGVjdCBjbGFzcz0iZiIgb25jaGFuZ2U9IkJGLmNhdGVnb3J5PXRoaXMudmFsdWUiPjxvcHRpb24gdmFsdWU9IiI-8J-OryBPdmVyYWxsIChhbGwgc3BlbmRpbmcpPC9vcHRpb24-DQogICAgICAke2NhdHMubWFwKGMgPT4gYDxvcHRpb24gdmFsdWU9IiR7ZXNjKGMubmFtZSl9IiAke0JGLmNhdGVnb3J5ID09PSBjLm5hbWUgPyAnc2VsZWN0ZWQnIDogJyd9PiR7Yy5pY29ufSAke2VzYyhjLm5hbWUpfTwvb3B0aW9uPmApLmpvaW4oJycpfTwvc2VsZWN0Pg0KICAgIDxsYWJlbCBjbGFzcz0ibCI-V2FybiBtZSBhdCAke01hdGgucm91bmQoQkYud2FybkF0ICogMTAwKX0lPC9sYWJlbD48aW5wdXQgdHlwZT0icmFuZ2UiIG1pbj0iMC41IiBtYXg9IjAuOTUiIHN0ZXA9IjAuMDUiIHZhbHVlPSIke0JGLndhcm5BdH0iIHN0eWxlPSJ3aWR0aDoxMDAlIiBvbmlucHV0PSJCRi53YXJuQXQ9TnVtYmVyKHRoaXMudmFsdWUpO3RoaXMucHJldmlvdXNFbGVtZW50U2libGluZy50ZXh0Q29udGVudD0nV2FybiBtZSBhdCAnK01hdGgucm91bmQoQkYud2FybkF0KjEwMCkrJyUnIj4NCiAgICA8ZGl2IGNsYXNzPSJidG5zIj4ke0JGLmlkID8gYDxidXR0b24gY2xhc3M9ImJ0biBkIiBvbmNsaWNrPSJkZWxCdWRnZXQoKSI-RGVsZXRlPC9idXR0b24-YCA6ICcnfTxidXR0b24gY2xhc3M9ImJ0biBwIiBvbmNsaWNrPSJzYXZlQnVkZ2V0KCkiPlNhdmU8L2J1dHRvbj48L2Rpdj5gKTsNCn0NCmFzeW5jIGZ1bmN0aW9uIHNhdmVCdWRnZXQoKSB7DQogIGlmIChCRi5wZXJpb2QgPT09ICdjdXN0b20nICYmICghQkYuc3RhcnQgfHwgIUJGLmVuZCkpIHJldHVybiB0b2FzdCgnUGljayB0aGUgc3RhcnQgYW5kIGVuZCBkYXRlcycpOw0KICB0cnkgeyBhd2FpdCBjYWxsKCdhcGlfc2F2ZUJ1ZGdldCcsIEJGKTsgY2xvc2VNb2RhbCgpOyB0b2FzdCgnQnVkZ2V0IHNhdmVkJyk7IGxvYWQodHJ1ZSk7IH0gY2F0Y2ggKGUpIHsgdG9hc3QoZS5tZXNzYWdlIHx8ICdDb3VsZCBub3Qgc2F2ZScpOyB9DQp9DQphc3luYyBmdW5jdGlvbiBkZWxCdWRnZXQoKSB7IGlmICghY29uZmlybSgnRGVsZXRlIHRoaXMgYnVkZ2V0PycpKSByZXR1cm47IGF3YWl0IGNhbGwoJ2FwaV9kZWxldGVCdWRnZXQnLCBCRi5pZCk7IGNsb3NlTW9kYWwoKTsgbG9hZCh0cnVlKTsgfQ0KDQpmdW5jdGlvbiBuZXdDYXRlZ29yeShmcm9tRm9ybSkgew0KICBjb25zdCBpY29ucyA9IFsn8J-Pt--4jycsICfwn46BJywgJ_Cfj6AnLCAn8J-QvicsICfwn5G2JywgJ_Cfj4vvuI8nLCAn4pyC77iPJywgJ_CfkZUnLCAn8J-UpycsICfwn5qZJywgJ_CfjpMnLCAn4p2k77iPJywgJ_CfjL8nLCAn4piVJywgJ_Cfjq4nLCAn8J-OqCcsICfwn5K7JywgJ_Cfk7EnLCAn8J-SsycsICfwn4-iJywgJ_CflYwnLCAn8J-SiicsICfinIjvuI8nLCAn8J-NsCddOw0KICBjb25zdCBjb2xvcnMgPSBbJyMxMEI5ODEnLCAnIzNCODJGNicsICcjOEI1Q0Y2JywgJyNFQzQ4OTknLCAnI0Y5NzMxNicsICcjRUFCMzA4JywgJyNFRjQ0NDQnLCAnIzA2QjZENCcsICcjNjM2NkYxJywgJyM4NENDMTYnLCAnIzE0QjhBNicsICcjNzg3MTZDJ107DQogIHdpbmRvdy5fbmMgPSB7IGljb246IGljb25zWzBdLCBjb2xvcjogY29sb3JzWzBdLCBiYWNrOiBmcm9tRm9ybSB9Ow0KICBjb25zdCBkcmF3ID0gKCkgPT4gb3Blbk1vZGFsKGA8aDI-TmV3IGNhdGVnb3J5IDxidXR0b24gY2xhc3M9ImNsb3NlIiBvbmNsaWNrPSJjbG9zZU1vZGFsKCkiPuKclTwvYnV0dG9uPjwvaDI-DQogICAgPGlucHV0IGNsYXNzPSJmIiBpZD0ibmNOYW1lIiBwbGFjZWhvbGRlcj0iQ2F0ZWdvcnkgbmFtZSIgc3R5bGU9Im1hcmdpbi10b3A6MTBweDtmb250LXNpemU6MThweCI-DQogICAgPGxhYmVsIGNsYXNzPSJsIj5Db2xvdXI8L2xhYmVsPjxkaXYgY2xhc3M9ImNoaXBzIj4ke2NvbG9ycy5tYXAoYyA9PiBgPGJ1dHRvbiBvbmNsaWNrPSJfbmMuY29sb3I9JyR7Y30nO1suLi50aGlzLnBhcmVudE5vZGUuY2hpbGRyZW5dLmZvckVhY2goeD0-eC5zdHlsZS5vdXRsaW5lPScnKTt0aGlzLnN0eWxlLm91dGxpbmU9JzNweCBzb2xpZCB2YXIoLS10ZXh0KSciIHN0eWxlPSJ3aWR0aDozNHB4O2hlaWdodDozNHB4O2JvcmRlci1yYWRpdXM6MTdweDtib3JkZXI6MDtiYWNrZ3JvdW5kOiR7Y307Y3Vyc29yOnBvaW50ZXI7JHtjID09PSBfbmMuY29sb3IgPyAnb3V0bGluZTozcHggc29saWQgdmFyKC0tdGV4dCknIDogJyd9Ij48L2J1dHRvbj5gKS5qb2luKCcnKX08L2Rpdj4NCiAgICA8bGFiZWwgY2xhc3M9ImwiPkljb248L2xhYmVsPjxkaXYgY2xhc3M9ImNoaXBzIj4ke2ljb25zLm1hcChpID0-IGA8YnV0dG9uIGNsYXNzPSJjaGlwIiBvbmNsaWNrPSJfbmMuaWNvbj0nJHtpfSc7Wy4uLnRoaXMucGFyZW50Tm9kZS5jaGlsZHJlbl0uZm9yRWFjaCh4PT54LmNsYXNzTGlzdC5yZW1vdmUoJ29uJykpO3RoaXMuY2xhc3NMaXN0LmFkZCgnb24nKSI-JHtpfTwvYnV0dG9uPmApLmpvaW4oJycpfTwvZGl2Pg0KICAgIDxkaXYgY2xhc3M9ImJ0bnMiPjxidXR0b24gY2xhc3M9ImJ0biIgb25jbGljaz0iJHtmcm9tRm9ybSA_ICdkcmF3RWRpdCgpJyA6ICdjbG9zZU1vZGFsKCknfSI-Q2FuY2VsPC9idXR0b24-PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIG9uY2xpY2s9InNhdmVDYXRlZ29yeSgpIj5BZGQ8L2J1dHRvbj48L2Rpdj5gKTsNCiAgZHJhdygpOw0KfQ0KYXN5bmMgZnVuY3Rpb24gc2F2ZUNhdGVnb3J5KCkgew0KICBjb25zdCBuYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25jTmFtZScpLnZhbHVlLnRyaW0oKTsNCiAgdHJ5IHsNCiAgICBhd2FpdCBjYWxsKCdhcGlfYWRkQ2F0ZWdvcnknLCB7IG5hbWUsIGljb246IF9uYy5pY29uLCBjb2xvcjogX25jLmNvbG9yIH0pOw0KICAgIFMuZGF0YS5jYXRlZ29yaWVzID0gKFMuZGF0YS5jYXRlZ29yaWVzIHx8IFtdKS5jb25jYXQoW3sgbmFtZSwgaWNvbjogX25jLmljb24sIGNvbG9yOiBfbmMuY29sb3IgfV0pOw0KICAgIGlmIChfbmMuYmFjaykgeyBGLmNhdGVnb3J5ID0gbmFtZTsgZHJhd0VkaXQoKTsgfSBlbHNlIHsgY2xvc2VNb2RhbCgpOyByZW5kZXIoKTsgfQ0KICAgIHRvYXN0KCdDYXRlZ29yeSBhZGRlZCcpOw0KICB9IGNhdGNoIChlKSB7IHRvYXN0KGUubWVzc2FnZSB8fCAnQ291bGQgbm90IGFkZCcpOyB9DQp9DQphc3luYyBmdW5jdGlvbiBkZWxDYXRlZ29yeShuYW1lKSB7IGlmICghY29uZmlybSgnRGVsZXRlIOKAnCcgKyBuYW1lICsgJ-KAnT8gRXhpc3RpbmcgZW50cmllcyBrZWVwIHRoZSBuYW1lLicpKSByZXR1cm47IGF3YWl0IGNhbGwoJ2FwaV9kZWxldGVDYXRlZ29yeScsIG5hbWUpOyBsb2FkKHRydWUpOyB9DQoNCi8vIC0tLS0tLS0tLS0gc3RhcnQgLS0tLS0tLS0tLQ0Kc3RhcnQoKTsNCnNldEludGVydmFsKCgpID0-IHsgaWYgKCFkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwnKS5jbGFzc0xpc3QuY29udGFpbnMoJ29uJykgJiYgIWlzTG9ja2VkKCkpIGxvYWQodHJ1ZSk7IH0sIDYwMDAwKTsgICAvLyByZWZyZXNoIGV2ZXJ5IG1pbnV0ZQ0K');\n</script>\r\n</body>\r\n</html>\r\n";
