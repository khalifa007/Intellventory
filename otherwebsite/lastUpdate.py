# streamlit_app_full.py
import streamlit as st
import pandas as pd
import numpy as np
import random
import time
import folium
from streamlit_folium import st_folium
from io import BytesIO
import qrcode
from PIL import Image
from datetime import datetime, timedelta
import math
import base64
import json
from folium.features import DivIcon
import urllib.parse

# Page config
st.set_page_config(page_title="IntellVentory — Full Simulator", layout="wide")

# --------------------------
# Utility functions
# --------------------------
def haversine(lat1, lon1, lat2, lon2):
    # returns km
    R = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi/2)**2 + math.cos(phi1)*math.cos(phi2)*(math.sin(dlambda/2)**2)
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))

def make_qr(data_str):
    img = qrcode.make(data_str)
    buffer = BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)
    return buffer

def mock_forecast(history, days=30, seed=None):
    rng = np.random.default_rng(seed)
    base = float(np.mean(history[-30:])) if len(history) > 0 else 50.0
    trend = (history[-1] - history[0]) / max(1, len(history)) if len(history) > 1 else 0.0
    daily = []
    for d in range(days):
        season = 1 + 0.1 * math.sin(2 * math.pi * (d % 7) / 7)
        noise = rng.normal(0, 0.07)
        val = max(0.0, (base + trend * d) * season * (1 + noise))
        daily.append(int(round(val)))
    return daily

# --------------------------
# Logging helper: ensure 'time' exists
# --------------------------
class LogList(list):
    def append(self, item):
        if isinstance(item, dict):
            if 'time' not in item:
                item['time'] = datetime.utcnow().isoformat()
        super().append(item)

def log_event(event_type: str, details):
    entry = {"time": datetime.utcnow().isoformat(), "type": event_type, "details": details}
    st.session_state.logs.append(entry)

# --------------------------
# Initialize session state (clean)
# --------------------------
if "warehouses" not in st.session_state:
    st.session_state.warehouses = {
        "Muscat Central":    {"coords": (23.5859, 58.4059)},
        "Sohar Depot":       {"coords": (24.3490, 56.7299)},
        "Salalah Hub":       {"coords": (17.0197, 54.0897)},
        "Nizwa Distribution":{"coords": (22.9333, 57.5333)},
        "Ibri Logistics":    {"coords": (23.2250, 56.5150)},
        "Sur Warehouse":     {"coords": (22.5667, 59.5289)},
        "Buraimi Center":    {"coords": (24.2500, 55.7833)},
        "Duqm Storage":      {"coords": (19.6678, 57.7033)},
        "Rustaq Depot":      {"coords": (23.3908, 57.4244)},
        "Khasab Hub":        {"coords": (26.1917, 56.2406)},
        "Adam Facility":     {"coords": (22.3833, 57.5333)},
        "Thumrait Supply":   {"coords": (17.6667, 54.0167)}
    }

if "products" not in st.session_state:
    st.session_state.products = ["Milk", "Rice", "Oil", "Water", "Flour"]

if "inventory" not in st.session_state:
    rows = []
    for wh in st.session_state.warehouses:
        for p in st.session_state.products:
            rows.append({
                "Warehouse": wh,
                "Product": p,
                "Stock": random.randint(50, 300),
                "Historical Sales": [random.randint(10, 60) for _ in range(120)]
            })
    st.session_state.inventory = pd.DataFrame(rows)

if "slots" not in st.session_state:
    st.session_state.slots = pd.DataFrame([
        {"SlotID": "SLOT-OM-001", "Warehouse": "Muscat Central", "Size": "Pallet", "Price_OMR_per_day": 0.5, "Available": 10, "Owner": "Muscat Hub"},
        {"SlotID": "SLOT-OM-002", "Warehouse": "Sohar Depot", "Size": "Shelf", "Price_OMR_per_day": 0.3, "Available": 8, "Owner": "Sohar Logistics"},
        {"SlotID": "SLOT-OM-003", "Warehouse": "Salalah Hub", "Size": "Pallet", "Price_OMR_per_day": 0.45, "Available": 5, "Owner": "Salalah Storage"},
    ])

