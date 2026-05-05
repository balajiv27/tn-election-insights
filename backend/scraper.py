import asyncio
import re
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

from bs4 import BeautifulSoup
from curl_cffi.requests import AsyncSession

BASE_URL = "https://results.eci.gov.in/ResultAcGenMay2026"
IMPERSONATE = "chrome120"

HEADERS = {
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
    "Referer": "https://results.eci.gov.in/",
}

# Full name → abbreviation  (party page uses "Full Name - ABBR" format;
# constituency page cells use full names only)
PARTY_NAME_MAP: dict[str, str] = {
    "Tamilaga Vettri Kazhagam": "TVK",
    "All India Anna Dravida Munnetra Kazhagam": "ADMK",
    "Dravida Munnetra Kazhagam": "DMK",
    "Pattali Makkal Katchi": "PMK",
    "Indian National Congress": "INC",
    "Bharatiya Janata Party": "BJP",
    "Communist Party of India": "CPI",
    "Communist Party of India (Marxist)": "CPI(M)",
    "Indian Union Muslim League": "IUML",
    "Viduthalai Chiruthaigal Katchi": "VCK",
    "Desiya Murpokku Dravida Kazhagam": "DMDK",
    "Amma Makkal Munnettra Kazagam": "AMMKMNKZ",
    "All India Makkal Munnetra Kazhagam": "AMMKMNKZ",
    "Independent": "IND",
    "None of the Above": "NOTA",
}

PARTY_FULL_NAMES = {v: k for k, v in PARTY_NAME_MAP.items()}

# Alliance membership for insight computation
ALLIANCE_MAP: dict[str, str] = {
    "TVK": "TVK",
    "DMK": "DMK+", "INC": "DMK+", "VCK": "DMK+",
    "CPI": "DMK+", "CPI(M)": "DMK+", "IUML": "DMK+", "DMDK": "DMK+",
    "ADMK": "ADMK+", "BJP": "ADMK+", "PMK": "ADMK+", "AMMKMNKZ": "ADMK+",
}

