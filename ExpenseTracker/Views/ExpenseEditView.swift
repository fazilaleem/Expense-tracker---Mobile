import SwiftUI
import SwiftData
import PhotosUI

/// Add a new expense (expense == nil) or edit an existing one.
struct ExpenseEditView: View {
    let expense: Expense?
    /// Set when an existing expense is edited from a sheet (e.g. long-press ▸ Edit).
    var presentedAsSheet = false
    /// Pre-filled values from voice entry or a scanned receipt (new expenses only).
    var prefill: ExpensePrefill? = nil
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @AppStorage(CategoryStore.key) private var customCategoriesData: Data = Data()   // refreshes the grid

    @State private var amount: Double?
    @State private var currency = AppSettings.defaultCurrency
    @State private var merchant = ""
    @State private var categoryRaw = ExpenseCategory.other.rawValue
    @State private var userPickedCategory = false
    @State private var date = Date.now
    @State private var kind: EntryKind = .expense
    @State private var splitOn = false
    @State private var splitMonths = 3
    /// Amount of each instalment when typed in (nil = equal parts).
    @State private var splitEach: Double?
    /// First billing cycle of a card instalment plan (nil = the coming one).
    @State private var planStart: Date?
    /// Billing cycle chosen for a card entry (nil = by date).
    @State private var cycleStart: Date?
    @State private var cardMatcher: CardMatcher?
    @State private var note = ""
    @State private var bank = ""
    @State private var account = ""
    /// The card and the banks already used, to pick from instead of typing.
    @State private var bankNames: [String] = []
    @State private var rawText: String?
    @State private var source: ExpenseSource = .manual
    @State private var photo: Data?
    @State private var rememberCategory = true
    @State private var loaded = false
    @State private var confirmDelete = false
    @State private var saved = false
    @State private var showVoice = false
    @State private var showScan = false
    @State private var showCamera = false
    @State private var showNewCategory = false
    @State private var showPhoto = false
    @State private var pickerItem: PhotosPickerItem?
    @State private var pasteError: String?
    @FocusState private var amountFocused: Bool

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 10), count: 4)

    private var isIncome: Bool { kind == .income }

    /// Splitting is offered for new entries and for ones that aren't already part of a split.
    private var canSplit: Bool {
        expense?.isInstalment != true && !isConverted && (!onCard || kind == .expense)
    }

    /// On the credit card the three types are purchase, refund and payment.
    private var onCard: Bool { cardMatcher?.isCard(bank: bankValue, account: account.isEmpty ? nil : account) ?? false }
    private var isConverted: Bool { expense?.cardRole == .converted }
    private var cycle: CardCycle { AppSettings.cardCycle }
    private var openCycle: DateInterval { cycle.interval(containing: .now) }

    /// Cycles to choose from: `ahead` coming ones, the open one, and back.
    private func cycleChoices(back: Int, ahead: Int) -> [DateInterval] {
        var i = openCycle
        for _ in 0..<ahead { i = cycle.next(i) }
        return (0...(back + ahead)).map { _ in
            defer { i = cycle.previous(i) }
            return i
        }
    }

    var body: some View {
        // Embedded (voice / receipt flows) already provide a NavigationStack.
        if (expense == nil && prefill == nil) || presentedAsSheet {
            NavigationStack { content }
        } else {
            content
        }
    }

    private var content: some View {
        ScrollViewReader { proxy in
        ScrollView {
            VStack(spacing: 16) {
                if expense == nil { quickEntryBar.appearAnimation() }
                amountHeader.appearAnimation()
                categoryCard.appearAnimation(delay: 0.05)
                detailsCard.appearAnimation(delay: 0.1)
                if canSplit { instalmentCard.appearAnimation(delay: 0.11).id("instalments") }
                photoCard.appearAnimation(delay: 0.12)
                if let e = expense { sourceCard(e).appearAnimation(delay: 0.15) }
            }
            .padding(16)
        }
        .scrollDismissesKeyboard(.interactively)
        .task { await DemoData.scroll(proxy) }
        }
        .themedBackground()
        .navigationTitle(expense == nil ? kind.newTitle : "Edit")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if expense == nil || presentedAsSheet {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Save", action: save)
                    .fontWeight(.semibold)
                    .disabled((amount ?? 0) <= 0)
            }
        }
        .confirmationDialog(expense?.isInstalment == true ? "Delete this instalment?" : "Delete this transaction?",
                            isPresented: $confirmDelete, titleVisibility: .visible) {
            Button(expense?.isInstalment == true ? "Delete only this instalment" : "Delete", role: .destructive) {
                if let e = expense {
                    context.delete(e)
                    try? context.save()
                }
                dismiss()
            }
            if let e = expense, e.isInstalment, let series = e.seriesID {
                Button("Delete all \(e.seriesCount) instalments", role: .destructive) {
                    ExpenseStore.deleteSeries(series)
                    dismiss()
                }
            }
        }
        .alert("Couldn't read the SMS", isPresented: Binding(get: { pasteError != nil }, set: { if !$0 { pasteError = nil } })) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(pasteError ?? "")
        }
        .sheet(isPresented: $showVoice) {
            VoiceEntryView(onResult: apply).presentationDetents([.medium, .large])
        }
        .fullScreenCover(isPresented: $showScan) { ReceiptScanView(onResult: apply) }
        .fullScreenCover(isPresented: $showCamera) {
            CameraPicker { image in
                if let image { photo = image.jpegData(compressionQuality: 0.7) }
            }
            .ignoresSafeArea()
        }
        .sheet(isPresented: $showNewCategory) {
            NewCategoryView { created in
                userPickedCategory = true
                withAnimation(.snappy) { categoryRaw = created }
            }
        }
        .sheet(isPresented: $showPhoto) { if let photo { PhotoViewer(data: photo) } }
        .onChange(of: pickerItem) { _, item in
            Task {
                if let data = try? await item?.loadTransferable(type: Data.self),
                   let image = UIImage(data: data) {
                    photo = image.jpegData(compressionQuality: 0.7)
                }
                pickerItem = nil
            }
        }
        .sensoryFeedback(.success, trigger: saved)
        .sensoryFeedback(.selection, trigger: categoryRaw)
        .onAppear(perform: load)
    }

    // MARK: Sections

    /// Faster ways to fill the form: speak, scan a receipt, or paste a bank SMS.
    private var quickEntryBar: some View {
        HStack(spacing: 10) {
            quickButton("Speak", symbol: "mic.fill", color: Color(light: 0xEF4444, dark: 0xF87171)) { showVoice = true }
            quickButton("Scan receipt", symbol: "doc.viewfinder", color: Color(light: 0x3B82F6, dark: 0x60A5FA)) { showScan = true }
            quickButton("Paste SMS", symbol: "doc.on.clipboard", color: Color(light: 0x8B5CF6, dark: 0xA78BFA)) { pasteSMS() }
        }
    }

    private func quickButton(_ title: String, symbol: String, color: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 6) {
                IconTile(symbol: symbol, color: color, size: 36)
                Text(title).font(.caption.weight(.semibold)).foregroundStyle(.primary).lineLimit(1)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(Theme.card, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder(Theme.cardStroke))
        }
        .buttonStyle(.plain)
    }

    private var amountHeader: some View {
        VStack(spacing: 14) {
            Picker("Type", selection: $kind.animation(.snappy)) {
                Text(onCard ? "Purchase" : "Expense").tag(EntryKind.expense)
                Text(onCard ? "Refund" : "Income").tag(EntryKind.income)
                Text(onCard ? "Payment" : "Transfer").tag(EntryKind.transfer)
            }
            .pickerStyle(.segmented)
            .disabled(isConverted)
            .frame(maxWidth: 320)
            .onChange(of: kind) { _, new in
                // A transfer goes in Transfers unless you picked something yourself.
                guard !userPickedCategory else { return }
                withAnimation(.snappy) {
                    switch new {
                    case .transfer: categoryRaw = ExpenseCategory.transfer.rawValue
                    case .income:
                        // A card refund goes back to the category it was spent in.
                        categoryRaw = onCard ? Categorizer.categoryRaw(merchant: merchant, text: nil, isIncome: false)
                            : ExpenseCategory.income.rawValue
                    case .expense:
                        categoryRaw = Categorizer.categoryRaw(merchant: merchant, text: nil, isIncome: false)
                    }
                }
            }
            if isConverted || kind == .transfer {
                Text(isConverted ? "Being paid in instalments, so this purchase itself isn't counted. Delete the instalments to count it again."
                     : onCard ? "Paid towards the card bill. Not counted as income, and never taken off your card spending."
                     : "Money moved between your own accounts. Not counted as income or spending.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }

            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Menu {
                    Picker("Currency", selection: $currency) {
                        ForEach(currencies, id: \.self) { Text($0) }
                    }
                } label: {
                    HStack(spacing: 2) {
                        Text(currency)
                        Image(systemName: "chevron.down").font(.caption2.weight(.bold))
                    }
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(.secondary)
                }
                TextField("0", value: $amount, format: .number.precision(.fractionLength(0...3)))
                    .keyboardType(.decimalPad)
                    .focused($amountFocused)
                    .font(.system(size: 48, weight: .bold, design: .rounded))
                    .foregroundStyle(kind == .transfer ? .secondary : (isIncome ? Theme.income : .primary))
                    .fixedSize()
            }
            .frame(maxWidth: .infinity)
        }
        .padding(.vertical, 22)
        .frame(maxWidth: .infinity)
        .card()
        .onTapGesture { amountFocused = true }
    }

    private var categoryOptions: [CategoryStyle] {
        _ = customCategoriesData   // re-evaluate when custom categories change
        var list = CategoryStyle.allExpense
        if isIncome { list.insert(CategoryStyle.of(ExpenseCategory.income.rawValue), at: 0) }
        // Keep the current value visible even if its custom category was deleted.
        if !list.contains(where: { $0.rawValue == categoryRaw }) { list.append(CategoryStyle.of(categoryRaw)) }
        return list
    }

    private var categoryCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionTitle(title: "Category")
            LazyVGrid(columns: columns, spacing: 12) {
                ForEach(categoryOptions) { c in
                    let selected = categoryRaw == c.rawValue
                    Button {
                        userPickedCategory = true
                        withAnimation(.snappy) { categoryRaw = c.rawValue }
                    } label: {
                        VStack(spacing: 6) {
                            IconTile(symbol: c.symbol, color: c.color, size: 44, filled: selected)
                                .scaleEffect(selected ? 1.06 : 1)
                            Text(c.shortName)
                                .font(.caption2.weight(selected ? .semibold : .regular))
                                .lineLimit(1)
                                .foregroundStyle(selected ? .primary : .secondary)
                        }
                        .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.plain)
                }
                Button { showNewCategory = true } label: {
                    VStack(spacing: 6) {
                        Image(systemName: "plus")
                            .font(.system(size: 18, weight: .semibold))
                            .foregroundStyle(Theme.emerald)
                            .frame(width: 44, height: 44)
                            .background(RoundedRectangle(cornerRadius: 13, style: .continuous)
                                .strokeBorder(Theme.emerald.opacity(0.6), style: StrokeStyle(lineWidth: 1.5, dash: [4, 3])))
                        Text("New").font(.caption2).foregroundStyle(.secondary)
                    }
                    .frame(maxWidth: .infinity)
                }
                .buttonStyle(.plain)
            }
            let name = merchant.trimmingCharacters(in: .whitespaces)
            if !name.isEmpty && kind == .expense && name.lowercased() != "unknown" {
                Toggle(isOn: $rememberCategory) {
                    Text("Always use this category for “\(name)”").font(.footnote)
                }
                .tint(Theme.emerald)
            }
        }
        .card()
    }

    private var detailsCard: some View {
        VStack(spacing: 0) {
            fieldRow(symbol: "storefront", color: Theme.emerald) {
                TextField(isIncome ? "From (optional)" : "Merchant (optional)", text: $merchant)
                    .textInputAutocapitalization(.words)
                    .onChange(of: merchant) { _, new in
                        guard !userPickedCategory, expense == nil else { return }
                        let guess = Categorizer.categoryRaw(merchant: new, text: nil, isIncome: isIncome && !onCard)
                        if guess != categoryRaw { withAnimation(.snappy) { categoryRaw = guess } }
                    }
            }
            Divider().padding(.leading, 48)
            fieldRow(symbol: "building.columns.fill", color: Color(light: 0x0F766E, dark: 0x2DD4BF)) {
                TextField("Bank or account (optional)", text: $bank)
                    .textInputAutocapitalization(.words)
                if !bankNames.isEmpty {
                    Menu {
                        ForEach(bankNames, id: \.self) { name in Button(name) { bank = name } }
                    } label: {
                        Image(systemName: "chevron.up.chevron.down")
                            .font(.footnote.weight(.semibold))
                            .foregroundStyle(Theme.emerald)
                            .frame(width: 32, height: 32)
                            .contentShape(Rectangle())
                    }
                    .accessibilityLabel("Choose bank or card")
                }
                TextField("Last 4", text: $account)
                    .keyboardType(.numberPad)
                    .multilineTextAlignment(.trailing)
                    .frame(width: 70)
                    .onChange(of: account) { _, new in
                        let digits = String(new.filter(\.isNumber).suffix(4))
                        if digits != new { account = digits }
                    }
            }
            Divider().padding(.leading, 48)
            fieldRow(symbol: "calendar", color: Color(light: 0x3B82F6, dark: 0x60A5FA)) {
                DatePicker("Date", selection: $date).labelsHidden()
                Spacer()
            }
            if onCard && !isConverted && !(splitOn && canSplit) {
                Divider().padding(.leading, 48)
                fieldRow(symbol: "creditcard.fill", color: Theme.emerald) {
                    Text(kind == .transfer ? "Pays cycle" : "Cycle")
                    Spacer()
                    Picker("Billing cycle", selection: $cycleStart) {
                        Text("Automatic").tag(Date?.none)
                        ForEach(cycleChoices(back: 12, ahead: 1), id: \.start) { i in
                            Text(cycle.label(i)).tag(Date?.some(i.start))
                        }
                    }
                    .labelsHidden()
                }
            }
            Divider().padding(.leading, 48)
            fieldRow(symbol: "text.alignleft", color: Color(light: 0x8B5CF6, dark: 0xA78BFA)) {
                TextField("Add a note", text: $note, axis: .vertical)
            }
        }
        .card(padding: 6)
    }

    /// "Split into monthly instalments" with a live preview.
    private var instalmentCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Toggle(isOn: $splitOn.animation(.snappy)) {
                Label("Split into monthly instalments", systemImage: "calendar.badge.clock")
                    .font(.subheadline.weight(.medium))
            }
            .tint(Theme.emerald)
            if splitOn {
                Stepper(value: $splitMonths, in: Instalments.minMonths...Instalments.maxMonths) {
                    Text("\(splitMonths) months").font(.subheadline.weight(.semibold)).monospacedDigit()
                }
                HStack {
                    Text("Each instalment").font(.subheadline)
                    Spacer()
                    Text(currency).font(.subheadline).foregroundStyle(.secondary)
                    TextField(equalPart.formatted(.number.precision(.fractionLength(0...3))), value: $splitEach,
                              format: .number.precision(.fractionLength(0...3)))
                        .keyboardType(.decimalPad)
                        .multilineTextAlignment(.trailing)
                        .font(.subheadline.weight(.semibold))
                        .frame(width: 100)
                        .padding(.horizontal, 10).padding(.vertical, 8)
                        .background(Theme.elevated, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                }
                if onCard {
                    HStack {
                        Text("First bill").font(.subheadline)
                        Spacer()
                        Picker("First bill", selection: Binding(get: { planStart ?? openCycle.end }, set: { planStart = $0 })) {
                            ForEach(cycleChoices(back: 12, ahead: 3), id: \.start) { i in
                                Text(cycle.label(i)).tag(i.start)
                            }
                        }
                        .labelsHidden()
                    }
                }
                Text(splitPreview)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .card()
    }

    private var typedEach: Double? { splitEach.flatMap { $0 > 0 ? $0 : nil } }
    /// An equal share, rounded to the currency's decimals.
    private var equalPart: Double {
        let f = pow(10, Double(Instalments.decimals(for: currency)))
        return ((amount ?? 0) / Double(splitMonths) * f).rounded() / f
    }

    private var splitPreview: String {
        guard let total = amount, total > 0 else { return "Enter an amount to see the instalments." }
        let parts = Instalments.split(total: total, into: splitMonths, currency: currency)
        let first = parts[0], last = parts[parts.count - 1]
        if onCard || typedEach != nil {
            let each = typedEach ?? equalPart
            let sum = each * Double(splitMonths), extra = sum - total
            var text = "\(splitMonths) × \(Formatters.money(each, currency)) = \(Formatters.money(sum, currency))"
            if extra > 0.0005 { text += ", including \(Formatters.money(extra, currency)) in charges" }
            if extra < -0.0005 { text += ", which is \(Formatters.money(-extra, currency)) less than the purchase" }
            return text + (onCard
                ? ". One is added to each billing cycle until the plan ends, and the purchase itself is no longer counted."
                : ". Same day each month. Only instalments up to today count towards budgets.")
        }
        let lastDate = Instalments.addMonths(splitMonths - 1, to: date)
        let range = "\(date.formatted(.dateTime.day().month(.abbreviated))) → "
            + lastDate.formatted(.dateTime.day().month(.abbreviated).year())
        let amounts = abs(first - last) < 0.0000001
            ? "\(splitMonths) × \(Formatters.money(first, currency))"
            : "\(splitMonths - 1) × \(Formatters.money(first, currency)), last \(Formatters.money(last, currency))"
        return "\(amounts) · same day each month, \(range). Only instalments up to today count towards budgets."
    }

    private func fieldRow<C: View>(symbol: String, color: Color, @ViewBuilder content: () -> C) -> some View {
        HStack(spacing: 12) {
            IconTile(symbol: symbol, color: color, size: 32)
            content()
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 10)
    }

    /// Supporting image (receipt / invoice).
    private var photoCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title: "Attachment")
            if let photo, let image = UIImage(data: photo) {
                HStack(spacing: 14) {
                    Button { showPhoto = true } label: {
                        Image(uiImage: image)
                            .resizable()
                            .scaledToFill()
                            .frame(width: 84, height: 84)
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                    .buttonStyle(.plain)
                    VStack(alignment: .leading, spacing: 8) {
                        PhotosPicker(selection: $pickerItem, matching: .images) {
                            Label("Replace", systemImage: "arrow.triangle.2.circlepath")
                        }
                        Button(role: .destructive) { withAnimation { self.photo = nil } } label: {
                            Label("Remove", systemImage: "trash")
                        }
                    }
                    .font(.subheadline.weight(.medium))
                    Spacer()
                }
            } else {
                HStack(spacing: 10) {
                    PhotosPicker(selection: $pickerItem, matching: .images) {
                        Label("Choose photo", systemImage: "photo.on.rectangle")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)
                    if UIImagePickerController.isSourceTypeAvailable(.camera) {
                        Button { showCamera = true } label: {
                            Label("Take photo", systemImage: "camera.fill")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.bordered)
                    }
                }
                .tint(Theme.emerald)
                .font(.subheadline.weight(.medium))
            }
        }
        .card()
    }

    private func sourceCard(_ e: Expense) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title: "Source")
            HStack(spacing: 8) {
                Pill(text: e.source.label, symbol: e.source.symbol)
                if let sender = e.sender { Pill(text: sender, symbol: "person", color: .secondary) }
            }
            if let raw = e.rawText {
                Text(raw)
                    .font(.footnote.monospaced())
                    .foregroundStyle(.secondary)
                    .textSelection(.enabled)
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Theme.elevated, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
            Button {
                ExpenseStore.duplicate(e)
                saved.toggle()
                dismiss()
            } label: {
                Label("Duplicate as new expense today", systemImage: "plus.square.on.square")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.bordered)
            .tint(Theme.emerald)
            Button(role: .destructive) { confirmDelete = true } label: {
                Label("Delete transaction", systemImage: "trash")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.bordered)
            .tint(Theme.danger)
        }
        .card()
    }

    // MARK: Logic

    private var currencies: [String] {
        var list = AppSettings.commonCurrencies
        if !list.contains(currency) { list.insert(currency, at: 0) }
        return list
    }

    /// Fill the form from voice, a receipt scan or a pasted SMS.
    private func apply(_ p: ExpensePrefill) {
        withAnimation(.snappy) {
            if let a = p.amount { amount = a }
            if let c = p.currency { currency = c }
            if let m = p.merchant { merchant = m }
            if let raw = p.categoryRaw ?? p.category?.rawValue {
                categoryRaw = raw
                userPickedCategory = true
            }
            if let n = p.note, note.isEmpty { note = n }
            if let d = p.date { date = d }
            if let b = p.bank { bank = b }
            if let a = p.account { account = a }
            if let r = p.rawText { rawText = r; source = .sms }
            if let ph = p.photo { photo = ph }
            if let k = p.kind { kind = k }
        }
        amountFocused = false
    }

    private func pasteSMS() {
        guard let text = UIPasteboard.general.string, !text.trimmingCharacters(in: .whitespaces).isEmpty else {
            pasteError = "Copy a bank SMS first (long-press the message ▸ Copy), then tap Paste SMS."
            return
        }
        guard let parsed = TransactionParser.parse(text, defaultCurrency: AppSettings.defaultCurrency) else {
            pasteError = "No amount was found in the copied text."
            return
        }
        kind = parsed.isIncome ? .income : .expense
        var p = ExpensePrefill()
        p.amount = parsed.amount
        p.currency = parsed.currency
        p.merchant = parsed.merchant
        p.categoryRaw = Categorizer.categoryRaw(merchant: parsed.merchant, text: text, isIncome: parsed.isIncome)
        p.bank = BankDetector.detect(text: text, sender: nil)
        p.account = parsed.account
        p.rawText = text
        apply(p)
    }

    private func load() {
        guard !loaded else { return }
        loaded = true
        cardMatcher = ExpenseStore.cardMatcher()
        bankNames = knownBanks()
        guard let e = expense else {
            splitOn = DemoData.isEnabled && UserDefaults.standard.string(forKey: "demoCard") == "split"
            if splitOn { splitEach = 21; splitMonths = 6 }
            if let p = prefill { apply(p) }
            amountFocused = prefill?.amount == nil
            return
        }
        amount = e.amount
        currency = e.currency
        merchant = e.hasMerchant ? e.merchant : ""
        categoryRaw = e.categoryRaw
        userPickedCategory = true
        date = e.date
        kind = e.isTransfer ? .transfer : (e.isIncome ? .income : .expense)
        cycleStart = e.cardCycleDate.map { cycle.interval(containing: $0).start }
        note = e.note ?? ""
        bank = e.bank ?? ""
        account = e.account ?? ""
        photo = e.photo
        if onCard && !isConverted {
            switch CardMatcher.role(e) {
            case .purchase: kind = .expense
            case .refund: kind = .income
            case .payment: kind = .transfer
            case .converted, .none: break
            }
        }
    }

    /// Records what a card entry is and which cycle it was put in.
    private func setCardFields(_ e: Expense) {
        guard !isConverted else { return }
        guard onCard else {
            // Changed away from "transfer" by hand: don't treat it as a bill payment again.
            if e.cardRole == .payment { e.cardRole = kind == .transfer ? .payment : CardRole.none }
            else if e.cardRole != CardRole.none { e.cardRole = nil }
            e.cardCycleDate = nil
            return
        }
        e.cardRole = kind == .expense ? .purchase : kind == .income ? .refund : .payment
        if kind == .transfer { e.isIncome = true }   // money onto the card
        // An instalment's own date already puts it in its cycle.
        e.cardCycleDate = cycleStart.map { cycle.anchor($0) }
    }

    /// The card first, then the banks used most.
    private func knownBanks() -> [String] {
        let card = AppSettings.cardLabel
        let used = ((try? context.fetch(FetchDescriptor<Expense>())) ?? [])
            .compactMap { $0.bank?.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty && $0 != card && cardMatcher?.isMisspelt($0) != true }
        let counts = Dictionary(used.map { ($0, 1) }, uniquingKeysWith: +)
        let banks = counts.sorted { ($1.value, $0.key) < ($0.value, $1.key) }.prefix(10).map(\.key)
        return (card.isEmpty ? [] : [card]) + banks
    }

    /// What gets saved: a mistyped card name is corrected.
    private var storedBank: String? {
        cardMatcher?.isMisspelt(bankValue) == true ? AppSettings.cardLabel : bankValue
    }

    private var bankValue: String? {
        let b = bank.trimmingCharacters(in: .whitespaces)
        return b.isEmpty ? nil : b
    }

    private func save() {
        guard let value = amount, value > 0 else { return }
        let name = merchant.trimmingCharacters(in: .whitespaces)
        let storedName = name.isEmpty ? "Unknown" : name
        let finalRaw = isIncome && !onCard && !userPickedCategory ? ExpenseCategory.income.rawValue : categoryRaw
        let shouldLearn = rememberCategory && !name.isEmpty && kind == .expense && finalRaw != ExpenseCategory.other.rawValue
        let split = splitOn && canSplit

        if let e = expense {
            if shouldLearn && e.categoryRaw != finalRaw { Categorizer.learn(merchant: name, raw: finalRaw) }
            e.amount = value
            e.currency = currency
            e.merchant = storedName
            e.categoryRaw = finalRaw
            e.date = date
            e.isIncome = isIncome
            e.isTransfer = isConverted || kind == .transfer
            setCardFields(e)
            e.note = note.isEmpty ? nil : note
            e.bank = storedBank
            e.account = account.isEmpty ? nil : account
            e.photo = photo
            e.needsReview = false
            if split {
                saveSplit(e, isNew: false)
            } else {
                try? context.save()
                BudgetService.evaluate(after: e)
            }
        } else {
            let new = Expense(amount: value, currency: currency, merchant: storedName,
                              category: ExpenseCategory(rawValue: finalRaw) ?? .other, date: date, source: source,
                              isIncome: isIncome, account: account.isEmpty ? nil : account,
                              bank: storedBank, rawText: rawText, note: note.isEmpty ? nil : note)
            new.categoryRaw = finalRaw
            new.photo = photo
            new.isTransfer = kind == .transfer
            setCardFields(new)
            if split {
                saveSplit(new, isNew: true)
            } else {
                let result = ExpenseStore.save(new)
                NotificationService.confirm(result)
            }
            if shouldLearn && userPickedCategory { Categorizer.learn(merchant: name, raw: finalRaw) }
        }
        try? context.save()
        if onCard { CardReminder.refresh() }
        saved.toggle()
        dismiss()
    }

    private func saveSplit(_ e: Expense, isNew: Bool) {
        if onCard {
            e.cardCycleDate = nil
            ExpenseStore.saveCardPlan(e, months: splitMonths, each: typedEach ?? equalPart,
                                      firstCycle: planStart ?? openCycle.end, isNew: isNew)
        } else {
            ExpenseStore.saveInstalments(e, months: splitMonths, each: typedEach, isNew: isNew)
        }
    }
}