if "suppliers" not in st.session_state:
    st.session_state.suppliers = pd.DataFrame([
        {"SupplierID": "SUP-001", "Name": "Al-Food Supplies", "Lead_days": 3},
        {"SupplierID": "SUP-002", "Name": "Oman Bulk Traders", "Lead_days": 5},
    ])

if "orders" not in st.session_state:
    st.session_state.orders = []

# logs: ensure it's a LogList so appended items always have 'time'
if "logs" not in st.session_state:
    st.session_state.logs = LogList()
else:
    if not isinstance(st.session_state.logs, LogList):
        st.session_state.logs = LogList(st.session_state.logs)

# Repair any existing logs missing 'time'
for i, entry in enumerate(list(st.session_state.logs)):
    if isinstance(entry, dict):
        if 'time' not in entry:
            st.session_state.logs[i]['time'] = datetime.utcnow().isoformat()
    else:
        st.session_state.logs[i] = {"time": datetime.utcnow().isoformat(), "type": "raw", "details": str(entry)}

# last_transfers per product, transfer_map_cache, telemetry
if "last_transfers" not in st.session_state:
    st.session_state.last_transfers = {}  # key: product -> list of transfers

if "transfer_map_cache" not in st.session_state:
    st.session_state.transfer_map_cache = {}

if "telemetry" not in st.session_state:
    st.session_state.telemetry = {"recommendations": 0, "accepted": 0, "rejected": 0, "manual_overrides": 0, "accuracy_improvement_pct": 0.0}

# --------------------------
# UI: header and controls
# --------------------------
lang = st.sidebar.selectbox("Language / اللغة", ["English", "العربية"])
is_ar = lang.startswith("الع")
title = "🧠 IntellVentory — Full Function Simulator" if not is_ar else "🧠 إنتل فينتوري — محاكي الوظائف الكاملة"
st.title(title)

st.sidebar.header("Simulation Controls")
selected_wh = st.sidebar.selectbox("Active Warehouse", list(st.session_state.warehouses.keys()))
run_step = st.sidebar.button("▶️ Run Simulation Step")
run_full = st.sidebar.button("▶️ Run Full Scenario (fast)")
export_logs = st.sidebar.button("Export Logs CSV")

transfer_unit = st.sidebar.number_input("Transfer unit size (default)", min_value=1, max_value=500, value=20)
sim_days = st.sidebar.slider("Simulate days per step", 1, 30, 1)
process_delay_ms = st.sidebar.number_input("Process delay (ms)", min_value=0, max_value=2000, value=300, step=50)
delay_seconds = process_delay_ms / 1000.0

# Telemetry sidebar (friendly)
telem = st.session_state.telemetry
rec = int(telem.get("recommendations", 0))
acc = int(telem.get("accepted", 0))
rej = int(telem.get("rejected", 0))
mo = int(telem.get("manual_overrides", 0))
acc_imp = float(telem.get("accuracy_improvement_pct", 0.0))
acc_rate = int((acc / rec) * 100) if rec > 0 else 0
st.sidebar.markdown("### Telemetry (pilot)")
col_a, col_b = st.sidebar.columns([2,1])
col_a.metric("Recommendations", rec)
col_b.metric("Acceptance Rate", f"{acc_rate}%")
st.sidebar.metric("Accepted", acc)
st.sidebar.metric("Rejected", rej)
st.sidebar.markdown(f"Manual overrides: **{mo}**")
st.sidebar.markdown(f"Accuracy improvement: **{acc_imp:.1f}%**")

# --------------------------
# Tabs layout
# --------------------------
tabs = st.tabs(["Overview", "Forecasting", "Transfers", "Marketplace", "QR Tracking", "Suppliers & Orders", "Logs", "Admin"])

