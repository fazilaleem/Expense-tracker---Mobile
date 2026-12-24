import Foundation
import SwiftData
import UserNotifications

/// Saving credit card payments and instalment plans.
extension ExpenseStore {

    static func cardMatcher() -> CardMatcher {
        let all = (try? context.fetch(FetchDescriptor<Expense>())) ?? []
        return CardMatcher(label: AppSettings.cardLabel, last4: AppSettings.cardLast4, expenses: all)
    }

    /// A bill payment is money moved between your own accounts: never income or spending.
    /// Returns true if the entry changed. Entries whose role is already set are left alone.
    @discardableResult
    static func applyCardRules(_ e: Expense, _ matcher: CardMatcher) -> Bool {
        guard e.cardRole == nil, !e.isInstalment, matcher.matches(e), CardMatcher.role(e) == .payment else { return false }
        e.cardRole = .payment
        e.isTransfer = true
        e.isIncome = matcher.isCard(bank: e.bank, account: e.account)
        e.categoryRaw = ExpenseCategory.transfer.rawValue
        return true
    }

    /// Finds bill payments among everything recorded so far. Safe to run any time.
    @discardableResult
    static func fixCardPayments() -> Int {
        let all = (try? context.fetch(FetchDescriptor<Expense>())) ?? []
        let matcher = CardMatcher(label: AppSettings.cardLabel, last4: AppSettings.cardLast4, expenses: all)
        var changed = all.filter { applyCardRules($0, matcher) }.count
        for e in all where e.cardRole == .payment && markPaymentOtherSide(of: e) { changed += 1 }
        // A mistyped card name would also show up as a separate bank.
        for e in all where matcher.isMisspelt(e.bank) {
            e.bank = AppSettings.cardLabel
            changed += 1
        }
        if changed > 0 { try? context.save() }
        return changed
    }

    /// Runs `fixCardPayments()` once after an update that changes how card entries are recognised.
    static func fixCardPaymentsOnce() {
        let key = "cardFixV122"
        guard !UserDefaults.standard.bool(forKey: key) else { return }
        fixCardPayments()
        UserDefaults.standard.set(true, forKey: key)
    }

