"""Turn a correct sentence into one with mistakes common among Vietnamese learners."""
import re

IRREGULAR = dict(pair.split(":") for pair in """
be:was go:went do:did have:had eat:ate see:saw take:took make:made come:came buy:bought run:ran
drink:drank write:wrote sing:sang swim:swam sleep:slept get:got give:gave meet:met leave:left
feel:felt think:thought tell:told say:said find:found know:knew teach:taught bring:brought
wear:wore sit:sat stand:stood win:won lose:lost spend:spent ride:rode fly:flew drive:drove
speak:spoke begin:began wake:woke fall:fell hear:heard send:sent keep:kept build:built
catch:caught grow:grew break:broke choose:chose forget:forgot draw:drew sell:sold pay:paid""".split())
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


BASE = "|".join(sorted(BASES, key=len, reverse=True))
ING = {(base[:-1] if base.endswith("e") and base not in ("be", "see") else
        base + base[-1] if base in DOUBLED | {"swim", "run", "get", "sit", "win", "begin", "forget"} else base)
       + "ing": base for base in BASES}
ING_OF = {base: ing for ing, base in ING.items()}
ING |= dict(reading="read", using="use", having="have", doing="do", making="make", becoming="become")
THIRD = "|".join(sorted(BASE_OF_THIRD, key=len, reverse=True))
PLURALS = dict(pair.split(":") for pair in """
friends:friend books:book phones:phone vegetables:vegetable eggs:egg games:game videos:video shops:shop
animals:animal flowers:flower movies:movie songs:song pictures:picture noodles:noodle parents:parent
students:student teachers:teacher cats:cat dogs:dog trees:tree stories:story photos:photo toys:toy
places:place parks:park streets:street people:person children:child skills:skill words:word
languages:language countries:country classes:class customers:customer clothes:cloth""".split())
NO_A = (r"(?:shoes|boots|socks|trousers|pants|jeans|shorts|glasses|gloves|clothes|rice|bread"
        r"|milk|music|homework|housework|fruit|friends|books|vegetables|noodles)")
COLOR = (r"(?:red|blue|green|white|black|brown|yellow|pink|gray|purple|big|small|new|old|long|short|nice"
         r"|beautiful|busy|quiet|hot|cold|warm|kind|funny|happy|delicious|healthy|useful|international)")


def drop_the(text, rng):
    """Only before nouns that cannot stand alone, so the result is really wrong."""
    return replace(text, r"\b[Tt]he (?=(?:park|beach|city|countryside|gym|kitchen|garden|zoo|internet|library|morning"
                         r"|evening|afternoon|living|market|supermarket|shop|office|river|sea|future|floor|wall|table"
                         r"|farm|hospital|cinema|mountains|same|weather|shelf|bus|train|house|best)\b)", lambda m: "", rng)


def extra_be(text, rng):
    """I am go. Simple verbs with an extra am, is or are."""
    return (replace(text, rf"\b(I|We|They|You)((?: {ADVERB})?) ({BASE})\b",
                    lambda m: f"{m[1]} {'am' if m[1] == 'I' else 'are'}{m[2]} {m[3]}", rng)
            or replace(text, rf"\b({SINGULAR}) ({THIRD})\b",
                       lambda m: f"{m[1]} is {BASE_OF_THIRD[m[2]]}", rng))


def bare_continuous(text, rng):
    return replace(text, r"\b(am|is|are|was|were|I'm|[Ss]he's|[Hh]e's|[Ww]e're|[Tt]hey're) ([a-z]+ing)\b(?! to\b)",
                   lambda m: f"{m[1]} {ING[m[2]]}" if m[2] in ING else None, rng)


def extra_ing(text, rng):
    """Only with an adverb or a repeated time, so the simple present is certain."""
    if re.search(r"\bevery\b|\bon (?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days\b", text):
        return replace(text, rf"\b(I|We|They) ({BASE})\b", lambda m: f"{m[1]} {ING_OF[m[2]]}", rng)
    return replace(text, rf"\b(I|We|They) ({ADVERB}) ({BASE})\b",
                   lambda m: f"{m[1]} {m[2]} {ING_OF[m[3]]}", rng)


