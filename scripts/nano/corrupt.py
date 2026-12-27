"""Turn a correct sentence into one with mistakes common among Vietnamese learners."""
import re

IRREGULAR = dict(pair.split(":") for pair in """
be:was go:went do:did have:had eat:ate see:saw take:took make:made come:came buy:bought run:ran
drink:drank write:wrote sing:sang swim:swam sleep:slept get:got give:gave meet:met leave:left
feel:felt think:thought tell:told say:said find:found know:knew teach:taught bring:brought
wear:wore sit:sat stand:stood win:won lose:lost spend:spent ride:rode fly:flew drive:drove
speak:spoke begin:began wake:woke fall:fell hear:heard send:sent keep:kept build:built
catch:caught grow:grew break:broke choose:chose forget:forgot draw:drew""".split())
REGULAR = """walk play visit cook watch listen help clean study talk work stay start finish want
like love enjoy call ask answer try travel learn practice wash relax dance laugh live look open
close plan stop arrive rest order celebrate chat bake decide move carry climb paint invite join
plant prepare return share smile wait miss repair check need use""".split()
DOUBLED = {"plan", "stop", "chat"}
PRONOUN = r"(?:I|You|We|They|He|She|It|you|we|they|he|she|it)"
SINGULAR = (r"(?:[Hh]e|[Ss]he|[Ii]t|(?:[Mm]y|[Hh]is|[Hh]er) (?:best )?"
            r"(?:mother|father|mom|dad|brother|sister|friend|wife|husband|teacher|son|daughter))")
ADVERB = r"(?:always|usually|often|sometimes|never|also|really)"
MARKER = r"\b(?:yesterday|last (?:night|week|weekend|month|year|summer|\w+day)|ago|when I was)\b"
# Correct words a misspelling must not turn into. build.py adds the whole corpus.
KNOWN = {"quite", "quiet", "angel", "angle", "diary", "dairy", "desert", "dessert", "there", "their"}


def with_ed(base):
    if base.endswith("e"):
        return base + "d"
    if base.endswith("y") and base[-2] not in "aeiou":
        return base[:-1] + "ied"
    return base + (base[-1] if base in DOUBLED else "") + "ed"


def with_s(base):
    if base == "have":
        return "has"
    if base.endswith("y") and base[-2] not in "aeiou":
        return base[:-1] + "ies"
    return base + ("es" if base.endswith(("s", "sh", "ch", "x", "o")) else "s")


BASES = [base for base in IRREGULAR if base != "be"] + REGULAR
PAST = {**{base: with_ed(base) for base in REGULAR},
        **{base: past for base, past in IRREGULAR.items() if base != "be"}}
BASE_OF_PAST = {past: base for base, past in PAST.items()}
BASE_OF_THIRD = {with_s(base): base for base in BASES}


def replace(text, pattern, change, rng):
    """Change one random match. A change that returns None or the same text does not count."""
    options = []
    for match in re.finditer(pattern, text):
        new = change(match)
        if new is not None and new != match[0]:
            result = re.sub(r"\s+", " ", text[:match.start()] + new + text[match.end():]).strip()
            result = re.sub(r"\s+([.,!?])", r"\1", result)
            options.append(result[:1].upper() + result[1:])
    return rng.choice(options) if options else None


def drop_article(text, rng):
    return replace(text, r"\b(?:a|an) (?!few|lot|little|bit)", lambda m: "", rng)


def extra_article(text, rng):
    return replace(text, r"\b(?:at home|have breakfast|have lunch|have dinner|had breakfast|had lunch|"
                         r"had dinner|play football|played football|by bus|by bike|to work|to bed)\b",
                   lambda m: m[0].replace(" ", " the ", 1), rng)


def past_verbs(text):
    return [m for m in re.finditer(r"\b[a-z]+\b", text) if m[0] in BASE_OF_PAST]


def base_verb(text, rng):
    verbs = past_verbs(text)
    if (len(verbs) != 1 or not re.search(MARKER, text, re.I)
            or re.search(r"\b(?:was|were|did|have|has|been|be)\b|n't", text)):
        return None
    m = verbs[0]
    if BASE_OF_PAST[m[0]] == m[0]:
        return None
    return text[:m.start()] + BASE_OF_PAST[m[0]] + text[m.end():]


def regularized(text, rng):
    irregular = {past: base for base, past in IRREGULAR.items() if base not in ("be", "do", "have")}
    if re.search(r"\b(?:have|has|had|was|were|be|been)\b", text):
        return None  # The verb may be a participle.
    return replace(text, r"\b[a-z]+\b",
                   lambda m: with_ed(irregular[m[0]]) if m[0] in irregular else None, rng)


