import XCTest
@testable import ExpenseTracker

final class CardCycleTests: XCTestCase {

    private var cal: Calendar = {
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
                    category: ExpenseCategory = .shopping) -> Expense {
        Expense(amount: amount, currency: currency, merchant: "Shop", category: category, date: date, source: .sms,
                isIncome: income, account: account, bank: bank, rawText: raw)
    }

    func testCycleRunsFrom15thTo14thAndIsDueOnThe4th() {
        let i = cycle.interval(containing: d(2026, 12, 14, 23, 59))
        XCTAssertEqual(i.start, d(2026, 11, 15))
        XCTAssertEqual(cycle.closingDay(i), d(2026, 12, 14))
        XCTAssertEqual(cycle.dueDate(i), d(2027, 1, 4))

        let n = cycle.interval(containing: d(2026, 12, 15))
        XCTAssertEqual(n.start, d(2026, 12, 15))
        XCTAssertEqual(cycle.closingDay(n), d(2027, 1, 14))
        XCTAssertEqual(cycle.dueDate(n), d(2027, 2, 4))
        XCTAssertEqual(cycle.previous(n), i)
        XCTAssertEqual(cycle.next(i), n)
    }

    func testStatementTotals() {
        let items = [
            tx(10, d(2026, 11, 15)),                                   // first moment of the cycle
            tx(20, d(2026, 12, 14, 23, 59)),                           // last minute
            tx(99, d(2026, 12, 15)),                                   // next cycle
            tx(4, d(2026, 12, 1), income: true, raw: "Refund from Shop BHD 4.000"),
            tx(5, d(2026, 12, 2), currency: "USD"),
            tx(12, d(2026, 12, 20), income: true, raw: "Payment of BHD 12.000 received on your card"),
            tx(50, d(2026, 12, 30)),                                   // future
        ]
        let now = d(2026, 12, 24)
        let i = cycle.interval(containing: d(2026, 12, 1))
        let s = CardStatement(interval: i, cycle: cycle, cardItems: items, currency: "BHD", now: now)
        XCTAssertEqual(s.purchases, 30, accuracy: 1e-9)
        XCTAssertEqual(s.refunds, 4, accuracy: 1e-9)
        XCTAssertEqual(s.payable, 26, accuracy: 1e-9)
        XCTAssertEqual(s.paid, 12, accuracy: 1e-9)
        XCTAssertEqual(s.remaining, 14, accuracy: 1e-9)
        XCTAssertEqual(s.otherCurrencies, ["USD": 5])
        XCTAssertEqual(s.items.count, 4)

        // The bill payment doesn't reduce the open cycle, and the future purchase isn't counted yet.
        let open = CardStatement(interval: cycle.next(i), cycle: cycle, cardItems: items, currency: "BHD", now: now)
        XCTAssertEqual(open.payable, 99, accuracy: 1e-9)
    }

    func testMatchesLabelAndApplePayWithTheSameCard() {
        let day = d(2026, 12, 1)
        let known = [tx(1, day, bank: "kfh cc ", account: "0000")]
        let m = CardMatcher(label: "KFH CC", last4: "", expenses: known)
        XCTAssertTrue(m.matches(known[0]))
        XCTAssertTrue(m.matches(tx(1, day, bank: "KFH", account: "0000")))    // Apple Pay tap
        XCTAssertFalse(m.matches(tx(1, day, bank: "KFH", account: "1111")))   // debit card
        XCTAssertFalse(m.matches(tx(1, day, bank: "KFH")))
        XCTAssertFalse(m.matches(tx(1, day, bank: "Al Salam", account: "0000")))
    }

    func testTotalsKeepBothDirections() {
        let day = d(2026, 12, 1)
        let moved = tx(500, day)
        moved.isTransfer = true
        let t = FlowTotals([tx(155, day), tx(60, day, income: true), moved])
        XCTAssertEqual(t.spent, 155, accuracy: 1e-9)
        XCTAssertEqual(t.received, 60, accuracy: 1e-9)
        XCTAssertEqual(t.net, -95, accuracy: 1e-9)
    }
}
