#!/usr/bin/env python3
"""
SemSite — radar de negócios locais sem site.

Fontes: OpenStreetMap (Nominatim + Overpass) e, opcionalmente, Google Maps
via Places API (New) quando GOOGLE_PLACES_API_KEY estiver configurada.
Sem dependências externas: roda com python3 stdlib.
"""

import concurrent.futures
import json
import math
import os
import re
import socket
import ssl
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8787"))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")
UA = "SemSite/1.0"
OVERPASS_URL = os.environ.get("OVERPASS_URL", "https://overpass-api.de/api/interpreter")
GOOGLE_PLACES_API_KEY = (
    os.environ.get("GOOGLE_PLACES_API_KEY")
    or os.environ.get("GOOGLE_MAPS_API_KEY")
    or ""
).strip()
GOOGLE_PLACES_URL = "https://places.googleapis.com/v1/places:searchText"

CACHE_TTL = 10 * 60          # resultados de busca
GEO_TTL = 24 * 60 * 60       # geocodificação de cidade/estado
VERIFY_TTL = 6 * 60 * 60     # verificação de domínio
MAX_RESULTS = 400
STATE_MAX_RESULTS = 1000
VERIFY_LIMIT = 36
VERIFY_WORKERS = 10

_cache = {}
_cache_lock = threading.Lock()


def cache_get(prefix, key):
    now = time.time()
    with _cache_lock:
        entry = _cache.get((prefix, key))
        if not entry:
            return None
        value, expires = entry
        if expires < now:
            _cache.pop((prefix, key), None)
            return None
        return value


def cache_set(prefix, key, value, ttl):
    with _cache_lock:
        _cache[(prefix, key)] = (value, time.time() + ttl)
        if len(_cache) > 4000:
            now = time.time()
            for k, (_, exp) in list(_cache.items()):
                if exp < now:
                    _cache.pop(k, None)


# ---------------------------------------------------------------- categorias

CATEGORIES = {
    "restaurants": {
        "label": "Restaurantes", "singular": "Restaurante", "google": "restaurante",
        "filters": [("amenity", "^(restaurant|cafe|fast_food|bar|pub|biergarten|food_court)$")],
        "fast": [("amenity", {"restaurant", "cafe", "fast_food", "bar", "pub", "biergarten", "food_court"})],
    },
    "cafes": {
        "label": "Cafeterias", "singular": "Cafeteria", "google": "cafeteria",
        "filters": [("amenity", "^cafe$")],
        "fast": [("amenity", {"cafe"})],
    },
    "bars": {
        "label": "Bares", "singular": "Bar", "google": "bar",
        "filters": [("amenity", "^(bar|pub|biergarten)$")],
        "fast": [("amenity", {"bar", "pub", "biergarten"})],
    },
    "fast_food": {
        "label": "Fast food", "singular": "Lanchonete", "google": "fast food lanchonete",
        "filters": [("amenity", "^fast_food$")],
        "fast": [("amenity", {"fast_food"})],
    },
    "markets": {
        "label": "Mercados", "singular": "Mercado", "google": "supermercado mercado",
        "filters": [("shop", "^(supermarket|convenience|kiosk)$")],
        "fast": [("shop", {"supermarket", "convenience", "kiosk"})],
    },
    "barbers": {
        "label": "Barbearias e salões", "singular": "Barbearia", "google": "barbearia salão de beleza",
        "filters": [("shop", "^(barber|hairdresser|beauty)$")],
        "fast": [("shop", {"barber", "hairdresser", "beauty"})],
    },
    "clinics": {
        "label": "Clínicas e consultórios", "singular": "Clínica", "google": "clínica consultório médico",
        "filters": [("amenity", "^(clinic|doctors|dentist)$")],
        "fast": [("amenity", {"clinic", "doctors", "dentist"})],
    },
    "dentists": {
        "label": "Dentistas", "singular": "Dentista", "google": "dentista",
        "filters": [("amenity", "^dentist$")],
        "fast": [("amenity", {"dentist"})],
    },
    "pharmacies": {
        "label": "Farmácias", "singular": "Farmácia", "google": "farmácia",
        "filters": [("shop", "^chemist$"), ("amenity", "^pharmacy$")],
        "fast": [("shop", {"chemist"}), ("amenity", {"pharmacy"})],
    },
    "workshops": {
        "label": "Oficinas", "singular": "Oficina", "google": "oficina mecânica",
        "filters": [("shop", "^(car_repair|motorcycle_repair|tyres|car_parts|bicycle_repair_station)$")],
        "fast": [("shop", {"car_repair", "motorcycle_repair", "tyres", "car_parts"})],
    },
    "vehicles": {
        "label": "Veículos e auto peças", "singular": "Auto peças", "google": "concessionária auto peças oficina",
        "filters": [
            ("amenity", "^(fuel|vehicle_inspection)$"),
            ("shop", "^(car|motorcycle|car_parts|car_repair|motorcycle_repair|tyres|bicycle|bicycle_repair_station|car_wash)$"),
        ],
        "fast": [("shop", {"car", "motorcycle", "car_parts", "car_repair", "motorcycle_repair", "tyres", "bicycle"})],
    },
    "stores": {
        "label": "Lojas", "singular": "Loja", "google": "loja",
        "filters": [("shop", ".")],
        "exclude_shop": {
            "barber", "hairdresser", "beauty", "bakery", "pastry", "pet", "pet_grooming",
            "car_repair", "motorcycle_repair", "tyres", "car_parts", "bicycle_repair_station",
            "car", "motorcycle", "bicycle", "car_wash", "chemist", "supermarket", "convenience", "kiosk",
            "laundry", "dry_cleaning", "travel_agency", "copyshop", "copy_shop", "photo", "tailor",
            "shoe_repair", "watchmaker", "tattoo", "massage", "funeral_directors", "rental",
        },
        "fast": [("shop", set())],
    },
    "gyms": {
        "label": "Academias", "singular": "Academia", "google": "academia",
        "filters": [("leisure", "^(fitness_centre|sports_centre)$"), ("amenity", "^gym$")],
        "fast": [("leisure", {"fitness_centre", "sports_centre"})],
    },
    "real_estate": {
        "label": "Imobiliárias", "singular": "Imobiliária", "google": "imobiliária",
        "filters": [("office", "^estate_agent$")],
        "fast": [("office", {"estate_agent"})],
    },
    "bakeries": {
        "label": "Padarias", "singular": "Padaria", "google": "padaria",
        "filters": [("shop", "^(bakery|pastry)$")],
        "fast": [("shop", {"bakery", "pastry"})],
    },
    "pet_shops": {
        "label": "Pet shops", "singular": "Pet shop", "google": "pet shop",
        "filters": [("shop", "^(pet|pet_grooming)$")],
        "fast": [("shop", {"pet", "pet_grooming"})],
    },
    "accountants": {
        "label": "Contabilidades", "singular": "Contabilidade", "google": "contabilidade contador",
        "filters": [("office", "^(accountant|tax_advisor)$")],
        "fast": [("office", {"accountant", "tax_advisor"})],
    },
    "lawyers": {
        "label": "Advocacia", "singular": "Advocacia", "google": "advogado escritório de advocacia",
        "filters": [("office", "^lawyer$")],
        "fast": [("office", {"lawyer"})],
    },
    "finance": {
        "label": "Bancos e finanças", "singular": "Financeira", "google": "banco seguradora financeira",
        "filters": [
            ("amenity", "^(bank|bureau_de_change)$"),
            ("office", "^(financial_advisor|insurance|credit_union)$"),
        ],
        "fast": [("amenity", {"bank", "bureau_de_change"}), ("office", {"financial_advisor", "insurance"})],
    },
    "trades": {
        "label": "Prestadores e obras", "singular": "Prestador de serviço", "google": "eletricista encanador prestador de serviços",
        "filters": [("craft", "^(builder|carpenter|electrician|plumber|painter|roofing|flooring|hvac|locksmith|tile|glazier)$")],
        "fast": [("craft", {"builder", "carpenter", "electrician", "plumber", "painter", "roofing"})],
    },
    "education": {
        "label": "Escolas", "singular": "Escola", "google": "escola",
        "filters": [("amenity", "^(school|university|college|library|language_school|driving_school|music_school|kindergarten|childcare)$")],
        "fast": [("amenity", {"school", "university", "college", "language_school", "driving_school", "music_school"})],
    },
    "hotels": {
        "label": "Hotéis e turismo", "singular": "Hotel", "google": "hotel pousada",
        "filters": [("tourism", "^(hotel|hostel|guest_house|apartment|motel|museum|attraction|gallery)$")],
        "fast": [("tourism", {"hotel", "hostel", "guest_house", "museum", "attraction"})],
    },
    "leisure": {
        "label": "Lazer e eventos", "singular": "Lazer", "google": "cinema teatro casa de eventos",
        "filters": [
            ("leisure", "^(cinema|theatre|nightclub|arts_centre|amphitheatre|marina|dance)$"),
            ("amenity", "^(community_centre|events_venue|casino|gambling)$"),
        ],
        "fast": [("leisure", {"cinema", "theatre", "nightclub", "arts_centre"})],
    },
    "spas": {
        "label": "Spa e massagem", "singular": "Spa", "google": "spa massagem",
        "filters": [("shop", "^(massage|tattoo)$"), ("leisure", "^(sauna|spa)$")],
        "fast": [("shop", {"massage", "tattoo"})],
    },
    "print": {
        "label": "Copiadoras e gráficas", "singular": "Copiadora", "google": "copiadora gráfica",
        "filters": [("shop", "^(copyshop|copy_shop|printing_shop)$")],
        "fast": [("shop", {"copyshop", "copy_shop"})],
    },
    "funeral": {
        "label": "Funerárias", "singular": "Funerária", "google": "funerária",
        "filters": [("amenity", "^funeral_home$"), ("shop", "^funeral_directors$")],
        "fast": [("shop", {"funeral_directors"}), ("amenity", {"funeral_home"})],
    },
    "rentals": {
        "label": "Locadoras", "singular": "Locadora", "google": "locadora de carros aluguel de equipamentos",
        "filters": [
            ("amenity", "^(car_rental|bicycle_rental|boat_rental)$"),
            ("shop", "^rental$"),
        ],
        "fast": [("amenity", {"car_rental", "bicycle_rental"})],
    },
    "services": {
        "label": "Serviços", "singular": "Serviço", "google": "prestador de serviços",
        "filters": [
            ("craft", "."),
            ("shop", "^(laundry|dry_cleaning|travel_agency|copyshop|copy_shop|photo|tailor|shoe_repair|watchmaker)$"),
            ("office", "^(company|it|consulting|employment_agency|insurance|lawyer|telecommunication)$"),
        ],
        "fast": [("shop", {"laundry", "dry_cleaning", "travel_agency", "copyshop", "photo", "tailor"}), ("office", {"company", "it", "consulting", "insurance", "lawyer"}), ("craft", set())],
    },
}