# Constituency name (ECI uppercase) → administrative district
CONSTITUENCY_DISTRICT: dict[str, str] = {
    # Tiruvallur
    "GUMMIDIPOONDI": "Tiruvallur", "PONNERI": "Tiruvallur", "TIRUTTANI": "Tiruvallur",
    "THIRUVALLUR": "Tiruvallur", "POONAMALLEE": "Tiruvallur", "AVADI": "Tiruvallur",
    "MADURAVOYAL": "Tiruvallur", "AMBATTUR": "Tiruvallur", "MADAVARAM": "Tiruvallur",
    "THIRUVOTTIYUR": "Tiruvallur",
    # Chennai
    "DR.RADHAKRISHNAN NAGAR": "Chennai", "PERAMBUR": "Chennai", "KOLATHUR": "Chennai",
    "VILLIVAKKAM": "Chennai", "THIRU-VI-KA-NAGAR": "Chennai", "EGMORE": "Chennai",
    "ROYAPURAM": "Chennai", "HARBOUR": "Chennai", "CHEPAUK-THIRUVALLIKENI": "Chennai",
    "THOUSAND LIGHTS": "Chennai", "ANNA NAGAR": "Chennai", "VIRUGAMBAKKAM": "Chennai",
    "SAIDAPET": "Chennai", "THIYAGARAYANAGAR": "Chennai", "MYLAPORE": "Chennai",
    "VELACHERY": "Chennai", "SHOLINGANALLUR": "Chennai",
    # Chengalpattu
    "ALANDUR": "Chengalpattu", "PALLAVARAM": "Chengalpattu", "TAMBARAM": "Chengalpattu",
    "CHENGALPATTU": "Chengalpattu", "THIRUPORUR": "Chengalpattu", "CHEYYUR": "Chengalpattu",
    "MADURANTAKAM": "Chengalpattu", "UTHIRAMERUR": "Chengalpattu",
    # Kanchipuram
    "KANCHEEPURAM": "Kanchipuram", "SRIPERUMBUDUR": "Kanchipuram",
    # Ranipet
    "ARAKKONAM": "Ranipet", "SHOLINGHUR": "Ranipet", "RANIPET": "Ranipet", "ARCOT": "Ranipet",
    "WALAJA": "Ranipet",
    # Vellore
    "KATPADI": "Vellore", "VELLORE": "Vellore", "ANAIKATTU": "Vellore",
    "KILVAITHINANKUPPAM": "Vellore", "GUDIYATHAM": "Vellore",
    # Tirupathur
    "VANIYAMBADI": "Tirupathur", "AMBUR": "Tirupathur", "JOLARPET": "Tirupathur",
    "TIRUPPATTUR": "Tirupathur",
    # Krishnagiri
    "UTHANGARAI": "Krishnagiri", "BARGUR": "Krishnagiri", "KRISHNAGIRI": "Krishnagiri",
    "VEPPANAHALLI": "Krishnagiri", "HOSUR": "Krishnagiri", "THALLI": "Krishnagiri",
    # Dharmapuri
    "PALACODE": "Dharmapuri", "PENNAGARAM": "Dharmapuri", "DHARMAPURI": "Dharmapuri",
    "PAPPIREDDIPPATTI": "Dharmapuri", "HARUR": "Dharmapuri",
    # Tiruvannamalai
    "CHENGAM": "Tiruvannamalai", "TIRUVANNAMALAI": "Tiruvannamalai",
    "KILPENNATHUR": "Tiruvannamalai", "KALASAPAKKAM": "Tiruvannamalai",
    "POLUR": "Tiruvannamalai", "ARANI": "Tiruvannamalai",
    "CHEYYAR": "Tiruvannamalai", "VANDAVASI": "Tiruvannamalai",
    # Villuppuram
    "GINGEE": "Villuppuram", "MAILAM": "Villuppuram", "TINDIVANAM": "Villuppuram",
    "VANUR": "Villuppuram", "VILLUPURAM": "Villuppuram", "VIKRAVANDI": "Villuppuram",
    # Kallakurichi
    "TIRUKKOYILUR": "Kallakurichi", "ULUNDURPETTAI": "Kallakurichi",
    "RISHIVANDIYAM": "Kallakurichi", "SANKARAPURAM": "Kallakurichi",
    "KALLAKURICHI": "Kallakurichi",
    # Salem
    "GANGAVALLI": "Salem", "ATTUR": "Salem", "YERCAUD": "Salem", "OMALUR": "Salem",
    "METTUR": "Salem", "EDAPPADI": "Salem", "SANKARI": "Salem",
    "SALEM WEST": "Salem", "SALEM NORTH": "Salem", "SALEM SOUTH": "Salem",
    "VEERAPANDI": "Salem",
    # Namakkal
    "RASIPURAM": "Namakkal", "SENTHAMANGALAM": "Namakkal", "NAMAKKAL": "Namakkal",
    "PARAMATHI-VELUR": "Namakkal", "TIRUCHENGODU": "Namakkal", "KUMARAPALAYAM": "Namakkal",
    # Erode
    "ERODE EAST": "Erode", "ERODE WEST": "Erode", "MODAKKURICHI": "Erode",
    "PERUNDURAI": "Erode", "BHAVANI": "Erode", "ANTHIYUR": "Erode",
    "GOBICHETTIPALAYAM": "Erode", "BHAVANISAGAR": "Erode",
    # Tiruppur
    "DHARAPURAM": "Tiruppur", "KANGAYAM": "Tiruppur", "UDUMALAIPETTAI": "Tiruppur",
    "MADATHUKULAM": "Tiruppur", "AVANASHI": "Tiruppur",
    "TIRUPPUR NORTH": "Tiruppur", "TIRUPPUR SOUTH": "Tiruppur", "PALLADAM": "Tiruppur",
    # The Nilgiris
    "GUDALUR": "The Nilgiris", "UDHAGAMANDALAM": "The Nilgiris", "COONOOR": "The Nilgiris",
    # Coimbatore
    "METTUPALAYAM": "Coimbatore", "SULUR": "Coimbatore", "KAVUNDAMPALAYAM": "Coimbatore",
    "COIMBATORE NORTH": "Coimbatore", "THONDAMUTHUR": "Coimbatore",
    "COIMBATORE SOUTH": "Coimbatore", "SINGANALLUR": "Coimbatore",
    "KINATHUKADAVU": "Coimbatore", "POLLACHI": "Coimbatore", "VALPARAI": "Coimbatore",
    # Dindigul
    "PALANI": "Dindigul", "ODDANCHATRAM": "Dindigul", "ATHOOR": "Dindigul",
    "NILAKOTTAI": "Dindigul", "NATHAM": "Dindigul", "DINDIGUL": "Dindigul",
    "VEDASANDUR": "Dindigul",
    # Karur
    "ARAVAKURICHI": "Karur", "KARUR": "Karur",
    "KRISHNARAYAPURAM": "Karur", "KULITHALAI": "Karur",
    # Tiruchirappalli
    "MANAPAARAI": "Tiruchirappalli", "SRIRANGAM": "Tiruchirappalli",
    "TIRUCHIRAPPALLI WEST": "Tiruchirappalli", "TIRUCHIRAPPALLI EAST": "Tiruchirappalli",
    "THIRUVERUMBUR": "Tiruchirappalli", "LALGUDI": "Tiruchirappalli",
    "MANACHANALLUR": "Tiruchirappalli", "MUSIRI": "Tiruchirappalli",
    "THURAIYUR": "Tiruchirappalli",
    # Perambalur
    "PERAMBALUR": "Perambalur", "KUNNAM": "Perambalur",
    # Ariyalur
    "ARIYALUR": "Ariyalur", "JAYANKONDAM": "Ariyalur",
    # Cuddalore
    "TITTAKUDI": "Cuddalore", "VIRUDHACHALAM": "Cuddalore", "NEYVELI": "Cuddalore",
    "PANRUTI": "Cuddalore", "CUDDALORE": "Cuddalore", "KURINJIPADI": "Cuddalore",
    "BHUVANAGIRI": "Cuddalore", "CHIDAMBARAM": "Cuddalore", "KATTUMANNARKOIL": "Cuddalore",
    # Mayiladuthurai
    "SIRKAZHI": "Mayiladuthurai", "MAYILADUTHURAI": "Mayiladuthurai", "POOMPUHAR": "Mayiladuthurai",
    # Nagapattinam
    "NAGAPATTINAM": "Nagapattinam", "KILVELUR": "Nagapattinam", "VEDARANYAM": "Nagapattinam",
    "THIRUKKUVALAI": "Nagapattinam",
    # Thiruvarur
    "THIRUTHURAIPOONDI": "Thiruvarur", "MANNARGUDI": "Thiruvarur",
    "THIRUVARUR": "Thiruvarur", "NANNILAM": "Thiruvarur",
    # Thanjavur
    "THIRUVIDAIMARUDUR": "Thanjavur", "KUMBAKONAM": "Thanjavur", "PAPANASAM": "Thanjavur",
    "THIRUVAIYARU": "Thanjavur", "THANJAVUR": "Thanjavur", "ORATHANADU": "Thanjavur",
    "PATTUKKOTTAI": "Thanjavur", "PERAVURANI": "Thanjavur",
    # Pudukkottai
    "GANDARVAKOTTAI": "Pudukkottai", "VIRALIMALAI": "Pudukkottai", "PUDUKKOTTAI": "Pudukkottai",
    "THIRUMAYAM": "Pudukkottai", "ALANGUDI": "Pudukkottai", "ARANTHANGI": "Pudukkottai",
    # Sivaganga
    "KARAIKUDI": "Sivaganga", "SIVAGANGA": "Sivaganga", "MANAMADURAI": "Sivaganga",
    "TIRUPATTUR": "Sivaganga",
    # Madurai
    "MELUR": "Madurai", "MADURAI EAST": "Madurai", "SHOLAVANDAN": "Madurai",
    "MADURAI NORTH": "Madurai", "MADURAI SOUTH": "Madurai", "MADURAI CENTRAL": "Madurai",
    "MADURAI WEST": "Madurai", "THIRUPARANKUNDRAM": "Madurai",
    # Theni
    "THIRUMANGALAM": "Theni", "USILAMPATTI": "Theni", "ANDIPATTI": "Theni",
    "PERIYAKULAM": "Theni", "BODINAYAKANUR": "Theni", "CUMBUM": "Theni",
    # Virudhunagar
    "RAJAPALAYAM": "Virudhunagar", "SRIVILLIPUTHUR": "Virudhunagar", "SATTUR": "Virudhunagar",
    "SIVAKASI": "Virudhunagar", "VIRUDHUNAGAR": "Virudhunagar", "ARUPPUKKOTTAI": "Virudhunagar",
    # Ramanathapuram
    "TIRUCHULI": "Ramanathapuram", "PARAMAKUDI": "Ramanathapuram",
    "TIRUVADANAI": "Ramanathapuram", "RAMANATHAPURAM": "Ramanathapuram",
    "MUDHUKULATHUR": "Ramanathapuram",
    # Thoothukudi
    "VILATHIKULAM": "Thoothukudi", "THOOTHUKKUDI": "Thoothukudi", "TIRUCHENDUR": "Thoothukudi",
    "SRIVAIKUNTAM": "Thoothukudi", "KOVILPATTI": "Thoothukudi", "OTTAPIDARAM": "Thoothukudi",
    # Tirunelveli
    "NANGUNERI": "Tirunelveli", "AMBASAMUDRAM": "Tirunelveli", "CHERANMAHADEVI": "Tirunelveli",
    "TIRUNELVELI": "Tirunelveli", "PALAYAMKOTTAI": "Tirunelveli",
    # Tenkasi
    "ALANGULAM": "Tenkasi", "VASUDEVANALLUR": "Tenkasi", "KADAYANALLUR": "Tenkasi",
    "TENKASI": "Tenkasi", "SANKARANKOVIL": "Tenkasi", "SHENCOTTAI": "Tenkasi",
    # Kanniyakumari
    "KILLIYOOR": "Kanniyakumari", "VILAVANCODE": "Kanniyakumari",
    "THIRUVATTAR": "Kanniyakumari", "PADMANABHAPURAM": "Kanniyakumari",
    "COLACHEL": "Kanniyakumari", "COLACHAL": "Kanniyakumari",
    "NAGERCOIL": "Kanniyakumari", "KANNIYAKUMARI": "Kanniyakumari",

    # ECI alternate spellings / parentheses format
    "COIMBATORE (NORTH)": "Coimbatore", "COIMBATORE (SOUTH)": "Coimbatore",
    "ERODE (EAST)": "Erode", "ERODE (WEST)": "Erode",
    "SALEM (NORTH)": "Salem", "SALEM (SOUTH)": "Salem", "SALEM (WEST)": "Salem",
    "TIRUCHIRAPPALLI (EAST)": "Tiruchirappalli", "TIRUCHIRAPPALLI (WEST)": "Tiruchirappalli",
    "TIRUPPUR (NORTH)": "Tiruppur", "TIRUPPUR (SOUTH)": "Tiruppur",
    "GANDHARVAKOTTAI": "Pudukkottai",
    "GUDIYATTAM": "Vellore",
    "MANAPPARAI": "Tiruchirappalli",
    "METTUPPALAYAM": "Coimbatore",
    "NILAKKOTTAI": "Dindigul",
    "PALACODU": "Dharmapuri",
    "PAPPIREDDIPATTI": "Dharmapuri",
    "RADHAPURAM": "Tirunelveli",
    "SHOLINGUR": "Ranipet",
    "SHOZHINGANALLUR": "Chennai",
    "VILUPPURAM": "Villuppuram",
    "VIRUGAMPAKKAM": "Chennai",
    "VRIDDHACHALAM": "Cuddalore",
}

