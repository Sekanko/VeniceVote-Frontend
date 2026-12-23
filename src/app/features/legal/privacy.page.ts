import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT, LEGAL_DATE } from '../../core/contact';

@Component({
  selector: 'app-privacy-page',
  imports: [RouterLink],
  template: `
    <article class="legal sheet">
      <h1>Polityka prywatności VeniceVote</h1>
      <p class="text-seppia">Obowiązuje od {{ date }}</p>

      <h2 id="administrator">1. Kto odpowiada za dane</h2>
      <p>
        Administratorem danych jest Oskar Tarka, osoba fizyczna. W sprawach danych pisz na
        <a [href]="'mailto:' + contact">{{ contact }}</a>.
      </p>
      <p>
        Konto prowadzi SekankoAuth i to jego
        <a href="https://auth.sekankodev.pl/polityka-prywatnosci#venicevote"
          >polityka prywatności</a
        >
        opisuje dane konta, w tym adres e-mail. Tu jest to, co dodatkowo robi VeniceVote.
      </p>

      <h2 id="dane">2. Jakie dane mamy i skąd</h2>
      <ul>
        <li>
          <strong>Z SekankoAuth:</strong> identyfikator konta, nazwa, adres awatara i informacja,
          czy masz rolę administratora. Adresu e-mail z konta VeniceVote nie dostaje.
        </li>
        <li>
          <strong>Od Ciebie:</strong> ankiety, szablony, głosy, odrzucone zaproszenia, wiadomości na
          czacie oraz serwery Discorda, do których dodasz bota (identyfikatory, nazwy i wybrane
          kanały). Danych Twojego konta na Discordzie nie zapisujemy.
        </li>
        <li>
          <strong>Od innych osób:</strong> przypisanie Cię do ankiety lub szablonu oraz to, co ktoś
          napisze o Tobie w ankiecie, na czacie albo w zgłoszeniu.
        </li>
        <li>
          <strong>Ze zgłoszenia treści:</strong> jego opis, kopia zgłoszonej treści i nazwa jej
          autora, nasza decyzja oraz imię, nazwisko i e-mail zgłaszającego, jeśli je poda.
        </li>
        <li>
          <strong>Z połączenia:</strong> dane sesji oraz dzienniki serwera z adresem IP, czasem,
          adresem strony i typem przeglądarki.
        </li>
      </ul>
      <p>
        Podanie danych jest dobrowolne, ale bez konta nie da się głosować. Nie profilujemy Cię i nie
        podejmujemy wobec Ciebie zautomatyzowanych decyzji. Losowanie wybiera opcję z ankiety, a nie
        osobę.
      </p>

      <h2 id="cele">3. Po co i na jakiej podstawie</h2>
      <ul>
        <li>
          <strong>Działanie aplikacji</strong> (logowanie, ankiety, pokoje, historia, wysyłanie
          wyników): umowa, czyli regulamin, art. 6 ust. 1 lit. b RODO.
        </li>
        <li>
          <strong>Treści, które inni dodają o Tobie:</strong> nasz i ich uzasadniony interes, żeby
          wspólne głosowanie było możliwe, art. 6 ust. 1 lit. f RODO.
        </li>
        <li>
          <strong>Zgłoszenia treści, decyzje i odwołania:</strong> obowiązek prawny z aktu o
          usługach cyfrowych, art. 6 ust. 1 lit. c RODO, a później obrona przed roszczeniami, lit.
          f.
        </li>
        <li>
          <strong>Bezpieczeństwo</strong> (dzienniki, limity, kopie zapasowe): uzasadniony interes w
          ochronie aplikacji i użytkowników, art. 6 ust. 1 lit. f RODO.
        </li>
      </ul>

      <h2 id="widocznosc">4. Co widzą inni użytkownicy</h2>
      <p>
        Każdy zalogowany może znaleźć Cię po nazwie, żeby przypisać Cię do ankiety. Głosy i czat
        widzą właściciel ankiety i osoby do niej przypisane, a w ankiecie publicznej także każdy,
        kto do niej dołączy. Cudze głosy widać dopiero po oddaniu własnego. Tytuł publicznej
        ankiety, nazwę właściciela i liczbę głosów widzi każdy zalogowany, dopóki można do niej
        dołączyć. Gdy odrzucisz zaproszenie, dowie się o tym właściciel ankiety, a pozostali zobaczą
        tylko frekwencję.
      </p>
      <p>
        <strong>Twój głos jest jawny dla uczestników.</strong> Jeśli odpowiedź zdradzałaby coś,
        czego nie chcesz ujawniać, na przykład o zdrowiu, wyznaniu lub poglądach, odrzuć
        zaproszenie.
      </p>
      <p>
        Właściciel może wysłać wynik na wybrany kanał Discorda: pytanie, opcje z udziałami,
        frekwencję i własny dopisek. VeniceVote nie dołącza do tego nazw głosujących ani ich głosów.
      </p>
      <p>
        Autor zgłoszonej treści dowiaduje się o decyzji i jej powodach, ale nie o tym, kto ją
        zgłosił.
      </p>

      <h2 id="odbiorcy">5. Komu przekazujemy dane</h2>
      <ul>
        <li>
          <strong>OVH Sp. z o.o. (Wrocław)</strong> utrzymuje nasz serwer i pocztę. Dane leżą w Unii
          Europejskiej.
        </li>
        <li>
          <strong>Discord Inc. (USA)</strong> dostaje wyniki, które wyśle właściciel ankiety, a przy
          wyświetlaniu awatarów Twoja przeglądarka łączy się z jego serwerami, więc poznaje on Twój
          adres IP. Dane trafiają do USA na podstawie decyzji Komisji Europejskiej (EU-US Data
          Privacy Framework) lub standardowych klauzul umownych.
        </li>
        <li>
          <strong>Sądy, policja i inne organy</strong> tylko wtedy, gdy wymaga tego prawo, w tym
          przy podejrzeniu przestępstwa zagrażającego życiu lub bezpieczeństwu.
        </li>
      </ul>
      <p>Nie sprzedajemy danych i nie wyświetlamy reklam.</p>

      <h2 id="okres">6. Jak długo</h2>
      <ul>
        <li>
          <strong>Profil, ankiety, szablony, głosy, wiadomości, serwery Discorda:</strong> do
          usunięcia konta w SekankoAuth, chyba że wcześniej anulujesz ankietę, usuniesz szablon albo
          odłączysz serwer. W zakończonych ankietach innych osób zostaje wtedy anonimowy „Dawny
          gracz”. Na czacie trzymamy 300 ostatnich wiadomości każdego pokoju.
        </li>
        <li><strong>Sesja:</strong> do wylogowania, najdłużej 30 dni.</li>
        <li>
          <strong>Zgłoszenia:</strong> 12 miesięcy od decyzji, także po usunięciu konta autora
          treści, ale bez powiązania z tym kontem.
        </li>
        <li><strong>Dzienniki serwera z adresem IP:</strong> nie dłużej niż 90 dni.</li>
        <li><strong>Kopie zapasowe:</strong> 14 dni.</li>
        <li>
          <strong>Wyniki wysłane na Discorda</strong> zostają tam na zasadach Discorda, także po
          usunięciu konta w VeniceVote.
        </li>
      </ul>

      <h2 id="prawa">7. Twoje prawa</h2>
      <p>
        Możesz żądać dostępu do swoich danych i ich kopii, poprawienia, usunięcia, ograniczenia
        przetwarzania i przeniesienia danych. Napisz na
        <a [href]="'mailto:' + contact">{{ contact }}</a>; odpowiemy w ciągu miesiąca. Konto razem z
        danymi w VeniceVote usuniesz też samodzielnie na
        <a href="https://auth.sekankodev.pl/account">stronie konta</a>.
      </p>
      <p>
        <strong>Prawo sprzeciwu:</strong> gdy podstawą jest uzasadniony interes, możesz się
        sprzeciwić z przyczyn związanych z Twoją szczególną sytuacją.
      </p>
      <p>
        Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych, ul. Stawki 2, 00-193
        Warszawa (<a href="https://uodo.gov.pl">uodo.gov.pl</a>).
      </p>

      <h2 id="ciasteczka">8. Ciasteczka</h2>
      <p>
        Używamy wyłącznie niezbędnych, dlatego nie pytamy o zgodę: jedno utrzymuje zalogowanie przez
        30 dni, drugie zabezpiecza samo logowanie i znika po 10 minutach. Nie ma tu analityki. Wybór
        trybu nocnego, wyciszenia dźwięków i animacji zostaje w pamięci Twojej przeglądarki.
      </p>

      <h2 id="zmiany">9. Zmiany</h2>
      <p>
        Gdy zmieni się sposób używania danych, zaktualizujemy tę stronę i datę na górze, a o
        istotnych zmianach poinformujemy przy logowaniu. Zasady korzystania z aplikacji opisuje
        <a routerLink="/terms">regulamin</a>.
      </p>
    </article>
  `,
})
export class PrivacyPage {
  protected readonly contact = CONTACT;
  protected readonly date = LEGAL_DATE;
}
