import asyncio
import re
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

# Constituency name (ECI uppercase) → administrative district
# Source: Wikipedia 2026 Tamil Nadu Legislative Assembly election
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

# Constituency page td text has " i Party Wise State Trends…" appended
_PARTY_SUFFIX = re.compile(r"\s*i\s*Party\s*Wise.*", re.DOTALL)


def normalize_party(raw: str) -> str:
    """Map raw party text (full name or abbreviation) to uppercase abbreviation."""
    raw = raw.strip()
    # Strip the embedded "i Party Wise State Trends…" tooltip junk
    raw = _PARTY_SUFFIX.sub("", raw).strip()
    # Direct lookup in full→abbr map
    if raw in PARTY_NAME_MAP:
        return PARTY_NAME_MAP[raw]
    # Already an abbreviation?
    for abbr in PARTY_FULL_NAMES:
        if raw.upper() == abbr.upper():
            return abbr
    return raw if raw else "OTHER"


def party_from_page_cell(raw: str) -> str:
    """Party-page rows: 'Full Name - ABBR' → 'ABBR'."""
    if " - " in raw:
        return raw.rsplit(" - ", 1)[-1].strip()
    return normalize_party(raw)


def parse_round(round_str: str) -> tuple[int, int]:
    """'3/31' → (3, 31); empty/bad → (0, 0)."""
    if not round_str:
        return 0, 0
    m = re.match(r"(\d+)\s*/\s*(\d+)", round_str.strip())
    return (int(m.group(1)), int(m.group(2))) if m else (0, 0)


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

    for row in table.find_all("tr")[1:]:  # skip header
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


def parse_constituency_page(html: str) -> tuple[list[dict], int]:
    """Returns (constituency_list, status_known_count)."""
    soup = BeautifulSoup(html, "lxml")

    # "Status Known For X out of 234"
    sk_match = re.search(
        r"Status Known For\s+(\d+)\s+out of\s+(\d+)", soup.get_text(), re.I
    )
    status_known = int(sk_match.group(1)) if sk_match else 0

    # Main data table is always the first/largest table
    main_table = soup.find("table")
    if not main_table:
        return [], status_known

    tbody = main_table.find("tbody") or main_table
    constituencies: list[dict] = []

    for row in tbody.find_all("tr"):
        # Only keep rows whose DIRECT <td> children count is exactly 9.
        # Nested party-trend popup rows have 2-3 direct tds.
        direct_tds = row.find_all("td", recursive=False)
        if len(direct_tds) != 9:
            continue

        cols = [td.get_text(" ", strip=True) for td in direct_tds]
        (
            name,
            const_no_raw,
            leading_candidate,
            leading_party_raw,
            trailing_candidate,
            trailing_party_raw,
            margin_raw,
            round_raw,
            status,
        ) = cols

        try:
            const_no = int(const_no_raw) if const_no_raw.isdigit() else 0
        except ValueError:
            const_no = 0

        try:
            margin = int(margin_raw.replace(",", "")) if margin_raw else None
        except ValueError:
            margin = None

        leading_party = normalize_party(leading_party_raw)
        trailing_party = normalize_party(trailing_party_raw)

        declared = "declared" in status.lower()

        if declared:
            current_round, total_rounds = 1, 1
        else:
            current_round, total_rounds = parse_round(round_raw)

        round_progress_pct = (
            round(current_round / total_rounds * 100, 1) if total_rounds > 0 else 0.0
        )

        is_close_contest = (
            margin is not None and margin < 5000 and not declared
        )

        constituencies.append(
            {
                "name": name,
                "const_no": const_no,
                "district": CONSTITUENCY_DISTRICT.get(name, "Other"),
                "leading_candidate": leading_candidate,
                "leading_party": leading_party,
                "trailing_candidate": trailing_candidate,
                "trailing_party": trailing_party,
                "margin": margin,
                "current_round": current_round,
                "total_rounds": total_rounds,
                "round_progress_pct": round_progress_pct,
                "status": status if status else "Result in Progress",
                "is_close_contest": is_close_contest,
            }
        )

    return constituencies, status_known


async def scrape_all_constituencies(
    session: AsyncSession,
) -> tuple[list[dict], int]:
    urls = [f"{BASE_URL}/statewiseS22{i}.htm" for i in range(1, 13)]
    pages = await asyncio.gather(*[fetch_page(session, url) for url in urls])

    all_constituencies: list[dict] = []
    max_status_known = 0

    for html in pages:
        page_consts, status_known = parse_constituency_page(html)
        all_constituencies.extend(page_consts)
        if status_known > max_status_known:
            max_status_known = status_known

    return all_constituencies, max_status_known


def compute_counting_progress(constituencies: list[dict]) -> float:
    total_current = sum(c["current_round"] for c in constituencies)
    total_rounds = sum(c["total_rounds"] for c in constituencies)
    return round(total_current / total_rounds * 100, 1) if total_rounds > 0 else 0.0


async def scrape_vote_counts(session: AsyncSession) -> dict[str, int]:
    """Scrape all partywiseleadresult-* and partywisewinresult-* pages.
    Returns constituency_name → winner_total_votes.
    """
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
            # columns: S.No | Constituency(num) | Candidate | Total Votes | Margin | Status
            if len(cols) < 4:
                continue
            const_raw = cols[1]
            votes_raw = cols[3]
            const_name = re.sub(r"\s*\(\d+\)\s*$", "", const_raw).strip()
            try:
                votes = int(votes_raw.replace(",", ""))
                # Keep the highest value seen (declared wins override in-progress leads)
                if const_name not in vote_counts or votes > vote_counts[const_name]:
                    vote_counts[const_name] = votes
            except ValueError:
                pass

    return vote_counts


async def scrape_results() -> dict[str, Any]:
    async with AsyncSession(impersonate=IMPERSONATE) as session:
        party_totals, (constituencies, status_known), vote_counts = await asyncio.gather(
            scrape_party_totals(session),
            scrape_all_constituencies(session),
            scrape_vote_counts(session),
        )

    counting_progress = compute_counting_progress(constituencies)

    # Merge vote counts into constituencies
    for c in constituencies:
        winner_votes = vote_counts.get(c["name"])
        c["winner_votes"] = winner_votes
        c["runner_votes"] = (
            (winner_votes - c["margin"])
            if winner_votes is not None and c["margin"] is not None
            else None
        )

    return {
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "party_totals": party_totals,
        "constituencies": constituencies,
        "counting_progress_pct": counting_progress,
        "status_known_count": status_known,
        "total_constituencies": len(constituencies),
    }