# --------------------------
# Overview
# --------------------------
with tabs[0]:
    st.header("Overview")
    st.subheader(f"Warehouses & Inventory — active: {selected_wh}")
    inv = st.session_state.inventory[st.session_state.inventory["Warehouse"] == selected_wh].copy()
    display = inv[["Product", "Stock"]].set_index("Product")
    st.dataframe(display)

    # map with warehouse markers
    m = folium.Map(location=[21.5, 57.0], zoom_start=6)
    for wh, meta in st.session_state.warehouses.items():
        folium.Marker(meta["coords"], popup=f"{wh}", tooltip=wh).add_to(m)
    st_folium(m, width=700, height=350)

    col1, col2, col3 = st.columns(3)
    with col1:
        st.metric("Total SKUs", len(st.session_state.products))
    with col2:
        total_stock = st.session_state.inventory["Stock"].sum()
        st.metric("Total Stock (units)", int(total_stock))
    with col3:
        pending_orders = len(st.session_state.orders)
        st.metric("Pending POs", pending_orders)

# --------------------------
# Forecasting
# --------------------------
with tabs[1]:
    st.header("AI Forecasting (simulated)")
    days = st.number_input("Forecast horizon (days)", 7, 90, 30)
    product_sel = st.selectbox("Product to forecast", st.session_state.products)
    row_df = st.session_state.inventory[
        (st.session_state.inventory["Warehouse"] == selected_wh) &
        (st.session_state.inventory["Product"] == product_sel)
    ]
    if row_df.empty:
        st.error("No historical sales data for this selection.")
    else:
        row = row_df.iloc[0]
        history = row["Historical Sales"]
        forecast = mock_forecast(history, days=days, seed=42)
        df_fore = pd.DataFrame({
            "day": [ (datetime.today() + timedelta(days=i)).date() for i in range(days)],
            "predicted_demand": forecast
        })
        st.line_chart(df_fore.set_index("day")["predicted_demand"])
        avg_pred = int(np.mean(forecast))
        st.info(f"AI Suggestion (simulated): keep safety stock ≈ {int(0.7*avg_pred)} units for {product_sel} at {selected_wh}")

