import XCTest
import SwiftData
@testable import ExpenseTracker

@MainActor
final class CardCycleTests: XCTestCase {

    private let cal: Calendar = {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "Asia/Bahrain")!
        return c
    }()
    private var cycle: CardCycle { CardCycle(startDay: 15, dueDay: 4, calendar: cal) }

    private func d(_ y: Int, _ m: Int, _ day: Int, _ h: Int = 0, _ min: Int = 0) -> Date {
        cal.date(from: DateComponents(year: y, month: m, day: day, hour: h, minute: min))!
    }

    private func tx(_ amount: Double, _ date: Date, income: Bool = false, bank: String? = "KFH CC",
                    account: String? = nil, currency: String = "BHD", raw: String? = nil,
                    category: ExpenseCategory = .shopping, role: CardRole? = nil) -> Expense {
        let e = Expense(amount: amount, currency: currency, merchant: "Shop", category: category, date: date, source: .sms,
                        isIncome: income, account: account, bank: bank, rawText: raw)
        e.cardRole = role
        if role == .payment { e.isTransfer = true }
        return e
    }

    private func matcher(_ items: [Expense] = []) -> CardMatcher { CardMatcher(label: "KFH CC", last4: "", expenses: items) }
    private func ledger(_ items: [Expense], now: Date) -> CardLedger {
        CardLedger(all: items, matcher: matcher(items), cycle: cycle, currency: "BHD", now: now)
    }

    func testCycleRunsFrom15thTo14thAndIsDueOnThe4th() {
        let i = cycle.interval(containing: d(2026, 12, 14, 23, 59))
        XCTAssertEqual(i.start, d(2026, 11, 15))
        XCTAssertEqual(cycle.closingDay(i), d(2026, 12, 14))
        XCTAssertEqual(cycle.dueDate(i), d(2027, 1, 4))
        let n = cycle.interval(containing: d(2026, 12, 15))
        XCTAssertEqual(n.start, d(2026, 12, 15))
        XCTAssertEqual(cycle.dueDate(n), d(2027, 2, 4))
        XCTAssertEqual(cycle.previous(n), i)
        XCTAssertEqual(cycle.next(i), n)
    }

    func testRefundsReduceSpendingButPaymentsDoNot() {
        let items = [
            tx(10, d(2026, 11, 15)),                                   // first moment of the cycle
            tx(20, d(2026, 12, 14, 23, 59)),                           // last minute
            tx(99, d(2026, 12, 15)),                                   // next cycle
            tx(4, d(2026, 12, 1), income: true),
            tx(5, d(2026, 12, 2), currency: "USD"),
            tx(12, d(2026, 12, 20), income: true, role: .payment),
            tx(50, d(2026, 12, 30)),                                   // future
        ]
        let list = ledger(items, now: d(2026, 12, 24)).statements()
        let closed = list[1]
        XCTAssertEqual(closed.purchases, 31.88, accuracy: 1e-9)    // 30 and USD 5 at 0.376
        XCTAssertEqual(closed.refunds, 4, accuracy: 1e-9)
        XCTAssertEqual(closed.spent, 27.88, accuracy: 1e-9)
        XCTAssertEqual(closed.paid, 12, accuracy: 1e-9)
        XCTAssertEqual(closed.remaining, 15.88, accuracy: 1e-9)
        XCTAssertEqual(closed.usd, 5, accuracy: 1e-9)
        XCTAssertTrue(closed.otherCurrencies.isEmpty)
        XCTAssertEqual(closed.items.count, 5)      // the payment is listed in the cycle it pays
        XCTAssertEqual(closed.state, .partlyPaid)
        XCTAssertEqual(list[0].spent, 99, accuracy: 1e-9)
        XCTAssertEqual(list[0].paid, 0, accuracy: 1e-9)
        XCTAssertEqual(list[0].state, .open)
    }

    func testUSDIsPartOfTheAmountToPay() {
        let items = [
            tx(20, d(2026, 12, 1), currency: "USD", category: .subscriptions),
            tx(5, d(2026, 12, 2), income: true, currency: "USD", category: .subscriptions),
            tx(10, d(2026, 12, 3)),
            tx(7, d(2026, 12, 4), currency: "EUR"),
        ]
        func closed(_ rate: Double, _ extra: [Expense] = []) -> CardLedger {
            CardLedger(all: items + extra, matcher: matcher(items), cycle: cycle, currency: "BHD", usdRate: rate, now: d(2026, 12, 24))
        }
        let s = closed(0.376).statements()[1]
        XCTAssertEqual(s.purchases, 17.52, accuracy: 1e-9)
        XCTAssertEqual(s.refunds, 1.88, accuracy: 1e-9)
        XCTAssertEqual(s.remaining, 15.64, accuracy: 1e-9)
        XCTAssertEqual(s.usdConverted, 5.64, accuracy: 1e-9)
        XCTAssertEqual(s.otherCurrencies, ["EUR": 7])                 // no rate, so listed apart
        XCTAssertEqual(s.byCategory.reduce(0) { $0 + $1.amount }, s.spent, accuracy: 1e-9)
        XCTAssertEqual(closed(0.376).runningSpend(s).last!.total, s.spent, accuracy: 1e-9)
        XCTAssertEqual(closed(0.4).statements()[1].remaining, 16, accuracy: 1e-9)
        // Paying it off leaves nothing due but the same spending.
        let paid = closed(0.376, [tx(15.64, d(2026, 12, 20), income: true, role: .payment)]).statements()[1]
        XCTAssertEqual(paid.state, .paid)
        XCTAssertEqual(paid.spent, 15.64, accuracy: 1e-9)
    }

    func testChosenCycleWins() {
        let payment = tx(40, d(2026, 12, 20), income: true, role: .payment)
        payment.cardCycleDate = cycle.anchor(d(2026, 12, 15))
        let list = ledger([tx(40, d(2026, 12, 16)), payment], now: d(2026, 12, 24)).statements()
        XCTAssertEqual(list[0].paid, 40, accuracy: 1e-9)
        XCTAssertEqual(list[0].spent, 40, accuracy: 1e-9)
        XCTAssertEqual(list[0].remaining, 0, accuracy: 1e-9)
        XCTAssertEqual(list[1].paid, 0, accuracy: 1e-9)
    }

    func testStates() {
        let buy = tx(30, d(2026, 12, 1))
        let paid = tx(30, d(2026, 12, 20), income: true, role: .payment)
        func state(_ items: [Expense], _ now: Date) -> CardStatement.State {
            ledger(items, now: now).statement(cycle.interval(containing: d(2026, 12, 1))).state
        }
        XCTAssertEqual(state([buy], d(2026, 12, 10)), .open)
        XCTAssertEqual(state([buy], d(2027, 1, 4, 20)), .unpaid)       // still the due day
        XCTAssertEqual(state([buy], d(2027, 1, 5)), .pastDue)
        XCTAssertEqual(state([buy, paid], d(2027, 1, 5)), .paid)
        XCTAssertEqual(state([], d(2027, 1, 5)), .nothingDue)
    }

    func testMatchesTheCardUnderItsDifferentNames() {
        let day = d(2026, 12, 1)
        let known = [tx(1, day, bank: "kfh cc ", account: "0000")]
        let m = matcher(known)
        XCTAssertTrue(m.matches(known[0]))
        XCTAssertTrue(m.matches(tx(1, day, bank: "KFH Credit Card")))
        XCTAssertTrue(m.matches(tx(1, day, bank: "KFH", account: "0000")))    // Apple Pay tap
        XCTAssertFalse(m.matches(tx(1, day, bank: "KFH", account: "1111")))   // debit card
        XCTAssertFalse(m.matches(tx(1, day, bank: "KFH")))
        XCTAssertFalse(m.matches(tx(1, day, bank: "Al Salam", account: "0000")))
    }

    func testMistypedCardNameStillCounts() {
        let m = matcher()
        for name in ["KFC CC", "kfc cc", "KHF CC", "KFHCC", "KF CC", "KFHH CC", "KFC Credit Card"] {
            XCTAssertTrue(m.isMisspelt(name), name)
            XCTAssertTrue(m.isCard(bank: name, account: nil), name)
        }
        for name in ["KFH CC", "KFH", "KFC", "KFH DC", "KIB CC", "NBK CC", "NBB CC", "Al Salam Bank", "CC", ""] {
            XCTAssertFalse(m.isMisspelt(name), name)
        }
        XCTAssertFalse(m.isMisspelt(nil))
        // A refund filed under Shopping lands on the card and comes off its spending.
        let s = ledger([tx(40, d(2026, 12, 16)), tx(15.93, d(2026, 12, 20), income: true, bank: "KFC CC")],
                       now: d(2026, 12, 24)).statements()[0]
        XCTAssertEqual(s.refunds, 15.93, accuracy: 1e-9)
        XCTAssertEqual(s.spent, 24.07, accuracy: 1e-9)
    }

    func testRecognisesBillPayments() {
        XCTAssertTrue(CardMatcher.isPaymentText("Payment of BHD 50.000 received on your Card no. XXXX0000"))
        XCTAssertTrue(CardMatcher.isPaymentText("Thank you for your payment of BHD 50.000"))
        XCTAssertTrue(CardMatcher.isPaymentText("BHD 50.000 debited from your account for credit card payment"))
        XCTAssertTrue(CardMatcher.isPaymentText("You transferred BHD 50.000 to your KFH Credit Card"))
        XCTAssertFalse(CardMatcher.isPaymentText("You have a Trx on your Card no. XXXX0000 from TALABAT for BHD  4.250 on 09-Dec at 1:15 PM"))
        XCTAssertFalse(CardMatcher.isPaymentText("Refund of BHD 4.000 received on your credit card"))
        XCTAssertFalse(CardMatcher.isPaymentText("Dear Customer, you have a purchase on your card ****0000 at LULU BH for BHD 4.000"))
        XCTAssertFalse(CardMatcher.isPaymentText("Credit card payment of BHD 4.000 at TALABAT"))
    }

    func testPaymentReportedByBothSidesCountsOnce() {
        let day = d(2026, 12, 20)
        let out = tx(50, day, bank: "KFH", raw: "BHD 50.000 debited for credit card payment")
        let onCard = tx(50, day.addingTimeInterval(3600), income: true, raw: "Payment of BHD 50.000 received on your card")
        let buy = tx(80, d(2026, 12, 1))
        XCTAssertEqual(ledger([buy, out, onCard], now: d(2026, 12, 24)).statements()[1].paid, 50, accuracy: 1e-9)
        XCTAssertEqual(ledger([buy, out], now: d(2026, 12, 24)).statements()[1].paid, 50, accuracy: 1e-9)
    }

    func testPaymentIsNeverIncomeOrSpending() {
        let e = tx(50, d(2026, 12, 20), raw: "Payment of BHD 50.000 received on your card")   // reads as money out
        XCTAssertTrue(ExpenseStore.applyCardRules(e, matcher()))
        XCTAssertFalse(e.isSpend)
        XCTAssertFalse(e.isEarning)
        XCTAssertEqual(e.cardRole, .payment)
        XCTAssertEqual(e.budgetAmount, 0)
    }

    func testAvailableCreditFromTheLatestMessage() throws {
        let items = [
            tx(5, d(2026, 12, 2), raw: "You have a Trx on your Card no. XXXX0000 from A for BHD  5.000 on 02-Dec Available Bal BHD 1,205.000."),
            tx(4, d(2026, 12, 9), raw: "You have a Trx on your Card no. XXXX0000 from B for BHD  4.000 on 09-Dec Available Bal BHD 1,201.500."),
        ]
        let c = try XCTUnwrap(ledger(items, now: d(2026, 12, 24)).availableCredit)
        XCTAssertEqual(c.amount, 1201.5, accuracy: 1e-9)
        XCTAssertEqual(c.currency, "BHD")
    }

    func testInstalmentPlanAddsOnePerCycleUntilItEnds() throws {
        let buy = tx(120, d(2026, 12, 20))
        let made = ExpenseStore.saveCardPlan(buy, months: 3, each: 42, firstCycle: d(2027, 1, 15), isNew: true, cycle: cycle)
        let all = [buy] + made
        defer {
            all.forEach { ExpenseStore.context.delete($0) }
            try? ExpenseStore.context.save()
        }
        XCTAssertEqual(made.count, 3)
        XCTAssertEqual(made.map(\.amount), [42, 42, 42])
        XCTAssertFalse(buy.isSpend)                                   // replaced, so not counted twice
        let l = ledger(all, now: d(2026, 12, 24))
        XCTAssertEqual(l.statements()[0].spent, 0, accuracy: 1e-9)
        XCTAssertEqual(l.upcoming().map(\.interval.start), [d(2027, 1, 15), d(2027, 2, 15), d(2027, 3, 15)])
        XCTAssertEqual(l.upcoming().map(\.spent), [42, 42, 42])
        let plan = try XCTUnwrap(l.plans().first)
        XCTAssertEqual(plan.billed, 0)
        XCTAssertEqual(try XCTUnwrap(plan.charges), 6, accuracy: 1e-9)
        XCTAssertEqual(ledger(all, now: d(2027, 2, 20)).plans().first?.billed, 2)
    }

    func testDeletingAPlanCountsThePurchaseAgain() throws {
        let buy = tx(120, d(2026, 12, 20))
        ExpenseStore.saveCardPlan(buy, months: 2, each: 61, firstCycle: d(2027, 1, 15), isNew: true, cycle: cycle)
        defer {
            ExpenseStore.context.delete(buy)
            try? ExpenseStore.context.save()
        }
        XCTAssertEqual(ExpenseStore.deleteSeries(try XCTUnwrap(buy.seriesID)), 2)
        XCTAssertTrue(buy.isSpend)
        XCTAssertNil(buy.seriesID)
    }

    func testCategoryNetsMoneyInAgainstMoneyOut() {
        let day = d(2026, 12, 1)
        let moved = tx(500, day)
        moved.isTransfer = true
        let t = FlowTotals([tx(155, day), tx(60, day, income: true), moved])
        XCTAssertEqual(t.net, -95, accuracy: 1e-9)
        XCTAssertEqual(t.netSpend, 95, accuracy: 1e-9)
        XCTAssertEqual(FlowTotals([tx(5, day, income: true)]).netSpend, 0)
    }

    func testBudgetsNetRefundsButNotSalary() {
        let day = d(2026, 12, 1)
        XCTAssertEqual(tx(10, day).budgetAmount, 10)
        XCTAssertEqual(tx(4, day, income: true).budgetAmount, -4)
        XCTAssertEqual(tx(900, day, income: true, category: .income).budgetAmount, 0)
    }

    func testCardColumnsSurviveExportAndImport() throws {
        let e = tx(25, d(2026, 12, 20), income: true, category: .transfer, role: .payment)
        e.cardCycleDate = cycle.anchor(d(2026, 11, 15))
        let csv = try String(contentsOf: CSVExporter.export([e]), encoding: .utf8)
        let row = try XCTUnwrap(CSVImport.rows(from: csv, defaultCurrency: "BHD").rows.first)
        XCTAssertEqual(row.kind, .transfer)
        XCTAssertEqual(row.cardRole, .payment)
        XCTAssertEqual(row.cardCycle, e.cardCycleDate)
    }
}
