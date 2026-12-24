import Foundation
import SwiftData

/// Single shared SwiftData container used by both the UI and App Intents
/// (intents run inside the app process, so they see the same store).
@MainActor
enum ExpenseStore {

    static let container: ModelContainer = {
        // SwiftData doesn't create Application Support on first launch; make sure it exists.
        if let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first {
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        }
        do {
            return try ModelContainer(for: Expense.self, Budget.self)
        } catch {
            fatalError("Could not create SwiftData container: \(error)")
        }
    }()

    static var context: ModelContext { container.mainContext }

    enum LogResult {
        case logged(Expense)
        case merged(Expense)        // matched an existing record (e.g. Wallet + bank SMS for the same purchase)
        case ignored(String)        // reason
    }

    /// Parse a raw SMS / notification and save it.
    @discardableResult
    /// `bank` (optional) names the bank / account explicitly, e.g. "KFH Credit Card" set in the automation;
    /// otherwise it is detected from the sender or message text.
    /// `forceIncome`: nil = detect from the text, false = always an expense, true = always income.
    static func logMessage(_ text: String, sender: String?, bank: String? = nil, forceIncome: Bool? = nil,
                           source: ExpenseSource, date: Date = .now) -> LogResult {
        let currency = AppSettings.defaultCurrency
        guard var parsed = TransactionParser.parse(text, defaultCurrency: currency) else {
            return .ignored("No transaction amount found in the message.")
        }
        if let forceIncome { parsed.isIncome = forceIncome }
        let bankName = (bank?.trimmingCharacters(in: .whitespaces)).flatMap { $0.isEmpty ? nil : $0 }
            ?? BankDetector.detect(text: text, sender: sender)
        // Refunds and payments on the card are always kept, so its balance stays right.
        let onCard = cardMatcher().isCard(bank: bankName, account: parsed.account)
        if parsed.isIncome && AppSettings.ignoreIncome && !onCard {
            return .ignored("Income messages are ignored (see Settings).")
        }
        // A card refund goes back to the category it was spent in, not to Income.
        let categoryRaw = Categorizer.categoryRaw(merchant: parsed.merchant, text: text, isIncome: parsed.isIncome && !onCard)
        let category = ExpenseCategory(rawValue: categoryRaw) ?? .other
        let expense = Expense(amount: parsed.amount,
                              currency: parsed.currency,
                              merchant: parsed.merchant ?? "Unknown",
                              category: category,
                              date: date,
                              source: source,
                              isIncome: parsed.isIncome,
                              account: parsed.account,
                              bank: bankName,
                              rawText: text,
                              sender: sender,
                              needsReview: parsed.confidence < 0.6)
        expense.categoryRaw = categoryRaw
        return save(expense)
    }

    /// Save a transaction coming from the Shortcuts "Transaction" (Apple Wallet / Apple Pay) automation.
    @discardableResult
    static func logWallet(amountText: String, merchant: String?, card: String?, date: Date = .now) -> LogResult {
        guard let money = TransactionParser.parseAmountString(amountText, defaultCurrency: AppSettings.defaultCurrency),
              money.value > 0 else {
            return .ignored("Couldn't read the amount “\(amountText)”.")
        }
        let name = merchant?.trimmingCharacters(in: .whitespacesAndNewlines)
        let categoryRaw = Categorizer.categoryRaw(merchant: name, text: nil, isIncome: false)
        let category = ExpenseCategory(rawValue: categoryRaw) ?? .other
        let expense = Expense(amount: money.value,
                              currency: money.currency,
                              merchant: (name?.isEmpty == false ? name! : "Unknown"),
                              category: category,
                              date: date,
                              source: .wallet,
                              account: card.flatMap(Self.lastDigits),
                              bank: BankDetector.fromWalletCard(card),
                              rawText: "Wallet: \(amountText) at \(name ?? "?") – \(card ?? "")",
                              needsReview: name?.isEmpty ?? true)
        expense.categoryRaw = categoryRaw
        return save(expense)
    }