# --------------------------
# Transfers (single, enhanced implementation)
# --------------------------
with tabs[2]:
    st.header("Inter-warehouse Transfer Optimizer (simulated)")
    st.markdown("Greedy distance-aware allocation: donors with surplus send to nearest deficit warehouses.")

    target_product = st.selectbox("Product to optimize", st.session_state.products, key="transfer_prod")
    df_inv = st.session_state.inventory.copy()
    df_inv["Predicted"] = df_inv["Historical Sales"].apply(lambda h: int(np.mean(mock_forecast(h, days=30, seed=1))))
    df_inv["Gap"] = df_inv["Predicted"] - df_inv["Stock"]
    st.write("Per-warehouse status (Predicted vs Stock):")
    st.dataframe(df_inv[["Warehouse", "Product", "Stock", "Predicted", "Gap"]][df_inv["Product"]==target_product].reset_index(drop=True))

    status_ph = st.empty()
    table_ph = st.empty()

    if st.button("Propose Transfers for product: " + target_product):
        deficit_rows = df_inv[(df_inv["Product"]==target_product) & (df_inv["Gap"]>0)].to_dict("records")
        surplus_rows = df_inv[(df_inv["Product"]==target_product) & (df_inv["Gap"]<0)].to_dict("records")
        transfers = []

        if len(deficit_rows) == 0:
            status_ph.info("No deficits detected for selected product — nothing to propose.")
            table_ph.table(pd.DataFrame(transfers))
        else:
            status_ph.info(f"Found {len(deficit_rows)} deficit warehouses. Scanning donors...")
            table_ph.table(pd.DataFrame(transfers))
            time.sleep(delay_seconds)

            for d_idx, d in enumerate(deficit_rows):
                need = d["Gap"]
                dest_wh = d["Warehouse"]
                status_ph.info(f"Processing deficit {d_idx+1}/{len(deficit_rows)} — {dest_wh} needs {need} units")
                time.sleep(delay_seconds)
                while need > 0 and surplus_rows:
                    donors = []
                    for s in surplus_rows:
                        s_wh = s["Warehouse"]
                        if s_wh == dest_wh:
                            continue
                        lat1, lon1 = st.session_state.warehouses[s_wh]["coords"]
                        lat2, lon2 = st.session_state.warehouses[dest_wh]["coords"]
                        dist = haversine(lat1, lon1, lat2, lon2)
                        donors.append((dist, s))
                    if not donors:
                        status_ph.warning(f"No donors available for {dest_wh} (remaining need: {need}).")
                        break
                    donors.sort(key=lambda x: x[0])
                    nearest = donors[0][1]
                    available = -nearest["Gap"]
                    qty = min(available, need, transfer_unit)
                    transfers.append({"from": nearest["Warehouse"], "to": dest_wh, "product": target_product, "qty": int(qty)})
                    status_ph.info(f"Proposing {qty} from {nearest['Warehouse']} → {dest_wh} (available {available})")
                    table_ph.table(pd.DataFrame(transfers))
                    for s in surplus_rows:
                        if s["Warehouse"] == nearest["Warehouse"]:
                            s["Gap"] += qty
                            break
                    need -= qty
                    surplus_rows = [s for s in surplus_rows if s["Gap"] < 0]
                    time.sleep(delay_seconds)

        if len(transfers) == 0:
            status_ph.info("No transfers proposed (no surplus found).")
            st.session_state.last_transfers[target_product] = []
            # don't increment recommendations if nothing proposed
        else:
            for t in transfers:
                try:
                    idx_donor = st.session_state.inventory[(st.session_state.inventory["Warehouse"]==t["from"]) & (st.session_state.inventory["Product"]==t["product"])].index[0]
                    idx_dest = st.session_state.inventory[(st.session_state.inventory["Warehouse"]==t["to"]) & (st.session_state.inventory["Product"]==t["product"])].index[0]
                    st.session_state.inventory.at[idx_donor, "Stock"] -= t["qty"]
                    st.session_state.inventory.at[idx_dest, "Stock"] += t["qty"]
                except Exception:
                    # use concat instead of append for compatibility
                    new_row = pd.DataFrame([{"Warehouse":t["to"], "Product":t["product"], "Stock":t["qty"], "Historical Sales":[random.randint(10,60) for _ in range(120)]}])
                    st.session_state.inventory = pd.concat([st.session_state.inventory, new_row], ignore_index=True)
                log_event("transfer", t)
            status_ph.success(f"Proposed {len(transfers)} transfer leg(s). Inventory updated (simulated).")
            st.session_state.last_transfers[target_product] = transfers
            st.session_state.telemetry["recommendations"] += 1

    # --- show last proposed transfers and stable toggle for map ---
    existing = st.session_state.last_transfers.get(target_product, [])
    if existing:
        st.markdown("### Last proposed transfers")
        table_ph.table(pd.DataFrame(existing))

        # map flag key must be defined before use
        map_flag_key = f"show_map_for_{target_product}"
        if map_flag_key not in st.session_state:
            st.session_state[map_flag_key] = False

        # checkbox toggle (stable)
        checked = st.checkbox("Show Transfers on Map (persistent)", value=st.session_state.get(map_flag_key, False), key=f"checkbox_map_{target_product}")
        st.session_state[map_flag_key] = checked

        # build & cache payload once per product
        cache_key = f"map_payload_{target_product}"
        if cache_key not in st.session_state.transfer_map_cache and st.session_state[map_flag_key]:
            # detect plugin availability once
            try:
                from folium.plugins import AntPath, TimestampedGeoJson
                plugins_available = True
            except Exception:
                plugins_available = False

            # Prepare two collections:
            #  1) line_features: LineString with 'times' (used with add_last_point=False so no point is left)
            #  2) point_features: Point features (one per time step) for truck icon; rendered with add_last_point=False
            line_features = {"type": "FeatureCollection", "features": []}
            point_features = {"type": "FeatureCollection", "features": []}
            base_time = datetime.utcnow()

            # Truck icon as inline SVG (used inside DivIcon html)
            truck_svg_html = """
            <div style="width:36px;height:24px;display:flex;align-items:center;justify-content:center;">
              <svg xmlns='http://www.w3.org/2000/svg' width='36' height='24' viewBox='0 0 36 24' preserveAspectRatio='xMidYMid meet'>
                <g>
                  <rect x='0' y='6' width='24' height='12' rx='2' ry='2' fill='#1f77b4'/>
                  <rect x='22' y='8' width='12' height='8' rx='1' ry='1' fill='#ff7f0e'/>
                  <circle cx='8' cy='20' r='3' fill='#222'/>
                  <circle cx='26' cy='20' r='3' fill='#222'/>
                </g>
              </svg>
            </div>
            """

            for t in existing:
                if t["from"] not in st.session_state.warehouses or t["to"] not in st.session_state.warehouses:
                    continue
                a_lat, a_lon = st.session_state.warehouses[t["from"]]["coords"]
                b_lat, b_lon = st.session_state.warehouses[t["to"]]["coords"]

                # route coordinates (lon, lat for GeoJSON)
                steps = 18
                coords = []
                times = []
                for i in range(steps + 1):
                    frac = i / float(steps)
                    lat_i = a_lat + (b_lat - a_lat) * frac
                    lon_i = a_lon + (b_lon - a_lon) * frac
                    coords.append([lon_i, lat_i])
                    times.append((base_time + timedelta(seconds=i)).isoformat())

                # LineString feature with times -> used to draw progress (dark segment)
                # Note: we DO NOT use add_last_point on this layer (see rendering) so no blue dot will appear.
                line_feature = {
                    "type": "Feature",
                    "geometry": {"type": "LineString", "coordinates": coords},
                    "properties": {
                        "times": times,
                        "popup": f"{t['qty']} x {t['product']} ({t['from']} → {t['to']})",
                        "style": {"color": "blue", "weight": 5, "opacity": 0.65}
                    }
                }
                line_features["features"].append(line_feature)

                # Point features for truck marker (one feature per step/time)
                for i, coord in enumerate(coords):
                    pt = {
                        "type": "Feature",
                        "geometry": {"type": "Point", "coordinates": coord},
                        "properties": {
                            "time": times[i],
                            "popup": f"Truck: {t['qty']} x {t['product']}",
                            "icon": "truck",
                            "iconstyle": {
                                "html": truck_svg_html,
                                "iconSize": [36, 24],
                                "iconAnchor": [18, 12]
                            }
                        }
                    }
                    point_features["features"].append(pt)

            st.session_state.transfer_map_cache[cache_key] = {
                "line_features": line_features,
                "point_features": point_features,
                "plugins_available": plugins_available
            }

        # render map using cached payload (or fallback visuals)
        if st.session_state[map_flag_key]:
            st.markdown("#### Map. Uncheck to hide.")
            payload = st.session_state.transfer_map_cache.get(cache_key, None)
            map_trans = folium.Map(location=[21.5, 57.0], zoom_start=6)

            # Static warehouse markers - KEEP AS CIRCLES (original style)
            for t in existing:
                if t["from"] not in st.session_state.warehouses or t["to"] not in st.session_state.warehouses:
                    continue
                a_lat, a_lon = st.session_state.warehouses[t["from"]]["coords"]
                b_lat, b_lon = st.session_state.warehouses[t["to"]]["coords"]

                folium.CircleMarker(
                    location=[a_lat, a_lon],
                    radius=6,
                    color="green",
                    fill=True,
                    fill_opacity=0.9,
                    popup=f"From: {t['from']}"
                ).add_to(map_trans)

                folium.CircleMarker(
                    location=[b_lat, b_lon],
                    radius=6,
                    color="red",
                    fill=True,
                    fill_opacity=0.9,
                    popup=f"To: {t['to']}"
                ).add_to(map_trans)

                # AntPath for flowing line - decorative only
                try:
                    from folium.plugins import AntPath
                    AntPath(locations=[[a_lat, a_lon], [b_lat, b_lon]], reverse=False, dash_array=[10, 20], delay=2000, weight=4).add_to(map_trans)
                    folium.PolyLine(locations=[[a_lat, a_lon], [b_lat, b_lon]], weight=2, opacity=0.6).add_to(map_trans)
                except Exception:
                    folium.PolyLine([[a_lat, a_lon], [b_lat, b_lon]], weight=3, color="blue").add_to(map_trans)

            # Attach the LineString-based TimestampedGeoJson (keeps dark progress segment)
            # IMPORTANT: add_last_point=False -> prevents drawing the blue circular last-point marker
            if payload and payload.get("plugins_available", False) and payload["line_features"]["features"]:
                try:
                    from folium.plugins import TimestampedGeoJson
                    TimestampedGeoJson(
                        data=payload["line_features"],
                        period="PT1S",
                        add_last_point=False,   # <--- important, removes blue dot
                        auto_play=True,
                        loop=False,
                        max_speed=1,
                        loop_button=True,
                        time_slider_drag_update=True,
                        transition_time=200
                    ).add_to(map_trans)
                except Exception:
                    pass

            # Attach the Point-based TimestampedGeoJson for the truck icon(s)
            # This layer is the only one that creates markers — configured with add_last_point=False
            if payload and payload.get("plugins_available", False) and payload["point_features"]["features"]:
                try:
                    from folium.plugins import TimestampedGeoJson

                    # Custom creation of marker for truck points
                    def point_to_layer(feature, latlng):
                        if feature.get('properties', {}).get('icon') == 'truck':
                            iconstyle = feature['properties'].get('iconstyle', {})
                            return folium.Marker(
                                latlng,
                                icon=folium.DivIcon(
                                    html=iconstyle.get('html', truck_svg_html),
                                    icon_size=iconstyle.get('iconSize', [36, 24]),
                                    icon_anchor=iconstyle.get('iconAnchor', [18, 12])
                                ),
                                popup=folium.Popup(feature['properties'].get('popup', ''))
                            )
                        else:
                            return folium.CircleMarker(latlng, radius=5, fill=True)

                    TimestampedGeoJson(
                        data=payload["point_features"],
                        period="PT1S",
                        add_last_point=False,   # leave no trail — single moving truck per route
                        auto_play=True,
                        loop=False,
                        max_speed=1,
                        loop_button=True,
                        time_slider_drag_update=True,
                        transition_time=200,
                        point_to_layer=point_to_layer
                    ).add_to(map_trans)
                except Exception:
                    pass

            st_folium(map_trans, width=700, height=450)
        else:
            if cache_key in st.session_state.transfer_map_cache:
                del st.session_state.transfer_map_cache[cache_key]

