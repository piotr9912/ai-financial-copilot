from margin.questions import classify

if __name__ == "__main__":
    for q, key in [
        ("Jaka była marża wyniku?", "margin"),
        ("W którym miesiącu wynik był najlepszy?", "best"),
    ]:
        result = classify(q, True)
        print(q, result)
        if result != key:
            raise SystemExit("Check model classification.")
