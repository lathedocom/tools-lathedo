import json, re, xml.etree.ElementTree as ET
from pathlib import Path

# Tự động nhận svgworldmap.txt hoặc world.svg
SRC_FILE = Path("svgworldmap.txt") if Path("svgworldmap.txt").exists() else Path("world.svg")
OUT_FILE = Path("LathedoSlide/js/world_map_data.js")

# Ánh xạ mã ISO-2 sang 7 khu vực của LathedoSlide
REGION_BY_ISO = {
    **{c: "sea" for c in ["VN","LA","KH","TH","MM","MY","SG","ID","PH","BN","TL"]},
    **{c: "na" for c in ["US","CA","MX","GL","CU","GT","HN","NI","CR","PA","BZ","SV","JM","HT","DO","BS","PR","TT","BB","LC","VC","GD","AG","DM","KN","KY","BM","TC","VG","VI","AI","MS","AW","CW","BQ","SX","MF","BL","GP","MQ","PM"]},
    **{c: "sa" for c in ["BR","AR","CL","PE","CO","VE","EC","BO","PY","UY","GY","SR","GF","FK","GS"]},
    **{c: "eu" for c in ["GB","IE","FR","DE","ES","PT","IT","NL","BE","LU","CH","AT","PL","CZ","SK","HU","RO","BG","GR","SE","NO","FI","DK","IS","UA","BY","MD","LT","LV","EE","HR","RS","BA","SI","ME","AL","MK","CY","AD","MC","SM","VA","LI","MT","FO","AX","SJ","GI","GG","JE","IM","XK"]},
    **{c: "oc" for c in ["AU","NZ","PG","FJ","SB","VU","NC","PF","WS","TO","FM","KI","MH","PW","NR","TV","GU","MP","AS","CK","NU","TK","WF","PN","NF","CX","CC"]},
    **{c: "af" for c in ["EG","LY","TN","DZ","MA","EH","MR","ML","NE","TD","SD","SS","ER","ET","DJ","SO","KE","UG","TZ","RW","BI","CD","CG","GA","GQ","CM","CF","NG","BJ","TG","GH","CI","LR","SL","GN","GW","GM","SN","BF","AO","ZM","MW","MZ","ZW","BW","NA","ZA","LS","SZ","MG","KM","MU","SC","RE","YT","CV","ST","SH","BV"]},
}

# Việt hóa tên các quốc gia hay dùng (các nước khác giữ tên tiếng Anh gốc)
VI_NAMES = {
    "VN": "Việt Nam", "CN": "Trung Quốc", "US": "Hoa Kỳ", "RU": "Nga", "JP": "Nhật Bản",
    "KR": "Hàn Quốc", "KP": "Triều Tiên", "IN": "Ấn Độ", "GB": "Anh", "FR": "Pháp",
    "DE": "Đức", "IT": "Ý", "ES": "Tây Ban Nha", "PT": "Bồ Đào Nha", "AU": "Úc",
    "CA": "Canada", "BR": "Brazil", "AR": "Argentina", "MX": "Mexico", "TH": "Thái Lan",
    "LA": "Lào", "KH": "Campuchia", "ID": "Indonesia", "MY": "Malaysia", "SG": "Singapore",
    "PH": "Philippines", "MM": "Myanmar", "TW": "Đài Loan", "UA": "Ukraine", "PL": "Ba Lan",
    "NL": "Hà Lan", "BE": "Bỉ", "CH": "Thụy Sĩ", "SE": "Thụy Điển", "NO": "Na Uy",
    "FI": "Phần Lan", "DK": "Đan Mạch", "GR": "Hy Lạp", "TR": "Thổ Nhĩ Kỳ", "EG": "Ai Cập",
    "ZA": "Nam Phi", "SA": "Ả Rập Xê Út", "AE": "UAE", "IL": "Israel", "IR": "Iran",
    "IQ": "Iraq", "NZ": "New Zealand", "CU": "Cuba", "CI": "Bờ Biển Ngà", "CW": "Curaçao",
}

