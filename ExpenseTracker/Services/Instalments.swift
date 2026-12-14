import Foundation

/// Splitting one amount into equal monthly instalments.
enum Instalments {
    static let minMonths = 2
    static let maxMonths = 12

    static func clampMonths(_ n: Int) -> Int { min(maxMonths, max(minMonths, n)) }

    /// Minor units: 3 for BHD/KWD/OMR, 0 for JPY, otherwise 2.
    static func decimals(for currency: String) -> Int {
        switch currency.uppercased() {
        case "BHD", "KWD", "OMR": return 3
        case "JPY": return 0
        default: return 2
        }
    }

    /// Equal parts rounded down to the currency's decimals; the last part absorbs the rounding so the sum is exact.
    static func split(total: Double, into n: Int, currency: String) -> [Double] {
        guard n > 1 else { return [total] }
        let f = pow(10, Double(decimals(for: currency)))
        let per = (total * f).rounded() / Double(n)
        let each = per.rounded(.down) / f
        let last = ((total - each * Double(n - 1)) * f).rounded() / f
        return Array(repeating: each, count: n - 1) + [last]
    }

    /// Same day of the month, `i` months later, clamped to the month's end (31 Jan + 1 → 28/29 Feb).
    static func addMonths(_ i: Int, to date: Date, calendar: Calendar = .current) -> Date {
        calendar.date(byAdding: .month, value: i, to: date) ?? date
    }
}
