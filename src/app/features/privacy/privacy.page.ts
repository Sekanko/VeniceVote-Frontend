import { Component } from '@angular/core';

@Component({
  selector: 'app-privacy-page',
  template: `
    <article class="sheet mx-auto max-w-3xl space-y-4 px-6! py-8! [&_h2]:pt-3">
      <h1>Prywatność w VeniceVote</h1>
      <p>
        Konto prowadzi SekankoAuth. Zasady dotyczące samego konta, administratora danych i Twoich
        praw opisuje
        <a class="underline" href="https://auth.sekankodev.pl/polityka-prywatnosci"
          >polityka prywatności SekankoAuth</a
        >. Tu jest to, co dodatkowo zapisuje VeniceVote.
      </p>
      <h2>Co zapisujemy</h2>
      <ul class="list-disc space-y-1 pl-6">
        <li>identyfikator konta, nazwę i adres awatara z SekankoAuth, bez adresu e-mail;</li>
        <li>ankiety i szablony, które tworzysz, oraz osoby, które do nich przypisujesz;</li>
        <li>Twoje głosy, wiadomości na czacie i wyniki losowań;</li>
        <li>
          serwery Discorda, do których dodasz bota: ich identyfikatory, nazwy i wybrane kanały.
          Danych Twojego konta na Discordzie nie zapisujemy.
        </li>
      </ul>
      <h2>Kto to widzi</h2>
      <p>
        Każdy zalogowany może znaleźć Cię po nazwie, żeby przypisać Cię do ankiety. Głosy i czat
        widzą właściciel ankiety i osoby do niej przypisane, a w ankiecie publicznej także każdy,
        kto do niej dołączy. Cudze głosy widać dopiero po oddaniu własnego. Tytuł publicznej
        ankiety, nazwę właściciela i liczbę głosów widzi każdy zalogowany, dopóki można do niej
        dołączyć. Gdy odrzucisz zaproszenie, dowie się o tym właściciel ankiety, a pozostali zobaczą
        tylko frekwencję.
      </p>
      <p>
        Właściciel może wysłać wynik na kanał Discorda, który sam wybierze: pytanie, opcje z
        udziałami, frekwencję i własny dopisek. VeniceVote nie dołącza do tego nazw głosujących ani
        ich głosów. Wysłana wiadomość podlega zasadom Discorda i zostaje tam także po usunięciu
        konta w VeniceVote.
      </p>
      <h2>Jak długo</h2>
      <p>
        Do usunięcia konta w SekankoAuth. Usuwamy wtedy Twoje ankiety, szablony, wiadomości i
        podłączone serwery Discorda, a w zakończonych ankietach innych osób zostaje anonimowy „Dawny
        gracz”. Kopie zapasowe znikają po 14 dniach.
      </p>
      <h2>Ciasteczka</h2>
      <p>
        Używamy wyłącznie niezbędnych: jedno utrzymuje zalogowanie przez 30 dni, drugie zabezpiecza
        samo logowanie i znika po 10 minutach. Nie ma tu reklam ani analityki. Awatary przeglądarka
        pobiera z serwerów Discorda. Wybór trybu nocnego zostaje w Twojej przeglądarce.
      </p>
    </article>
  `,
})
export class PrivacyPage {}
