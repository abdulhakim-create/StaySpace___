import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, LogOut, Home as HomeIcon, Heart, PlusCircle, LayoutDashboard, Search, Menu, X, Star, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Kost } from "@/src/types";

import { dataService } from "@/src/services/dataService";

export default function Navbar({ 
  user, 
  onLogout, 
  searchQuery, 
  onSearchChange,
  theme,
  toggleTheme
}: { 
  user: any; 
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  theme: string;
  toggleTheme: () => void;
}) {
  const navigate = useNavigate();
  const [results, setResults] = useState<Kost[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const searchKosts = async () => {
      if (searchQuery.length > 1) {
        const data = await dataService.getKosts();
        const filtered = data.filter((k: Kost) => 
          k.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          k.location.toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 5);
        setResults(filtered);
        setIsDropdownOpen(true);
      } else {
        setResults([]);
        setIsDropdownOpen(false);
      }
    };
    searchKosts();
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleResultClick = (id: string) => {
    setIsDropdownOpen(false);
    onSearchChange("");
    navigate(`/kost/${id}`);
  };

  return (
    <nav className="glass-header w-full px-4 md:px-12 py-4 flex items-center justify-between sticky top-0 z-50 dark:border-white/10 dark:bg-zinc-950/50">
      <div className="flex items-center gap-2">
        <Link to="/" className="flex items-center gap-3 group" onClick={() => onSearchChange("")}>
          <div className="relative flex items-center justify-center p-1">
            <svg viewBox="0 0 100 100" className="w-10 h-10 transition-all duration-500 group-hover:rotate-[5deg]" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Outer Navy House */}
              <path d="M10 40 L50 10 L90 40 V90 H10 V40Z" stroke="currentColor" className="text-[#0F2A4A] dark:text-indigo-400" strokeWidth="8" strokeLinejoin="round" />
              {/* Secondary Overlapping House Outline */}
              <path d="M30 45 L50 30 L75 48 V80 H30 V45Z" stroke="currentColor" className="text-[#0F2A4A] dark:text-indigo-400" strokeWidth="4" strokeLinejoin="round" />
              {/* Gold Accent Path */}
              <path d="M55 35 L85 55 V85 H70 V45 Z" fill="#D4AF37" opacity="0.8" />
              {/* Door Detail */}
              <rect x="42" y="70" width="12" height="20" fill="currentColor" className="text-[#0F2A4A] dark:text-indigo-400" />
              {/* Window Detail */}
              <rect x="62" y="62" width="6" height="6" fill="currentColor" className="text-[#0F2A4A] dark:text-indigo-400" />
            </svg>
          </div>
          <div className="flex flex-col -space-y-1">
            <span className="text-xl font-black tracking-[0.2em] text-[#0F2A4A] dark:text-indigo-400 group-hover:text-indigo-600 transition-colors uppercase">
              StaySpace
            </span>
            <span className="text-[8px] font-bold tracking-[0.4em] text-gray-400 uppercase">
              Exclusive Living
            </span>
          </div>
        </Link>
      </div>

      <div ref={dropdownRef} className="relative flex-1 max-w-sm mx-4">
        <div className="flex items-center bg-white dark:bg-zinc-900 border dark:border-white/10 rounded-full px-4 py-1.5 gap-2 shadow-sm focus-within:shadow-md transition-all group focus-within:ring-2 focus-within:ring-indigo-500/20">
          <Search className="w-4 h-4 text-gray-400 group-focus-within:text-indigo-600" />
          <input
            type="text"
            placeholder="Cari kost, lokasi..."
            className="bg-transparent border-none outline-none text-sm w-full py-1 placeholder:text-gray-400 text-gray-900 dark:text-white"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
            }}
            onFocus={() => searchQuery.length > 1 && setIsDropdownOpen(true)}
          />
          {searchQuery && (
            <button 
              onClick={() => onSearchChange("")}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              <X className="w-3.5 h-3.5" /> 
            </button>
          )}
        </div>

        {isDropdownOpen && results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-white/10 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="p-2">
              <p className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 dark:border-white/5 mb-1">Hasil Pencarian</p>
              {results.map((kost) => (
                <button
                  key={kost.id}
                  onClick={() => handleResultClick(kost.id)}
                  className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors rounded-xl text-left group"
                >
                  <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-zinc-800 overflow-hidden flex-shrink-0">
                    <img src={kost.images[0]} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate group-hover:text-indigo-600">{kost.name}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-gray-400 truncate">{kost.location}</span>
                      <span className="text-[10px] text-indigo-600 font-bold">•</span>
                      <div className="flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 fill-indigo-600 text-indigo-600" />
                        <span className="text-[10px] font-bold text-indigo-600">{kost.rating}</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
              <div className="p-2 mt-1 border-t border-gray-50 dark:border-white/5">
                <Button 
                  variant="ghost" 
                  className="w-full text-xs text-indigo-600 dark:text-indigo-400 font-bold justify-between h-8 px-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    navigate("/");
                  }}
                >
                  Lihat Semua Hasil
                  <Search className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </div>
        ) }
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-600 dark:text-gray-300"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        <Link to="/" className="hidden md:flex text-sm font-medium hover:text-indigo-600 transition-colors dark:text-gray-300 dark:hover:text-indigo-400">
          Buka Kost
        </Link>

        {user ? (
          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button type="button" className="flex items-center gap-3 border dark:border-white/10 p-1 rounded-full pl-3 search-pill bg-white dark:bg-zinc-900 cursor-pointer hover:shadow-md transition-shadow outline-none">
                    <Menu className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} />
                      <AvatarFallback className="dark:bg-indigo-900 dark:text-indigo-100">{user.name[0]}</AvatarFallback>
                    </Avatar>
                  </button>
                }
              />
              <DropdownMenuContent className="w-56" align="end">
                <div className="flex flex-col space-y-1 p-2">
                  <p className="text-sm font-medium leading-none">{user.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuItem onClick={() => navigate("/profile")}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Profil</span>
                </DropdownMenuItem>
                {user.role === "owner" && (
                  <>
                    <DropdownMenuItem onClick={() => navigate("/dashboard")}>
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Dashboard</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate("/add-kost")}>
                      <PlusCircle className="mr-2 h-4 w-4" />
                      <span>Upload Kost</span>
                    </DropdownMenuItem>
                  </>
                )}
                {user.role === "user" && (
                  <DropdownMenuItem onClick={() => navigate("/favorites")}>
                    <Heart className="mr-2 h-4 w-4" />
                    <span>Favorit</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem className="text-red-500" onClick={onLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Keluar</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <div className="flex items-center gap-3 border dark:border-white/10 p-1 rounded-full pl-3 search-pill bg-white dark:bg-zinc-900 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate("/login")}>
            <Menu className="w-4 h-4 text-gray-600 dark:text-gray-300" />
            <div className="w-8 h-8 bg-gray-400 dark:bg-zinc-700 rounded-full flex items-center justify-center text-white">
              <User className="w-4 h-4" />
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