_PARTY_SUFFIX = re.compile(r"\s*i\s*Party\s*Wise.*", re.DOTALL)


def normalize_party(raw: str) -> str:
    raw = raw.strip()
    raw = _PARTY_SUFFIX.sub("", raw).strip()
    if raw in PARTY_NAME_MAP:
        return PARTY_NAME_MAP[raw]
    for abbr in PARTY_FULL_NAMES:
        if raw.upper() == abbr.upper():
            return abbr
    return raw if raw else "OTHER"


def party_from_page_cell(raw: str) -> str:
    if " - " in raw:
        return raw.rsplit(" - ", 1)[-1].strip()
    return normalize_party(raw)


def get_alliance(party: str) -> str:
    return ALLIANCE_MAP.get(party, "Others")


def get_margin_band(margin: int | None) -> str:
    if margin is None:
        return "unknown"
    if margin < 1000:
        return "razor"
    if margin < 5000:
        return "tight"
    if margin < 15000:
        return "moderate"
    if margin < 30000:
        return "comfortable"
    return "landslide"


async def fetch_page(session: AsyncSession, url: str) -> str:
    resp = await session.get(url, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    return resp.text


async def scrape_party_totals(session: AsyncSession) -> dict[str, dict]:
    url = f"{BASE_URL}/partywiseresult-S22.htm"
    html = await fetch_page(session, url)
    soup = BeautifulSoup(html, "lxml")

    totals: dict[str, dict] = {}
    table = soup.find("table")
    if not table:
        return totals

    for row in table.find_all("tr")[1:]:
        cols = [td.get_text(strip=True) for td in row.find_all(["td", "th"])]
        if len(cols) < 4:
            continue
        party_raw, won_raw, leading_raw, total_raw = cols[0], cols[1], cols[2], cols[3]
        if party_raw.lower() == "total":
            continue
        party = party_from_page_cell(party_raw)
        try:
            won = int(won_raw) if won_raw.isdigit() else 0
            leading = int(leading_raw) if leading_raw.isdigit() else 0
            total = int(total_raw) if total_raw.isdigit() else 0
        except ValueError:
            continue
        if party:
            totals[party] = {"won": won, "leading": leading, "total": total}

    return totals


def parse_constituency_page(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "lxml")
    main_table = soup.find("table")
    if not main_table:
        return []

    tbody = main_table.find("tbody") or main_table
    constituencies: list[dict] = []

    for row in tbody.find_all("tr"):
        direct_tds = row.find_all("td", recursive=False)
        # Accept 7 columns (declared: no round/status) or 9 columns (counting: with round+status)
        if len(direct_tds) < 7:
            continue

        cols = [td.get_text(" ", strip=True) for td in direct_tds]
        name           = cols[0]
        const_no_raw   = cols[1]
        winner_candidate = cols[2]
        winner_party_raw = cols[3]
        runner_candidate = cols[4]
        runner_party_raw = cols[5]
        margin_raw     = cols[6]
        # cols[7] = round (optional), cols[8] = status (optional)

        try:
            const_no = int(const_no_raw) if const_no_raw.isdigit() else 0
        except ValueError:
            const_no = 0

        # Skip rows that look like headers/footers (name is empty or const_no is 0 with no margin)
        if not name or (const_no == 0 and not margin_raw):
            continue

        try:
            margin = int(margin_raw.replace(",", "")) if margin_raw else None
        except ValueError:
            margin = None

        winner_party = normalize_party(winner_party_raw)
        runner_party = normalize_party(runner_party_raw)

        constituencies.append(
            {
                "name": name,
                "const_no": const_no,
                "district": CONSTITUENCY_DISTRICT.get(name, "Other"),
                "winner_candidate": winner_candidate,
                "winner_party": winner_party,
                "runner_candidate": runner_candidate,
                "runner_party": runner_party,
                "margin": margin,
            }
        )

    return constituencies


async def scrape_all_constituencies(session: AsyncSession) -> list[dict]:
    urls = [f"{BASE_URL}/statewiseS22{i}.htm" for i in range(1, 13)]
    pages = await asyncio.gather(*[fetch_page(session, url) for url in urls])

    all_constituencies: list[dict] = []
    for html in pages:
        all_constituencies.extend(parse_constituency_page(html))

    return all_constituencies


async def scrape_constituency_detail(
    session: AsyncSession,
    const_no: int,
    semaphore: asyncio.Semaphore,
) -> list[dict]:
    """Fetch per-constituency result page; returns candidates sorted by votes desc."""
    url = f"{BASE_URL}/ConstituencywiseS22{const_no:03d}.htm"
    async with semaphore:
        try:
            html = await fetch_page(session, url)
        except Exception:
            return []

    soup = BeautifulSoup(html, "lxml")
    table = soup.find("table")
    if not table:
        return []

    candidates: list[dict] = []
    for row in table.find_all("tr")[1:]:
        cols = [td.get_text(strip=True) for td in row.find_all(["td", "th"])]
        if len(cols) < 4:
            continue
        try:
            candidate = cols[1]
            party_raw = cols[2]
            # Skip header/footer rows
            if not candidate or candidate.lower() in ("candidate", "s.no", "total", ""):
                continue

            # Find total votes robustly:
            # ECI pages use one of these layouts:
            #   5-col: S.No | Candidate | Party | Total Votes | Status
            #   6-col: S.No | Candidate | Party | EVM Votes | Total Votes | Status
            #   7-col: S.No | Candidate | Party | EVM Votes | Postal Votes | Total Votes | Status
            # Strategy: scan from col 3 rightward, take the LAST column that parses as a
            # positive integer ≥ 100 (Status/rank columns are strings or small numbers).
            votes = None
            for ci in range(len(cols) - 1, 2, -1):  # scan right-to-left, skip cols 0-2
                raw = cols[ci].replace(",", "").replace(" ", "")
                try:
                    v = int(raw)
                    if v >= 100:  # real vote counts are ≥ 100; S.No / rank are < 100
                        votes = v
                        break
                except ValueError:
                    continue  # strings like "Won", "Lost" — skip

            if votes is None:
                continue

            party = normalize_party(party_raw)
            if candidate:
                candidates.append({"candidate": candidate, "party": party, "votes": votes})
        except (ValueError, IndexError):
            continue

    candidates.sort(key=lambda x: x["votes"], reverse=True)
    return candidates


async def scrape_all_constituency_details(
    session: AsyncSession,
    const_nos: list[int],
) -> dict[int, list[dict]]:
    semaphore = asyncio.Semaphore(20)
    tasks = [scrape_constituency_detail(session, cn, semaphore) for cn in const_nos]
    results = await asyncio.gather(*tasks)
    return {cn: cands for cn, cands in zip(const_nos, results)}


async def scrape_vote_counts(session: AsyncSession) -> dict[str, int]:
    """Fallback: scrape partywisewinresult-* pages for winner vote totals by constituency name."""
    party_html = await fetch_page(session, f"{BASE_URL}/partywiseresult-S22.htm")
    soup = BeautifulSoup(party_html, "lxml")

    urls: set[str] = set()
    for a in soup.find_all("a"):
        href = a.get("href", "")
        if href and ("partywiseleadresult" in href or "partywisewinresult" in href):
            urls.add(f"{BASE_URL}/{href}")

    if not urls:
        return {}

    pages = await asyncio.gather(
        *[fetch_page(session, url) for url in urls], return_exceptions=True
    )

    vote_counts: dict[str, int] = {}
    for html in pages:
        if isinstance(html, Exception):
            continue
        tbl = BeautifulSoup(html, "lxml").find("table")
        if not tbl:
            continue
        for row in tbl.find_all("tr")[1:]:
            cols = [td.get_text(strip=True) for td in row.find_all(["td", "th"])]
            if len(cols) < 4:
                continue
            const_raw = cols[1]
            votes_raw = cols[3]
            const_name = re.sub(r"\s*\(\d+\)\s*$", "", const_raw).strip()
            try:
                votes = int(votes_raw.replace(",", ""))
                if const_name not in vote_counts or votes > vote_counts[const_name]:
                    vote_counts[const_name] = votes
            except ValueError:
                pass

    return vote_counts


def compute_insights(constituencies: list[dict]) -> dict[str, Any]:
    main_alliances = {"DMK+", "ADMK+", "TVK"}

    # Group by margin band
    margin_bands: dict[str, list[int]] = defaultdict(list)
    for c in constituencies:
        margin_bands[c["margin_band"]].append(c["const_no"])

    three_corner_seats = [c["const_no"] for c in constituencies if c["contest_type"] == "three_corner"]

    # Per-district seat counts
    district_totals: dict[str, int] = defaultdict(int)
    district_wins: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    for c in constituencies:
        district_totals[c["district"]] += 1
        district_wins[c["district"]][c["alliance"]] += 1

    # Alliance performance
    alliance_perf: dict[str, Any] = {}
    for alliance_key in ["DMK+", "ADMK+", "TVK"]:
        won_consts = [c for c in constituencies if c["alliance"] == alliance_key]

        close_losses = [
            c["const_no"] for c in constituencies
            if c["alliance"] != alliance_key
            and get_alliance(c.get("runner_party", "")) == alliance_key
            and c["margin"] is not None and c["margin"] < 5000
        ]

        dominated = [
            d for d, totals in district_totals.items()
            if district_wins[d].get(alliance_key, 0) / totals >= 0.6
        ]

        margins = [c["margin"] for c in won_consts if c["margin"] is not None]
        vote_shares = [c["winner_vote_share"] for c in won_consts if c.get("winner_vote_share")]

        perf: dict[str, Any] = {
            "seats_won": len(won_consts),
            "avg_margin": round(sum(margins) / len(margins), 1) if margins else 0,
            "avg_vote_share": round(sum(vote_shares) / len(vote_shares), 2) if vote_shares else 0,
            "razor_wins": sum(1 for c in won_consts if c["margin_band"] == "razor"),
            "close_losses": len(close_losses),
            "close_loss_seats": close_losses,
            "strongholds": [c["const_no"] for c in won_consts if c["margin"] and c["margin"] > 20000],
            "districts_dominated": dominated,
        }

        if alliance_key == "TVK":
            perf["runner_up_count"] = sum(
                1 for c in constituencies
                if c["alliance"] != "TVK" and get_alliance(c.get("runner_party", "")) == "TVK"
            )
            perf["third_place_count"] = sum(
                1 for c in constituencies
                if c.get("third_party") and get_alliance(c["third_party"]) == "TVK"
                and c["alliance"] != "TVK"
                and get_alliance(c.get("runner_party", "")) != "TVK"
            )

        alliance_perf[alliance_key] = perf

    # Leaderboard
    declared = [c for c in constituencies if c["margin"] is not None]
    by_votes = [c for c in declared if c.get("winner_votes")]

    biggest_win = max(declared, key=lambda c: c["margin"] or 0, default=None)
    narrowest_win = min(declared, key=lambda c: c["margin"] if c["margin"] is not None else 999999, default=None)
    highest_vote_getter = max(by_votes, key=lambda c: c["winner_votes"] or 0, default=None)

    potential_flips = [
        c["const_no"] for c in constituencies
        if c.get("runner_votes") and c.get("third_votes") and c.get("winner_votes")
        and c["runner_votes"] + c["third_votes"] > c["winner_votes"]
    ]

    return {
        "margin_bands": dict(margin_bands),
        "three_corner_seats": three_corner_seats,
        "alliance_performance": alliance_perf,
        "leaderboard": {
            "biggest_win": {
                "const_no": biggest_win["const_no"], "name": biggest_win["name"],
                "margin": biggest_win["margin"],
                "winner_candidate": biggest_win["winner_candidate"],
                "winner_party": biggest_win["winner_party"],
            } if biggest_win else None,
            "narrowest_win": {
                "const_no": narrowest_win["const_no"], "name": narrowest_win["name"],
                "margin": narrowest_win["margin"],
                "winner_candidate": narrowest_win["winner_candidate"],
                "winner_party": narrowest_win["winner_party"],
            } if narrowest_win else None,
            "highest_vote_getter": {
                "const_no": highest_vote_getter["const_no"],
                "name": highest_vote_getter["name"],
                "candidate": highest_vote_getter["winner_candidate"],
                "votes": highest_vote_getter["winner_votes"],
                "party": highest_vote_getter["winner_party"],
            } if highest_vote_getter else None,
            "potential_flips": potential_flips,
        },
    }


async def scrape_results() -> dict[str, Any]:
    async with AsyncSession(impersonate=IMPERSONATE) as session:
        party_totals, constituencies, vote_counts = await asyncio.gather(
            scrape_party_totals(session),
            scrape_all_constituencies(session),
            scrape_vote_counts(session),
        )

        # Fetch all-candidate detail pages for 3rd-place data
        const_nos = [c["const_no"] for c in constituencies if c["const_no"] > 0]
        detail_map = await scrape_all_constituency_details(session, const_nos)

    main_alliances = {"DMK+", "ADMK+", "TVK"}

    # Merge vote data into constituencies
    for c in constituencies:
        detail_candidates = detail_map.get(c["const_no"], [])

        if len(detail_candidates) >= 1:
            c["winner_votes"] = detail_candidates[0]["votes"]
            # Override winner_party if detail page data available and consistent
        else:
            # Fallback to vote_counts map
            c["winner_votes"] = vote_counts.get(c["name"])

        if len(detail_candidates) >= 2:
            c["runner_votes"] = detail_candidates[1]["votes"]
        elif c["winner_votes"] is not None and c["margin"] is not None:
            c["runner_votes"] = c["winner_votes"] - c["margin"]
        else:
            c["runner_votes"] = None

        if len(detail_candidates) >= 3:
            c["third_candidate"] = detail_candidates[2]["candidate"]
            c["third_party"] = detail_candidates[2]["party"]
            c["third_votes"] = detail_candidates[2]["votes"]
        else:
            c["third_candidate"] = None
            c["third_party"] = None
            c["third_votes"] = None

        # Total votes cast — only trust the sum when we have enough candidates.
        # TN constituencies typically field 10-20 candidates; if we only scraped 1-2,
        # the detail page parse likely failed and winner_vote_share would be ~50%.
        if len(detail_candidates) >= 5:
            c["total_votes_cast"] = sum(cand["votes"] for cand in detail_candidates)
        else:
            c["total_votes_cast"] = None

        # Vote share and margin metrics
        total = c["total_votes_cast"]
        winner_v = c["winner_votes"]
        c["winner_vote_share"] = round(winner_v / total * 100, 2) if total and winner_v else None
        c["margin_pct"] = round(c["margin"] / total * 100, 2) if total and c["margin"] else None
        c["margin_band"] = get_margin_band(c["margin"])
        c["alliance"] = get_alliance(c["winner_party"])

        # Contest type classification
        if detail_candidates and len(detail_candidates) >= 3 and total:
            top3_alliances = {get_alliance(detail_candidates[i]["party"]) for i in range(3)}
            third_share = detail_candidates[2]["votes"] / total * 100
            if main_alliances <= top3_alliances and third_share >= 15:
                c["contest_type"] = "three_corner"
            elif c["margin"] and c["margin"] > 50000:
                c["contest_type"] = "walkover"
            elif c["margin"] and c["margin"] > 20000:
                c["contest_type"] = "landslide"
            else:
                c["contest_type"] = "bilateral"
        else:
            # Infer from available data
            if c["margin"] and c["margin"] > 50000:
                c["contest_type"] = "walkover"
            elif c["margin"] and c["margin"] > 20000:
                c["contest_type"] = "landslide"
            else:
                c["contest_type"] = "bilateral"

        # All detail candidates for frontend use
        c["all_candidates"] = detail_candidates[:8]  # cap at 8 for response size

    insights = compute_insights(constituencies)

    return {
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "party_totals": party_totals,
        "constituencies": constituencies,
        "total_constituencies": len(constituencies),
        "insights": insights,
    }
