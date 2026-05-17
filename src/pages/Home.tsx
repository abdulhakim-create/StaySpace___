import React, { useState, useEffect } from "react";
import { Kost } from "@/src/types";
import KostCard from "@/src/components/KostCard";
import { Input } from "@/components/ui/input";
import { Search, SlidersHorizontal, MapPin, Heart, Flame, School, Sparkles, Receipt, Users, User as UserIcon, ShieldCheck, Filter, RotateCcw, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { dataService } from "@/src/services/dataService";

interface HomeProps {
  user: any;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  activeCategory: string;
  setActiveCategory: (val: string) => void;
}

const CATEGORIES = [
  { id: "Terpopuler", label: "Terpopuler", icon: Flame },
  { id: "Dekat Kampus", label: "Dekat Kampus", icon: School },
  { id: "Eksklusif", label: "Eksklusif", icon: Sparkles },
  { id: "Murah", label: "Murah", icon: Receipt },
  { id: "Putri", label: "Putri Only", icon: UserIcon },
  { id: "Putra", label: "Putra Only", icon: Users },
];

const COMMON_FACILITIES = ["AC", "WiFi", "Kamar Mandi Dalam", "Kasur", "Lemari", "Meja Belajar"];
const GENDERS = ["Campur", "Putra", "Putri"];

export default function Home({ user, searchQuery, setSearchQuery, activeCategory, setActiveCategory }: HomeProps) {
  const [kosts, setKosts] = useState<Kost[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"cheapest" | "expensive" | "rating">("rating");

  // Filter States
  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState<number | "">("");
  const [maxPrice, setMaxPrice] = useState<number | "">("");
  const [selectedGender, setSelectedGender] = useState<string>("");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);

  useEffect(() => {
    fetchKosts();
    if (user) {
      fetchFavorites();
    }
  }, [user]);

  const fetchKosts = async () => {
    setLoading(true);
    const data = await dataService.getKosts();
    setKosts(data);
    setLoading(false);
  };

  const fetchFavorites = async () => {
    if (!user) return;
    const favs = await dataService.getFavorites(user.id);
    setFavorites(favs);
  };

  const toggleFavorite = async (kostId: string) => {
    if (!user) {
      toast.info("Silakan login untuk menyimpan favorit");
      return;
    }

    try {
      const added = await dataService.toggleFavorite(user.id, kostId);
      if (added) {
        setFavorites([...favorites, kostId]);
        toast.success("Disimpan ke favorit");
      } else {
        setFavorites(favorites.filter((id) => id !== kostId));
        toast.info("Dihapus dari favorit");
      }
    } catch (error) {
      toast.error("Gagal memperbarui favorit");
    }
  };

  const filteredKosts = kosts
    .filter((k) => {
      const matchesSearch = 
        k.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        k.location.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = 
        activeCategory === "Terpopuler" || 
        (activeCategory === "Murah" && k.price < 1000000) ||
        (activeCategory === "Eksklusif" && (k.isExclusive || k.price > 2000000)) ||
        (activeCategory === "Putri" && k.type === "Putri") ||
        (activeCategory === "Putra" && k.type === "Putra") ||
        (activeCategory === "Dekat Kampus" && (k.nearCampus || k.location.toLowerCase().includes("kampus")));

      const matchesMinPrice = minPrice === "" || k.price >= Number(minPrice);
      const matchesMaxPrice = maxPrice === "" || k.price <= Number(maxPrice);
      const matchesGender = selectedGender === "" || k.type.toLowerCase() === selectedGender.toLowerCase();
      const matchesFacilities = selectedFacilities.length === 0 || selectedFacilities.every(f => 
        k.facilities.some(kf => kf.toLowerCase() === f.toLowerCase())
      );

      return matchesSearch && matchesCategory && matchesMinPrice && matchesMaxPrice && matchesGender && matchesFacilities;
    })
    .sort((a, b) => {
      // Prioritize Featured Kosts
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;

      if (sortBy === "cheapest") return a.price - b.price;
      if (sortBy === "expensive") return b.price - a.price;
      return b.rating - a.rating;
    });

  return (
    <div className="flex flex-col min-h-screen">
      {/* Categories Bar */}
      <div className="px-4 md:px-12 py-3 border-b flex gap-10 items-center overflow-x-auto whitespace-nowrap bg-white/80 backdrop-blur-md sticky top-[72px] z-40 no-scrollbar">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex flex-col items-center gap-2 pb-2 transition-all cursor-pointer border-b-2 min-w-[70px] ${
                isActive 
                  ? "border-indigo-600 text-indigo-600 opacity-100" 
                  : "border-transparent text-gray-500 opacity-60 hover:opacity-100 hover:border-gray-200"
              }`}
            >
              <Icon className={`w-6 h-6 transition-transform ${isActive ? "scale-110" : "group-hover:scale-105"}`} />
              <span className="text-[10px] font-bold uppercase tracking-widest">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 md:px-12 py-10">
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-1">
              {searchQuery ? `Hasil pencarian untuk "${searchQuery}"` : `${activeCategory} di STAYSPACE`}
            </h2>
            <p className="text-gray-500 text-sm italic">
              {filteredKosts.length} properti tersedia untuk Anda.
            </p>
          </div>
          <div className="flex gap-2">
              {/* Custom Filter Button */}
              <button
                className="flex items-center gap-2 border px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors bg-white shadow-sm"
                onClick={() => setShowFilters(true)}
              >
                <Filter className="w-4 h-4" />
                Filter
              </button>
              
              {/* Custom Modal */}
              <AnimatePresence>
                {showFilters && (
                  <>
                    <motion.div 
                      className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowFilters(false)}
                    />
                    <motion.div 
                      className="fixed inset-0 m-auto z-50 w-full max-w-[425px] h-fit max-h-[85vh] bg-white rounded-xl shadow-2xl overflow-y-auto"
                      initial={{ opacity: 0, scale: 0.95, y: -20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -20 }}
                    >
                      <div className="p-6">
                        <div className="mb-4 flex items-center justify-between">
                          <div>
                            <h2 className="text-xl font-bold">Filter Pencarian</h2>
                            <p className="text-sm text-gray-500">Sesuaikan pencarian kost dengan berbagai filter.</p>
                          </div>
                          <button onClick={() => setShowFilters(false)} className="p-2 hover:bg-gray-100 rounded-full">
                            <span className="sr-only">Tutup</span>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                        <div className="grid gap-6 py-4">
                  
                  {/* Rentang Harga */}
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm">Rentang Harga (per bulan)</h4>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">Rp</span>
                        <Input 
                          type="number"
                          placeholder="Min" 
                          className="pl-9"
                          value={minPrice}
                          onChange={(e) => setMinPrice(e.target.value ? Number(e.target.value) : "")}
                        />
                      </div>
                      <span className="text-gray-400">-</span>
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">Rp</span>
                        <Input 
                          type="number"
                          placeholder="Max" 
                          className="pl-9"
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : "")}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Jenis Kelamin */}
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm">Tipe Penghuni</h4>
                    <div className="flex flex-wrap gap-2">
                      <button
                        className={`px-4 py-2 border rounded-full text-sm font-medium transition-colors ${
                          selectedGender === "" ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                        onClick={() => setSelectedGender("")}
                      >
                        Semua
                      </button>
                      {GENDERS.map(g => (
                        <button
                          key={g}
                          className={`px-4 py-2 border rounded-full text-sm font-medium transition-colors ${
                            selectedGender === g ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-700 hover:bg-gray-50"
                          }`}
                          onClick={() => setSelectedGender(g)}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fasilitas */}
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm">Fasilitas</h4>
                    <div className="flex flex-wrap gap-2">
                      {COMMON_FACILITIES.map(f => {
                        const isSelected = selectedFacilities.includes(f);
                        return (
                          <button
                            key={f}
                            className={`px-4 py-2 border rounded-full text-sm font-medium transition-colors ${
                              isSelected ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-700 hover:bg-gray-50"
                            }`}
                            onClick={() => {
                              if (isSelected) {
                                setSelectedFacilities(selectedFacilities.filter(item => item !== f));
                              } else {
                                setSelectedFacilities([...selectedFacilities, f]);
                              }
                            }}
                          >
                            {f}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  
                        </div>
                        <div className="mt-6 flex flex-col sm:flex-row gap-2 sm:justify-end border-t pt-4">
                          <Button 
                            variant="outline" 
                            className="w-full sm:w-auto font-semibold"
                            onClick={() => {
                              setMinPrice("");
                              setMaxPrice("");
                              setSelectedGender("");
                              setSelectedFacilities([]);
                            }}
                          >
                            <RotateCcw className="w-4 h-4 mr-2 text-gray-500" />
                            Reset
                          </Button>
                          <Button 
                            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-600/20"
                            onClick={() => setShowFilters(false)}
                          >
                            <Check className="w-4 h-4 mr-2" />
                            Terapkan
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

            <button
              className="flex items-center gap-2 border px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors bg-white search-pill shadow-sm"
              onClick={() => {
                const nextSort = sortBy === "rating" ? "cheapest" : sortBy === "cheapest" ? "expensive" : "rating";
                setSortBy(nextSort);
              }}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {sortBy === "rating" ? "Rating Terbaik" : sortBy === "cheapest" ? "Harga Terendah" : "Harga Tertinggi"}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[4/3] bg-gray-100 animate-pulse rounded-xl" />
                <div className="h-4 bg-gray-100 animate-pulse rounded-full w-2/3" />
                <div className="h-4 bg-gray-100 animate-pulse rounded-full w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredKosts.length > 0 ? (
              <motion.div 
                layout
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-12"
              >
                {filteredKosts.map((kost) => (
                  <motion.div
                    key={kost.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2 }}
                  >
                    <KostCard
                      kost={kost}
                      isFavorite={favorites.includes(kost.id)}
                      onToggleFavorite={() => toggleFavorite(kost.id)}
                    />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-24 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200"
              >
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-xl text-gray-900 font-bold">Tidak ada hasil ditemukan</p>
                <p className="text-gray-500 mt-1 max-w-xs mx-auto">Coba cari dengan kata kunci lain atau ubah filter kategori Anda.</p>
                <Button 
                  variant="outline" 
                  className="mt-6 border-indigo-600 text-indigo-600 hover:bg-indigo-50" 
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("Terpopuler");
                  }}
                >
                  Reset Pencarian
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Why StaySpace? */}
      <section className="bg-indigo-950 text-white py-20 mt-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-[100px] -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/20 blur-[100px] -ml-32 -mb-32"></div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Kenapa STAYSPACE?</h2>
            <div className="w-20 h-1 bg-indigo-600 mx-auto rounded-full"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
            <div className="space-y-4 group p-6 rounded-3xl hover:bg-white/5 transition-colors">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto border border-white/20 group-hover:scale-110 transition-transform">
                <Search className="w-8 h-8 text-indigo-400" />
              </div>
              <h3 className="text-xl font-bold group-hover:text-indigo-300 transition-colors">Pencarian Cerdas</h3>
              <p className="text-gray-400 text-sm">Temukan hunian impian Anda dengan filter lengkap mulai dari harga hingga fasilitas.</p>
            </div>
            <div 
              className="space-y-4 group cursor-pointer hover:bg-white/5 p-6 rounded-3xl transition-colors"
              onClick={() => window.open('https://www.google.com/maps/search/Kost+terdekat', '_blank')}
            >
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto border border-white/20 group-hover:scale-110 transition-transform">
                <MapPin className="w-8 h-8 text-indigo-400" />
              </div>
              <h3 className="text-xl font-bold group-hover:text-indigo-300 transition-colors">Lokasi Strategis</h3>
              <p className="text-gray-400 text-sm">Semua hunian berada di lokasi strategis dan dekat dengan kampus atau area kerja.</p>
              <div className="text-xs text-indigo-300 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Buka di Google Maps &rarr;
              </div>
            </div>
            <div className="space-y-4 group p-6 rounded-3xl hover:bg-white/5 transition-colors">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto border border-white/20 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-8 h-8 text-indigo-400" />
              </div>
              <h3 className="text-xl font-bold group-hover:text-indigo-300 transition-colors">Terpercaya</h3>
              <p className="text-gray-400 text-sm">Data kost diverifikasi untuk memastikan keamanan dan kenyamanan bagi Anda.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-16 mt-auto border-t">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-3 group">
              <svg viewBox="0 0 100 100" className="w-10 h-10" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 40 L50 10 L90 40 V90 H10 V40Z" stroke="#0F2A4A" strokeWidth="8" strokeLinejoin="round" />
                <path d="M30 45 L50 30 L75 48 V80 H30 V45Z" stroke="#0F2A4A" strokeWidth="4" strokeLinejoin="round" />
                <path d="M55 35 L85 55 V85 H70 V45 Z" fill="#D4AF37" opacity="0.8" />
                <rect x="42" y="70" width="12" height="20" fill="#0F2A4A" />
                <rect x="62" y="62" width="6" height="6" fill="#0F2A4A" />
              </svg>
              <div className="flex flex-col -space-y-1 text-left">
                <span className="text-xl font-black tracking-[0.2em] text-[#0F2A4A] uppercase">
                  StaySpace
                </span>
                <span className="text-[8px] font-bold tracking-[0.4em] text-gray-400 uppercase">
                  Exclusive Living
                </span>
              </div>
            </div>
            <p className="text-gray-500 text-sm">
              © {new Date().getFullYear()} STAYSPACE. Dibuat dengan ❤️ untuk kenyamanan hunian Anda.
            </p>
            <div className="flex gap-6">
              <a href="#" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors">Instagram</a>
              <a href="#" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors">Twitter</a>
              <a href="#" className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors">Kontak</a>
            </div>
          </div>
        </div>
      </footer>
</div>
  );
}
