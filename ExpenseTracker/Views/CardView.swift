import SwiftUI
import SwiftData
import Charts

/// Credit card tab: what's payable, what's been spent this cycle, and past cycles.
struct CardView: View {
    @Query(sort: \Expense.date, order: .reverse) private var all: [Expense]
    @AppStorage(SettingsKey.defaultCurrency) private var currency = AppSettings.defaultCurrency
    @AppStorage(SettingsKey.cardLabel) private var label = CardDefaults.label
    @AppStorage(SettingsKey.cardLast4) private var last4 = ""
    @AppStorage(SettingsKey.cardStartDay) private var startDay = CardDefaults.startDay
    @AppStorage(SettingsKey.cardDueDay) private var dueDay = CardDefaults.dueDay
    @State private var showSettings = false

    private let cal = Calendar.current
    private var cycle: CardCycle { CardCycle(startDay: startDay, dueDay: dueDay) }

    /// Current cycle first, then back to the first one with card transactions (at most 13).
    private func statements() -> [CardStatement] {
        let matcher = CardMatcher(label: label, last4: last4, expenses: all)
        let items = all.filter(matcher.matches)
        let oldest = items.last?.date ?? .now
        var interval = cycle.interval(containing: .now)
        var out: [CardStatement] = []
        repeat {
            out.append(CardStatement(interval: interval, cycle: cycle, cardItems: items, currency: currency))
            interval = cycle.previous(interval)
        } while out.count < 13 && (interval.end > oldest || out.count < 2)
        return out
    }

    var body: some View {
        let list = statements()
        let current = list[0], last = list[1]
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    payableCard(last).appearAnimation()
                    currentCard(current).appearAnimation(delay: 0.05)
                    if list.contains(where: { $0.payable > 0 }) { chartCard(list).appearAnimation(delay: 0.1) }
                    cyclesCard(list).appearAnimation(delay: 0.15)
                    Text("Worked out from the transactions recorded in this app. Your bank's statement can differ, for example with fees or purchases that post after the cycle closes.")
                        .font(.caption).foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.horizontal, 4)
                }
                .padding(16)
            }
            .scrollIndicators(.hidden)
            .themedBackground()
            .navigationTitle(label.isEmpty ? "Credit card" : label)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button { showSettings = true } label: { Image(systemName: "slider.horizontal.3") }
                        .accessibilityLabel("Card settings")
                }
            }
            .navigationDestination(isPresented: $showSettings) { CardSettingsView() }
        }
    }

    // MARK: Cards

    /// The cycle that has closed and is waiting to be paid.
    private func payableCard(_ s: CardStatement) -> some View {
        let days = cal.dateComponents([.day], from: cal.startOfDay(for: .now), to: s.dueDate).day ?? 0
        let when = days > 1 ? "in \(days) days" : days == 1 ? "tomorrow" : days == 0 ? "today" : "date passed"
        return NavigationLink { CardCycleView(statement: s, currency: currency) } label: {
            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    Text("Payable by \(day(s.dueDate))").font(.subheadline.weight(.medium))
                    Spacer()
                    Text(when).font(.caption.weight(.semibold))
                        .padding(.horizontal, 10).padding(.vertical, 6)
                        .background(.white.opacity(0.16), in: Capsule())
                }
                Text(Formatters.money(s.paid > 0 ? s.remaining : s.payable, currency))
                    .font(.system(size: 40, weight: .bold, design: .rounded))
                    .minimumScaleFactor(0.5).lineLimit(1)
                Text("Cycle \(range(s))").font(.subheadline)
                if s.paid > 0 {
                    Text("\(Formatters.money(s.payable, currency)) billed · \(Formatters.money(s.paid, currency)) paid")
                        .font(.footnote)
                }
                if let other = otherText(s) { Text(other).font(.footnote) }
            }
            .foregroundStyle(.white)
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.heroGradient)
            .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
        }
        .buttonStyle(.plain)
    }

    private func currentCard(_ s: CardStatement) -> some View {
        let left = (cal.dateComponents([.day], from: cal.startOfDay(for: .now), to: s.closingDay).day ?? 0) + 1
        return NavigationLink { CardCycleView(statement: s, currency: currency) } label: {
            VStack(alignment: .leading, spacing: 14) {
                SectionTitle(title: "Current cycle", trailing: range(s))
                Text(Formatters.money(s.payable, currency))
                    .font(.system(.title, design: .rounded).weight(.bold))
                    .lineLimit(1).minimumScaleFactor(0.6)
                HStack(spacing: 10) {
                    MetricTile(title: "Payment due", value: day(s.dueDate), symbol: "calendar")
                    MetricTile(title: "Days left in cycle", value: "\(left)", symbol: "hourglass")
                }
                if let other = otherText(s) { Text(other).font(.caption).foregroundStyle(.secondary) }
            }
            .card()
        }
        .buttonStyle(.plain)
    }

    private func chartCard(_ list: [CardStatement]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title: "Spent by cycle")
            Chart(Array(list.prefix(6).reversed())) { s in
                BarMark(x: .value("Cycle", s.closingDay.formatted(.dateTime.day().month(.abbreviated))),
                        y: .value("Spent", max(s.payable, 0)), width: .ratio(0.55))
                    .foregroundStyle(s.id == list[0].id ? AnyShapeStyle(Theme.emerald.opacity(0.4))
                                     : AnyShapeStyle(Theme.emerald.gradient))
                    .cornerRadius(5)
            }
            .chartYAxis {
                AxisMarks(position: .leading) { _ in
                    AxisGridLine().foregroundStyle(Theme.cardStroke)
                    AxisValueLabel()
                }
            }
            .frame(height: 170)
            Text("Labelled by closing day. The lighter bar is still open.").font(.caption).foregroundStyle(.secondary)
        }
        .card()
    }

    private func cyclesCard(_ list: [CardStatement]) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            SectionTitle(title: "Cycles", trailing: "Payable").padding(.bottom, 6)
            ForEach(list) { s in
                NavigationLink { CardCycleView(statement: s, currency: currency) } label: {
                    HStack(spacing: 12) {
                        IconTile(symbol: "creditcard.fill", color: Theme.emerald, size: 36)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(range(s)).font(.subheadline.weight(.semibold))
                            Text("Due \(day(s.dueDate)) · \(s.items.count) transaction\(s.items.count == 1 ? "" : "s")")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Text(Formatters.money(s.payable, currency))
                            .font(.subheadline.weight(.semibold)).monospacedDigit()
                        Image(systemName: "chevron.right").font(.caption2.weight(.bold)).foregroundStyle(.tertiary)
                    }
                    .padding(.vertical, 6)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        }
        .card()
    }

    private func day(_ d: Date) -> String { d.formatted(.dateTime.day().month(.abbreviated)) }
    private func range(_ s: CardStatement) -> String { "\(day(s.interval.start)) – \(day(s.closingDay))" }
    private func otherText(_ s: CardStatement) -> String? { CardCycleView.otherText(s) }
}

