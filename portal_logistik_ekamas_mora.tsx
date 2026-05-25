import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Truck, 
  PackageSearch, 
  Database,
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  X,
  CloudLightning,
  AlertCircle,
  FileText
} from 'lucide-react';

// --- FIREBASE IMPORTS ---
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, setDoc, addDoc, deleteDoc } from 'firebase/firestore';

// --- FIREBASE INITIALIZATION ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('pengiriman');
  
  // State Data dari Database
  const [deliveries, setDeliveries] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [masterData, setMasterData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State Form Pengiriman
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    noPo: '', noDn: '', noDo: '', noSj: '', date: '', item: '', qty: '', plant: '', location: '', status: 'OK', remarks: '', berkasUrl: ''
  });

  // State Form Stok
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockEditMode, setStockEditMode] = useState(false);
  const [currentStockId, setCurrentStockId] = useState(null);
  const [stockFormData, setStockFormData] = useState({
    spec: '', stockUnit2: 0, stockUnit4: 0
  });

  // State Form Master Data
  const [isMasterModalOpen, setIsMasterModalOpen] = useState(false);
  const [masterEditMode, setMasterEditMode] = useState(false);
  const [currentMasterId, setCurrentMasterId] = useState(null);
  const [masterFormData, setMasterFormData] = useState({
    noPo: '', item: '', qtyPo: 0
  });

  // State Modal Konfirmasi & Notifikasi
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, type: '', id: null });
  const [alertMessage, setAlertMessage] = useState('');

  // 1. Inisialisasi Autentikasi Database
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Autentikasi gagal:", error);
      }
    };
    initAuth();
    
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // 2. Mengambil Data Real-time dari Cloud Database
  useEffect(() => {
    if (!user) return;

    // Listener Data Pengiriman
    const deliveriesRef = collection(db, 'artifacts', appId, 'public', 'data', 'deliveries');
    const unsubDeliveries = onSnapshot(deliveriesRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setDeliveries(data);
    }, (error) => console.error("Gagal load pengiriman:", error));

    // Listener Data Stok
    const stocksRef = collection(db, 'artifacts', appId, 'public', 'data', 'stocks');
    const unsubStocks = onSnapshot(stocksRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStocks(data);
    }, (error) => console.error("Gagal load stok:", error));

    // Listener Master Data
    const masterRef = collection(db, 'artifacts', appId, 'public', 'data', 'masterData');
    const unsubMaster = onSnapshot(masterRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMasterData(data);
    }, (error) => console.error("Gagal load master data:", error));

    return () => {
      unsubDeliveries();
      unsubStocks();
      unsubMaster();
    };
  }, [user]);

  // --- HANDLERS UNTUK PENGIRIMAN ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Auto-select Item if PO changes, to be helpful (Optional, depending on flow)
    let updates = { [name]: value };
    if (name === 'noPo') {
      updates.item = ''; // reset item if PO changes
    }
    setFormData({ ...formData, ...updates });
  };

  const openAddModal = () => {
    if (masterData.length === 0) {
      setAlertMessage("Harap isi Master Data terlebih dahulu agar dapat memilih PO & Spek.");
      setActiveTab('master');
      return;
    }
    setFormData({ noPo: '', noDn: '', noDo: '', noSj: '', date: '', item: '', qty: '', plant: '', location: '', status: 'OK', remarks: '', berkasUrl: '' });
    setEditMode(false);
    setIsModalOpen(true);
  };

  const openEditModal = (data) => {
    setFormData(data);
    setCurrentId(data.id);
    setEditMode(true);
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const deliveriesRef = collection(db, 'artifacts', appId, 'public', 'data', 'deliveries');
    const payload = { ...formData, qty: Number(formData.qty) };

    if (editMode && currentId) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'deliveries', currentId), payload, { merge: true });
    } else {
      await addDoc(deliveriesRef, { ...payload, createdAt: Date.now() });
    }
    setIsModalOpen(false);
  };

  const confirmDelete = async () => {
    const { type, id } = deleteModal;
    if (!id) return;
    
    try {
      if (type === 'pengiriman') {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'deliveries', id));
      } else if (type === 'stok') {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'stocks', id));
      } else if (type === 'master') {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'masterData', id));
      }
    } catch (error) {
      console.error("Gagal menghapus:", error);
    }
    setDeleteModal({ isOpen: false, type: '', id: null });
  };

  const handleDelete = (id) => {
    setDeleteModal({ isOpen: true, type: 'pengiriman', id });
  };

  // --- HANDLERS UNTUK STOK ---
  const handleStockInputChange = (e) => {
    const { name, value } = e.target;
    setStockFormData({ ...stockFormData, [name]: name === 'spec' ? value : Number(value) });
  };

  const openAddStockModal = () => {
    setStockFormData({ spec: '', stockUnit2: 0, stockUnit4: 0 });
    setStockEditMode(false);
    setIsStockModalOpen(true);
  };

  const openEditStockModal = (data) => {
    setStockFormData({ spec: data.spec, stockUnit2: data.stockUnit2, stockUnit4: data.stockUnit4 });
    setCurrentStockId(data.id);
    setStockEditMode(true);
    setIsStockModalOpen(true);
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    const total = Number(stockFormData.stockUnit2) + Number(stockFormData.stockUnit4);
    const payload = { ...stockFormData, total, updatedAt: Date.now() };
    const stocksRef = collection(db, 'artifacts', appId, 'public', 'data', 'stocks');
    
    if (stockEditMode && currentStockId) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'stocks', currentStockId), payload, { merge: true });
    } else {
      await addDoc(stocksRef, payload);
    }
    setIsStockModalOpen(false);
  };

  const handleDeleteStock = (id) => {
    setDeleteModal({ isOpen: true, type: 'stok', id });
  };

  // --- HANDLERS UNTUK MASTER DATA ---
  const handleMasterInputChange = (e) => {
    const { name, value } = e.target;
    setMasterFormData({ ...masterFormData, [name]: name === 'qtyPo' ? Number(value) : value });
  };

  const openAddMasterModal = () => {
    setMasterFormData({ noPo: '', item: '', qtyPo: 0 });
    setMasterEditMode(false);
    setIsMasterModalOpen(true);
  };

  const openEditMasterModal = (data) => {
    setMasterFormData({ noPo: data.noPo, item: data.item, qtyPo: data.qtyPo });
    setCurrentMasterId(data.id);
    setMasterEditMode(true);
    setIsMasterModalOpen(true);
  };

  const handleSaveMaster = async (e) => {
    e.preventDefault();
    const payload = { ...masterFormData, qtyPo: Number(masterFormData.qtyPo), updatedAt: Date.now() };
    const masterRef = collection(db, 'artifacts', appId, 'public', 'data', 'masterData');
    
    if (masterEditMode && currentMasterId) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'masterData', currentMasterId), payload, { merge: true });
    } else {
      await addDoc(masterRef, { ...payload, createdAt: Date.now() });
    }
    setIsMasterModalOpen(false);
  };

  const handleDeleteMaster = (id) => {
    setDeleteModal({ isOpen: true, type: 'master', id });
  };


  // --- KALKULASI & FILTER ---
  
  // Filter Data Pengiriman untuk Tabel
  const filteredDeliveries = deliveries.filter(d => 
    (d.noPo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.noDo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (d.location || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Dropdown Options (derived from Master Data)
  const uniquePOs = [...new Set(masterData.map(m => m.noPo))].filter(Boolean);
  // Ambil Item/Spek yang relevan dengan PO yang dipilih, jika tidak ada PO terpilih, tampilkan semua
  const relevantMasterItems = masterData.filter(m => formData.noPo ? m.noPo === formData.noPo : true);
  const uniqueItems = [...new Set(relevantMasterItems.map(m => m.item))].filter(Boolean);

  // Kalkulasi Rekapan PO (Dashboard)
  const poSummary = masterData.map(md => {
    const totalDikirim = deliveries
      .filter(d => d.noPo === md.noPo && d.item === md.item)
      .reduce((sum, d) => sum + (Number(d.qty) || 0), 0);
    return {
      ...md,
      dikirim: totalDikirim,
      sisaPo: (Number(md.qtyPo) || 0) - totalDikirim
    };
  });

  // Kalkulasi Live Stok
  const liveStocks = stocks.map(st => {
    // Cari total pengiriman yang Item/Spek-nya sama persis dengan spesifikasi di Stok
    const totalDiambil = deliveries
      .filter(d => d.item === st.spec)
      .reduce((sum, d) => sum + (Number(d.qty) || 0), 0);
    
    const stokAwalTotal = (Number(st.stockUnit2) || 0) + (Number(st.stockUnit4) || 0);
    return {
      ...st,
      totalDiambil,
      sisaStok: stokAwalTotal - totalDiambil
    };
  });

  const totalSisaStockGlobal = liveStocks.reduce((sum, curr) => sum + curr.sisaStok, 0);

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-800">
      
      {/* SIDEBAR */}
      <div className="w-72 bg-slate-900 text-white flex flex-col shadow-xl z-10">
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold tracking-tight text-blue-400">Portal Logistik</h1>
          <p className="text-xs text-slate-400 mt-1">Ekamas Mora Republik</p>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <LayoutDashboard size={20} /> Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('pengiriman')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'pengiriman' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Truck size={20} /> Data Pengiriman
          </button>
          <button 
            onClick={() => setActiveTab('stok')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'stok' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <PackageSearch size={20} /> Stok & Spek PO
          </button>
          <div className="pt-4 mt-2 border-t border-slate-800">
             <button 
              onClick={() => setActiveTab('master')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'master' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <Database size={20} /> Master Data
            </button>
          </div>
        </nav>
        <div className="p-4 border-t border-slate-700 text-xs text-slate-500 text-center flex flex-col gap-2 bg-slate-950">
          {user ? (
            <span className="flex items-center justify-center gap-1 text-emerald-400 font-medium">
               <CloudLightning size={14}/> Database Online Aktif
            </span>
          ) : (
            <span className="text-amber-500 flex items-center justify-center gap-1">
               <AlertCircle size={14}/> Menghubungkan...
            </span>
          )}
          Project 2026 Update
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col max-h-screen overflow-hidden">
        
        {/* HEADER */}
        <header className="bg-white h-16 border-b border-slate-200 flex items-center justify-between px-8 shadow-sm shrink-0">
          <h2 className="text-lg font-semibold text-slate-700">
            {activeTab === 'dashboard' && 'Dashboard Ekamas Mora Republik'}
            {activeTab === 'pengiriman' && 'Rekapan Data Pengiriman (DO/DN)'}
            {activeTab === 'stok' && 'Manajemen Stok Tiang'}
            {activeTab === 'master' && 'Manajemen Master Data PO'}
          </h2>
          <div className="flex items-center gap-4">
            <div className="h-8 w-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 font-bold">
              EM
            </div>
          </div>
        </header>

        {/* CONTENT AREA */}
        <main className="flex-1 overflow-auto p-8 relative">
          
          {!user && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center">
              <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-200 flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="font-medium text-slate-700">Menyambungkan ke Cloud Database...</p>
              </div>
            </div>
          )}

          {/* TAB: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><Truck size={24}/></div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Total Dokumen GI</p>
                      <p className="text-2xl font-bold text-slate-800">{deliveries.length} <span className="text-sm font-normal text-slate-400">Pengiriman</span></p>
                    </div>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><PackageSearch size={24}/></div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Estimasi Sisa Stok Total</p>
                      <p className="text-2xl font-bold text-slate-800">{totalSisaStockGlobal.toLocaleString()} <span className="text-sm font-normal text-slate-400">Batang</span></p>
                    </div>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><Database size={24}/></div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium">Jumlah Data PO Aktif</p>
                      <p className="text-2xl font-bold text-slate-800">{masterData.length} <span className="text-sm font-normal text-slate-400">PO</span></p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabel Rekapan PO Dashboard */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-slate-50">
                   <h3 className="font-semibold text-slate-800">Rekapan PO Ekamas Mora Republik</h3>
                   <p className="text-xs text-slate-500">Otomatis dihitung berdasarkan pengambilan di Data Pengiriman.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-white border-b border-slate-200 text-slate-500">
                        <th className="px-6 py-4">NO PO</th>
                        <th className="px-6 py-4">Item / Spek</th>
                        <th className="px-6 py-4 text-right">QTY PO Order</th>
                        <th className="px-6 py-4 text-right text-amber-600">Total Diambil</th>
                        <th className="px-6 py-4 text-right font-bold text-emerald-600">SISA PO</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {poSummary.map((po, i) => (
                        <tr key={po.id || i} className="hover:bg-slate-50">
                          <td className="px-6 py-3 font-semibold text-slate-900">{po.noPo}</td>
                          <td className="px-6 py-3 font-medium text-blue-700">{po.item}</td>
                          <td className="px-6 py-3 text-right text-slate-600">{po.qtyPo.toLocaleString()}</td>
                          <td className="px-6 py-3 text-right text-amber-600 font-medium">{po.dikirim.toLocaleString()}</td>
                          <td className="px-6 py-3 text-right font-bold text-emerald-600">{po.sisaPo.toLocaleString()}</td>
                        </tr>
                      ))}
                      {poSummary.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-6 py-8 text-center text-slate-400">Belum ada Master Data PO yang diinput.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: PENGIRIMAN */}
          {activeTab === 'pengiriman' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col h-full min-h-[500px]">
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50 rounded-t-xl">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Cari No PO, DO, atau Lokasi..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
                  />
                </div>
                <button 
                  onClick={openAddModal}
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 shadow-sm"
                >
                  <Plus size={18} /> Tambah Pengiriman
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
                  <thead>
                    <tr className="bg-white text-slate-500 font-semibold border-b border-slate-200">
                      <th className="px-5 py-4 w-24">Aksi</th>
                      <th className="px-5 py-4">Tgl GI</th>
                      <th className="px-5 py-4">NO PO</th>
                      <th className="px-5 py-4">NO SJ</th>
                      <th className="px-5 py-4">NO DO</th>
                      <th className="px-5 py-4">Item (Spek)</th>
                      <th className="px-5 py-4 text-right">QTY Diambil</th>
                      <th className="px-5 py-4">Plant Pengambilan</th>
                      <th className="px-5 py-4">Lokasi Tujuan</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-center">Berkas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDeliveries.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3 flex items-center gap-2">
                          <button onClick={() => openEditModal(row)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md bg-blue-50"><Edit size={16}/></button>
                          <button onClick={() => handleDelete(row.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded-md bg-red-50"><Trash2 size={16}/></button>
                        </td>
                        <td className="px-5 py-3 text-slate-700">{row.date}</td>
                        <td className="px-5 py-3 font-medium text-slate-900">{row.noPo}</td>
                        <td className="px-5 py-3 text-slate-600">{row.noSj}</td>
                        <td className="px-5 py-3 text-slate-600">{row.noDo}</td>
                        <td className="px-5 py-3 font-medium text-blue-700">{row.item}</td>
                        <td className="px-5 py-3 font-bold text-slate-700 text-right">{row.qty}</td>
                        <td className="px-5 py-3 font-medium text-indigo-700">{row.plant}</td>
                        <td className="px-5 py-3 font-medium text-slate-800">{row.location}</td>
                        <td className="px-5 py-3">
                           <span className={`px-2 py-1 rounded text-xs font-semibold ${row.status === 'OK' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{row.status}</span>
                        </td>
                        <td className="px-5 py-3 text-center">
                          {row.berkasUrl ? (
                            <a href={row.berkasUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors" title="Lihat PDF">
                              <FileText size={14} /> PDF
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Kosong</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredDeliveries.length === 0 && (
                      <tr>
                        <td colSpan="11" className="px-5 py-16 text-center text-slate-400">
                          <Truck size={40} className="mx-auto mb-3 opacity-20" />
                          Belum ada data pengiriman.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: STOK TIANG */}
          {activeTab === 'stok' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden max-w-6xl">
               <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                 <div>
                   <h3 className="font-semibold text-slate-800 text-lg">Manajemen Stok Fisik Tiang</h3>
                   <p className="text-xs text-slate-500 mt-1">Sisa Stok Live akan berkurang otomatis sesuai data pengiriman yang diinput.</p>
                 </div>
                 <button 
                  onClick={openAddStockModal}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm"
                 >
                  <Plus size={18} /> Tambah Stok Awal
                 </button>
               </div>
               
               <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-white border-b border-slate-200 text-slate-500">
                        <th className="px-6 py-4 w-24">Aksi</th>
                        <th className="px-6 py-4">Spek Tiang (Sesuai Master)</th>
                        <th className="px-6 py-4 text-right border-l border-slate-100">Awal Unit 2</th>
                        <th className="px-6 py-4 text-right">Awal Unit 4</th>
                        <th className="px-6 py-4 text-right bg-slate-50 border-x border-slate-100 font-semibold text-slate-800">Total Awal</th>
                        <th className="px-6 py-4 text-right text-amber-600 font-semibold">Telah Diambil</th>
                        <th className="px-6 py-4 text-right font-bold text-blue-700">SISA STOK LIVE</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {liveStocks.map((stock) => (
                        <tr key={stock.id} className="hover:bg-slate-50">
                          <td className="px-6 py-3 flex items-center gap-2">
                            <button onClick={() => openEditStockModal(stock)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md bg-blue-50"><Edit size={16}/></button>
                            <button onClick={() => handleDeleteStock(stock.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded-md bg-red-50"><Trash2 size={16}/></button>
                          </td>
                          <td className="px-6 py-3 font-semibold text-slate-800">{stock.spec}</td>
                          <td className="px-6 py-3 text-right text-slate-500 border-l border-slate-100">{stock.stockUnit2?.toLocaleString() || 0}</td>
                          <td className="px-6 py-3 text-right text-slate-500">{stock.stockUnit4?.toLocaleString() || 0}</td>
                          <td className="px-6 py-3 text-right bg-slate-50 border-x border-slate-100 font-medium text-slate-700">{stock.total?.toLocaleString() || 0}</td>
                          <td className="px-6 py-3 text-right text-amber-600 font-medium">{stock.totalDiambil.toLocaleString()}</td>
                          <td className="px-6 py-3 text-right font-bold text-blue-700 text-base">{stock.sisaStok.toLocaleString()}</td>
                        </tr>
                      ))}
                      {liveStocks.length === 0 && (
                        <tr>
                          <td colSpan="7" className="px-6 py-16 text-center text-slate-400">
                            Data stok awal kosong. Silakan tambah data fisik stok.
                          </td>
                        </tr>
                      )}
                    </tbody>
                 </table>
               </div>
            </div>
          )}

          {/* TAB: MASTER DATA */}
          {activeTab === 'master' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden max-w-5xl">
               <div className="p-5 border-b border-indigo-100 bg-indigo-50 flex justify-between items-center">
                 <div>
                   <h3 className="font-semibold text-indigo-900 text-lg">Master Data PO Ekamas Mora Republik</h3>
                   <p className="text-xs text-indigo-700 mt-1">Data yang ditambahkan di sini akan muncul sebagai dropdown di form Pengiriman.</p>
                 </div>
                 <button 
                  onClick={openAddMasterModal}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm"
                 >
                  <Plus size={18} /> Tambah Data PO
                 </button>
               </div>
               
               <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-white border-b border-slate-200 text-slate-500">
                        <th className="px-6 py-4 w-24">Aksi</th>
                        <th className="px-6 py-4">Nomor PO</th>
                        <th className="px-6 py-4">Item (Spek)</th>
                        <th className="px-6 py-4 text-right">QTY PO (Order)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {masterData.map((master) => (
                        <tr key={master.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4 flex items-center gap-2">
                            <button onClick={() => openEditMasterModal(master)} className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-md bg-indigo-50"><Edit size={16}/></button>
                            <button onClick={() => handleDeleteMaster(master.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded-md bg-red-50"><Trash2 size={16}/></button>
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-900">{master.noPo}</td>
                          <td className="px-6 py-4 font-medium text-blue-700">{master.item}</td>
                          <td className="px-6 py-4 text-right font-bold text-emerald-600">{master.qtyPo?.toLocaleString() || 0}</td>
                        </tr>
                      ))}
                      {masterData.length === 0 && (
                        <tr>
                          <td colSpan="4" className="px-6 py-16 text-center text-slate-400">
                            <Database size={40} className="mx-auto mb-3 opacity-20" />
                            Master Data PO masih kosong. Wajib diisi agar dapat menginput pengiriman.
                          </td>
                        </tr>
                      )}
                    </tbody>
                 </table>
               </div>
            </div>
          )}

        </main>
      </div>

      {/* --- MODAL PENGIRIMAN --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <Truck className="text-blue-600" size={20} /> 
                {editMode ? 'Edit Data Pengiriman' : 'Input Pengiriman Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:bg-slate-200 p-1 rounded-full">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Nomor PO (Dari Master Data)</label>
                    <select name="noPo" value={formData.noPo} onChange={handleInputChange} required className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white">
                      <option value="" disabled>-- Pilih Nomor PO --</option>
                      {uniquePOs.map((po, i) => <option key={i} value={po}>{po}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Nomor DN</label>
                    <input type="text" name="noDn" value={formData.noDn} onChange={handleInputChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Nomor DO</label>
                    <input type="text" name="noDo" value={formData.noDo} onChange={handleInputChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Nomor Surat Jalan (SJ)</label>
                    <input type="text" name="noSj" value={formData.noSj} onChange={handleInputChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Tanggal GI</label>
                    <input type="text" name="date" value={formData.date} onChange={handleInputChange} placeholder="Contoh: 20.04.2026" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Item (Spek)</label>
                      <select name="item" value={formData.item} onChange={handleInputChange} required className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white">
                        <option value="" disabled>-- Pilih Item --</option>
                        {uniqueItems.map((item, i) => <option key={i} value={item}>{item}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">QTY (Btg)</label>
                      <input type="number" name="qty" value={formData.qty} onChange={handleInputChange} required className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Plant Pengambilan</label>
                      <input type="text" name="plant" value={formData.plant} onChange={handleInputChange} required placeholder="Contoh: 1104 / Unit 4" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Lokasi Tujuan Pengiriman</label>
                      <input type="text" name="location" value={formData.location} onChange={handleInputChange} required placeholder="Contoh: MEDAN" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Status Kesesuaian</label>
                    <select name="status" value={formData.status} onChange={handleInputChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white">
                      <option value="OK">OK</option>
                      <option value="TIDAK SESUAI">TIDAK SESUAI</option>
                      <option value="PENDING">PENDING</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Link Berkas PDF (Google Drive/Dropbox)</label>
                    <input type="url" name="berkasUrl" value={formData.berkasUrl} onChange={handleInputChange} placeholder="Contoh: https://drive.google.com/file/..." className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Keterangan / Notes</label>
                    <textarea name="remarks" value={formData.remarks} onChange={handleInputChange} rows="2" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"></textarea>
                  </div>
                </div>
              </div>
              
              <div className="pt-6 mt-4 border-t border-slate-100 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Batal</button>
                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm">Simpan Data Pengiriman</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL STOK --- */}
      {isStockModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <PackageSearch className="text-emerald-600" size={20} /> 
                {stockEditMode ? 'Edit Stok Awal' : 'Input Stok Awal Baru'}
              </h3>
              <button onClick={() => setIsStockModalOpen(false)} className="text-slate-400 hover:bg-slate-200 p-1 rounded-full">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveStock} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Spesifikasi Tiang</label>
                <input type="text" name="spec" value={stockFormData.spec} onChange={handleStockInputChange} placeholder="Contoh: 7 (3mm) atau T7 - 3mm" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                <p className="text-xs text-slate-500 mt-1">Pastikan nama spek sama persis dengan Master Data agar "Sisa Stok Live" berfungsi.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Stok Awal Unit 2</label>
                  <input type="number" name="stockUnit2" value={stockFormData.stockUnit2} onChange={handleStockInputChange} required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Stok Awal Unit 4</label>
                  <input type="number" name="stockUnit4" value={stockFormData.stockUnit4} onChange={handleStockInputChange} required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500" />
                </div>
              </div>
              
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsStockModalOpen(false)} className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Batal</button>
                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm">Simpan Stok Awal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL MASTER DATA --- */}
      {isMasterModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-indigo-100 flex justify-between items-center bg-indigo-50">
              <h3 className="font-bold text-lg text-indigo-900 flex items-center gap-2">
                <Database className="text-indigo-600" size={20} /> 
                {masterEditMode ? 'Edit Master Data PO' : 'Tambah Master Data PO'}
              </h3>
              <button onClick={() => setIsMasterModalOpen(false)} className="text-indigo-400 hover:bg-indigo-200 p-1 rounded-full">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveMaster} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Nomor PO</label>
                <input type="text" name="noPo" value={masterFormData.noPo} onChange={handleMasterInputChange} placeholder="Contoh: 173156" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Item (Spek)</label>
                <input type="text" name="item" value={masterFormData.item} onChange={handleMasterInputChange} placeholder="Contoh: 7 (3mm)" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">QTY PO (Order Awal)</label>
                <input type="number" name="qtyPo" value={masterFormData.qtyPo} onChange={handleMasterInputChange} required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500" />
              </div>
              
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3 mt-6">
              <button type="button" onClick={() => setIsMasterModalOpen(false)} className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Batal</button>
              <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm">Simpan Master Data</button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* --- CUSTOM MODAL KONFIRMASI HAPUS --- */}
    {deleteModal.isOpen && (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={32} />
            </div>
            <h3 className="font-bold text-xl text-slate-800 mb-2">Hapus Data?</h3>
            <p className="text-slate-500 text-sm">Data yang dihapus tidak dapat dikembalikan. Yakin ingin melanjutkan?</p>
          </div>
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button onClick={() => setDeleteModal({ isOpen: false, type: '', id: null })} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">Batal</button>
            <button onClick={confirmDelete} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-colors">Ya, Hapus</button>
          </div>
        </div>
      </div>
    )}

    {/* --- CUSTOM ALERT MODAL --- */}
    {alertMessage && (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
          <div className="p-6 flex flex-col items-center text-center">
            <AlertCircle size={40} className="text-amber-500 mb-4" />
            <p className="font-medium text-slate-800">{alertMessage}</p>
          </div>
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-center">
            <button onClick={() => setAlertMessage('')} className="px-8 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors">Mengerti</button>
          </div>
        </div>
      </div>
    )}

  </div>
);
}