    @discardableResult
    static func save(_ expense: Expense) -> LogResult {
        let matcher = cardMatcher()
        applyCardRules(expense, matcher)
        defer { if matcher.matches(expense) { CardReminder.refresh() } }
        if AppSettings.mergeDuplicates, let existing = findDuplicate(of: expense) ?? findCardPayment(like: expense) {
            // Enrich the existing record instead of double counting.
            if existing.needsReview && !expense.needsReview {
                existing.merchant = expense.merchant
                existing.category = expense.category
                existing.needsReview = false
            }
            if existing.account == nil { existing.account = expense.account }
            if (existing.bank ?? "").isEmpty { existing.bank = expense.bank }
            if existing.cardCycleDate == nil { existing.cardCycleDate = expense.cardCycleDate }
            if (existing.note ?? "").isEmpty { existing.note = expense.note }
            if let raw = expense.rawText {
                existing.rawText = [existing.rawText, raw].compactMap { $0 }.joined(separator: "\n—\n")
            }
            try? context.save()
            return .merged(existing)
        }
        // Money moved between your own accounts: both legs become an internal transfer.
        if !expense.isTransfer, let leg = findTransferLeg(for: expense) {
            for e in [expense, leg] {
                e.isTransfer = true
                e.categoryRaw = ExpenseCategory.transfer.rawValue
            }
        }
        context.insert(expense)
        markPaymentOtherSide(of: expense)
        try? context.save()
        BudgetService.evaluate(after: expense)
        return .logged(expense)
    }

    // MARK: Internal transfers