def calc_mainland_center(d: str):
    """Tính tâm (lx, ly) của phần đất liền lớn nhất (tránh bị lệch ra biển do đảo nhỏ)."""
    tokens = re.findall(r"[MmLlHhVvCcSsQqTtAaZz]|-?\d*\.?\d+(?:[eE][+-]?\d+)?", d)
    cx = cy = sx = sy = 0.0
    cmd = ""
    i = 0

    best_area = -1.0
    best_center = (0.0, 0.0)
    min_x = min_y = float("inf")
    max_x = max_y = float("-inf")

    def flush():
        nonlocal best_area, best_center, min_x, min_y, max_x, max_y
        if min_x != float("inf"):
            area = max(0.01, (max_x - min_x) * (max_y - min_y))
            if area > best_area:
                best_area = area
                best_center = ((min_x + max_x) / 2.0, (min_y + max_y) / 2.0)
        min_x = min_y = float("inf")
        max_x = max_y = float("-inf")

    def upd(x, y):
        nonlocal min_x, min_y, max_x, max_y
        if x < min_x: min_x = x
        if x > max_x: max_x = x
        if y < min_y: min_y = y
        if y > max_y: max_y = y

    while i < len(tokens):
        t = tokens[i]
        if re.match(r"^[A-Za-z]$", t):
            cmd = t
            i += 1
            if cmd in ("Z", "z"):
                cx, cy = sx, sy
                flush()
            continue
        if cmd in ("M", "m"):
            flush()
            x, y = float(tokens[i]), float(tokens[i + 1]); i += 2
            if cmd == "m": cx += x; cy += y
            else: cx, cy = x, y
            sx, sy = cx, cy
            upd(cx, cy)
            cmd = "l" if cmd == "m" else "L"
        elif cmd in ("L", "l", "T", "t"):
            x, y = float(tokens[i]), float(tokens[i + 1]); i += 2
            if cmd.islower(): cx += x; cy += y
            else: cx, cy = x, y
            upd(cx, cy)
        elif cmd in ("H", "h"):
            x = float(tokens[i]); i += 1
            cx = cx + x if cmd == "h" else x
            upd(cx, cy)
        elif cmd in ("V", "v"):
            y = float(tokens[i]); i += 1
            cy = cy + y if cmd == "v" else y
            upd(cx, cy)
        elif cmd in ("C", "c"):
            x, y = float(tokens[i + 4]), float(tokens[i + 5]); i += 6
            if cmd == "c": cx += x; cy += y
            else: cx, cy = x, y
            upd(cx, cy)
        elif cmd in ("S", "s", "Q", "q"):
            x, y = float(tokens[i + 2]), float(tokens[i + 3]); i += 4
            if cmd.islower(): cx += x; cy += y
            else: cx, cy = x, y
            upd(cx, cy)
        elif cmd in ("A", "a"):
            x, y = float(tokens[i + 5]), float(tokens[i + 6]); i += 7
            if cmd == "a": cx += x; cy += y
            else: cx, cy = x, y
            upd(cx, cy)
        else:
            i += 1

    flush()
    return round(best_center[0], 1), round(best_center[1], 1)

raw_text = SRC_FILE.read_text(encoding="utf-8", errors="replace")
root = ET.fromstring(raw_text)

w = float(re.sub(r"[^\d.]", "", root.attrib.get("width", "1009.6727")) or 1009.6727)
h = float(re.sub(r"[^\d.]", "", root.attrib.get("height", "665.96301")) or 665.96301)

countries = []
for el in root.iter():
    if not el.tag.endswith("path"):
        continue
    d = (el.attrib.get("d") or "").strip()
    if not d:
        continue
    iso = (el.attrib.get("id") or "").strip().upper()
    title = (el.attrib.get("title") or iso).strip()
    # Sửa lỗi mã hóa UTF-8 kép nếu có (ví dụ: CÃ´te d'Ivoire -> Côte d'Ivoire)
    try:
        title = title.encode("latin1").decode("utf-8")
    except Exception:
        pass
    name = VI_NAMES.get(iso, title)
    lx, ly = calc_mainland_center(d)
    countries.append({
        "id": iso.lower() if iso else f"c_{len(countries)+1}",
        "name": name,
        "region": REGION_BY_ISO.get(iso, "as"),
        "lx": lx,
        "ly": ly,
        "d": d,
    })

countries.sort(key=lambda x: x["name"].lower())

OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
bounds = {"minX": 0, "maxX": round(w, 2), "minY": 0, "maxY": round(h, 2)}
js = (
    "(() => {\n"
    "  'use strict';\n"
    "  const L = (window.Lathedo = window.Lathedo || {});\n"
    f"  L.WORLD_MAP_BOUNDS = {json.dumps(bounds)};\n"
    f"  L.WORLD_COUNTRIES_SVG = {json.dumps(countries, ensure_ascii=False)};\n"
    "})();\n"
)
OUT_FILE.write_text(js, encoding="utf-8")
print(f"Xong! Da xuat {len(countries)} quoc gia vao {OUT_FILE}")
