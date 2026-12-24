# Plan: własna wysyłka maili konta

Stan na 24.12.2026. Droga 1: zgłoszenie wysłane, czekamy na odpowiedź.
Droga 2: tylko plan, nic nie jest wdrożone, czeka na zgodę Kamila.

## Problem
Firebase nie pozwala w projekcie `yovoice-ec54a` zmienić szablonów maili. Konsola 24.12.2026
odpowiedziała: „Email template updates are currently unavailable for this project. For assistance
with template changes, contact Firebase Support”. Zapis samego adresu strony (action URL) też się
nie utrzymał. API odmówiło już 27.08.2026 (`EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`). Przyczyny nie znamy.

Skutek: użytkownicy dostają goły mail z linkiem do białej strony Firebase, choć nasza strona
`/reset-password` w stylu Wstęgi i szablon maila są gotowe.

## Droga 1: zgłoszenie do Firebase Support
Bez kodu. Po odblokowaniu wpisujemy wartości z [`docs/email-templates/README.md`](../email-templates/README.md)
i działa to od razu w aplikacji i na stronie, także w starszych wersjach aplikacji.
Ograniczenie: Firebase pozwala zmienić treść tylko maila resetu. Weryfikacja i zmiana adresu
dostaną nadawcę, temat i nową stronę, ale zostaną zwykłym tekstem. Google podaje,
że zwykle odpowiada w 2 dni robocze, przy dużej liczbie zgłoszeń później.

Wysłane 24.12.2026 z konta właściciela projektu przez formularz Contact Support (kategoria
Troubleshooting, produkt Authentication). Strona potwierdziła „Request Sent”, bez numeru zgłoszenia.
Treść:

> **Subject:** Email template updates are unavailable for project yovoice-ec54a
>
> Hello, in Firebase Console → Authentication → Templates I cannot save any change for project
> `yovoice-ec54a`. Saving the Password reset template shows "Email template updates are currently
> unavailable for this project. For assistance with template changes, contact Firebase Support".
> A new action URL (`https://yovoice.app/auth/action`) is not saved either. The Identity Toolkit API
> returns `EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`.
>
> We own yovoice.app and send these emails from noreply@yovoice.app through our own SMTP provider.
> Could you enable template and action URL changes for this project, or tell us what we need to do
> first? Thank you.

## Droga 2: maile wysyła nasz serwer
Niezależna od Google. Wszystkie trzy maile w pełnym wyglądzie.

1. **Serwer** (repo `yovoice`, `functions/`, jedna nowa funkcja)
   - Tworzy link przez Admin SDK (`generatePasswordResetLink`, `generateEmailVerificationLink`),
     bierze z niego kod i buduje `https://yovoice.app/auth/action?mode=…&oobCode=…`.
     Tak omijamy białą stronę bez zmiany ustawień Firebase. **Do sprawdzenia próbą jako pierwsze.**
   - Wysyła HTML przez Resend. Wzorzec: `functions/bug_reports/delivery.js`.
   - Język z listy obsługiwanej przez aplikację, na start EN i PL, reszta po angielsku.
2. **Bezpieczeństwo**
   - Reset działa bez logowania: limit prób na adres i na IP oraz zawsze ta sama odpowiedź,
     żeby nie zdradzać, czy konto istnieje.
   - Weryfikacja i zmiana adresu tylko dla zalogowanego właściciela konta.
   - Kodów, linków i adresów nie zapisujemy w logach.
   - Przed wdrożeniem `/security-review`.
3. **Aplikacja:** `auth_service.dart` (dwa miejsca weryfikacji i reset) woła nową funkcję.
   Gdy funkcja nie odpowie, zostaje dotychczasowy mail Firebase.
4. **Strona:** `src/providers/auth-provider.tsx` (rejestracja, reset, ponowna weryfikacja, zmiana
   adresu), z tym samym zabezpieczeniem.
5. **Kolejność:** próba na jednym koncie testowym, serwer, strona, na końcu aplikacja z nową wersją.

Co robi Kamil: zakłada w Resend osobny klucz i zapisuje go jako sekret `RESEND_API_KEY`
w Cloud Functions; sprawdza limit wysyłki w swoim planie Resend.

Czego to nie obejmie: powiadomień „adres zmieniony” i „dodano weryfikację dwuetapową” (wysyła je sam
Firebase) oraz starszych wersji aplikacji.

## Rekomendacja
Droga 1 od razu, bo nic nie kosztuje i naprawia też starsze wersje aplikacji. Jeśli Google odmówi
albo nie odpowie na czas, serwer i strona z drogi 2 przed premierą, a zmiana w aplikacji dopiero po
wysyłce 1.0 do Apple (8.01), żeby nie ruszać logowania tuż przed nią.
