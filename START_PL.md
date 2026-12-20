# Margin · Instrukcja dla Windows 11

1. Rozpakuj ZIP przez „Wyodrębnij wszystkie”. Wejdź do folderu ai-financial-copilot.
2. Uruchom start_windows.bat. Potrzebujesz Pythona 3.12–3.14 z poleceniem py. Przy pierwszym uruchomieniu program pobierze biblioteki.
3. Zostaw terminal otwarty. Jeżeli przeglądarka nie otworzy się automatycznie, skopiuj adres http://127.0.0.1 z numerem portu z terminala.
4. Od razu zobaczysz fikcyjne dane. Kliknij „Pobierz przykład”, aby zapisać wzór Excela. Plik powstaje w aplikacji.
5. Zapytaj „Kto przekroczył budżet?”. Największe przekroczenie kosztów ma dział Operacje. Wybierz ten dział w filtrze. Wynik powinien być niższy od planu o 74 000 zł.
6. Rozwiń „Źródła i obliczenia”. Porównaj liczby z wierszami w Excelu. Kliknij „Pobierz raport”. Otwórz pobrany HTML w przeglądarce. Możesz użyć Ctrl+P i wybrać zapis do PDF.
7. Zakończ program przez Ctrl+C w terminalu.

## Własny plik

Pracuj na kopii przykładu. Zachowaj arkusz Dane i pięć nagłówków. Wpisuj kwoty jako liczby bez formuł. Koszty wpisuj dodatnio. Miesiąc zachowaj jako tekst RRRR-MM. Każda para dział–miesiąc powinna mieć dwa wiersze, Przychody i Koszty. Nie wczytuj danych klientów ani pracodawcy. Jeśli import się nie uda, w panelu pozostanie poprzedni raport.

## Pytania i AI

Wybierz zakres w filtrach, a następnie zadaj jedno pytanie. Dostępne tematy to wynik, marża, koszty, przychody, najlepszy miesiąc i najniższe odchylenie działu. Sprawdzaj opis rozpoznanej intencji.

Tryb Reguły nie potrzebuje modelu. Jeśli masz już Ollamę z projektu 20, w PowerShell wpisz ollama list. Gdy widzisz qwen2.5:3b, wystarczy uruchomić Ollamę i wybrać „Ollama · Qwen” w Margin. W przeciwnym razie zainstaluj Ollamę z https://ollama.com/download/windows i wykonaj poniższe polecenie.

```powershell
ollama pull qwen2.5:3b
```

Po pierwszym uruchomieniu Margin możesz sprawdzić aplikację w terminalu VS Code otwartym w folderze projektu. Drugie polecenie wymaga działającej Ollamy i modelu.

```powershell
.\.venv\Scripts\python.exe -m unittest -v
.\.venv\Scripts\python.exe -m tests.live
```

## Ćwiczenie

W kopii przykładu zmień E3 z 73000 na 83000 i wczytaj plik przez „Wczytaj Excel”. Sprawdź, czy wynik wszystkich działów spadł z 733 000 do 723 000 zł. Otwórz margin/finance.py i znajdź funkcję totals. Które działanie odpowiada za tę zmianę?