def will_form(text, rng):
    return replace(text, rf"\b(will|won't|will not|going to) ({BASE})\b",
                   lambda m: f"{m[1]} " + rng.choice([ING_OF[m[2]], ING_OF[m[2]], PAST[m[2]]]), rng)


def drop_to(text, rng):
    return replace(text, rf"\b(want|wants|wanted|plan|plans|hope|hopes|need|needs|going|like to|love to"
                         rf"|decided|learning|trying) to (?={BASE}|be\b)", lambda m: m[1] + " ", rng)


def extra_to(text, rng):
    return replace(text, rf"\b(can|can't|should|shouldn't|must|will|don't|didn't|doesn't) (?=(?:{BASE}|be)\b)",
                   lambda m: m[1] + " to ", rng) if rng.random() < .5 and re.search(
        rf"\b(?:can|can't|should|shouldn't|must|will|don't|didn't|doesn't) (?:{BASE}|be)\b", text) and not re.search(
        r"\bvisit", text) else replace(
        text, r"\b(visit|visits|visited|visiting|call|called|help|helped|meet|met) (?=(?:my|the|his|her|a|[A-Z]))",
        lambda m: m[1] + " to ", rng) or replace(
        text, rf"\b(can|can't|should|shouldn't|must|will|don't|didn't|doesn't) (?=(?:{BASE}|be)\b)",
        lambda m: m[1] + " to ", rng)


def gerund(text, rng):
    return (replace(text, r"\b([Ee]njoy|enjoys|enjoyed|finish|finished|practice|practiced) ([a-z]+ing)\b",
                    lambda m: f"{m[1]} to {ING[m[2]]}" if m[2] in ING else None, rng)
            or replace(text, r"\b(like|love|likes|loves|liked|loved) ([a-z]+ing)\b",
                       lambda m: f"{m[1]} {ING[m[2]]}" if m[2] in ING else None, rng))


def extra_in(text, rng):
    return replace(text, r"(?<!in )\b(next|last|every) (?=(?:week|month|year|summer|weekend|morning|evening|night"
                         r"|[A-Z][a-z]+day|January|February|March|April|May|June|July|August)\b)",
                   lambda m: rng.choice(["in ", "in ", "on "]) + m[0] if m.start() else None, rng)


def extra_a(text, rng):
    return replace(text, rf"\b(have|has|had|eat|eats|ate|drink|drinks|drank|wear|wears|wore|wearing|buy|bought|like"
                         rf"|drinking|eating|and|with|some) (?=(?:{COLOR} )?{NO_A}\b)",
                   lambda m: "a " if m[1] == "some" else f"{m[1]} a ", rng)


def adjective_after(text, rng):
    return replace(text, rf"\b(an?) ({COLOR}) ([a-z]+)(?=[.,!?]| and\b| with\b| in\b| for\b| because\b| to\b)",
                   lambda m: f"a {m[3]} {m[2]}", rng)


def lose_plural(text, rng):
    """My friend is as correct as my friends, so nouns after such words are left alone."""
    return replace(text, r"(?<!\bmy )(?<!\bhis )(?<!\bher )(?<!\bour )(?<!\bthe )(?<!\btheir )\b[a-z]+\b",
                   lambda m: PLURALS.get(m[0]) if m[0] not in ("people", "children") else None, rng)


def double_plural(text, rng):
    return replace(text, r"\b(children|people|homework|housework|furniture|men|women)\b",
                   lambda m: m[0] + "s", rng)


def wrong_s(text, rng):
    """I plays. They has."""
    return replace(text, rf"\b(I|We|They|You|[Mm]y (?:friends|parents)|[Cc]hildren|[Pp]eople)((?: {ADVERB})?) ({BASE})\b",
                   lambda m: f"{m[1]}{m[2]} {with_s(m[3])}", rng)


def be_number(text, rng):
    return replace(text, r"\b([Tt]here|[Tt]hey|[Ww]e|[Pp]eople|[Cc]hildren|[a-z]{2,}(?<!s)s|and I) (are|were)\b",
                   lambda m: f"{m[1]} {'is' if m[2] == 'are' else 'was'}", rng) or replace(
        text, rf"\b((?:[Mm]y|[Tt]he|[Oo]ur) [a-z]+(?<!s)) (has)\b", lambda m: f"{m[1]} have", rng)