/// Every transaction in one billing cycle.
struct CardCycleView: View {
    let statement: CardStatement
    let currency: String

    /// "Plus USD 27.00, not converted", or nil.
    static func otherText(_ s: CardStatement) -> String? {
        let parts = s.otherCurrencies.filter { abs($0.value) > 0.0005 }.sorted { $0.key < $1.key }
            .map { Formatters.money($0.value, $0.key) }
        return parts.isEmpty ? nil : "Plus \(parts.joined(separator: " and ")), not converted"
    }

    var body: some View {
        List {
            Section {
                LabeledContent("Purchases", value: Formatters.money(statement.purchases, currency))
                LabeledContent("Refunds", value: Formatters.money(statement.refunds, currency))
                LabeledContent("Payable") {
                    Text(Formatters.money(statement.payable, currency)).fontWeight(.bold).foregroundStyle(.primary)
                }
                if statement.paid > 0 {
                    LabeledContent("Paid", value: Formatters.money(statement.paid, currency))
                    LabeledContent("Still to pay", value: Formatters.money(statement.remaining, currency))
                }
                LabeledContent("Payment due", value: statement.dueDate.formatted(.dateTime.day().month(.wide).year()))
            } footer: {
                if let other = Self.otherText(statement) { Text(other) }
            }
            .listRowBackground(Theme.card)
            Section("Transactions") {
                if statement.items.isEmpty { Text("Nothing recorded on the card in this cycle.").foregroundStyle(.secondary) }
                ForEach(statement.items) { e in
                    NavigationLink { ExpenseEditView(expense: e) } label: { DatedExpenseRow(expense: e) }
                }
            }
            .listRowBackground(Theme.card)
        }
        .scrollContentBackground(.hidden)
        .themedBackground()
        .navigationTitle("\(statement.interval.start.formatted(.dateTime.day().month(.abbreviated))) – \(statement.closingDay.formatted(.dateTime.day().month(.abbreviated)))")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// A transaction row with its date above it, for lists that aren't grouped by day.
struct DatedExpenseRow: View {
    let expense: Expense
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(expense.date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated))
                 + (expense.hasMerchant ? " · \(expense.merchant)" : ""))
                .font(.caption.weight(.medium)).foregroundStyle(.secondary).lineLimit(1)
            ExpenseRow(expense: expense)
        }
    }
}

struct CardSettingsView: View {
    @AppStorage(SettingsKey.cardLabel) private var label = CardDefaults.label
    @AppStorage(SettingsKey.cardLast4) private var last4 = ""
    @AppStorage(SettingsKey.cardStartDay) private var startDay = CardDefaults.startDay
    @AppStorage(SettingsKey.cardDueDay) private var dueDay = CardDefaults.dueDay

    var body: some View {
        Form {
            Section {
                TextField("Bank / account name", text: $label)
                TextField("Last 4 digits (optional)", text: $last4)
                    .keyboardType(.numberPad)
                    .onChange(of: last4) { _, new in
                        let digits = String(new.filter(\.isNumber).suffix(4))
                        if digits != new { last4 = digits }
                    }
            } header: {
                Text("Card")
            } footer: {
                Text("Transactions with this bank or account name count towards the card.")
            }
            .listRowBackground(Theme.card)
            Section {
                Stepper("Cycle starts on day \(startDay)", value: $startDay, in: 1...28)
                Stepper("Payment due on day \(dueDay)", value: $dueDay, in: 1...28)
            } header: {
                Text("Billing cycle")
            } footer: {
                Text("The payment is due in the month after the cycle closes.")
            }
            .listRowBackground(Theme.card)
        }
        .scrollContentBackground(.hidden)
        .themedBackground()
        .navigationTitle("Card settings")
        .navigationBarTitleDisplayMode(.inline)
    }
}
