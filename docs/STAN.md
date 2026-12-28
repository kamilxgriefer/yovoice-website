# STAN: strona yovoice.app (jedna strona)

Stan na 28.12.2026. Historia i szczegóły: [`PROJECT_STATUS.md`](../PROJECT_STATUS.md).
Plan i lista premiery: repo `yovoice`, `docs/PLAN-PREMIERY.md` i `docs/LISTA-PREMIERY.md` (punkty **[S]**).

## Bezpieczeństwo · 28.12.2026
- Wersja przygotowana w `fix/security-2026-12-28`. Next.js 16.5.3, React 19.3.1, Firebase 12.19.0, CSP w trybie blokowania w wydaniu. [Zasady wdrożenia](security/security-notes.md).
- GitHub potwierdził alerty Dependabot, skanowanie sekretów i blokadę wysyłki. Lokalny Gitleaks sprawdza commit i push w tym klonie. Nowy klon wymaga ponownego ustawienia obu kontroli.
- npm i Trivy nie zgłosiły znanych podatności w poprawionym pliku zależności. Testy strony 474 zaliczone, 17 pominiętych, lint i build poprawne. Chrome lokalnie 17/17 przy szerokościach 390 i 1440 px bez zewnętrznych usług.
- Lokalne próby uruchomienia App Check z atrapami SDK przeszły w 5 wariantach, w tym SSR i emulator. Na WWW usługa wymaga konfiguracji reCAPTCHA, kontroli kosztów i aktualizacji informacji o prywatności. Przed wymuszeniem sprawdzić także logowanie Google i Apple, Stripe i konsolę na klientach testowych.

## Zasady
- **Push na `main` od razu wdraża produkcję (Vercel).** Przed każdym pytamy Kamila.
- `/admin` prowadzi osobna sesja w `.claude/worktrees/admin-console`: tu go nie ruszamy.
- Baza i logowanie są wspólne z aplikacją: bez zmian nazw pól i kolekcji.
- Wygląd: najpierw 2–3 szkice, potem budowa. Teksty prawne: dopiero po zatwierdzeniu przez Kamila.

## Zrobione i na żywo (`dd50411`, 23.12)
- Cała strona w stylu Kinetyka, nowa główna z telefonem 3D, piosenka Kamila, nowe logo.
- Logowanie „Wstęga” i przekazanie logowania do aplikacji (jednorazowy kod, `/app`).
- Poprawka drgania głównej na telefonie.
- Konsola `/admin`, z prośbą o nowe logowanie, gdy stare wygasło.
- Obrazki i szablon maila resetu hasła w stylu Wstęgi (`5522e4c`, 24.12). **Mail jeszcze nie działa:** zob. „Dalej”, punkt 6.
- Strony opisu, pomocy, regulaminu, prywatności, cookies i usuwania konta: tylko po angielsku.

## Niesprawdzone
- Safari i prawdziwy iPhone: drganie głównej, płynność, piosenka.
- Przekazanie logowania do aplikacji na produkcji, prawdziwym kontem, od początku do końca.

## Dalej (premiera 1.0: 7–12.01.2027, wysyłka do Apple 8.01)
1. **Usuwanie konta.** W aplikacji przycisk działa od 24.12, a strona nadal opisuje ręczną obsługę.
   Przygotować na gałęzi: `SELF_SERVICE_DELETION_LIVE = true` i trzy poprawki tekstu
   w `src/content/account-deletion.ts` (repo `yovoice`, `docs/DEPLOYMENT.md`, krok 13).
   Według tego kroku publikacja dopiero po wejściu aplikacji na iPhone'a do App Store.
2. **Numer wersji.** Opublikowane 24.12 za zgodą Kamila: strona podaje 3.9.7 (53) i mówi,
   że testerzy Androida mają jeszcze 3.9.6 (52). Po wgraniu 53 do
   Google Play zmienić `androidTesterVersion` i `mobileChannelsConfirmed` w `current-release.ts`
   oraz zdania o Androidzie w `product-updates.ts` i `latest-release-spotlight.tsx`.
3. **Regulamin i prywatność PL i EN [S]:** czeka na „zatwierdzam teksty” od Kamila.
4. **Strona wsparcia dla App Store** z danymi usługodawcy. Adres `/support` nie istnieje (404);
   dziś są `/contact` i `/help-center`.
5. **Dzień premiery:** znaczek App Store dopiero, gdy strona w sklepie działa.
6. **Maile konta (reset hasła, weryfikacja).** Firebase odrzuca zmianę szablonów i linku, więc użytkownicy
   nadal dostają goły mail i białą stronę Firebase. **Zgłoszenie do Firebase Support wysłane 24.12.2026**
   z prywatnego konta Google Kamila; odpowiedź przyjdzie na jego maila (Google podaje zwykle 2 dni robocze).
   Po odblokowaniu wpisać wartości z `docs/email-templates/README.md`. Plan i treść zgłoszenia:
   [`account-emails-own-sending.md`](deployment/account-emails-own-sending.md).
   Stopki do Gmaila przekazane sesji Gmaila.
7. **Bezpieczeństwo dzieci na `/safety`.** Opublikowane 24.12 za zgodą Kamila.
   Google Play wymaga tego adresu przed testem zamkniętym: `https://yovoice.app/safety#child-safety`
   (nie zmieniać kotwicy). Reszta deklaracji (osoba kontaktowa, zgłaszanie do organów) jest w Play Console.

## Otwarte decyzje Kamila
- Maile konta: własna wysyłka (droga 2 w planie), jeśli Google odmówi albo nie odpowie.
- Czy polityka i strona wsparcia mają wskazać Kamila jako administratora danych, i jak bez adresu
  (pytanie do prawnika). Teraz jest tam tylko „YO Voice”.
- Czy polska wersja ma objąć tylko regulamin i prywatność, czy całą stronę.
- Czy dopisać w `/cookies` zdanie o przenoszeniu logowania do `app.yovoice.app`.
- Czy usunąć z kodu nieużywane elementy starych stron głównych.