ER_OF = dict(pair.split(":") for pair in """
fresh:fresher quiet:quieter cheap:cheaper big:bigger small:smaller hot:hotter cold:colder warm:warmer cool:cooler
fast:faster slow:slower easy:easier noisy:noisier healthy:healthier happy:happier busy:busier safe:safer tall:taller
old:older young:younger clean:cleaner nice:nicer strong:stronger long:longer short:shorter calm:calmer""".split())


def bare_comparative(text, rng):
    """The air is much fresh than here."""
    bare = {er: base for base, er in ER_OF.items()}
    return replace(text, r"\b([a-z]+er)(?= than\b)", lambda m: bare.get(m[1]) and rng.choice(
        [bare[m[1]], f"more {bare[m[1]]}"] if "much" not in text else [bare[m[1]]]), rng)


def vehicle(text, rng):
    """I go by the bus. I go by my motorbike."""
    return replace(text, r"\bby (bus|car|bike|train|motorbike|taxi|plane|boat)\b",
                   lambda m: rng.choice(["by the ", "by the ", "by a ", "by my ", "with "]) + m[1], rng) or replace(
        text, r"\bon my (bike|motorbike)\b", lambda m: rng.choice(["by", "by", "with"]) + f" my {m[1]}", rng)


HOBBIES = dict(shopping="shop", swimming="swim", fishing="fish", camping="camp", hiking="hike", running="run",
               jogging="jog", dancing="dance", cycling="cycle", climbing="climb")


def go_ing(text, rng):
    return replace(text, rf"\b(go|goes|went|going) ({'|'.join(HOBBIES)})\b", lambda m: f"{m[1]} " + rng.choice(
        [f"to {m[2]}", f"to {m[2]}", f"to {m[2]}", f"for {m[2]}", HOBBIES[m[2]]]), rng)


def prefer_than(text, rng):
    """Not before a verb, where to is part of the infinitive."""
    return replace(text, rf"\b(prefers? [^,.]+?) to (?!(?:{BASE}|be)\b)", lambda m: f"{m[1]} than ", rng)


def wrong_used_to(text, rng):
    return replace(text, rf"\b(I|[Ww]e|[Tt]hey|[Hh]e|[Ss]he) used to ({BASE})\b", lambda m: f"{m[1]} " + rng.choice(
        [f"{'were' if m[1].lower() in ('we', 'they') else 'was'} used to {m[2]}"] * 3 + [f"use to {m[2]}", f"used {m[2]}"]), rng)


def bare_and_ing(text, rng):
    """I am sitting here and read a book."""
    if not re.search(r"\b(?:am|is|are|was|were|I'm|[Ss]he's|[Hh]e's|[Ww]e're|[Tt]hey're) [a-z]+ing\b", text):
        return None
    return replace(text, r"\band ([a-z]+ing)\b", lambda m: f"and {ING[m[1]]}" if m[1] in ING else None, rng)


def hard_for(text, rng):
    """I am difficult to wake up early."""
    # They are difficult to read is correct about books, so "them" is left alone.
    people = dict(me="I am", us="We are", children="Children are")
    return replace(text, r"\bIt is (difficult|hard|easy) for (me|us|children) to\b",
                   lambda m: f"{people[m[2]]} {m[1]} to", rng)


def double_comparison(text, rng):
    return replace(text, r"(?<!more )\b([a-z]{3,}er)\b", lambda m: f"more {m[1]}"
                   if m[1] in ER_OF.values() or text[m.end():].startswith(" than")
                   and m[1] not in ("rather", "other", "over", "better") else None, rng) or replace(
        text, r"\bbetter\b", lambda m: "more better", rng)


def double_subject(text, rng):
    def change(m):
        words = m[1].split()
        she = words[-1] in ("mother", "mom", "sister", "wife", "daughter", "grandmother", "aunt")
        he = words[-1] in ("father", "dad", "brother", "husband", "son", "grandfather", "uncle")
        return f"{m[1]} {'she' if she else 'he'} {m[2]}" if she or he else None
    return replace(text, rf"^(My [a-z]+) ({THIRD}|is|was|will|can)\b", change, rng)


def because_form(text, rng):
    return replace(text, r"\bbecause (it|they|I|he|she|we) ",
                   lambda m: "because " if m[1] in ("it", "they") and rng.random() < .6
                   else f"because of {m[1]} ", rng)


