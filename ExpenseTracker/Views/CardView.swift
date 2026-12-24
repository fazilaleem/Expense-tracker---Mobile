import SwiftUI
import SwiftData
import Charts

/// Credit card tab: what's payable, this cycle's spending, payments, instalments and past cycles.
struct CardView: View {
    @Query(sort: \Expense.date, order: .reverse) private var all: [Expense]
    @AppStorage(SettingsKey.defaultCurrency) private var currency = AppSettings.defaultCurrency
    // Read here so the tab refreshes when the card settings change.
    @AppStorage(SettingsKey.cardLabel) private var label = CardDefaults.label
    @AppStorage(SettingsKey.cardLast4) private var last4 = ""
    @AppStorage(SettingsKey.cardStartDay) private var startDay = CardDefaults.startDay
    @AppStorage(SettingsKey.cardDueDay) private var dueDay = CardDefaults.dueDay
    @AppStorage(SettingsKey.cardUSDRate) private var usdRate = CardDefaults.usdRate

    private enum Sheet: String, Identifiable {
        case payment, purchase, refund
        var id: String { rawValue }
    }
    private enum Trend: String, CaseIterable, Identifiable {
        case cycles = "By cycle", current = "This cycle"
        var id: String { rawValue }
    }
    @State private var sheet: Sheet?
    @State private var showSettings = false
    @State private var showDemoCycle = false
    @State private var trend: Trend = .cycles

    private let cal = Calendar.current

    private func makeLedger() -> CardLedger {
        CardLedger(all: all, matcher: CardMatcher(label: label, last4: last4, expenses: all),
                   cycle: CardCycle(startDay: startDay, dueDay: dueDay), currency: currency,
                   usdRate: usdRate > 0 ? usdRate : CardDefaults.usdRate)
    }