/// Expense, income or a transfer between your own accounts.
enum EntryKind: Hashable {
    case expense, income, transfer

    var newTitle: String {
        switch self {
        case .expense: return "New expense"
        case .income: return "New income"
        case .transfer: return "New transfer"
        }
    }
}

// MARK: - New category

struct NewCategoryView: View {
    var onCreate: (String) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var symbol = CategoryStore.symbols[0]
    @State private var colorHex = CategoryStore.colors[0]
    @State private var error: String?

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 10), count: 6)

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    HStack(spacing: 14) {
                        IconTile(symbol: symbol, color: Color(hex: colorHex), size: 52, filled: true)
                        TextField("Category name", text: $name)
                            .font(.title3.weight(.semibold))
                            .textInputAutocapitalization(.words)
                    }
                    .padding(.vertical, 4)
                    if let error { Text(error).font(.footnote).foregroundStyle(Theme.danger) }
                }
                Section("Colour") {
                    LazyVGrid(columns: columns, spacing: 12) {
                        ForEach(CategoryStore.colors, id: \.self) { hex in
                            Circle().fill(Color(hex: hex))
                                .frame(width: 34, height: 34)
                                .overlay(Circle().strokeBorder(.white, lineWidth: colorHex == hex ? 3 : 0))
                                .shadow(color: colorHex == hex ? Color(hex: hex).opacity(0.6) : .clear, radius: 4)
                                .onTapGesture { colorHex = hex }
                        }
                    }
                    .padding(.vertical, 6)
                }
                Section("Icon") {
                    LazyVGrid(columns: columns, spacing: 12) {
                        ForEach(CategoryStore.symbols, id: \.self) { s in
                            IconTile(symbol: s, color: Color(hex: colorHex), size: 38, filled: symbol == s)
                                .onTapGesture { symbol = s }
                        }
                    }
                    .padding(.vertical, 6)
                }
            }
            .scrollContentBackground(.hidden)
            .themedBackground()
            .navigationTitle("New category")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") {
                        if let c = CategoryStore.add(name: name, symbol: symbol, colorHex: colorHex) {
                            onCreate(c.name)
                            dismiss()
                        } else {
                            error = "That name is empty or already used."
                        }
                    }
                    .fontWeight(.semibold)
                    .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
        }
        .presentationDetents([.large])
    }
}

// MARK: - Photo helpers

struct PhotoViewer: View {
    let data: Data
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            Group {
                if let image = UIImage(data: data) {
                    Image(uiImage: image).resizable().scaledToFit()
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color.black)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } }
            }
        }
    }
}

struct CameraPicker: UIViewControllerRepresentable {
    let onFinish: (UIImage?) -> Void
    @Environment(\.dismiss) private var dismiss

    func makeUIViewController(context: Context) -> UIImagePickerController {
        let picker = UIImagePickerController()
        picker.sourceType = .camera
        picker.delegate = context.coordinator
        return picker
    }
    func updateUIViewController(_ vc: UIImagePickerController, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator(self) }

    final class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
        let parent: CameraPicker
        init(_ parent: CameraPicker) { self.parent = parent }
        func imagePickerController(_ picker: UIImagePickerController,
                                   didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
            parent.onFinish(info[.originalImage] as? UIImage)
            parent.dismiss()
        }
        func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
            parent.onFinish(nil)
            parent.dismiss()
        }
    }
}