def have_place(text, rng):
    return replace(text, r"^There (?:is|are) ([^.,]+?) (in|on) ((?:my|the) (?:[a-z]+))\.$",
                   lambda m: f"{m[2].capitalize()} {m[3]} have {m[1]}.", rng) or replace(
        text, r"^There (?:is|are|was|were)\b", lambda m: "Have", rng)


# Correct pattern -> what learners type, most of it carried over from Vietnamese.
WORDS = [line.rsplit("|", 2) for line in r"""
beautiful|beauty|wording
(?<=(?:am|is|re) )happy|happiness|wording
healthy|health|wording
dangerous|danger|wording
important|importance|wording
(?<=very )successful|success|wording
peaceful|peace|wording
different|difference|wording
difficult|difficulty|wording
convenient|convenience|wording
famous for|famous about|preposition
polluted|pollution|wording
bored|boring|wording
tired|tiring|wording
interesting|interested|wording
exciting|excited|wording
relaxing|relaxed|wording
interested in|interested about|preposition
good at|good in|preposition
good for|good with|preposition
bad for|bad with|preposition
afraid of|afraid with|preposition
proud of|proud about|preposition
depends on|depends of|preposition
married to|married with|preposition
different from|different with|preposition
similar to|similar with|preposition
famous for|famous with|preposition
full of|full with|preposition
arrive at|arrive to|preposition
arrived at|arrived to|preposition
at home|in home|preposition
on foot|by foot|preposition
by (?=(?:car|bus|bike|train|motorbike|plane)\b)|with |preposition
on (?=the (?:weekend|internet|phone|bus|farm)\b)|in |preposition
in (?=the (?:countryside|city|world|sky)\b)|at |preposition
with (?=my (?:friends|family|mother|brother|sister|husband|wife)\b)|together |preposition
looking for|finding|wording
look after|look|preposition
looks after|looks|preposition
look at|look|preposition
looking at|looking|preposition
wait for|wait|preposition
waiting for|waiting|preposition
think about|think|preposition
advice|advices|wording
information|informations|wording
knowledge|knowledges|wording
money|moneys|wording
equipment|equipments|wording
traffic|traffics|wording
(?:(?<=my )|(?<=her )|(?<=his )|(?<=the ))hair|hairs|wording
much (?=(?:time|money|noise|traffic|sugar|water)\b)|many |wording
many (?=[a-z]+s\b)|much |wording
a lot of|a lot|wording
a few|few of|wording
well(?=[.!]| and| so| because)|good|wording
carefully|careful|wording
quickly|quick|wording
quietly|quiet|wording
slowly|slow|wording
easily|easy|wording
regularly|regular|wording
hard(?=[.!]| to| because| so)|hardly|wording
tall|high|wording
tell|say|wording
tells|says|wording
told (?=(?:me|him|her|us|them)\b)|said |wording
speak English|say English|wording
had to|must|tense
from (?=(?:\w+|\d+ ?[ap]m) to )|since |preposition
watch|look|wording
watched|looked|wording
watching|looking|wording
took a photo|made a photo|wording
take photos|make photos|wording
took photos|did photos|wording
make friends|do friends|wording
made friends|did friends|wording
do my homework|make my homework|wording
did my homework|made my homework|wording
had a party|made a party|wording
have a party|do a party|wording
have breakfast|eat the breakfast|wording
people(?= are| who| in| can| have)|person|wording
other(?= people| children| countries| students| places)|another|wording
every day|everyday|wording
too (?=(?:hot|cold|noisy|expensive|busy|small|crowded)\b)|too much |wording
so (?=(?:hot|cold|noisy|happy|tired|busy|beautiful)\b)|so much |wording
it is (?=(?:hot|cold|warm|cool|noisy|quiet)\b)|is |wording
there are(?= many| two| three| some| a lot)|has|wording
there is(?= a)|have|wording
would like to|would like|wording
let me|let me to|wording
helps me(?! with\b)|helps me to can|wording
makes me|makes me to|wording
years old|year old|wording
the same as|the same with|preposition
one of my friends|one of my friend|wording
his|him|wording
her (?=(?:mother|father|job|house|friends|family|name|hair|dog|children)\b)|she |wording
him|he|wording
them|they|wording
us|we|wording
(?:(?<=with )|(?<=for )|(?<=to )|(?<=help )|(?<=visit ))me|I|wording
free time|time free|order
high school|school high|order
an (?=[aeio])|a |article
(?:(?<=go )|(?<=goes )|(?<=went )|(?<=come )|(?<=came )|(?<=came back )|(?<=come back ))home|to home|preposition
(?:(?<=go )|(?<=went )|(?<=come ))there|to there|preposition
(?:(?<=go )|(?<=went )|(?<=travel ))abroad|to abroad|preposition
(?:(?<=go )|(?<=went )|(?<=goes ))(?=(?:shopping|swimming|fishing|camping|hiking|running|jogging)\b)|to |preposition
late(?=[.!]| and| because| so)|lately|wording
cheaper|more cheap|wording
easier|more easy|wording
bigger|more big|wording
happier|more happy|wording
faster|more fast|wording
healthier|more healthy|wording
myself|my self|wording
most of my friends|almost my friends|wording
almost all|almost|wording
sometimes|sometime|wording
each other|each others|wording
used to (?=[a-z])|use to |tense
in front of|in front|preposition
next to|next|preposition
near (?=(?:my|the)\b)|near from |preposition
because of (?=(?:my|the)\b)|because |wording
makes me happy|makes me happily|wording
made me happy|made me happily|wording
felt happy|felt happily|wording
feel happy|feel happily|wording
spent time (?=[a-z]+ing\b)|spent time for |wording
on time|in the time|preposition
in English|by English|preposition
a little|little|wording
both of us|both us|wording
favorite food|food favorite|order
favorite color|color favorite|order
living room|room living|order
video games|games video|order
part-time job|job part time|order
fried chicken|chicken fried|order
high school student|student high school|order
nowadays|nowaday|spelling
apply for|apply|preposition
applied for|applied|preposition
attend (?=(?:a|an|the|my)\b)|attend to |preposition
almost all (?=[a-z]+s\b)|almost |wording
once a week|one time a week|wording
On my last|My last|preposition
so excited|so exciting|wording
so tired|so tiring|wording
so bored|so boring|wording
more slowly|more slow|wording
responsible for|responsible with|preposition
""".strip().splitlines()]


