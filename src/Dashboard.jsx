import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5245";

const listeyeCevir = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.Data)) return data.Data;
    return [];
};

const fetchJson = async (url) => {
    const res = await fetch(url);

    if (!res.ok) {
        throw new Error(`İstek başarısız: ${url}`);
    }

    return await res.json();
};

const getRequestBloodType = (t) => {
    return t.bloodType || t.kanGrubu || t.kan || "-";
};

const getRequestTitle = (t) => {
    return t.hastane || t.hospital || t.hospitalName || `Talep #${t.id || ""}`;
};

const getRequestAddress = (t) => {
    return t.adres || t.address || "Adres bilgisi yok";
};

const getRequestUrgency = (t) => {
    return t.urgency || t.sartlar || "Acil";
};

const getDonorName = (d) => {
    if (d.ad) return d.ad;
    if (d.name) return d.name;
    if (d.fullName) return d.fullName;

    const firstName = d.firstName || "";
    const lastName = d.lastName || "";
    const fullName = `${firstName} ${lastName}`.trim();

    return fullName || `Bağışçı #${d.id || ""}`;
};

const getDonorBloodType = (d) => {
    return d.bloodType || d.kan || d.kanGrubu || "-";
};

const getStockBloodType = (s) => {
    return s.bloodType || s.kanGrubu || s.grup || "-";
};

const getStockQuantity = (s) => {
    return s.quantity ?? s.miktar ?? s.amount ?? 0;
};