# --------------------------
# Marketplace
# --------------------------
with tabs[3]:
    st.header("Slot-rental Marketplace")
    st.markdown("SMEs can rent temporary slots/pallets. Commission applies to each successful rental (simulated).")
    st.dataframe(st.session_state.slots)
    wh_filter = st.selectbox("Show slots for warehouse", ["All"] + list(st.session_state.warehouses.keys()))
    if wh_filter != "All":
        st.dataframe(st.session_state.slots[st.session_state.slots["Warehouse"]==wh_filter])
    rent_slot = st.text_input("Rent SlotID (type) — e.g. SLOT-OM-001")
    rent_qty = st.number_input("Quantity to rent", min_value=1, value=1)
    rent_days = st.number_input("Days to rent", min_value=1, value=7)
    if st.button("Rent Slot"):
        if rent_slot.strip() == "":
            st.error("Enter SlotID")
        else:
            mask = st.session_state.slots["SlotID"] == rent_slot.strip()
            if mask.sum() == 0:
                st.error("Slot not found")
            else:
                idx = st.session_state.slots[mask].index[0]
                if st.session_state.slots.at[idx, "Available"] >= rent_qty:
                    st.session_state.slots.at[idx, "Available"] -= rent_qty
                    price = st.session_state.slots.at[idx, "Price_OMR_per_day"] * rent_days * rent_qty
                    commission = 0.04 * price
                    log_event("slot_rent", {"slot": rent_slot, "qty": int(rent_qty), "days": int(rent_days), "price": price})
                    st.success(f"Rented {rent_qty} x {rent_slot} for {rent_days} days — price {price:.2f} OMR, commission {commission:.2f} OMR")
                else:
                    st.warning("Not enough availability")