CATEGORY_ORDER = [
    "restaurants", "cafes", "bars", "fast_food", "markets", "barbers", "clinics", "dentists",
    "pharmacies", "workshops", "vehicles", "stores", "gyms", "real_estate", "bakeries",
    "pet_shops", "accountants", "lawyers", "finance", "trades", "education", "hotels",
    "leisure", "spas", "print", "funeral", "rentals", "services",
]

STATE_NAMES = {
    "AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas", "BA": "Bahia",
    "CE": "Ceará", "DF": "Distrito Federal", "ES": "Espírito Santo", "GO": "Goiás",
    "MA": "Maranhão", "MT": "Mato Grosso", "MS": "Mato Grosso do Sul", "MG": "Minas Gerais",
    "PA": "Pará", "PB": "Paraíba", "PR": "Paraná", "PE": "Pernambuco", "PI": "Piauí",
    "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte", "RS": "Rio Grande do Sul",
    "RO": "Rondônia", "RR": "Roraima", "SC": "Santa Catarina", "SP": "São Paulo",
    "SE": "Sergipe", "TO": "Tocantins",
}


def overpass_filters(category):
    if category in CATEGORIES:
        return CATEGORIES[category]["filters"]
    filters = []
    for key in CATEGORY_ORDER:
        filters.extend(CATEGORIES[key]["filters"])
    return filters


# ---------------------------------------------------------------- geocoding

def http_json(url, timeout=20, data=None):
    req = urllib.request.Request(url, data=data, headers={
        "User-Agent": UA,
        "Accept": "application/json",
    })
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return json.loads(resp.read().decode(charset, "ignore"))


def _nominatim_search(params):
    query = urllib.parse.urlencode(params)
    return http_json(f"https://nominatim.openstreetmap.org/search?{query}", timeout=20)


def _geo_from_item(item, scope, uf=""):
    s, n, w, e = [float(x) for x in item["boundingbox"]]
    osm_type = item.get("osm_type") or ""
    osm_id = item.get("osm_id")
    area_id = None
    if osm_id:
        try:
            osm_id_int = int(osm_id)
            area_id = 3600000000 + osm_id_int if osm_type == "relation" else osm_id_int
        except (TypeError, ValueError):
            area_id = None
    addr = item.get("address") or {}
    # display_name costuma vir como "Nome, ..."; para estado usamos o nome oficial.
    display_name = item["display_name"].split(",")[0].strip()
    if scope == "state":
        display_name = STATE_NAMES.get((uf or "").upper(), display_name)
    return {
        "name": display_name,
        "display": item["display_name"],
        "lat": float(item["lat"]),
        "lon": float(item["lon"]),
        "bbox": [s, w, n, e],
        "scope": scope,
        "uf": (uf or addr.get("state_code") or "").upper(),
        "osm_type": osm_type,
        "osm_id": osm_id,
        "area_id": area_id,
    }


