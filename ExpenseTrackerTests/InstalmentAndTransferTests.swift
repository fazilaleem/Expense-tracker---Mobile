import XCTest
@testable import ExpenseTracker

final class InstalmentTests: XCTestCase {

    func testEqualSplitSumsExactly() {
        let parts = Instalments.split(total: 100, into: 3, currency: "BHD")
        XCTAssertEqual(parts.count, 3)
        XCTAssertEqual(parts[0], 33.333, accuracy: 0.0000001)
        XCTAssertEqual(parts[1], 33.333, accuracy: 0.0000001)
        XCTAssertEqual(parts[2], 33.334, accuracy: 0.0000001)
        XCTAssertEqual(parts.reduce(0, +), 100, accuracy: 0.0000001)
    }

    func testTwoDecimalCurrencyAndEvenSplit() {
        let parts = Instalments.split(total: 1200, into: 12, currency: "AED")
        XCTAssertEqual(parts, Array(repeating: 100, count: 12))
        let odd = Instalments.split(total: 10, into: 3, currency: "USD")
        XCTAssertEqual(odd[0], 3.33, accuracy: 0.0000001)
        XCTAssertEqual(odd[2], 3.34, accuracy: 0.0000001)
    }

    func testZeroDecimalCurrency() {
        let parts = Instalments.split(total: 1000, into: 3, currency: "JPY")
        XCTAssertEqual(parts, [333, 333, 334])
    }

    func testMonthsAreCappedAtTwelve() {
        XCTAssertEqual(Instalments.clampMonths(24), 12)
        XCTAssertEqual(Instalments.clampMonths(1), 2)
        XCTAssertEqual(Instalments.clampMonths(6), 6)
    }

    func testSameDayEachMonthClampedToMonthEnd() {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "Asia/Bahrain")!
        let jan31 = cal.date(from: DateComponents(year: 2028, month: 1, day: 31, hour: 10))!
        let feb = Instalments.addMonths(1, to: jan31, calendar: cal)
        XCTAssertEqual(cal.component(.month, from: feb), 2)
        XCTAssertEqual(cal.component(.day, from: feb), 29)   // 2028 is a leap year
        let mar = Instalments.addMonths(2, to: jan31, calendar: cal)
        XCTAssertEqual(cal.component(.day, from: mar), 31)   // counted from the start, so no drift
    }
}

final class TransferMatcherTests: XCTestCase {

    private let t0 = Date(timeIntervalSince1970: 1_800_000_000)

    private func leg(_ income: Bool, _ amount: Double = 250, bank: String? = nil, minutes: Double = 0,
                     raw: String? = nil, category: String = ExpenseCategory.other.rawValue,
                     currency: String = "BHD") -> TransferLeg {
        TransferLeg(isIncome: income, amount: amount, currency: currency, date: t0.addingTimeInterval(minutes * 60),
                    bank: bank, categoryRaw: category, rawText: raw)
    }

    func testOutAndInBetweenOwnAccountsIsATransfer() {
        let out = leg(false, bank: "KFH", raw: "BHD 250.000 transferred via Fawri+ to IBAN BH12...")
        let inn = leg(true, bank: "NBB", minutes: 3, raw: "Your account was credited with BHD 250.000")
        XCTAssertTrue(TransferMatcher.isPair(out, inn))
        XCTAssertTrue(TransferMatcher.isPair(inn, out))
    }

    func testTransfersCategoryAloneIsEnough() {
        let out = leg(false, bank: "KFH", category: ExpenseCategory.transfer.rawValue)
        XCTAssertTrue(TransferMatcher.isPair(out, leg(true)))
    }

    func testNeedsSomethingThatLooksLikeATransfer() {
        XCTAssertFalse(TransferMatcher.isPair(leg(false, bank: "KFH", raw: "Purchase at Carrefour"),
                                              leg(true, bank: "NBB", raw: "Refund from Carrefour")))
    }

    func testSameBankIsNotATransfer() {
        XCTAssertFalse(TransferMatcher.isPair(leg(false, bank: "KFH", raw: "transfer"), leg(true, bank: "kfh ")))
    }

    func testMustBeWithinFifteenMinutesSameAmountAndCurrency() {
        let out = leg(false, raw: "Transfer to own account")
        XCTAssertFalse(TransferMatcher.isPair(out, leg(true, minutes: 16)))
        XCTAssertFalse(TransferMatcher.isPair(out, leg(true, 249)))
        XCTAssertFalse(TransferMatcher.isPair(out, leg(true, currency: "USD")))
        XCTAssertFalse(TransferMatcher.isPair(out, leg(false)))   // two expenses
    }

    func testFindPairsUsesEachLegOnce() {
        let legs = [
            leg(false, raw: "IBAN transfer"),
            leg(true, minutes: 1),
            leg(true, minutes: 2),
            leg(false, 40, minutes: 5, raw: "Coffee"),
        ]
        let pairs = TransferMatcher.findPairs(legs)
        XCTAssertEqual(pairs.count, 1)
        XCTAssertEqual(pairs.first?.0, 0)
        XCTAssertEqual(pairs.first?.1, 1)
    }
}