def did_past(text, rng):
    return replace(text, r"\b([Dd]idn't|[Dd]id not) ([a-z]+)\b",
                   lambda m: f"{m[1]} {PAST[m[2]]}" if m[2] in PAST else None, rng)


def third_person(text, rng):
    return replace(text, rf"\b({SINGULAR}) ((?:{ADVERB} )?)([a-z]+)\b",
                   lambda m: f"{m[1]} {m[2]}{BASE_OF_THIRD[m[3]]}" if m[3] in BASE_OF_THIRD else None, rng)


def drop_be(text, rng):
    return replace(text, rf"\b({PRONOUN})(?: (?:am|is|are|was|were)|'m|'re)(?= (?!not\b)[a-z])",
                   lambda m: m[1], rng)


def drop_plural(text, rng):
    def singular(m):
        word = m[2]
        if word.endswith("ies"):
            word = word[:-3] + "y"
        elif word.endswith(("ches", "shes", "xes", "sses")):
            word = word[:-2]
        elif word.endswith("ss") or not word.endswith("s"):
            return None
        else:
            word = word[:-1]
        return m[1] + word
    return replace(text, r"\b((?:two|three|four|five|six|seven|eight|nine|ten|many|several|these) "
                         r"(?:(?:big|small|new|old|good|young|nice|close) )?)([a-z]+)\b", singular, rng)


def wrong_preposition(text, rng):
    swaps = {r"\bon (?=(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)": "in ",
             r"\bin (?=the (?:morning|evening|afternoon)\b)": "on ", r"\bat (?=night\b)": "in ",
             r"\bat (?=\d|(?:five|six|seven|eight|nine|ten) o'clock)": "in ",
             r"\bgood at\b": "good in", r"\binterested in\b": "interested about",
             r"\bin (?=(?:January|February|March|April|May|June|July|August|September|October"
             r"|November|December|the future)\b)": "on "}
    options = [new for old, change in swaps.items()
               if (new := replace(text, old, lambda m: change, rng))]
    return rng.choice(options) if options else None


def drop_preposition(text, rng):
    return replace(text, r"\b(listen|listens|listened|listening|wait|waits|waited|waiting|go|goes|went|going"
                         r"|talk|talks|talked|talking) (?:to|for) (?=(?:the|a|my|his|her|our|music|school|work"
                         r"|bed|them|him|me|us)\b)", lambda m: m[1] + " ", rng)


def move_adverb(text, rng):
    options = [
        replace(text, r"\b(I|We|They|[Hh]e|[Ss]he) ((?:like|love|enjoy)s?) ([^.,!?]+?) very much\b",
                lambda m: f"{m[1]} very {m[2]} {m[3]}", rng),
        replace(text, r"^(I|We|They|He|She) ([a-z][^.,!?]*?) yesterday(?=[.!])",
                lambda m: f"{m[1]} yesterday {m[2]}", rng),
        replace(text, rf"^(I|We|They) ({ADVERB}) ([a-z]+)\b",
                lambda m: f"{m[1]} {m[3]} {m[2]}" if m[3] in BASES else None, rng),
    ]
    options = [text for text in options if text]
    return rng.choice(options) if options else None


def misspell(text, rng):
    def change(m):
        word = m[0]
        i = rng.randrange(1, len(word) - 1)
        new = rng.choice([word[:i] + word[i + 1:],
                          word[:i] + word[i + 1] + word[i] + word[i + 2:],
                          word[:i] + word[i] + word[i:]])
        return None if new in KNOWN else new
    return replace(text, r"\b[a-z]{5,}\b", change, rng)


RULES = {rule.__name__: rule for rule in (
    drop_article, extra_article, base_verb, regularized, did_past, third_person, drop_be,
    drop_plural, wrong_preposition, drop_preposition, move_adverb, misspell)}
KIND = dict(drop_article="article", extra_article="article", base_verb="tense", regularized="tense",
            did_past="negative", third_person="agreement", drop_be="agreement", drop_plural="wording",
            wrong_preposition="preposition", drop_preposition="preposition", move_adverb="order",
            misspell="spelling")


def corrupt(sentence, rng, count):
    names = list(RULES)
    rng.shuffle(names)
    # Any long word can be misspelled, so give the grammar rules the first chance.
    if rng.random() < 0.85:
        names.remove("misspell")
        names.append("misspell")
    text, kind, done = sentence, None, 0
    for name in names:
        new = RULES[name](text, rng)
        if new and new != text:
            text, kind, done = new, kind or KIND[name], done + 1
        if done == count:
            break
    return (text, kind) if done and text != sentence else None
