import Foundation

/// The parts of a transaction needed to recognise a transfer between your own accounts.
struct TransferLeg {
    var isIncome: Bool
    var amount: Double
    var currency: String
    var date: Date
    var bank: String?
    var categoryRaw: String
    var rawText: String?
    var isTransfer: Bool = false
}

extension TransferLeg {
    init(_ e: Expense) {
        self.init(isIncome: e.isIncome, amount: e.amount, currency: e.currency, date: e.date, bank: e.bank,
                  categoryRaw: e.categoryRaw, rawText: e.rawText, isTransfer: e.isTransfer)
    }
}

/// An expense and an income of the same amount and currency within 15 minutes, from different (or unknown)
/// banks, where one side looks like a transfer, are money moved between your own accounts.
enum TransferMatcher {
    static let window: TimeInterval = 15 * 60

    private static let pattern =
        #"\b(transfer(?:red)?|trf|iban|fawri\+?|fawateer|benefit ?pay|beneficiary|own account|between accounts)\b"#

    static func looksLikeTransfer(_ l: TransferLeg) -> Bool {
        if l.categoryRaw == ExpenseCategory.transfer.rawValue { return true }
        guard let raw = l.rawText, !raw.isEmpty else { return false }
        return raw.range(of: pattern, options: [.regularExpression, .caseInsensitive]) != nil
    }

    static func isPair(_ a: TransferLeg, _ b: TransferLeg) -> Bool {
        guard !a.isTransfer, !b.isTransfer, a.isIncome != b.isIncome else { return false }
        guard a.currency == b.currency, abs(a.amount - b.amount) < 0.0005 else { return false }
        guard abs(a.date.timeIntervalSince(b.date)) <= window else { return false }
        if let x = a.bank?.trimmingCharacters(in: .whitespaces).lowercased(), !x.isEmpty,
           let y = b.bank?.trimmingCharacters(in: .whitespaces).lowercased(), !y.isEmpty, x == y { return false }
        return looksLikeTransfer(a) || looksLikeTransfer(b)
    }

    /// Index pairs (into `legs`, which must be sorted by date) that form transfers. Each leg is used once.
    static func findPairs(_ legs: [TransferLeg]) -> [(Int, Int)] {
        var used = Set<Int>()
        var pairs: [(Int, Int)] = []
        for i in legs.indices where !used.contains(i) && !legs[i].isTransfer {
            var j = i + 1
            while j < legs.count, legs[j].date.timeIntervalSince(legs[i].date) <= window {
                if !used.contains(j) && isPair(legs[i], legs[j]) {
                    used.insert(i); used.insert(j)
                    pairs.append((i, j))
                    break
                }
                j += 1
            }
        }
        return pairs
    }
}
