"""Word families for the dictionary, such as negotiate, negotiation, negotiator.

    python3 scripts/build_families.py eng.derivational.v1.tsv

rebuilds assets/tutor/word-families.txt from https://github.com/kbatsuren/MorphyNet
(CC BY-SA 3.0), which lists pairs taken from English Wiktionary. It lacks many Latin
pairs such as "negotiate, negotiation", so spelling rules add those. Only words that
are in the dictionary and common enough to have a rank are kept.
"""
from collections import Counter, defaultdict
import lzma
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "assets/tutor/word-families.txt"
RANK = 25000
LIMIT = 10  # words in one family
PARTS = dict(N="n", V="v", J="a", R="r")
SUFFIXES = set("ion ation ition ication tion sion ment ness ity ty ability ibility ance ence ancy ency cy al ial "
               "er or ar ee ist ism ian ician ship hood dom ful less ous ious eous able ible ive ative ic ical "
               "ish y ly ally ize ise ify fy en ant ent ary ory age ure th ator eer ess some ward wards".split())
NEGATIVES = set("un in im il ir dis".split())
RULES = [
    ("v", "n", r"e$", "ion"), ("v", "n", r"$", "ion"), ("v", "n", r"e$", "ation"), ("v", "n", r"$", "ation"),
    ("v", "n", r"y$", "ication"), ("v", "n", r"(?:de|d|se)$", "sion"), ("v", "n", r"mit$", "mission"),
    ("v", "n", r"ain$", "anation"), ("v", "n", r"uce$", "uction"), ("v", "n", r"ibe$", "iption"),
    ("v", "n", r"eive$", "eption"), ("v", "n", r"ose$", "osition"), ("v", "n", r"olve$", "olution"),
    ("v", "n", r"$", "ment"), ("v", "n", r"e$", "ance"), ("v", "n", r"$", "ance"), ("v", "n", r"$", "ence"),
    ("v", "a", r"$", "ive"), ("v", "a", r"e$", "ive"), ("v", "a", r"de$", "sive"),
    ("v", "n", r"e$", "or"), ("v", "n", r"$", "or"),
    ("a", "n", r"$", "ness"), ("a", "n", r"y$", "iness"), ("a", "n", r"$", "ity"), ("a", "n", r"e$", "ity"),
    ("a", "n", r"ble$", "bility"), ("a", "n", r"t$", "ce"), ("a", "n", r"t$", "cy"),
    ("a", "r", r"$", "ly"), ("a", "r", r"y$", "ily"), ("a", "r", r"le$", "ly"), ("a", "r", r"ic$", "ically"),
    ("n", "a", r"$", "ful"), ("n", "a", r"$", "less"), ("n", "a", r"y$", "iful"),
]
# Words found by reading the list: a chance likeness, a meaning that has drifted too far
# to help a learner, or a name. They get no link to the word they seem to come from.
DROPPED = set("""
accordion balance bashful billion champion compassion complication cooperation diversity farce face figment
finance fleece legion lice lotion manor mace mayor million minor mince mission mutation nestor notion passion
passive pastor pace penance portion position potion prince probation procession question ration recession rigor
savor sentence signor stallion station suitor tailor temperance tension version donation donor instance
expedition contention humor currency
disease incorporate holy whole discharge vixen discard inside junction filth math income impound insight intake
unhand inland telly butler giddy unrest inmate distressing discover disclose impress insure disappoint
indifferent invaluable indoor imprint input infamous unwind
handy horny factory wary porky aunty irony cuddly jerky matey corny idly shelly missy army county seminary goody
bully lousy lacy corky ducky tony dolly treasury kitty sweety sorry shifty hearty
butter fender tender toaster hooker bender twister layer hooper lesser bowler bumper tucker mister sucker prayer
fuller cooker jumper sweater header ticker barker cooper stringer jester flicker parker miller buzzer buster
coaster fixer binder feller harper sander decker charter palmer heather batting former tower drawer rooster
master tanker turner stinger rocker pecker porter springer locker hanger tier pager poker mater boner piper
goner homer liner saucer badger undertaker cruiser slater wager ruler seer stoker roper fiver glover later
stroller trailer contender smoother
constitution vacation communion precision comical serial minimal urinal oriental residual renal prodigal
gravity department castor error armor tractor equator handful awful mouthful plantation music tonic organic
respective objective directive maiden chicken olden heathen warden batty chatty titty dotty ratty casualty
admiralty worship passage bandage secondary missionary protestant dormant deviant important vigilant letter
bitter batter hatter nutter trotter gutter chatter potter shutter quitter zipper copper supper chopper flipper
hopper skipper slipper stripper dipper topper trapper ripper organism business banner tanner nappy pappy hippy
puppy happy summer rimmer slammer bummer hummer stealth ruth sloth creature handsome threesome bunny ginny tinny
sonny dummy mommy rummy gummy chummy mummy shimmy linen piggy doggy buggy baggy wayward mistress daddy reddy
buddy tubby gabby grubby bugger month merchandise committee birth berth happen brazen blunder brethren festive
flutter honey sissy hardly lately early only family witness harness mangle treaty party
import gullible any absolute ideal fasten converse conversion orient rubber namely footage shorty particle
succession installment differential
""".split())
CRUDE = re.compile(r"wank|masturb|porn|rapi|horny|erection|fart|hooker|prostitut|sexy|sexist|piss|strip")
# Common families that neither source has.
EXTRA = """succeed:v success:n
strong:a strengthen:v
long:a length:n
wide:a width:n
high:a height:n
deep:a depth:n
choose:v choice:n
speak:v speech:n
lose:v loss:n
die:v death:n
live:v life:n
think:v thought:n
sell:v sale:n
believe:v belief:n
prove:v proof:n
advise:v advice:n
destroy:v destruction:n
appear:v appearance:n
explain:v explanation:n
pronounce:v pronunciation:n
describe:v description:n
hot:a heat:n
angry:a anger:n
hungry:a hunger:n
young:a youth:n
poor:a poverty:n
true:a truth:n
able:a ability:n
attend:v attendee:n
respond:v response:n
receive:v receipt:n
receive:v recipient:n
reimburse:v reimbursement:n
equip:v equipment:n
cooperation:n cooperate:v
belong:v belongings:n
include:v inclusion:n
include:v inclusive:a
complain:v complaint:n
apply:v applicant:n
experience:n experienced:a
experience:n inexperienced:a
revise:v revision:n
obtain:v obtainable:a
due:a overdue:a
item:n itemize:v
expand:v expansion:n
extend:v extension:n
extend:v extensive:a
purchase:v purchaser:n
permit:v permission:n
succeed:v successful:a
analyze:v analysis:n
compete:v competition:n
compete:v competitive:a"""


