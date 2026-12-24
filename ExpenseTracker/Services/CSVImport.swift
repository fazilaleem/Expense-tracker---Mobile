import Foundation
import SwiftData

/// One transaction read from a CSV file (from this app's Export CSV, the web / Android app's export, or a spreadsheet).
struct ImportedRow: Equatable {
    enum Kind: Equatable { case expense, income, transfer }
    var date: Date
    var amount: Double
    var currency: String
    var kind: Kind
    var categoryRaw: String
    var merchant: String
    var bank: String?
    var account: String?
    var source: ExpenseSource
    var note: String?
    var rawText: String?
    var series: String?
    var cardRole: CardRole?
    var cardCycle: Date?
}

/// Reading transactions from CSV. Header-driven, so column order doesn't matter.
enum CSVImport {

    /// Header names (lower-case, spaces/underscores removed) → field.
    private static let aliases: [String: String] = [
        "date": "date", "datetime": "date", "time": "date", "when": "date", "amount": "amount", "value": "amount",
        "currency": "currency", "cur": "currency", "type": "type", "direction": "type", "category": "category",
        "merchant": "merchant", "payee": "merchant", "description": "merchant", "bank": "bank", "account": "account",
        "card": "account", "source": "source", "note": "note", "notes": "note", "rawtext": "raw", "raw": "raw",
        "message": "raw", "sms": "raw", "series": "series", "cardrole": "cardrole", "cardcycle": "cardcycle",
    ]

    /// RFC 4180: quotes, doubled quotes, commas and line breaks inside quotes, CRLF, BOM.
    static func parse(_ text: String) -> [[String]] {
        var rows: [[String]] = [], row: [String] = [], field = "", quoted = false
        var chars = Array(text)
        if chars.first == "\u{FEFF}" { chars.removeFirst() }
        var i = 0
        while i < chars.count {
            let c = chars[i]
            if quoted {
                if c == "\"" {
                    if i + 1 < chars.count && chars[i + 1] == "\"" { field.append("\""); i += 1 } else { quoted = false }
                } else { field.append(c) }
            } else if c == "\"" {
                quoted = true
            } else if c == "," {
                row.append(field); field = ""
            } else if c == "\n" || c == "\r" || c == "\r\n" {
                row.append(field); field = ""; rows.append(row); row = []
            } else {
                field.append(c)
            }
            i += 1
        }
        if !field.isEmpty || !row.isEmpty { row.append(field); rows.append(row) }
        return rows.filter { $0.contains { !$0.trimmingCharacters(in: .whitespaces).isEmpty } }
    }

    static func rows(from text: String, defaultCurrency: String) -> (rows: [ImportedRow], errors: [String]) {
        let table = parse(text)
        guard table.count >= 2 else {
            return ([], ["The file has no transactions (a header row and at least one row are needed)."])
        }
        let map = table[0].map { h -> String? in
            aliases[h.lowercased().replacingOccurrences(of: " ", with: "").replacingOccurrences(of: "_", with: "")]
        }
        guard map.contains("date"), map.contains("amount") else {
            return ([], ["The header row needs at least a Date and an Amount column."])
        }
        var out: [ImportedRow] = [], errors: [String] = []
        for (n, cells) in table.dropFirst().enumerated() {
            var o: [String: String] = [:]
            for (j, f) in map.enumerated() {
                guard let f, o[f] == nil else { continue }
                o[f] = j < cells.count ? cells[j].trimmingCharacters(in: .whitespacesAndNewlines) : ""
            }
            let numText = (o["amount"] ?? "").filter { $0.isNumber || $0 == "." || $0 == "-" }
            guard let date = parseDate(o["date"] ?? ""), let num = Double(numText), abs(num) > 0 else {
                errors.append("Row \(n + 2): no valid date or amount"); continue
            }
            let type = (o["type"] ?? "").lowercased()
            let kind: ImportedRow.Kind = type.contains("transfer") ? .transfer
                : (type.contains("income") || type.contains("credit") || type.hasSuffix("in")) ? .income : .expense
            let cur = String((o["currency"] ?? "").uppercased().filter { $0.isLetter }.prefix(3))
            let category = nonEmpty(o["category"]) ?? (kind == .income ? ExpenseCategory.income.rawValue
                : kind == .transfer ? ExpenseCategory.transfer.rawValue : ExpenseCategory.other.rawValue)
            let digits = String((o["account"] ?? "").filter(\.isNumber).suffix(4))
            out.append(ImportedRow(date: date, amount: (abs(num) * 1000).rounded() / 1000,
                                   currency: cur.count == 3 ? cur : defaultCurrency, kind: kind, categoryRaw: category,
                                   merchant: nonEmpty(o["merchant"]) ?? "Unknown", bank: nonEmpty(o["bank"]),
                                   account: digits.isEmpty ? nil : digits, source: source(o["source"]),
                                   note: nonEmpty(o["note"]), rawText: nonEmpty(o["raw"]), series: nonEmpty(o["series"]),
                                   cardRole: o["cardrole"].flatMap(CardRole.init(rawValue:)),
                                   cardCycle: o["cardcycle"].flatMap(parseDate)))
        }
        return (out, errors)
    }