def geocode_state(uf, country):
    uf = (uf or "").strip().upper()
    country = (country or "Brasil").strip() or "Brasil"
    if uf not in STATE_NAMES:
        raise LookupError("Escolha um estado válido para varrer o estado inteiro.")
    key = f"__state__|{uf.lower()}|{country.lower()}"
    cached = cache_get("geo", key)
    if cached:
        return cached
    state_name = STATE_NAMES[uf]
    # Busca estruturada por estado: evita confundir "São Paulo" (cidade) com o estado.
    params = {
        "state": state_name, "country": country, "featuretype": "state",
        "format": "jsonv2", "limit": 3, "accept-language": "pt-BR", "addressdetails": 1,
    }
    data = _nominatim_search(params)
    if not data:
        params = {
            "q": f"{state_name}, {country}", "format": "jsonv2", "limit": 3,
            "accept-language": "pt-BR", "addressdetails": 1,
        }
        data = _nominatim_search(params)
    if not data:
        raise LookupError("Estado não encontrado. Confira a UF escolhida.")

    def _state_score(item):
        try:
            s, n, w, e = [float(x) for x in item["boundingbox"]]
            area = abs(n - s) * abs(e - w)
        except Exception:
            area = 0
        addr_state = ((item.get("address") or {}).get("state") or "")
        # Prefere o limite estadual (bbox grande) ao município homônimo (ex.: São Paulo).
        return (1 if addr_state == state_name else 0, area)

    chosen = max(data, key=_state_score)
    geo = _geo_from_item(chosen, "state", uf)
    cache_set("geo", key, geo, GEO_TTL)
    return geo


def geocode_city(city, uf, country):
    city = (city or "").strip()
    uf = (uf or "").strip().upper()
    country = (country or "Brasil").strip() or "Brasil"
    if not city:
        return geocode_state(uf, country)
    key = f"{city.strip().lower()}|{uf.strip().lower()}|{country.strip().lower()}"
    cached = cache_get("geo", key)
    if cached:
        return cached
    q = ", ".join([x for x in (city, uf, country) if x])
    params = {
        "q": q, "format": "jsonv2", "limit": 1,
        "accept-language": "pt-BR", "addressdetails": 1,
    }
    data = _nominatim_search(params)
    if not data:
        raise LookupError("Cidade não encontrada. Confira o nome ou o estado.")
    item = data[0]
    s, n, w, e = [float(x) for x in item["boundingbox"]]
    if (n - s) * (e - w) > 9:  # bbox gigante = resultado ruim
        raise LookupError("Localização muito ampla. Informe cidade e estado.")
    geo = _geo_from_item(item, "city", uf)
    cache_set("geo", key, geo, GEO_TTL)
    return geo


# ---------------------------------------------------------------- overpass

def overpass_query(geo, category, term, limit):
    s, w, n, e = geo["bbox"]
    is_state = geo.get("scope") == "state"
    if is_state and geo.get("area_id"):
        suffix = f"(area:{int(geo['area_id'])})"
        query_timeout = 180
        http_timeout = 195
        attempts = 2
    else:
        suffix = f"({s:.6f},{w:.6f},{n:.6f},{e:.6f})"
        query_timeout = 60
        http_timeout = 70
        attempts = 3
    parts = []
    if term:
        safe = term.replace("\\", "\\\\").replace('"', '\\"')
        parts.append(f'  nwr["name"~"{safe}",i]{suffix};')
    if category != "term":
        for key, regex in overpass_filters(category):
            parts.append(f'  nwr["{key}"~"{regex}"]{suffix};')
    if not parts:
        for key, regex in overpass_filters("all"):
            parts.append(f'  nwr["{key}"~"{regex}"]{suffix};')
    query = f"[out:json][timeout:{query_timeout}];\n(\n" + "\n".join(parts) + f"\n);\nout center tags qt {limit};"
    body = urllib.parse.urlencode({"data": query}).encode()
    last_error = None
    for attempt in range(attempts):
        try:
            return http_json(OVERPASS_URL, timeout=http_timeout, data=body)
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code in (429, 500, 502, 503, 504) and attempt < attempts - 1:
                time.sleep(2 + attempt * 4)
                continue
            break
        except (urllib.error.URLError, socket.timeout, TimeoutError) as exc:
            last_error = exc
            if attempt < attempts - 1:
                time.sleep(2 + attempt * 2)
                continue
            break
    raise RuntimeError("A fonte pública (OpenStreetMap) não respondeu. Tente de novo em instantes.") from last_error


def deep_cache_key(geo, category, term, limit):
    s, w, n, e = geo["bbox"]
    return (round(s, 3), round(w, 3), round(n, 3), round(e, 3), category, term.lower(), limit)


def deep_cache_get(key):
    with _cache_lock:
        entry = _cache.get(("deep", key))
    if not entry:
        return None
    ts, value = entry
    if time.time() - ts > CACHE_TTL:
        return None
    return value


def deep_cache_put(key, value):
    with _cache_lock:
        _cache[("deep", key)] = (time.time(), value)


# ---------------------------------------------------------------- normalização

def first_tag(tags, keys):
    for key in keys:
        value = tags.get(key)
        if value and value.strip():
            return value.strip()
    return ""


def tag_list(tags, keys):
    out = []
    for key in keys:
        value = tags.get(key)
        if not value:
            continue
        for piece in re.split(r"[;,]", value):
            piece = piece.strip()
            if piece and piece not in out:
                out.append(piece)
    return out


def normalize_phone(raw):
    raw = raw.strip()
    if not raw:
        return ""
    digits = re.sub(r"[^\d+]", "", raw)
    if digits.startswith("+"):
        return raw
    if len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    if len(digits) in (10, 11):
        ddd = digits[:2]
        rest = digits[2:]
        if len(rest) == 9:
            return f"+55 {ddd} {rest[:5]}-{rest[5:]}"
        return f"+55 {ddd} {rest[:4]}-{rest[4:]}"
    return raw


SOCIAL_KEYS = [
    "contact:instagram", "contact:facebook", "contact:tiktok", "contact:whatsapp",
    "instagram", "facebook", "tiktok", "whatsapp", "twitter", "contact:twitter",
    "contact:telegram", "telegram", "contact:youtube", "youtube", "linkedin",
]


def normalize_url(url):
    url = url.strip()
    if not url:
        return ""
    if url.startswith("//"):
        return "https:" + url
    if not re.match(r"^https?://", url, re.I):
        return "https://" + url
    return url


def social_url(key, value):
    v = value.strip()
    if v.startswith("http"):
        return v
    handle = v.lstrip("@")
    if "instagram" in key:
        return f"https://instagram.com/{handle}"
    if "facebook" in key:
        return f"https://facebook.com/{handle}"
    if "tiktok" in key:
        return f"https://tiktok.com/@{handle}"
    if "telegram" in key:
        return f"https://t.me/{handle}"
    if "twitter" in key:
        return f"https://x.com/{handle}"
    if "youtube" in key:
        return f"https://youtube.com/@{handle}"
    if "linkedin" in key:
        return f"https://linkedin.com/company/{handle}"
    return v