# --------------------------
# QR Tracking
# --------------------------
with tabs[4]:
    st.header("QR-based Tracking (generate & scan)")
    qr_action = st.selectbox("Action", ["Generate QR for transfer", "Scan QR string"])
    if qr_action.startswith("Generate"):
        prod = st.selectbox("Product", st.session_state.products, key="qr_prod")
        qty = st.number_input("Quantity", min_value=1, value=transfer_unit, key="qr_qty")
        dest = st.selectbox("Destination Warehouse", list(st.session_state.warehouses.keys()), key="qr_dest")
        if st.button("Generate QR"):
            qr_payload = f"QR|{datetime.utcnow().isoformat()}|FROM:{selected_wh}|TO:{dest}|PRODUCT:{prod}|QTY:{int(qty)}"
            img_buf = make_qr(qr_payload)
            st.image(img_buf)
            st.code(qr_payload)
            log_event("qr_generated", {"payload": qr_payload})
    else:
        scan_str = st.text_input("Paste QR payload string here")
        if st.button("Scan QR"):
            if scan_str.strip() == "":
                st.error("Paste the QR string produced earlier.")
            else:
                try:
                    parts = scan_str.split("|")
                    payload = parts[1:]
                    data = {}
                    for p in payload:
                        if p.startswith("FROM:"): data["from"] = p.split("FROM:")[1]
                        if p.startswith("TO:"): data["to"] = p.split("TO:")[1]
                        if "PRODUCT:" in p: data["product"] = p.split("PRODUCT:")[1]
                        if "QTY:" in p: data["qty"] = int(p.split("QTY:")[1])
                    idx_src = st.session_state.inventory[(st.session_state.inventory["Warehouse"]==data["from"]) & (st.session_state.inventory["Product"]==data["product"])].index
                    idx_dst = st.session_state.inventory[(st.session_state.inventory["Warehouse"]==data["to"]) & (st.session_state.inventory["Product"]==data["product"])].index
                    if len(idx_src) and len(idx_dst):
                        st.session_state.inventory.at[idx_src[0], "Stock"] = max(0, st.session_state.inventory.at[idx_src[0], "Stock"] - data["qty"])
                        st.session_state.inventory.at[idx_dst[0], "Stock"] += data["qty"]
                        log_event("qr_scanned", data)
                        st.success(f"Scanned and applied transfer {data['qty']} x {data['product']} from {data['from']} → {data['to']}")
                    else:
                        st.error("Could not find matching inventory rows for this QR payload.")
                except Exception:
                    st.error("Failed to parse QR payload. Ensure it matches generator format.")

