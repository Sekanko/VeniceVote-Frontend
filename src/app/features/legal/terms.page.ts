import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT, LEGAL_DATE } from '../../core/contact';

@Component({
  selector: 'app-terms-page',
  imports: [RouterLink],
  template: `
    <article class="legal sheet">
      <h1>Regulamin VeniceVote</h1>
      <p class="text-seppia">Obowiązuje od {{ date }}</p>
      <div class="border-oro bg-campo border-l-4 px-4 py-3">
        <p class="font-semibold">Najważniejsze w skrócie</p>
        <ul>
          <li>Za to, co piszesz, odpowiadasz Ty.</li>
          <li>Nie ma tu miejsca na rasizm, nienawiść, groźby i nękanie.</li>
          <li>
            Nie sprawdzamy treści przed publikacją. Działamy na zasadzie „zgłoś i usuń” (notice and
            takedown): gdy dostaniemy zgłoszenie, nielegalną treść usuwamy.
          </li>
          <li><a routerLink="/report">Formularz zgłoszenia</a> działa także bez konta.</li>
        </ul>
      </div>

      <h2 id="ogolne">§ 1. O regulaminie</h2>
      <ol>
        <li>
          VeniceVote (venicevote.sekankodev.pl) to bezpłatna aplikacja do ankiet i wspólnego
          losowania. Prowadzi ją hobbystycznie i niekomercyjnie osoba fizyczna, Oskar Tarka,
          kontakt:
          <a [href]="'mailto:' + contact">{{ contact }}</a> (dalej: „my”).
        </li>
        <li>
          VeniceVote jest częścią serwisu sekankodev.pl. Konto, wiek użytkowników, wymagania
          techniczne, reklamacje i rozwiązanie umowy opisuje
          <a href="https://auth.sekankodev.pl/regulamin#venicevote"
            >regulamin serwisu sekankodev.pl</a
          >. Ten regulamin go uzupełnia, a w sprawach treści w VeniceVote ma przed nim
          pierwszeństwo.
        </li>
        <li>
          Logując się do VeniceVote, akceptujesz ten regulamin. Możesz go w każdej chwili zapisać
          lub wydrukować z przeglądarki. O danych osobowych mówi strona
          <a routerLink="/privacy">Prywatność</a>.
        </li>
      </ol>

      <h2 id="usluga">§ 2. Co robi VeniceVote</h2>
      <ol>
        <li>
          Możesz tworzyć ankiety prywatne i publiczne, zapraszać do nich inne osoby, głosować,
          rozmawiać we wspólnym pokoju, losować wynik kołem i wysyłać go na Discorda.
        </li>
        <li>
          „Treści” to wszystko, co dodają użytkownicy: pytania, opcje, wiadomości na czacie, nazwy
          szablonów i dopiski do wyników, a także nazwa i awatar konta.
        </li>
        <li>
          Wynik losuje serwer, z szansami widocznymi na kole. Losowanie służy zabawie i podejmowaniu
          codziennych decyzji.
        </li>
      </ol>

      <h2 id="wolno">§ 3. Co wolno, a czego nie</h2>
      <p>Wolno:</p>
      <ul>
        <li>pytać o wszystko, co zgodne z prawem, także o sprawy, które dzielą;</li>
        <li>nie zgadzać się, krytykować i żartować, dopóki nikogo to nie poniża;</li>
        <li>zapraszać osoby, które znasz, i otwierać głosowania dla wszystkich.</li>
      </ul>
      <p>Nie wolno dodawać treści, które:</p>
      <ul>
        <li>
          są rasistowskie albo nawołują do nienawiści, przemocy lub dyskryminacji ze względu na
          pochodzenie, narodowość, kolor skóry, wyznanie lub jego brak, płeć, orientację, tożsamość
          płciową, wiek czy niepełnosprawność, w tym obelg i wyzwisk na tym tle;
        </li>
        <li>
          propagują nazizm, faszyzm, komunizm lub inny ustrój totalitarny albo pochwalają
          przestępstwa i terroryzm;
        </li>
        <li>grożą komuś, nękają go, znieważają lub zniesławiają;</li>
        <li>zachęcają do samobójstwa lub samookaleczenia;</li>
        <li>
          przedstawiają seksualne wykorzystywanie dzieci albo seksualizują małoletnich, w każdej
          formie i bez wyjątków;
        </li>
        <li>są pornograficzne albo pokazują drastyczną przemoc;</li>
        <li>ujawniają cudze dane, wizerunek lub tajemnice bez zgody tej osoby;</li>
        <li>naruszają prawa autorskie, znaki towarowe lub inne cudze prawa;</li>
        <li>
          są spamem, oszustwem, podszywają się pod kogoś, wyłudzają dane albo prowadzą do złośliwego
          oprogramowania;
        </li>
        <li>służą do hazardu, czyli losowania o pieniądze lub nagrody rzeczowe za opłatą;</li>
        <li>w inny sposób łamią prawo.</li>
      </ul>
      <p>
        Te same zasady dotyczą nazwy i awatara konta oraz wiadomości wysyłanych na Discorda. Nie
        wolno też zapraszać kogoś uporczywie wbrew jego woli ani obchodzić blokad i limitów.
      </p>

      <h2 id="odpowiedzialnosc">§ 4. Kto odpowiada za treści</h2>
      <ol>
        <li>
          Za treść odpowiada osoba, która ją dodała. Odpowiedzialność może być cywilna i karna, a
          VeniceVote nie zapewnia anonimowości wobec organów, które działają na podstawie prawa.
        </li>
        <li>
          My tylko przechowujemy treści na życzenie użytkowników i pokazujemy je tym, dla których są
          przeznaczone. Nie sprawdzamy ich przed publikacją, nie śledzimy rozmów i nie używamy
          automatycznych filtrów. Prawo nie nakłada na nas takiego obowiązku.
        </li>
        <li>
          Zgodnie z art. 6 rozporządzenia (UE) 2022/2065 (akt o usługach cyfrowych) nie odpowiadamy
          za nielegalne treści użytkowników, jeżeli o nich nie wiemy, a gdy się o nich dowiemy,
          niezwłocznie je usuwamy lub blokujemy do nich dostęp.
        </li>
        <li>
          Treści pozostają Twoje. Pozwalasz nam nieodpłatnie je przechowywać i wyświetlać, ale tylko
          po to, żeby VeniceVote działał, i tylko do chwili ich usunięcia.
        </li>
        <li>
          Ten regulamin nie wyłącza odpowiedzialności, której prawo nie pozwala wyłączyć, w tym praw
          konsumentów.
        </li>
      </ol>

      <h2 id="zgloszenie">§ 5. Jak zgłosić treść</h2>
      <ol>
        <li>
          Zgłosić może każdy, także bez konta: linkiem „Zgłoś” przy wiadomości lub ankiecie,
          <a routerLink="/report">formularzem</a> albo e-mailem na
          <a [href]="'mailto:' + contact">{{ contact }}</a>.
        </li>
        <li>
          Zgłoszenie powinno zawierać:
          <ul>
            <li>wyjaśnienie, dlaczego treść jest nielegalna lub łamie regulamin;</li>
            <li>dokładne miejsce, najlepiej link (przycisk „Zgłoś” wpisuje je sam);</li>
            <li>
              imię i nazwisko lub nazwę oraz adres e-mail. Możesz ich nie podawać, ale wtedy nie
              wyślemy Ci potwierdzenia ani decyzji;
            </li>
            <li>oświadczenie, że zgłaszasz w dobrej wierze i zgodnie z prawdą.</li>
          </ul>
        </li>
        <li>
          Gdy czyjeś życie lub zdrowie jest zagrożone, najpierw zadzwoń pod
          <a href="tel:112">112</a>.
        </li>
      </ol>

      <h2 id="rozpatrzenie">§ 6. Co robimy ze zgłoszeniem</h2>
      <ol>
        <li>Jeśli podasz e-mail, od razu wyślemy na niego potwierdzenie z numerem zgłoszenia.</li>
        <li>
          Zgłoszenie rozpatruje człowiek, bez automatów, starannie, obiektywnie i bez zbędnej
          zwłoki. Pierwszeństwo mają zagrożenia życia, krzywda dzieci i oczywista nienawiść.
        </li>
        <li>
          Bierzemy pod uwagę prawa obu stron, w tym wolność słowa. Sama niezgoda z czyjąś opinią nie
          wystarcza, żeby ją usunąć.
        </li>
        <li>O decyzji i sposobach jej podważenia piszemy zgłaszającemu e-mailem.</li>
        <li>
          Gdy treść wskazuje na przestępstwo zagrażające życiu lub bezpieczeństwu, zawiadamiamy
          policję lub prokuraturę i przekazujemy posiadane informacje.
        </li>
        <li>
          Możemy odmówić zajmowania się kolejnymi zgłoszeniami osoby, która wielokrotnie zgłasza
          treści w sposób oczywiście bezpodstawny.
        </li>
      </ol>

      <h2 id="skutki">§ 7. Co grozi za złamanie zasad</h2>
      <ol>
        <li>
          W zależności od wagi i powtarzalności naruszenia możemy usunąć wiadomość, usunąć całą
          ankietę razem z głosami i rozmową, a na zasadach regulaminu sekankodev.pl także odebrać
          dostęp do VeniceVote albo zablokować lub usunąć konto.
        </li>
        <li>
          Autor usuniętej treści widzi po zalogowaniu na pulpicie, co usunęliśmy, dlaczego i jak
          może się odwołać. O blokadzie konta informujemy e-mailem z podaniem przyczyny.
        </li>
        <li>
          Wyniki wysłane na Discorda podlegają zasadom Discorda. Usunąć je może administrator danego
          serwera Discorda.
        </li>
      </ol>

      <h2 id="odwolanie">§ 8. Odwołanie i skargi</h2>
      <ol>
        <li>
          Autor treści i zgłaszający mogą odwołać się od decyzji w ciągu 6 miesięcy, pisząc na
          <a [href]="'mailto:' + contact">{{ contact }}</a> i podając numer zgłoszenia. To
          bezpłatne. Odpowiadamy w ciągu 14 dni, a gdy odwołanie jest zasadne, zmieniamy decyzję.
          Usuniętej treści możemy nie być w stanie przywrócić, ale można ją dodać ponownie.
        </li>
        <li>
          Na naruszenie aktu o usługach cyfrowych możesz złożyć skargę do Prezesa Urzędu Komunikacji
          Elektronicznej, który jest w Polsce koordynatorem do spraw usług cyfrowych (<a
            href="https://www.uke.gov.pl"
            >uke.gov.pl</a
          >).
        </li>
        <li>Zawsze możesz też pójść do sądu.</li>
      </ol>

      <h2 id="kontakt">§ 9. Punkt kontaktowy</h2>
      <p>
        Użytkownicy, organy państw członkowskich, Komisja Europejska i Europejska Rada ds. Usług
        Cyfrowych mogą kontaktować się z nami bezpośrednio pod adresem
        <a [href]="'mailto:' + contact">{{ contact }}</a>, po polsku lub po angielsku. Odpowiada
        człowiek.
      </p>
      <p lang="en">
        Single point of contact under Articles 11 and 12 of Regulation (EU) 2022/2065:
        <a [href]="'mailto:' + contact">{{ contact }}</a>. Languages: Polish, English.
      </p>

      <h2 id="zmiany">§ 10. Zmiany i prawo</h2>
      <ol>
        <li>
          Regulamin możemy zmienić, gdy zmieni się prawo albo działanie VeniceVote. Nową wersję
          przedstawiamy do akceptacji przy logowaniu i obowiązuje Cię ona od chwili, gdy ją
          zaakceptujesz. Kto jej nie akceptuje, może pobrać dane i usunąć konto.
        </li>
        <li>
          Stosuje się prawo polskie. Nie odbiera to konsumentowi ochrony, którą daje mu prawo kraju,
          w którym mieszka.
        </li>
      </ol>
    </article>
  `,
})
export class TermsPage {
  protected readonly contact = CONTACT;
  protected readonly date = LEGAL_DATE;
}
