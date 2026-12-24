import Foundation

/// Totals for a group of transactions, both directions. Transfers (including card bill payments) count as neither.
struct FlowTotals: Equatable {
    var spent = 0.0
    var received = 0.0
    /// Money in less money out: negative when more was spent.
    var net: Double { received - spent }
    /// Spending left after money in is taken off; never negative.
    var netSpend: Double { max(spent - received, 0) }

    init(_ items: [Expense]) {
        for e in items {
            if e.isSpend { spent += e.amount } else if e.isEarning { received += e.amount }
        }
    }
}

/// What an entry is on the credit card. Stored on the entry when known; otherwise worked out from its text.
enum CardRole: String {
    case purchase, refund, payment
    /// A purchase replaced by instalments: kept for reference, not counted.
    case converted
    /// Not a card entry, even if its text looks like one.
    case none

    var label: String {
        switch self {
        case .purchase: return "Purchase"
        case .refund: return "Refund"
        case .payment: return "Payment"
        case .converted: return "Now in instalments"
        case .none: return ""
        }
    }
}

/// A credit card's billing cycle, e.g. 15th to 14th with payment due on the 4th of the following month.
struct CardCycle: Equatable {
    /// First day of each cycle (1–28).
    var startDay: Int
    /// Day the payment is due, in the month after the cycle closes (1–28).
    var dueDay: Int
    var calendar: Calendar = .current

    /// The cycle containing `date`; `end` is exclusive (midnight at the start of the next cycle).
    func interval(containing date: Date) -> DateInterval {
        var c = calendar.dateComponents([.year, .month], from: date)
        c.day = startDay
        var start = calendar.date(from: c)!
        if date < start { start = calendar.date(byAdding: .month, value: -1, to: start)! }
        return DateInterval(start: start, end: calendar.date(byAdding: .month, value: 1, to: start)!)
    }

    func previous(_ i: DateInterval) -> DateInterval {
        DateInterval(start: calendar.date(byAdding: .month, value: -1, to: i.start)!, end: i.start)
    }

    func next(_ i: DateInterval) -> DateInterval {
        DateInterval(start: i.end, end: calendar.date(byAdding: .month, value: 1, to: i.end)!)
    }

    /// Last day of the cycle (the statement day).
    func closingDay(_ i: DateInterval) -> Date { calendar.date(byAdding: .day, value: -1, to: i.end)! }

    func dueDate(_ i: DateInterval) -> Date {
        var c = calendar.dateComponents([.year, .month], from: closingDay(i))
        c.month! += 1
        c.day = dueDay
        return calendar.date(from: c)!
    }

    /// Midday on the first day: stored on entries to say which cycle they belong to.
    func anchor(_ start: Date) -> Date { calendar.date(bySettingHour: 12, minute: 0, second: 0, of: start) ?? start }

    /// "15 Nov – 14 Dec"
    func label(_ i: DateInterval) -> String {
        let f = Date.FormatStyle.dateTime.day().month(.abbreviated)
        return "\(i.start.formatted(f)) – \(closingDay(i).formatted(f))"
    }
}

/// Which transactions belong to the card, and whether each is a purchase, a refund or a bill payment.
struct CardMatcher {
    let label: String
    /// The bank's own name: "kfh" for a card called "KFH CC".
    let base: String
    /// Last-4 digits of the card: the one set by hand plus any seen on entries labelled with the card.
    let digits: Set<String>