def detect_category(tags):
    amenity = tags.get("amenity") or ""
    shop = tags.get("shop") or ""
    office = tags.get("office") or ""
    leisure = tags.get("leisure") or ""
    tourism = tags.get("tourism") or ""
    craft = tags.get("craft") or ""
    if amenity == "restaurant":
        return "Restaurante"
    if amenity == "cafe":
        return "Cafeteria"
    if amenity == "fast_food":
        return "Fast food"
    if amenity in ("bar", "pub", "biergarten"):
        return "Bar"
    if amenity == "food_court":
        return "Praça de alimentação"
    if shop in ("supermarket", "convenience", "kiosk"):
        return "Mercado"
    if shop in ("barber", "hairdresser", "beauty"):
        return "Barbearia / salão"
    if amenity in ("clinic", "doctors"):
        return "Clínica"
    if amenity == "dentist":
        return "Dentista"
    if shop == "chemist" or amenity == "pharmacy":
        return "Farmácia"
    if shop in ("car_repair", "motorcycle_repair", "tyres", "bicycle_repair_station"):
        return "Oficina"
    if shop in ("car", "motorcycle", "car_parts", "bicycle", "car_wash") or amenity in ("fuel", "vehicle_inspection"):
        return "Veículos / auto peças"
    if leisure in ("fitness_centre", "sports_centre") or amenity == "gym":
        return "Academia"
    if office == "estate_agent":
        return "Imobiliária"
    if shop in ("bakery", "pastry"):
        return "Padaria"
    if shop in ("pet", "pet_grooming"):
        return "Pet shop"
    if office in ("accountant", "tax_advisor"):
        return "Contabilidade"
    if office == "lawyer":
        return "Advocacia"
    if amenity in ("bank", "bureau_de_change") or office in ("financial_advisor", "insurance", "credit_union"):
        return "Banco / finanças"
    if craft:
        return "Prestador / obra"
    if amenity in ("school", "university", "college", "library", "language_school", "driving_school", "music_school", "kindergarten", "childcare"):
        return "Escola"
    if tourism in ("hotel", "hostel", "guest_house", "apartment", "motel"):
        return "Hospedagem"
    if tourism in ("museum", "attraction", "gallery"):
        return "Turismo"
    if leisure in ("cinema", "theatre", "nightclub", "arts_centre", "amphitheatre", "marina", "dance") or amenity in ("community_centre", "events_venue", "casino", "gambling"):
        return "Lazer / eventos"
    if shop in ("massage", "tattoo") or leisure in ("sauna", "spa"):
        return "Spa / massagem"
    if shop in ("copyshop", "copy_shop", "printing_shop"):
        return "Copiadora / gráfica"
    if amenity == "funeral_home" or shop == "funeral_directors":
        return "Funerária"
    if amenity in ("car_rental", "bicycle_rental", "boat_rental") or shop == "rental":
        return "Locadora"
    if shop:
        return shop.replace("_", " ").capitalize()
    if office:
        return office.replace("_", " ").capitalize()
    if tourism:
        return tourism.replace("_", " ").capitalize()
    if amenity:
        return amenity.replace("_", " ").capitalize()
    if leisure:
        return leisure.replace("_", " ").capitalize()
    return "Empresa local"


def is_excluded(category, tags):
    meta = CATEGORIES.get(category)
    if not meta:
        return False
    excluded = meta.get("exclude_shop")
    if excluded and tags.get("shop") in excluded:
        return True
    return False


def build_address(tags):
    street = first_tag(tags, ["addr:street", "addr:place"])
    number = first_tag(tags, ["addr:housenumber"])
    suburb = first_tag(tags, ["addr:suburb", "addr:district"])
    city = first_tag(tags, ["addr:city", "addr:town", "addr:village"])
    postcode = first_tag(tags, ["addr:postcode"])
    street_line = " ".join(x for x in [street, number] if x)
    tail = " · ".join(x for x in [suburb, city] if x)
    parts = [x for x in [street_line, tail] if x]
    if postcode:
        parts.append(f"CEP {postcode}")
    return " · ".join(parts)