def wrong_word(text, rng):
    """Most words fit few sentences, so one matching entry is chosen first and then applied."""
    options = [new for right, wrong, _ in WORDS
               if (new := replace(text, rf"\b{right}" + ("" if right.endswith(")") else r"\b"), lambda m: wrong, rng))]
    return rng.choice(options) if options else None


def wrong_negative(text, rng):
    options = [
        replace(text, rf"\b(I|We|They|You|we|they|you) don't ({BASE})\b",
                lambda m: f"{m[1]} {rng.choice(['no', 'not', 'am not' if m[1] == 'I' else 'are not'])} {m[2]}", rng),
        replace(text, r"\bdoesn't\b", lambda m: "don't", rng),
        replace(text, rf"\bdoesn't ({BASE})\b", lambda m: f"doesn't {with_s(m[1])}", rng),
        replace(text, rf"\bdidn't ({BASE})\b", lambda m: f"not {m[1]}", rng),
        replace(text, r"\b(am|is|are|was|were) not\b", lambda m: "not", rng),
        replace(text, r"\bnever\b", lambda m: "don't never", rng)]
    options = [new for new in options if new]
    return rng.choice(options[:1] + options) if options else None


def wrong_possessive(text, rng):
    options = [replace(text, r"\b([a-z]+)'s (?=[a-z])", lambda m: f"{m[1]} "
                       if m[1] not in ("it", "that", "there", "he", "she", "let", "what", "who") else None, rng),
               replace(text, r"\b(their|our) (?=[a-z])", lambda m: {"their": "they ", "our": "we "}[m[1]], rng)]
    options = [new for new in options if new] or [
               replace(text, r"\bmy (?=(?:mother|father|friends|family|house|room|dog|cat|job|homework)\b)",
                       lambda m: "me " if m.start() else None, rng)]
    options = [new for new in options if new]
    return rng.choice(options) if options else None


def double_linking(text, rng):
    return (replace(text, r"^(Because [^,.]+,) ", lambda m: f"{m[1]} so ", rng)
            or replace(text, r"^((?:Although|Even though) [^,.]+,) ", lambda m: f"{m[1]} but ", rng))