    init(label: String, last4: String, expenses: [Expense]) {
        let name = Self.clean(label)
        self.label = name
        base = name.replacingOccurrences(of: #"\s*\bcc\b\s*"#, with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespaces)
        var found = Set(expenses.filter { Self.clean($0.bank) == name }.compactMap(\.account).filter { $0.count == 4 })
        if last4.count == 4 { found.insert(last4) }
        digits = found
    }

    /// Lower-case, single-spaced, with "credit card" shortened so "KFH Credit Card" equals "KFH CC".
    private static func clean(_ s: String?) -> String {
        (s ?? "").lowercased()
            .replacingOccurrences(of: "credit card", with: "cc")
            .split(whereSeparator: \.isWhitespace).joined(separator: " ")
    }

    /// The card's name typed with a slip, e.g. "KFC CC", "KHF CC" or "KFHCC" for "KFH CC".
    /// Never true for another bank's card ("NBK CC") or for the bank alone ("KFH", "KFC").
    func isMisspelt(_ bank: String?) -> Bool {
        let typed = Self.clean(bank)
        guard typed != label else { return false }
        let a = typed.filter { $0.isLetter || $0.isNumber }, b = label.filter { $0.isLetter || $0.isNumber }
        if a == b { return !b.isEmpty }
        guard a.hasSuffix("cc"), b.hasSuffix("cc") else { return false }
        let name = String(a.dropLast(2)), right = String(b.dropLast(2))
        guard right.count >= 3, Self.isOneSlip(Array(name), Array(right)) else { return false }
        guard let other = BankDetector.detect(text: name, sender: name) else { return true }
        return Self.clean(other) == base
    }

    /// One letter wrong, missing, extra, or two neighbours swapped.
    private static func isOneSlip(_ a: [Character], _ b: [Character]) -> Bool {
        guard abs(a.count - b.count) <= 1 else { return false }
        var start = 0
        while start < min(a.count, b.count), a[start] == b[start] { start += 1 }
        let x = Array(a[start...]), y = Array(b[start...])
        if x.count == y.count {
            if x.dropFirst() == y.dropFirst() { return true }
            return x.count >= 2 && x[0] == y[1] && x[1] == y[0] && x.dropFirst(2) == y.dropFirst(2)
        }
        return x.count > y.count ? Array(x.dropFirst()) == y : x == Array(y.dropFirst())
    }

    /// The entry is on the card itself.
    func isCard(bank: String?, account: String?) -> Bool {
        guard !label.isEmpty else { return false }
        let b = Self.clean(bank)
        if b == label || isMisspelt(bank) { return true }
        // An Apple Pay tap may only say "KFH": accept it when the card number matches.
        guard let account, digits.contains(account) else { return false }
        return b.isEmpty || b == base
    }

    /// Money leaving another account to pay this card, e.g. a KFH "credit card payment" message.
    func isPaymentFromAccount(_ e: Expense) -> Bool {
        guard !label.isEmpty, !base.isEmpty, !isCard(bank: e.bank, account: e.account),
              !e.isIncome || e.isTransfer, let raw = e.rawText?.lowercased(),
              raw.contains("credit card"), Self.isPaymentText(raw) else { return false }
        return Self.clean(e.bank) == base || Categorizer.matches(base, in: raw)
    }

    func matches(_ e: Expense) -> Bool {
        if e.cardRole == CardRole.none { return false }
        return isCard(bank: e.bank, account: e.account) || isPaymentFromAccount(e)
    }

    /// The bill was paid: "Payment of BHD 50 received on your card", "Thank you for your payment", "Credit card payment".
    static func isPaymentText(_ raw: String) -> Bool {
        let opts: String.CompareOptions = [.regularExpression, .caseInsensitive]
        // A refund, or anything naming a shop, is not a bill payment.
        if raw.range(of: #"\b(refund\w*|revers\w*|cash ?back|purchase\w*)\b|\bat\s+(?!\d)[a-z]"#, options: opts) != nil { return false }
        return raw.range(of: #"\bpayment\b.{0,80}\b(received|credited|posted)\b"#
            + #"|\b(received|credited)\b.{0,80}\bpayment\b"#
            + #"|\bthank you for (your )?payment\b"#
            + #"|\bcredit card (bill )?(payment|repayment|settlement)\b"#
            + #"|\b(payment|paid|transfer\w*|settle\w*)\b.{0,60}\b(to|towards|for|of)\b.{0,20}\bcredit card\b"#,
            options: opts) != nil
    }

    /// What a matched entry is.
    static func role(_ e: Expense) -> CardRole {
        if let r = e.cardRole { return r }
        let raw = e.rawText ?? ""
        if !raw.isEmpty && isPaymentText(raw) { return .payment }
        if e.isTransfer {
            // Money moved onto the card pays the bill; money moved off it (a cash advance) is owed.
            if e.isIncome || raw.isEmpty { return .payment }
            guard let parsed = TransactionParser.parse(raw, defaultCurrency: e.currency) else { return .payment }
            return parsed.isIncome ? .payment : .purchase
        }
        guard e.isIncome else { return .purchase }
        return e.categoryRaw == ExpenseCategory.transfer.rawValue ? .payment : .refund
    }
}

/// Converts card entries to the currency the bill is paid in.
enum CardRate {
    /// nil when there's no rate for this pair. Rounded to fils, as the bank bills it.
    static func convert(_ amount: Double, from: String, to: String, usdRate: Double) -> Double? {
        if from == to { return amount }
        guard from == "USD", to == "BHD", usdRate > 0 else { return nil }
        return (amount * usdRate * 1000).rounded() / 1000
    }
}

/// One billing cycle of the card, in the main currency.
struct CardStatement: Identifiable {
    enum State { case upcoming, open, nothingDue, paid, partlyPaid, unpaid, pastDue }

    let interval: DateInterval
    let label: String
    let closingDay: Date
    let dueDate: Date
    /// Everything on the card in this cycle, newest first: purchases, refunds and the payments made for it.
    let items: [Expense]
    let purchases: Double
    let refunds: Double
    /// Bill payments made for this cycle. Never taken off `spent`.
    let paid: Double
    /// Purchases less refunds in USD, and what they come to in the totals above.
    let usd: Double
    let usdConverted: Double
    let usdRate: Double
    /// Purchases less refunds in currencies without a rate, so not in `spent`.
    let otherCurrencies: [String: Double]
    let state: State

    var id: Date { interval.start }
    /// Card spending: purchases less refunds. Payments don't change it.
    var spent: Double { purchases - refunds }
    /// Still to pay for this cycle.
    var remaining: Double { max(spent - paid, 0) }

    /// Purchases less refunds per category, largest first.
    var byCategory: [(categoryRaw: String, amount: Double)] {
        var totals: [String: Double] = [:]
        for e in items {
            guard let amount = converted(e) else { continue }
            switch CardMatcher.role(e) {
            case .purchase: totals[e.categoryRaw, default: 0] += amount
            case .refund: totals[e.categoryRaw, default: 0] -= amount
            default: break
            }
        }
        return totals.map { (categoryRaw: $0.key, amount: $0.value) }
            .sorted { ($0.amount, $1.categoryRaw) > ($1.amount, $0.categoryRaw) }
    }
    let mainCurrency: String

    /// The entry's amount in the main currency.
    func converted(_ e: Expense) -> Double? {
        CardRate.convert(e.amount, from: e.currency, to: mainCurrency, usdRate: usdRate)
    }

    init(interval: DateInterval, cycle: CardCycle, items: [Expense], currency: String, usdRate: Double, now: Date) {
        self.interval = interval
        label = cycle.label(interval)
        closingDay = cycle.closingDay(interval)
        dueDate = cycle.dueDate(interval)
        mainCurrency = currency
        self.usdRate = usdRate
        self.items = items.sorted { $0.date > $1.date }
        var purchases = 0.0, refunds = 0.0, paid = 0.0
        var usd = 0.0, usdConverted = 0.0
        var other: [String: Double] = [:]
        for e in items {
            let role = CardMatcher.role(e)
            let sign = role == .purchase ? 1.0 : role == .refund ? -1.0 : 0
            guard let amount = CardRate.convert(e.amount, from: e.currency, to: currency, usdRate: usdRate) else {
                if sign != 0 { other[e.currency, default: 0] += sign * e.amount }
                continue
            }
            if e.currency != currency {
                usd += sign * e.amount
                usdConverted += sign * amount
            }
            switch role {
            case .purchase: purchases += amount
            case .refund: refunds += amount
            case .payment: paid += amount
            case .converted, .none: break
            }
        }
        self.purchases = purchases
        self.refunds = refunds
        self.paid = paid
        self.usd = usd
        self.usdConverted = usdConverted
        otherCurrencies = other
        let owed = purchases - refunds
        let endOfDueDay = cycle.calendar.date(byAdding: .day, value: 1, to: dueDate)!
        if interval.start > now { state = .upcoming }
        else if interval.end > now { state = .open }
        else if owed < 0.0005 { state = .nothingDue }
        else if paid > owed - 0.0005 { state = .paid }
        else if now >= endOfDueDay { state = .pastDue }
        else { state = paid > 0 ? .partlyPaid : .unpaid }
    }
}

/// A purchase being paid in instalments on the card.
struct CardPlan: Identifiable {
    let id: UUID
    let title: String
    let categoryRaw: String
    let currency: String
    /// In order.
    let items: [Expense]
    /// Instalments whose cycle has started.
    let billed: Int
    let remaining: Double
    let total: Double
    /// Price of the purchase before the bank's charges, when known.
    let original: Double?

    var charges: Double? { original.map { total - $0 } }
    var next: Expense? { billed < items.count ? items[billed] : nil }
}

/// Everything recorded on the card, arranged into billing cycles.
struct CardLedger {
    let cycle: CardCycle
    let currency: String
    let usdRate: Double
    let now: Date
    let items: [Expense]
    private let byCycle: [Date: [Expense]]

    init(all: [Expense], matcher: CardMatcher, cycle: CardCycle, currency: String,
         usdRate: Double = CardDefaults.usdRate, now: Date = .now) {
        self.usdRate = usdRate
        self.cycle = cycle
        self.currency = currency
        self.now = now
        // A future-dated entry counts once its day comes; instalments are already committed to their cycle.
        let mine = all.filter { ($0.date <= now || $0.isInstalment) && matcher.matches($0) }

        // Paying the bill can be reported by both the account and the card: keep the card's side.
        let isOut = { (e: Expense) in !matcher.isCard(bank: e.bank, account: e.account) }
        var cardSide = mine.filter { !isOut($0) && CardMatcher.role($0) == .payment }
        var dropped = Set<UUID>()
        for out in mine where isOut(out) {
            if let i = cardSide.firstIndex(where: {
                $0.currency == out.currency && abs($0.amount - out.amount) < 0.0005
                    && abs($0.date.timeIntervalSince(out.date)) <= Self.paymentWindow
            }) {
                cardSide.remove(at: i)
                dropped.insert(out.id)
            }
        }
        items = mine.filter { !dropped.contains($0.id) }
        byCycle = Dictionary(grouping: items) { Self.interval(of: $0, cycle: cycle).start }
    }

    /// Both sides of one bill payment are reported within this time of each other.
    static let paymentWindow: TimeInterval = 3 * 86_400

    /// The chosen cycle; otherwise a payment settles the cycle that closed before it, and anything else goes by date.
    static func interval(of e: Expense, cycle: CardCycle) -> DateInterval {
        if let chosen = e.cardCycleDate { return cycle.interval(containing: chosen) }
        let own = cycle.interval(containing: e.date)
        return CardMatcher.role(e) == .payment ? cycle.previous(own) : own
    }

    func statement(_ interval: DateInterval) -> CardStatement {
        CardStatement(interval: interval, cycle: cycle, items: byCycle[interval.start] ?? [],
                      currency: currency, usdRate: usdRate, now: now)
    }

    /// The open cycle first, then back to the first one with entries (2 to 13 cycles).
    func statements() -> [CardStatement] {
        let oldest = byCycle.keys.min() ?? now
        var interval = cycle.interval(containing: now)
        var out: [CardStatement] = []
        repeat {
            out.append(statement(interval))
            interval = cycle.previous(interval)
        } while out.count < 13 && (interval.start >= oldest || out.count < 2)
        return out
    }

    /// Later cycles that already have instalments, soonest first.
    func upcoming() -> [CardStatement] {
        let current = cycle.interval(containing: now)
        return byCycle.keys.filter { $0 > current.start }.sorted()
            .map { statement(cycle.interval(containing: $0)) }
            .filter { $0.purchases > 0 }
    }

    func plans() -> [CardPlan] {
        let originals = Dictionary(items.filter { $0.cardRole == .converted }.compactMap { e in e.seriesID.map { ($0, e) } },
                                   uniquingKeysWith: { a, _ in a })
        let groups = Dictionary(grouping: items.filter(\.isInstalment)) { $0.seriesID! }
        return groups.map { id, list in
            let sorted = list.sorted { $0.seriesIndex < $1.seriesIndex }
            let first = sorted[0]
            let left = sorted.filter { Self.interval(of: $0, cycle: cycle).start > now }
            return CardPlan(id: id, title: first.hasMerchant ? first.merchant : first.categoryRaw,
                            categoryRaw: first.categoryRaw, currency: first.currency, items: sorted,
                            billed: sorted.count - left.count, remaining: left.reduce(0) { $0 + $1.amount },
                            total: sorted.reduce(0) { $0 + $1.amount }, original: originals[id]?.amount)
        }
        .sorted { ($0.next?.date ?? .distantFuture, $0.title) < ($1.next?.date ?? .distantFuture, $1.title) }
    }

    /// Purchases less refunds, day by day through a cycle (1-based). Stops at today in the open cycle.
    func runningSpend(_ s: CardStatement) -> [(day: Int, total: Double)] {
        let cal = cycle.calendar
        let length = cal.dateComponents([.day], from: s.interval.start, to: s.interval.end).day ?? 30
        let today = (cal.dateComponents([.day], from: s.interval.start, to: now).day ?? 0) + 1
        var byDay: [Int: Double] = [:]
        for e in s.items {
            let role = CardMatcher.role(e)
            guard role == .purchase || role == .refund, let amount = s.converted(e) else { continue }
            let d = (cal.dateComponents([.day], from: s.interval.start, to: e.date).day ?? 0) + 1
            byDay[min(max(d, 1), length), default: 0] += role == .purchase ? amount : -amount
        }
        var total = 0.0
        return (1...max(1, min(length, today))).map { d in
            total += byDay[d] ?? 0
            return (day: d, total: total)
        }
    }

    /// The balance the bank last reported on the card ("Available Bal BHD 120.500"), and when.
    var availableCredit: (amount: Double, currency: String, date: Date)? {
        for e in items.sorted(by: { $0.date > $1.date }) where e.date <= now {
            guard let raw = e.rawText,
                  let r = raw.range(of: #"avail(able)?\.?\s*(bal(ance)?|limit|credit)\.?\s*:?\s*[A-Z]{3}\s*[\d,]+(\.\d+)?"#,
                                    options: [.regularExpression, .caseInsensitive]),
                  let money = TransactionParser.extractAmount(from: String(raw[r]), defaultCurrency: currency,
                                                              skipBalanceCheck: true) else { continue }
            return (money.value, money.currency, e.date)
        }
        return nil
    }
}

extension CardLedger {
    /// Uses the card saved in settings.
    init(all: [Expense], currency: String, now: Date = .now) {
        self.init(all: all,
                  matcher: CardMatcher(label: AppSettings.cardLabel, last4: AppSettings.cardLast4, expenses: all),
                  cycle: AppSettings.cardCycle, currency: currency, usdRate: AppSettings.cardUSDRate, now: now)
    }
}