# --------------------------
# Suppliers & Orders
# --------------------------
with tabs[5]:
    st.header("Suppliers & Purchase Orders")
    st.dataframe(st.session_state.suppliers)
    st.markdown("Create a Purchase Order to replenish stock (arrives after supplier lead time as simulated).")
    sup = st.selectbox("Supplier", st.session_state.suppliers["SupplierID"].tolist())
    prod_po = st.selectbox("Product for PO", st.session_state.products, key="po_prod")
    po_qty = st.number_input("PO Quantity", min_value=1, value=100)
    if st.button("Create PO"):
        lead = int(st.session_state.suppliers[st.session_state.suppliers["SupplierID"]==sup]["Lead_days"].iloc[0])
        arrival = datetime.utcnow() + timedelta(days=lead)
        po = {"po_id": f"PO-{len(st.session_state.orders)+1:03d}", "supplier": sup, "product": prod_po, "qty": int(po_qty), "arrival": arrival.isoformat()}
        st.session_state.orders.append(po)
        log_event("po_created", po)
        st.success(f"Created PO {po['po_id']}, ETA {arrival.date()}")
    st.subheader("Pending POs")
    st.dataframe(pd.DataFrame(st.session_state.orders))

# --------------------------
# Logs & Simulation runner
# --------------------------
with tabs[6]:
    st.header("Event Logs & Simulation Runner")
    if export_logs:
        df_logs = pd.DataFrame(st.session_state.logs)
        csv = df_logs.to_csv(index=False)
        st.download_button("Download logs CSV", data=csv, file_name="logs.csv", mime="text/csv")
    if st.button("Show Logs"):
        df_logs = pd.DataFrame(st.session_state.logs)
        if df_logs.empty:
            st.info("No logs yet.")
        else:
            df_logs['time'] = pd.to_datetime(df_logs.get('time'), errors='coerce')
            df_logs['time'] = df_logs['time'].fillna(pd.Timestamp("1970-01-01"))
            df_logs = df_logs.sort_values('time', ascending=False).reset_index(drop=True)
            st.dataframe(df_logs.head(200))

    # Simulation Step: advance time, deliver POs, random demand events
    if run_step or run_full:
        steps = sim_days if run_step else 7
        for s in range(steps):
            now = datetime.utcnow()
            for po in list(st.session_state.orders):
                if datetime.fromisoformat(po["arrival"]) <= now:
                    idx = st.session_state.inventory[
                        (st.session_state.inventory["Warehouse"]=="Muscat Central") &
                        (st.session_state.inventory["Product"]==po["product"])
                    ].index
                    if len(idx)>0:
                        st.session_state.inventory.at[idx[0],"Stock"] += po["qty"]
                    else:
                        new_row = pd.DataFrame([{"Warehouse":"Muscat Central","Product":po["product"],"Stock":po["qty"],"Historical Sales":[random.randint(10,60) for _ in range(120)]}])
                        st.session_state.inventory = pd.concat([st.session_state.inventory, new_row], ignore_index=True)
                    st.session_state.orders.remove(po)
                    log_event("po_arrived", po)
            if len(st.session_state.inventory):
                for idx, row in st.session_state.inventory.sample(frac=0.12).iterrows():
                    sold = random.randint(0, max(1,int(row["Stock"]*0.06)))
                    st.session_state.inventory.at[idx,"Stock"] = max(0, st.session_state.inventory.at[idx,"Stock"] - sold)
                    log_event("sale", {"warehouse": row["Warehouse"], "product": row["Product"], "qty": int(sold)})
            if run_full and s==0:
                st.sidebar.info("Running transfer optimizer as part of full scenario...")
                log_event("optimizer", {"note": "Full scenario optimizer run"})
            time.sleep(0.02)
        st.success(f"Simulation advanced {steps} step(s). Check Logs or Overview to see effects.")

