"use strict";
/* Alazani v76 — all owner modules in one version (demo simulation).
   Nothing is really sent or paid; every outgoing message needs owner
   approval first and is then marked as simulated. State: localStorage. */
(function () {
  var LS = "alazaniModulesV76";
  function lang() {
    try {
      if (window.AlazaniI18n) return window.AlazaniI18n.getLang("owner") || "el";
    } catch (e) {}
    return localStorage.getItem("alazaniLangOwner") || "el";
  }
  var LI = { el: 0, de: 1, en: 2, ru: 3 };
  /* [el, de, en, ru] */
  var T = {
    hubTitle: ["Όλες οι ενότητες", "Alle Module", "All modules", "Все модули"],
    hubSub: ["Φέρνει πελάτες · γλιτώνει λεφτά · γλιτώνει χρόνο", "Bringt Gäste · spart Geld · spart Zeit", "Brings guests · saves money · saves time", "Приводит гостей · экономит деньги · экономит время"],
    gGuests: ["Φέρνει πελάτες", "Bringt Gäste", "Brings guests", "Приводит гостей"],
    gMoney: ["Γλιτώνει λεφτά", "Spart Geld", "Saves money", "Экономит деньги"],
    gTime: ["Γλιτώνει χρόνο", "Spart Zeit", "Saves time", "Экономит время"],
    back: ["‹ Πίσω", "‹ Zurück", "‹ Back", "‹ Назад"],
    sim: ["προσομοίωση", "Simulation", "simulation", "симуляция"],
    approveSend: ["Έγκριση και αποστολή", "Freigeben und senden", "Approve and send", "Подтвердить и отправить"],
    sentSim: ["✓ Στάλθηκε (προσομοίωση — τίποτα δεν έφυγε πραγματικά)", "✓ Gesendet (Simulation — nichts wurde wirklich gesendet)", "✓ Sent (simulation — nothing was really sent)", "✓ Отправлено (симуляция — ничего не отправлено)"],
    draft: ["Πρόχειρο — διόρθωσέ το πριν την έγκριση", "Entwurf — vor der Freigabe korrigieren", "Draft — edit before approving", "Черновик — исправьте перед подтверждением"],
    persons: ["άτομα", "Personen", "guests", "гостей"],
    today: ["σήμερα", "heute", "today", "сегодня"],
    save: ["Αποθήκευση", "Speichern", "Save", "Сохранить"],
    saved: ["✓ Αποθηκεύτηκε", "✓ Gespeichert", "✓ Saved", "✓ Сохранено"],
    resetDemo: ["Επαναφορά παραδειγμάτων", "Beispiele zurücksetzen", "Reset examples", "Сбросить примеры"],
    stripWait: ["στη λίστα αναμονής", "auf der Warteliste", "on the waitlist", "в списке ожидания"],
    stripForecast: ["αναμενόμενοι απόψε", "erwartet heute Abend", "expected tonight", "ожидается вечером"],
    stripSaved: ["γλιτωμένη προμήθεια", "gesparte Provision", "commission saved", "сэкономленная комиссия"],
    /* module titles + subtitles */
    m_waitlist: ["Γεμίζει άδεια τραπέζια", "Freie Tische füllen", "Fill empty tables", "Заполняет пустые столы"],
    m_waitlist_s: ["Λίστα αναμονής, ακύρωση → προσφορά → κράτηση", "Warteliste, Storno → Angebot → Reservierung", "Waitlist, cancellation → offer → booking", "Список ожидания, отмена → предложение → бронь"],
    m_guarantee: ["Εγγύηση μεγάλων παρεών", "Garantie für große Gruppen", "Large-group guarantee", "Гарантия больших компаний"],
    m_guarantee_s: ["Κάρτα για 6+, επιβεβαίωση, χρέωση no-show", "Karte ab 6, Bestätigung, No-show-Gebühr", "Card for 6+, confirmation, no-show fee", "Карта от 6, подтверждение, штраф за неявку"],
    m_regulars: ["Μνήμη τακτικών πελατών", "Stammgäste-Gedächtnis", "Regulars memory", "Память постоянных гостей"],
    m_regulars_s: ["Προτιμήσεις, αλλεργίες, ποιος λείπει καιρό", "Vorlieben, Allergien, wer lange fehlt", "Preferences, allergies, who is overdue", "Предпочтения, аллергии, кто давно не был"],
    m_birthdays: ["Γενέθλια και επέτειοι", "Geburtstage und Jubiläen", "Birthdays and anniversaries", "Дни рождения и годовщины"],
    m_birthdays_s: ["Πρόσκληση με κέρασμα, με έγκριση", "Einladung mit Aufmerksamkeit, mit Freigabe", "Invitation with a treat, with approval", "Приглашение с угощением, с подтверждением"],
    m_quiet: ["Προσφορά σε άδειες ώρες", "Angebot für ruhige Zeiten", "Quiet-hours offer", "Предложение в тихие часы"],
    m_quiet_s: ["Άδειο βράδυ → μήνυμα σε τακτικούς", "Ruhiger Abend → Nachricht an Stammgäste", "Quiet evening → message to regulars", "Тихий вечер → сообщение постоянным гостям"],
    m_events: ["Εκδηλώσεις και catering", "Feiern und Catering", "Events and catering", "Мероприятия и кейтеринг"],
    m_events_s: ["Αίτημα → προσφορά για έγκριση", "Anfrage → Angebot zur Freigabe", "Enquiry → quote for approval", "Запрос → предложение на подтверждение"],
    m_phoneai: ["Τηλεφωνικό AI", "Telefon-KI", "Phone AI", "Телефонный ИИ"],
    m_phoneai_s: ["Δεν χάνεται κλήση, κράτηση από συνομιλία", "Kein Anruf geht verloren, Buchung aus dem Gespräch", "No missed call, booking from the conversation", "Ни одного пропущенного звонка, бронь из разговора"],
    m_reviews: ["Κριτικές Google", "Google-Bewertungen", "Google reviews", "Отзывы Google"],
    m_reviews_s: ["Απάντηση AI, έγκριση με ένα πάτημα", "KI-Antwort, Freigabe mit einem Tippen", "AI reply, approve with one tap", "Ответ ИИ, подтверждение одним нажатием"],
    m_forecast: ["Πρόβλεψη βραδιάς", "Abend-Prognose", "Evening forecast", "Прогноз вечера"],
    m_forecast_s: ["Πόσοι θα έρθουν, προσωπικό, παραγγελίες", "Wie viele kommen, Personal, Bestellungen", "How many will come, staff, orders", "Сколько придёт, персонал, заказы"],
    m_fridge: ["Φωτογραφία ψυγείου", "Kühlschrank-Foto", "Fridge photo", "Фото холодильника"],
    m_fridge_s: ["Τι λήγει, τι μπαίνει σπέσιαλ, τι δεν παραγγέλνεις", "Was abläuft, was Spezial wird, was nicht bestellen", "What expires, what becomes special, what not to order", "Что истекает, что станет спецпредложением, что не заказывать"],
    m_prices: ["Σύγκριση τιμών προμηθευτών", "Lieferantenpreise vergleichen", "Compare supplier prices", "Сравнение цен поставщиков"],
    m_prices_s: ["Από τα τιμολόγια, φθηνότερος και διαπραγμάτευση", "Aus den Rechnungen, günstigster und Verhandlung", "From invoices, cheapest and negotiation", "Из счетов, самый дешёвый и переговоры"],
    m_shifts: ["Αλλαγή βάρδιας", "Schichtwechsel", "Shift swap", "Замена смены"],
    m_shifts_s: ["Αρρώστησε κάποιος → αντικαταστάτης αυτόματα", "Jemand krank → Ersatz automatisch", "Someone sick → replacement automatically", "Кто-то заболел → замена автоматически"],
    m_staffmsg: ["Οδηγίες προσωπικού", "Anweisungen ans Personal", "Staff instructions", "Инструкции персоналу"],
    m_staffmsg_s: ["Γράφεις ελληνικά, διαβάζουν στη γλώσσα τους", "Du schreibst Griechisch, sie lesen in ihrer Sprache", "You write Greek, they read their language", "Вы пишете по-гречески, они читают на своём языке"],
    m_feedback: ["Παράπονο πριν την κριτική", "Beschwerde vor der Bewertung", "Complaint before the review", "Жалоба до отзыва"],
    m_feedback_s: ["Δυσαρεστημένος → σε σένα, ευχαριστημένος → Google", "Unzufrieden → zu dir, zufrieden → Google", "Unhappy → to you, happy → Google", "Недоволен → к вам, доволен → Google"],
    m_takeaway: ["Takeaway χωρίς προμήθεια", "Takeaway ohne Provision", "Takeaway without commission", "Еда на вынос без комиссии"],
    m_takeaway_s: ["Μενού, καλάθι, παραλαβή, γλιτωμένη προμήθεια", "Menü, Warenkorb, Abholung, gesparte Provision", "Menu, cart, pickup, commission saved", "Меню, корзина, самовывоз, сэкономленная комиссия"],
    m_voice: ["Φωνητική εντολή ιδιοκτήτριας", "Sprachbefehl der Inhaberin", "Owner voice command", "Голосовая команда владелицы"],
    m_voice_s: ["«Πόσο γεμάτοι είμαστε;» με τα χέρια πιασμένα", "„Wie voll sind wir?“ mit vollen Händen", "“How full are we?” hands busy", "«Насколько мы заполнены?» руки заняты"]
  };
  function t(k) { var r = T[k]; return r ? r[LI[lang()] || 0] : k; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function eur(n) { return n.toFixed(2).replace(".", ",") + " €"; }

  function seed() {
    return {
      waitlist: [
        { name: "Familie Schneider", persons: 4, time: "20:30", status: "waiting" },
        { name: "Κ. Αντωνίου", persons: 2, time: "20:00", status: "waiting" },
        { name: "Familie Weber", persons: 6, time: "21:00", status: "waiting" }
      ],
      freed: null, waitDone: "",
      guaranteeOn: true, guaranteeFrom: 6, guaranteeFee: 10,
      guaranteeParty: { name: "Οικογένεια Παπαδοπούλου", persons: 8, time: "20:00", state: "pending" },
      regulars: [
        { name: "Γιώργος Μ.", pref: "Παρασκευή · 2 άτομα · τραπέζι γωνία", allergy: "καρύδια", lastDays: 21 },
        { name: "Familie Schneider", pref: "Σάββατο · 4 άτομα · Lounge", allergy: "—", lastDays: 6 },
        { name: "Ελένη Κ.", pref: "Κυριακή μεσημέρι · vegan", allergy: "γαλακτοκομικά", lastDays: 34 }
      ],
      birthdays: [
        { name: "Μαρία Π.", what: "birthday", inDays: 3 },
        { name: "Familie Weber", what: "anniversary", inDays: 6 }
      ],
      quietSent: "", eventsQuote: "", phoneState: "", reviewDone: {},
      forecastWeather: "rain", forecastEvent: "match",
      fridgeDone: false, priceSent: "", shiftState: "", staffSent: "",
      feedbackState: "", cart: {}, takeawayDone: "", takeawaySaved: 0,
      voiceAnswer: "", sentLog: {}
    };
  }
  var S;
  try { S = JSON.parse(localStorage.getItem(LS)) || seed(); } catch (e) { S = seed(); }
  if (!S.waitlist) S = seed();
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  var MODULES = [
    ["waitlist", "gGuests", "🪑"], ["guarantee", "gGuests", "💳"],
    ["regulars", "gGuests", "⭐"], ["birthdays", "gGuests", "🎂"],
    ["quiet", "gGuests", "🌙"], ["events", "gGuests", "🎉"],
    ["phoneai", "gGuests", "📞"], ["reviews", "gGuests", "🌟"],
    ["forecast", "gMoney", "🔮"], ["fridge", "gMoney", "🧊"],
    ["prices", "gMoney", "🏷️"], ["takeaway", "gMoney", "🥡"],
    ["shifts", "gTime", "🔁"], ["staffmsg", "gTime", "🗣️"],
    ["feedback", "gTime", "💬"], ["voice", "gTime", "🎙️"]
  ];
  var current = null;

  function draftBox(key, text) {
    var done = S.sentLog[key];
    return '<div class="mod-draft"><label class="mod-label">' + esc(t("draft")) + '</label>' +
      '<textarea data-draft="' + key + '">' + esc(text) + "</textarea>" +
      (done ? '<div class="mod-status">' + esc(t("sentSim")) + "</div>"
            : '<div class="mod-actions"><button type="button" class="mod-btn green" data-act="approveDraft" data-key="' + key + '">' + esc(t("approveSend")) + "</button></div>") +
      "</div>";
  }
  function card(title, inner) {
    return '<div class="mod-card"><h3>' + esc(title) + '<span class="mod-sim">' + esc(t("sim")) + "</span></h3>" + inner + "</div>";
  }

  function x(el, de, en, ru) { return [el, de, en, ru][LI[lang()] || 0]; }

  var RENDER = {
    waitlist: function () {
      var rows = S.waitlist.map(function (w, i) {
        return '<div class="mod-row"><span class="who"><b>' + esc(w.name) + "</b><small>" +
          w.persons + " " + esc(t("persons")) + " · " + w.time + '</small></span>' +
          (w.status === "booked" ? '<span class="mod-badge ok">✓ ' + x("κράτηση", "reserviert", "booked", "бронь") + "</span>"
            : w.status === "offered" ? '<span class="mod-badge warn">' + x("προσφορά στάλθηκε", "Angebot gesendet", "offer sent", "предложение отправлено") + "</span>"
            : '<span class="mod-badge">' + x("αναμονή", "wartet", "waiting", "ожидает") + "</span>") + "</div>";
      }).join("");
      var inner = "<p>" + x("Όταν ακυρωθεί κράτηση, το τραπέζι προσφέρεται αμέσως στον πρώτο της λίστας που ταιριάζει. Ο πρώτος που απαντάει το παίρνει.",
        "Bei einer Stornierung wird der Tisch sofort dem ersten passenden Gast auf der Liste angeboten. Wer zuerst antwortet, bekommt ihn.",
        "When a booking cancels, the table is offered at once to the first matching guest on the list. First to reply gets it.",
        "При отмене стол сразу предлагается первому подходящему гостю из списка. Кто ответит первым, тот и получит.") + "</p>" + rows;
      if (!S.freed) {
        inner += '<div class="mod-actions"><button type="button" class="mod-btn" data-act="freeTable">' +
          x("Προσομοίωση: ακυρώθηκε τραπέζι 4 ατόμων 20:30", "Simulation: Tisch für 4 um 20:30 storniert", "Simulate: table for 4 at 20:30 cancelled", "Симуляция: стол на 4 в 20:30 отменён") + "</button></div>";
      } else if (S.freed === "offered") {
        inner += draftBox("waitOffer", x("Γεια σας Familie Schneider! Ελευθερώθηκε τραπέζι για 4 άτομα σήμερα 20:30 στο Alazani Valley. Το θέλετε; Απαντήστε ΝΑΙ και είναι δικό σας.",
          "Hallo Familie Schneider! Heute um 20:30 ist ein Tisch für 4 im Alazani Valley frei geworden. Möchten Sie ihn? Antworten Sie JA und er gehört Ihnen.",
          "Hello Familie Schneider! A table for 4 today at 20:30 just freed up at Alazani Valley. Would you like it? Reply YES and it is yours.",
          "Здравствуйте, Familie Schneider! Сегодня в 20:30 освободился стол на 4 в Alazani Valley. Хотите? Ответьте ДА — и он ваш."));
        if (S.sentLog.waitOffer) inner += '<div class="mod-actions"><button type="button" class="mod-btn green" data-act="waitAccept">' +
          x("Προσομοίωση: απάντησε ΝΑΙ", "Simulation: Gast antwortet JA", "Simulate: guest replies YES", "Симуляция: гость отвечает ДА") + "</button></div>";
      } else {
        inner += '<div class="mod-status">✓ ' + esc(S.waitDone) + "</div>";
      }
      inner += "<p style='margin-top:16px'><b>" + x("Άδεια βραδιά;", "Ruhiger Abend?", "Quiet evening?", "Тихий вечер?") + "</b> " +
        x("Στείλε στους τακτικούς ότι υπάρχουν ελεύθερα τραπέζια — μόνο με έγκρισή σου.",
          "Sende den Stammgästen, dass Tische frei sind — nur mit deiner Freigabe.",
          "Tell regulars tables are free — only with your approval.",
          "Сообщите постоянным гостям о свободных столах — только с вашего подтверждения.") + "</p>" +
        draftBox("waitEmpty", x("Καλησπέρα! Σήμερα στο Alazani Valley έχουμε ελεύθερα τραπέζια από τις 19:00. Θα χαρούμε να σας δούμε!",
          "Guten Abend! Heute haben wir im Alazani Valley ab 19:00 freie Tische. Wir freuen uns auf Sie!",
          "Good evening! Today at Alazani Valley we have free tables from 19:00. We would love to see you!",
          "Добрый вечер! Сегодня в Alazani Valley есть свободные столы с 19:00. Будем рады вас видеть!"));
      return card(t("m_waitlist"), inner);
    },

    guarantee: function () {
      var p = S.guaranteeParty;
      var inner =
        '<div class="mod-switch"><span><b>' + x("Εγγύηση με κάρτα", "Kartengarantie", "Card guarantee", "Гарантия картой") + "</b><small style='display:block;color:var(--muted)'>" +
        x("Μόνο για μεγάλες παρέες, χωρίς χρέωση αν έρθουν", "Nur für große Gruppen, keine Gebühr bei Erscheinen", "Large groups only, no charge if they show up", "Только большие компании, без списания при явке") +
        '</small></span><input type="checkbox" data-act-change="guaranteeOn" ' + (S.guaranteeOn ? "checked" : "") + "></div>" +
        '<label class="mod-label">' + x("Από πόσα άτομα;", "Ab wie vielen Personen?", "From how many guests?", "От скольких гостей?") +
        '</label><select class="mod-select" data-act-change="guaranteeFrom">' +
        [6, 8, 10].map(function (n) { return '<option value="' + n + '"' + (S.guaranteeFrom === n ? " selected" : "") + ">" + n + "+</option>"; }).join("") + "</select>" +
        '<label class="mod-label">' + x("Χρέωση no-show ανά άτομο (€)", "No-show-Gebühr pro Person (€)", "No-show fee per guest (€)", "Штраф за неявку с гостя (€)") +
        '</label><input class="mod-input" type="number" min="0" step="1" value="' + S.guaranteeFee + '" data-act-change="guaranteeFee">' +
        '<div class="mod-row"><span class="who"><b>' + esc(p.name) + "</b><small>" + p.persons + " " + esc(t("persons")) + " · " + p.time + " · " +
        x("κάρτα εγγύησης καταχωρημένη", "Garantiekarte hinterlegt", "guarantee card on file", "карта гарантии сохранена") + '</small></span>' +
        (p.state === "confirmed" ? '<span class="mod-badge ok">✓ ' + x("επιβεβαιώθηκε", "bestätigt", "confirmed", "подтверждено") + "</span>"
          : p.state === "charged" ? '<span class="mod-badge alert">' + x("χρεώθηκε", "belastet", "charged", "списано") + " " + eur(p.persons * S.guaranteeFee) + "</span>"
          : '<span class="mod-badge warn">' + x("περιμένει επιβεβαίωση", "wartet auf Bestätigung", "awaiting confirmation", "ждёт подтверждения") + "</span>") + "</div>";
      if (p.state === "pending") {
        inner += draftBox("guaranteeRemind", x("Καλησπέρα! Επιβεβαιώνετε την κράτηση για 8 άτομα σήμερα 20:00; Απαντήστε ΝΑΙ ή ΑΚΥΡΩΣΗ. Χωρίς ακύρωση και χωρίς εμφάνιση χρεώνονται 10 €/άτομο.",
          "Guten Abend! Bestätigen Sie die Reservierung für 8 Personen heute um 20:00? Antworten Sie JA oder STORNO. Ohne Storno und ohne Erscheinen werden 10 €/Person berechnet.",
          "Good evening! Do you confirm the booking for 8 guests today at 20:00? Reply YES or CANCEL. No cancellation and no show means €10 per guest.",
          "Добрый вечер! Подтверждаете бронь на 8 гостей сегодня в 20:00? Ответьте ДА или ОТМЕНА. Без отмены и неявка — 10 € с гостя."));
        if (S.sentLog.guaranteeRemind) inner += '<div class="mod-actions">' +
          '<button type="button" class="mod-btn green" data-act="guaranteeYes">' + x("Απάντησε ΝΑΙ", "Antwort JA", "Replied YES", "Ответ ДА") + "</button>" +
          '<button type="button" class="mod-btn ghost" data-act="guaranteeNoShow">' + x("Δεν ήρθε (no-show)", "Nicht erschienen", "No-show", "Не пришли") + "</button></div>";
      } else if (p.state === "charged") {
        inner += '<p class="mod-note">' + x("Το τραπέζι ελευθερώθηκε και προσφέρθηκε στη λίστα αναμονής.",
          "Der Tisch wurde frei und der Warteliste angeboten.", "The table was freed and offered to the waitlist.",
          "Стол освободился и предложен списку ожидания.") + "</p>";
      }
      return card(t("m_guarantee"), inner);
    },

    regulars: function () {
      var rows = S.regulars.map(function (r, i) {
        var late = r.lastDays >= 21;
        return '<div class="mod-row"><span class="who"><b>' + esc(r.name) + "</b><small>" + esc(r.pref) + " · " +
          x("αλλεργία", "Allergie", "allergy", "аллергия") + ": " + esc(r.allergy) + "<br>" +
          x("τελευταία επίσκεψη πριν", "letzter Besuch vor", "last visit", "последний визит") + " " + r.lastDays + " " +
          x("ημέρες", "Tagen", "days ago", "дней назад") + '</small></span>' +
          (late ? '<span class="mod-badge warn">' + x("λείπει καιρό", "lange nicht da", "overdue", "давно не был") + "</span>"
                : '<span class="mod-badge ok">✓</span>') + "</div>" +
          (late ? draftBox("regular" + i, x("Γεια σας " + r.name + "! Μας λείψατε. Αυτή την εβδομάδα σας κρατάμε το τραπέζι σας στη γωνία — θέλετε να κλείσουμε;",
              "Hallo " + r.name + "! Wir vermissen Sie. Diese Woche halten wir Ihren Ecktisch frei — sollen wir reservieren?",
              "Hello " + r.name + "! We miss you. This week we are keeping your corner table — shall we book it?",
              "Здравствуйте, " + r.name + "! Мы скучаем. На этой неделе держим ваш угловой стол — забронировать?")) : "");
      }).join("");
      return card(t("m_regulars"), "<p>" + x("Η εφαρμογή θυμάται προτιμήσεις και αλλεργίες και σε ειδοποιεί ποιος τακτικός λείπει καιρό.",
        "Die App merkt sich Vorlieben und Allergien und meldet, welcher Stammgast lange fehlt.",
        "The app remembers preferences and allergies and flags regulars who are overdue.",
        "Приложение помнит предпочтения и аллергии и отмечает, кто давно не приходил.") + "</p>" + rows);
    },

    birthdays: function () {
      var rows = S.birthdays.map(function (b, i) {
        return '<div class="mod-row"><span class="who"><b>' + esc(b.name) + "</b><small>" +
          (b.what === "birthday" ? x("γενέθλια", "Geburtstag", "birthday", "день рождения")
                                 : x("επέτειος", "Jubiläum", "anniversary", "годовщина")) +
          " · " + x("σε", "in", "in", "через") + " " + b.inDays + " " + x("ημέρες", "Tagen", "days", "дней") +
          '</small></span><span class="mod-badge">🎂</span></div>' +
          draftBox("bday" + i, x("Χρόνια πολλά " + b.name + "! Σας κρατάμε τραπέζι και κέρασμα από εμάς. Θέλετε να κλείσουμε;",
            "Alles Gute, " + b.name + "! Wir halten einen Tisch und eine Aufmerksamkeit für Sie bereit. Sollen wir reservieren?",
            "Happy birthday, " + b.name + "! We are keeping a table and a treat for you. Shall we book it?",
            "С днём рождения, " + b.name + "! Держим для вас стол и угощение. Забронировать?"));
      }).join("");
      return card(t("m_birthdays"), rows);
    },

    quiet: function () {
      var inner = '<div class="mod-kpis">' +
        '<div class="mod-kpi"><b>32%</b><span>' + x("πληρότητα Τρίτης βράδυ", "Auslastung Dienstagabend", "Tuesday evening occupancy", "заполненность во вторник вечером") + "</span></div>" +
        '<div class="mod-kpi"><b>17–19</b><span>' + x("άδεια ώρα", "ruhige Zeit", "quiet hours", "тихие часы") + "</span></div>" +
        '<div class="mod-kpi"><b>48</b><span>' + x("τακτικοί με άδεια μηνύματος", "Stammgäste mit Einwilligung", "regulars opted in", "постоянных гостей с согласием") + "</span></div></div>" +
        draftBox("quietOffer", x("Μεσημεριανό μενού στο Alazani Valley, Δευ–Παρ 12:00–15:00: κυρίως + σαλάτα 12,90 €. Σας περιμένουμε!",
          "Mittagsmenü im Alazani Valley, Mo–Fr 12:00–15:00: Hauptgericht + Salat 12,90 €. Wir freuen uns!",
          "Lunch menu at Alazani Valley, Mon–Fri 12:00–15:00: main + salad €12.90. See you soon!",
          "Обеденное меню в Alazani Valley, пн–пт 12:00–15:00: основное блюдо + салат 12,90 €. Ждём вас!")) +
        '<p class="mod-note">' + x("Μόνο σε όσους έδωσαν άδεια, το πολύ 1 μήνυμα την εβδομάδα — αλλιώς γίνεται spam και χάνεις πελάτες.",
          "Nur an Gäste mit Einwilligung, höchstens 1 Nachricht pro Woche — sonst wird es Spam.",
          "Only to guests who opted in, at most 1 message a week — otherwise it becomes spam.",
          "Только гостям с согласием, максимум 1 сообщение в неделю — иначе это спам.") + "</p>";
      return card(t("m_quiet"), inner);
    },

    events: function () {
      var inner =
        '<label class="mod-label">' + x("Όνομα", "Name", "Name", "Имя") + '</label><input class="mod-input" id="evName" value="Familie Hoffmann">' +
        '<label class="mod-label">' + x("Άτομα", "Personen", "Guests", "Гостей") + '</label><input class="mod-input" id="evGuests" type="number" value="30" min="1">' +
        '<label class="mod-label">' + x("Ημερομηνία", "Datum", "Date", "Дата") + '</label><input class="mod-input" id="evDate" type="date">' +
        '<label class="mod-label">' + x("Μενού ανά άτομο (€)", "Menü pro Person (€)", "Menu per guest (€)", "Меню на гостя (€)") + '</label><input class="mod-input" id="evPrice" type="number" value="35" min="0">' +
        '<div class="mod-actions"><button type="button" class="mod-btn" data-act="eventQuote">' +
        x("Φτιάξε προσφορά", "Angebot erstellen", "Create quote", "Создать предложение") + "</button></div>" +
        (S.eventsQuote ? draftBox("eventQuote", S.eventsQuote) : "");
      return card(t("m_events"), inner);
    },

    phoneai: function () {
      var inner = "<p>" + x("Αν δεν απαντήσει άνθρωπος μετά από λίγα χτυπήματα, απαντάει η AI φωνή, δηλώνει ότι είναι AI, παίρνει την κράτηση και στην δείχνει για έγκριση. Η κλήση δεν ηχογραφείται χωρίς άδεια.",
        "Antwortet niemand nach wenigen Klingelzeichen, übernimmt die KI-Stimme, sagt, dass sie eine KI ist, nimmt die Reservierung auf und zeigt sie zur Freigabe. Kein Mitschnitt ohne Einwilligung.",
        "If nobody answers after a few rings, the AI voice answers, says it is an AI, takes the booking and shows it for approval. No recording without consent.",
        "Если никто не отвечает после нескольких звонков, отвечает ИИ, представляется, принимает бронь и показывает на подтверждение. Без записи без согласия.") + "</p>" +
        '<div class="mod-switch"><span><b>' + x("Εκτροπή μετά από 4 χτυπήματα", "Weiterleitung nach 4 Klingelzeichen", "Divert after 4 rings", "Переадресация после 4 звонков") +
        '</b></span><input type="checkbox" checked data-act-change="phoneDivert"></div>';
      if (!S.phoneState) {
        inner += '<div class="mod-actions"><button type="button" class="mod-btn" data-act="phoneCall">' +
          x("Προσομοίωση εισερχόμενης κλήσης", "Eingehenden Anruf simulieren", "Simulate incoming call", "Симуляция входящего звонка") + "</button></div>";
      } else {
        inner += '<div class="mod-card" style="margin:12px 0 0"><p>📞 <b>Herr Yilmaz</b> · 19:42</p><p>«' +
          x("Καλησπέρα, θέλω τραπέζι για 4 αύριο στις 20:00, ένας vegan.",
            "Guten Abend, ich möchte morgen um 20:00 einen Tisch für 4, einer vegan.",
            "Good evening, I would like a table for 4 tomorrow at 20:00, one vegan.",
            "Добрый вечер, хочу стол на 4 завтра в 20:00, один веган.") + "»</p><p>🤖 «" +
          x("Ευχαριστώ! Κράτηση για 4 αύριο 20:00, σημειώνω vegan. Θα λάβετε επιβεβαίωση.",
            "Danke! Reservierung für 4 morgen 20:00, vegan notiert. Sie erhalten eine Bestätigung.",
            "Thank you! Booking for 4 tomorrow 20:00, vegan noted. You will receive a confirmation.",
            "Спасибо! Бронь на 4 завтра в 20:00, веган отмечен. Вы получите подтверждение.") + "»</p></div>";
        if (S.phoneState === "call") inner += '<div class="mod-actions">' +
          '<button type="button" class="mod-btn green" data-act="phoneApprove">' + x("Έγκριση κράτησης", "Reservierung freigeben", "Approve booking", "Подтвердить бронь") + "</button>" +
          '<button type="button" class="mod-btn ghost" data-act="phoneReject">' + x("Απόρριψη", "Ablehnen", "Reject", "Отклонить") + "</button></div>";
        else inner += '<div class="mod-status">✓ ' + esc(S.phoneState) + "</div>";
      }
      return card(t("m_phoneai"), inner);
    },

    reviews: function () {
      var revs = [
        { name: "Anna K.", stars: 5, text: x("Φανταστικό χατσαπούρι, ζεστή εξυπηρέτηση!", "Fantastisches Khachapuri, herzlicher Service!", "Fantastic khachapuri, warm service!", "Фантастическое хачапури, тёплый сервис!"),
          reply: x("Ευχαριστούμε πολύ Anna! Χαρά μας που σας άρεσε — σας περιμένουμε ξανά σύντομα. ❤️",
            "Vielen Dank, Anna! Es freut uns sehr — bis bald wieder. ❤️",
            "Thank you so much, Anna! We are delighted — see you again soon. ❤️",
            "Большое спасибо, Anna! Очень рады — до скорой встречи. ❤️") },
        { name: "Markus T.", stars: 3, text: x("Φαγητό καλό, αλλά περιμέναμε 25 λεπτά.", "Essen gut, aber 25 Minuten gewartet.", "Food good, but we waited 25 minutes.", "Еда хорошая, но ждали 25 минут."),
          reply: x("Συγγνώμη για την αναμονή Markus, έχετε δίκιο. Το διορθώνουμε και την επόμενη φορά θα σας κεράσουμε. Ευχαριστούμε για την ειλικρίνεια!",
            "Entschuldigung für die Wartezeit, Markus, Sie haben recht. Wir verbessern das und laden Sie nächstes Mal ein. Danke für die Ehrlichkeit!",
            "Sorry for the wait, Markus, you are right. We are fixing it and next time dessert is on us. Thanks for the honesty!",
            "Извините за ожидание, Markus, вы правы. Исправляем, в следующий раз угостим. Спасибо за честность!") }
      ];
      var inner = revs.map(function (r, i) {
        return '<div class="mod-row"><span class="who"><b>' + esc(r.name) + '</b> <span class="mod-stars">' +
          "★★★★★".slice(0, r.stars) + "☆☆☆☆☆".slice(0, 5 - r.stars) + "</span><small>" + esc(r.text) + "</small></span></div>" +
          draftBox("review" + i, r.reply);
      }).join("");
      return card(t("m_reviews"), inner);
    }
  };

  RENDER.forecast = function () {
    var base = 46, w = S.forecastWeather === "rain" ? -8 : S.forecastWeather === "sun" ? 10 : 0;
    var ev = S.forecastEvent === "match" ? 22 : S.forecastEvent === "concert" ? 14 : 0;
    var total = base + w + ev;
    var staff = total >= 70 ? 4 : total >= 50 ? 3 : 2;
    var inner =
      '<label class="mod-label">' + x("Καιρός", "Wetter", "Weather", "Погода") + '</label><select class="mod-select" data-act-change="fcWeather">' +
      [["sun", x("☀️ Ηλιοφάνεια", "☀️ Sonnig", "☀️ Sunny", "☀️ Солнечно")],
       ["cloud", x("☁️ Συννεφιά", "☁️ Bewölkt", "☁️ Cloudy", "☁️ Облачно")],
       ["rain", x("🌧️ Βροχή", "🌧️ Regen", "🌧️ Rain", "🌧️ Дождь")]].map(function (o) {
        return '<option value="' + o[0] + '"' + (S.forecastWeather === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
      '<label class="mod-label">' + x("Εκδήλωση κοντά", "Veranstaltung in der Nähe", "Nearby event", "Событие рядом") + '</label><select class="mod-select" data-act-change="fcEvent">' +
      [["none", x("Καμία", "Keine", "None", "Нет")],
       ["match", x("⚽ Αγώνας", "⚽ Spiel", "⚽ Match", "⚽ Матч")],
       ["concert", x("🎵 Συναυλία", "🎵 Konzert", "🎵 Concert", "🎵 Концерт")]].map(function (o) {
        return '<option value="' + o[0] + '"' + (S.forecastEvent === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
      '<div class="mod-kpis">' +
      '<div class="mod-kpi"><b>' + total + "</b><span>" + x("αναμενόμενοι πελάτες", "erwartete Gäste", "expected guests", "ожидаемых гостей") + "</span></div>" +
      '<div class="mod-kpi"><b>' + staff + "</b><span>" + x("σερβιτόροι", "Servicekräfte", "servers", "официанта") + "</span></div>" +
      '<div class="mod-kpi"><b>' + Math.round(total * 0.22) + " kg</b><span>" + x("κρέας για παραγγελία", "Fleisch bestellen", "meat to order", "мяса заказать") + "</span></div></div>" +
      "<p>" + x("Από κρατήσεις, καιρό, ημέρα και εκδηλώσεις. " + (total >= 70 ? "Δυνατή βραδιά — κάλεσε έναν ακόμα σερβιτόρο." : "Κανονική βραδιά, μην ανοίξεις όλη την κουζίνα."),
        "Aus Reservierungen, Wetter, Wochentag und Veranstaltungen. " + (total >= 70 ? "Starker Abend — eine Servicekraft mehr." : "Normaler Abend, nicht die ganze Küche öffnen."),
        "From bookings, weather, weekday and events. " + (total >= 70 ? "Busy evening — call one more server." : "Normal evening, do not open the whole kitchen."),
        "По броням, погоде, дню недели и событиям. " + (total >= 70 ? "Сильный вечер — позовите ещё официанта." : "Обычный вечер, не открывайте всю кухню.")) + "</p>";
    return card(t("m_forecast"), inner);
  };

  RENDER.fridge = function () {
    var inner = "<p>" + x("Στο κλείσιμο, φωτογραφία ψυγείου. Η εφαρμογή βγάζει τι λήγει, τι μπαίνει σπέσιαλ και τι δεν χρειάζεται παραγγελία.",
      "Beim Schließen ein Kühlschrank-Foto. Die App zeigt, was abläuft, was Spezial wird und was nicht bestellt werden muss.",
      "At closing, a fridge photo. The app lists what expires, what becomes a special and what not to order.",
      "При закрытии — фото холодильника. Приложение показывает, что истекает, что станет спецпредложением и что не заказывать.") + "</p>" +
      '<label class="mod-label">' + x("Φωτογραφία (μένει στη συσκευή)", "Foto (bleibt auf dem Gerät)", "Photo (stays on device)", "Фото (остаётся на устройстве)") +
      '</label><input class="mod-input" type="file" accept="image/*" capture="environment" data-act-change="fridgePhoto">' +
      '<div id="fridgePreview"></div>' +
      '<div class="mod-actions"><button type="button" class="mod-btn" data-act="fridgeExample">' +
      x("Παράδειγμα ψυγείου", "Kühlschrank-Beispiel", "Fridge example", "Пример холодильника") + "</button></div>";
    if (S.fridgeDone) inner +=
      '<div class="mod-row"><span class="who">🍅 <b>' + x("Ντομάτες 4 kg", "Tomaten 4 kg", "Tomatoes 4 kg", "Помидоры 4 кг") + "</b><small>" +
      x("λήγουν αύριο → σπέσιαλ σούπα", "laufen morgen ab → Spezialsuppe", "expire tomorrow → special soup", "истекают завтра → спец-суп") + '</small></span><span class="mod-badge warn">!</span></div>' +
      '<div class="mod-row"><span class="who">🧀 <b>' + x("Τυρί 6 kg", "Käse 6 kg", "Cheese 6 kg", "Сыр 6 кг") + "</b><small>" +
      x("αρκετό → ΜΗΝ παραγγείλεις", "genug → NICHT bestellen", "enough → do NOT order", "достаточно → НЕ заказывать") + '</small></span><span class="mod-badge ok">✓</span></div>' +
      '<div class="mod-row"><span class="who">🥩 <b>' + x("Κρέας 3 kg", "Fleisch 3 kg", "Meat 3 kg", "Мясо 3 кг") + "</b><small>" +
      x("λίγο για Σάββατο → παραγγελία 8 kg", "wenig für Samstag → 8 kg bestellen", "low for Saturday → order 8 kg", "мало на субботу → заказать 8 кг") + '</small></span><span class="mod-badge alert">!</span></div>' +
      '<p class="mod-note">' + x("Προσομοίωση ανάγνωσης — πραγματική αναγνώριση θέλει backend/AI.",
        "Simulierte Erkennung — echte Erkennung braucht Backend/KI.", "Simulated reading — real recognition needs backend/AI.",
        "Симуляция распознавания — настоящее требует backend/ИИ.") + "</p>";
    return card(t("m_fridge"), inner);
  };

  RENDER.prices = function () {
    var data = [
      [x("Ντομάτες /kg", "Tomaten /kg", "Tomatoes /kg", "Помидоры /кг"), "Omilos", 2.05, "FreshMarkt", 1.90],
      [x("Αγγούρια /kg", "Gurken /kg", "Cucumbers /kg", "Огурцы /кг"), "Omilos", 1.40, "FreshMarkt", 1.55],
      [x("Τυρί /kg", "Käse /kg", "Cheese /kg", "Сыр /кг"), "Georgian Foods", 9.80, "FreshMarkt", 10.40]
    ];
    var rows = data.map(function (d) {
      var aCheap = d[2] < d[4];
      return '<div class="mod-row"><span class="who"><b>' + esc(d[0]) + "</b><small>" +
        d[1] + " " + eur(d[2]) + " · " + d[3] + " " + eur(d[4]) + '</small></span>' +
        '<span class="mod-badge ok">✓ ' + esc(aCheap ? d[1] : d[3]) + "</span></div>";
    }).join("");
    var inner = "<p>" + x("Από τα τιμολόγια που ήδη ελέγχουμε. Ο φθηνότερος σημειώνεται πράσινος.",
      "Aus den Rechnungen, die wir schon prüfen. Der günstigste ist grün markiert.",
      "From the invoices we already check. The cheapest is marked green.",
      "Из счетов, которые мы уже проверяем. Самый дешёвый отмечен зелёным.") + "</p>" + rows +
      draftBox("priceNegotiate", x("Γεια σας Omilos, οι ντομάτες σας είναι 2,05 €/kg ενώ αλλού τις βρίσκουμε 1,90 €. Μπορείτε να μας κάνετε καλύτερη τιμή; Παραγγέλνουμε κάθε εβδομάδα.",
        "Hallo Omilos, Ihre Tomaten kosten 2,05 €/kg, anderswo 1,90 €. Können Sie uns einen besseren Preis machen? Wir bestellen jede Woche.",
        "Hello Omilos, your tomatoes are €2.05/kg while elsewhere they are €1.90. Can you offer a better price? We order every week.",
        "Здравствуйте, Omilos, ваши помидоры 2,05 €/кг, а в другом месте 1,90 €. Можете сделать цену лучше? Мы заказываем каждую неделю."));
    return card(t("m_prices"), inner);
  };

  RENDER.shifts = function () {
    var inner = '<div class="mod-row"><span class="who"><b>Νίκος</b><small>' +
      x("σερβιτόρος · Παρασκευή 17:00–23:00 · δήλωσε ασθένεια", "Service · Freitag 17:00–23:00 · krank gemeldet", "server · Friday 17:00–23:00 · called in sick", "официант · пятница 17:00–23:00 · заболел") +
      '</small></span><span class="mod-badge alert">' + x("κενό", "offen", "open", "открыта") + "</span></div>";
    if (!S.shiftState) {
      inner += '<div class="mod-actions"><button type="button" class="mod-btn" data-act="shiftBroadcast">' +
        x("Ρώτα τους υπόλοιπους ποιος μπορεί", "Team fragen, wer kann", "Ask the team who can cover", "Спросить команду, кто может") + "</button></div>";
    } else if (S.shiftState === "asked") {
      inner += "<p>📩 " + x("Στάλθηκε σε Μαρία, Γιάννη, Sofia (προσομοίωση).", "Gesendet an Maria, Giannis, Sofia (Simulation).",
        "Sent to Maria, Giannis, Sofia (simulation).", "Отправлено Марии, Яннису, Софии (симуляция).") + "</p>" +
        '<div class="mod-actions"><button type="button" class="mod-btn green" data-act="shiftAccept">' +
        x("Προσομοίωση: η Μαρία δέχεται", "Simulation: Maria übernimmt", "Simulate: Maria accepts", "Симуляция: Мария соглашается") + "</button></div>";
    } else {
      inner += '<div class="mod-status">✓ ' + x("Η Μαρία παίρνει τη βάρδια Παρασκευής. Ο Νίκος και εσύ ενημερωθήκατε.",
        "Maria übernimmt die Freitagsschicht. Nikos und du seid informiert.",
        "Maria takes the Friday shift. Nikos and you are informed.",
        "Мария берёт пятничную смену. Никос и вы уведомлены.") + "</div>";
    }
    return card(t("m_shifts"), inner);
  };

  RENDER.staffmsg = function () {
    var phrases = [
      ["Σήμερα κλείνουμε στις 22:00.",
       "Heute schließen wir um 22:00.", "Today we close at 22:00.", "Сегодня закрываемся в 22:00."],
      ["Προσοχή: αλλεργία στα καρύδια, τραπέζι 5.",
       "Achtung: Nussallergie, Tisch 5.", "Careful: nut allergy, table 5.", "Внимание: аллергия на орехи, стол 5."],
      ["Αύριο έρχεται μεγάλη παρέα 20 ατόμων.",
       "Morgen kommt eine große Gruppe mit 20 Personen.", "Tomorrow a large group of 20 is coming.", "Завтра большая компания из 20 человек."]
    ];
    var inner = "<p>" + x("Γράφεις ελληνικά, κάθε εργαζόμενος το διαβάζει στη γλώσσα του (DE/EN/RU, ουκρανικά αργότερα).",
      "Du schreibst Griechisch, jede Kraft liest in ihrer Sprache (DE/EN/RU, Ukrainisch später).",
      "You write Greek, each staff member reads their language (DE/EN/RU, Ukrainian later).",
      "Вы пишете по-гречески, каждый сотрудник читает на своём языке (DE/EN/RU, украинский позже).") + "</p>" +
      phrases.map(function (p, i) {
        return '<div class="mod-row"><span class="who"><b>' + esc(p[0]) + "</b><small>🇩🇪 " + esc(p[1]) + "<br>🇬🇧 " + esc(p[2]) + "<br>🇷🇺 " + esc(p[3]) + '</small></span>' +
          '<button type="button" class="mod-btn ghost" data-act="staffSend" data-i="' + i + '">' +
          (S.sentLog["staff" + i] ? "✓" : x("Αποστολή", "Senden", "Send", "Отправить")) + "</button></div>";
      }).join("");
    return card(t("m_staffmsg"), inner);
  };

  RENDER.feedback = function () {
    var inner = "<p>" + x("Μετά το φαγητό, ένα μήνυμα: «Πώς ήταν όλα;» Δυσαρεστημένος → έρχεται πρώτα σε σένα να το σώσεις. Ευχαριστημένος → πάει στο Google.",
      "Nach dem Essen eine Nachricht: „Wie war alles?“ Unzufrieden → zuerst zu dir. Zufrieden → zu Google.",
      "After the meal, one message: “How was everything?” Unhappy → to you first. Happy → to Google.",
      "После еды одно сообщение: «Как всё было?» Недоволен → сначала к вам. Доволен → в Google.") + "</p>";
    if (!S.feedbackState) {
      inner += '<div class="mod-actions">' +
        '<button type="button" class="mod-btn ghost" data-act="feedbackBad">😞 ' + x("Πελάτης δυσαρεστημένος", "Gast unzufrieden", "Guest unhappy", "Гость недоволен") + "</button>" +
        '<button type="button" class="mod-btn green" data-act="feedbackGood">😊 ' + x("Πελάτης ευχαριστημένος", "Gast zufrieden", "Guest happy", "Гость доволен") + "</button></div>";
    } else if (S.feedbackState === "bad") {
      inner += '<div class="mod-row"><span class="who"><b>Herr Braun</b><small>«' +
        x("Περιμέναμε πολύ και το φαγητό ήρθε κρύο.", "Wir haben lange gewartet und das Essen war kalt.", "We waited long and the food was cold.", "Долго ждали, еда была холодной.") +
        '»</small></span><span class="mod-badge alert">' + x("πριν γίνει κριτική", "vor der Bewertung", "before the review", "до отзыва") + "</span></div>" +
        draftBox("feedbackSave", x("Κύριε Braun, λυπούμαστε πολύ, έχετε δίκιο. Την επόμενη φορά το γλυκό είναι κερασμένο από εμάς — πείτε απλώς το όνομά σας. Ευχαριστούμε που μας το είπατε.",
          "Herr Braun, es tut uns sehr leid, Sie haben recht. Nächstes Mal geht das Dessert auf uns — nennen Sie einfach Ihren Namen. Danke für die Rückmeldung.",
          "Mr Braun, we are very sorry, you are right. Next time dessert is on us — just mention your name. Thank you for telling us.",
          "Господин Браун, нам очень жаль, вы правы. В следующий раз десерт за наш счёт — просто назовите имя. Спасибо, что сказали."));
    } else {
      inner += '<div class="mod-status">⭐ ' + x("Ο ευχαριστημένος πελάτης πήρε link για κριτική Google (προσομοίωση).",
        "Der zufriedene Gast erhielt den Google-Bewertungslink (Simulation).",
        "The happy guest received the Google review link (simulation).",
        "Довольный гость получил ссылку на отзыв Google (симуляция).") + "</div>";
    }
    if (S.feedbackState) inner += '<div class="mod-actions"><button type="button" class="mod-btn ghost" data-act="feedbackReset">' +
      x("Δοκίμασε ξανά", "Nochmal testen", "Test again", "Попробовать снова") + "</button></div>";
    return card(t("m_feedback"), inner);
  };

  function menuItems() { return [
    ["khachapuri", "Adjaruli Khachapuri", 19.50], ["khinkali", "Khinkali (5)", 13.50],
    ["pkhali", "Pkhali", 11.00], ["mtsvadi", "Mtsvadi", 24.00],
    ["salad", x("Σαλάτα γεωργιανή", "Georgischer Salat", "Georgian salad", "Грузинский салат"), 9.50],
    ["wine", x("Κρασί γεωργιανό 0,75l", "Georgischer Wein 0,75l", "Georgian wine 0.75l", "Грузинское вино 0,75л"), 29.00]
  ]; }
  RENDER.takeaway = function () {
    var total = 0, items = 0;
    var rows = menuItems().map(function (m) {
      var q = S.cart[m[0]] || 0; total += q * m[2]; items += q;
      return '<div class="mod-menu-item"><span class="who"><b>' + esc(m[1]) + "</b><small style='display:block;color:var(--muted)'>" + eur(m[2]) + '</small></span>' +
        '<span class="mod-qty"><button type="button" data-act="cartMinus" data-id="' + m[0] + '" aria-label="−">−</button><b>' + q +
        '</b><button type="button" data-act="cartPlus" data-id="' + m[0] + '" aria-label="+">+</button></span></div>';
    }).join("");
    var commission = total * 0.25;
    var inner = "<p>" + x("Ο πελάτης παραγγέλνει από link/WhatsApp του μαγαζιού, χωρίς πλατφόρμα και προμήθεια.",
      "Der Gast bestellt über Link/WhatsApp des Hauses, ohne Plattform und Provision.",
      "The guest orders via the restaurant link/WhatsApp, no platform, no commission.",
      "Гость заказывает по ссылке/WhatsApp ресторана, без платформы и комиссии.") + "</p>" + rows +
      '<label class="mod-label">' + x("Ώρα παραλαβής", "Abholzeit", "Pickup time", "Время самовывоза") +
      '</label><select class="mod-select" id="taTime"><option>19:30</option><option selected>20:00</option><option>20:30</option><option>21:00</option></select>' +
      '<div class="mod-kpis"><div class="mod-kpi"><b>' + eur(total) + "</b><span>" + x("σύνολο", "gesamt", "total", "итого") + "</span></div>" +
      '<div class="mod-kpi"><b>' + eur(commission) + "</b><span>" + x("προμήθεια που γλίτωσες (25%)", "gesparte Provision (25%)", "commission saved (25%)", "сэкономленная комиссия (25%)") + "</span></div></div>" +
      '<div class="mod-actions"><button type="button" class="mod-btn" data-act="takeawayOrder" ' + (items ? "" : "disabled") + ">" +
      x("Παραγγελία και πληρωμή (προσομοίωση)", "Bestellen und zahlen (Simulation)", "Order and pay (simulation)", "Заказать и оплатить (симуляция)") + "</button></div>";
    if (S.takeawayDone) inner += '<div class="mod-ticket">' + S.takeawayDone + "</div>" +
      '<div class="mod-status">✓ ' + x("Σύνολο γλιτωμένης προμήθειας μέχρι τώρα", "Bisher gesparte Provision gesamt", "Total commission saved so far", "Всего сэкономлено комиссии") + ": " + eur(S.takeawaySaved) + "</div>";
    return card(t("m_takeaway"), inner);
  };

  RENDER.voice = function () {
    var inner = "<p>" + x("Με τα χέρια πιασμένα στην κουζίνα. Πάτα και πες, ή γράψε την εντολή.",
      "Mit vollen Händen in der Küche. Tippen und sprechen, oder Befehl schreiben.",
      "Hands busy in the kitchen. Tap and speak, or type the command.",
      "Руки заняты на кухне. Нажмите и скажите, или напишите команду.") + "</p>" +
      '<div class="mod-actions">' +
      '<button type="button" class="mod-btn ghost" data-act="voiceAsk" data-q="occupancy">' + x("«Πόσο γεμάτοι είμαστε;»", "„Wie voll sind wir?“", "“How full are we?”", "«Насколько мы заполнены?»") + "</button>" +
      '<button type="button" class="mod-btn ghost" data-act="voiceAsk" data-q="waitlist">' + x("«Πόσοι περιμένουν;»", "„Wie viele warten?“", "“How many are waiting?”", "«Сколько ждут?»") + "</button>" +
      '<button type="button" class="mod-btn ghost" data-act="voiceAsk" data-q="forecast">' + x("«Τι περιμένουμε απόψε;»", "„Was erwarten wir heute Abend?“", "“What do we expect tonight?”", "«Что ожидается вечером?»") + "</button></div>" +
      '<label class="mod-label">' + x("Ή γράψε εντολή", "Oder Befehl schreiben", "Or type a command", "Или напишите команду") +
      '</label><input class="mod-input" id="voiceText" placeholder="' + esc(x("π.χ. πόσο γεμάτοι είμαστε", "z. B. wie voll sind wir", "e.g. how full are we", "напр. насколько мы заполнены")) + '">' +
      '<div class="mod-actions"><button type="button" class="mod-btn" data-act="voiceMic">🎙️ ' +
      x("Μίλα", "Sprechen", "Speak", "Говорить") + '</button><button type="button" class="mod-btn green" data-act="voiceTextGo">' +
      x("Εκτέλεση", "Ausführen", "Run", "Выполнить") + "</button></div>" +
      (S.voiceAnswer ? '<div class="mod-status">🤖 ' + esc(S.voiceAnswer) + "</div>" : "");
    return card(t("m_voice"), inner);
  };

  function hubHTML() {
    var groups = ["gGuests", "gMoney", "gTime"];
    var html = '<button type="button" class="screen-back" data-mod-back>' + esc(t("back")) + "</button>" +
      '<div class="mod-card"><h3>' + esc(t("hubTitle")) + "</h3><p>" + esc(t("hubSub")) + "</p></div>";
    groups.forEach(function (g) {
      html += '<div class="mod-group">' + esc(t(g)) + '</div><div class="mod-hub-grid">';
      MODULES.filter(function (m) { return m[1] === g; }).forEach(function (m) {
        html += '<button type="button" class="more-item mod-hub-item" data-mod-open="' + m[0] + '">' +
          '<span class="mi">' + m[2] + "</span><span><b>" + esc(t("m_" + m[0])) + "</b><small>" +
          esc(t("m_" + m[0] + "_s")) + '</small></span><span class="chev">›</span></button>';
      });
      html += "</div>";
    });
    html += '<div class="mod-actions"><button type="button" class="mod-btn ghost" data-act="resetModules">' +
      esc(t("resetDemo")) + "</button></div>";
    return html;
  }
  function stripHTML() {
    var waiting = S.waitlist.filter(function (w) { return w.status === "waiting"; }).length;
    var fc = 46 + (S.forecastWeather === "rain" ? -8 : S.forecastWeather === "sun" ? 10 : 0) +
      (S.forecastEvent === "match" ? 22 : S.forecastEvent === "concert" ? 14 : 0);
    return '<button type="button" data-mod-open="waitlist"><b>' + waiting + "</b>" + esc(t("stripWait")) + "</button>" +
      '<button type="button" data-mod-open="forecast"><b>' + fc + "</b>" + esc(t("stripForecast")) + "</button>" +
      '<button type="button" data-mod-open="takeaway"><b>' + eur(S.takeawaySaved) + "</b>" + esc(t("stripSaved")) + "</button>";
  }
  function renderAll() {
    var hub = document.getElementById("modulesHub");
    if (hub) hub.innerHTML = hubHTML();
    var strip = document.getElementById("modStrip");
    if (strip) strip.innerHTML = stripHTML();
    var body = document.getElementById("moduleBody");
    if (body && current && RENDER[current]) {
      body.innerHTML = '<button type="button" class="screen-back" data-mod-back>' + esc(t("back")) + "</button>" +
        RENDER[current]();
    }
    var moreBtn = document.getElementById("modMoreBtn");
    if (moreBtn) moreBtn.innerHTML = '<span class="mi">🧩</span><span><b>' + esc(t("hubTitle")) +
      "</b><small>" + esc(t("hubSub")) + '</small></span><span class="chev">›</span>';
  }
  function openModule(id) {
    current = id;
    renderAll();
    if (window.ownerOpenScreen) window.ownerOpenScreen("module");
  }
  function todayIsoPlus(days) {
    var d = new Date(); d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function createBooking(name, persons, time, note, plusDays) {
    if (typeof window.addReservation !== "function") return false;
    try {
      window.addReservation({ date: todayIsoPlus(plusDays || 0), room: "main", time: time,
        name: name, persons: persons, note: note, status: "ok" });
      return true;
    } catch (e) { return false; }
  }

  var ACTIONS = {
    approveDraft: function (el) {
      S.sentLog[el.getAttribute("data-key")] = true; save(); renderAll();
    },
    freeTable: function () {
      S.freed = "offered";
      S.waitlist[0].status = "offered"; save(); renderAll();
    },
    waitAccept: function () {
      S.waitlist[0].status = "booked"; S.freed = "done";
      var ok = createBooking("Familie Schneider", 4, "20:30",
        x("Από λίστα αναμονής", "Von der Warteliste", "From waitlist", "Из списка ожидания"));
      S.waitDone = x("Η Familie Schneider απάντησε ΝΑΙ — η κράτηση μπήκε στη λίστα κρατήσεων.",
        "Familie Schneider hat JA geantwortet — die Reservierung ist in der Liste.",
        "Familie Schneider replied YES — the booking is in the reservations list.",
        "Familie Schneider ответили ДА — бронь в списке бронирований.") + (ok ? "" : " (demo)");
      save(); renderAll();
    },
    guaranteeYes: function () { S.guaranteeParty.state = "confirmed"; save(); renderAll(); },
    guaranteeNoShow: function () { S.guaranteeParty.state = "charged"; save(); renderAll(); },
    eventQuote: function () {
      var name = (document.getElementById("evName") || {}).value || "Familie Hoffmann";
      var guests = parseInt((document.getElementById("evGuests") || {}).value, 10) || 30;
      var price = parseFloat((document.getElementById("evPrice") || {}).value) || 35;
      var date = (document.getElementById("evDate") || {}).value || "";
      S.eventsQuote = x("Αγαπητή " + name + ", ευχαριστούμε για το αίτημα! Εκδήλωση για " + guests + " άτομα" +
          (date ? " στις " + date : "") + ": μενού " + eur(price) + "/άτομο, σύνολο " + eur(guests * price) +
          ". Περιλαμβάνει καλωσόρισμα και γλυκό. Θέλετε να το κλείσουμε;",
        "Liebe " + name + ", danke für die Anfrage! Feier für " + guests + " Personen" + (date ? " am " + date : "") +
          ": Menü " + eur(price) + "/Person, gesamt " + eur(guests * price) + ". Inkl. Empfang und Dessert. Sollen wir buchen?",
        "Dear " + name + ", thank you for the enquiry! Event for " + guests + " guests" + (date ? " on " + date : "") +
          ": menu " + eur(price) + "/guest, total " + eur(guests * price) + ". Includes welcome drink and dessert. Shall we book it?",
        "Уважаемые " + name + ", спасибо за запрос! Мероприятие на " + guests + " гостей" + (date ? " " + date : "") +
          ": меню " + eur(price) + "/гость, итого " + eur(guests * price) + ". Включает приветственный напиток и десерт. Бронируем?");
      delete S.sentLog.eventQuote; save(); renderAll();
    },
    phoneCall: function () { S.phoneState = "call"; save(); renderAll(); },
    phoneApprove: function () {
      createBooking("Herr Yilmaz", 4, "20:00",
        x("Από τηλεφωνικό AI · 1 vegan", "Vom Telefon-KI · 1 vegan", "From phone AI · 1 vegan", "От телефонного ИИ · 1 веган"), 1);
      S.phoneState = x("Η κράτηση εγκρίθηκε και μπήκε στη λίστα για αύριο 20:00.",
        "Reservierung freigegeben und für morgen 20:00 eingetragen.",
        "Booking approved and added for tomorrow 20:00.",
        "Бронь подтверждена и добавлена на завтра 20:00.");
      save(); renderAll();
    },
    phoneReject: function () {
      S.phoneState = x("Απορρίφθηκε — ο πελάτης ενημερώνεται ευγενικά.",
        "Abgelehnt — der Gast wird freundlich informiert.",
        "Rejected — the guest is informed politely.",
        "Отклонено — гость вежливо уведомлён.");
      save(); renderAll();
    },
    fridgeExample: function () { S.fridgeDone = true; save(); renderAll(); },
    shiftBroadcast: function () { S.shiftState = "asked"; save(); renderAll(); },
    shiftAccept: function () { S.shiftState = "done"; save(); renderAll(); },
    staffSend: function (el) {
      S.sentLog["staff" + el.getAttribute("data-i")] = true; save(); renderAll();
    },
    feedbackBad: function () { S.feedbackState = "bad"; save(); renderAll(); },
    feedbackGood: function () { S.feedbackState = "good"; save(); renderAll(); },
    feedbackReset: function () { S.feedbackState = ""; delete S.sentLog.feedbackSave; save(); renderAll(); },
    cartPlus: function (el) { var id = el.getAttribute("data-id"); S.cart[id] = (S.cart[id] || 0) + 1; save(); renderAll(); },
    cartMinus: function (el) { var id = el.getAttribute("data-id"); S.cart[id] = Math.max(0, (S.cart[id] || 0) - 1); save(); renderAll(); },
    takeawayOrder: function () {
      var total = 0, lines = [];
      menuItems().forEach(function (m) {
        var q = S.cart[m[0]] || 0;
        if (q) { total += q * m[2]; lines.push(q + "× " + m[1] + " — " + eur(q * m[2])); }
      });
      var time = (document.getElementById("taTime") || {}).value || "20:00";
      S.takeawaySaved += total * 0.25;
      S.takeawayDone = "🧾 <b>" + x("Κουζίνα — παραλαβή", "Küche — Abholung", "Kitchen — pickup", "Кухня — самовывоз") + " " + time + "</b><br>" +
        lines.map(esc).join("<br>") + "<br><b>" + x("Σύνολο", "Gesamt", "Total", "Итого") + ": " + eur(total) + "</b> · " +
        x("πληρωμένο (προσομοίωση)", "bezahlt (Simulation)", "paid (simulation)", "оплачено (симуляция)");
      S.cart = {}; save(); renderAll();
    },
    voiceAsk: function (el) { answerVoice(el.getAttribute("data-q")); },
    voiceTextGo: function () {
      var v = ((document.getElementById("voiceText") || {}).value || "").toLowerCase();
      answerVoice(/περιμέν|wart|wait|жд/.test(v) ? "waitlist"
        : /απόψε|βραδ|abend|tonight|вечер|προβλ|prognos|forecast|прогноз/.test(v) ? "forecast" : "occupancy");
    },
    voiceMic: function () {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        S.voiceAnswer = x("Το μικρόφωνο δεν υποστηρίζεται εδώ — γράψε την εντολή από πάνω.",
          "Mikrofon hier nicht unterstützt — Befehl oben schreiben.",
          "Microphone not supported here — type the command above.",
          "Микрофон здесь не поддерживается — напишите команду выше.");
        save(); renderAll(); return;
      }
      try {
        var rec = new SR();
        rec.lang = { el: "el-GR", de: "de-DE", en: "en-GB", ru: "ru-RU" }[lang()] || "el-GR";
        rec.onresult = function (e) {
          var txt = e.results[0][0].transcript.toLowerCase();
          answerVoice(/περιμέν|wart|wait|жд/.test(txt) ? "waitlist"
            : /απόψε|βραδ|abend|tonight|вечер/.test(txt) ? "forecast" : "occupancy");
        };
        rec.onerror = function () {
          S.voiceAnswer = x("Δεν άκουσα καλά — γράψε την εντολή.", "Nicht gut gehört — Befehl schreiben.",
            "Did not hear well — type the command.", "Плохо слышно — напишите команду.");
          save(); renderAll();
        };
        rec.start();
      } catch (e) { ACTIONS.voiceTextGo(); }
    },
    resetModules: function () { S = seed(); save(); renderAll(); }
  };
  function answerVoice(q) {
    var waiting = S.waitlist.filter(function (w) { return w.status === "waiting"; }).length;
    if (q === "waitlist") S.voiceAnswer = x(waiting + " παρέες περιμένουν στη λίστα αναμονής.",
      waiting + " Gruppen warten auf der Warteliste.", waiting + " parties are on the waitlist.",
      waiting + " компании в списке ожидания.");
    else if (q === "forecast") {
      var fc = 46 + (S.forecastWeather === "rain" ? -8 : S.forecastWeather === "sun" ? 10 : 0) +
        (S.forecastEvent === "match" ? 22 : S.forecastEvent === "concert" ? 14 : 0);
      S.voiceAnswer = x("Απόψε περιμένουμε περίπου " + fc + " πελάτες.",
        "Heute Abend erwarten wir etwa " + fc + " Gäste.",
        "Tonight we expect about " + fc + " guests.",
        "Вечером ожидается около " + fc + " гостей.");
    } else {
      var meta = document.getElementById("summaryMeta");
      S.voiceAnswer = x("Τώρα: ", "Aktuell: ", "Right now: ", "Сейчас: ") +
        (meta ? meta.textContent.trim() : "—");
    }
    save(); renderAll();
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(S.voiceAnswer);
        u.lang = { el: "el-GR", de: "de-DE", en: "en-GB", ru: "ru-RU" }[lang()] || "el-GR";
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function init() {
    var body = document.querySelector(".app-body");
    if (!body || document.getElementById("modulesHub")) return;
    var hub = document.createElement("section");
    hub.className = "app-panel"; hub.setAttribute("data-panel", "modules"); hub.hidden = true;
    hub.innerHTML = '<div id="modulesHub"></div>';
    var mod = document.createElement("section");
    mod.className = "app-panel"; mod.setAttribute("data-panel", "module"); mod.hidden = true;
    mod.innerHTML = '<div id="moduleBody"></div>';
    body.appendChild(hub); body.appendChild(mod);

    var moreList = document.querySelector("[data-panel='more'] .more-list");
    if (moreList) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "more-item"; btn.id = "modMoreBtn";
      btn.addEventListener("click", function () {
        if (window.ownerOpenScreen) window.ownerOpenScreen("modules");
      });
      moreList.insertBefore(btn, moreList.firstChild);
    }
    var summary = document.getElementById("todaySummary");
    if (summary && summary.parentNode) {
      var strip = document.createElement("div");
      strip.className = "mod-strip"; strip.id = "modStrip";
      summary.parentNode.insertBefore(strip, summary.nextSibling);
    }
    document.addEventListener("click", function (e) {
      var open = e.target.closest ? e.target.closest("[data-mod-open]") : null;
      if (open) { openModule(open.getAttribute("data-mod-open")); return; }
      var back = e.target.closest ? e.target.closest("[data-mod-back]") : null;
      if (back) { if (window.ownerGoBack) window.ownerGoBack(); return; }
      var act = e.target.closest ? e.target.closest("[data-act]") : null;
      if (act && ACTIONS[act.getAttribute("data-act")]) ACTIONS[act.getAttribute("data-act")](act);
    });
    document.addEventListener("change", function (e) {
      var el = e.target;
      if (el.matches && el.matches("[data-lang-for]")) { setTimeout(renderAll, 30); return; }
      var kind = el.getAttribute && el.getAttribute("data-act-change");
      if (!kind) return;
      if (kind === "guaranteeOn") S.guaranteeOn = el.checked;
      else if (kind === "guaranteeFrom") S.guaranteeFrom = parseInt(el.value, 10) || 6;
      else if (kind === "guaranteeFee") S.guaranteeFee = parseFloat(el.value) || 0;
      else if (kind === "fcWeather") S.forecastWeather = el.value;
      else if (kind === "fcEvent") S.forecastEvent = el.value;
      else if (kind === "fridgePhoto") {
        var f = el.files && el.files[0];
        if (f) {
          var prev = document.getElementById("fridgePreview");
          if (prev) prev.innerHTML = '<img class="mod-photo" alt="" src="' + URL.createObjectURL(f) + '">';
          S.fridgeDone = true;
        }
        save(); return;
      }
      save(); renderAll();
    });
    renderAll();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.AlazaniModules = { open: openModule, render: renderAll };
})();