function Dashboard() {
    const navigate = useNavigate();

    const [hastane, setHastane] = useState("");
    const [adres, setAdres] = useState("");
    const [kanGrubu, setKanGrubu] = useState("");
    const [sartlar, setSartlar] = useState("");

    const [talepler, setTalepler] = useState([]);
    const [kanStoklari, setKanStoklari] = useState([]);
    const [donors, setDonors] = useState([]);

    const [errors, setErrors] = useState({});
    const [selectedKan, setSelectedKan] = useState(null);

    useEffect(() => {
        let aktif = true;

        const verileriYukle = async () => {
            try {
                const [talepData, stokData] = await Promise.all([
                    fetchJson(`${API_URL}/api/requests/getall`),
                    fetchJson(`${API_URL}/api/stocks/getlist`)
                ]);

                if (!aktif) return;

                setTalepler(listeyeCevir(talepData));
                setKanStoklari(listeyeCevir(stokData));
            } catch (err) {
                console.log(err);

                if (!aktif) return;

                setTalepler([]);
                setKanStoklari([]);
            }
        };

        verileriYukle();

        return () => {
            aktif = false;
        };
    }, []);

    useEffect(() => {
        let aktif = true;

        const bagiscilariYukle = async () => {
            try {
                const endpoint = selectedKan
                    ? `${API_URL}/api/donors/getsuitabledonors/${encodeURIComponent(selectedKan)}`
                    : `${API_URL}/api/donors/getlist`;

                const data = await fetchJson(endpoint);

                if (!aktif) return;

                setDonors(listeyeCevir(data));
            } catch (err) {
                console.log(err);

                if (!aktif) return;

                setDonors([]);
            }
        };

        bagiscilariYukle();

        return () => {
            aktif = false;
        };
    }, [selectedKan]);

    const talepleriYenile = async () => {
        const data = await fetchJson(`${API_URL}/api/requests/getall`);
        setTalepler(listeyeCevir(data));
    };

    const validate = () => {
        const yeniHata = {};

        if (!hastane.trim()) yeniHata.hastane = "Hastane gerekli";
        if (!adres.trim()) yeniHata.adres = "Adres gerekli";
        if (!kanGrubu.trim()) yeniHata.kanGrubu = "Kan grubu seçin";
        if (!sartlar.trim()) yeniHata.sartlar = "Şartlar gerekli";

        setErrors(yeniHata);
        return Object.keys(yeniHata).length === 0;
    };

    const talepOlustur = async () => {
        if (!validate()) return;

        const requestData = {
            id: 0,
            requesterId: 1,
            bloodType: kanGrubu,
            urgency: sartlar,
            status: "Beklemede",
            createdDate: new Date().toISOString(),

            hastane,
            adres,
            kanGrubu,
            sartlar
        };

        try {
            const res = await fetch(`${API_URL}/api/requests/add`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(requestData)
            });

            if (!res.ok) {
                throw new Error("Talep oluşturulamadı");
            }

            await talepleriYenile();

            setHastane("");
            setAdres("");
            setKanGrubu("");
            setSartlar("");
            setErrors({});
        } catch (err) {
            console.log(err);
        }
    };

    const toplamTalep = talepler.length;
    const kritikStokSayisi = kanStoklari.filter(k => Number(getStockQuantity(k)) <= 2).length;
    const toplamStok = kanStoklari.reduce((toplam, k) => toplam + Number(getStockQuantity(k)), 0);

    const renk = (miktar) => {
        if (miktar <= 2) return "red";
        if (miktar <= 5) return "orange";
        return "green";
    };

    return (
        <div style={container}>
            <h1 style={baslik}>Hastane Yönetim Paneli</h1>

            <div style={analizGrid}>
                <div style={analizKart}>
                    <h4>Toplam Talep</h4>
                    <p>{toplamTalep}</p>
                </div>

                <div style={analizKart}>
                    <h4>Kritik Stok</h4>
                    <p>{kritikStokSayisi}</p>
                </div>

                <div style={analizKart}>
                    <h4>Toplam Stok</h4>
                    <p>{toplamStok}</p>
                </div>
            </div>

            <div style={grid}>
                <div style={kart}>
                    <h3>Aktif Talepler</h3>

                    {talepler.length === 0 ? (
                        <p>Aktif talep bulunamadı.</p>
                    ) : (
                        talepler.slice(-3).reverse().map((t, i) => {
                            const talepKanGrubu = getRequestBloodType(t);

                            return (
                                <div
                                    key={i}
                                    style={{
                                        ...talepKart,
                                        cursor: "pointer",
                                        border: selectedKan === talepKanGrubu
                                            ? "2px solid red"
                                            : "1px solid #eee"
                                    }}
                                    onClick={() => setSelectedKan(talepKanGrubu)}
                                >
                                    <p style={{ fontWeight: "bold", color: "#000" }}>
                                        {getRequestTitle(t)}
                                    </p>

                                    <p style={{ fontWeight: "normal", color: "#000" }}>
                                        {getRequestAddress(t)}
                                    </p>

                                    <p style={{ color: "red", fontWeight: "bold" }}>
                                        {talepKanGrubu}
                                    </p>

                                    <p style={sartStyle}>
                                        {getRequestUrgency(t)}
                                    </p>

                                    {t.status && (
                                        <p style={{ fontSize: "12px", color: "#555" }}>
                                            Durum: {t.status}
                                        </p>
                                    )}
                                </div>
                            );
                        })
                    )}

                    <button style={kucukButon} onClick={() => navigate("/requests")}>
                        Tüm Talepleri Gör
                    </button>
                </div>

                <div style={kart}>
                    <h3>Kan Stokları</h3>

                    {kanStoklari.length === 0 ? (
                        <p>Stok verisi bulunamadı.</p>
                    ) : (
                        kanStoklari.map((k, i) => {
                            const miktar = Number(getStockQuantity(k));

                            return (
                                <div key={i} style={{ marginTop: "10px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                        <span>{getStockBloodType(k)}</span>
                                        <span>{miktar} ünite</span>
                                    </div>

                                    <div style={barArka}>
                                        <div
                                            style={{
                                                ...barDolgu,
                                                width: Math.min((miktar / 10) * 100, 100) + "%",
                                                background: renk(miktar)
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div style={kart}>
                    <h3>Yeni Talep</h3>

                    <input
                        placeholder="Hastane"
                        style={{
                            ...input,
                            border: errors.hastane ? "1px solid red" : "1px solid #ccc"
                        }}
                        value={hastane}
                        onChange={(e) => {
                            setHastane(e.target.value);
                            setErrors(prev => ({ ...prev, hastane: "" }));
                        }}
                    />
                    {errors.hastane && <p style={hata}>{errors.hastane}</p>}

                    <input
                        placeholder="Adres"
                        style={{
                            ...input,
                            border: errors.adres ? "1px solid red" : "1px solid #ccc"
                        }}
                        value={adres}
                        onChange={(e) => {
                            setAdres(e.target.value);
                            setErrors(prev => ({ ...prev, adres: "" }));
                        }}
                    />
                    {errors.adres && <p style={hata}>{errors.adres}</p>}

                    <select
                        style={{
                            ...input,
                            border: errors.kanGrubu ? "1px solid red" : "1px solid #ccc"
                        }}
                        value={kanGrubu}
                        onChange={(e) => {
                            setKanGrubu(e.target.value);
                            setErrors(prev => ({ ...prev, kanGrubu: "" }));
                        }}
                    >
                        <option value="">Kan Grubu</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                        <option value="0+">0+</option>
                        <option value="0-">0-</option>
                    </select>
                    {errors.kanGrubu && <p style={hata}>{errors.kanGrubu}</p>}

                    <input
                        placeholder="Şartlar"
                        style={{
                            ...input,
                            border: errors.sartlar ? "1px solid red" : "1px solid #ccc"
                        }}
                        value={sartlar}
                        onChange={(e) => {
                            setSartlar(e.target.value);
                            setErrors(prev => ({ ...prev, sartlar: "" }));
                        }}
                    />
                    {errors.sartlar && <p style={hata}>{errors.sartlar}</p>}

                    <button
                        onClick={talepOlustur}
                        disabled={!hastane || !adres || !kanGrubu || !sartlar}
                        style={{
                            ...buton,
                            opacity: (!hastane || !adres || !kanGrubu || !sartlar) ? 0.5 : 1,
                            cursor: (!hastane || !adres || !kanGrubu || !sartlar)
                                ? "not-allowed"
                                : "pointer"
                        }}
                    >
                        Talep Oluştur
                    </button>
                </div>

                <div style={{ marginTop: "40px" }}>
                    <h3>Uygun Bağışçılar</h3>

                    {selectedKan && (
                        <p style={{ color: "red", fontWeight: "bold" }}>
                            Seçilen Kan Grubu: {selectedKan}
                        </p>
                    )}

                    <button
                        onClick={() => setSelectedKan(null)}
                        style={{
                            marginBottom: "10px",
                            padding: "5px",
                            cursor: "pointer"
                        }}
                    >
                        Filtreyi Temizle
                    </button>

                    <div style={donorScroll}>
                        {donors.length === 0 ? (
                            <p>Bağışçı verisi bulunamadı.</p>
                        ) : (
                            donors.map((d, i) => {
                                const donorKanGrubu = getDonorBloodType(d);

                                return (
                                    <div
                                        key={i}
                                        style={{
                                            ...donorKart,
                                            background: selectedKan && donorKanGrubu === selectedKan
                                                ? "#e8f5e9"
                                                : "white",
                                            border: selectedKan && donorKanGrubu === selectedKan
                                                ? "2px solid green"
                                                : "none"
                                        }}
                                    >
                                        <h4>
                                            {getDonorName(d)}
                                            {selectedKan && donorKanGrubu === selectedKan && " ⭐"}
                                        </h4>

                                        <p>Yaş: {d.age || d.yas || "-"}</p>
                                        <p>Kan: {donorKanGrubu}</p>
                                        <p>Sigara: {d.smokingStatus || d.sigara || "-"}</p>
                                        <p>Alkol: {d.alcoholStatus || d.alkol || "-"}</p>
                                        <p>İlaç: {d.medication || d.ilac || "-"}</p>
                                        <p>Hastalık: {d.disease || d.hastalik || "-"}</p>
                                        <p>Son Bağış: {d.lastDonationDate || d.sonBagis || "-"}</p>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

const container = {
    padding: "30px",
    background: "#f5f5f5",
    minHeight: "100vh"
};

const baslik = {
    marginBottom: "20px"
};

const analizGrid = {
    display: "flex",
    gap: "10px",
    marginBottom: "20px"
};

const analizKart = {
    flex: 1,
    background: "#fff",
    padding: "15px",
    borderRadius: "10px",
    textAlign: "center",
    boxShadow: "0 3px 10px rgba(0,0,0,0.1)"
};

const grid = {
    display: "flex",
    gap: "20px",
    flexWrap: "wrap"
};

const kart = {
    flex: 1,
    minWidth: "280px",
    background: "white",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 5px 15px rgba(0,0,0,0.1)"
};

const talepKart = {
    borderBottom: "1px solid #eee",
    padding: "10px 0"
};

const input = {
    width: "100%",
    padding: "10px",
    marginTop: "10px",
    borderRadius: "6px"
};

const buton = {
    marginTop: "10px",
    padding: "10px",
    background: "#d32f2f",
    color: "white",
    border: "none",
    borderRadius: "6px"
};

const kucukButon = {
    marginTop: "10px",
    padding: "8px",
    background: "#777",
    color: "white",
    border: "none",
    borderRadius: "6px"
};

const hata = {
    color: "red",
    fontSize: "12px"
};

const barArka = {
    width: "100%",
    height: "8px",
    background: "#eee",
    borderRadius: "5px"
};

const barDolgu = {
    height: "100%",
    borderRadius: "5px"
};

const donorScroll = {
    display: "flex",
    overflowX: "auto",
    gap: "15px",
    marginTop: "10px"
};

const donorKart = {
    minWidth: "250px",
    background: "white",
    padding: "15px",
    borderRadius: "12px",
    boxShadow: "0 5px 15px rgba(0,0,0,0.1)",
    flexShrink: 0
};

const sartStyle = {
    background: "#fff3cd",
    padding: "5px",
    borderRadius: "5px",
    fontSize: "12px"
};

export default Dashboard;