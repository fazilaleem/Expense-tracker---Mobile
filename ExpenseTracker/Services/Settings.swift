import Foundation

/// Keys for @AppStorage / UserDefaults.
enum SettingsKey {
    static let defaultCurrency = "defaultCurrency"
    static let monthlyBudget = "monthlyBudget"
    static let notifyOnLog = "notifyOnLog"
    static let mergeDuplicates = "mergeDuplicates"
    static let ignoreIncome = "ignoreIncome"
    static let hasOnboarded = "hasOnboarded"
    static let budgetAlerts = "budgetAlerts"
    static let appLock = "appLock"
    static let cardLabel = "cardLabel"
    static let cardLast4 = "cardLast4"
    static let cardStartDay = "cardStartDay"
    static let cardDueDay = "cardDueDay"
    static let cardReminders = "cardReminders"
    static let cardUSDRate = "cardUSDRate"
}

/// The owner's credit card: cycle 15th–14th, payment due on the 4th of the next month.
enum CardDefaults {
    static let label = "KFH CC"
    static let startDay = 15
    static let dueDay = 4
    /// BHD for 1 USD: the dinar's fixed rate.
    static let usdRate = 0.376
}

enum AppSettings {
    static var defaultCurrency: String {
        UserDefaults.standard.string(forKey: SettingsKey.defaultCurrency) ?? "BHD"
    }
    static var notifyOnLog: Bool {
        UserDefaults.standard.object(forKey: SettingsKey.notifyOnLog) as? Bool ?? true
    }
    static var mergeDuplicates: Bool {
        UserDefaults.standard.object(forKey: SettingsKey.mergeDuplicates) as? Bool ?? true
    }
    /// When true, incoming credits (salary, refunds) from SMS are not recorded at all.
    static var ignoreIncome: Bool {
        UserDefaults.standard.object(forKey: SettingsKey.ignoreIncome) as? Bool ?? false
    }

    static var cardLabel: String {
        UserDefaults.standard.string(forKey: SettingsKey.cardLabel) ?? CardDefaults.label
    }
    static var cardLast4: String { UserDefaults.standard.string(forKey: SettingsKey.cardLast4) ?? "" }
    static var cardCycle: CardCycle {
        CardCycle(startDay: UserDefaults.standard.object(forKey: SettingsKey.cardStartDay) as? Int ?? CardDefaults.startDay,
                  dueDay: UserDefaults.standard.object(forKey: SettingsKey.cardDueDay) as? Int ?? CardDefaults.dueDay)
    }
    /// BHD the card charges for 1 USD.
    static var cardUSDRate: Double {
        let saved = UserDefaults.standard.double(forKey: SettingsKey.cardUSDRate)
        return saved > 0 ? saved : CardDefaults.usdRate
    }
    static var cardReminders: Bool {
        UserDefaults.standard.object(forKey: SettingsKey.cardReminders) as? Bool ?? true
    }

    /// One-time switch of the main currency to BHD (the owner's local currency).
    static func applyLocalCurrencyOnce() {
        let key = "didSetLocalCurrencyBHD"
        guard !UserDefaults.standard.bool(forKey: key) else { return }
        UserDefaults.standard.set("BHD", forKey: SettingsKey.defaultCurrency)
        UserDefaults.standard.set(true, forKey: key)
    }

    static let commonCurrencies = ["BHD", "KWD", "SAR", "AED", "QAR", "OMR", "USD", "EUR", "GBP", "INR", "PKR", "CAD", "AUD", "SGD", "MYR", "JPY", "NGN", "KES", "ZAR", "LKR", "BDT", "NPR", "EGP", "TRY", "PHP"]
}