def wrong_superlative(text, rng):
    return replace(text, r"\bthe ([a-z]{3,})est\b", lambda m: "the most " + (
        m[1][:-1] + "y" if m[1].endswith("i") else m[1][:-1] if m[1][-1] == m[1][-2] and m[1][-1] in "gtn" else
        m[1] + "e" if m[1] in ("nic", "saf", "larg") else m[1]) if m[1] not in ("for", "inter", "harv", "lat") else None, rng) or replace(
        text, r"\bthe most (?=[a-z]+\b)", lambda m: rng.choice(["most ", "the more "]), rng)


def give_to(text, rng):
    return replace(text, r"\b(gave|give|gives|bought|told|tell|tells|showed|sent|call|called|asked) (me|him|her|us|them)\b",
                   lambda m: f"{m[1]} to {m[2]}", rng)


def since_for(text, rng):
    return replace(text, r"\bfor (?=(?:two|three|four|five|six|ten|many|\d+|a few) (?:years|months|weeks|days|hours)\b)",
                   lambda m: "since ", rng) or replace(
        text, r"\bsince (?=\d{4}|last)", lambda m: "from ", rng)


# Words that come before the main verb of a clause, so "baked fish" is not taken for one.
BEFORE_VERB = re.compile(rf"(?:{PRONOUN}|and|then|but|just|only|family|friends?|mother|father|mom|dad|brother"
                         rf"|sister|wife|husband|children|{ADVERB})$")
PERFECT = r"\b(?:have|has|had|been|be)\b|'ve\b"


def main_verbs(text, forms):
    return [m for m in re.finditer(r"\b[a-z]+\b", text)
            if m[0] in forms and BEFORE_VERB.search(text[:m.start()].rstrip())]


def mixed_past(text, rng):
    """One verb of several stays in the present. Another past verb still shows the time."""
    if re.search(PERFECT, text):
        return None
    verbs = [m for m in main_verbs(text, BASE_OF_PAST) if BASE_OF_PAST[m[0]] != m[0]]
    states = [m for m in re.finditer(r"\b(?:I|he|she|we|they|He|She|We|They) (was|were)\b(?! [a-z]+ing)", text)]
    if not verbs or len(verbs) + len(re.findall(r"\b(?:was|were|didn't)\b", text)) < 2:
        return None
    if states and rng.random() < .3:
        m = rng.choice(states)
        subject = m[0].split()[0]
        return f"{text[:m.start()]}{subject} {'am' if subject == 'I' else 'is' if m[1] == 'was' else 'are'}{text[m.end():]}"
    m = rng.choice(verbs)
    return text[:m.start()] + BASE_OF_PAST[m[0]] + text[m.end():]


def mixed_present(text, rng):
    """I cook dinner and then I watched TV."""
    if past_verbs(text) or re.search(PERFECT + r"|\b(?:was|were|did|didn't)\b", text):
        return None
    forms = {**{base: base for base in BASES}, **BASE_OF_THIRD}
    verbs = [m for m in main_verbs(text, forms) if PAST[forms[m[0]]] != m[0]]
    if len(verbs) < 2:
        return None
    m = rng.choice(verbs[1:])
    return text[:m.start()] + PAST[forms[m[0]]] + text[m.end():]