    private static func nonEmpty(_ s: String?) -> String? {
        guard let t = s?.trimmingCharacters(in: .whitespacesAndNewlines), !t.isEmpty else { return nil }
        return t
    }

    private static func source(_ s: String?) -> ExpenseSource {
        let t = (s ?? "").lowercased()
        if t.contains("sms") || t.contains("message") { return .sms }
        if t.contains("wallet") || t.contains("apple pay") { return .wallet }
        if t.contains("notif") { return .notification }
        return .manual
    }

    private static let isoFormatters: [ISO8601DateFormatter] = {
        let plain = ISO8601DateFormatter()
        let frac = ISO8601DateFormatter()
        frac.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return [plain, frac]
    }()

    private static let localFormatters: [DateFormatter] = [
        "yyyy-MM-dd HH:mm:ss", "yyyy-MM-dd HH:mm", "yyyy-MM-dd'T'HH:mm:ss", "yyyy-MM-dd'T'HH:mm", "yyyy-MM-dd",
        "dd/MM/yyyy HH:mm:ss", "dd/MM/yyyy HH:mm", "dd/MM/yyyy", "d/M/yyyy HH:mm", "d/M/yyyy",
    ].map { f in
        let df = DateFormatter()
        df.locale = Locale(identifier: "en_US_POSIX")
        df.timeZone = .current
        df.dateFormat = f
        return df
    }

    /// ISO 8601 (as both apps export), "2026-12-14 10:05", or day-first "14/12/2026 10:05". Date-only means noon.
    static func parseDate(_ s: String) -> Date? {
        let t = s.trimmingCharacters(in: .whitespaces)
        guard !t.isEmpty else { return nil }
        for f in isoFormatters { if let d = f.date(from: t) { return d } }
        for f in localFormatters {
            if let d = f.date(from: t) {
                return f.dateFormat.contains("HH") ? d : Calendar.current.date(bySettingHour: 12, minute: 0, second: 0, of: d)
            }
        }
        return nil
    }

    /// Already recorded: same currency and amount within 2 minutes (direction must match unless one is a transfer).
    static func isSame(_ a: ImportedRow, amount: Double, currency: String, date: Date, kind: ImportedRow.Kind) -> Bool {
        a.currency == currency && abs(a.amount - amount) < 0.0005 && abs(a.date.timeIntervalSince(date)) <= 120 &&
            (a.kind == kind || a.kind == .transfer || kind == .transfer)
    }
}

extension ExpenseStore {
    struct ImportSummary { var added = 0, skipped = 0, errors: [String] = [] }

    /// Adds the transactions in a CSV file, skipping ones that are already recorded. No alerts are sent.
    static func importCSV(_ text: String) -> ImportSummary {
        let parsed = CSVImport.rows(from: text, defaultCurrency: AppSettings.defaultCurrency)
        var summary = ImportSummary(errors: parsed.errors)
        let existing = (try? context.fetch(FetchDescriptor<Expense>())) ?? []
        var known: [ImportedRow] = existing.map { e in
            ImportedRow(date: e.date, amount: e.amount, currency: e.currency,
                        kind: e.isTransfer ? .transfer : (e.isIncome ? .income : .expense), categoryRaw: e.categoryRaw,
                        merchant: e.merchant, source: e.source)
        }
        let matcher = cardMatcher()
        var seriesIDs: [String: UUID] = [:]
        var touchedSeries: Set<UUID> = []
        for r in parsed.rows {
            if known.contains(where: { CSVImport.isSame($0, amount: r.amount, currency: r.currency, date: r.date, kind: r.kind) }) {
                summary.skipped += 1
                continue
            }
            let e = Expense(amount: r.amount, currency: r.currency, merchant: r.merchant,
                            category: ExpenseCategory(rawValue: r.categoryRaw) ?? .other, date: r.date, source: r.source,
                            isIncome: r.kind == .income, account: r.account, bank: r.bank, rawText: r.rawText,
                            note: r.note)
            e.categoryRaw = r.categoryRaw   // keeps custom categories from the other app
            e.isTransfer = r.kind == .transfer
            e.cardRole = r.cardRole
            e.cardCycleDate = r.cardCycle
            // A payment on the card itself is money in; one from another account is money out.
            if r.cardRole == .payment { e.isIncome = matcher.isCard(bank: r.bank, account: r.account) }
            if let s = r.series {
                let id = seriesIDs[s] ?? UUID(uuidString: s) ?? UUID()
                seriesIDs[s] = id
                e.seriesID = id
                touchedSeries.insert(id)
            }
            context.insert(e)
            known.append(r)
            summary.added += 1
        }
        try? context.save()
        // Number each split's instalments by date: "instalment 2/6".
        for id in touchedSeries {
            let items = series(id).sorted { $0.date < $1.date }
            for (i, e) in items.enumerated() { e.seriesIndex = i + 1; e.seriesCount = items.count }
        }
        try? context.save()
        // Imported money moves between your own accounts become transfers, as if recorded here.
        if summary.added > 0 {
            fixCardPayments()
            fixTransfers()
            CardReminder.refresh()
        }
        return summary
    }
}
