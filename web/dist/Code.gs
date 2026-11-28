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


var PAGE_HTML = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<title>Pocket Pulse</title>\n<style>\n:root{\n  --bg:#EEF2EF;--card:#FFFFFF;--elev:#EAF0EC;--stroke:rgba(11,20,17,.09);--text:#0B1411;--muted:#5E6B65;\n  --em:#059669;--em2:#10B981;--emSoft:#D1FAE5;--danger:#DC2626;--warn:#D97706;--blue:#3B82F6;\n  --hero:linear-gradient(135deg,#10B981 0%,#047857 55%,#064E3B 100%);--shadow:0 6px 18px rgba(4,47,36,.07);\n}\n@media (prefers-color-scheme:dark){:root{\n  --bg:#090D0B;--card:#131A17;--elev:#1E2925;--stroke:rgba(255,255,255,.08);--text:#ECF3EF;--muted:#94A39C;\n  --em:#34D399;--em2:#34D399;--emSoft:#0F3B2E;--danger:#F87171;--warn:#FBBF24;--blue:#60A5FA;\n  --hero:linear-gradient(135deg,#0E7A5A 0%,#064E3B 55%,#052E24 100%);--shadow:none;\n}}\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\nhtml,body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 -apple-system,\"SF Pro Text\",Roboto,\"Segoe UI\",system-ui,sans-serif}\nbutton,input,select,textarea{font:inherit;color:inherit}\n.app{max-width:1180px;margin:0 auto;padding:16px 16px 96px}\nheader{display:flex;align-items:center;gap:12px;margin:6px 2px 14px}\nheader .logo{width:40px;height:40px;border-radius:11px;background:var(--hero);display:grid;place-items:center;color:#fff;font-size:20px;box-shadow:var(--shadow)}\nheader h1{font-size:26px;margin:0;letter-spacing:-.4px;flex:1}\n.iconbtn{width:42px;height:42px;border-radius:21px;border:0;background:var(--emSoft);color:var(--em);font-size:22px;font-weight:700;cursor:pointer}\nnav.tabs{position:fixed;left:0;right:0;bottom:0;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(14px);\n  border-top:1px solid var(--stroke);display:flex;justify-content:space-around;padding:6px 4px calc(6px + env(safe-area-inset-bottom));z-index:20}\nnav.tabs button{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:var(--muted);padding:4px 10px;cursor:pointer}\nnav.tabs button .i{font-size:20px;filter:grayscale(1);opacity:.7}\nnav.tabs button.on{color:var(--em);font-weight:600}\nnav.tabs button.on .i{filter:none;opacity:1}\n@media (min-width:900px){\n  nav.tabs{position:sticky;top:0;bottom:auto;border:1px solid var(--stroke);border-radius:16px;margin:0 0 16px;padding:6px;justify-content:flex-start;gap:4px}\n  nav.tabs button{flex-direction:row;font-size:14px;gap:8px;padding:8px 14px;border-radius:12px}\n  nav.tabs button.on{background:var(--emSoft)}\n  .app{padding-bottom:30px}\n  .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}\n}\n.card{background:var(--card);border:1px solid var(--stroke);border-radius:22px;padding:18px;box-shadow:var(--shadow);margin-bottom:16px}\n.card h3{margin:0 0 12px;font-size:17px;display:flex;justify-content:space-between;align-items:baseline}\n.card h3 small{font-weight:500;color:var(--muted);font-size:13px}\n.muted{color:var(--muted)}.small{font-size:13px}.tiny{font-size:12px}\n.hero{background:var(--hero);color:#fff;border-radius:26px;padding:20px;margin-bottom:16px;position:relative;overflow:hidden;cursor:pointer;box-shadow:0 14px 30px rgba(4,120,87,.25)}\n.hero:before{content:\"\";position:absolute;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.08);right:-60px;top:-110px}\n.hero .lbl{opacity:.8;font-weight:500;display:flex;justify-content:space-between}\n.hero .big{font-size:40px;font-weight:800;letter-spacing:-1px;margin:6px 0 10px;font-variant-numeric:tabular-nums}\n.hero .figs{display:flex;gap:22px;flex-wrap:wrap}\n.hero .figs div span{display:block;font-size:12px;opacity:.75}\n.hero .figs div b{font-size:16px}\n.bar{height:8px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden;margin:14px 0 6px}\n.bar i{display:block;height:100%;background:#fff;border-radius:4px;transition:width .6s}\n.chips{display:flex;gap:8px;flex-wrap:wrap}\n.chip{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;border:1px solid var(--stroke);background:var(--card);cursor:pointer;font-size:14px;white-space:nowrap}\n.chip.on{background:var(--em);color:#fff;border-color:transparent}\n.hero .chip{background:rgba(255,255,255,.16);border:0;color:#fff;font-size:12px;font-weight:600;padding:5px 10px;cursor:default}\n.scrollx{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.filters{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px;margin-top:10px}\n@media (max-width:600px){.filters{grid-template-columns:1fr 1fr}.filters select{grid-column:1/-1}}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}\n.tile{background:var(--elev);border:1px solid var(--stroke);border-radius:14px;padding:12px}\n.tile span{display:block;color:var(--muted);font-size:12px;font-weight:500}\n.tile b{font-size:17px;font-variant-numeric:tabular-nums;display:block;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.pos{color:var(--em)}.neg{color:var(--danger)}.warn{color:var(--warn)}\n.ico{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:20px;flex:none}\n.row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--stroke);cursor:pointer}\n.row:last-child{border-bottom:0}\n.row .main{flex:1;min-width:0}\n.row .t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.row .s{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.row .amt{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}\n.dayhdr{display:flex;justify-content:space-between;font-weight:600;font-size:14px;color:var(--muted);margin:18px 6px 6px}\n.seg{display:flex;background:var(--elev);border-radius:12px;padding:3px;border:1px solid var(--stroke)}\n.seg button{flex:1;border:0;background:none;padding:8px;border-radius:9px;cursor:pointer;font-weight:500}\n.seg button.on{background:var(--card);box-shadow:0 1px 4px rgba(0,0,0,.08);font-weight:600}\n.switcher{display:flex;align-items:center;justify-content:space-between;background:var(--card);border:1px solid var(--stroke);border-radius:999px;padding:4px;margin:12px 0}\n.switcher button{width:38px;height:38px;border-radius:19px;border:0;background:none;color:var(--em);font-size:20px;cursor:pointer}\n.switcher button:disabled{opacity:.3}\n.switcher b{font-size:16px}\n.progress{height:8px;border-radius:4px;background:var(--elev);overflow:hidden;margin:6px 0 4px}\n.progress i{display:block;height:100%;border-radius:4px;transition:width .6s}\ninput.f,select.f,textarea.f{width:100%;border:1px solid var(--stroke);background:var(--elev);border-radius:12px;padding:11px 12px;outline:none}\ninput.f:focus,select.f:focus,textarea.f:focus{border-color:var(--em2)}\nlabel.l{display:block;font-size:12.5px;color:var(--muted);font-weight:600;margin:12px 2px 5px}\n.btn{border:0;border-radius:12px;padding:11px 16px;font-weight:600;cursor:pointer;background:var(--elev);border:1px solid var(--stroke)}\n.btn.p{background:var(--em);color:#fff;border-color:transparent}.btn.d{color:var(--danger)}\n.btns{display:flex;gap:10px;margin-top:16px}.btns .btn{flex:1}\n.modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center;z-index:50}\n.modal.on{display:flex}\n.sheet{background:var(--bg);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));animation:up .25s ease}\n@media (min-width:700px){.modal{align-items:center}.sheet{border-radius:24px}}\n@keyframes up{from{transform:translateY(40px);opacity:.4}}\n.sheet h2{margin:0 0 6px;font-size:20px;display:flex;justify-content:space-between;align-items:center}\n.close{border:0;background:var(--elev);width:32px;height:32px;border-radius:16px;cursor:pointer}\n.amount{display:flex;align-items:baseline;justify-content:center;gap:8px;margin:10px 0}\n.amount input{font-size:42px;font-weight:800;width:220px;text-align:center;border:0;background:none;outline:none}\n.catgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px}\n.cat{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);cursor:pointer;padding:6px 2px;border-radius:12px;border:1px solid transparent;background:none}\n.cat .ico{width:44px;height:44px}\n.cat.on{color:var(--text);font-weight:650;border-color:var(--em2);background:var(--card)}\n.toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0B1411;color:#fff;padding:11px 18px;border-radius:14px;font-weight:600;opacity:0;transition:.3s;z-index:60;pointer-events:none;max-width:90vw}\n.toast.on{opacity:.95}\n.empty{text-align:center;padding:30px 10px;color:var(--muted)}\n.empty .e{font-size:40px}\n.fab{display:flex;gap:10px;margin-bottom:12px}\n.legend{display:flex;gap:16px;font-size:12px;color:var(--muted);margin-top:8px;flex-wrap:wrap}\n.legend i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}\nsvg text{fill:var(--muted);font-size:11px}\n.pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;background:var(--elev)}\n.raw{font:12.5px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:12px;padding:10px;white-space:pre-wrap;color:var(--muted)}\n.code{font:13px ui-monospace,Menlo,monospace;background:var(--elev);border-radius:10px;padding:9px;word-break:break-all;user-select:all}\n.loading{display:grid;place-items:center;height:60vh;color:var(--muted)}\n</style>\n</head>\n<body>\n<div class=\"app\">\n  <header>\n    <div class=\"logo\">👛</div>\n    <h1 id=\"title\">Overview</h1>\n    <button class=\"iconbtn\" id=\"addBtn\" title=\"Add\">+</button>\n  </header>\n  <nav class=\"tabs\" id=\"tabs\"></nav>\n  <main id=\"view\"><div class=\"loading\">Loading your expenses…</div></main>\n</div>\n<div class=\"modal\" id=\"modal\"><div class=\"sheet\" id=\"sheet\"></div></div>\n<div class=\"toast\" id=\"toast\"></div>\n\n<script>\nconst KEY = '__PP_KEY__';\nconst API_URL = '__PP_URL__';   // this web app's /exec address – calls go straight to it (works with any Google sign-in state)\nconst S = { tab: 'overview', data: null, month: firstOfMonth(new Date()),\n  tx: { q: '', cat: '', bank: '', from: '', to: '' },\n  ins: { scope: 'month', anchor: new Date(), from: '', to: '', cat: '', bank: '', breakdown: 'category' },\n  bud: { window: 'current', period: '', status: '' } };\nconst TABS = [['overview','📊','Overview'],['transactions','🧾','Transactions'],['insights','📈','Insights'],['budgets','🎯','Budgets'],['settings','⚙️','Settings']];\n\n// ---------- server ----------\nasync function call(fn, ...args) {\n  if (!/^https:/.test(API_URL)) {   // local preview / fallback\n    return new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(e => rej(e))[fn](KEY, ...args));\n  }\n  const ctl = new AbortController();\n  const timer = setTimeout(() => ctl.abort(), 30000);\n  try {\n    // text/plain keeps this a \"simple\" request (no CORS preflight); Apps Script replies via a redirect.\n    const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ k: KEY, fn, args }), redirect: 'follow', signal: ctl.signal });\n    const j = await r.json();\n    if (!j.ok) throw new Error(j.error || 'Server error');\n    return j.result;\n  } catch (e) {\n    throw new Error(e.name === 'AbortError' ? 'The server took too long to answer. Check your connection and try again.' : (e.message || String(e)));\n  } finally {\n    clearTimeout(timer);\n  }\n}\nwindow.addEventListener('error', e => { const v = document.getElementById('view'); if (v && !S.data) v.innerHTML = `<div class=\"card empty\"><div class=\"e\">⚠️</div>${esc(e.message)}</div>`; });\nasync function load(silent) {\n  try { S.data = await call('api_getData'); render(); }\n  catch (e) { if (!silent) document.getElementById('view').innerHTML = `<div class=\"card empty\"><div class=\"e\">⚠️</div><b>Couldn't load your data</b><p class=\"small\">${esc(e.message || e)}</p><button class=\"btn p\" onclick=\"load()\">Try again</button></div>`; }\n}\n\n// ---------- helpers ----------\nfunction esc(s) { return String(s ?? '').replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c])); }\nfunction dec(cur) { return ['BHD','KWD','OMR'].includes(cur) ? 3 : cur === 'JPY' ? 0 : 2; }\nfunction money(v, cur) { cur = cur || S.data.currency; return cur + ' ' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: dec(cur), maximumFractionDigits: dec(cur) }); }\nfunction short(v, cur) { cur = cur || S.data.currency; return cur + ' ' + Number(v || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }); }\nfunction firstOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }\nfunction addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }\nfunction sameDay(a, b) { return a.toDateString() === b.toDateString(); }\nfunction fmtDate(d, o) { return d.toLocaleDateString('en-GB', o || { weekday: 'short', day: 'numeric', month: 'short' }); }\nfunction fmtTime(d) { return d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' }); }\nfunction toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); }\nfunction allCats() {\n  const b = S.data.builtins.map(c => ({ name: c.name, short: c.short, icon: c.icon, color: c.color }));\n  return b.concat((S.data.categories || []).map(c => ({ name: c.name, short: c.name, icon: c.icon || '🏷️', color: c.color || '#10B981', custom: true })));\n}\nfunction cat(name) { return allCats().find(c => c.name === name) || { name: name || 'Other', short: name || 'Other', icon: '🏷️', color: '#78716C' }; }\nfunction txs() { return (S.data.transactions || []).map(t => Object.assign({}, t, { d: new Date(t.date), amount: Number(t.amount) })); }\nfunction mainCur(list) { return list.filter(t => t.currency === S.data.currency); }\nfunction sum(list) { return list.reduce((a, t) => a + t.amount, 0); }\nfunction inRange(t, s, e) { return t.d >= s && t.d < e; }\nfunction icoHTML(c, size) { return `<div class=\"ico\" style=\"background:${c.color}22;${size ? `width:${size}px;height:${size}px` : ''}\">${c.icon}</div>`; }\nfunction hasMerchant(t) { return t.merchant && !['unknown','apple pay','cash'].includes(String(t.merchant).toLowerCase()); }\n\n// ---------- layout ----------\nfunction renderTabs() {\n  document.getElementById('tabs').innerHTML = TABS.map(([id, i, l]) =>\n    `<button class=\"${S.tab === id ? 'on' : ''}\" onclick=\"go('${id}')\"><span class=\"i\">${i}</span>${l}</button>`).join('');\n}\nfunction go(tab) { S.tab = tab; render(); window.scrollTo({ top: 0 }); }\nfunction render() {\n  if (!S.data) return;\n  renderTabs();\n  document.getElementById('title').textContent = TABS.find(t => t[0] === S.tab)[2];\n  const v = document.getElementById('view');\n  v.innerHTML = ({ overview: viewOverview, transactions: viewTransactions, insights: viewInsights, budgets: viewBudgets, settings: viewSettings })[S.tab]();\n}\n\n// ---------- charts (inline SVG) ----------\nfunction donut(slices, total, label) {\n  const R = 70, r = 46, C = 90; let a = -Math.PI / 2, out = '';\n  if (!total) return '';\n  slices.forEach(s => {\n    const f = s.value / total, a2 = a + f * Math.PI * 2 - 0.02;\n    const large = f > 0.5 ? 1 : 0;\n    const p = (ang, rad) => [C + rad * Math.cos(ang), C + rad * Math.sin(ang)];\n    const [x1, y1] = p(a, R), [x2, y2] = p(a2, R), [x3, y3] = p(a2, r), [x4, y4] = p(a, r);\n    out += `<path d=\"M${x1},${y1} A${R},${R} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${r},${r} 0 ${large} 0 ${x4},${y4} Z\" fill=\"${s.color}\"/>`;\n    a += f * Math.PI * 2;\n  });\n  return `<svg viewBox=\"0 0 180 180\" style=\"width:180px;height:180px;display:block;margin:0 auto\">${out}\n    <text x=\"90\" y=\"84\" text-anchor=\"middle\" style=\"font-size:11px\">${esc(label)}</text>\n    <text x=\"90\" y=\"104\" text-anchor=\"middle\" style=\"font-size:15px;font-weight:700;fill:var(--text)\">${esc(short(total))}</text></svg>`;\n}\nfunction bars(items, opts) {\n  // items: [{label, value, value2?, highlight?}]\n  const W = 600, H = 190, P = 34, n = items.length || 1, max = Math.max(1, ...items.map(i => Math.max(i.value, i.value2 || 0)));\n  const bw = (W - P - 8) / n, inner = opts && opts.pair ? bw * 0.36 : bw * 0.6;\n  let g = '';\n  for (let k = 0; k <= 3; k++) { const y = 10 + (H - 40) * (1 - k / 3); g += `<line x1=\"${P}\" x2=\"${W}\" y1=\"${y}\" y2=\"${y}\" stroke=\"var(--stroke)\"/><text x=\"${P - 6}\" y=\"${y + 4}\" text-anchor=\"end\">${Math.round(max * k / 3)}</text>`; }\n  items.forEach((it, i) => {\n    const x = P + 4 + i * bw + (bw - (opts && opts.pair ? inner * 2 + 4 : inner)) / 2;\n    const h1 = (H - 40) * it.value / max, y1 = 10 + (H - 40) - h1;\n    if (opts && opts.pair) {\n      const h2 = (H - 40) * (it.value2 || 0) / max;\n      g += `<rect x=\"${x}\" y=\"${y1}\" width=\"${inner}\" height=\"${h1}\" rx=\"4\" fill=\"var(--muted)\" opacity=\".28\"/>`;\n      g += `<rect x=\"${x + inner + 4}\" y=\"${10 + (H - 40) - h2}\" width=\"${inner}\" height=\"${h2}\" rx=\"4\" fill=\"${it.color || 'var(--em2)'}\"/>`;\n    } else {\n      g += `<rect x=\"${x}\" y=\"${y1}\" width=\"${inner}\" height=\"${Math.max(h1, it.value ? 2 : 0)}\" rx=\"5\" fill=\"var(--em2)\" opacity=\"${it.highlight === false ? .35 : 1}\"><title>${esc(it.label)}: ${esc(money(it.value))}</title></rect>`;\n      if (it.dot) { const yd = 10 + (H - 40) * (1 - it.dot / max); g += `<circle cx=\"${x + inner / 2}\" cy=\"${yd}\" r=\"4.5\" fill=\"var(--blue)\"/>`; }\n    }\n    if (!opts || !opts.labelEvery || i % opts.labelEvery === 0) g += `<text x=\"${P + 4 + i * bw + bw / 2}\" y=\"${H - 12}\" text-anchor=\"middle\">${esc(it.label)}</text>`;\n  });\n  if (opts && opts.avg) { const y = 10 + (H - 40) * (1 - opts.avg / max); g += `<line x1=\"${P}\" x2=\"${W}\" y1=\"${y}\" y2=\"${y}\" stroke=\"var(--muted)\" stroke-dasharray=\"4 4\"/>`; }\n  return `<svg viewBox=\"0 0 ${W} ${H}\" style=\"width:100%;height:auto\">${g}</svg>`;\n}\nfunction paceChart(thisRun, lastRun) {\n  const W = 600, H = 200, P = 40, max = Math.max(1, ...thisRun, ...lastRun);\n  const X = d => P + (W - P - 10) * (d - 1) / 30, Y = v => 12 + (H - 44) * (1 - v / max);\n  const path = run => run.map((v, i) => `${i ? 'L' : 'M'}${X(i + 1)},${Y(v)}`).join('');\n  let g = '';\n  for (let k = 0; k <= 3; k++) { const y = Y(max * k / 3); g += `<line x1=\"${P}\" x2=\"${W}\" y1=\"${y}\" y2=\"${y}\" stroke=\"var(--stroke)\"/><text x=\"${P - 6}\" y=\"${y + 4}\" text-anchor=\"end\">${Math.round(max * k / 3)}</text>`; }\n  [1, 8, 15, 22, 29].forEach(d => g += `<text x=\"${X(d)}\" y=\"${H - 10}\" text-anchor=\"middle\">${d}</text>`);\n  if (lastRun.length) g += `<path d=\"${path(lastRun)}\" fill=\"none\" stroke=\"var(--muted)\" stroke-width=\"2\" stroke-dasharray=\"5 4\" opacity=\".7\"/>`;\n  if (thisRun.length) {\n    g += `<path d=\"${path(thisRun)} L${X(thisRun.length)},${Y(0)} L${X(1)},${Y(0)} Z\" fill=\"var(--em2)\" opacity=\".15\"/>`;\n    g += `<path d=\"${path(thisRun)}\" fill=\"none\" stroke=\"var(--em2)\" stroke-width=\"3\" stroke-linejoin=\"round\"/>`;\n  }\n  return `<svg viewBox=\"0 0 ${W} ${H}\" style=\"width:100%;height:auto\">${g}</svg>`;\n}\nfunction ring(ratio, color, size) {\n  const r = 34, c = 2 * Math.PI * r, f = Math.min(ratio, 1);\n  return `<svg viewBox=\"0 0 84 84\" style=\"width:${size || 84}px;height:${size || 84}px;flex:none\">\n    <circle cx=\"42\" cy=\"42\" r=\"${r}\" fill=\"none\" stroke=\"${color}\" stroke-opacity=\".15\" stroke-width=\"10\"/>\n    <circle cx=\"42\" cy=\"42\" r=\"${r}\" fill=\"none\" stroke=\"${color}\" stroke-width=\"10\" stroke-linecap=\"round\" stroke-dasharray=\"${c * f} ${c}\" transform=\"rotate(-90 42 42)\"/>\n    <text x=\"42\" y=\"47\" text-anchor=\"middle\" style=\"font-size:15px;font-weight:700;fill:var(--text)\">${Math.round(ratio * 100)}%</text></svg>`;\n}\n\n// ---------- rows ----------\nfunction txRow(t) {\n  const c = cat(t.category);\n  const sub = [fmtTime(t.d), t.bank].filter(Boolean).join(' · ');\n  return `<div class=\"row\" onclick=\"editTx('${t.id}')\">${icoHTML(c)}<div class=\"main\"><div class=\"t\">${esc(c.name)}${Number(t.review) ? ' <span class=\"warn\">●</span>' : ''}</div>\n    <div class=\"s\">${esc(sub)}</div></div><div class=\"amt ${t.type === 'income' ? 'pos' : ''}\">${t.type === 'income' ? '+' : '−'}${esc(money(t.amount, t.currency))}</div></div>`;\n}\n\n// ---------- Overview ----------\nfunction budgetStatus(b, which) {\n  const iv = budgetInterval(b, which);\n  const spent = sum(mainCur(txs()).filter(t => t.type === 'expense' && inRange(t, iv.s, iv.e) && (!b.category || t.category === b.category)));\n  const ratio = spent / (Number(b.limit) || 1);\n  const level = ratio >= 1 ? 'over' : ratio >= Number(b.warnAt || 0.8) ? 'warn' : 'ok';\n  return { spent, ratio, level, iv, left: Number(b.limit) - spent };\n}\nfunction budgetInterval(b, which) {\n  const now = new Date(); let s, e;\n  switch (b.period) {\n    case 'daily': s = new Date(now.getFullYear(), now.getMonth(), now.getDate()); e = new Date(s); e.setDate(e.getDate() + 1); break;\n    case 'weekly': s = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)); e = new Date(s); e.setDate(e.getDate() + 7); break;\n    case 'yearly': s = new Date(now.getFullYear(), 0, 1); e = new Date(now.getFullYear() + 1, 0, 1); break;\n    case 'custom': s = new Date(b.start); e = new Date(b.end); e.setDate(e.getDate() + 1); break;\n    default: s = firstOfMonth(now); e = addMonths(now, 1);\n  }\n  if (which === 'previous') { const len = e - s; e = new Date(s); s = new Date(s - len);\n    if (b.period === 'monthly') { s = addMonths(e, -1); } if (b.period === 'yearly') { s = new Date(e.getFullYear() - 1, 0, 1); } }\n  return { s, e };\n}\nfunction periodLabel(b) {\n  if (b.period !== 'custom') return { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' }[b.period] || 'Monthly';\n  const iv = budgetInterval(b); const end = new Date(iv.e - 1);\n  return fmtDate(iv.s, { day: 'numeric', month: 'short' }) + ' – ' + fmtDate(end, { day: 'numeric', month: 'short' });\n}\nfunction levelColor(l) { return l === 'over' ? 'var(--danger)' : l === 'warn' ? 'var(--warn)' : 'var(--em2)'; }\n\nfunction viewOverview() {\n  const all = mainCur(txs()), m0 = S.month, m1 = addMonths(m0, 1), now = new Date();\n  const isCur = m0.getTime() === firstOfMonth(now).getTime();\n  const month = all.filter(t => inRange(t, m0, m1));\n  const exp = month.filter(t => t.type === 'expense'), inc = month.filter(t => t.type === 'income');\n  const spent = sum(exp), income = sum(inc), net = income - spent;\n  const overall = (S.data.budgets || []).find(b => !b.category && (b.period || 'monthly') === 'monthly');\n  const budget = overall ? Number(overall.limit) : 0;\n  const daysIn = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();\n  const safe = budget && isCur ? Math.max(budget - spent, 0) / (daysIn - now.getDate() + 1) : 0;\n  const today = sum(exp.filter(t => sameDay(t.d, now)));\n  const wkStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));\n  const week = sum(all.filter(t => t.type === 'expense' && t.d >= wkStart));\n  const elapsed = isCur ? now.getDate() : daysIn;\n  const byCat = groupSum(exp, t => t.category);\n  const alerts = (S.data.budgets || []).map(b => ({ b, s: budgetStatus(b) })).filter(x => x.s.level !== 'ok');\n\n  let html = `<div class=\"switcher\"><button onclick=\"S.month=addMonths(S.month,-1);render()\">‹</button>\n    <b>${m0.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>\n    <button ${isCur ? 'disabled' : ''} onclick=\"S.month=addMonths(S.month,1);render()\">›</button></div>\n  <div class=\"hero\" onclick=\"go('transactions')\">\n    <div class=\"lbl\"><span>Net ${isCur ? 'this month' : 'in ' + m0.toLocaleDateString('en-GB', { month: 'long' })}</span><span class=\"tiny\">Transactions ›</span></div>\n    <div class=\"big\">${net >= 0 ? '+' : '−'}${esc(money(Math.abs(net)))}</div>\n    <div class=\"figs\"><div><span>↙ Income</span><b>${esc(money(income))}</b></div><div><span>↗ Expenses</span><b>${esc(money(spent))}</b></div></div>\n    ${budget ? `<div class=\"bar\"><i style=\"width:${Math.min(100, spent / budget * 100)}%;${spent > budget ? 'background:#FCA5A5' : ''}\"></i></div>\n      <div class=\"lbl tiny\"><span>${spent <= budget ? esc(money(budget - spent)) + ' left' : 'Over by ' + esc(money(spent - budget))}</span><span>${Math.round(spent / budget * 100)}% of ${esc(short(budget))}</span></div>` : ''}\n    ${safe ? `<div style=\"margin-top:10px\">🛡️ Safe to spend: <b>${esc(money(safe))}</b> / day</div>` : ''}\n    <div class=\"chips\" style=\"margin-top:12px\"><span class=\"chip\">🧾 ${month.length}</span></div>\n  </div>`;\n  if (isCur) html += `<div class=\"grid3\" style=\"margin-bottom:16px\">\n    <div class=\"tile\"><span>☀️ Today</span><b>${esc(short(today))}</b></div>\n    <div class=\"tile\"><span>📅 This week</span><b>${esc(short(week))}</b></div>\n    <div class=\"tile\"><span>📈 Daily avg</span><b>${esc(short(spent / elapsed))}</b></div></div>`;\n  html += '<div class=\"cols\"><div>';\n  if (alerts.length) html += `<div class=\"card\"><h3><span>⚠️ Budget alerts</span></h3>${alerts.map(x =>\n    `<div class=\"row\" onclick=\"go('budgets')\">${icoHTML(x.b.category ? cat(x.b.category) : { icon: '🎯', color: '#10B981' }, 34)}<div class=\"main\"><div class=\"t\">${esc(x.b.category || 'Overall')} · ${esc(periodLabel(x.b))}</div></div>\n     <b style=\"color:${levelColor(x.s.level)}\">${Math.round(x.s.ratio * 100)}%</b></div>`).join('')}</div>`;\n  if (byCat.length) html += `<div class=\"card\"><h3>Where it went <small>${byCat.length} categories</small></h3>\n    ${donut(byCat.map(([k, v]) => ({ value: v, color: cat(k).color })), spent, 'Spent')}\n    ${byCat.map(([k, v]) => catBar(k, v, spent, exp.filter(t => t.category === k).length)).join('')}</div>`;\n  html += '</div><div>';\n  html += `<div class=\"card\"><h3>Recent <small>${month.length ? '' : ''}</small></h3>${month.length\n    ? month.sort((a, b) => b.d - a.d).slice(0, 8).map(txRow).join('')\n    : `<div class=\"empty\"><div class=\"e\">🧾</div>No transactions this month yet.<br><span class=\"small\">Bank SMS from your iPhone Shortcut appear here automatically.</span></div>`}</div>`;\n  html += '</div></div>';\n  return html;\n}\nfunction groupSum(list, fn) {\n  const m = {}; list.forEach(t => { const k = fn(t); m[k] = (m[k] || 0) + t.amount; });\n  return Object.entries(m).sort((a, b) => b[1] - a[1]);\n}\nfunction catBar(name, v, total, count) {\n  const c = cat(name), pct = total ? v / total : 0;\n  return `<div class=\"row\" onclick=\"S.tx.cat='${esc(name)}';go('transactions')\">${icoHTML(c, 36)}<div class=\"main\">\n    <div style=\"display:flex;justify-content:space-between\"><span class=\"t\">${esc(c.name)}</span><span class=\"amt\">${esc(money(v))}</span></div>\n    <div class=\"progress\"><i style=\"width:${Math.max(3, pct * 100)}%;background:${c.color}\"></i></div>\n    <div class=\"s\" style=\"display:flex;justify-content:space-between\"><span>${count} transaction${count === 1 ? '' : 's'}</span><span>${Math.round(pct * 100)}%</span></div></div></div>`;\n}\n\n// ---------- Transactions ----------\nfunction viewTransactions() {\n  const f = S.tx, all = txs();\n  const cats = [...new Set(all.map(t => t.category))], banks = [...new Set(all.map(t => t.bank).filter(Boolean))].sort();\n  const list = all.filter(t => (!f.cat || t.category === f.cat) && (!f.bank || t.bank === f.bank)\n    && (!f.from || t.d >= new Date(f.from)) && (!f.to || t.d < new Date(new Date(f.to).getTime() + 864e5))\n    && (!f.q || [t.merchant, t.note, t.raw, t.bank, t.category].join(' ').toLowerCase().includes(f.q.toLowerCase())))\n    .sort((a, b) => b.d - a.d);\n  const groups = {}; list.forEach(t => { const k = t.d.toDateString(); (groups[k] = groups[k] || []).push(t); });\n  const today = new Date(), yest = new Date(Date.now() - 864e5);\n  let html = `<div class=\"card\" style=\"padding:14px\">\n    <input class=\"f\" placeholder=\"🔍  Merchant, bank, note or SMS text\" value=\"${esc(f.q)}\" oninput=\"S.tx.q=this.value;clearTimeout(window._q);window._q=setTimeout(render,250)\">\n    <div class=\"scrollx\" style=\"margin-top:10px\">\n      <button class=\"chip ${!f.cat ? 'on' : ''}\" onclick=\"S.tx.cat='';render()\">All</button>\n      ${cats.map(c => `<button class=\"chip ${f.cat === c ? 'on' : ''}\" onclick=\"S.tx.cat='${esc(c)}';render()\">${cat(c).icon} ${esc(cat(c).short)}</button>`).join('')}\n    </div>\n    <div class=\"filters\">\n      <select class=\"f\" onchange=\"S.tx.bank=this.value;render()\"><option value=\"\">All banks</option>${banks.map(b => `<option ${f.bank === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>\n      <input class=\"f\" type=\"date\" value=\"${f.from}\" onchange=\"S.tx.from=this.value;render()\" title=\"From\">\n      <input class=\"f\" type=\"date\" value=\"${f.to}\" onchange=\"S.tx.to=this.value;render()\" title=\"To\">\n    </div>\n    ${(f.cat || f.bank || f.from || f.to || f.q) ? `<div class=\"small muted\" style=\"margin-top:10px;display:flex;justify-content:space-between\">\n      <span>${list.length} results · spent ${esc(money(sum(mainCur(list).filter(t => t.type === 'expense'))))}</span>\n      <a href=\"#\" onclick=\"S.tx={q:'',cat:'',bank:'',from:'',to:''};render();return false\" style=\"color:var(--em)\">Clear</a></div>` : ''}\n  </div>`;\n  if (!list.length) return html + `<div class=\"card empty\"><div class=\"e\">🧾</div>No transactions${f.q || f.cat ? ' match' : ' yet'}.</div>`;\n  Object.entries(groups).forEach(([k, items]) => {\n    const d = new Date(k), spent = sum(mainCur(items).filter(t => t.type === 'expense'));\n    const label = sameDay(d, today) ? 'Today' : sameDay(d, yest) ? 'Yesterday' : fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' });\n    html += `<div class=\"dayhdr\"><span>${label}</span><span>${spent ? esc(money(spent)) : ''}</span></div><div class=\"card\" style=\"padding:4px 14px\">${items.map(txRow).join('')}</div>`;\n  });\n  return html;\n}\n\n// ---------- Insights ----------\nfunction insInterval() {\n  const I = S.ins, a = I.anchor;\n  if (I.scope === 'year') return { s: new Date(a.getFullYear(), 0, 1), e: new Date(a.getFullYear() + 1, 0, 1) };\n  if (I.scope === 'custom') {\n    const s = I.from ? new Date(I.from) : new Date(Date.now() - 29 * 864e5), e = I.to ? new Date(I.to) : new Date();\n    s.setHours(0, 0, 0, 0); e.setHours(0, 0, 0, 0); e.setDate(e.getDate() + 1); return { s, e };\n  }\n  return { s: firstOfMonth(a), e: addMonths(a, 1) };\n}\nfunction viewInsights() {\n  const I = S.ins, all = mainCur(txs()).filter(t => (!I.cat || t.category === I.cat) && (!I.bank || t.bank === I.bank));\n  const iv = insInterval(), now = new Date(), isCur = now >= iv.s && now < iv.e;\n  const len = iv.e - iv.s;\n  const prev = I.scope === 'month' ? { s: addMonths(iv.s, -1), e: iv.s } : I.scope === 'year' ? { s: new Date(iv.s.getFullYear() - 1, 0, 1), e: iv.s } : { s: new Date(iv.s - len), e: iv.s };\n  const cur = all.filter(t => inRange(t, iv.s, iv.e)), exp = cur.filter(t => t.type === 'expense');\n  const spent = sum(exp), income = sum(cur.filter(t => t.type === 'income')), net = income - spent;\n  const elapsedMs = isCur ? now - iv.s : len;\n  const prevSpent = sum(all.filter(t => t.type === 'expense' && inRange(t, prev.s, new Date(prev.s.getTime() + Math.min(elapsedMs, prev.e - prev.s)))));\n  const change = prevSpent ? (spent - prevSpent) / prevSpent : null;\n  const days = Math.max(1, Math.ceil(elapsedMs / 864e5));\n  const cats = [...new Set(txs().map(t => t.category))], banks = [...new Set(txs().map(t => t.bank).filter(Boolean))].sort();\n  const title = I.scope === 'month' ? iv.s.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : I.scope === 'year' ? iv.s.getFullYear() : '';\n\n  let html = `<div class=\"seg\">${['month', 'year', 'custom'].map(x => `<button class=\"${I.scope === x ? 'on' : ''}\" onclick=\"S.ins.scope='${x}';render()\">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>`;\n  html += I.scope === 'custom'\n    ? `<div class=\"grid2\" style=\"margin:12px 0\"><input class=\"f\" type=\"date\" value=\"${I.from}\" onchange=\"S.ins.from=this.value;render()\"><input class=\"f\" type=\"date\" value=\"${I.to}\" onchange=\"S.ins.to=this.value;render()\"></div>`\n    : `<div class=\"switcher\"><button onclick=\"shiftIns(-1)\">‹</button><b>${title}</b><button ${isCur ? 'disabled' : ''} onclick=\"shiftIns(1)\">›</button></div>`;\n  html += `<div class=\"grid2\" style=\"margin-bottom:16px\">\n    <select class=\"f\" onchange=\"S.ins.cat=this.value;render()\"><option value=\"\">All categories</option>${cats.map(c => `<option value=\"${esc(c)}\" ${I.cat === c ? 'selected' : ''}>${cat(c).icon} ${esc(c)}</option>`).join('')}</select>\n    <select class=\"f\" onchange=\"S.ins.bank=this.value;render()\"><option value=\"\">All banks</option>${banks.map(b => `<option ${I.bank === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></div>`;\n  html += `<div class=\"cols\"><div><div class=\"card\"><div style=\"display:flex;justify-content:space-between;align-items:flex-start\">\n      <div><div class=\"muted small\">Net</div><div style=\"font-size:32px;font-weight:800\" class=\"${net >= 0 ? 'pos' : 'neg'}\">${net >= 0 ? '+' : '−'}${esc(money(Math.abs(net)))}</div></div>\n      ${change !== null ? `<span class=\"pill\" style=\"color:${change > 0.05 ? 'var(--danger)' : 'var(--em)'}\">${change >= 0 ? '↗ +' : '↘ −'}${Math.min(999, Math.round(Math.abs(change) * 100))}% spend</span>` : ''}</div>\n    <div class=\"grid2\" style=\"margin-top:14px\">\n      <div class=\"tile\"><span>↙ Income</span><b class=\"pos\">${esc(money(income))}</b></div>\n      <div class=\"tile\"><span>↗ Spent</span><b>${esc(money(spent))}</b></div>\n      <div class=\"tile\"><span>📅 Per day</span><b>${esc(money(spent / days))}</b></div>\n      <div class=\"tile\"><span>🧾 Transactions</span><b>${cur.length}</b></div></div>\n    ${change !== null ? `<div class=\"tiny muted\" style=\"margin-top:10px\">Spending is ${change >= 0 ? 'up' : 'down'} ${Math.min(999, Math.round(Math.abs(change) * 100))}% vs the same point of the previous ${I.scope === 'custom' ? 'period' : I.scope}.</div>` : ''}</div>`;\n\n  // Trend chart\n  if (I.scope === 'month') {\n    const run = (s, e, upTo) => { const by = {}; all.filter(t => t.type === 'expense' && inRange(t, s, e)).forEach(t => by[t.d.getDate()] = (by[t.d.getDate()] || 0) + t.amount);\n      let tot = 0; return Array.from({ length: upTo }, (_, i) => (tot += by[i + 1] || 0)); };\n    const dThis = isCur ? now.getDate() : new Date(iv.s.getFullYear(), iv.s.getMonth() + 1, 0).getDate();\n    const thisRun = run(iv.s, iv.e, dThis), lastRun = run(prev.s, prev.e, new Date(prev.s.getFullYear(), prev.s.getMonth() + 1, 0).getDate());\n    const atSame = lastRun[Math.min(dThis, lastRun.length) - 1] || 0, tot = thisRun[thisRun.length - 1] || 0;\n    html += `<div class=\"card\"><h3>Spending pace</h3><div class=\"small muted\" style=\"margin-bottom:8px\">${esc(money(tot))} by day ${dThis}${atSame ? ` — ${tot <= atSame ? 'less' : 'more'} than ${esc(money(atSame))} at this point last month.` : '.'}</div>\n      ${paceChart(thisRun, lastRun)}<div class=\"legend\"><span><i style=\"background:var(--em2)\"></i>This month</span><span><i style=\"background:var(--muted)\"></i>Last month (dashed)</span></div></div>`;\n  } else if (I.scope === 'year') {\n    const items = Array.from({ length: 12 }, (_, i) => { const s = new Date(iv.s.getFullYear(), i, 1), e = new Date(iv.s.getFullYear(), i + 1, 1);\n      const list = all.filter(t => inRange(t, s, e)); return { label: s.toLocaleDateString('en-GB', { month: 'short' }), value: sum(list.filter(t => t.type === 'expense')), dot: sum(list.filter(t => t.type === 'income')) || 0 }; });\n    const active = items.filter(i => i.value); const avg = active.length ? sum(active.map(i => ({ amount: i.value }))) / active.length : 0;\n    html += `<div class=\"card\"><h3>Month by month <small>avg ${esc(short(avg))}</small></h3>${bars(items, { avg, labelEvery: 1 })}\n      <div class=\"legend\"><span><i style=\"background:var(--em2)\"></i>Spent</span><span><i style=\"background:var(--blue)\"></i>Income</span><span><i style=\"background:var(--muted)\"></i>Average</span></div></div>`;\n  } else {\n    const items = []; for (let d = new Date(iv.s); d < iv.e && items.length < 400; d.setDate(d.getDate() + 1)) {\n      const s = new Date(d), e = new Date(d.getTime() + 864e5); items.push({ label: fmtDate(s, { day: 'numeric', month: 'short' }), value: sum(exp.filter(t => inRange(t, s, e))) }); }\n    html += `<div class=\"card\"><h3>Daily spending <small>${items.length} days</small></h3>${bars(items, { labelEvery: Math.max(1, Math.ceil(items.length / 6)) })}</div>`;\n  }\n  html += '</div><div>';\n\n  // Breakdown\n  const keyFn = { category: t => t.category, merchant: t => hasMerchant(t) ? t.merchant : 'Unknown', bank: t => t.bank || 'Not set', weekday: t => t.d.toLocaleDateString('en-GB', { weekday: 'long' }) }[I.breakdown];\n  const groups = groupSum(exp, keyFn).slice(0, I.breakdown === 'merchant' ? 10 : 50);\n  html += `<div class=\"card\"><h3>Breakdown</h3><div class=\"seg\" style=\"margin-bottom:12px\">${['category', 'merchant', 'bank', 'weekday'].map(x =>\n    `<button class=\"${I.breakdown === x ? 'on' : ''}\" onclick=\"S.ins.breakdown='${x}';render()\">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>\n    ${I.breakdown === 'category' && groups.length ? donut(groups.map(([k, v]) => ({ value: v, color: cat(k).color })), spent, 'Spent') : ''}\n    ${groups.length ? groups.map(([k, v]) => { const c = I.breakdown === 'category' ? cat(k) : { name: k, icon: I.breakdown === 'bank' ? '🏦' : I.breakdown === 'weekday' ? '📅' : '🏪', color: '#3B82F6' };\n      const pct = spent ? v / spent : 0, n = exp.filter(t => keyFn(t) === k).length;\n      return `<div class=\"row\" ${I.breakdown === 'category' ? `onclick=\"S.tx.cat='${esc(k)}';go('transactions')\"` : ''}>${icoHTML(c, 36)}<div class=\"main\">\n        <div style=\"display:flex;justify-content:space-between\"><span class=\"t\">${esc(k)}</span><span class=\"amt\">${esc(money(v))}</span></div>\n        <div class=\"progress\"><i style=\"width:${Math.max(3, pct * 100)}%;background:${c.color}\"></i></div>\n        <div class=\"s\" style=\"display:flex;justify-content:space-between\"><span>${n} transaction${n === 1 ? '' : 's'}</span><span>${Math.round(pct * 100)}%</span></div></div></div>`; }).join('')\n      : '<div class=\"empty\">No spending in this period.</div>'}</div>`;\n\n  // Monthly summary\n  const months = {}; all.forEach(t => { const k = firstOfMonth(t.d).getTime(); const m = months[k] = months[k] || { s: 0, i: 0, n: 0 }; m.n++; t.type === 'income' ? m.i += t.amount : m.s += t.amount; });\n  const ms = Object.entries(months).sort((a, b) => b[0] - a[0]);\n  html += `<div class=\"card\"><h3>Monthly summary <small>Net</small></h3>${ms.length ? ms.map(([k, m]) => { const d = new Date(Number(k)), n = m.i - m.s;\n    return `<div class=\"row\" onclick=\"S.ins.scope='month';S.ins.anchor=new Date(${k});render()\"><div class=\"ico\" style=\"background:var(--emSoft);flex-direction:column;font-size:11px;font-weight:700;color:var(--em)\">${d.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}<span style=\"color:var(--text);font-size:11px\">${String(d.getFullYear()).slice(2)}</span></div>\n      <div class=\"main\"><div class=\"t\">${d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div><div class=\"s\">Spent ${esc(money(m.s))} · In ${esc(money(m.i))}</div></div>\n      <div class=\"amt ${n >= 0 ? 'pos' : 'neg'}\">${n >= 0 ? '+' : '−'}${esc(money(Math.abs(n)))}</div></div>`; }).join('') : '<div class=\"empty\">Months appear as transactions are recorded.</div>'}</div>`;\n  return html + '</div></div>';\n}\nfunction shiftIns(n) { const a = S.ins.anchor; S.ins.anchor = S.ins.scope === 'year' ? new Date(a.getFullYear() + n, 0, 1) : addMonths(a, n); render(); }\n\n// ---------- Budgets ----------\nfunction viewBudgets() {\n  const B = S.bud, budgets = S.data.budgets || [];\n  if (!budgets.length) return `<div class=\"card empty\"><div class=\"e\">🎯</div><b>Set your first budget</b><p class=\"small\">Overall or per category — daily, weekly, monthly, yearly or a custom date range. You're alerted at your warning level and when it's used up.</p>\n    <button class=\"btn p\" onclick=\"editBudget()\">Add budget</button></div>`;\n  const which = B.window;\n  const list = budgets.map(b => ({ b, s: budgetStatus(b, which), p: budgetStatus(b, 'previous') }))\n    .filter(x => (!B.period || x.b.period === B.period) && (!B.status || x.s.level === B.status)).sort((a, b) => b.s.ratio - a.s.ratio);\n  const basis = list.some(x => !x.b.category) ? list.filter(x => !x.b.category) : list;\n  const budgeted = basis.reduce((a, x) => a + Number(x.b.limit), 0), spent = basis.reduce((a, x) => a + x.s.spent, 0);\n  const ratio = budgeted ? spent / budgeted : 0, color = ratio >= 1 ? 'var(--danger)' : ratio >= 0.8 ? 'var(--warn)' : 'var(--em2)';\n  const periods = [...new Set(budgets.map(b => b.period))];\n  let html = `<div class=\"seg\">${[['current', 'This period'], ['previous', 'Previous period']].map(([k, l]) => `<button class=\"${which === k ? 'on' : ''}\" onclick=\"S.bud.window='${k}';render()\">${l}</button>`).join('')}</div>\n    <div class=\"scrollx\" style=\"margin:12px 0 16px\">\n      <button class=\"chip ${!B.period ? 'on' : ''}\" onclick=\"S.bud.period='';render()\">All</button>\n      ${periods.map(p => `<button class=\"chip ${B.period === p ? 'on' : ''}\" onclick=\"S.bud.period='${p}';render()\">${periodLabel({ period: p })}</button>`).join('')}\n      <span style=\"width:1px;background:var(--stroke)\"></span>\n      ${[['over', '⚠️ Over'], ['warn', '● Near limit'], ['ok', '✓ On track']].map(([k, l]) => `<button class=\"chip ${B.status === k ? 'on' : ''}\" onclick=\"S.bud.status=S.bud.status==='${k}'?'':'${k}';render()\">${l}</button>`).join('')}\n    </div>\n    <div class=\"cols\"><div><div class=\"card\"><div style=\"display:flex;gap:16px;align-items:center\">${ring(ratio, color)}\n      <div><div class=\"muted small\">${which === 'current' ? 'Budget vs actual' : 'Previous period'}</div><div style=\"font-size:24px;font-weight:800\">${esc(money(spent))}</div>\n      <div class=\"small muted\">of ${esc(money(budgeted))} budgeted</div></div></div>\n      <div class=\"grid2\" style=\"margin-top:14px\">\n        <div class=\"tile\"><span>${budgeted - spent >= 0 ? 'Remaining' : 'Over by'}</span><b class=\"${budgeted - spent >= 0 ? 'pos' : 'neg'}\">${esc(money(Math.abs(budgeted - spent)))}</b></div>\n        <div class=\"tile\"><span>Budgets</span><b>${list.length}</b></div>\n        <div class=\"tile\"><span>Near limit</span><b class=\"${list.some(x => x.s.level === 'warn') ? 'warn' : ''}\">${list.filter(x => x.s.level === 'warn').length}</b></div>\n        <div class=\"tile\"><span>Over</span><b class=\"${list.some(x => x.s.level === 'over') ? 'neg' : ''}\">${list.filter(x => x.s.level === 'over').length}</b></div></div></div>`;\n  const chartItems = (list.filter(x => x.b.category).length ? list.filter(x => x.b.category) : list).slice(0, 8)\n    .map(x => ({ label: x.b.category ? cat(x.b.category).short : 'Overall', value: Number(x.b.limit), value2: x.s.spent, color: levelColor(x.s.level) }));\n  if (chartItems.length) html += `<div class=\"card\"><h3>Budget vs actual <small>${which === 'current' ? 'This period' : 'Previous'}</small></h3>${bars(chartItems, { pair: true })}\n    <div class=\"legend\"><span><i style=\"background:var(--muted);opacity:.4\"></i>Budget</span><span><i style=\"background:var(--em2)\"></i>Actual</span></div></div>`;\n  html += `</div><div><div class=\"card\"><h3>Budgets <button class=\"btn p\" style=\"padding:7px 12px\" onclick=\"editBudget()\">+ Add</button></h3>${list.length ? list.map(x => {\n    const c = x.b.category ? cat(x.b.category) : { name: 'Overall', icon: '🎯', color: '#10B981' }; const d = x.p.spent ? (x.s.spent - x.p.spent) / x.p.spent : null;\n    const timeLeft = (() => { const ms = x.s.iv.e - Date.now(); if (ms <= 0) return 'Ended'; if (x.s.iv.s > Date.now()) return 'Not started'; const dd = Math.ceil(ms / 864e5); return dd <= 1 ? 'Resets tomorrow' : dd + ' days left'; })();\n    return `<div class=\"row\" onclick=\"editBudget('${x.b.id}')\">${icoHTML(c, 40)}<div class=\"main\">\n      <div style=\"display:flex;justify-content:space-between;gap:8px\"><span class=\"t\">${esc(x.b.category ? c.short : 'Overall')} <span class=\"pill tiny\">${esc(periodLabel(x.b))}</span></span>\n        <span class=\"amt\">${esc(short(x.s.spent))} / ${Number(x.b.limit).toLocaleString()}</span></div>\n      <div class=\"progress\"><i style=\"width:${Math.max(3, Math.min(100, x.s.ratio * 100))}%;background:${levelColor(x.s.level)}\"></i></div>\n      <div class=\"s\" style=\"display:flex;justify-content:space-between;gap:8px\"><span style=\"color:${x.s.level === 'ok' ? 'inherit' : levelColor(x.s.level)}\">${x.s.left >= 0 ? esc(short(x.s.left)) + ' left' : 'Over by ' + esc(short(-x.s.left))}</span>\n        <span>${which === 'current' && d !== null ? `<span style=\"color:${d > 0.05 ? 'var(--danger)' : 'var(--em)'}\">${d >= 0 ? '▲' : '▼'} ${Math.min(999, Math.round(Math.abs(d) * 100))}% vs last</span> · ` : ''}${timeLeft}</span></div></div></div>`; }).join('')\n    : '<div class=\"empty\">No budgets match the filters.</div>'}</div></div></div>`;\n  return html;\n}\n\n// ---------- Settings ----------\nfunction viewSettings() {\n  const url = S.data.url || '(deploy the web app to get its URL)';\n  const curs = ['BHD', 'KWD', 'SAR', 'AED', 'QAR', 'OMR', 'USD', 'EUR', 'GBP', 'INR', 'PKR'];\n  return `<div class=\"cols\"><div>\n  <div class=\"card\"><h3>Preferences</h3><label class=\"l\">Main currency</label>\n    <select class=\"f\" onchange=\"setCurrency(this.value)\">${curs.map(c => `<option ${S.data.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>\n  <div class=\"card\"><h3>Categories <button class=\"btn p\" style=\"padding:7px 12px\" onclick=\"newCategory()\">+ Add</button></h3>\n    ${(S.data.categories || []).length ? S.data.categories.map(c => `<div class=\"row\" style=\"cursor:default\">${icoHTML({ icon: c.icon, color: c.color }, 36)}<div class=\"main\"><div class=\"t\">${esc(c.name)}</div></div>\n      <button class=\"btn d\" onclick=\"delCategory('${esc(c.name)}')\">Delete</button></div>`).join('') : '<div class=\"small muted\">Built-in categories are always available. Add your own here.</div>'}</div>\n  <div class=\"card\"><h3>Data</h3><div class=\"small muted\" style=\"margin-bottom:10px\">Everything lives in your Google Sheet (tabs: Transactions, Budgets, Categories).</div>\n    <button class=\"btn\" onclick=\"exportCsv()\">⬇️ Export CSV</button> <button class=\"btn\" onclick=\"load()\">↻ Refresh</button></div>\n  </div><div>\n  <div class=\"card\"><h3>iPhone Shortcut</h3>\n    <div class=\"small muted\">Action: <b>Get Contents of URL</b> · Method <b>POST</b> · Request Body <b>JSON</b></div>\n    <label class=\"l\">URL</label><div class=\"code\">${esc(url)}</div>\n    <label class=\"l\">JSON fields (bank SMS)</label>\n    <div class=\"code\">k = ${esc(KEY)}<br>text = Shortcut Input › Message<br>sender = Shortcut Input › Sender<br>bank = (optional label, e.g. KFH)<br>recordAs = expense | auto</div>\n    <label class=\"l\">JSON fields (Apple Pay / Wallet)</label>\n    <div class=\"code\">k = ${esc(KEY)}<br>kind = wallet<br>amount = Shortcut Input › Amount<br>merchant = Shortcut Input › Merchant<br>card = Shortcut Input › Name</div>\n    <div class=\"tiny muted\" style=\"margin-top:10px\">Keep this key private — anyone with it can add entries.</div></div>\n  </div></div>`;\n}\nasync function setCurrency(c) { await call('api_setCurrency', c); S.data.currency = c; toast('Main currency: ' + c); render(); }\nfunction exportCsv() {\n  const cols = ['date', 'type', 'category', 'merchant', 'amount', 'currency', 'bank', 'account', 'source', 'note', 'raw'];\n  const csv = [cols.join(',')].concat(S.data.transactions.map(t => cols.map(c => `\"${String(t[c] ?? '').replace(/\"/g, '\"\"')}\"`).join(','))).join('\\n');\n  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'pocket-pulse.csv'; a.click();\n}\n\n// ---------- Modals ----------\nfunction openModal(html) { document.getElementById('sheet').innerHTML = html; document.getElementById('modal').classList.add('on'); }\nfunction closeModal() { document.getElementById('modal').classList.remove('on'); }\ndocument.getElementById('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });\ndocument.getElementById('addBtn').onclick = () => {\n  if (S.tab === 'budgets') return editBudget();\n  openModal(`<h2>Add <button class=\"close\" onclick=\"closeModal()\">✕</button></h2>\n    <div class=\"grid2\" style=\"margin-top:12px\"><button class=\"btn\" style=\"padding:18px\" onclick=\"editTx()\">✍️<br>Add manually</button>\n    <button class=\"btn\" style=\"padding:18px\" onclick=\"pasteSms()\">📋<br>Paste bank SMS</button></div>`);\n};\n\nlet F = null;\nfunction editTx(id) {\n  const t = id ? S.data.transactions.find(x => x.id === id) : null;\n  F = t ? Object.assign({}, t, { date: localInput(new Date(t.date)), amount: Number(t.amount).toFixed(dec(t.currency)) })\n        : { type: 'expense', amount: '', currency: S.data.currency, category: 'Other', merchant: '', bank: '', account: '', note: '', date: localInput(new Date()), source: 'manual', raw: '', photo: '' };\n  if (F.merchant === 'Unknown') F.merchant = '';\n  F.remember = true;\n  drawEdit();\n}\nfunction localInput(d) { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }\nfunction drawEdit() {\n  const cats = allCats().filter(c => F.type === 'income' || c.name !== 'Income');\n  openModal(`<h2>${F.id ? 'Edit' : F.type === 'income' ? 'New income' : 'New expense'} <button class=\"close\" onclick=\"closeModal()\">✕</button></h2>\n    ${F.id ? '' : `<button class=\"btn\" style=\"width:100%;margin-top:8px\" onclick=\"pasteSms(true)\">📋 Fill from a bank SMS</button>`}\n    <div class=\"seg\" style=\"margin-top:14px\">${['expense', 'income'].map(x => `<button class=\"${F.type === x ? 'on' : ''}\" onclick=\"F.type='${x}';drawEdit()\">${x === 'expense' ? 'Expense' : 'Income'}</button>`).join('')}</div>\n    <div class=\"amount\"><select class=\"f\" style=\"width:auto\" onchange=\"F.currency=this.value\">${['BHD', 'KWD', 'SAR', 'AED', 'QAR', 'OMR', 'USD', 'EUR', 'GBP', 'INR'].map(c => `<option ${F.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>\n      <input id=\"amt\" inputmode=\"decimal\" placeholder=\"0\" value=\"${F.amount}\" oninput=\"F.amount=this.value\" class=\"${F.type === 'income' ? 'pos' : ''}\"></div>\n    <label class=\"l\">Category</label><div class=\"catgrid\">${cats.map(c => `<button class=\"cat ${F.category === c.name ? 'on' : ''}\" onclick=\"F.category='${esc(c.name)}';drawEdit()\">${icoHTML(c)}${esc(c.short)}</button>`).join('')}\n      <button class=\"cat\" onclick=\"newCategory(true)\"><div class=\"ico\" style=\"border:1.5px dashed var(--em2);color:var(--em)\">＋</div>New</button></div>\n    <label class=\"l\">Merchant (optional)</label><input class=\"f\" value=\"${esc(F.merchant)}\" oninput=\"F.merchant=this.value\">\n    <div class=\"grid2\"><div><label class=\"l\">Bank / account</label><input class=\"f\" value=\"${esc(F.bank)}\" oninput=\"F.bank=this.value\"></div>\n      <div><label class=\"l\">Card last 4</label><input class=\"f\" inputmode=\"numeric\" maxlength=\"4\" value=\"${esc(F.account)}\" oninput=\"F.account=this.value\"></div></div>\n    <label class=\"l\">Date & time</label><input class=\"f\" type=\"datetime-local\" value=\"${F.date}\" onchange=\"F.date=this.value\">\n    <label class=\"l\">Note</label><textarea class=\"f\" rows=\"2\" oninput=\"F.note=this.value\">${esc(F.note)}</textarea>\n    <label class=\"l\">Attachment</label>${F.photo ? `<div style=\"display:flex;gap:10px;align-items:center\"><a class=\"btn\" href=\"${esc(F.photo)}\" target=\"_blank\">📎 View photo</a><button class=\"btn d\" onclick=\"F.photo='';drawEdit()\">Remove</button></div>`\n      : `<input class=\"f\" type=\"file\" accept=\"image/*\" onchange=\"uploadPhoto(this.files[0])\">`}\n    ${F.merchant && F.type === 'expense' ? `<label class=\"small\" style=\"display:flex;gap:8px;align-items:center;margin-top:12px\"><input type=\"checkbox\" ${F.remember ? 'checked' : ''} onchange=\"F.remember=this.checked\"> Always use this category for “${esc(F.merchant)}”</label>` : ''}\n    ${F.raw ? `<label class=\"l\">Original message</label><div class=\"raw\">${esc(F.raw)}</div>` : ''}\n    <div class=\"btns\">${F.id ? `<button class=\"btn d\" onclick=\"delTx()\">Delete</button>` : ''}<button class=\"btn p\" id=\"saveBtn\" onclick=\"saveTx()\">Save</button></div>`);\n  if (!F.id && !F.amount) setTimeout(() => document.getElementById('amt').focus(), 50);\n}\nasync function uploadPhoto(file) {\n  if (!file) return;\n  toast('Uploading…');\n  const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(file); });\n  try { F.photo = await call('api_uploadPhoto', b64, file.type, file.name); toast('Photo attached'); drawEdit(); } catch (e) { toast(e.message || 'Upload failed'); }\n}\nasync function saveTx() {\n  const btn = document.getElementById('saveBtn'); btn.disabled = true; btn.textContent = 'Saving…';\n  try {\n    const e = Object.assign({}, F, { date: new Date(F.date).toISOString(), rememberCategory: F.remember });\n    await call('api_save', e); closeModal(); toast(F.id ? 'Saved' : 'Recorded'); await load(true);\n  } catch (err) { btn.disabled = false; btn.textContent = 'Save'; toast(err.message || 'Could not save'); }\n}\nasync function delTx() { if (!confirm('Delete this transaction?')) return; await call('api_delete', F.id); closeModal(); toast('Deleted'); load(true); }\n\nfunction pasteSms(intoForm) {\n  openModal(`<h2>Paste bank SMS <button class=\"close\" onclick=\"closeModal()\">✕</button></h2>\n    <div class=\"small muted\">Copy the message (long-press ▸ Copy) and paste it below.</div>\n    <textarea id=\"smsText\" class=\"f\" rows=\"5\" style=\"margin-top:10px\" placeholder=\"BHD 2.600 has been debited from your account…\" oninput=\"clearTimeout(window._p);window._p=setTimeout(previewSms,400)\"></textarea>\n    <div id=\"smsPreview\" style=\"margin-top:12px\"></div>\n    <div class=\"btns\"><button class=\"btn\" onclick=\"closeModal()\">Cancel</button><button class=\"btn p\" id=\"smsGo\" disabled onclick=\"${intoForm ? 'smsToForm()' : 'recordSms()'}\">${intoForm ? 'Fill form' : 'Record'}</button></div>`);\n  if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(t => { if (t) { document.getElementById('smsText').value = t; previewSms(); } }).catch(() => {});\n}\nlet P = null;\nasync function previewSms() {\n  const text = document.getElementById('smsText').value.trim(), box = document.getElementById('smsPreview');\n  if (!text) { box.innerHTML = ''; return; }\n  P = await call('api_parse', text);\n  document.getElementById('smsGo').disabled = !P;\n  if (!P) { box.innerHTML = '<div class=\"small muted\">No transaction found (OTPs, promotions and reminders are ignored).</div>'; return; }\n  const c = cat(P.category);\n  box.innerHTML = `<div class=\"card\" style=\"margin:0\"><div class=\"row\" style=\"cursor:default\">${icoHTML(c)}<div class=\"main\"><div class=\"t\">${esc(c.name)}</div>\n    <div class=\"s\">${esc([P.merchant, P.bank, P.account ? '••' + P.account : ''].filter(Boolean).join(' · ') || 'Merchant not recognised')}</div></div>\n    <div class=\"amt ${P.isIncome ? 'pos' : ''}\">${P.isIncome ? '+' : '−'}${esc(money(P.amount, P.currency))}</div></div></div>`;\n}\nasync function recordSms() {\n  const r = await call('api_logSms', document.getElementById('smsText').value);\n  closeModal(); toast(r.summary || r.status); load(true);\n}\nfunction smsToForm() {\n  const text = document.getElementById('smsText').value;\n  F = Object.assign(F || {}, { type: P.isIncome ? 'income' : 'expense', amount: P.amount, currency: P.currency, category: P.category,\n    merchant: P.merchant || '', bank: P.bank || '', account: P.account || '', raw: text, source: 'sms' });\n  drawEdit();\n}\n\nlet BF = null;\nfunction editBudget(id) {\n  const b = id ? S.data.budgets.find(x => x.id === id) : null;\n  BF = b ? Object.assign({}, b) : { category: '', period: 'monthly', limit: '', warnAt: 0.8, start: '', end: '' };\n  drawBudget();\n}\nfunction drawBudget() {\n  const cats = allCats().filter(c => c.name !== 'Income');\n  const iso = d => d ? new Date(d).toISOString().slice(0, 10) : '';\n  openModal(`<h2>${BF.id ? 'Edit budget' : 'New budget'} <button class=\"close\" onclick=\"closeModal()\">✕</button></h2>\n    <div class=\"amount\"><span class=\"muted\" style=\"font-size:18px;font-weight:700\">${esc(S.data.currency)}</span><input inputmode=\"decimal\" placeholder=\"Limit\" value=\"${BF.limit}\" oninput=\"BF.limit=this.value\" style=\"width:200px\"></div>\n    <label class=\"l\">Period</label><div class=\"seg\">${[['daily', 'Day'], ['weekly', 'Week'], ['monthly', 'Month'], ['yearly', 'Year'], ['custom', 'Custom']].map(([k, l]) =>\n      `<button class=\"${BF.period === k ? 'on' : ''}\" onclick=\"BF.period='${k}';drawBudget()\">${l}</button>`).join('')}</div>\n    ${BF.period === 'custom' ? `<div class=\"grid2\"><div><label class=\"l\">From</label><input class=\"f\" type=\"date\" value=\"${iso(BF.start)}\" onchange=\"BF.start=this.value\"></div>\n      <div><label class=\"l\">To</label><input class=\"f\" type=\"date\" value=\"${iso(BF.end)}\" onchange=\"BF.end=this.value\"></div></div>` : ''}\n    <label class=\"l\">Applies to</label><select class=\"f\" onchange=\"BF.category=this.value\"><option value=\"\">🎯 Overall (all spending)</option>\n      ${cats.map(c => `<option value=\"${esc(c.name)}\" ${BF.category === c.name ? 'selected' : ''}>${c.icon} ${esc(c.name)}</option>`).join('')}</select>\n    <label class=\"l\">Warn me at ${Math.round(BF.warnAt * 100)}%</label><input type=\"range\" min=\"0.5\" max=\"0.95\" step=\"0.05\" value=\"${BF.warnAt}\" style=\"width:100%\" oninput=\"BF.warnAt=Number(this.value);this.previousElementSibling.textContent='Warn me at '+Math.round(BF.warnAt*100)+'%'\">\n    <div class=\"btns\">${BF.id ? `<button class=\"btn d\" onclick=\"delBudget()\">Delete</button>` : ''}<button class=\"btn p\" onclick=\"saveBudget()\">Save</button></div>`);\n}\nasync function saveBudget() {\n  if (BF.period === 'custom' && (!BF.start || !BF.end)) return toast('Pick the start and end dates');\n  try { await call('api_saveBudget', BF); closeModal(); toast('Budget saved'); load(true); } catch (e) { toast(e.message || 'Could not save'); }\n}\nasync function delBudget() { if (!confirm('Delete this budget?')) return; await call('api_deleteBudget', BF.id); closeModal(); load(true); }\n\nfunction newCategory(fromForm) {\n  const icons = ['🏷️', '🎁', '🏠', '🐾', '👶', '🏋️', '✂️', '👕', '🔧', '🚙', '🎓', '❤️', '🌿', '☕', '🎮', '🎨', '💻', '📱', '💳', '🏢', '🕌', '💊', '✈️', '🍰'];\n  const colors = ['#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#F97316', '#EAB308', '#EF4444', '#06B6D4', '#6366F1', '#84CC16', '#14B8A6', '#78716C'];\n  window._nc = { icon: icons[0], color: colors[0], back: fromForm };\n  const draw = () => openModal(`<h2>New category <button class=\"close\" onclick=\"closeModal()\">✕</button></h2>\n    <input class=\"f\" id=\"ncName\" placeholder=\"Category name\" style=\"margin-top:10px;font-size:18px\">\n    <label class=\"l\">Colour</label><div class=\"chips\">${colors.map(c => `<button onclick=\"_nc.color='${c}';[...this.parentNode.children].forEach(x=>x.style.outline='');this.style.outline='3px solid var(--text)'\" style=\"width:34px;height:34px;border-radius:17px;border:0;background:${c};cursor:pointer;${c === _nc.color ? 'outline:3px solid var(--text)' : ''}\"></button>`).join('')}</div>\n    <label class=\"l\">Icon</label><div class=\"chips\">${icons.map(i => `<button class=\"chip\" onclick=\"_nc.icon='${i}';[...this.parentNode.children].forEach(x=>x.classList.remove('on'));this.classList.add('on')\">${i}</button>`).join('')}</div>\n    <div class=\"btns\"><button class=\"btn\" onclick=\"${fromForm ? 'drawEdit()' : 'closeModal()'}\">Cancel</button><button class=\"btn p\" onclick=\"saveCategory()\">Add</button></div>`);\n  draw();\n}\nasync function saveCategory() {\n  const name = document.getElementById('ncName').value.trim();\n  try {\n    await call('api_addCategory', { name, icon: _nc.icon, color: _nc.color });\n    S.data.categories = (S.data.categories || []).concat([{ name, icon: _nc.icon, color: _nc.color }]);\n    if (_nc.back) { F.category = name; drawEdit(); } else { closeModal(); render(); }\n    toast('Category added');\n  } catch (e) { toast(e.message || 'Could not add'); }\n}\nasync function delCategory(name) { if (!confirm('Delete “' + name + '”? Existing entries keep the name.')) return; await call('api_deleteCategory', name); load(true); }\n\n// ---------- start ----------\nload();\nsetInterval(() => { if (!document.getElementById('modal').classList.contains('on')) load(true); }, 60000);   // refresh every minute\n</script>\n</body>\n</html>\n";