UNIT = r"(?:minutes|hours|days|weeks|months|years)"
TIMES = [
    (r"\ball (day|night|morning|afternoon|evening|week)\b", [r"all \1s", r"all \1s", r"all the \1s", r"whole \1"]),
    (r"\bthe whole (day|night|morning|afternoon|evening|week)\b", [r"whole \1", r"all whole \1", r"the whole \1s"]),
    (r"\bevery (day|night|morning|afternoon|evening|week|month|year|weekend)\b", [r"every \1s", r"every the \1"]),
    (r"\blast night\b", ["yesterday night", "last nights", "in last night"]),
    (r"\b(last|next) (week|month|year|weekend|summer)\b", [r"\1 \2s", r"the \2 \1"]),
    (rf"\b(a few|two|three|four|five|\d+) ({UNIT}) ago\b", [r"before \1 \2", r"ago \1 \2"]),
    (r"\bin the (morning|afternoon|evening)\b", [r"in \1", r"at \1", r"at the \1", r"on \1"]),
    (r"\bat night\b", ["in night", "at the nights"]),
    (r"\b(?:on|at) (?:the )?weekends?\b", ["in weekend", "on weekend", "in the weekend"]),
    (r"\btonight\b", ["this night"]),
    (r"\b(tomorrow|yesterday) (morning|afternoon|evening)\b", [r"in \1 \2", r"\2 \1"]),
    (r"\bonce a (day|week|month)\b", [r"one time one \1", r"once \1"]),
    (r"\b(twice|(?:two|three|four|five) times) a (day|week|month)\b", [r"\1 \2", r"\1 in \2", r"\1 one \2"]),
    (r"\b[Ww]hen I was (a child|young|small|little)\b", [r"When I am \1", r"When I \1"]),
    (r"\bfor a long time\b", ["long time", "in long time", "for long times"]),
    (r"\bhalf an hour\b", ["half hour", "a half hours", "half of hour"]),
    (r"\ban hour\b", ["a hour", "one hours"]),
    (rf"\bfor (two|three|four|five|\d+) ({UNIT})\b", [r"during \1 \2", r"in \1 \2"]),
    (r"\buntil (?=\d|midnight|noon|ten|eleven)", ["to ", "until to "]),
    (r"\bfrom (\w+) to (\w+)\b(?= o'clock|[.,])", [r"from \1 at \2"]),
]


def time_phrase(text, rng):
    options = []
    for pattern, wrong in TIMES:
        if m := re.search(pattern, text):
            # The first form is the most common one, so it is also the one a small sample shows.
            # I will leave in two hours is correct, so that form is only a mistake about other times.
            if wrong[-1].startswith("in ") and re.search(r"will|'ll|going to", text) and "during" in wrong[0]:
                wrong = wrong[:1]
            new = m.expand(rng.choice(wrong))
            new = new[:1].lower() + new[1:] if m.start() else new[:1].upper() + new[1:]
            options.append(text[:m.start()] + new + text[m.end():])
    return rng.choice(options) if options else None


def purpose(text, rng):
    return replace(text, rf"(?<=[a-z]{{3}} )(?<!want )(?<!wants )(?<!wanted )(?<!going )(?<!used )(?<!like )(?<!love )"
                         rf"(?<!hope )(?<!need )(?<!plan )(?<!have )(?<!likes )(?<!loves )(?<!needs )(?<!needed )"
                         rf"(?<!liked )(?<!loved )(?<!decided )(?<!trying )(?<!able )(?<!learning )(?<!planned )"
                         rf"(?<!planning )(?<!hoping )(?<!had )(?<!has )(?<!how )(?<!try )(?<!tries )(?<!tried )to (?!work\b)({BASE})\b", lambda m: f"for {m[1]}", rng)


def if_will(text, rng):
    if not re.search(r"\bwill\b|'ll\b", text):
        return None
    return replace(text, rf"\b([Ii]f|[Ww]hen) (I|we|they|you|it|he|she) (am|is|are|{THIRD}|{BASE})\b",
                   lambda m: f"{m[1]} {m[2]} will " + ("be" if m[3] in ("am", "is", "are")
                                                       else BASE_OF_THIRD.get(m[3], m[3])), rng)


def was_verb(text, rng):
    """I was go home."""
    if re.search(PERFECT, text):
        return None
    return replace(text, r"\b(I|He|She|We|They|he|she|we|they) ([a-z]+)\b",
                   lambda m: f"{m[1]} {'were' if m[1].lower() in ('we', 'they') else 'was'} {BASE_OF_PAST[m[2]]}"
                   if m[2] in BASE_OF_PAST and m[2] not in ("had", "used") else None, rng)


def perfect_form(text, rng):
    return replace(text, r"\b(have|has|I've|we've|they've) ((?:never |already |just )?)([a-z]+)\b",
                   lambda m: f"{m[1]} {m[2]}{BASE_OF_PAST[m[3]]}" if m[3] in BASE_OF_PAST
                   and BASE_OF_PAST[m[3]] != m[3] and m[3] != "had" else None, rng)


