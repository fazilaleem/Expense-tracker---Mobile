import Foundation
import SwiftData

/// Where a transaction record came from.
enum ExpenseSource: String, Codable, CaseIterable, Identifiable {
    case sms
    case wallet
    case manual
    case notification

    var id: String { rawValue }

    var label: String {
        switch self {
        case .sms: return "SMS"
        case .wallet: return "Apple Wallet"
        case .manual: return "Manual"
        case .notification: return "Notification"
        }
    }

    var symbol: String {
        switch self {
        case .sms: return "message.fill"
        case .wallet: return "wallet.pass.fill"
        case .manual: return "pencil"
        case .notification: return "bell.fill"
        }
    }
}

@Model
final class Expense {
    var id: UUID = UUID()
    var amount: Double = 0
    var currency: String = "USD"
    var merchant: String = ""
    var categoryRaw: String = ExpenseCategory.other.rawValue
    var date: Date = Date()
    var sourceRaw: String = ExpenseSource.manual.rawValue
    /// true = money in (refund / credit / salary). Excluded from spend totals.
    var isIncome: Bool = false
    /// Card / account suffix such as "1234", if found.
    var account: String?
    /// Bank or account name, e.g. "Emirates NBD". Auto-detected when recognised, otherwise blank for manual entry.
    var bank: String?
    /// Original SMS / notification text, kept for auditing and re-parsing.
    var rawText: String?
    var sender: String?
    var note: String?
    /// Set when the parser was unsure (e.g. no merchant found) so you can review it.
    var needsReview: Bool = false
    /// Optional supporting image (receipt, invoice…), stored outside the database file.
    @Attribute(.externalStorage) var photo: Data?
    var createdAt: Date = Date()
    /// Money moved between your own accounts. Counted as neither income nor spending.
    var isTransfer: Bool = false
    /// Instalments made by splitting one amount share this id.
    var seriesID: UUID?
    /// 1-based position in the series ("instalment 2/6").
    var seriesIndex: Int = 0
    var seriesCount: Int = 0
    /// What this is on the credit card, when known (see `CardRole`). nil = worked out from the text.
    var cardRoleRaw: String?
    /// A day in the billing cycle this entry was put in by hand. nil = by date.
    var cardCycleDate: Date?

    init(amount: Double,
         currency: String,
         merchant: String,
         category: ExpenseCategory,
         date: Date = .now,
         source: ExpenseSource,
         isIncome: Bool = false,
         account: String? = nil,
         bank: String? = nil,
         rawText: String? = nil,
         sender: String? = nil,
         note: String? = nil,
         needsReview: Bool = false) {
        self.id = UUID()
        self.amount = amount
        self.currency = currency
        self.merchant = merchant
        self.categoryRaw = category.rawValue
        self.date = date
        self.sourceRaw = source.rawValue
        self.isIncome = isIncome
        self.account = account
        self.bank = bank
        self.rawText = rawText
        self.sender = sender
        self.note = note
        self.needsReview = needsReview
        self.createdAt = .now
    }

    /// Display info – works for built-in and custom categories.
    var style: CategoryStyle { CategoryStyle.of(categoryRaw) }

    var category: ExpenseCategory {
        get { ExpenseCategory(rawValue: categoryRaw) ?? .other }
        set { categoryRaw = newValue.rawValue }
    }

    var source: ExpenseSource {
        get { ExpenseSource(rawValue: sourceRaw) ?? .manual }
        set { sourceRaw = newValue.rawValue }
    }

    var cardRole: CardRole? {
        get { cardRoleRaw.flatMap(CardRole.init(rawValue:)) }
        set { cardRoleRaw = newValue?.rawValue }
    }

    /// Merchant isn't meaningful when the parser couldn't find one.
    var hasMerchant: Bool {
        let m = merchant.trimmingCharacters(in: .whitespaces).lowercased()
        return !m.isEmpty && !["unknown", "apple pay", "cash"].contains(m)
    }

    /// Secondary row text: "12:16 PM · KFH" – time and bank only.
    var detailLine: String {
        var parts = [date.formatted(date: .omitted, time: .shortened)]
        if let b = bank, !b.isEmpty { parts.append(b) }
        if let i = instalmentLabel { parts.append(i) }
        if cardRole == .payment { parts.append("card payment") }
        if cardRole == .converted { parts.append("now in instalments") }
        return parts.joined(separator: " · ")
    }

    /// "Emirates NBD ••4321", "••4321", "Emirates NBD" or nil.
    var accountLabel: String? {
        let parts = [bank?.isEmpty == false ? bank : nil, account.map { "••\($0)" }].compactMap { $0 }
        return parts.isEmpty ? nil : parts.joined(separator: " ")
    }

    /// Amount signed from the point of view of spending (expenses positive).
    var signedSpend: Double { isTransfer ? 0 : (isIncome ? -amount : amount) }

    /// Effect on a budget: expenses add, refunds and other money in take off. Earnings filed under Income
    /// (salary) don't, otherwise a payday would hide the month's spending.
    var budgetAmount: Double {
        if isTransfer || (isIncome && categoryRaw == ExpenseCategory.income.rawValue) { return 0 }
        return isIncome ? -amount : amount
    }

    /// Counts towards spending totals and budgets.
    var isSpend: Bool { !isIncome && !isTransfer }
    /// Counts towards income totals.
    var isEarning: Bool { isIncome && !isTransfer }

    /// "+", "−" or "⇄ " in front of the amount.
    var amountPrefix: String { isTransfer ? "⇄ " : (isIncome ? "+" : "−") }

    var isInstalment: Bool { seriesID != nil && seriesCount > 1 }

    /// "instalment 2/6", or nil.
    var instalmentLabel: String? { isInstalment ? "instalment \(seriesIndex)/\(seriesCount)" : nil }
}
