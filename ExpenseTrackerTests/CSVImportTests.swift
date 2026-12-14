import XCTest
@testable import ExpenseTracker

final class CSVImportTests: XCTestCase {

    func testQuotesCommasAndLineBreaks() {
        let rows = CSVImport.parse("\u{FEFF}a,b,c\r\n1,\"x, \"\"y\"\"\",\"two\nlines\"\r\n\r\n")
        XCTAssertEqual(rows, [["a", "b", "c"], ["1", "x, \"y\"", "two\nlines"]])
    }

    func testReadsTheWebAppExport() throws {
        let csv = """
        Date,Merchant,Category,Amount,Currency,Type,Source,Bank,Account,Note,Raw Text,Series
        2026-10-01T08:15:00.000Z,Talabat,Food & Dining,4.250,BHD,Expense,SMS,KFH,1234,,"BHD 4.250 debited, at TALABAT",
        2026-10-02T09:00:00.000Z,Salary,Income,"1,200.000",BHD,Income,Manual,NBB,,,,
        2026-10-03T10:00:00.000Z,Unknown,Transfers,50.000,BHD,Transfer,Manual,KFH,,,,
        2026-10-31T10:00:00.000Z,Sharaf DG,Shopping,33.333,BHD,Expense,Manual,,,Instalment 1/3 of BHD 100.000,,0b6d5c2e-1111-4a5b-9c3d-1234567890ab
        not a date,X,Other,1,BHD,Expense,,,,,,
        """
        let (rows, errors) = CSVImport.rows(from: csv, defaultCurrency: "USD")
        XCTAssertEqual(rows.count, 4)
        XCTAssertEqual(errors.count, 1)
        let t = rows[0]
        XCTAssertEqual(t.amount, 4.25, accuracy: 1e-9)
        XCTAssertEqual(t.currency, "BHD")
        XCTAssertEqual(t.kind, .expense)
        XCTAssertEqual(t.source, .sms)
        XCTAssertEqual(t.account, "1234")
        XCTAssertEqual(t.rawText, "BHD 4.250 debited, at TALABAT")
        XCTAssertEqual(t.date, try XCTUnwrap(ISO8601DateFormatter().date(from: "2026-10-01T08:15:00Z")))
        XCTAssertEqual(rows[1].kind, .income)
        XCTAssertEqual(rows[1].amount, 1200, accuracy: 1e-9)
        XCTAssertEqual(rows[2].kind, .transfer)
        XCTAssertEqual(rows[2].categoryRaw, ExpenseCategory.transfer.rawValue)
        XCTAssertEqual(rows[3].series, "0b6d5c2e-1111-4a5b-9c3d-1234567890ab")
    }

    func testColumnsInAnyOrderAndDayFirstDates() throws {
        let (rows, errors) = CSVImport.rows(from: "amount,date,description\n-12.5,14/12/2026 18:30,Coffee\n",
                                            defaultCurrency: "AED")
        XCTAssertTrue(errors.isEmpty)
        let r = try XCTUnwrap(rows.first)
        XCTAssertEqual(r.amount, 12.5, accuracy: 1e-9)
        XCTAssertEqual(r.currency, "AED")
        XCTAssertEqual(r.merchant, "Coffee")
        let c = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: r.date)
        XCTAssertEqual([c.year, c.month, c.day, c.hour, c.minute], [2026, 12, 14, 18, 30])
    }

    func testNeedsDateAndAmountColumns() {
        let (rows, errors) = CSVImport.rows(from: "foo,bar\n1,2\n", defaultCurrency: "BHD")
        XCTAssertTrue(rows.isEmpty)
        XCTAssertEqual(errors.count, 1)
    }

    func testDuplicateRule() {
        let d = Date(timeIntervalSince1970: 1_800_000_000)
        let a = ImportedRow(date: d, amount: 4.25, currency: "BHD", kind: .expense, categoryRaw: "Other",
                            merchant: "X", source: .sms)
        XCTAssertTrue(CSVImport.isSame(a, amount: 4.25, currency: "BHD", date: d.addingTimeInterval(90), kind: .expense))
        XCTAssertTrue(CSVImport.isSame(a, amount: 4.25, currency: "BHD", date: d, kind: .transfer))
        XCTAssertFalse(CSVImport.isSame(a, amount: 4.25, currency: "BHD", date: d.addingTimeInterval(180), kind: .expense))
        XCTAssertFalse(CSVImport.isSame(a, amount: 4.25, currency: "BHD", date: d, kind: .income))
        XCTAssertFalse(CSVImport.isSame(a, amount: 4.25, currency: "USD", date: d, kind: .expense))
    }
}