# --------------------------
# Admin Tab
# --------------------------
with tabs[7]:
    st.header("Admin / Analytics")
    telem = st.session_state.telemetry
    col1, col2, col3 = st.columns(3)
    with col1:
        st.metric("Recommendations (sent)", telem["recommendations"])
    with col2:
        accepted = telem["accepted"]
        total = max(1, telem["recommendations"])
        st.metric("Acceptance rate", f"{int(accepted / total * 100)}%")
    with col3:
        st.metric("Manual overrides", telem["manual_overrides"])
    st.markdown("### Platform & Marketplace")
    total_slots = int(st.session_state.slots["Available"].sum())
    st.write(f"Total free slots available: **{total_slots}**")
    st.dataframe(st.session_state.slots)
    st.markdown("### Model performance (simulated)")
    st.write(f"Forecast accuracy (simulated): **{80 + int(telem['accuracy_improvement_pct'])}%**")
    st.markdown("#### Recent logs (most recent 20)")
    df_logs = pd.DataFrame(st.session_state.logs)
    if df_logs.empty:
        st.info("No logs yet.")
    else:
        df_logs['time'] = pd.to_datetime(df_logs.get('time'), errors='coerce')
        df_logs['time'] = df_logs['time'].fillna(pd.Timestamp("1970-01-01"))
        df_logs = df_logs.sort_values('time', ascending=False).reset_index(drop=True)
        st.dataframe(df_logs.head(20))
    if st.button("Reset telemetry"):
        st.session_state.telemetry = {"recommendations":0, "accepted":0, "rejected":0, "manual_overrides":0, "accuracy_improvement_pct":0.0}
        st.success("Telemetry reset.")

# --------------------------
# Footer & Export inventory CSV
# --------------------------
st.markdown("---")
if st.button("Export Inventory CSV"):
    inv_out = st.session_state.inventory.copy()
    if "Historical Sales" in inv_out.columns:
        inv_out = inv_out.drop(columns=["Historical Sales"])
    st.download_button("Download Inventory CSV", data=inv_out.to_csv(index=False), file_name="inventory.csv", mime="text/csv")
st.caption("Simulator — prototype for IntellVentory (pilot).")
