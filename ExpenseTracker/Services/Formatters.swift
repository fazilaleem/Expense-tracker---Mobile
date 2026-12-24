import Foundation

enum Formatters {
    static func money(_ value: Double, _ currency: String) -> String {
        // Uses each currency's own minor units: 2 for AED/USD, 3 for BHD/KWD/OMR, 0 for JPY.
        value.formatted(.currency(code: currency))
    }

    /// With "+" for money in and "−" for money out.
    static func signedMoney(_ value: Double, _ currency: String) -> String {
        let text = money(abs(value), currency)
        return abs(value) < 0.0005 ? text : (value > 0 ? "+" : "−") + text
    }

    static func compactMoney(_ value: Double, _ currency: String) -> String {
        value.formatted(.currency(code: currency).precision(.fractionLength(0)))
    }
}

enum CSVExporter {
    static func export(_ expenses: [Expense]) -> URL {
        // Same columns as the web / Android app's Export CSV, so either app can import the other's file.
        var rows = ["Date,Merchant,Category,Amount,Currency,Type,Source,Bank,Account,Note,Raw Text,Series,Card Role,Card Cycle"]
        let df = ISO8601DateFormatter()
        for e in expenses.sorted(by: { $0.date < $1.date }) {
            rows.append([
                df.string(from: e.date),
                e.merchant,
                e.categoryRaw,
                String(format: "%.\(Instalments.decimals(for: e.currency))f", e.amount),
                e.currency,
                e.isTransfer ? "Transfer" : (e.isIncome ? "Income" : "Expense"),
                e.source.label,
                e.bank ?? "",
                e.account ?? "",
                e.note ?? "",
                e.rawText ?? "",
                e.seriesID?.uuidString ?? "",
                e.cardRoleRaw ?? "",
                e.cardCycleDate.map(df.string(from:)) ?? ""
            ].map(escape).joined(separator: ","))
        }
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("expenses-\(Int(Date().timeIntervalSince1970)).csv")
        try? rows.joined(separator: "\n").write(to: url, atomically: true, encoding: .utf8)
        return url
    }

    private static func escape(_ field: String) -> String {
        let f = field.replacingOccurrences(of: "\"", with: "\"\"")
        return f.contains(where: { $0 == "," || $0 == "\"" || $0 == "\n" || $0 == "\r" || $0 == "\r\n" }) ? "\"\(f)\"" : f
    }
}