    /// A bill payment reported by the card also left a bank account: that side isn't spending either, even when its
    /// message doesn't mention the card. Works whichever of the two arrives first.
    @discardableResult
    static func markPaymentOtherSide(of e: Expense) -> Bool {
        let lower = e.date.addingTimeInterval(-TransferMatcher.window)
        let upper = e.date.addingTimeInterval(TransferMatcher.window)
        let descriptor = FetchDescriptor<Expense>(predicate: #Predicate { $0.date >= lower && $0.date <= upper })
        let near = ((try? context.fetch(descriptor)) ?? []).filter { $0.id != e.id }
        func pays(_ payment: Expense, _ out: Expense) -> Bool {
            payment.cardRole == .payment && payment.isIncome && out.cardRole == nil && out.isSpend && !out.isInstalment
                && payment.currency == out.currency && abs(payment.amount - out.amount) < 0.0005
                && !(out.bank ?? "").isEmpty && out.bank != payment.bank
        }
        let out = near.first { pays(e, $0) } ?? (near.contains { pays($0, e) } ? e : nil)
        guard let out else { return false }
        out.isTransfer = true
        out.categoryRaw = ExpenseCategory.transfer.rawValue
        return true
    }

    /// The same bill payment already entered by hand (or reported by the bank, when this one is by hand).
    static func findCardPayment(like e: Expense) -> Expense? {
        guard e.cardRole == .payment else { return nil }
        let lower = e.date.addingTimeInterval(-CardLedger.paymentWindow)
        let upper = e.date.addingTimeInterval(CardLedger.paymentWindow)
        let descriptor = FetchDescriptor<Expense>(predicate: #Predicate { $0.date >= lower && $0.date <= upper })
        return ((try? context.fetch(descriptor)) ?? []).first { c in
            c.id != e.id && c.cardRole == .payment && c.isIncome == e.isIncome && c.currency == e.currency
                && abs(c.amount - e.amount) < 0.0005 && (c.source == .manual) != (e.source == .manual)
        }
    }

    @discardableResult
    static func saveCardPayment(amount: Double, currency: String, date: Date, cycleStart: Date, note: String?) -> LogResult {
        let e = Expense(amount: amount, currency: currency, merchant: "Unknown", category: .transfer, date: date,
                        source: .manual, isIncome: true, bank: AppSettings.cardLabel, note: note)
        e.isTransfer = true
        e.cardRole = .payment
        e.cardCycleDate = AppSettings.cardCycle.anchor(cycleStart)
        return save(e)
    }

    /// Replaces a card purchase with `months` instalments of `each`, one per billing cycle from `firstCycle`.
    /// The purchase stays on record but is no longer counted.
    @discardableResult
    static func saveCardPlan(_ purchase: Expense, months: Int, each: Double, firstCycle: Date, isNew: Bool,
                             cycle: CardCycle = AppSettings.cardCycle) -> [Expense] {
        let n = Instalments.clampMonths(months)
        let series = UUID()
        if isNew { context.insert(purchase) }
        purchase.cardRole = .converted
        purchase.isTransfer = true
        purchase.isIncome = false
        purchase.seriesID = series
        purchase.seriesIndex = 0
        purchase.seriesCount = 0
        purchase.needsReview = false
        let start = cycle.interval(containing: firstCycle).start
        let made = (0..<n).map { i -> Expense in
            let e = Expense(amount: each, currency: purchase.currency, merchant: purchase.merchant,
                            category: purchase.category,
                            date: cycle.anchor(Instalments.addMonths(i, to: start, calendar: cycle.calendar)),
                            source: purchase.source, account: purchase.account, bank: purchase.bank,
                            note: "Instalment \(i + 1)/\(n) of \(Formatters.money(purchase.amount, purchase.currency))")
            e.categoryRaw = purchase.categoryRaw
            e.cardRole = .purchase
            e.seriesID = series
            e.seriesIndex = i + 1
            e.seriesCount = n
            context.insert(e)
            return e
        }
        try? context.save()
        for e in made where e.date <= .now { BudgetService.evaluate(after: e) }
        CardReminder.refresh()
        return made
    }
}

/// "KFH CC payment due" reminders, three days before and on the day.
@MainActor
enum CardReminder {
    private static let prefix = "card-due-"
    private static var ids: [String] { (0..<2).flatMap { c in [3, 0].map { "\(prefix)\(c)-\($0)" } } }

    /// Reschedules from the latest figures. Call when the app opens or a card entry changes.
    static func refresh(now: Date = .now) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ids)
        guard AppSettings.cardReminders, !AppSettings.cardLabel.isEmpty, !DemoData.isEnabled else { return }
        let all = (try? ExpenseStore.context.fetch(FetchDescriptor<Expense>())) ?? []
        let ledger = CardLedger(all: all, currency: AppSettings.defaultCurrency, now: now)
        guard !ledger.items.isEmpty else { return }
        let cal = Calendar.current
        for (c, s) in ledger.statements().prefix(2).enumerated() where s.remaining > 0 {
            for daysBefore in [3, 0] {
                guard let day = cal.date(byAdding: .day, value: -daysBefore, to: s.dueDate),
                      let at = cal.date(bySettingHour: 9, minute: 0, second: 0, of: day), at > now else { continue }
                let content = UNMutableNotificationContent()
                content.title = daysBefore == 0 ? "\(AppSettings.cardLabel) payment due today"
                    : "\(AppSettings.cardLabel) payment due in \(daysBefore) days"
                // The open cycle can still change, so its amount isn't quoted.
                content.body = s.state == .open ? "Open Pocket Pulse to see the amount for \(s.label)."
                    : "\(Formatters.money(s.remaining, ledger.currency)) left to pay for \(s.label)."
                content.sound = .default
                content.threadIdentifier = "card"
                content.userInfo = ["route": "card"]
                let trigger = UNCalendarNotificationTrigger(
                    dateMatching: cal.dateComponents([.year, .month, .day, .hour, .minute], from: at), repeats: false)
                center.add(UNNotificationRequest(identifier: "\(prefix)\(c)-\(daysBefore)", content: content, trigger: trigger))
            }
        }
    }
}