    var body: some View {
        let ledger = makeLedger()
        let list = ledger.statements()
        let plans = ledger.plans()
        let upcoming = ledger.upcoming()
        NavigationStack {
            ScrollViewReader { proxy in
                ScrollView {
                    VStack(spacing: 16) {
                        payableCard(list[1]).appearAnimation()
                        currentCard(list[0], ledger).appearAnimation(delay: 0.05)
                        trendCard(list, ledger).appearAnimation(delay: 0.1).id("trend")
                        if !plans.isEmpty { plansCard(plans).id("plans") }
                        if !upcoming.isEmpty { upcomingCard(upcoming) }
                        cyclesCard(list)
                        Text("Worked out from the transactions recorded in this app. Your bank's statement can differ, for example with fees or purchases that post after the cycle closes.")
                            .font(.caption).foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.horizontal, 4)
                    }
                    .padding(16)
                }
                .scrollIndicators(.hidden)
                .task { await DemoData.scroll(proxy) }
            }
            .themedBackground()
            .navigationTitle(label.isEmpty ? "Credit card" : label)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button { showSettings = true } label: { Image(systemName: "slider.horizontal.3") }
                        .accessibilityLabel("Card settings")
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Button { sheet = .payment } label: { Label("Card payment", systemImage: "banknote") }
                        Button { sheet = .purchase } label: { Label("Purchase", systemImage: "cart") }
                        Button { sheet = .refund } label: { Label("Refund", systemImage: "arrow.uturn.backward") }
                    } label: {
                        Image(systemName: "plus")
                            .font(.body.weight(.semibold))
                            .frame(width: 34, height: 34)
                            .background(Theme.emeraldSoft, in: Circle())
                    }
                    .accessibilityLabel("Add to card")
                }
            }
            .navigationDestination(isPresented: $showSettings) { CardSettingsView() }
            .navigationDestination(isPresented: $showDemoCycle) { CardCycleView(start: list[1].id) }
            .sheet(item: $sheet) { s in
                switch s {
                case .payment: CardPaymentView()
                case .purchase, .refund:
                    ExpenseEditView(expense: nil, presentedAsSheet: true, prefill: prefill(s == .refund ? .income : .expense))
                }
            }
            .onAppear {
                guard DemoData.isEnabled else { return }
                switch UserDefaults.standard.string(forKey: "demoCard") {
                case "payment": sheet = .payment
                case "split": sheet = .purchase
                case "cycle": showDemoCycle = true
                case "settings": showSettings = true
                default: break
                }
            }
        }
    }

    private func prefill(_ kind: EntryKind) -> ExpensePrefill {
        var p = ExpensePrefill()
        p.bank = label
        p.kind = kind
        if DemoData.isEnabled { p.amount = 120 }
        return p
    }

    // MARK: Cards

    /// The cycle that has closed and is waiting to be paid.
    private func payableCard(_ s: CardStatement) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            NavigationLink { CardCycleView(start: s.id) } label: {
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        Text("Payable by \(CardText.day(s.dueDate))").font(.subheadline.weight(.medium))
                        Spacer()
                        Text(dueText(s)).font(.caption.weight(.semibold))
                            .padding(.horizontal, 10).padding(.vertical, 6)
                            .background(.white.opacity(0.16), in: Capsule())
                    }
                    Text(Formatters.money(s.remaining, currency))
                        .font(.system(size: 40, weight: .bold, design: .rounded))
                        .minimumScaleFactor(0.5).lineLimit(1)
                    Text("Cycle \(s.label)").font(.subheadline)
                    HStack(spacing: 16) {
                        figure("Purchases", s.purchases)
                        figure("Refunds", s.refunds)
                        figure("Paid", s.paid)
                    }
                    if let other = CardText.other(s) { Text(other).font(.footnote).multilineTextAlignment(.leading) }
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            Button { sheet = .payment } label: {
                Label("Add card payment", systemImage: "plus.circle.fill")
                    .font(.subheadline.weight(.semibold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 11)
                    .background(.white.opacity(0.18), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .buttonStyle(.plain)
        }
        .foregroundStyle(.white)
        .padding(20)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.heroGradient)
        .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
    }

    private func dueText(_ s: CardStatement) -> String {
        switch s.state {
        case .paid: return "Paid"
        case .nothingDue: return "Nothing due"
        default: break
        }
        let days = cal.dateComponents([.day], from: cal.startOfDay(for: .now), to: s.dueDate).day ?? 0
        return days > 1 ? "in \(days) days" : days == 1 ? "tomorrow" : days == 0 ? "today" : "past due date"
    }

    private func figure(_ title: String, _ value: Double) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.caption.weight(.medium)).foregroundStyle(.white.opacity(0.75))
            Text(Formatters.money(value, currency))
                .font(.system(.footnote, design: .rounded).weight(.bold))
                .lineLimit(1).minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func currentCard(_ s: CardStatement, _ ledger: CardLedger) -> some View {
        let left = (cal.dateComponents([.day], from: cal.startOfDay(for: .now), to: s.closingDay).day ?? 0) + 1
        let columns = [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)]
        return NavigationLink { CardCycleView(start: s.id) } label: {
            VStack(alignment: .leading, spacing: 14) {
                SectionTitle(title: "Current cycle", trailing: s.label)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Card spending").font(.caption.weight(.medium)).foregroundStyle(.secondary)
                    Text(Formatters.money(s.spent, currency))
                        .font(.system(.title, design: .rounded).weight(.bold))
                        .lineLimit(1).minimumScaleFactor(0.6)
                }
                LazyVGrid(columns: columns, spacing: 10) {
                    MetricTile(title: "Purchases", value: Formatters.money(s.purchases, currency), symbol: "cart.fill")
                    MetricTile(title: "Refunds", value: Formatters.money(s.refunds, currency),
                               color: s.refunds > 0 ? Theme.income : .primary, symbol: "arrow.uturn.backward")
                    MetricTile(title: "Payments", value: Formatters.money(s.paid, currency), symbol: "banknote.fill")
                    MetricTile(title: "Payment due", value: CardText.day(s.dueDate), symbol: "calendar")
                }
                Text("\(left) day\(left == 1 ? "" : "s") left in this cycle. Payments never reduce card spending.")
                    .font(.caption).foregroundStyle(.secondary)
                if let other = CardText.other(s) { Text(other).font(.caption).foregroundStyle(.secondary) }
                if let c = ledger.availableCredit {
                    Label("Available credit \(Formatters.money(c.amount, c.currency)), from your bank's message on \(CardText.day(c.date))",
                          systemImage: "gauge.with.dots.needle.50percent")
                        .font(.caption).foregroundStyle(.secondary)
                }
            }
            .multilineTextAlignment(.leading)
            .card()
        }
        .buttonStyle(.plain)
    }

    // MARK: Trend

    private func trendCard(_ list: [CardStatement], _ ledger: CardLedger) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title: "Spending trend")
            Picker("Trend", selection: $trend) {
                ForEach(Trend.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            if trend == .cycles { cyclesChart(list) } else { runningChart(list, ledger) }
        }
        .card()
    }

    @ViewBuilder private func cyclesChart(_ list: [CardStatement]) -> some View {
        let shown = Array(list.prefix(6).reversed())
        let closed = list.dropFirst().prefix(5).filter { !$0.items.isEmpty }.map(\.spent)
        let average = closed.isEmpty ? 0 : closed.reduce(0, +) / Double(closed.count)
        Chart {
            ForEach(shown) { s in
                BarMark(x: .value("Cycle", CardText.day(s.closingDay)), y: .value("Spent", max(s.spent, 0)), width: .ratio(0.5))
                    .foregroundStyle(s.state == .open ? AnyShapeStyle(Theme.emerald.opacity(0.4)) : AnyShapeStyle(Theme.emerald.gradient))
                    .cornerRadius(5)
                if s.paid > 0 {
                    PointMark(x: .value("Cycle", CardText.day(s.closingDay)), y: .value("Paid", s.paid))
                        .symbolSize(50)
                        .foregroundStyle(Color(light: 0x3B82F6, dark: 0x60A5FA))
                }
            }
            if closed.count > 1 {
                RuleMark(y: .value("Average", average))
                    .lineStyle(StrokeStyle(lineWidth: 1, dash: [4, 4]))
                    .foregroundStyle(.secondary)
            }
        }
        .chartYAxis { amountAxis }
        .frame(height: 180)
        HStack(spacing: 14) {
            key("Spent", Theme.emerald)
            key("Paid", Color(light: 0x3B82F6, dark: 0x60A5FA))
            if closed.count > 1 { Text("- - average \(Formatters.compactMoney(average, currency))") }
        }
        .font(.caption).foregroundStyle(.secondary)
        Text("Labelled by closing day. The faded bar is the cycle still open.").font(.caption).foregroundStyle(.secondary)
    }

    private struct Point: Identifiable {
        let day: Int
        let total: Double
        let series: String
        var id: String { "\(series)-\(day)" }
    }

    @ViewBuilder private func runningChart(_ list: [CardStatement], _ ledger: CardLedger) -> some View {
        let now = ledger.runningSpend(list[0]), before = ledger.runningSpend(list[1])
        let points = before.map { Point(day: $0.day, total: $0.total, series: "Last cycle") }
            + now.map { Point(day: $0.day, total: $0.total, series: "This cycle") }
        let total = now.last?.total ?? 0
        let same = before.last { $0.day <= now.count }?.total ?? 0
        Text(same > 0
             ? "\(Formatters.money(total, currency)) by day \(now.count), \(total <= same ? "less" : "more") than \(Formatters.money(same, currency)) at this point last cycle."
             : "\(Formatters.money(total, currency)) by day \(now.count) of the cycle.")
            .font(.footnote).foregroundStyle(.secondary)
        Chart(points) { p in
            LineMark(x: .value("Day", p.day), y: .value("Total", p.total), series: .value("Cycle", p.series))
                .foregroundStyle(p.series == "This cycle" ? Theme.emerald : Color.secondary.opacity(0.6))
                .lineStyle(StrokeStyle(lineWidth: p.series == "This cycle" ? 3 : 2, dash: p.series == "This cycle" ? [] : [5, 4]))
                .interpolationMethod(.monotone)
        }
        .chartXScale(domain: 1...31)
        .chartYAxis { amountAxis }
        .frame(height: 180)
        HStack(spacing: 14) {
            key("This cycle", Theme.emerald)
            key("Last cycle", .secondary)
        }
        .font(.caption).foregroundStyle(.secondary)
    }

    private var amountAxis: some AxisContent {
        AxisMarks(position: .leading) { _ in
            AxisGridLine().foregroundStyle(Theme.cardStroke)
            AxisValueLabel()
        }
    }

    private func key(_ title: String, _ color: Color) -> some View {
        HStack(spacing: 5) {
            Circle().fill(color).frame(width: 8, height: 8)
            Text(title)
        }
    }

    // MARK: Instalments and cycles

    private func plansCard(_ plans: [CardPlan]) -> some View {
        let toCome = plans.compactMap { CardRate.convert($0.remaining, from: $0.currency, to: currency, usdRate: usdRate) }
            .reduce(0, +)
        return VStack(alignment: .leading, spacing: 4) {
            SectionTitle(title: "Instalments", trailing: "\(Formatters.money(toCome, currency)) to come")
                .padding(.bottom, 6)
            ForEach(plans) { p in
                NavigationLink { CardPlanView(id: p.id) } label: {
                    HStack(spacing: 12) {
                        let style = CategoryStyle.of(p.categoryRaw)
                        IconTile(symbol: style.symbol, color: style.color, size: 36)
                        VStack(alignment: .leading, spacing: 5) {
                            HStack {
                                Text(p.title).font(.subheadline.weight(.semibold)).lineLimit(1)
                                Spacer()
                                Text(Formatters.money((p.next ?? p.items[p.items.count - 1]).amount, p.currency))
                                    .font(.subheadline.weight(.semibold)).monospacedDigit()
                            }
                            ProgressView(value: Double(p.billed), total: Double(p.items.count)).tint(style.color)
                            Text(p.next.map { "\(p.billed) of \(p.items.count) billed · next from \(CardText.day($0.date))" }
                                 ?? "All \(p.items.count) billed")
                                .font(.caption).foregroundStyle(.secondary)
                        }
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

    private func upcomingCard(_ list: [CardStatement]) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            SectionTitle(title: "Coming cycles", trailing: "Instalments").padding(.bottom, 6)
            ForEach(list.prefix(6)) { s in cycleRow(s, amount: s.spent, detail: "Due \(CardText.day(s.dueDate))") }
        }
        .card()
    }

    private func cyclesCard(_ list: [CardStatement]) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            SectionTitle(title: "Cycles", trailing: "Spent").padding(.bottom, 6)
            ForEach(list) { s in
                cycleRow(s, amount: s.spent, detail: "Due \(CardText.day(s.dueDate)) · \(CardText.state(s, currency))")
            }
        }
        .card()
    }

    private func cycleRow(_ s: CardStatement, amount: Double, detail: String) -> some View {
        NavigationLink { CardCycleView(start: s.id) } label: {
            HStack(spacing: 12) {
                IconTile(symbol: s.state == .paid ? "checkmark.circle.fill" : "creditcard.fill", color: Theme.emerald, size: 36)
                VStack(alignment: .leading, spacing: 2) {
                    Text(s.label).font(.subheadline.weight(.semibold))
                    Text(detail).font(.caption).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.8)
                }
                Spacer()
                Text(Formatters.money(amount, currency)).font(.subheadline.weight(.semibold)).monospacedDigit()
                Image(systemName: "chevron.right").font(.caption2.weight(.bold)).foregroundStyle(.tertiary)
            }
            .padding(.vertical, 6)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

/// Wording shared by the card screens.
enum CardText {
    static func day(_ d: Date) -> String { d.formatted(.dateTime.day().month(.abbreviated)) }

    static func state(_ s: CardStatement, _ currency: String) -> String {
        switch s.state {
        case .upcoming: return "upcoming"
        case .open: return "still open"
        case .nothingDue: return "nothing due"
        case .paid: return "paid"
        case .partlyPaid, .pastDue:
            return s.paid > 0 ? "\(Formatters.money(s.remaining, currency)) left" : "no payment recorded"
        case .unpaid: return "not paid yet"
        }
    }

    static func rate(_ r: Double) -> String { r.formatted(.number.precision(.fractionLength(0...6))) }

    /// How foreign-currency purchases are counted.
    static func other(_ s: CardStatement) -> String? {
        var parts: [String] = []
        if abs(s.usd) > 0.0005 {
            parts.append("Includes \(Formatters.money(s.usd, "USD")) as about \(Formatters.money(s.usdConverted, s.mainCurrency)) (1 USD = \(rate(s.usdRate))).")
        }
        let left = s.otherCurrencies.filter { abs($0.value) > 0.0005 }.sorted { $0.key < $1.key }
        if !left.isEmpty {
            parts.append("Plus " + left.map { Formatters.money($0.value, $0.key) }.joined(separator: " and ") + ", not in the totals.")
        }
        return parts.isEmpty ? nil : parts.joined(separator: " ")
    }
}

// MARK: - One cycle

/// Every purchase, refund and payment in one billing cycle.
struct CardCycleView: View {
    let start: Date
    @Query(sort: \Expense.date, order: .reverse) private var all: [Expense]
    @AppStorage(SettingsKey.defaultCurrency) private var currency = AppSettings.defaultCurrency
    @State private var filter: CardRole?
    @State private var addingPayment = false

    var body: some View {
        let ledger = CardLedger(all: all, currency: currency)
        let s = ledger.statement(ledger.cycle.interval(containing: start))
        let shown = s.items.filter { filter == nil || CardMatcher.role($0) == filter }
        List {
            Section {
                LabeledContent("Purchases", value: Formatters.money(s.purchases, currency))
                LabeledContent("Refunds") {
                    Text(s.refunds > 0 ? "−" + Formatters.money(s.refunds, currency) : Formatters.money(0, currency))
                        .foregroundStyle(s.refunds > 0 ? Theme.income : .secondary)
                }
                LabeledContent("Card spending") {
                    Text(Formatters.money(s.spent, currency)).fontWeight(.bold).foregroundStyle(.primary)
                }
            } footer: {
                if let other = CardText.other(s) { Text(other) }
            }
            .listRowBackground(Theme.card)
            Section("Payment") {
                LabeledContent("Payments made", value: Formatters.money(s.paid, currency))
                LabeledContent("Still to pay") {
                    Text(Formatters.money(s.remaining, currency)).fontWeight(.bold)
                        .foregroundStyle(s.state == .pastDue ? Theme.warning : .primary)
                }
                LabeledContent("Due", value: s.dueDate.formatted(.dateTime.day().month(.wide).year()))
                if s.state != .upcoming {
                    Button { addingPayment = true } label: { Label("Add card payment", systemImage: "plus.circle.fill") }
                }
            }
            .listRowBackground(Theme.card)
            if s.byCategory.contains(where: { $0.amount > 0 }) {
                Section("Where it went") {
                    ForEach(s.byCategory, id: \.categoryRaw) { c in
                        let style = CategoryStyle.of(c.categoryRaw)
                        HStack(spacing: 12) {
                            IconTile(symbol: style.symbol, color: style.color, size: 28)
                            Text(style.rawValue).font(.subheadline)
                            Spacer()
                            Text(Formatters.money(c.amount, currency)).font(.subheadline.weight(.semibold)).monospacedDigit()
                        }
                    }
                }
                .listRowBackground(Theme.card)
            }
            Section("Transactions") {
                Picker("Show", selection: $filter) {
                    Text("All").tag(CardRole?.none)
                    Text("Purchases").tag(CardRole?.some(.purchase))
                    Text("Refunds").tag(CardRole?.some(.refund))
                    Text("Payments").tag(CardRole?.some(.payment))
                }
                .pickerStyle(.segmented)
                if shown.isEmpty { Text("Nothing recorded.").foregroundStyle(.secondary) }
                ForEach(shown) { e in
                    NavigationLink { ExpenseEditView(expense: e) } label: {
                        DatedExpenseRow(expense: e, tag: tag(e, s))
                    }
                }
            }
            .listRowBackground(Theme.card)
        }
        .scrollContentBackground(.hidden)
        .themedBackground()
        .navigationTitle(s.label)
        .navigationBarTitleDisplayMode(.inline)
        .sheet(isPresented: $addingPayment) { CardPaymentView(cycle: s.id) }
    }

    /// "Purchase", or "Purchase ≈ BHD 7.520" when it was made in another currency.
    private func tag(_ e: Expense, _ s: CardStatement) -> String {
        let role = CardMatcher.role(e).label
        guard e.currency != currency, let amount = s.converted(e) else { return role }
        return "\(role) ≈ \(Formatters.money(amount, currency))"
    }
}

// MARK: - Add a payment

/// Record a payment towards the card bill and choose the cycle it pays.
struct CardPaymentView: View {
    /// Start of the cycle to pay; nil picks the closed cycle if anything is left on it.
    var cycle: Date? = nil
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Expense.date, order: .reverse) private var all: [Expense]
    @AppStorage(SettingsKey.defaultCurrency) private var currency = AppSettings.defaultCurrency
    @State private var amount: Double?
    @State private var selected: Date?
    @State private var date = Date.now
    @State private var note = ""
    @FocusState private var amountFocused: Bool

    var body: some View {
        let list = CardLedger(all: all, currency: currency).statements()
        let chosen = list.first { $0.id == selected } ?? list[1]
        NavigationStack {
            Form {
                Section {
                    HStack {
                        Text(currency).foregroundStyle(.secondary)
                        TextField("Amount", value: $amount, format: .number.precision(.fractionLength(0...3)))
                            .keyboardType(.decimalPad)
                            .focused($amountFocused)
                            .font(.system(.title, design: .rounded).weight(.bold))
                    }
                    if chosen.remaining > 0 && amount != chosen.remaining {
                        Button("Use full amount: \(Formatters.money(chosen.remaining, currency))") {
                            amount = chosen.remaining
                            amountFocused = false
                        }
                    }
                }
                .listRowBackground(Theme.card)
                Section {
                    Picker("Cycle", selection: Binding(get: { chosen.id }, set: { selected = $0 })) {
                        ForEach(list) { s in Text(s.label).tag(s.id) }
                    }
                    LabeledContent("Spent", value: Formatters.money(chosen.spent, currency))
                    LabeledContent("Already paid", value: Formatters.money(chosen.paid, currency))
                    LabeledContent("Still to pay", value: Formatters.money(chosen.remaining, currency))
                    LabeledContent("Due", value: CardText.day(chosen.dueDate))
                } header: {
                    Text("Pays for")
                }
                .listRowBackground(Theme.card)
                Section {
                    DatePicker("Paid on", selection: $date, in: ...Date.now, displayedComponents: .date)
                    TextField("Note (optional)", text: $note)
                } footer: {
                    Text("A payment isn't an expense: the purchases are already counted. It lowers what's left to pay, not your card spending.")
                }
                .listRowBackground(Theme.card)
            }
            .scrollContentBackground(.hidden)
            .themedBackground()
            .navigationTitle("Card payment")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        guard let amount, amount > 0 else { return }
                        ExpenseStore.saveCardPayment(amount: amount, currency: currency, date: date, cycleStart: chosen.id,
                                                     note: note.isEmpty ? nil : note)
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .disabled((amount ?? 0) <= 0)
                }
            }
            .onAppear {
                guard selected == nil else { return }
                selected = cycle ?? (list[1].remaining > 0 ? list[1].id : list[0].id)
                let left = list.first { $0.id == selected }?.remaining ?? 0
                if left > 0 { amount = left } else { amountFocused = true }
            }
        }
    }
}

