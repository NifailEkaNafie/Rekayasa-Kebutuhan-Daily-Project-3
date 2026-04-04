
import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/+esm';
import Papa from 'https://cdn.jsdelivr.net/npm/papaparse@5.4.1/+esm';
import { 
  LayoutDashboard, 
  Database, 
  LogOut, 
  Search, 
  CheckCircle, 
  Clock, 
  Users, 
  Briefcase,
  GraduationCap,
  Globe,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Edit2,
  Sparkles,
  ArrowRight,
  Eye,
  X,
  Mail,
  Phone,
  MapPin,
  Building,
  Link as LinkIcon
} from 'lucide-react';

// --- KONFIGURASI SUPABASE ---
const SUPABASE_URL = 'https://wvfggfnlkzqovoeykuxx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2ZmdnZm5sa3pxb3ZvZXlrdXh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUyOTU5ODIsImV4cCI6MjA5MDg3MTk4Mn0.3JxZVPmZZ-vrJM0qTgXbGbfmOdFFzEHZmOpWJ5acLic';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const GOOGLE_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/1JepgHxbtFpfwAxUO3DjZd6-TOpvtCr2d/export?format=csv';

// --- FUNGSI PINTAR UNTUK MEMBACA KOLOM ---
const getRobustValue = (row, keywords) => {
  if (!row) return null;
  const keys = Object.keys(row);
  for (const keyword of keywords) {
    const exactKey = keys.find(k => k.trim().toLowerCase() === keyword.toLowerCase());
    if (exactKey && row[exactKey] && row[exactKey].trim() !== "") return row[exactKey];
  }
  for (const keyword of keywords) {
    const partialKey = keys.find(k => k.trim().toLowerCase().includes(keyword.toLowerCase()));
    if (partialKey && row[partialKey] && row[partialKey].trim() !== "") return row[partialKey];
  }
  return null;
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [rawData, setRawData] = useState([]);
  const [trackedSet, setTrackedSet] = useState(new Set());
  const [trackedDataMap, setTrackedDataMap] = useState({}); // Menyimpan detail pelacakan dari Supabase
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 50;
  const [targetAlumni, setTargetAlumni] = useState(null);
  const [toast, setToast] = useState(null);
  
  // State untuk modal detail lengkap
  const [detailModalData, setDetailModalData] = useState(null);

  useEffect(() => {
    const session = localStorage.getItem("isLoggedIn");
    if (session === "true") {
      setIsLoggedIn(true);
      loadInitialData();
    }
  }, []);

  const loadInitialData = async () => {
    if (rawData.length > 0) return;
    setIsLoading(true);

    try {
      // Mengambil seluruh data dari Supabase untuk ditampilkan di Modal
      const { data, error } = await supabase.from('alumni_data').select('*');
      if (!error && data) {
        const tracked = new Set(data.map(item => item.nama));
        setTrackedSet(tracked);
        
        const mapped = {};
        data.forEach(item => {
          mapped[item.nama] = item;
        });
        setTrackedDataMap(mapped);
      }
    } catch (e) {
      console.warn("Gagal mengambil data dari Supabase:", e);
    }

    Papa.parse(GOOGLE_SHEET_CSV_URL, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: function(results) {
        if (results.errors.length > 0 && results.data.length === 0) {
          generateMockData();
        } else {
          const validData = results.data.filter(row => Object.values(row).some(val => val !== ""));
          setRawData(validData);
        }
        setIsLoading(false);
      },
      error: function() {
        console.warn("Menggunakan data mock sementara...");
        generateMockData();
        setIsLoading(false);
      }
    });
  };

  const generateMockData = () => {
    let mock = [];
    for(let i=1; i<=1420; i++) {
      mock.push({
        "No": i,
        "NIM": "956206" + (2500 + i),
        "Nama Lulusan": "Alumni Simulasi Ke-" + i,
        "Fakultas": i % 2 === 0 ? "Ekonomi" : "Ilmu Komputer",
        "Program Studi": i % 2 === 0 ? "Akuntansi" : "Informatika",
        "Tahun Masuk": 1995 + (i % 5),
        "Tanggal Lulus": `${(i % 28) + 1} Juli ${2000 + (i % 5)}`
      });
    }
    setRawData(mock);
  };

  const filteredData = useMemo(() => {
    if (!searchQuery) return rawData;
    const lowerQuery = searchQuery.toLowerCase();
    return rawData.filter(row => {
      const name = getRobustValue(row, ["nama lulusan", "nama mahasiswa", "nama lengkap", "nama"]) || "";
      const nim = getRobustValue(row, ["nim", "npm"]) || "";
      return name.toLowerCase().includes(lowerQuery) || nim.toLowerCase().includes(lowerQuery);
    });
  }, [rawData, searchQuery]);

  const totalPages = Math.ceil(filteredData.length / rowsPerPage) || 1;
  
  const currentTableData = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(start, start + rowsPerPage);
  }, [filteredData, currentPage]);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const startTracking = (alumni) => {
    setTargetAlumni(alumni);
    setCurrentView('pelacakan');
  };

  const openEditForm = (alumni) => {
    setTargetAlumni(alumni);
    setCurrentView('edit');
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  if (!isLoggedIn) {
    return <LoginView onLogin={() => { setIsLoggedIn(true); loadInitialData(); }} />;
  }

  return (
    <div className="flex h-screen w-full bg-[#FAFAFA] text-slate-800 font-sans overflow-hidden selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Notifikasi Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 px-5 py-3.5 rounded-2xl shadow-xl border flex items-center gap-3 z-50 animate-in slide-in-from-top-5 fade-in duration-300 ${toast.type === 'success' ? 'bg-white border-emerald-100 text-emerald-800' : 'bg-white border-red-100 text-red-800'}`}>
          {toast.type === 'success' ? <CheckCircle className="text-emerald-500" size={20} /> : <AlertCircle className="text-red-500" size={20} />}
          <span className="font-medium text-sm">{toast.message}</span>
        </div>
      )}

      {/* Modal Detail Lengkap (Memuat 8 Syarat Data Pelacakan + Excel) */}
      {detailModalData && (
        <DetailModal 
          excelData={detailModalData.excel} 
          trackedData={trackedDataMap[detailModalData.nama]} 
          onClose={() => setDetailModalData(null)} 
        />
      )}

      {/* Sidebar Modern */}
      <aside className="w-[280px] bg-white border-r border-slate-200 flex flex-col z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div className="p-8 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <GraduationCap className="text-white" size={24} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 leading-tight">AlumniTrack</h2>
              <span className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">Edisi Pro</span>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 px-4 space-y-1.5 mt-4">
          <button onClick={() => setCurrentView('dashboard')} className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl transition-all duration-200 font-medium text-sm ${currentView === 'dashboard' ? 'bg-indigo-50 text-indigo-700 shadow-sm shadow-indigo-100/50' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
            <LayoutDashboard size={18} strokeWidth={currentView === 'dashboard' ? 2.5 : 2} /> Ikhtisar Dashboard
          </button>
          <button onClick={() => setCurrentView('alumni')} className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl transition-all duration-200 font-medium text-sm ${currentView === 'alumni' ? 'bg-indigo-50 text-indigo-700 shadow-sm shadow-indigo-100/50' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
            <Database size={18} strokeWidth={currentView === 'alumni' ? 2.5 : 2} /> Data Alumni
          </button>
        </nav>
        
        <div className="p-4 m-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">AD</div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-bold text-slate-900 truncate">Administrator</p>
              <p className="text-[11px] text-slate-500 truncate">Nifail Eka Nafie</p>
            </div>
          </div>
          <button onClick={() => { localStorage.removeItem("isLoggedIn"); setIsLoggedIn(false); }} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white text-slate-600 border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-100 rounded-lg transition-colors text-xs font-semibold">
            <LogOut size={14} /> Keluar Akses
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="flex-1 overflow-y-auto bg-[#FAFAFA] scroll-smooth">
        
        {/* VIEW DASHBOARD */}
        {currentView === 'dashboard' && (
          <div className="p-10 max-w-7xl mx-auto animate-in fade-in duration-500">
            <header className="mb-10">
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Ikhtisar Dashboard</h1>
              <p className="text-slate-500 mt-1.5 text-sm">Pantau progres pelacakan dan kelengkapan data alumni.</p>
            </header>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 hover:shadow-md transition-shadow relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform"><Users size={80} /></div>
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4"><Database size={24} /></div>
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Entri Excel</p>
                <h3 className="text-4xl font-extrabold text-slate-900">{rawData.length.toLocaleString()}</h3>
              </div>

              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 hover:shadow-md transition-shadow relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform"><CheckCircle size={80} /></div>
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-4"><CheckCircle size={24} /></div>
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Berhasil Dilengkapi</p>
                <h3 className="text-4xl font-extrabold text-slate-900">{trackedSet.size.toLocaleString()}</h3>
                <div className="mt-4 flex items-center gap-2">
                  <div className="h-1.5 flex-1 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(trackedSet.size / (rawData.length || 1)) * 100}%` }}></div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">{((trackedSet.size / (rawData.length || 1)) * 100).toFixed(1)}%</span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 hover:shadow-md transition-shadow relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform"><Clock size={80} /></div>
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mb-4"><Clock size={24} /></div>
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Menunggu Pelacakan</p>
                <h3 className="text-4xl font-extrabold text-slate-900">{(rawData.length - trackedSet.size).toLocaleString()}</h3>
              </div>
            </div>

            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2 flex items-center gap-2"><Sparkles className="text-indigo-200" /> Sistem Pelacakan OSINT Aktif</h3>
                  <p className="text-indigo-100 max-w-2xl text-sm leading-relaxed">Sistem terintegrasi untuk melacak 8 kriteria penting (Sosmed, Email, No HP, Karir, dll) dari berbagai sumber digital.</p>
                </div>
                <button onClick={() => setCurrentView('alumni')} className="shrink-0 px-6 py-3 bg-white text-indigo-700 hover:bg-indigo-50 rounded-xl font-bold text-sm transition-colors flex items-center gap-2 shadow-lg shadow-black/10">
                  Mulai Melacak <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VIEW DATA ALUMNI */}
        {currentView === 'alumni' && (
          <div className="h-full flex flex-col p-8 max-w-[1600px] mx-auto animate-in fade-in duration-300">
            <header className="mb-6 shrink-0 flex justify-between items-end">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Data Alumni</h1>
                <p className="text-slate-500 mt-1 text-sm">Kelola, cari, dan lengkapi 8 informasi utama setiap alumni.</p>
              </div>
            </header>

            <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 flex flex-col flex-1 overflow-hidden">
              {/* Kontrol Tabel */}
              <div className="p-4 px-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-4 bg-white shrink-0">
                <div className="relative w-full max-w-md group">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                  <input type="text" placeholder="Cari berdasarkan nama atau NIM..." value={searchQuery} onChange={handleSearch} className="w-full pl-11 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all text-sm font-medium" />
                </div>
                <div className="text-[13px] font-semibold text-slate-500 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
                  Total Ditemukan: <span className="text-slate-900">{filteredData.length.toLocaleString()}</span>
                </div>
              </div>

              {/* Isi Tabel */}
              <div className="flex-1 overflow-auto bg-white relative">
                {isLoading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-20">
                    <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-4 shadow-lg"></div>
                    <p className="text-sm font-semibold text-slate-600 animate-pulse">Menghubungkan ke Database...</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse whitespace-nowrap">
                    <thead className="bg-white sticky top-0 z-10 shadow-sm">
                      <tr>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 bg-white">ID</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 bg-white">NIM</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 bg-white">Nama Lulusan</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 bg-white">Fakultas</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 bg-white">Program Studi</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 bg-white text-center">Status</th>
                        <th className="py-4 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 bg-white text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {currentTableData.map((row, index) => {
                        const nama = getRobustValue(row, ["nama lulusan", "nama mahasiswa", "nama lengkap", "nama"]) || "Tidak Diketahui";
                        const nim = getRobustValue(row, ["nim", "nomor induk", "npm"]) || "-";
                        const fakultas = getRobustValue(row, ["fakultas"]) || "-";
                        const prodi = getRobustValue(row, ["program studi", "prodi", "jurusan", "departemen"]) || "-";
                        const tahunMasuk = getRobustValue(row, ["tahun masuk", "angkatan"]) || "-";
                        
                        const isTracked = trackedSet.has(nama);

                        return (
                          <tr key={index} className="hover:bg-slate-50/80 transition-colors group">
                            <td className="py-3.5 px-6 text-sm text-slate-400 font-medium">{((currentPage - 1) * rowsPerPage) + index + 1}</td>
                            <td className="py-3.5 px-6 text-sm font-semibold text-slate-600">{nim}</td>
                            <td className="py-3.5 px-6 text-sm font-bold text-slate-800">{nama}</td>
                            <td className="py-3.5 px-6 text-sm text-slate-600">{fakultas}</td>
                            <td className="py-3.5 px-6 text-sm text-slate-600">{prodi}</td>
                            <td className="py-3.5 px-6 text-center">
                              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide border ${isTracked ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                {isTracked && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>}
                                {!isTracked && <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>}
                                {isTracked ? 'Lengkap (8/8)' : 'Tertunda'}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              <div className="flex gap-2 justify-end opacity-80 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => setDetailModalData({nama, excel: row})} className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold transition-all shadow-sm">
                                  <Eye size={14} /> Detail
                                </button>
                                <button onClick={() => startTracking({ nama, prodi, tahun: tahunMasuk })} className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg text-xs font-bold transition-all shadow-sm">
                                  <Globe size={14} /> OSINT
                                </button>
                                <button onClick={() => openEditForm({ nama, prodi, tahun: tahunMasuk })} className={`flex items-center gap-1.5 px-3.5 py-1.5 border rounded-lg text-xs font-bold transition-all shadow-sm ${isTracked ? 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200' : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600'}`}>
                                  <Edit2 size={14} /> {isTracked ? 'Edit' : 'Isi Data'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {currentTableData.length === 0 && (
                        <tr>
                          <td colSpan="7" className="py-16 text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 text-slate-400 mb-4"><Search size={24} /></div>
                            <p className="text-slate-500 font-medium text-sm">Tidak ada data alumni yang ditemukan.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Paginasi */}
              <div className="p-4 border-t border-slate-100 bg-white flex justify-between items-center shrink-0">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 text-slate-600 font-medium text-sm rounded-xl disabled:opacity-50 hover:bg-slate-50 transition-all"><ChevronLeft size={16} /> Kembali</button>
                <div className="flex gap-1 items-center bg-slate-50 border border-slate-100 rounded-lg px-3 py-1.5">
                  <span className="text-sm font-semibold text-slate-700">{currentPage}</span><span className="text-sm text-slate-400 mx-1">/</span><span className="text-sm text-slate-500">{totalPages}</span>
                </div>
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 text-slate-600 font-medium text-sm rounded-xl disabled:opacity-50 hover:bg-slate-50 transition-all">Maju <ChevronRight size={16} /></button>
              </div>
            </div>
          </div>
        )}

        {/* TAMPILAN OSINT */}
        {currentView === 'pelacakan' && targetAlumni && (
          <div className="p-10 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">OSINT Analyzer</h1>
                <p className="text-slate-500 mt-1.5 text-sm">Asisten cerdas pencarian jejak digital alumni di internet.</p>
              </div>
              <button onClick={() => setCurrentView('alumni')} className="px-5 py-2.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-bold text-sm transition-all shadow-sm">Kembali</button>
            </div>

            <div className="bg-indigo-900 rounded-3xl p-8 mb-8 text-white relative overflow-hidden shadow-xl shadow-indigo-900/20">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500 blur-[80px] rounded-full opacity-30 -translate-y-1/2 translate-x-1/2"></div>
              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-800/50 text-indigo-200 text-xs font-bold uppercase tracking-wider border border-indigo-700/50 mb-4"><Search size={12} /> Target Pencarian</span>
                <h2 className="text-4xl font-extrabold mb-1">{targetAlumni.nama}</h2>
                <p className="text-indigo-300 font-medium">{targetAlumni.prodi} • Tahun {targetAlumni.tahun}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/60 hover:shadow-xl transition-all group flex flex-col">
                <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-5"><Briefcase size={28} /></div>
                <h5 className="font-extrabold text-slate-900 text-lg mb-2">LinkedIn Pro</h5>
                <p className="text-sm text-slate-500 mb-8 leading-relaxed flex-1">Cari riwayat pekerjaan, posisi, dan perusahaan.</p>
                <a href={`https://www.google.com/search?q=${encodeURIComponent(`site:id.linkedin.com/in OR site:linkedin.com/in "${targetAlumni.nama}"`)}`} target="_blank" rel="noreferrer" className="block w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-center rounded-xl font-bold text-sm shadow-md">Cari di LinkedIn</a>
              </div>
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/60 hover:shadow-xl transition-all group flex flex-col">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-5"><GraduationCap size={28} /></div>
                <h5 className="font-extrabold text-slate-900 text-lg mb-2">Academic & Scholar</h5>
                <p className="text-sm text-slate-500 mb-8 leading-relaxed flex-1">Rekam jejak akademis atau studi lanjutan.</p>
                <a href={`https://scholar.google.com/scholar?q=${encodeURIComponent(`"${targetAlumni.nama}"`)}`} target="_blank" rel="noreferrer" className="block w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-center rounded-xl font-bold text-sm shadow-md">Cari di Scholar</a>
              </div>
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/60 hover:shadow-xl transition-all group flex flex-col">
                <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-5"><Globe size={28} /></div>
                <h5 className="font-extrabold text-slate-900 text-lg mb-2">Social Intelligence</h5>
                <p className="text-sm text-slate-500 mb-8 leading-relaxed flex-1">Pindai presensi di IG, FB, TikTok, dll.</p>
                <a href={`https://www.google.com/search?q=${encodeURIComponent(`"${targetAlumni.nama}" (site:instagram.com OR site:facebook.com OR site:tiktok.com)`)}`} target="_blank" rel="noreferrer" className="block w-full py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white text-center rounded-xl font-bold text-sm shadow-md">Pindai Sosial Media</a>
              </div>
            </div>

            <div className="bg-slate-900 rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
              <div>
                <h5 className="text-xl font-extrabold text-white mb-1.5">Lengkapi 8 Syarat Data?</h5>
                <p className="text-slate-400 text-sm">Ambil informasi yang ditemukan dan isi formulir kelengkapan alumni.</p>
              </div>
              <button onClick={() => setCurrentView('edit')} className="shrink-0 flex items-center gap-2 px-8 py-3.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl font-bold text-sm transition-all shadow-lg">Lanjutkan Isi Formulir <ArrowRight size={18} /></button>
            </div>
          </div>
        )}

        {/* FORMULIR EDIT */}
        {currentView === 'edit' && targetAlumni && (
          <div className="p-10 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Formulir 8 Syarat Data</h1>
                <p className="text-slate-500 mt-1.5 text-sm">Validasi dan simpan 8 informasi krusial profil alumni ke database.</p>
              </div>
              <button onClick={() => setCurrentView('alumni')} className="px-5 py-2.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-bold text-sm transition-all shadow-sm">Batal</button>
            </div>
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden relative">
              <div className="bg-slate-50 border-b border-slate-100 p-6 flex items-start gap-4">
                <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm"><Users className="text-slate-600" size={24} /></div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Identitas Target</p>
                  <p className="text-slate-900 font-extrabold text-xl">{targetAlumni.nama}</p>
                </div>
              </div>
              <EditForm 
                target={targetAlumni} 
                existingData={trackedDataMap[targetAlumni.nama]}
                onSave={async (formData) => {
                  try {
                    let dbError;
                    // Pisahkan atribut id dan parameter bawaan saat memproses form
                    const { id, created_at, updated_at, ...dataToSave } = formData;

                    // Menggunakan metode seleksi eksplisit untuk Update vs Insert
                    // Hal ini mencegah error 400 ketika kolom "nama" belum diset UNIQUE di Supabase
                    if (id) {
                      const { error } = await supabase.from('alumni_data').update(dataToSave).eq('id', id);
                      dbError = error;
                    } else {
                      const { error } = await supabase.from('alumni_data').insert([dataToSave]);
                      dbError = error;
                    }

                    if (dbError) throw dbError;
                    
                    showToast("Ke-8 Data profil berhasil diamankan ke Supabase.");
                    setTrackedSet(prev => new Set(prev).add(formData.nama));
                    setTrackedDataMap(prev => ({...prev, [formData.nama]: formData}));
                    setCurrentView('alumni');
                  } catch (err) {
                    showToast(err.message || "Gagal menyimpan ke Supabase", 'error');
                  }
                }} 
              />
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

// --- SUBKOMPONEN MODAL DETAIL LENGKAP ---
function DetailModal({ excelData, trackedData, onClose }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 border border-slate-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-white shrink-0">
          <div>
            <h3 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <Users size={24} className="text-indigo-600" /> Informasi Komprehensif Alumni
            </h3>
            <p className="text-sm text-slate-500 mt-1">Menampilkan data asli akademik dan ke-8 syarat data pelacakan.</p>
          </div>
          <button onClick={onClose} className="p-2.5 bg-slate-100 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"><X size={20} /></button>
        </div>
        
        {/* Konten Scrollable */}
        <div className="p-8 overflow-y-auto flex-1 bg-slate-50/50">
          
          {/* Bagian 1: Data Asli Excel */}
          <div className="mb-8">
            <h4 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4 flex items-center gap-2"><Database size={16} /> Data Master Akademik (Excel)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(excelData).map(([key, value], index) => (
                <div key={index} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{key}</p>
                  <p className="text-[15px] font-bold text-slate-800 break-words">{value || "-"}</p>
                </div>
              ))}
            </div>
          </div>

          <hr className="border-slate-200 my-8" />

          {/* Bagian 2: 8 Syarat Data Pelacakan */}
          <div>
            <h4 className="text-sm font-bold text-emerald-600 uppercase tracking-wider mb-4 flex items-center gap-2"><CheckCircle size={16} /> 8 Syarat Data Pelacakan Karir</h4>
            
            {!trackedData ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center">
                <AlertCircle className="mx-auto text-amber-500 mb-2" size={32} />
                <p className="text-amber-800 font-bold">Data pelacakan belum tersedia.</p>
                <p className="text-amber-600 text-sm mt-1">Alumni ini belum dilacak atau formulir 8 syarat belum diisi.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailBox icon={<LinkIcon size={18} />} title="1. Alamat Sosial Media" value={[trackedData.linkedin, trackedData.instagram, trackedData.facebook, trackedData.tiktok].filter(Boolean).join(" | ")} />
                <DetailBox icon={<Mail size={18} />} title="2. Alamat Email" value={trackedData.email} />
                <DetailBox icon={<Phone size={18} />} title="3. Nomor HP / WhatsApp" value={trackedData.no_hp} />
                <DetailBox icon={<Building size={18} />} title="4. Tempat Bekerja (Instansi)" value={trackedData.tempat_kerja} />
                <DetailBox icon={<MapPin size={18} />} title="5. Alamat Bekerja" value={trackedData.alamat_kerja} />
                <DetailBox icon={<Briefcase size={18} />} title="6. Posisi / Jabatan" value={trackedData.posisi} />
                <DetailBox icon={<Users size={18} />} title="7. Jenis Pekerjaan" value={trackedData.jenis_pekerjaan} badge={true} />
                <DetailBox icon={<Globe size={18} />} title="8. Sosial Media Tempat Bekerja" value={trackedData.sosmed_kerja} link={true} />
              </div>
            )}
          </div>
        </div>
        
        {/* Footer */}
        <div className="p-6 border-t border-slate-100 bg-white flex justify-end shrink-0">
          <button onClick={onClose} className="px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95">
            Tutup Informasi Lengkap
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailBox({ icon, title, value, badge, link }) {
  const displayValue = value && value.trim() !== "" ? value : null;
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex gap-4 items-start">
      <div className="p-2.5 bg-slate-50 text-slate-500 rounded-xl border border-slate-100 shrink-0">{icon}</div>
      <div className="overflow-hidden">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{title}</p>
        {!displayValue ? (
          <span className="text-sm font-medium text-slate-400 italic">Belum diisi</span>
        ) : badge ? (
          <span className="inline-flex px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-md text-xs font-bold uppercase">{displayValue}</span>
        ) : link && displayValue.includes("http") ? (
          <a href={displayValue} target="_blank" rel="noreferrer" className="text-sm font-bold text-blue-600 hover:underline break-words truncate block">{displayValue}</a>
        ) : (
          <p className="text-[14px] font-semibold text-slate-800 break-words">{displayValue}</p>
        )}
      </div>
    </div>
  );
}

// --- SUBKOMPONEN FORMULIR EDIT ---
function EditForm({ target, existingData, onSave }) {
  // Tambahkan field opsional prodi dan tahun supaya tidak terhapus apabila disisipkan
  const [formData, setFormData] = useState(existingData || {
    nama: target.nama,
    prodi: target.prodi || '',
    tahun: target.tahun || '',
    email: '',
    no_hp: '',
    linkedin: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    jenis_pekerjaan: '',
    posisi: '',
    tempat_kerja: '',
    alamat_kerja: '',
    sosmed_kerja: '',
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    await onSave(formData);
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="p-8 bg-white">
      <div className="mb-8 p-6 bg-blue-50/50 rounded-2xl border border-blue-100">
        <h4 className="text-sm font-bold text-blue-800 mb-2 uppercase tracking-wider flex items-center gap-2"><CheckCircle size={16}/> 8 Kriteria Data Wajib</h4>
        <p className="text-xs text-blue-600 font-medium">Mohon lengkapi ke-8 informasi di bawah ini sesuai standar pelacakan database pusat.</p>
      </div>

      <div className="space-y-6">
        {/* Syarat 1, 2, 3 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-6 rounded-2xl border border-slate-100 bg-slate-50/30">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">2. Email <span className="text-red-500">*</span></label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">3. No HP / WA <span className="text-red-500">*</span></label>
            <input type="text" name="no_hp" value={formData.no_hp} onChange={handleChange} required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">1. Alamat Sosial Media (Opsional/Jika Ada)</label>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" name="linkedin" value={formData.linkedin} onChange={handleChange} placeholder="LinkedIn URL" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm" />
              <input type="text" name="instagram" value={formData.instagram} onChange={handleChange} placeholder="Instagram @..." className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm" />
              <input type="text" name="facebook" value={formData.facebook} onChange={handleChange} placeholder="Facebook URL" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm" />
              <input type="text" name="tiktok" value={formData.tiktok} onChange={handleChange} placeholder="TikTok @..." className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm" />
            </div>
          </div>
        </div>

        {/* Syarat 4, 6, 7 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 p-6 rounded-2xl border border-slate-100 bg-slate-50/30">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">7. Status Pekerjaan <span className="text-red-500">*</span></label>
            <select name="jenis_pekerjaan" value={formData.jenis_pekerjaan} onChange={handleChange} required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm appearance-none">
              <option value="">Pilih...</option>
              <option value="PNS">PNS / BUMN</option>
              <option value="Swasta">Swasta</option>
              <option value="Wirausaha">Wirausaha / Mandiri</option>
              <option value="Lainnya">Lainnya / Belum Bekerja</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">4. Tempat Bekerja</label>
            <input type="text" name="tempat_kerja" value={formData.tempat_kerja} onChange={handleChange} placeholder="Nama Instansi/Perusahaan" className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">6. Posisi / Jabatan</label>
            <input type="text" name="posisi" value={formData.posisi} onChange={handleChange} placeholder="Cth: Manager" className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm" />
          </div>
        </div>

        {/* Syarat 5, 8 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-6 rounded-2xl border border-slate-100 bg-slate-50/30">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">5. Alamat Tempat Bekerja</label>
            <textarea name="alamat_kerja" value={formData.alamat_kerja} onChange={handleChange} rows="2" placeholder="Gedung, Jalan, Kota..." className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm resize-none"></textarea>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">8. Sosmed Tempat Bekerja</label>
            <textarea name="sosmed_kerja" value={formData.sosmed_kerja} onChange={handleChange} rows="2" placeholder="Website atau LinkedIn Perusahaan..." className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm resize-none"></textarea>
          </div>
        </div>
      </div>

      <button type="submit" disabled={isSubmitting} className="mt-8 w-full py-4 bg-slate-900 hover:bg-indigo-600 text-white font-extrabold rounded-2xl text-[15px] flex justify-center items-center gap-2 transition-all disabled:opacity-70 shadow-lg active:scale-[0.98]">
        {isSubmitting ? <><div className="w-5 h-5 border-[3px] border-white/30 border-t-white rounded-full animate-spin"></div> Menyimpan Data...</> : <><Database size={18} /> Simpan 8 Data ke Database</>}
      </button>
    </form>
  );
}

// --- SUBKOMPONEN LOGIN ---
function LoginView({ onLogin }) {
  const [email, setEmail] = useState('nifaileka');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    if (email === "nifaileka" && password === "admin123") {
      localStorage.setItem("isLoggedIn", "true");
      onLogin();
    } else setError(true);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-200/40 rounded-full blur-[120px] mix-blend-multiply"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-200/40 rounded-full blur-[120px] mix-blend-multiply"></div>
      <div className="bg-white/80 backdrop-blur-xl p-10 rounded-[2rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] border border-white w-full max-w-md mx-4 relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="flex justify-center mb-8"><div className="w-20 h-20 rounded-3xl bg-indigo-600 flex items-center justify-center shadow-xl"><GraduationCap className="text-white" size={40} strokeWidth={2} /></div></div>
        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">AlumniTrack</h2>
          <p className="text-sm font-medium text-slate-500">Masuk untuk mengelola 8 kriteria data alumni.</p>
        </div>
        {error && <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-bold flex items-center gap-3 mb-6"><AlertCircle size={20} /> Gagal masuk.</div>}
        <form onSubmit={handleLogin} className="space-y-5">
          <div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">username</label><input type="text" required value={email} onChange={e => setEmail(e.target.value)} className="w-full px-5 py-3.5 bg-slate-50/50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none text-sm font-medium" /></div>
          <div><label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Kata Sandi</label><input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full px-5 py-3.5 bg-slate-50/50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none text-sm font-medium" /></div>
          <div className="pt-2"><button type="submit" className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[15px] rounded-2xl shadow-lg active:scale-95 transition-all">Masuk ke Dashboard</button></div>
        </form>
      </div>
    </div>
  );
}