def normalize_element(element, geo, category):
    tags = element.get("tags") or {}
    name = first_tag(tags, ["name", "name:pt", "brand", "operator", "official_name"])
    if not name:
        return None
    if is_excluded(category, tags):
        return None
    lat = element.get("lat")
    lon = element.get("lon")
    if lat is None and element.get("center"):
        lat = element["center"].get("lat")
        lon = element["center"].get("lon")
    if lat is None:
        return None

    phones = [normalize_phone(p) for p in tag_list(tags, ["phone", "contact:phone", "mobile", "contact:mobile"])]
    phones = [p for p in dict.fromkeys(phones) if p]
    website = normalize_url(first_tag(tags, ["website", "contact:website", "url", "contact:url"]))
    socials = []
    for key in SOCIAL_KEYS:
        if tags.get(key):
            socials.append({
                "kind": key.split(":")[-1],
                "handle": tags[key].strip().lstrip("@"),
                "url": social_url(key, tags[key]),
            })
    emails = tag_list(tags, ["email", "contact:email"])
    address = build_address(tags) or geo["display"].split(",")[0]
    osm_type = element.get("type") or "node"
    osm_id = str(element.get("id"))

    extras = {}
    for key in [
        "opening_hours", "cuisine", "brand", "operator", "description", "wheelchair",
        "takeaway", "delivery", "outdoor_seating", "capacity", "shop", "amenity",
        "office", "craft", "leisure", "tourism", "healthcare", "network", "ref",
        "addr:street", "addr:housenumber", "addr:postcode", "addr:suburb", "addr:city",
        "phone", "contact:phone", "email", "contact:email", "website", "contact:website",
        "check_date", "survey:date", "start_date",
    ]:
        if tags.get(key):
            extras[key] = tags[key]

    city_value = first_tag(tags, ["addr:city", "addr:town", "addr:village"])
    if not city_value and geo.get("scope") != "state":
        city_value = geo["name"]
    has_website = bool(website)
    return {
        "id": f"{osm_type}/{osm_id}",
        "source": "osm",
        "sources": ["osm"],
        "googlePlaceId": "",
        "googleMapsUri": "",
        "osmType": osm_type,
        "osmId": osm_id,
        "name": name,
        "category": detect_category(tags),
        "city": city_value,
        "state": geo.get("uf") or (geo["display"].split(", ")[-2] if "," in geo["display"] else ""),
        "address": address,
        "addressParts": {
            "street": first_tag(tags, ["addr:street"]),
            "number": first_tag(tags, ["addr:housenumber"]),
            "district": first_tag(tags, ["addr:suburb", "addr:district"]),
            "city": first_tag(tags, ["addr:city", "addr:town", "addr:village"]),
            "postcode": first_tag(tags, ["addr:postcode"]),
        },
        "phones": phones,
        "phone": phones[0] if phones else "",
        "emails": emails,
        "email": emails[0] if emails else "",
        "website": website,
        "socials": socials,
        "lat": float(lat),
        "lon": float(lon),
        "osmUrl": f"https://www.openstreetmap.org/{osm_type}/{osm_id}",
        "mapsUrl": f"https://www.google.com/maps/search/?api=1&query={lat},{lon}",
        "extras": extras,
        "tags": dict(sorted(tags.items())),
        "websiteState": "none" if not has_website else "unverified",
        "websiteCode": None,
        "websiteFinal": website if has_website else "",
        "score": 0,
        "level": "low",
        "checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }


# ---------------------------------------------------------------- Google Maps (Places API)

def http_json_post(url, payload, extra_headers=None, timeout=25):
    headers = {
        "User-Agent": UA,
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    if extra_headers:
        headers.update(extra_headers)
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            charset = resp.headers.get_content_charset() or "utf-8"
            return json.loads(resp.read().decode(charset, "ignore"))
    except urllib.error.HTTPError as exc:
        detail = ""
        try:
            raw = exc.read().decode("utf-8", "ignore")
            parsed = json.loads(raw)
            detail = (parsed.get("error") or {}).get("message", "") if isinstance(parsed, dict) else ""
        except Exception:
            pass
        raise RuntimeError(f"Google Maps recusou a busca ({exc.code})" + (f": {detail}" if detail else "") + ".") from exc


def _humanize_type(value):
    text = re.sub(r"[_]+", " ", str(value or "")).strip()
    return text[:1].upper() + text[1:] if text else ""


def _address_component(components, type_name, short=False):
    for comp in components or []:
        if type_name in (comp.get("types") or []):
            return comp.get("shortText" if short else "longText") or ""
    return ""


def normalize_google_place(place, geo, category):
    place_id = place.get("id") or ""
    name = ((place.get("displayName") or {}).get("text") or "").strip()
    location = place.get("location") or {}
    lat = location.get("latitude")
    lon = location.get("longitude")
    if not name or lat is None or lon is None:
        return None

    phones = []
    for raw in (place.get("internationalPhoneNumber"), place.get("nationalPhoneNumber")):
        if raw:
            phones.append(normalize_phone(raw))
    phones = [p for p in dict.fromkeys(phones) if p]
    website = normalize_url(place.get("websiteUri") or "")
    components = place.get("addressComponents") or []
    street = " ".join(x for x in [
        _address_component(components, "route"),
        _address_component(components, "street_number"),
    ] if x)
    district = (
        _address_component(components, "neighborhood")
        or _address_component(components, "sublocality_level_1")
        or _address_component(components, "sublocality")
    )
    city_comp = _address_component(components, "locality") or _address_component(components, "administrative_area_level_2")
    state_comp = _address_component(components, "administrative_area_level_1", short=True)
    postcode = _address_component(components, "postal_code")
    address = place.get("formattedAddress") or place.get("shortFormattedAddress") or geo["display"].split(",")[0]

    primary_type = place.get("primaryType") or ""
    primary_label = ((place.get("primaryTypeDisplayName") or {}).get("text") or "").strip()
    types = place.get("types") or []
    fallback_label = ""
    for candidate in types:
        if candidate not in ("point_of_interest", "establishment"):
            fallback_label = _humanize_type(candidate)
            break
    meta = CATEGORIES.get(category) or {}
    category_label = primary_label or _humanize_type(primary_type) or fallback_label or meta.get("singular") or "Empresa local"

    opening_hours = ""
    regular = place.get("regularOpeningHours") or {}
    descs = regular.get("weekdayDescriptions") or []
    if descs:
        opening_hours = "; ".join(descs)

    extras = {}
    if opening_hours:
        extras["opening_hours"] = opening_hours
    if types:
        extras["google:types"] = ", ".join(types)
    if primary_type:
        extras["google:primary_type"] = primary_type
    if place.get("businessStatus"):
        extras["google:business_status"] = place["businessStatus"]

    tags = {}
    if place_id:
        tags["google:place_id"] = place_id
    if types:
        tags["google:types"] = ", ".join(types)
    if primary_type:
        tags["google:primary_type"] = primary_type

    maps_url = place.get("googleMapsUri") or f"https://www.google.com/maps/search/?api=1&query={lat},{lon}"
    return {
        "id": f"google/{place_id}" if place_id else f"google/{lat},{lon}",
        "source": "google",
        "sources": ["google"],
        "googlePlaceId": place_id,
        "googleMapsUri": place.get("googleMapsUri") or "",
        "osmType": "",
        "osmId": "",
        "name": name,
        "category": category_label,
        "city": city_comp or ("" if geo.get("scope") == "state" else geo["name"]),
        "state": state_comp or geo.get("uf", ""),
        "address": address,
        "addressParts": {
            "street": street,
            "number": _address_component(components, "street_number"),
            "district": district,
            "city": city_comp,
            "postcode": postcode,
        },
        "phones": phones,
        "phone": phones[0] if phones else "",
        "emails": [],
        "email": "",
        "website": website,
        "socials": [],
        "lat": float(lat),
        "lon": float(lon),
        "osmUrl": "",
        "mapsUrl": maps_url,
        "extras": extras,
        "tags": dict(sorted(tags.items())),
        "websiteState": "none" if not website else "unverified",
        "websiteCode": None,
        "websiteFinal": website if website else "",
        "score": 0,
        "level": "low",
        "checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }


def google_places_search(geo, category, term, limit):
    if not GOOGLE_PLACES_API_KEY:
        raise RuntimeError("Google Maps não configurado: defina GOOGLE_PLACES_API_KEY no servidor para buscar pelo Google.")
    meta = CATEGORIES.get(category) or {}
    query_term = (term or meta.get("google") or meta.get("singular") or "negócios locais").strip()
    uf = (geo.get("uf") or "").upper()
    state_name = STATE_NAMES.get(uf, uf)
    if geo.get("scope") == "state":
        text_query = f"{query_term} no estado de {state_name} {uf}".strip()
    else:
        text_query = f"{query_term} em {geo['name']} {uf}".strip()

    s, w, n, e = geo["bbox"]
    payload = {
        "textQuery": text_query,
        "pageSize": min(20, max(1, int(limit or 20))),
        "languageCode": "pt-BR",
        "regionCode": "BR",
    }
    if geo.get("scope") == "state":
        payload["locationBias"] = {
            "rectangle": {
                "low": {"latitude": s, "longitude": w},
                "high": {"latitude": n, "longitude": e},
            }
        }
    else:
        dy_km = abs(n - s) * 111.0
        dx_km = abs(e - w) * 111.0 * max(0.2, math.cos(math.radians(geo["lat"])))
        radius = math.sqrt(dx_km * dx_km + dy_km * dy_km) / 2 * 1000
        radius = max(3000.0, min(50000.0, radius))
        payload["locationBias"] = {
            "circle": {
                "center": {"latitude": geo["lat"], "longitude": geo["lon"]},
                "radius": radius,
            }
        }

    field_mask = ",".join([
        "places.id", "places.displayName", "places.formattedAddress", "places.shortFormattedAddress",
        "places.addressComponents", "places.location", "places.types", "places.primaryType",
        "places.primaryTypeDisplayName", "places.nationalPhoneNumber", "places.internationalPhoneNumber",
        "places.websiteUri", "places.googleMapsUri", "places.regularOpeningHours", "places.businessStatus",
        "nextPageToken",
    ])
    headers = {
        "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask": field_mask,
    }

    items = []
    seen = set()
    page_token = None
    for _page in range(3):  # Places (New) retorna no máximo 60 resultados por consulta
        body = dict(payload)
        if page_token:
            body["pageToken"] = page_token
        data = http_json_post(GOOGLE_PLACES_URL, body, headers)
        for place in data.get("places") or []:
            item = normalize_google_place(place, geo, category)
            if not item or item["id"] in seen:
                continue
            # No recorte estadual, descarta fichas de outro estado se a API informar a UF.
            comps = place.get("addressComponents") or []
            place_uf = _address_component(comps, "administrative_area_level_1", short=True)
            if geo.get("scope") == "state" and place_uf and uf and place_uf.upper() != uf:
                continue
            seen.add(item["id"])
            items.append(item)
            if len(items) >= int(limit or MAX_RESULTS):
                break
        page_token = data.get("nextPageToken")
        if not page_token or len(items) >= int(limit or MAX_RESULTS):
            break
    return items


def _norm_key(value):
    text = unicodedata.normalize("NFKD", str(value or "")).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


def _phone_key(item):
    digits = re.sub(r"\D", "", " ".join(item.get("phones") or []))
    if digits.startswith("55") and len(digits) > 10:
        digits = digits[2:]
    return digits[-11:] if len(digits) >= 10 else digits


def _distance_km(a, b):
    lat1, lon1 = math.radians(a["lat"]), math.radians(a["lon"])
    lat2, lon2 = math.radians(b["lat"]), math.radians(b["lon"])
    dlat, dlon = lat2 - lat1, lon2 - lon1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 6371 * 2 * math.asin(min(1, math.sqrt(h)))


def _same_place(a, b):
    phone_a, phone_b = _phone_key(a), _phone_key(b)
    if phone_a and phone_b:
        return phone_a[-10:] == phone_b[-10:]
    return _norm_key(a.get("name")) == _norm_key(b.get("name")) and _norm_key(a.get("name")) != "" and _distance_km(a, b) < 0.35


def merge_google_items(items_by_id, google_items):
    merged = dict(items_by_id)
    for google_item in google_items:
        match = None
        for existing in list(merged.values()):
            if _same_place(existing, google_item):
                match = existing
                break
        if not match:
            merged[google_item["id"]] = google_item
            continue

        sources = []
        for src in (match.get("sources") or []) + (google_item.get("sources") or []):
            if src not in sources:
                sources.append(src)
        match["sources"] = sources
        match["source"] = "both" if len(sources) > 1 else sources[0]
        match["googlePlaceId"] = google_item.get("googlePlaceId", "")
        match["googleMapsUri"] = google_item.get("googleMapsUri", "")
        if google_item.get("mapsUrl") and not match.get("googleMapsUri"):
            match["googleMapsUri"] = google_item["mapsUrl"]

        phones = list(dict.fromkeys((match.get("phones") or []) + (google_item.get("phones") or [])))
        match["phones"] = phones
        match["phone"] = phones[0] if phones else ""
        emails = list(dict.fromkeys((match.get("emails") or []) + (google_item.get("emails") or [])))
        match["emails"] = emails
        match["email"] = emails[0] if emails else ""

        seen_socials = {(s.get("kind"), s.get("url")) for s in match.get("socials") or []}
        for social in google_item.get("socials") or []:
            key = (social.get("kind"), social.get("url"))
            if key not in seen_socials:
                match.setdefault("socials", []).append(social)
                seen_socials.add(key)

        if not match.get("website") and google_item.get("website"):
            match["website"] = google_item["website"]
            match["websiteState"] = google_item["websiteState"]
            match["websiteFinal"] = google_item.get("websiteFinal", "")
        if len(google_item.get("address") or "") > len(match.get("address") or ""):
            match["address"] = google_item["address"]
        for key, value in (google_item.get("addressParts") or {}).items():
            if value and not (match.get("addressParts") or {}).get(key):
                match.setdefault("addressParts", {})[key] = value
        for key, value in (google_item.get("extras") or {}).items():
            match.setdefault("extras", {}).setdefault(key, value)
        for key, value in (google_item.get("tags") or {}).items():
            match.setdefault("tags", {})[key] = value
    return merged


# ---------------------------------------------------------------- verificação de site

PARKING_MARKERS = (
    "domain for sale", "buy this domain", "this domain is for sale", "domain is parked",
    "sedoparking", "parkingcrew", "hugedomains", "afternic", "dan.com/buy-domain",
    "godaddy.com/domainsearch", "namecheap.com/domains", "domain parking",
    "este domínio está à venda", "dominio a venda", "página em construção",
    "site em construção", "under construction", "coming soon", "em breve",
)


def verify_site(url):
    if not url:
        return {"state": "none", "code": None, "final": ""}
    cached = cache_get("verify", url)
    if cached:
        return cached

    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    result = {"state": "error", "code": None, "final": url}

    def request(method):
        req = urllib.request.Request(url, method=method, headers={
            "User-Agent": UA,
            "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "pt-BR,pt;q=0.9",
        })
        return urllib.request.urlopen(req, timeout=6, context=ctx)

    resp = None
    try:
        try:
            resp = request("HEAD")
        except urllib.error.HTTPError as exc:
            if exc.code in (405, 403, 400, 501):
                resp = request("GET")
            else:
                raise
        with resp:
            result["code"] = getattr(resp, "status", None) or resp.getcode()
            result["final"] = resp.geturl()
            if result["code"] and result["code"] < 400:
                result["state"] = "ok"
                content_type = (resp.headers.get("content-type") or "").lower()
                if "text/html" in content_type:
                    body = resp.read(18000).decode("utf-8", "ignore").lower()
                    if any(marker in body for marker in PARKING_MARKERS):
                        result["state"] = "parked"
    except urllib.error.HTTPError as exc:
        result["code"] = exc.code
        result["state"] = "error" if exc.code >= 500 else "blocked" if exc.code in (401, 403, 429) else "error"
    except (ssl.SSLError, socket.timeout, TimeoutError, urllib.error.URLError, OSError):
        result["state"] = "error"
    cache_set("verify", url, result, VERIFY_TTL)
    return result


def apply_verification(item, verification):
    item["websiteState"] = verification["state"]
    item["websiteCode"] = verification.get("code")
    if verification.get("final"):
        item["websiteFinal"] = verification["final"]


# ---------------------------------------------------------------- score

def compute_score(item):
    score = 35
    has_site = bool(item["website"])
    has_social = bool(item["socials"])
    has_phone = bool(item["phones"])
    has_email = bool(item["email"])
    has_hours = bool(item["extras"].get("opening_hours"))
    has_street = bool(item["addressParts"]["street"])

    if not has_site:
        score += 30
        if has_social:
            score += 6
        if has_phone:
            score += 8
        if has_email:
            score += 6
        if has_hours:
            score += 4
        if has_street:
            score += 3
        if not (has_social or has_phone or has_email):
            score -= 12
    else:
        state = item["websiteState"]
        if state == "ok":
            score -= 28
        elif state == "parked":
            score += 14
        elif state == "error":
            score += 18
        elif state == "blocked":
            score += 2
        else:
            score -= 6
        if has_social:
            score += 2
        if has_phone:
            score += 2

    score = max(0, min(100, int(round(score))))
    item["score"] = score
    item["level"] = "high" if score >= 70 else "medium" if score >= 45 else "low"
    return item


def sort_results(items):
    return sorted(items, key=lambda x: (-x["score"], x["name"].lower()))


# ---------------------------------------------------------------- jobs

_jobs = {}
_jobs_lock = threading.Lock()
_jobs_order = []


def job_set(job_id, **fields):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if job is None:
            return
        job.update(fields)
        job["updatedAt"] = time.time()


def job_get(job_id):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            return None
        payload = dict(job)
    payload.pop("results", None)
    return payload


def job_snapshot(job_id, include_results=True):
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            return None
        payload = dict(job)
        if include_results:
            payload["results"] = list(job["results"].values())
        else:
            payload.pop("results", None)
    return payload


def prune_jobs():
    now = time.time()
    with _jobs_lock:
        for job_id in list(_jobs_order):
            job = _jobs.get(job_id)
            if not job:
                _jobs_order.remove(job_id)
                continue
            if now - job["updatedAt"] > 1800:
                _jobs.pop(job_id, None)
                _jobs_order.remove(job_id)


def run_search_job(job_id, params):
    started = time.time()
    category = params["category"]
    term = params["term"]
    source = params.get("source") or "osm"
    if source not in ("osm", "google", "both"):
        source = "osm"
    try:
        is_state = not (params.get("city") or "").strip()
        job_set(
            job_id, state="geocoding", progress=4,
            phase="Localizando o estado inteiro" if is_state else "Localizando a cidade",
        )
        geo = geocode_city(params["city"], params["state"], params["country"])
        is_state = geo.get("scope") == "state"
        cap = STATE_MAX_RESULTS if is_state else MAX_RESULTS
        try:
            requested = int(params.get("limit") or cap)
        except (TypeError, ValueError):
            requested = cap
        limit = max(1, min(requested, cap))

        use_osm = source in ("osm", "both")
        use_google = source in ("google", "both")
        job_set(
            job_id, geo=geo, progress=12,
            phase="Consultando o Google Maps" if source == "google" else "Lendo dados do OpenStreetMap",
        )

        items = {}
        fast_items = []
        degraded = False
        google_error = ""
        google_count = 0

        if use_osm:
            # fase rápida: Nominatim devolve alguns POIs em ~1s
            if not term:
                fast_items = nominatim_fast(geo, category)
                if fast_items:
                    job_set(job_id, results={x["id"]: compute_score(x) for x in fast_items},
                            state="fast", phase="Resultados rápidos — ampliando a varredura", progress=20)

            cache_key = deep_cache_key(geo, category, term, limit)
            deep = deep_cache_get(cache_key)
            if deep is not None:
                job_set(job_id, phase="Usando resultados recentes em cache", progress=40)
            else:
                try:
                    deep = overpass_query(geo, category, term, limit)
                    deep_cache_put(cache_key, deep)
                except Exception as exc:  # noqa: BLE001
                    if not fast_items and source == "osm":
                        raise
                    degraded = True
                    deep = {"elements": []}
                    job_set(job_id, phase="A varredura completa falhou — seguindo com resultados rápidos", progress=40)
                    print(f"[warn] overpass falhou: {exc}", flush=True)
            elements = deep.get("elements", [])
            job_set(job_id, phase=f"Lendo {len(elements)} registros", progress=55)

            for element in elements:
                try:
                    item = normalize_element(element, geo, category if category != "term" else "all")
                except Exception:
                    item = None
                if item:
                    items[item["id"]] = compute_score(item)

            for item in fast_items:
                key = item["id"]
                if key not in items:
                    items[key] = compute_score(item)
                else:
                    # mantém o registro mais rico (Overpass tem todos os tags)
                    pass

        if use_google:
            job_set(job_id, phase="Consultando o Google Maps", progress=62 if use_osm else 35)
            try:
                google_items = google_places_search(geo, category, term, limit)
                google_count = len(google_items)
            except Exception as exc:  # noqa: BLE001
                if source == "google":
                    raise
                google_error = str(exc)
                print(f"[warn] google places falhou: {exc}", flush=True)
                google_items = []
            if google_items:
                if use_osm:
                    items = merge_google_items(items, google_items)
                else:
                    items = {x["id"]: compute_score(x) for x in google_items}
                for item in items.values():
                    compute_score(item)
                job_set(job_id, phase=f"Google Maps: {google_count} fichas lidas", progress=68 if use_osm else 60)

        result_list = sort_results(list(items.values()))
        job_set(job_id, results={x["id"]: x for x in result_list}, state="deep",
                progress=72, count=len(result_list), phase="Verificando sites encontrados")

        # verificação de domínios
        targets = [x for x in result_list if x["website"]][:VERIFY_LIMIT]
        verified = 0
        if targets:
            def work(item):
                return item, verify_site(item["website"])

            with concurrent.futures.ThreadPoolExecutor(max_workers=VERIFY_WORKERS) as pool:
                for item, verification in pool.map(work, targets):
                    apply_verification(item, verification)
                    compute_score(item)
                    verified += 1
                    with _jobs_lock:
                        current = _jobs.get(job_id)
                        if current:
                            current["results"][item["id"]] = item
                    job_set(job_id, progress=72 + int(24 * verified / len(targets)),
                            phase=f"Verificando domínios ({verified}/{len(targets)})")

        final = sort_results(job_snapshot(job_id)["results"])
        if source == "google":
            notice = (
                "Resultados do Google Maps (Places), consultados agora. "
                "“Sem site” significa sem site na ficha do Google — confira antes de abordar."
            )
        elif source == "both" and google_error:
            notice = (
                "Google Maps não entrou nesta varredura; mostrando OpenStreetMap. "
                "Configure GOOGLE_PLACES_API_KEY no servidor para mesclar as duas fontes."
            )
        elif degraded and google_count:
            notice = (
                "A varredura completa do OpenStreetMap não respondeu agora; mostrando resultados "
                "rápidos e fichas do Google Maps. Tente de novo em alguns minutos para a lista cheia do OSM."
            )
        elif degraded:
            notice = (
                "A varredura completa do OpenStreetMap não respondeu agora; mostrando apenas o "
                "conjunto rápido de resultados. Tente de novo em alguns minutos para a lista cheia."
            )
        elif source == "both":
            notice = (
                "Fontes mescladas: OpenStreetMap + Google Maps. Duplicados foram agrupados por "
                "nome, telefone e localização. “Sem site” é sinal de oportunidade, não prova de ausência."
            )
        else:
            notice = (
                "Dados abertos do OpenStreetMap, consultados agora. "
                "“Sem site no mapa” é um sinal de oportunidade, não uma prova de ausência de site."
            )
        job_set(job_id, state="done", phase="Concluído", progress=100,
                results={x["id"]: x for x in final}, count=len(final),
                notice=notice, tookMs=int((time.time() - started) * 1000),
                finishedAt=time.time())
    except LookupError as exc:
        job_set(job_id, state="error", error=str(exc), phase="Falhou", progress=100)
    except Exception as exc:  # noqa: BLE001
        import traceback
        traceback.print_exc()
        job_set(job_id, state="error", error=str(exc), phase="Falhou", progress=100)


def nominatim_fast(geo, category):
    meta = CATEGORIES.get(category)
    if not meta:
        return []
    term = meta["singular"]
    if geo.get("scope") == "state":
        q = f"{term}, {geo['name']}, Brasil"
    else:
        q = f"{term}, {geo['name']}, {geo['display'].split(', ')[1] if ',' in geo['display'] else ''}"
    params = urllib.parse.urlencode({
        "q": q, "format": "jsonv2", "addressdetails": 1, "extratags": 1,
        "limit": 50, "accept-language": "pt-BR",
    })
    try:
        data = http_json(f"https://nominatim.openstreetmap.org/search?{params}", timeout=12)
    except Exception:
        return []
    allowed_groups = meta.get("fast") or []
    items = []
    for entry in data:
        if allowed_groups:
            entry_class = entry.get("category") or ""
            entry_type = entry.get("type") or ""
            matched = False
            for cls, types in allowed_groups:
                if entry_class == cls and (not types or entry_type in types):
                    matched = True
                    break
            if not matched:
                continue
        elif category == "stores":
            if entry.get("category") != "shop":
                continue
        elif category == "services":
            if entry.get("category") not in ("shop", "office", "craft"):
                continue
        tags = dict(entry.get("extratags") or {})
        tags.setdefault("name", entry.get("name") or "")
        if entry.get("type"):
            key = {"amenity": "amenity", "shop": "shop", "office": "office",
                   "leisure": "leisure", "craft": "craft", "tourism": "tourism"}.get(entry.get("category"))
            if key:
                tags.setdefault(key, entry.get("type"))
        addr = entry.get("address") or {}
        for src, dst in [("road", "addr:street"), ("house_number", "addr:housenumber"),
                         ("city", "addr:city"), ("town", "addr:town"), ("postcode", "addr:postcode"),
                         ("suburb", "addr:suburb")]:
            if addr.get(src):
                tags.setdefault(dst, addr[src])
        element = {
            "type": entry.get("osm_type"), "id": entry.get("osm_id"),
            "lat": entry.get("lat"), "lon": entry.get("lon"), "tags": tags,
        }
        try:
            item = normalize_element(element, geo, category if category != "term" else "all")
        except Exception:
            item = None
        if item:
            items.append(item)
    return items


# ---------------------------------------------------------------- HTTP

MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json",
}

RATE = {}
RATE_LOCK = threading.Lock()


def allow(ip):
    now = time.time()
    with RATE_LOCK:
        bucket = RATE.setdefault(ip, [])
        bucket[:] = [t for t in bucket if now - t < 60]
        if len(bucket) >= 30:
            return False
        bucket.append(now)
        return True


class Handler(BaseHTTPRequestHandler):
    server_version = "SemSite"
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    def send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self.send_json({
                "ok": True,
                "source": "OpenStreetMap",
                "sources": ["osm", "google"] if GOOGLE_PLACES_API_KEY else ["osm"],
                "googleConfigured": bool(GOOGLE_PLACES_API_KEY),
                "time": time.time(),
            })
            return

        if path == "/api/categories":
            self.send_json({
                "categories": [
                    {"id": key, "label": CATEGORIES[key]["label"]} for key in CATEGORY_ORDER
                ]
            })
            return

        if path == "/api/search":
            if not allow(self.client_address[0]):
                self.send_json({"error": "Muitas buscas em pouco tempo. Aguarde um minuto."}, 429)
                return
            query = urllib.parse.parse_qs(parsed.query)
            city = (query.get("city", [""])[0] or "").strip()
            state = (query.get("state", [""])[0] or "").strip()
            country = (query.get("country", ["Brasil"])[0] or "Brasil").strip()
            category = (query.get("category", ["all"])[0] or "all").strip()
            term = (query.get("term", [""])[0] or "").strip()
            source = (query.get("source", ["osm"])[0] or "osm").strip().lower()
            if source not in ("osm", "google", "both"):
                source = "osm"
            state = state.upper()
            if category not in CATEGORIES and category != "all":
                category = "all"
            if not city and not state:
                self.send_json({"error": "Informe o estado — a cidade é opcional e deixa a busca no estado inteiro."}, 400)
                return
            if source == "google" and not GOOGLE_PLACES_API_KEY:
                self.send_json({"error": "Google Maps não configurado: defina GOOGLE_PLACES_API_KEY no servidor."}, 400)
                return
            cache_key = f"{city.lower()}|{state.lower()}|{country.lower()}|{category}|{term.lower()}|{source}"
            cached = cache_get("search", cache_key)
            if cached:
                self.send_json(cached)
                return
            prune_jobs()
            job_id = uuid.uuid4().hex[:12]
            with _jobs_lock:
                _jobs[job_id] = {
                    "id": job_id, "state": "queued", "phase": "Na fila", "progress": 2,
                    "results": {}, "count": 0, "error": None, "notice": "",
                    "city": city, "state": state, "country": country,
                    "category": category, "term": term, "source": source,
                    "createdAt": time.time(), "updatedAt": time.time(),
                }
                _jobs_order.append(job_id)
            threading.Thread(
                target=run_search_job,
                args=(job_id, {"city": city, "state": state, "country": country,
                               "category": category, "term": term, "source": source}),
                daemon=True,
            ).start()
            self.send_json({"jobId": job_id, "state": "queued"}, 202)
            return

        if path.startswith("/api/search/"):
            job_id = path.rsplit("/", 1)[-1]
            snapshot = job_snapshot(job_id)
            if not snapshot:
                self.send_json({"error": "Busca não encontrada."}, 404)
                return
            snapshot.pop("geo", None)
            if snapshot.get("state") == "done":
                key = f"{snapshot['city'].lower()}|{snapshot['state'].lower()}|{snapshot['country'].lower()}|{snapshot['category']}|{snapshot['term'].lower()}|{snapshot.get('source') or 'osm'}"
                cache_set("search", key, snapshot, CACHE_TTL)
            self.send_json(snapshot)
            return

        self.serve_static(path)

    def serve_static(self, path):
        if path == "/":
            path = "/index.html"
        safe = os.path.normpath(path).lstrip("/")
        full = os.path.join(PUBLIC_DIR, safe)
        if not os.path.abspath(full).startswith(PUBLIC_DIR) or not os.path.isfile(full):
            full = os.path.join(PUBLIC_DIR, "index.html")
            if not os.path.isfile(full):
                self.send_json({"error": "Not found"}, 404)
                return
        ext = os.path.splitext(full)[1].lower()
        with open(full, "rb") as handle:
            body = handle.read()
        self.send_response(200)
        self.send_header("Content-Type", MIME.get(ext, "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)


def main():
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    server.daemon_threads = True
    print(f"SemSite rodando em http://localhost:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