// MARK: - Instalment plan

struct CardPlanView: View {
    let id: UUID
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Expense.date, order: .reverse) private var all: [Expense]
    @AppStorage(SettingsKey.defaultCurrency) private var currency = AppSettings.defaultCurrency
    @State private var confirmDelete = false

    var body: some View {
        let ledger = CardLedger(all: all, currency: currency)
        Group {
            if let p = ledger.plans().first(where: { $0.id == id }) {
                List {
                    Section {
                        if let original = p.original {
                            LabeledContent("Purchase", value: Formatters.money(original, p.currency))
                        }
                        if let charges = p.charges, charges > 0.0005 {
                            LabeledContent("Charges", value: Formatters.money(charges, p.currency))
                        }
                        LabeledContent("Total", value: Formatters.money(p.total, p.currency))
                        LabeledContent("Billed", value: "\(p.billed) of \(p.items.count)")
                        LabeledContent("Still to come", value: Formatters.money(p.remaining, p.currency))
                    }
                    .listRowBackground(Theme.card)
                    Section("Instalments") {
                        ForEach(p.items) { e in
                            NavigationLink { ExpenseEditView(expense: e) } label: {
                                LabeledContent {
                                    Text(Formatters.money(e.amount, e.currency)).monospacedDigit()
                                } label: {
                                    Text("\(e.seriesIndex). \(ledger.cycle.label(CardLedger.interval(of: e, cycle: ledger.cycle)))")
                                }
                            }
                        }
                    }
                    .listRowBackground(Theme.card)
                    Section {
                        Button("Delete this plan", role: .destructive) { confirmDelete = true }
                    } footer: {
                        if p.original != nil { Text("The original purchase will count as a normal purchase again.") }
                    }
                    .listRowBackground(Theme.card)
                }
                .navigationTitle(p.title)
            } else {
                ContentUnavailableView("Plan deleted", systemImage: "trash")
            }
        }
        .scrollContentBackground(.hidden)
        .themedBackground()
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Delete all instalments in this plan?", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("Delete plan", role: .destructive) {
                dismiss()
                ExpenseStore.deleteSeries(id)
                CardReminder.refresh()
            }
        }
    }
}

