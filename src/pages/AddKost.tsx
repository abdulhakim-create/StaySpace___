import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Plus, ArrowLeft, Upload, Check, Edit } from "lucide-react";

import { dataService } from "@/src/services/dataService";

export default function AddKost({ user }: { user: any }) {
  const { id } = useParams();
  const [formData, setFormData] = useState({
    name: "",
    location: "",
    price: "",
    type: "Campur",
    description: "",
    contact: "",
    facilities: "",
    nearCampus: false,
    isExclusive: false,
    isFeatured: false,
    images: [] as string[]
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(!!id);
  const [uploadingImage, setUploadingImage] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || user.role !== "owner") {
      navigate("/");
      return;
    }

    const loadData = async () => {
      if (id) {
        setFetching(true);
        const data = await dataService.getKostById(id);
        if (data) {
          if (data.ownerId !== user.id) {
            toast.error("Anda tidak memiliki akses ke kost ini");
            navigate("/dashboard");
            return;
          }
          setFormData({
            ...data,
            price: data.price.toString(),
            facilities: Array.isArray(data.facilities) ? data.facilities.join(", ") : (data.facilities || ""),
            isExclusive: !!data.isExclusive,
            isFeatured: !!data.isFeatured,
            images: data.images || []
          });
        } else {
          toast.error("Gagal memuat data kost");
        }
        setFetching(false);
      }
    };

    if (id) loadData();
  }, [id, user, navigate]);

  if (!user || user.role !== "owner") return null;
  if (fetching) return <div className="p-20 text-center text-lg">Memuat data...</div>;

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          // Max dimension 1200px
          const MAX_SIZE = 1200;
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Compress to WebP (best) or JPEG with 0.7 quality
          const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
          resolve(dataUrl);
        };
      };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    const newImages: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // Increased limit to 10MB as requested
        if (file.size > 10 * 1024 * 1024) {
          toast.error(`File ${file.name} terlalu besar (Maks. 10MB)`);
          continue;
        }

        const base64 = await compressImage(file);
        newImages.push(base64);
      }

      if (newImages.length > 0) {
        setFormData(prev => ({ ...prev, images: [...prev.images, ...newImages] }));
        toast.success(`${newImages.length} Foto berhasil diunggah!`);
      }
    } catch (error) {
      toast.error("Gagal memproses foto");
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const isEdit = !!id;
    const payload: any = {
      ...formData,
      id: id || undefined,
      price: Number(formData.price),
      images: formData.images.length > 0 ? formData.images : ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=800"],
      facilities: formData.facilities.split(",").map(f => f.trim()),
      isExclusive: formData.isExclusive,
      isFeatured: formData.isFeatured,
      nearCampus: formData.nearCampus,
      ownerId: user.id
    };
    
    if (!isEdit) {
      payload.rating = 5.0;
    }

    try {
      await dataService.saveKost(payload);
      toast.success(isEdit ? "Kost berhasil diperbarui!" : "Kost berhasil dipublikasikan!");
      navigate("/dashboard");
    } catch (error) {
      toast.error("Gagal menyimpan kost");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <Button variant="ghost" className="mb-6" onClick={() => navigate("/dashboard")}>
        <ArrowLeft className="w-4 h-4 mr-2" />
        Kembali ke Dashboard
      </Button>

      <Card className="border-none shadow-2xl rounded-3xl overflow-hidden">
        <CardHeader className="bg-gray-900 text-white p-8">
          <CardTitle className="text-2xl font-bold flex items-center gap-3">
            {id ? <Edit className="w-6 h-6 text-indigo-500" /> : <Plus className="w-6 h-6 text-indigo-500" />}
            {id ? "Edit Listing Kost" : "Upload Listing Kost Baru"}
          </CardTitle>
          <p className="text-gray-400 text-sm">
            {id ? "Ubah detail kost Anda pada form di bawah ini." : "Lengkapi formulir di bawah untuk mulai mempromosikan kost Anda."}
          </p>
        </CardHeader>
        <CardContent className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Nama Kost</label>
                <Input
                  placeholder="Contoh: Kost Exclusive Menteng"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Tipe Kost</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="Campur">Campur</option>
                  <option value="Putra">Putra</option>
                  <option value="Putri">Putri</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Lokasi / Alamat Singkat</label>
              <Input
                placeholder="Contoh: Jakarta Pusat"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Harga Per Bulan (Rp)</label>
                <Input
                  type="number"
                  placeholder="3000000"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Nomor WhatsApp</label>
                <Input
                  placeholder="08123456789"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Fasilitas (pisahkan dengan koma)</label>
              <Input
                placeholder="AC, WiFi, Kamar Mandi Dalam, Kasur..."
                value={formData.facilities}
                onChange={(e) => setFormData({ ...formData, facilities: e.target.value })}
                required
              />
            </div>

            <div className="space-y-4 pt-4 border-t border-gray-100">
              <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-widest flex items-center gap-2">
                <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse" />
                Fitur Eksklusif & Promosi
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div 
                  className={`flex items-center space-x-3 border-2 p-4 rounded-2xl transition-all cursor-pointer group ${formData.isExclusive ? 'bg-amber-50 border-amber-200' : 'hover:bg-gray-50 border-gray-100'}`}
                  onClick={() => setFormData({ ...formData, isExclusive: !formData.isExclusive })}
                >
                  <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${formData.isExclusive ? 'bg-amber-500 border-amber-500 scale-110 shadow-lg shadow-amber-200' : 'bg-white border-gray-200'}`}>
                    {formData.isExclusive && <Check className="w-4 h-4 text-white stroke-[3px]" />}
                  </div>
                  <div className="flex-1">
                    <label className="text-sm font-bold text-gray-900 cursor-pointer flex items-center gap-2">
                      Kost Eksklusif
                      {formData.isExclusive && <span className="px-2 py-0.5 bg-amber-100 text-amber-600 text-[10px] rounded-full uppercase">Premium</span>}
                    </label>
                    <p className="text-[10px] text-gray-500 leading-tight mt-0.5">Fasilitas premium dan terverifikasi oleh tim StaySpace.</p>
                  </div>
                </div>

                <div 
                  className={`flex items-center space-x-3 border-2 p-4 rounded-2xl transition-all cursor-pointer group ${formData.isFeatured ? 'bg-indigo-50 border-indigo-200' : 'hover:bg-gray-50 border-gray-100'}`}
                  onClick={() => setFormData({ ...formData, isFeatured: !formData.isFeatured })}
                >
                  <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${formData.isFeatured ? 'bg-indigo-500 border-indigo-500 scale-110 shadow-lg shadow-indigo-200' : 'bg-white border-gray-200'}`}>
                    {formData.isFeatured && <Check className="w-4 h-4 text-white stroke-[3px]" />}
                  </div>
                  <div className="flex-1">
                    <label className="text-sm font-bold text-gray-900 cursor-pointer flex items-center gap-2">
                      Sponsor / Highlighting
                    </label>
                    <p className="text-[10px] text-gray-500 leading-tight mt-0.5">Tampilkan kost Anda di posisi atas hasil pencarian.</p>
                  </div>
                </div>
              </div>
            </div>

            <div 
              className="flex items-center space-x-3 border-2 p-4 rounded-2xl hover:bg-gray-50 transition-all cursor-pointer group border-gray-100"
              onClick={() => setFormData({ ...formData, nearCampus: !formData.nearCampus })}
            >
              <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${formData.nearCampus ? 'bg-indigo-600 border-indigo-600 scale-110 shadow-lg shadow-indigo-200' : 'bg-white border-gray-200'}`}>
                {formData.nearCampus && <Check className="w-4 h-4 text-white stroke-[3px]" />}
              </div>
              <div className="flex-1">
                <label className="text-sm font-bold text-gray-900 cursor-pointer flex items-center gap-2">
                  Dekat Kampus
                  {formData.nearCampus && <span className="px-2 py-0.5 bg-indigo-100 text-indigo-600 text-[10px] rounded-full uppercase">Aktif</span>}
                </label>
                <p className="text-[11px] text-gray-500 leading-tight mt-0.5">Berikan tanda jika kost Anda berada dalam radius jalan kaki atau dekat dengan fasilitas kampus.</p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Deskripsi Kost</label>
              <textarea
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Jelaskan kenyamanan dan keunggulan kost Anda..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Foto Kost (Galeri)</label>
              <div className="flex flex-col gap-4">
                <div className="relative border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer group">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className={`w-8 h-8 mb-2 text-gray-400 group-hover:text-indigo-500 transition-colors ${uploadingImage ? 'animate-bounce' : ''}`} />
                  <p className="text-sm font-medium text-gray-700">
                    {uploadingImage ? "Sedang Mengunggah..." : "Klik atau seret beberapa foto ke sini"}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1">PNG, JPG atau WEBP (Maks. 10MB per file)</p>
                </div>
                
                {formData.images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {formData.images.map((img, idx) => (
                      <div key={idx} className="aspect-square rounded-2xl overflow-hidden border-2 border-gray-100 shrink-0 bg-gray-50 flex items-center justify-center relative group transition-all hover:border-indigo-200">
                        <img 
                          src={img} 
                          alt={`Preview ${idx + 1}`} 
                          className="w-full h-full object-cover" 
                          onError={(e) => { 
                            const target = e.target as HTMLImageElement;
                            target.src = "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=800";
                            toast.error("Gagal memuat salah satu foto preview");
                          }} 
                        />
                        
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
                          <button 
                            type="button"
                            className="w-full py-1.5 bg-white text-gray-900 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-indigo-600 hover:text-white transition-colors"
                            onClick={() => {
                              const newImages = [...formData.images];
                              const [selected] = newImages.splice(idx, 1);
                              newImages.unshift(selected);
                              setFormData({ ...formData, images: newImages });
                              toast.success("Foto utama diperbarui");
                            }}
                          >
                            Set Utama
                          </button>
                          <button 
                            type="button"
                            className="w-full py-1.5 bg-red-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-red-700 transition-colors"
                            onClick={() => {
                              const newImages = [...formData.images];
                              newImages.splice(idx, 1);
                              setFormData({ ...formData, images: newImages });
                            }}
                          >
                            Hapus
                          </button>
                        </div>

                        {idx === 0 && (
                          <div className="absolute top-2 left-2 px-2 py-0.5 bg-indigo-600 text-white text-[8px] font-bold uppercase rounded-full shadow-lg">
                            Thumbnail
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Button
              className="w-full bg-indigo-600 hover:bg-indigo-700 h-14 rounded-2xl text-lg font-bold shadow-lg shadow-indigo-500/20"
              type="submit"
              disabled={loading}
            >
              {loading ? "Menyimpan..." : (
                <>
                  <Check className="w-5 h-5 mr-2" />
                  {id ? "Simpan Perubahan" : "Publikasikan Kost"}
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
