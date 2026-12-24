import Foundation

/// Totals for a group of transactions, both directions.
struct FlowTotals: Equatable {
    var spent = 0.0
    var received = 0.0
    var net: Double { received - spent }

    init(_ items: [Expense]) {
        for e in items {
            if e.isSpend { spent += e.amount } else if e.isEarning { received += e.amount }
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
}

/// Which transactions belong to the card, and whether each is a purchase, a refund or a bill payment.
struct CardMatcher {
    let label: String
    /// Last-4 digits of the card: the one set by hand plus any seen on entries labelled with the card.
    let digits: Set<String>

    init(label: String, last4: String, expenses: [Expense]) {
        let name = Self.clean(label)
        self.label = name
        var found = Set(expenses.filter { Self.clean($0.bank) == name }.compactMap(\.account).filter { $0.count == 4 })
        if last4.count == 4 { found.insert(last4) }
        digits = found
    }

    private static func clean(_ s: String?) -> String {
        (s ?? "").trimmingCharacters(in: .whitespaces).lowercased()
    }

    func matches(_ e: Expense) -> Bool {
        guard !label.isEmpty else { return false }
        let bank = Self.clean(e.bank)
        if bank == label { return true }
        // An Apple Pay tap may only say "KFH": accept it when the card number matches.
        guard let account = e.account, digits.contains(account) else { return false }
        return bank.isEmpty || label.contains(bank)
    }

    enum Kind { case purchase, refund, payment }

    static func kind(_ e: Expense) -> Kind {
        let raw = e.rawText ?? ""
        if e.isTransfer {
            // Money moved onto the card pays the bill; money moved off it (a cash advance) is owed.
            if e.isIncome || raw.isEmpty { return .payment }
            guard let parsed = TransactionParser.parse(raw, defaultCurrency: e.currency) else { return .payment }
            return parsed.isIncome ? .payment : .purchase
        }
        guard e.isIncome else { return .purchase }
        if e.categoryRaw == ExpenseCategory.transfer.rawValue { return .payment }
        let opts: String.CompareOptions = [.regularExpression, .caseInsensitive]
        let isPayment = raw.range(of: #"\bpayment\b"#, options: opts) != nil
        let isRefund = raw.range(of: #"\b(refund\w*|revers\w*|cash ?back)\b"#, options: opts) != nil
        return isPayment && !isRefund ? .payment : .refund
    }
}

/// One billing cycle of the card, in the main currency.
struct CardStatement: Identifiable {
    let interval: DateInterval
    let closingDay: Date
    let dueDate: Date
    /// Everything on the card dated in this cycle, newest first.
    let items: [Expense]
    let purchases: Double
    let refunds: Double
    /// Bill payments recorded after this cycle closed and before the next one does.
    let paid: Double
    /// Purchases less refunds in other currencies; not converted, so not in `payable`.
    let otherCurrencies: [String: Double]

    var id: Date { interval.start }
    var payable: Double { purchases - refunds }
    var remaining: Double { max(payable - paid, 0) }

    /// - Parameter cardItems: transactions already matched to the card (any date).
    init(interval: DateInterval, cycle: CardCycle, cardItems: [Expense], currency: String, now: Date = .now) {
        self.interval = interval
        closingDay = cycle.closingDay(interval)
        dueDate = cycle.dueDate(interval)
        // `DateInterval.contains` includes the end, which belongs to the next cycle.
        func within(_ i: DateInterval) -> [Expense] {
            cardItems.filter { $0.date >= i.start && $0.date < i.end && $0.date <= now }
        }
        items = within(interval).sorted { $0.date > $1.date }
        var purchases = 0.0, refunds = 0.0
        var other: [String: Double] = [:]
        for e in items {
            let kind = CardMatcher.kind(e)
            guard kind != .payment else { continue }
            if e.currency == currency {
                if kind == .purchase { purchases += e.amount } else { refunds += e.amount }
            } else {
                other[e.currency, default: 0] += kind == .purchase ? e.amount : -e.amount
            }
        }
        self.purchases = purchases
        self.refunds = refunds
        otherCurrencies = other
        paid = within(cycle.next(interval))
            .filter { $0.currency == currency && CardMatcher.kind($0) == .payment }
            .reduce(0) { $0 + $1.amount }
    }
}
