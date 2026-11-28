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