// MARK: - Shared row and settings

/// A transaction row with its date above it, for lists that aren't grouped by day.
struct DatedExpenseRow: View {
    let expense: Expense
    var tag: String? = nil
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text([tag, expense.date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)),
                  expense.hasMerchant ? expense.merchant : nil].compactMap { $0 }.joined(separator: " · "))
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
    @AppStorage(SettingsKey.cardReminders) private var reminders = true
    @AppStorage(SettingsKey.cardUSDRate) private var usdRate = CardDefaults.usdRate
    @AppStorage(SettingsKey.defaultCurrency) private var currency = AppSettings.defaultCurrency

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
                Toggle("Remind me before it's due", isOn: $reminders).tint(Theme.emerald)
            } header: {
                Text("Billing cycle")
            } footer: {
                Text("The payment is due in the month after the cycle closes. Reminders come at 9 AM, 3 days before and on the day, while anything is left to pay.")
            }
            .listRowBackground(Theme.card)
            if currency == "BHD" {
                Section {
                    HStack {
                        Text("1 USD in BHD")
                        Spacer()
                        TextField("0.376", value: $usdRate, format: .number.precision(.fractionLength(0...6)))
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                            .frame(width: 120)
                    }
                } header: {
                    Text("USD purchases")
                } footer: {
                    Text("Used to add USD purchases to the amount to pay. 0.376 is the official rate. If your bank adds a fee, divide a BHD amount on its statement by the USD price and enter the result here.")
                }
                .listRowBackground(Theme.card)
            }
        }
        .scrollContentBackground(.hidden)
        .themedBackground()
        .navigationTitle("Card settings")
        .navigationBarTitleDisplayMode(.inline)
        .onDisappear {
            if usdRate <= 0 { usdRate = CardDefaults.usdRate }
            ExpenseStore.fixCardPayments()
            CardReminder.refresh()
        }
    }
}