def no_perfect(text, rng):
    """I live here for ten years. Only a length of time shows that have is needed."""
    if not re.search(r"\b(?:for|since)\b", text):
        return None
    def simple(m):
        subject, verb = m[1], BASE_OF_PAST.get(m[3], "know" if m[3] == "known" else "see" if m[3] == "seen" else None)
        if not verb or verb == "have":
            return None
        return f"{subject} {with_s(verb) if m[2] == ' has' else verb}"
    def going(m):
        return f"{m[1]} {'is' if m[2] == ' has' else 'am' if m[1] == 'I' else 'are'} {m[3]}"
    subject = r"\b(I|[Ww]e|[Tt]hey|[Hh]e|[Ss]he|(?:[Mm]y|[Oo]ur) [a-z]+)( have| has|'ve)"
    return replace(text, subject + r" been ([a-z]+ing)\b", going, rng) or replace(
        text, subject + r" ([a-z]+)\b", simple, rng)


def too_that(text, rng):
    return replace(text, r"\bso (?=[a-z]+ that\b)", lambda m: "too ", rng)


def parallel(text, rng):
    """I get up and washing my face."""
    if past_verbs(text) or not re.match(rf"(?:I|We|They)(?: {ADVERB})? (?:{BASE})\b", text):
        return None
    return replace(text, rf"\band ({BASE}) (?=[a-z])", lambda m: f"and {ING_OF[m[1]]} ", rng)


def drop_subject(text, rng):
    return replace(text, r"\b(because|so|but|and) (?:it|they) (is|was|are|were|makes|made|helps)\b",
                   lambda m: f"{m[1]} {m[2]}", rng)


RULES = {rule.__name__: rule for rule in (
    drop_article, extra_article, base_verb, regularized, did_past, third_person, drop_be,
    drop_plural, wrong_preposition, drop_preposition, move_adverb, misspell,
    drop_the, extra_be, bare_continuous, extra_ing, will_form, drop_to, extra_to, gerund, extra_in,
    extra_a, adjective_after, lose_plural, double_plural, wrong_s, be_number, double_comparison,
    double_subject, because_form, have_place, give_to, since_for,
    mixed_past, mixed_present, time_phrase, purpose, if_will, was_verb, perfect_form, parallel, drop_subject,
    no_perfect, too_that, bare_comparative, vehicle, go_ing, prefer_than, wrong_used_to, bare_and_ing, hard_for,
    wrong_word, wrong_negative, wrong_possessive, double_linking, wrong_superlative)}
KIND = dict(drop_article="article", extra_article="article", base_verb="tense", regularized="tense",
            did_past="negative", third_person="agreement", drop_be="agreement", drop_plural="wording",
            wrong_preposition="preposition", drop_preposition="preposition", move_adverb="order",
            misspell="spelling", drop_the="article", extra_be="wording", bare_continuous="tense", extra_ing="tense", will_form="tense", drop_to="wording", extra_to="wording", gerund="wording", extra_in="preposition", extra_a="article", adjective_after="order", lose_plural="wording", double_plural="wording", wrong_s="agreement", be_number="agreement", double_comparison="wording", double_subject="wording", because_form="wording", have_place="wording", give_to="preposition", since_for="preposition", wrong_word="wording",
            wrong_negative="negative", wrong_possessive="wording", double_linking="wording",
            wrong_superlative="wording", mixed_past="tense", mixed_present="tense", time_phrase="wording",
            purpose="wording", if_will="tense", was_verb="tense", perfect_form="tense", parallel="tense",
            drop_subject="wording", no_perfect="tense", too_that="wording",
            bare_comparative="wording", vehicle="preposition", go_ing="preposition", prefer_than="preposition",
            wrong_used_to="tense", bare_and_ing="tense", hard_for="wording")


def corrupt(sentence, rng, count, first=None):
    """Apply up to count rules. first names the rule that must work, or nothing is returned."""
    names = [name for name in RULES if name not in ("misspell", first)]
    rng.shuffle(names)
    # Any long word can be misspelled, so spelling comes last.
    names = ([first] if first else []) + names + (["misspell"] if first != "misspell" else [])
    text, kind, done = sentence, None, 0
    for name in names:
        new = RULES[name](text, rng)
        if new and new != text:
            text, kind, done = new, kind or KIND[name], done + 1
        elif name == first:
            return None
        if done == count:
            break
    return (text, kind) if done and text != sentence else None
