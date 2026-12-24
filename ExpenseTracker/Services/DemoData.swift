import Foundation
import SwiftData
import SwiftUI

/// Sample data used only when the app is launched with `-seedDemo YES`
/// (for screenshots / trying the UI). Never runs in normal use.
@MainActor
enum DemoData {
    static var isEnabled: Bool { UserDefaults.standard.bool(forKey: "seedDemo") }

    /// Screenshot helper: `-demoScrollTo <id>`.
    static func scroll(_ proxy: ScrollViewProxy) async {
        guard isEnabled, let target = UserDefaults.standard.string(forKey: "demoScrollTo") else { return }
        try? await Task.sleep(for: .seconds(1.2))
        withAnimation { proxy.scrollTo(target, anchor: .top) }
    }

    static func seedIfNeeded() {
        guard isEnabled else { return }
        let ctx = ExpenseStore.context
        let existing = (try? ctx.fetchCount(FetchDescriptor<Expense>())) ?? 0
        guard existing == 0 else { return }

        let cal = Calendar.current
        let now = Date.now
        let cur = AppSettings.defaultCurrency
        let samples: [(String, ExpenseCategory, Double, ExpenseSource)] = [
            ("Carrefour", .groceries, 186.40, .sms), ("Starbucks", .food, 24.50, .wallet),
            ("Careem", .transport, 38.00, .wallet), ("ENOC", .fuel, 120.00, .sms),
            ("Talabat", .food, 64.75, .sms), ("Netflix", .subscriptions, 56.00, .sms),
            ("Amazon", .shopping, 249.00, .sms), ("DEWA", .bills, 412.30, .sms),
            ("Lulu Hypermarket", .groceries, 143.20, .wallet), ("Vox Cinemas", .entertainment, 95.00, .wallet),
            ("Life Pharmacy", .health, 47.80, .wallet), ("Salik", .transport, 20.00, .sms),
            ("Costa Coffee", .food, 19.00, .wallet), ("Noon", .shopping, 89.00, .sms),
            ("Spotify", .subscriptions, 21.99, .sms), ("Shake Shack", .food, 72.00, .wallet),
            ("Spinneys", .groceries, 98.60, .wallet), ("Uber", .transport, 31.50, .wallet),
        ]
        let today = cal.component(.day, from: now)
        for (i, s) in samples.enumerated() {
            let dayOffset = (i * 7) % max(today, 1)
            let date = cal.date(byAdding: .day, value: -dayOffset, to: now)!
                .addingTimeInterval(-Double(i % 5) * 3600 * 2)
            ctx.insert(Expense(amount: (s.2 / 10 * 1000).rounded() / 1000, currency: cur, merchant: s.0, category: s.1, date: date,
                               source: s.3, account: ["4321", "9876"][i % 2],
                               bank: i % 5 == 3 ? nil : ["Emirates NBD", "ADCB"][i % 2],
                               rawText: "\(cur) \(s.2) spent at \(s.0.uppercased())",
                               needsReview: i == 4))
        }
        ctx.insert(Expense(amount: 1500, currency: cur, merchant: "Salary", category: .income,
                           date: cal.startOfMonth(for: now), source: .sms, isIncome: true))
        // Credit card purchases in the open cycle and the one before, plus a refund.
        for (daysAgo, amount, refund) in [(0, 12.4, false), (2, 6.75, false), (32, 48.2, false), (36, 21.0, false), (0, 3.5, true)] {
            ctx.insert(Expense(amount: amount, currency: cur, merchant: "Sharaf DG", category: .shopping,
                               date: cal.date(byAdding: .day, value: -daysAgo, to: now)!, source: .sms,
                               isIncome: refund, account: refund ? nil : "0000",
                               bank: refund ? "KFC CC" : CardDefaults.label))   // a typo still counts
        }
        ctx.insert(Expense(amount: 20, currency: "USD", merchant: "Cloudflare", category: .subscriptions,
                           date: cal.date(byAdding: .day, value: -31, to: now)!, source: .sms,
                           account: "0000", bank: CardDefaults.label))
        // A part payment of the closed cycle, and a purchase being paid in instalments with charges.
        let cycle = AppSettings.cardCycle
        let open = cycle.interval(containing: now)
        let paid = Expense(amount: 25, currency: cur, merchant: "Unknown", category: .transfer,
                           date: now, source: .manual, isIncome: true, bank: CardDefaults.label)
        paid.isTransfer = true
        paid.cardRole = .payment
        paid.cardCycleDate = cycle.anchor(cycle.previous(open).start)
        ctx.insert(paid)
        ExpenseStore.saveCardPlan(Expense(amount: 120, currency: cur, merchant: "Extra", category: .shopping,
                                          date: cal.date(byAdding: .day, value: -33, to: now)!, source: .sms,
                                          account: "0000", bank: CardDefaults.label),
                                  months: 6, each: 21, firstCycle: open.start, isNew: true)
        // A couple from last month so the month switcher has history.
        for (j, s) in samples.prefix(6).enumerated() {
            let date = cal.date(byAdding: .day, value: -(today + 3 + j * 4), to: now)!
            ctx.insert(Expense(amount: (s.2 * 0.11 * 1000).rounded() / 1000, currency: cur, merchant: s.0, category: s.1, date: date, source: s.3))
        }
        ctx.insert(Budget(category: nil, period: .monthly, limit: 300, currency: cur))
        ctx.insert(Budget(category: .food, period: .weekly, limit: 15, currency: cur))
        ctx.insert(Budget(category: .groceries, period: .monthly, limit: 60, currency: cur))
        ctx.insert(Budget(category: .transport, period: .daily, limit: 6, currency: cur))
        ctx.insert(Budget(category: .bills, period: .monthly, limit: 45, currency: cur))
        try? ctx.save()
    }
}