    /// The other side of a transfer between your own accounts, recorded within 15 minutes.
    private static func findTransferLeg(for e: Expense) -> Expense? {
        let lower = e.date.addingTimeInterval(-TransferMatcher.window)
        let upper = e.date.addingTimeInterval(TransferMatcher.window)
        let descriptor = FetchDescriptor<Expense>(predicate: #Predicate {
            $0.date >= lower && $0.date <= upper && $0.isTransfer == false
        })
        let me = TransferLeg(e)
        return ((try? context.fetch(descriptor)) ?? [])
            .filter { $0.id != e.id }
            .sorted { abs($0.date.timeIntervalSince(e.date)) < abs($1.date.timeIntervalSince(e.date)) }
            .first { TransferMatcher.isPair(me, TransferLeg($0)) }
    }

    /// Re-scan everything recorded so far and turn matching out/in pairs into transfers. Safe to run any time.
    @discardableResult
    static func fixTransfers() -> Int {
        let all = (try? context.fetch(FetchDescriptor<Expense>(sortBy: [SortDescriptor(\.date)]))) ?? []
        let pairs = TransferMatcher.findPairs(all.map { TransferLeg($0) })
        for (i, j) in pairs {
            for e in [all[i], all[j]] {
                e.isTransfer = true
                e.categoryRaw = ExpenseCategory.transfer.rawValue
            }
        }
        if !pairs.isEmpty { try? context.save() }
        return pairs.count
    }

    /// Runs `fixTransfers()` once after updating to the version that knows about transfers.
    static func fixTransfersOnce() {
        let key = "transferFixV1"
        guard !UserDefaults.standard.bool(forKey: key) else { return }
        fixTransfers()
        UserDefaults.standard.set(true, forKey: key)
    }

    // MARK: Instalments

    /// Splits `first` (a new entry, or an existing one already holding the edited values and the full amount)
    /// into `months` monthly instalments on the same day each month. `each` is the amount of every instalment, for
    /// plans with extra charges; without it the parts are equal and the last one absorbs rounding.
    @discardableResult
    static func saveInstalments(_ first: Expense, months: Int, each: Double? = nil, isNew: Bool) -> [Expense] {
        let n = Instalments.clampMonths(months)
        let total = first.amount
        let parts = each.map { Array(repeating: $0, count: n) }
            ?? Instalments.split(total: total, into: n, currency: first.currency)
        let series = UUID()
        let startDate = first.date
        let baseNote = (first.note?.isEmpty == false) ? first.note! + " · " : ""
        var made: [Expense] = []
        for i in 0..<n {
            let e: Expense
            if i == 0 {
                e = first
                if isNew { context.insert(e) }
            } else {
                e = Expense(amount: 0, currency: first.currency, merchant: first.merchant, category: first.category,
                            date: startDate, source: first.source, isIncome: first.isIncome,
                            account: first.account, bank: first.bank)
                e.categoryRaw = first.categoryRaw
                e.isTransfer = first.isTransfer
                context.insert(e)
            }
            e.amount = parts[i]
            e.date = Instalments.addMonths(i, to: startDate)
            e.note = baseNote + "Instalment \(i + 1)/\(n) of \(Formatters.money(total, first.currency))"
            e.seriesID = series
            e.seriesIndex = i + 1
            e.seriesCount = n
            e.needsReview = false
            made.append(e)
        }
        try? context.save()
        for e in made where e.date <= .now { BudgetService.evaluate(after: e) }
        return made
    }

    /// Every instalment of a split, in order (not the card purchase it replaced).
    static func series(_ id: UUID) -> [Expense] {
        ((try? context.fetch(FetchDescriptor<Expense>())) ?? [])
            .filter { $0.seriesID == id && $0.cardRole != .converted }
            .sorted { $0.seriesIndex < $1.seriesIndex }
    }

    /// Deletes every instalment of a split. Returns how many were removed.
    /// A card purchase that was replaced by the instalments counts as a normal purchase again.
    @discardableResult
    static func deleteSeries(_ id: UUID) -> Int {
        let items = series(id)
        for e in (try? context.fetch(FetchDescriptor<Expense>())) ?? [] where e.seriesID == id && e.cardRole == .converted {
            e.cardRole = .purchase
            e.isTransfer = false
            e.seriesID = nil
        }
        items.forEach { context.delete($0) }
        try? context.save()
        return items.count
    }

    /// Same amount & currency & direction, from a *different* source or identical text, within 15 minutes.
    private static func findDuplicate(of e: Expense) -> Expense? {
        let lower = e.date.addingTimeInterval(-15 * 60)
        let upper = e.date.addingTimeInterval(15 * 60)
        let amount = e.amount
        let descriptor = FetchDescriptor<Expense>(predicate: #Predicate {
            $0.date >= lower && $0.date <= upper && $0.amount == amount
        })
        let candidates = (try? context.fetch(descriptor)) ?? []
        return candidates.first { c in
            c.currency == e.currency && c.isIncome == e.isIncome &&
            (c.sourceRaw != e.sourceRaw || (c.rawText != nil && c.rawText == e.rawText))
        }
    }

    static func find(_ id: UUID) -> Expense? {
        var d = FetchDescriptor<Expense>(predicate: #Predicate { $0.id == id })
        d.fetchLimit = 1
        return try? context.fetch(d).first
    }

    /// "Visa ••1234" → "1234"
    nonisolated static func lastDigits(_ s: String) -> String? {
        guard let r = s.range(of: #"\d{4}(?!.*\d)"#, options: .regularExpression) else { return nil }
        return String(s[r])
    }

    /// Copy an expense as a new manual entry dated now (e.g. a repeat purchase).
    @discardableResult
    static func duplicate(_ e: Expense) -> Expense {
        let copy = Expense(amount: e.amount, currency: e.currency, merchant: e.merchant, category: e.category,
                           date: .now, source: .manual, isIncome: e.isIncome, account: e.account, bank: e.bank,
                           note: e.note)
        copy.categoryRaw = e.categoryRaw   // keeps custom categories
        if e.cardRole != .converted {
            copy.isTransfer = e.isTransfer
            copy.cardRole = e.cardRole
        }
        context.insert(copy)
        try? context.save()
        BudgetService.evaluate(after: copy)
        return copy
    }

    // MARK: Queries used by intents

    static func spend(from start: Date, to end: Date) -> [String: Double] {
        let descriptor = FetchDescriptor<Expense>(predicate: #Predicate {
            $0.date >= start && $0.date < end && $0.isIncome == false && $0.isTransfer == false
        })
        let items = (try? context.fetch(descriptor)) ?? []
        return Dictionary(grouping: items, by: \.currency).mapValues { $0.reduce(0) { $0 + $1.amount } }
    }
}