def read_words():
    words, current = {}, None
    text = lzma.decompress((ROOT / "assets/tutor/wiktionary-en-vi.txt.xz").read_bytes()).decode()
    for line in text.splitlines():
        if line[0] == " ":
            if current is not None and line[1] in "nvar" and line[1] not in current["parts"]:
                current["parts"].append(line[1])
            continue
        head, *rest = line.split("|")
        current = None
        if re.fullmatch("[a-z]{3,}", head) and "=" not in head:
            rank = int(rest[2]) if len(rest) > 2 and rest[2] else 10 ** 6
            current = words[head] = {"rank": rank, "parts": []}
    # The pairs in EXTRA are chosen by hand, so they may be rarer.
    extra = {part.split(":")[0]: part.split(":")[1] for part in EXTRA.split()}
    for word, part in extra.items():
        if word in words and part not in words[word]["parts"]:
            words[word]["parts"].append(part)
    return {w: x for w, x in words.items() if w in extra or x["rank"] <= RANK and x["parts"]}


def pairs(source, words):
    found = {}
    for line in Path(source).read_text(encoding="utf-8").splitlines():
        base, word, a, b, affix, kind = line.split("\t")
        if base == word or base not in words or word not in words or a not in PARTS or b not in PARTS:
            continue
        a, b = PARTS[a], PARTS[b]
        # "faster" and "teaching" are forms or have their own entry; learners meet them elsewhere.
        if affix not in (SUFFIXES if kind == "suffix" else NEGATIVES) or (a, affix) in (("a", "er"), ("r", "er")):
            continue
        if a in words[base]["parts"] and b in words[word]["parts"]:
            found.setdefault((base, word), (a, b, "morphynet"))
    for base, item in words.items():
        for a, b, ending, suffix in RULES:
            if a in item["parts"] and re.search(ending, base):
                word = re.sub(ending, suffix, base)
                if word != base and word in words and b in words[word]["parts"]:
                    found.setdefault((base, word), (a, b, "rule"))
    for line in EXTRA.splitlines():
        (x, a), (y, b) = (part.split(":") for part in line.split())
        if x in words and y in words:
            found[x, y] = (a, b, "extra")
        else:
            print("not in the dictionary:", x, y)
    wrong = {("home", "hopeless"), ("done", "donation"), ("done", "donor"), ("hope", "homeless")}
    return {(x, y): v for (x, y), v in found.items()
            if y not in DROPPED and (x, y) not in wrong and not CRUDE.search(x + " " + y)}


def families(found, words):
    links, parts = defaultdict(set), defaultdict(Counter)
    for (x, y), (a, b, _) in found.items():
        links[x].add(y)
        links[y].add(x)
        parts[x][a] += 1
        parts[y][b] += 1
    seen, groups = set(), []
    for word in sorted(links, key=lambda w: words[w]["rank"]):
        if word in seen:
            continue
        group, queue = [], [word]
        seen.add(word)
        while queue:
            x = queue.pop(0)
            group.append(x)
            for y in sorted(links[x] - seen, key=lambda w: words[w]["rank"]):
                seen.add(y)
                queue.append(y)
        groups.append(sorted(group, key=lambda w: words[w]["rank"])[:LIMIT])

    def part(word):
        # The part of speech used in most pairs; the dictionary's first one settles a tie.
        order = words[word]["parts"]
        return min(parts[word], key=lambda x: (-parts[word][x], order.index(x) if x in order else 9))
    return [[f"{w}:{part(w)}" for w in group] for group in groups]


if __name__ == "__main__":
    words = read_words()
    found = pairs(sys.argv[1], words)
    rows = families(found, words)
    TARGET.write_text("\n".join(" ".join(row) for row in rows) + "\n")
    print(len(words), "words,", dict(Counter(x[2] for x in found.values())), len(rows), "families,",
          sum(map(len, rows)), "members,", TARGET.stat().st_size, "bytes")
    if "--rules" in sys.argv:
        print(" ".join(f"{a}-{b}" for (a, b), x in sorted(found.items()) if x[2] == "rule"))
